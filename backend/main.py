"""
main.py — API FastAPI.

Espone il motore (engine.py) e il database come servizio HTTP. Il frontend
(cartella /frontend) parla solo con queste rotte via fetch(): nessuna logica
di business nel browser oltre alla presentazione.

Avvio locale:
    uvicorn backend.main:app --reload
poi apri http://127.0.0.1:8000/
"""

import time
from calendar import monthrange
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from . import auth, models, schemas
from .database import SessionLocal, init_db
from . import explain as explain_mod
from . import trainee as trainee_mod
from . import weekends as weekends_mod
from .engine import ASSIGNABLE_TYPES, ShiftEngine, holiday_groups_from_december
from .excel_export import build_excel

app = FastAPI(title="Gestione Sicurezza — Planning Turni")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


# ---------------------------------------------------------------------
# Accesso con utente e password (v25.10) — vedi backend/auth.py.
# Attivo solo con PLANNING_AUTH=1 (server zonefpi); in locale non cambia nulla.
# ---------------------------------------------------------------------

@app.middleware("http")
async def require_login(request: Request, call_next):
    if auth.AUTH_ENABLED and request.url.path not in auth.OPEN_PATHS:
        user = auth.session_user(request.cookies.get(auth.COOKIE_NAME))
        if user is None:
            if request.url.path.startswith("/api/"):
                return JSONResponse({"detail": "login_required"}, status_code=401)
            return RedirectResponse("/login", status_code=303)
        request.state.user = user
    response = await call_next(request)
    # v25.11: il browser deve sempre ricontrollare pagine, app.js e style.css
    # (risposta "304 non cambiato" se uguali). Senza, dopo un aggiornamento
    # teneva i file vecchi e il tasto Esci non funzionava.
    if not request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-cache")
    return response


class LoginIn(BaseModel):
    username: str
    password: str
    remember: bool = False


@app.get("/login", include_in_schema=False)
def login_page():
    return FileResponse("frontend/login.html", headers={"Cache-Control": "no-store"})


@app.post("/api/auth/login")
def login(data: LoginIn, request: Request):
    ip = request.client.host if request.client else "?"
    wait = auth.is_locked(ip)
    if wait:
        raise HTTPException(429, {"error": "locked", "seconds": wait})
    username = data.username.strip().lower()
    if not auth.check_credentials(username, data.password):
        auth.record_fail(ip)
        raise HTTPException(401, {"error": "bad_credentials"})
    auth.clear_fails(ip)
    value, duration = auth.make_session(username, data.remember)
    res = JSONResponse({"user": username})
    res.set_cookie(auth.COOKIE_NAME, value, httponly=True, samesite="lax",
                   max_age=duration if data.remember else None)
    return res


@app.post("/api/auth/logout")
def logout():
    res = JSONResponse({"ok": True})
    res.delete_cookie(auth.COOKIE_NAME)
    return res


@app.get("/api/auth/me")
def me(request: Request):
    user = getattr(request.state, "user", None)
    return {"auth": auth.AUTH_ENABLED, "user": user, "role": auth.get_role(user)}


# v25.12: utenti con ruolo "limitato" (es. momo, fabrice) non vedono e non
# cambiano preferenze/ruoli dei dipendenti. is_titular resta nei dati in
# sola lettura: il frontend lo usa per escludere il titolare da alcune liste
# (sostituti, vincoli), ma per loro non viene mostrato.
HIDDEN_FOR_LIMITED = ("pref_night", "pref_day", "pref_33", "pref_weekend", "extra_block3",
                      "is_adjoint", "is_equipe", "is_temp", "custom_weight")
LOCKED_FOR_LIMITED = HIDDEN_FOR_LIMITED + ("is_titular",)


def _is_limited(request: Request) -> bool:
    return auth.AUTH_ENABLED and auth.get_role(getattr(request.state, "user", None)) == "limitato"


def _hide_prefs(row: dict) -> dict:
    for field in HIDDEN_FOR_LIMITED:
        row.pop(field, None)
    return row


def _hide_night_limits(result: dict, request: Request) -> dict:
    """v25.35: i limiti di notti per persona rivelano le preferenze Giorno/Notte: agli utenti
    limitati arrivano vuoti (la pagina non li mostra e non li usa)."""
    if _is_limited(request):
        result["night_targets"] = {}
    return result


def _failure_detail(db: Session, engine: ShiftEngine, year: int, month: int, timed_out: bool) -> dict:
    """v25.36: perché il mese non esce e come correggerlo (la finestra di avviso lo spiega).
    Prima l'analisi precisa (explain.py); se non trova nulla, la diagnosi per categorie del motore."""
    problems = explain_mod.explain(engine)
    if problems:
        def month_ok(slots: set) -> bool:
            probe = ShiftEngine(
                engine.employees, year, month,
                {k: v for k, v in engine.manual_constraints.items() if k not in slots},
                engine.chef_present, overtime_ids=engine.overtime_ids,
                overtime_max_extra=engine.overtime_max_extra, prev_december=engine.prev_december,
                prev_tail=engine.prev_tail, chef_candidates=engine.chef_candidates,
                weekend_excess=engine.weekend_excess)
            return probe.generate(time_limit=6.0, feasibility_only=True, diagnose=False).ok
        explain_mod.verify_fixes(problems, month_ok)
    diagnosis = [] if problems or timed_out else engine._diagnose()

    # Da dove viene ogni giorno indicato (vincolo o correzione a mano), per poterlo togliere
    cons = {(r.day, r.employee_id): r.id for r in
            db.query(models.ManualConstraint).filter_by(year=year, month=month)}
    corr = {(r.day, r.employee_id): r.id for r in
            db.query(models.PlanningOverride).filter_by(year=year, month=month)}
    def add_ids(x):
        k = (x["day"], x["employee_id"])
        x["constraint_id"], x["override_id"] = cons.get(k), corr.get(k)
    for p in problems:
        for x in [*p.get("entries", []), *p.get("people", []), *(y for f in p["fixes"] for y in f["entries"])]:
            x.setdefault("day", p.get("day"))
            add_ids(x)
    for finding in diagnosis:
        for c in finding["culprits"]:
            c["type"] = finding["type"]
            add_ids(c)
    return {"error": "no_solution", "diagnosis": diagnosis, "problems": problems,
            "tight": [] if problems else explain_mod.tight_days(engine), "timed_out": timed_out and not problems}


def _hide_failure_limits(detail: dict) -> None:
    """Utenti limitati: i limiti di notti e giornate rivelerebbero le preferenze (v25.35)."""
    for p in detail.get("problems", []):
        for k in ("nights", "days_range"):
            p.pop(k, None)
        if p.get("rules"):
            p["rules"] = list(dict.fromkeys("limits" if r in ("nights", "days") else r for r in p["rules"]))


def db_session() -> Session:
    return SessionLocal()


# ---------------------------------------------------------------------
# Dipendenti
# ---------------------------------------------------------------------

def _compute_short_codes(employees: list[dict]) -> dict[str, str]:
    """Sigla più corta possibile (2 lettere di default, come richiesto per
    stringere le colonne di stampa) per ogni dipendente — allungata SOLO
    per chi altrimenti collide con un collega (es. BERTRAND e BEJAOUI
    diventerebbero entrambi "BE" a 2 lettere: quel gruppo passa a 3
    lettere, "BER"/"BEJ", finché non è unico). Unica fonte di verità,
    calcolata una volta sola sull'intera squadra, usata sia a schermo che
    nell'export Excel/stampa — così le sigle sono sempre le stesse ovunque
    (richiesta utente 2026-09-25)."""
    names = {e["id"]: (e.get("last_name") or e["id"]).upper() for e in employees}
    codes: dict[str, str] = {}
    todo = set(names.keys())
    length = 2
    while todo and length <= 12:
        buckets: dict[str, list[str]] = {}
        for eid in todo:
            buckets.setdefault(names[eid][:length], []).append(eid)
        for code, group in buckets.items():
            if len(group) == 1:
                codes[group[0]] = code
                todo.discard(group[0])
        length += 1
    for eid in todo:  # caso patologico (cognomi identici): non risolvibile per troncamento
        codes[eid] = names[eid][:length]
    return codes


def _with_short_codes(rows: list[dict]) -> list[dict]:
    codes = _compute_short_codes(rows)
    for r in rows:
        r["short_code"] = codes.get(r["id"], (r.get("last_name") or "")[:2].upper())
    return rows


def _employees_in_order(db: Session) -> list:
    """Dipendenti nell'ordine scelto dall'utente (v25.18). Chi non ha mai
    avuto un ordine resta nell'ordine di inserimento, dopo gli altri."""
    rows = db.query(models.Employee).all()
    rows.sort(key=lambda e: (e.sort_order is None, e.sort_order or 0))
    return rows


@app.get("/api/employees")
def list_employees(request: Request):
    db = db_session()
    try:
        rows = [e.to_dict() for e in _employees_in_order(db)]
        rows = _with_short_codes(rows)
        if _is_limited(request):
            rows = [_hide_prefs(r) for r in rows]
        return rows
    finally:
        db.close()


@app.post("/api/employees")
def create_employee(payload: schemas.EmployeeIn, request: Request):
    db = db_session()
    try:
        eid = f"{payload.last_name.strip().upper()}_{payload.first_name.strip().upper()}"
        data = payload.dict()
        limited = _is_limited(request)
        if limited:
            # preferenze e ruoli non modificabili: restano quelli salvati
            # (o i valori di default per un dipendente nuovo)
            for field in LOCKED_FOR_LIMITED:
                data.pop(field, None)
        existing = db.query(models.Employee).get(eid)
        if existing:
            for field, value in data.items():
                setattr(existing, field, value)
        else:
            # v25.18: il nuovo dipendente va in fondo all'elenco; prima si
            # fissa l'ordine attuale, così nessuno gli passa davanti.
            current = _employees_in_order(db)
            for pos, e in enumerate(current):
                e.sort_order = pos
            existing = models.Employee(id=eid, sort_order=len(current), **data)
            db.add(existing)
        db.commit()
        out = existing.to_dict()
        return _hide_prefs(out) if limited else out
    finally:
        db.close()


@app.put("/api/employees/order")
def set_employee_order(payload: schemas.EmployeeOrderIn):
    """v25.18: salva l'ordine dei dipendenti. Gli id non indicati restano
    in fondo nell'ordine attuale; un id sconosciuto è un errore."""
    db = db_session()
    try:
        current = _employees_in_order(db)
        by_id = {e.id: e for e in current}
        unknown = [i for i in payload.ids if i not in by_id]
        if unknown:
            raise HTTPException(400, f"Dipendente non trovato: {unknown[0]}")
        ordered = list(dict.fromkeys(payload.ids))
        ordered += [e.id for e in current if e.id not in ordered]
        for pos, eid in enumerate(ordered):
            by_id[eid].sort_order = pos
        db.commit()
        return {"ok": True}
    finally:
        db.close()


@app.delete("/api/employees/{employee_id}")
def delete_employee(employee_id: str):
    db = db_session()
    try:
        emp = db.query(models.Employee).get(employee_id)
        if not emp:
            raise HTTPException(404, "Dipendente non trovato")
        db.delete(emp)
        db.commit()
        return {"deleted": employee_id}
    finally:
        db.close()


# ---------------------------------------------------------------------
# Vincoli manuali (ferie, malattia, riposo forzato, sostituzione capo...)
# ---------------------------------------------------------------------

@app.get("/api/constraints")
def list_constraints(year: int, month: int):
    db = db_session()
    try:
        rows = (
            db.query(models.ManualConstraint)
            .filter_by(year=year, month=month)
            .all()
        )
        return [c.to_dict() for c in rows]
    finally:
        db.close()


def _cancelled_overtime(db: Session) -> dict:
    """v25.33: {employee_id: n} giorni di straordinario del planning salvato poi spostati a
    riposo a mano: non sono stati lavorati, quindi non maturano recupero."""
    e, v = models.RecoveryEarned, models.PlanningVariation
    rows = (
        db.query(e.employee_id, func.count(e.id))
        .join(v, and_(v.year == e.year, v.month == e.month, v.day == e.day,
                      v.employee_id == e.employee_id))
        .filter(or_(and_(v.kind == "spostamento", v.shift == "riposo"), v.moved_shift == "riposo"))
        .group_by(e.employee_id).all()
    )
    return dict(rows)


def _recovery_balance(db: Session, employee_id: str) -> dict:
    """Bilancio cumulativo (su tutti i mesi) dei giorni di recupero per un
    dipendente: earned = giorni di straordinario maturati (RecoveryEarned),
    spent = giorni di recupero già presi (ManualConstraint type="recupero").
    Cumulativo e non per-mese, perché il credito può essere speso "nel mese
    successivo o anche in quello corrente", come richiesto."""
    earned = db.query(models.RecoveryEarned).filter_by(employee_id=employee_id).count()
    # v25.8: ogni sostituzione su un planning salvato matura un recupero.
    earned += db.query(models.PlanningVariation).filter_by(
        employee_id=employee_id, kind="sostituzione").count()
    # v25.27: saldo iniziale (recuperi già maturati prima di usare il programma)
    opening = db.query(models.RecoveryOpening).get(employee_id)
    earned += opening.days if opening else 0
    earned -= _cancelled_overtime(db).get(employee_id, 0)
    spent = (
        db.query(models.ManualConstraint)
        .filter_by(employee_id=employee_id, type="recupero")
        .count()
    )
    return {"earned": earned, "spent": spent, "balance": earned - spent}


@app.get("/api/recovery/balances")
def recovery_balances():
    """Bilancio giorni di recupero per tutti i dipendenti, per la vista
    riepilogativa in UI (Personale / Planning)."""
    db = db_session()
    try:
        employees = _load_employees(db)
        earned_rows = (
            db.query(models.RecoveryEarned.employee_id, func.count(models.RecoveryEarned.id))
            .group_by(models.RecoveryEarned.employee_id)
            .all()
        )
        spent_rows = (
            db.query(models.ManualConstraint.employee_id, func.count(models.ManualConstraint.id))
            .filter(models.ManualConstraint.type == "recupero")
            .group_by(models.ManualConstraint.employee_id)
            .all()
        )
        earned_map = dict(earned_rows)
        # v25.8: ogni sostituzione su un planning salvato matura un recupero.
        subst_rows = (
            db.query(models.PlanningVariation.employee_id, func.count(models.PlanningVariation.id))
            .filter(models.PlanningVariation.kind == "sostituzione")
            .group_by(models.PlanningVariation.employee_id)
            .all()
        )
        for eid, n in subst_rows:
            earned_map[eid] = earned_map.get(eid, 0) + n
        for op in db.query(models.RecoveryOpening).all():  # v25.27: saldo iniziale
            earned_map[op.employee_id] = earned_map.get(op.employee_id, 0) + op.days
        for eid, n in _cancelled_overtime(db).items():
            earned_map[eid] = earned_map.get(eid, 0) - n
        spent_map = dict(spent_rows)
        return [
            {
                "employee_id": e["id"],
                "earned": earned_map.get(e["id"], 0),
                "spent": spent_map.get(e["id"], 0),
                "balance": earned_map.get(e["id"], 0) - spent_map.get(e["id"], 0),
            }
            for e in employees
        ]
    finally:
        db.close()


@app.post("/api/constraints")
def add_constraint_range(payload: schemas.ConstraintIn):
    if payload.type not in ASSIGNABLE_TYPES:
        raise HTTPException(400, f"Tipo non valido: {payload.type}")
    if payload.day_from > payload.day_to:
        raise HTTPException(400, "Il giorno di inizio deve precedere quello di fine")

    db = db_session()
    try:
        if payload.type == "recupero":
            # Non si può "spendere" più recupero di quanto maturato: conta
            # quanto è già stato preso (su tutti i mesi) e verifica che
            # earned copra anche i nuovi giorni richiesti in questo range.
            requested_days = payload.day_to - payload.day_from + 1
            bal = _recovery_balance(db, payload.employee_id)
            if bal["spent"] + requested_days > bal["earned"]:
                raise HTTPException(400, "insufficient_recovery_balance")

        num_days = monthrange(payload.year, payload.month)[1]
        created = []
        for d in range(payload.day_from, min(payload.day_to, num_days) + 1):
            row = (
                db.query(models.ManualConstraint)
                .filter_by(year=payload.year, month=payload.month, day=d, employee_id=payload.employee_id)
                .first()
            )
            if row:
                row.type = payload.type
            else:
                row = models.ManualConstraint(
                    year=payload.year, month=payload.month, day=d,
                    employee_id=payload.employee_id, type=payload.type,
                )
                db.add(row)
            created.append(row)
        db.commit()
        return [c.to_dict() for c in created]
    finally:
        db.close()


@app.delete("/api/constraints/{constraint_id}")
def delete_constraint(constraint_id: int):
    db = db_session()
    try:
        row = db.query(models.ManualConstraint).get(constraint_id)
        if not row:
            raise HTTPException(404, "Vincolo non trovato")
        db.delete(row)
        db.commit()
        return {"deleted": constraint_id}
    finally:
        db.close()


@app.delete("/api/constraints")
def delete_all_constraints(year: int, month: int):
    db = db_session()
    try:
        db.query(models.ManualConstraint).filter_by(year=year, month=month).delete()
        db.commit()
        return {"deleted_all": True}
    finally:
        db.close()


# ---------------------------------------------------------------------
# Generazione planning
# ---------------------------------------------------------------------

def _load_employees(db: Session) -> list[dict]:
    return _with_short_codes([e.to_dict() for e in _employees_in_order(db)])


def _load_constraints_map(db: Session, year: int, month: int) -> dict:
    rows = db.query(models.ManualConstraint).filter_by(year=year, month=month).all()
    return {(r.day, r.employee_id): r.type for r in rows}


def _load_overrides_map(db: Session, year: int, month: int) -> dict:
    rows = db.query(models.PlanningOverride).filter_by(year=year, month=month).all()
    return {(r.day, r.employee_id): r.assignment for r in rows}


def _apply_overrides(days_out: dict, overrides: dict):
    """Applica le correzioni manuali salvate sopra il risultato del motore."""
    for (day, eid), assignment in overrides.items():
        if day not in days_out:
            continue
        for k in ("giorno", "notte", "riposo"):
            if eid in days_out[day][k]:
                days_out[day][k].remove(eid)
        if assignment in ("giorno", "notte", "riposo"):
            days_out[day][assignment].append(eid)


def _load_holiday_history(db: Session, before_year: int) -> dict:
    """{employee_id: {"natale": [anni], "capodanno": [anni]}} per gli anni
    precedenti a `before_year` — input della rotazione delle feste."""
    history: dict = {}
    rows = db.query(models.HolidayHistory).filter(models.HolidayHistory.year < before_year).all()
    for r in rows:
        history.setdefault(r.employee_id, {}).setdefault(r.holiday, []).append(r.year)
    return history


def _load_saved_days(db: Session, year: int, month: int) -> dict | None:
    """Giorni EFFETTIVI di un mese salvato (snapshot + variazioni v25.8):
    li usano gennaio (1° gennaio dopo il dicembre salvato) e i controlli di
    continuità, che devono vedere chi ha lavorato davvero."""
    row = db.query(models.SavedPlanning).filter_by(year=year, month=month).first()
    return _effective_saved(db, row)["days"] if row else None


# ---------------------------------------------------------------------
# Variazioni su un planning salvato (v25.8). Il motore NON viene mai
# rilanciato: lo snapshot resta com'è e le variazioni (assenze e
# sostituzioni inserite a mano) vengono sovrapposte quando lo si legge.
# ---------------------------------------------------------------------

ABSENCE_TYPES = ("malattia", "ferie")
WORK_SHIFTS = ("giorno", "notte")
MOVE_SHIFTS = ("giorno", "notte", "riposo")  # v25.33
_VARIATION_ORDER = {"spostamento": 0, "assenza": 1}
# v25.9: esterno dell'agenzia Boss. Non è un dipendente: nei giorni del
# planning compare con l'id speciale "BOSS:<id dell'assente>" (uno per
# turno coperto), fuori da quote, riepiloghi, recuperi e storico feste.
BOSS_PREFIX = "BOSS:"
COVERING_KINDS = ("sostituzione", "esterno")


def _slot_of(rd: dict, eid: str) -> str | None:
    """Dove sta `eid` in un giorno: giorno/notte/riposo/ferie/malattia/chef."""
    for k in ("giorno", "notte", "riposo", "ferie", "malattia"):
        if eid in (rd.get(k) or []):
            return k
    if rd.get("chef") == eid:
        return "chef"
    return None


def _month_variations(db: Session, year: int, month: int) -> list:
    return (
        db.query(models.PlanningVariation)
        .filter_by(year=year, month=month)
        .order_by(models.PlanningVariation.day, models.PlanningVariation.id)
        .all()
    )


def _effective_saved(db: Session, row) -> dict:
    """Snapshot salvato + variazioni. Restituisce la stessa struttura di
    SavedPlanning.to_dict() (così la UI la disegna come sempre), più:
    - variations: elenco delle variazioni del mese;
    - uncovered: turni rimasti scoperti per un'assenza [{day, shift, employee_id}].
    Quote del riepilogo: un'assenza su un giorno di lavoro abbassa la quota
    di lavoro, su un giorno di riposo quella di riposo; una sostituzione
    conta come giorno di straordinario (overtime_days), quindi il
    riepilogo resta in linea."""
    data = row.to_dict(include_days=True)
    days = {str(k): {kk: (list(vv) if isinstance(vv, list) else vv) for kk, vv in v.items()}
            for k, v in (data["days"] or {}).items()}
    targets = dict(data["targets"] or {})
    rest_due = dict(data["riposi_dovuti"] or {})
    overtime = {k: list(v) for k, v in (data["overtime_days"] or {}).items()}

    variations = _month_variations(db, row.year, row.month)
    covered = set()
    for v in variations:
        if v.kind in COVERING_KINDS:
            covered.add((v.day, v.replaces_id))

    uncovered = []
    for v in sorted(variations, key=lambda x: _VARIATION_ORDER.get(x.kind, 2)):
        rd = days.get(str(v.day))
        if rd is None:
            continue
        eid = v.employee_id
        snap = data["days"].get(str(v.day)) or data["days"].get(v.day) or {}
        for k in ("giorno", "notte", "riposo"):
            if eid in rd.get(k, []):
                rd[k].remove(eid)
        if (v.shift if v.kind == "spostamento" else v.moved_shift) == "riposo" \
                and v.day in overtime.get(eid, []):
            overtime[eid].remove(v.day)  # v25.33: straordinario non più lavorato
        if v.kind == "spostamento":  # v25.33
            if rd.get("chef") == eid and v.shift != "giorno":
                rd["chef"] = None
            rd.setdefault(v.shift, []).append(eid)
        elif v.kind == "assenza":
            if rd.get("chef") == eid:
                rd["chef"] = None
            rd.setdefault(v.absence_type, []).append(eid)
            # Le quote seguono il planning salvato, non lo spostamento (v25.33)
            quota_slot = _slot_of(snap, eid) if v.moved_shift else v.shift
            if quota_slot in WORK_SHIFTS and eid in targets:
                targets[eid] -= 1
            elif quota_slot == "riposo" and eid in rest_due:
                rest_due[eid] -= 1
            if v.shift in WORK_SHIFTS and (v.day, eid) not in covered:
                uncovered.append({"day": v.day, "shift": v.shift, "employee_id": eid})
        elif v.kind == "esterno":  # v25.9: Boss, nessuno straordinario
            rd.setdefault(v.shift, []).append(eid)
        else:  # sostituzione
            rd.setdefault(v.shift, []).append(eid)
            overtime.setdefault(eid, [])
            if v.day not in overtime[eid]:
                overtime[eid].append(v.day)

    data.update({
        "days": days,
        "targets": targets,
        "riposi_dovuti": rest_due,
        "overtime_days": overtime,
        "variations": [v.to_dict() for v in variations],
        "uncovered": uncovered,
    })
    return data


def _saved_row_or_404(db: Session, year: int, month: int):
    row = db.query(models.SavedPlanning).filter_by(year=year, month=month).first()
    if not row:
        raise HTTPException(404, "not_saved")
    return row


def _after_variation_change(db: Session, row) -> dict:
    """Dopo ogni variazione: aggiorna lo storico Natale/Capodanno (se è
    dicembre o gennaio) con i giorni effettivi e restituisce il planning."""
    eff = _effective_saved(db, row)
    _record_holidays(db, row.year, row.month, eff["days"])
    db.commit()
    return _effective_saved(db, row)


@app.get("/api/planning/variations")
def list_variations(year: int, month: int):
    db = db_session()
    try:
        return [v.to_dict() for v in _month_variations(db, year, month)]
    finally:
        db.close()


@app.post("/api/planning/variations/absence")
def add_absence_variation(payload: schemas.AbsenceVariationIn, request: Request):
    if payload.absence_type not in ABSENCE_TYPES:
        raise HTTPException(400, "Tipo di assenza non valido")
    if payload.day_to < payload.day_from:
        raise HTTPException(400, "day_order")
    db = db_session()
    try:
        row = _saved_row_or_404(db, payload.year, payload.month)
        if payload.day_to > row.num_days:
            raise HTTPException(400, "day_out_of_month")
        emp = db.query(models.Employee).get(payload.employee_id)
        if not emp:
            raise HTTPException(404, "Dipendente non trovato")

        existing = {(v.day, v.employee_id): v for v in _month_variations(db, row.year, row.month)}
        snapshot = row.days or {}
        added = 0
        for d in range(payload.day_from, payload.day_to + 1):
            v = existing.get((d, payload.employee_id))
            if v and v.kind == "sostituzione":
                # Prima va annullata la sostituzione che fa quel giorno.
                raise HTTPException(409, {"error": "is_substitute", "day": d})
            if v and v.kind == "spostamento":  # v25.33: assente nel turno in cui era stato spostato
                v.kind, v.absence_type, v.moved_shift = "assenza", payload.absence_type, v.shift
                added += 1
                continue
            if v:  # già assente quel giorno: aggiorna solo il tipo
                v.absence_type = payload.absence_type
                continue
            rd = snapshot.get(str(d)) or snapshot.get(d) or {}
            slot = _slot_of(rd, payload.employee_id)
            if slot in ("ferie", "malattia") or slot is None:
                continue  # già assente nello snapshot (o non in squadra)
            db.add(models.PlanningVariation(
                year=row.year, month=row.month, day=d, kind="assenza",
                employee_id=payload.employee_id, absence_type=payload.absence_type,
                shift=slot,
            ))
            added += 1
        db.flush()
        result = _hide_night_limits(_after_variation_change(db, row), request)
        result["added"] = added
        return result
    finally:
        db.close()


@app.post("/api/planning/variations/substitute")
def add_substitution(payload: schemas.SubstitutionIn, request: Request):
    db = db_session()
    try:
        row = _saved_row_or_404(db, payload.year, payload.month)
        variations = _month_variations(db, row.year, row.month)
        absence = next((v for v in variations if v.kind == "assenza" and v.day == payload.day
                        and v.employee_id == payload.replaces_id and v.shift in WORK_SHIFTS), None)
        already = any(v.kind == "sostituzione" and v.day == payload.day
                      and v.replaces_id == payload.replaces_id for v in variations)
        if not absence or already:
            raise HTTPException(409, "not_uncovered")
        # v25.9: se il turno è coperto da un esterno Boss, il collega lo
        # rimpiazza (l'esterno viene tolto nella stessa operazione).
        boss = next((v for v in variations if v.kind == "esterno" and v.day == payload.day
                     and v.replaces_id == payload.replaces_id), None)
        eff = _effective_saved(db, row)
        rd = eff["days"].get(str(payload.day)) or {}
        if _slot_of(rd, payload.employee_id) != "riposo":
            raise HTTPException(409, "not_resting")
        if boss:
            db.delete(boss)
            db.flush()
        moved = next((v for v in variations if v.kind == "spostamento" and v.day == payload.day
                      and v.employee_id == payload.employee_id), None)
        if moved:  # v25.33: era stato messo a riposo a mano, ora copre un assente
            moved.kind, moved.moved_shift = "sostituzione", moved.shift
            moved.shift, moved.replaces_id = absence.shift, payload.replaces_id
        else:
            db.add(models.PlanningVariation(
                year=row.year, month=row.month, day=payload.day, kind="sostituzione",
                employee_id=payload.employee_id, shift=absence.shift,
                replaces_id=payload.replaces_id,
            ))
        db.flush()
        return _hide_night_limits(_after_variation_change(db, row), request)
    finally:
        db.close()


@app.post("/api/planning/variations/external")
def add_external(payload: schemas.ExternalIn, request: Request):
    """v25.9: un esterno dell'agenzia Boss copre il turno di un assente.
    Scelto solo a mano; il motore non lo usa mai."""
    db = db_session()
    try:
        row = _saved_row_or_404(db, payload.year, payload.month)
        variations = _month_variations(db, row.year, row.month)
        absence = next((v for v in variations if v.kind == "assenza" and v.day == payload.day
                        and v.employee_id == payload.replaces_id and v.shift in WORK_SHIFTS), None)
        already = any(v.kind in COVERING_KINDS and v.day == payload.day
                      and v.replaces_id == payload.replaces_id for v in variations)
        if not absence or already:
            raise HTTPException(409, "not_uncovered")
        db.add(models.PlanningVariation(
            year=row.year, month=row.month, day=payload.day, kind="esterno",
            employee_id=BOSS_PREFIX + payload.replaces_id, shift=absence.shift,
            replaces_id=payload.replaces_id,
        ))
        db.flush()
        return _hide_night_limits(_after_variation_change(db, row), request)
    finally:
        db.close()


@app.post("/api/planning/variations/move")
def move_shift(payload: schemas.MoveIn, request: Request):
    """v25.33: sposta un dipendente (Giornata/Notte/Riposo) in un giorno di un planning
    salvato. Nessun recupero maturato. Rimetterlo dov'era toglie lo spostamento."""
    if payload.assignment not in MOVE_SHIFTS:
        raise HTTPException(400, "Turno non valido")
    db = db_session()
    try:
        row = _saved_row_or_404(db, payload.year, payload.month)
        if payload.day > row.num_days:
            raise HTTPException(400, "day_out_of_month")
        emp = db.query(models.Employee).get(payload.employee_id)
        if not emp or emp.is_titular:
            raise HTTPException(404, "Dipendente non trovato")
        existing = next((v for v in _month_variations(db, row.year, row.month)
                         if v.day == payload.day and v.employee_id == payload.employee_id), None)
        if existing and existing.kind == "sostituzione":
            raise HTTPException(409, {"error": "is_substitute", "day": payload.day})
        days = row.days or {}
        slot = _slot_of(days.get(str(payload.day)) or {}, payload.employee_id)
        if slot not in MOVE_SHIFTS or (existing and existing.kind == "assenza"):
            raise HTTPException(409, "is_absent")
        if slot == payload.assignment:
            if existing:
                db.delete(existing)
        elif existing:
            existing.shift = payload.assignment
        else:
            db.add(models.PlanningVariation(
                year=row.year, month=row.month, day=payload.day, kind="spostamento",
                employee_id=payload.employee_id, shift=payload.assignment,
            ))
        db.flush()
        return _hide_night_limits(_after_variation_change(db, row), request)
    finally:
        db.close()


def _remove_variation(db: Session, v):
    """Toglie una variazione; se sotto c'era uno spostamento (v25.33), torna quello."""
    if v.moved_shift:
        v.kind, v.shift, v.moved_shift = "spostamento", v.moved_shift, None
        v.absence_type = v.replaces_id = None
    else:
        db.delete(v)


@app.delete("/api/planning/variations/{variation_id}")
def delete_variation(variation_id: int, request: Request):
    """Annulla una variazione. Annullare un'assenza annulla anche la
    sostituzione collegata (il collega torna di riposo)."""
    db = db_session()
    try:
        v = db.query(models.PlanningVariation).get(variation_id)
        if not v:
            raise HTTPException(404, "Variazione non trovata")
        row = _saved_row_or_404(db, v.year, v.month)
        if v.kind == "assenza":
            for cover in db.query(models.PlanningVariation).filter(
                models.PlanningVariation.year == v.year, models.PlanningVariation.month == v.month,
                models.PlanningVariation.day == v.day, models.PlanningVariation.replaces_id == v.employee_id,
                models.PlanningVariation.kind.in_(COVERING_KINDS),
            ).all():
                _remove_variation(db, cover)
        _remove_variation(db, v)
        db.flush()
        return _hide_night_limits(_after_variation_change(db, row), request)
    finally:
        db.close()


@app.get("/api/planning/saved/{year}/{month}/export")
def export_saved_excel(year: int, month: int, lang: str = "IT"):
    """Excel di un planning salvato, variazioni comprese (le sostituzioni
    in verde come lo straordinario). Non rilancia il motore."""
    db = db_session()
    try:
        row = _saved_row_or_404(db, year, month)
        eff = _effective_saved(db, row)
        days_int = {int(k): v for k, v in eff["days"].items()}
        xlsx_bytes = build_excel(year, month, days_int, _load_employees(db), lang=lang,
                                 overtime_days=eff["overtime_days"])
        filename = f"Planning_{year}_{month:02d}.xlsx"
        return Response(
            content=xlsx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    finally:
        db.close()


def _record_holidays(db: Session, year: int, month: int, days: dict):
    """Dopo il salvataggio di dicembre o gennaio, aggiorna lo storico delle
    feste (v25.4). Idempotente: ricrea solo le righe automatiche di quel
    salvataggio; le righe inserite a mano restano come sono."""
    if month == 12:
        holiday_year, source = year, "auto_dic"
        groups = holiday_groups_from_december(days)
        entries = [(eid, "natale") for eid in groups["natale"]]
        entries += [(eid, "capodanno") for eid in groups["day31"] | groups["night31"]]
    elif month == 1:
        holiday_year, source = year - 1, "auto_gen"
        jan1 = days.get(1) or days.get("1") or {}
        entries = [(eid, "capodanno") for eid in jan1.get("giorno", [])]
    else:
        return

    entries = [(eid, h) for eid, h in entries if not str(eid).startswith(BOSS_PREFIX)]  # v25.9
    db.query(models.HolidayHistory).filter_by(year=holiday_year, source=source).delete()
    db.flush()
    for eid, holiday in entries:
        exists = db.query(models.HolidayHistory).filter_by(
            year=holiday_year, employee_id=eid, holiday=holiday
        ).first()
        if not exists:
            db.add(models.HolidayHistory(year=holiday_year, employee_id=eid, holiday=holiday, source=source))


# ---------------------------------------------------------------------
# Continuità col mese precedente (v25.27). Il motore riceve gli ultimi giorni del mese prima
# (dal salvato, oppure inseriti a mano) per non creare doppioni di riposi o troppi giorni di
# lavoro a cavallo dei due mesi.
# ---------------------------------------------------------------------

SHIFT_KINDS = ("giorno", "notte", "riposo", "ferie", "malattia")
TAIL_DAYS = 4


def _prev_month(year: int, month: int) -> tuple[int, int]:
    return (year - 1, 12) if month == 1 else (year, month - 1)


def _kind_on_day(days: dict, d: int, eid: str):
    entry = days.get(d) or days.get(str(d)) or {}
    for k in SHIFT_KINDS:
        if eid in (entry.get(k) or []):
            return k
    return None


def _tail_from_saved(db: Session, py: int, pm: int, worker_ids: list[str]) -> dict | None:
    days = _load_saved_days(db, py, pm)
    if days is None:
        return None
    nd = monthrange(py, pm)[1]
    tail = {}
    for eid in worker_ids:
        vals = [_kind_on_day(days, d, eid) for d in range(nd - TAIL_DAYS + 1, nd + 1)]
        while vals and vals[0] is None:   # si tiene il tratto finale con tutti i giorni noti
            vals.pop(0)
        if vals and all(v is not None for v in vals):
            tail[eid] = vals
    return tail or None


def _build_prev_tail(db: Session, year: int, month: int, worker_ids: list[str]):
    """(tail, fonte, dati_manuali): dal planning salvato del mese prima, altrimenti dagli ultimi
    giorni inseriti a mano; (None, None, None) se non c'è nulla."""
    py, pm = _prev_month(year, month)
    tail = _tail_from_saved(db, py, pm, worker_ids)
    if tail:
        return tail, "salvato", None
    row = db.query(models.ContinuityTail).filter_by(year=py, month=pm).first()
    if row:
        tail = {}
        for eid, vals in (row.data.get("shifts") or {}).items():
            suffix = []
            for v in reversed(list(vals)):    # si tiene il tratto finale con tutti i giorni noti
                if v not in SHIFT_KINDS:
                    break
                suffix.append(v)
            if eid in worker_ids and suffix:
                tail[eid] = suffix[::-1]
        return (tail or None), "manuale", row.data
    return None, None, None


def _synthesize_prev_december(db: Session, year: int, manual: dict | None) -> dict | None:
    """Gennaio senza dicembre salvato: la regola del 1° gennaio ha bisogno di chi ha lavorato
    Natale (dallo storico feste) e del 31 dicembre (dagli ultimi giorni inseriti a mano).
    Senza il 31 dicembre non si applica nulla."""
    if not manual:
        return None
    days = {}
    nat = [h.employee_id for h in db.query(models.HolidayHistory).filter_by(year=year - 1, holiday="natale")]
    if nat:
        days[24] = {"giorno": nat, "notte": []}
    for i, d in enumerate(manual.get("days") or []):
        entry = {"giorno": [], "notte": []}
        for eid, vals in (manual.get("shifts") or {}).items():
            v = vals[i] if i < len(vals) else None
            if v in entry:
                entry[v].append(eid)
        days[d] = entry
    return days if 31 in days else None


def _weekend_balance(db: Session, year: int, month: int, ids: list[str]) -> tuple[list, dict]:
    """v25.33: (mesi salvati usati, conto dei weekend) nei 12 mesi prima di year/month."""
    months = {}
    for ym in weekends_mod.window(year, month):
        days = _load_saved_days(db, *ym)
        if days:
            months[ym] = days
    return list(months), weekends_mod.balance(months, ids)


@app.get("/api/weekends/balance")
def weekend_balance(year: int, month: int):
    if not (1 <= month <= 12 and 2000 <= year <= 2100):
        raise HTTPException(400, "Mese non valido")
    db = db_session()
    try:
        ids = [e.id for e in _employees_in_order(db) if not e.is_titular]
        months, rows = _weekend_balance(db, year, month, ids)
        return {"months": [{"year": y, "month": m} for y, m in months],
                "rows": [{"employee_id": eid, **rows[eid]} for eid in ids]}
    finally:
        db.close()


def _generate_full(db: Session, year: int, month: int, chef_present: bool,
                    overtime_employee_ids: list[str] | None = None, overtime_max_extra: int = 0,
                    chef_substitute_ids: list[str] | None = None):
    """Genera il planning con il motore e applica sopra le correzioni
    manuali già salvate per quel mese. Punto unico usato da /generate,
    /export e /save, così il risultato è sempre identico ovunque venga
    richiesto (nessuna divergenza tra quello che vedi a schermo, quello
    che scarichi ed eventualmente quello che salvi).

    overtime_employee_ids / overtime_max_extra: selezione ad-hoc (non
    persistente) dei dipendenti disponibili per lo straordinario e del
    numero massimo di giorni extra concessi — vedi engine.py."""
    employees = _load_employees(db)
    constraints = _load_constraints_map(db, year, month)
    # v25.25: i nuovi agenti nel loro primo mese NON passano dal motore (resta com'è):
    # il motore genera la squadra normale e trainee.py li aggiunge sopra.
    trainees = [e for e in employees if trainee_mod.is_training(e, year, month)]
    trainee_ids = {e["id"] for e in trainees}
    worker_ids = [e["id"] for e in employees if not e.get("is_titular") and e["id"] not in trainee_ids]
    tail, tail_source, tail_manual = _build_prev_tail(db, year, month, worker_ids)
    # v25.28: chi può sostituire il capo titolare assente (default: Aggiunto e capo squadra)
    if chef_substitute_ids is None:
        chef_cands = [e["id"] for e in employees if (e.get("is_adjoint") or e.get("is_equipe"))
                      and not e.get("is_titular") and e["id"] not in trainee_ids]
    else:
        chef_cands = [i for i in chef_substitute_ids if i in worker_ids]
    prev_dec = None
    if month == 1:
        prev_dec = _load_saved_days(db, year - 1, 12) or _synthesize_prev_december(db, year, tail_manual)
    engine_constraints = {k: v for k, v in constraints.items() if k[1] not in trainee_ids}
    # v25.30: le correzioni a mano salvate del mese entrano nel motore PRIMA del calcolo, come
    # vincoli Giornata/Notte/Riposo: il motore organizza il resto intorno (prima venivano solo
    # sovrapposte dopo e potevano dare, per esempio, una Giornata subito dopo una Notte).
    # Non sostituiscono ferie, malattia, sostituzione capo o recupero dello stesso giorno.
    overrides = _load_overrides_map(db, year, month)
    for (d, eid), assignment in overrides.items():
        if eid in worker_ids and constraints.get((d, eid)) not in ("ferie", "malattia", "chef2", "recupero"):
            engine_constraints[(d, eid)] = assignment
    engine = ShiftEngine(
        [e for e in employees if e["id"] not in trainee_ids], year, month,
        engine_constraints, chef_present,
        overtime_ids=set(overtime_employee_ids or []),
        overtime_max_extra=overtime_max_extra,
        holiday_history=_load_holiday_history(db, before_year=year) if month == 12 else None,
        prev_december=prev_dec,
        prev_tail=tail,
        chef_candidates=chef_cands,
        weekend_excess={eid: r["excess"] for eid, r in
                        _weekend_balance(db, year, month, worker_ids)[1].items()},
    )
    started = time.monotonic()
    result = engine.generate(diagnose=False)   # v25.36: la spiegazione la dà _failure_detail
    elapsed = time.monotonic() - started
    result.tail_source = tail_source if tail else None
    if not result.ok:
        # detail strutturato: la UI usa "diagnosis" per spiegare la causa
        # più probabile invece del solo "Nessuna soluzione trovata" (vedi
        # ShiftEngine._diagnose in engine.py) — richiesta utente 2026-09-25.
        raise HTTPException(409, _failure_detail(db, engine, year, month, timed_out=elapsed >= 48))

    if trainees:
        trainee_mod.apply_trainees(result, trainees, constraints, year, month)

    # Restano sovrapposte anche dopo (senza effetto per quelle già rispettate dal motore):
    # servono per i nuovi agenti e per i giorni con ferie/malattia/capo/recupero.
    _apply_overrides(result.days, overrides)
    result.overrides_count = len(overrides)
    return employees, result


@app.post("/api/planning/generate")
def generate_planning(payload: schemas.GenerateIn, request: Request):
    db = db_session()
    try:
        _, result = _generate_full(
            db, payload.year, payload.month, payload.chef_present,
            overtime_employee_ids=payload.overtime_employee_ids,
            overtime_max_extra=payload.overtime_max_extra,
            chef_substitute_ids=payload.chef_substitute_ids,
        )
        return _hide_night_limits({
            "year": payload.year,
            "month": payload.month,
            "num_days": monthrange(payload.year, payload.month)[1],
            "days": result.days,
            "targets": result.targets,
            "night_targets": result.night_targets,
            # Giorni di riposo dovuti nel mese per dipendente (formula "Sacri 15"
            # pro-rata, esclusi ferie/malattia). Varia con le assenze del mese.
            "riposi_dovuti": result.riposi_dovuti,
            # {employee_id: [giorni]} — giorni di straordinario usati dal
            # solutore per trovare una soluzione, tra quelli concessi.
            "overtime_days": result.overtime_days,
            # v25.16: True = mese generato col ripiego dei blocchi da 3 (febbraio).
            "relaxed_block3": result.relaxed_block3,
            # v25.22: True = a febbraio sono servite fino a 4 persone di notte.
            "relaxed_night4": result.relaxed_night4,
            # v25.24: regola capo squadra (SSIAP 2) non insieme: saltata se sono più di 3,
            # altrimenti quanti turni li vedono comunque insieme.
            "ssiap_skipped": result.ssiap_skipped,
            "ssiap_overlaps": result.ssiap_overlaps,
            # v25.25: nuovi agenti in affiancamento: turni e quanti con >= 3 colleghi.
            "trainees": getattr(result, "trainees", {}),
            # v25.27: continuità col mese precedente: usata / scartata (non usciva) e da dove viene.
            # v25.28: sostituzione automatica del capo: chi e in quali giorni, e giorni rimasti scoperti.
            "chef_subs": result.chef_subs,
            "chef_uncovered": result.chef_uncovered,
            "tail_used": result.tail_used,
            "tail_dropped": result.tail_dropped,
            "tail_level": result.tail_level,
            "tail_source": getattr(result, "tail_source", None),
            # v25.30: giorni isolati ammessi per chi ha ferie/malattia (il mese non usciva) e
            # numero di correzioni a mano del mese rispettate dal calcolo.
            "jolly_relaxed": result.jolly_relaxed,
            "overrides_count": getattr(result, "overrides_count", 0),
        }, request)
    except HTTPException as e:
        if isinstance(e.detail, dict) and _is_limited(request):
            _hide_failure_limits(e.detail)
        raise
    finally:
        db.close()


@app.post("/api/planning/override")
def set_override(payload: schemas.OverrideIn):
    if payload.assignment not in ("giorno", "notte", "riposo"):
        raise HTTPException(400, "Assegnazione non valida")
    db = db_session()
    try:
        row = (
            db.query(models.PlanningOverride)
            .filter_by(year=payload.year, month=payload.month, day=payload.day, employee_id=payload.employee_id)
            .first()
        )
        if row:
            row.assignment = payload.assignment
        else:
            row = models.PlanningOverride(
                year=payload.year, month=payload.month, day=payload.day,
                employee_id=payload.employee_id, assignment=payload.assignment,
            )
            db.add(row)
        db.commit()
        return row.to_dict()
    finally:
        db.close()


@app.get("/api/planning/overrides")
def list_overrides(year: int, month: int):
    """Elenco delle correzioni manuali attualmente salvate per un mese —
    permette alla UI di mostrarle e farle cancellare, cosa che prima non
    era possibile (nessun modo di "disfare" una correzione manuale, che
    quindi restava applicata per sempre a ogni nuova generazione)."""
    db = db_session()
    try:
        rows = (
            db.query(models.PlanningOverride)
            .filter_by(year=year, month=month)
            .all()
        )
        return [o.to_dict() for o in rows]
    finally:
        db.close()


@app.delete("/api/planning/override/{override_id}")
def delete_override(override_id: int):
    db = db_session()
    try:
        row = db.query(models.PlanningOverride).get(override_id)
        if not row:
            raise HTTPException(404, "Correzione non trovata")
        db.delete(row)
        db.commit()
        return {"deleted": override_id}
    finally:
        db.close()


@app.delete("/api/planning/overrides")
def delete_all_overrides(year: int, month: int):
    """Azzera tutte le correzioni manuali salvate per un mese, così che le
    prossime generazioni tornino a rispecchiare esattamente il risultato
    puro del motore (nessuna correzione residua da sessioni precedenti)."""
    db = db_session()
    try:
        db.query(models.PlanningOverride).filter_by(year=year, month=month).delete()
        db.commit()
        return {"deleted_all": True}
    finally:
        db.close()


@app.post("/api/planning/export")
def export_excel_from_screen(payload: schemas.ExportIn):
    """v25.19: l'Excel viene costruito dal planning che l'utente ha sullo
    schermo, senza rilanciare il motore. Prima l'export ricalcolava tutto
    (20-45 secondi sul server) e, essendo il solutore non deterministico,
    poteva uscire diverso da quanto visto a video."""
    num_days = monthrange(payload.year, payload.month)[1]
    try:
        days_int = {int(k): v for k, v in payload.days.items()}
    except ValueError:
        raise HTTPException(400, "Giorni non validi")
    if set(days_int) != set(range(1, num_days + 1)):
        raise HTTPException(400, "Il planning deve contenere tutti i giorni del mese")
    for v in days_int.values():
        if not isinstance(v, dict):
            raise HTTPException(400, "Giorni non validi")
        for k in ("giorno", "notte", "riposo", "ferie", "malattia"):
            v[k] = [str(x) for x in (v.get(k) or [])]
        v["chef"] = v.get("chef") or None
    db = db_session()
    try:
        xlsx_bytes = build_excel(payload.year, payload.month, days_int, _load_employees(db),
                                 lang=payload.lang, overtime_days=payload.overtime_days or {})
        filename = f"Planning_{payload.year}_{payload.month:02d}.xlsx"
        return Response(
            content=xlsx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    finally:
        db.close()


@app.get("/api/planning/export")
def export_excel(
    year: int, month: int, chef_present: bool = True, lang: str = "IT",
    overtime_employee_ids: str = "", overtime_max_extra: int = 0,
):
    db = db_session()
    try:
        ot_ids = [x for x in overtime_employee_ids.split(",") if x]
        employees, result = _generate_full(
            db, year, month, chef_present,
            overtime_employee_ids=ot_ids, overtime_max_extra=overtime_max_extra,
        )
        xlsx_bytes = build_excel(year, month, result.days, employees, lang=lang,
                                  overtime_days=result.overtime_days)
        filename = f"Planning_{year}_{month:02d}.xlsx"
        return Response(
            content=xlsx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    finally:
        db.close()


# ---------------------------------------------------------------------
# Planning salvati (snapshot "definitivi" per mese, richiamabili in
# sola lettura — es. per controllare il fine mese precedente quando si
# genera quello successivo, senza doverlo rigenerare da capo).
# ---------------------------------------------------------------------

def _validated_plan(db: Session, year: int, month: int, plan: dict) -> dict:
    """v25.20: controlla e normalizza il planning inviato dalla pagina prima di
    salvarlo. Rifiuta (400) giorni mancanti o dipendenti sconosciuti, così uno
    snapshot rovinato non entra mai nel database."""
    nd = monthrange(year, month)[1]
    ids = {e.id for e in db.query(models.Employee).all()}

    def bad(msg: str):
        raise HTTPException(400, f"plan_invalid: {msg}")

    raw_days = plan.get("days")
    if not isinstance(raw_days, dict):
        bad("days")
    try:
        days = {int(k): v for k, v in raw_days.items()}
    except (TypeError, ValueError):
        bad("days")
    if set(days) != set(range(1, nd + 1)):
        bad("giorni mancanti")
    for d, v in days.items():
        if not isinstance(v, dict):
            bad(f"giorno {d}")
        for kind in ("giorno", "notte", "riposo", "ferie", "malattia"):
            lst = v.get(kind) or []
            if not isinstance(lst, list) or any(str(x) not in ids for x in lst):
                bad(f"giorno {d}: dipendente sconosciuto")
            v[kind] = [str(x) for x in lst]
        chef = v.get("chef")
        if chef is not None and str(chef) not in ids:
            bad(f"giorno {d}: capo sconosciuto")
        v["chef"] = str(chef) if chef else None

    def per_employee(name: str):
        data = plan.get(name)
        if not isinstance(data, dict) or any(k not in ids for k in data):
            bad(name)
        return data

    targets = per_employee("targets")
    riposi = per_employee("riposi_dovuti")
    night = per_employee("night_targets")
    if any(not isinstance(v, int) for v in list(targets.values()) + list(riposi.values())):
        bad("quote")

    overtime = plan.get("overtime_days") or {}
    if not isinstance(overtime, dict):
        bad("overtime_days")
    for eid, lst in overtime.items():
        if eid not in ids or not isinstance(lst, list) or any(not isinstance(x, int) or not 1 <= x <= nd for x in lst):
            bad("overtime_days")

    return {"days": days, "targets": targets, "night_targets": night,
            "riposi_dovuti": riposi, "overtime_days": overtime}


@app.post("/api/planning/save")
def save_planning(payload: schemas.SavePlanningIn):
    db = db_session()
    try:
        existing = (
            db.query(models.SavedPlanning)
            .filter_by(year=payload.year, month=payload.month)
            .first()
        )
        if existing and not payload.confirm_overwrite:
            # Il chiamante deve confermare esplicitamente la sovrascrittura
            # di un mese già salvato in precedenza.
            raise HTTPException(409, "already_saved")
        if existing and db.query(models.PlanningVariation).filter_by(
                year=payload.year, month=payload.month).count() > 0:
            # v25.8: risalvare rigenera il mese col motore e le variazioni
            # non corrisponderebbero più. Vanno annullate prima.
            raise HTTPException(409, "has_variations")

        if payload.plan is not None:
            # v25.20: si salva il planning che l'utente ha davanti, non un
            # ricalcolo (due calcoli dello stesso mese non sono identici).
            plan = _validated_plan(db, payload.year, payload.month, payload.plan)
        else:
            _, result = _generate_full(
                db, payload.year, payload.month, payload.chef_present,
                overtime_employee_ids=payload.overtime_employee_ids,
                overtime_max_extra=payload.overtime_max_extra,
            )
            plan = {"days": result.days, "targets": result.targets,
                    "night_targets": result.night_targets,
                    "riposi_dovuti": result.riposi_dovuti,
                    "overtime_days": result.overtime_days}
        num_days = monthrange(payload.year, payload.month)[1]

        row = existing or models.SavedPlanning(year=payload.year, month=payload.month)
        row.num_days = num_days
        row.chef_present = payload.chef_present
        row.days = plan["days"]
        row.targets = plan["targets"]
        row.night_targets = plan["night_targets"]
        row.riposi_dovuti = plan["riposi_dovuti"]
        row.overtime_days = plan["overtime_days"]
        row.saved_at = datetime.now(timezone.utc)
        if not existing:
            db.add(row)

        # Ricalcolo idempotente del "credito" giorni di recupero: cancella e
        # ricrea le righe RecoveryEarned per questo (year, month) da
        # result.overtime_days, così generazioni di prova ripetute prima del
        # salvataggio definitivo non accreditano giorni più volte — solo il
        # salvataggio "conta" ai fini del bilancio.
        db.query(models.RecoveryEarned).filter_by(
            year=payload.year, month=payload.month
        ).delete()
        for eid, days in (plan["overtime_days"] or {}).items():
            for d in days:
                db.add(models.RecoveryEarned(
                    year=payload.year, month=payload.month, day=d, employee_id=eid,
                ))

        # Le correzioni manuali di questo mese sono ormai "congelate" dentro
        # lo snapshot appena salvato (result.days le include già): non
        # servono più come righe separate. Tenerle era esattamente il bug
        # che faceva riapplicare per sempre, ad ogni nuova generazione,
        # correzioni fatte in sessioni passate — anche a distanza di
        # settimane — facendo sforare la quota mensile senza che l'utente
        # avesse toccato nulla di recente. Da qui in poi, dopo un
        # salvataggio riuscito, una nuova generazione dello stesso mese
        # riparte pulita dal solo motore.
        db.query(models.PlanningOverride).filter_by(
            year=payload.year, month=payload.month
        ).delete()

        _record_holidays(db, payload.year, payload.month, plan["days"])

        db.commit()
        db.refresh(row)
        return row.to_dict()
    finally:
        db.close()


@app.get("/api/planning/saved")
def list_saved_plannings():
    db = db_session()
    try:
        rows = (
            db.query(models.SavedPlanning)
            .order_by(models.SavedPlanning.year.desc(), models.SavedPlanning.month.desc())
            .all()
        )
        return [r.to_dict(include_days=False) for r in rows]
    finally:
        db.close()


@app.get("/api/planning/saved/{year}/{month}")
def get_saved_planning(year: int, month: int, request: Request):
    db = db_session()
    try:
        row = (
            db.query(models.SavedPlanning)
            .filter_by(year=year, month=month)
            .first()
        )
        if not row:
            raise HTTPException(404, "Nessun planning salvato per questo mese")
        return _hide_night_limits(_effective_saved(db, row), request)  # snapshot + variazioni (v25.8)
    finally:
        db.close()


@app.delete("/api/planning/saved/{year}/{month}")
def delete_saved_planning(year: int, month: int):
    """v25.14: elimina un planning salvato insieme a tutto ciò che nasce da
    quel salvataggio: variazioni, giorni di recupero maturati e le righe
    AUTOMATICHE dello storico Natale/Capodanno. Non tocca vincoli manuali,
    righe "manuale" dello storico feste, né il motore. Dalla v25.35 anche per gli utenti limitati."""
    db = db_session()
    try:
        row = db.query(models.SavedPlanning).filter_by(year=year, month=month).first()
        if not row:
            raise HTTPException(404, "Nessun planning salvato per questo mese")

        db.query(models.PlanningVariation).filter_by(year=year, month=month).delete()
        db.query(models.RecoveryEarned).filter_by(year=year, month=month).delete()
        if month == 12:
            db.query(models.HolidayHistory).filter_by(year=year, source="auto_dic").delete()
        elif month == 1:
            db.query(models.HolidayHistory).filter_by(year=year - 1, source="auto_gen").delete()
        db.delete(row)
        db.commit()
        return {"ok": True}
    finally:
        db.close()


# ---------------------------------------------------------------------
# Storico Natale/Capodanno (v25.4) — per la rotazione delle feste
# ---------------------------------------------------------------------

HOLIDAYS = ("natale", "capodanno")


@app.get("/api/holidays/history")
def list_holiday_history():
    db = db_session()
    try:
        rows = db.query(models.HolidayHistory).order_by(models.HolidayHistory.year.desc()).all()
        return [r.to_dict() for r in rows]
    finally:
        db.close()


@app.post("/api/holidays/history")
def add_holiday_history(payload: schemas.HolidayHistoryIn):
    if payload.holiday not in HOLIDAYS:
        raise HTTPException(400, "Festa non valida")
    db = db_session()
    try:
        if not db.query(models.Employee).get(payload.employee_id):
            raise HTTPException(404, "Dipendente non trovato")
        row = db.query(models.HolidayHistory).filter_by(
            year=payload.year, employee_id=payload.employee_id, holiday=payload.holiday
        ).first()
        if row:
            return row.to_dict()  # già presente: niente doppioni
        row = models.HolidayHistory(year=payload.year, employee_id=payload.employee_id,
                                    holiday=payload.holiday, source="manuale")
        db.add(row)
        db.commit()
        db.refresh(row)
        return row.to_dict()
    finally:
        db.close()


@app.delete("/api/holidays/history/{entry_id}")
def delete_holiday_history(entry_id: int):
    db = db_session()
    try:
        row = db.query(models.HolidayHistory).get(entry_id)
        if not row:
            raise HTTPException(404, "Voce non trovata")
        db.delete(row)
        db.commit()
        return {"deleted": entry_id}
    finally:
        db.close()


# ---------------------------------------------------------------------
# Continuità col mese precedente, saldo recuperi, storico feste (v25.27)
# ---------------------------------------------------------------------

@app.get("/api/continuity/{year}/{month}")
def get_continuity(year: int, month: int):
    """Cosa serve sapere prima di generare `year`/`month`: se il mese precedente è salvato o se
    ci sono già i suoi ultimi giorni, e se mancano saldo recuperi e storico feste."""
    if not 1 <= month <= 12:
        raise HTTPException(400, "Mese non valido")
    db = db_session()
    try:
        py, pm = _prev_month(year, month)
        prev_saved = db.query(models.SavedPlanning).filter_by(year=py, month=pm).first() is not None
        row = db.query(models.ContinuityTail).filter_by(year=py, month=pm).first()
        nd = monthrange(py, pm)[1]
        days = list(range(nd - TAIL_DAYS + 1, nd + 1))
        recovery_missing = (
            db.query(models.RecoveryOpening).count() == 0
            and db.query(models.SavedPlanning).count() == 0
            and db.query(models.RecoveryEarned).count() == 0
        )
        # anni dello storico feste che servono (solo dicembre e gennaio) e che non hanno nessuna riga
        wanted = [year - 1, year - 2, year - 3] if month == 12 else ([year - 1] if month == 1 else [])
        have = {h.year for h in db.query(models.HolidayHistory).all()}
        return {
            "prev_year": py, "prev_month": pm, "days": days,
            "prev_saved": prev_saved,
            "tail_saved": row is not None,
            "tail": (row.data.get("shifts") if row else {}) or {},
            "needs_tail": not prev_saved and row is None,
            "recovery_missing": recovery_missing,
            "history_years": [y for y in wanted if y not in have],
        }
    finally:
        db.close()


@app.put("/api/continuity/{year}/{month}")
def set_continuity(year: int, month: int, payload: schemas.ContinuityIn):
    """Salva gli ultimi giorni del mese PRECEDENTE a `year`/`month`."""
    if not 1 <= month <= 12:
        raise HTTPException(400, "Mese non valido")
    db = db_session()
    try:
        py, pm = _prev_month(year, month)
        ids = {e.id for e in db.query(models.Employee).all()}
        nd = monthrange(py, pm)[1]
        shifts = {}
        for eid, vals in payload.shifts.items():
            if eid not in ids:
                raise HTTPException(400, f"Dipendente non trovato: {eid}")
            if len(vals) != TAIL_DAYS:
                raise HTTPException(400, f"Servono {TAIL_DAYS} giorni per {eid}")
            clean = [v if v in SHIFT_KINDS else None for v in vals]
            if any(v is not None for v in clean):
                shifts[eid] = clean
        data = {"days": list(range(nd - TAIL_DAYS + 1, nd + 1)), "shifts": shifts}
        row = db.query(models.ContinuityTail).filter_by(year=py, month=pm).first()
        if row:
            row.data = data
            row.saved_at = datetime.now(timezone.utc)
        else:
            db.add(models.ContinuityTail(year=py, month=pm, data=data))
        db.commit()
        return {"ok": True, "people": len(shifts)}
    finally:
        db.close()


@app.delete("/api/continuity/{year}/{month}")
def delete_continuity(year: int, month: int):
    db = db_session()
    try:
        py, pm = _prev_month(year, month)
        db.query(models.ContinuityTail).filter_by(year=py, month=pm).delete()
        db.commit()
        return {"ok": True}
    finally:
        db.close()


@app.get("/api/recovery/opening")
def get_recovery_opening():
    db = db_session()
    try:
        return {r.employee_id: r.days for r in db.query(models.RecoveryOpening).all()}
    finally:
        db.close()


@app.put("/api/recovery/opening")
def set_recovery_opening(payload: schemas.RecoveryOpeningIn):
    """Imposta il saldo iniziale dei recuperi (giorni già maturati prima del programma)."""
    db = db_session()
    try:
        ids = {e.id for e in db.query(models.Employee).all()}
        for eid, days in payload.values.items():
            if eid not in ids:
                raise HTTPException(400, f"Dipendente non trovato: {eid}")
            if not 0 <= days <= 365:
                raise HTTPException(400, "Giorni di recupero non validi")
        for eid, days in payload.values.items():
            row = db.query(models.RecoveryOpening).get(eid)
            if row:
                row.days = days
            else:
                db.add(models.RecoveryOpening(employee_id=eid, days=days))
        db.commit()
        return {"ok": True}
    finally:
        db.close()


@app.put("/api/holidays/history/year/{year}")
def set_holiday_year(year: int, payload: schemas.HolidayYearIn):
    """Chi ha lavorato Natale e Capodanno in un anno (dicembre di `year`): sostituisce le righe
    inserite a mano per quell'anno; quelle automatiche (da planning salvati) non si toccano."""
    if not 2000 <= year <= 2100:
        raise HTTPException(400, "Anno non valido")
    db = db_session()
    try:
        ids = {e.id for e in db.query(models.Employee).all()}
        wanted = {"natale": payload.natale, "capodanno": payload.capodanno}
        for holiday, eids in wanted.items():
            for eid in eids:
                if eid not in ids:
                    raise HTTPException(400, f"Dipendente non trovato: {eid}")
        db.query(models.HolidayHistory).filter_by(year=year, source="manuale").delete()
        db.flush()
        for holiday, eids in wanted.items():
            for eid in dict.fromkeys(eids):
                if not db.query(models.HolidayHistory).filter_by(year=year, employee_id=eid, holiday=holiday).first():
                    db.add(models.HolidayHistory(year=year, employee_id=eid, holiday=holiday, source="manuale"))
        db.commit()
        return {"ok": True}
    finally:
        db.close()


# Serve il frontend statico (index.html, style.css, app.js)
app.mount("/", StaticFiles(directory="frontend", html=True), name="frontend")
