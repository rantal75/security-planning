"""trainee.py — Nuovo agente in affiancamento (v25.25).

Il motore (engine.py) NON viene toccato e NON vede il nuovo agente: nel suo primo
mese genera il planning della squadra normale. Qui il nuovo agente viene aggiunto
"sopra", come soprannumerario (non conta nella copertura minima), in turni dove con
lui siano almeno MIN_TEAM persone (lui compreso), preferendo i turni in cui la
presenza normale (4 di giorno, 3 di notte, lui compreso) non viene superata.
Se in un turno i colleghi sono meno, ci va solo quando non si può fare diversamente.

Per il resto segue le regole personali di tutti gli altri: nessuna Giornata dopo una
Notte, 2 riposi dopo un blocco di notti, mai 4 giorni di lavoro o di riposo di fila,
niente giorno isolato, quota di giorni di lavoro (formula "Sacri 15"), almeno 4
Giornate dal lunedì al venerdì, notti come chi non ha preferenze. Ferie, malattia e
vincoli manuali messi per lui valgono come per gli altri. Se con le sue assenze le
regole non bastano, si allentano a gradini (vedi _solve) invece di fallire.
"""

from __future__ import annotations

import calendar
from datetime import date

from ortools.sat.python import cp_model

from .engine import JOLLY_NIGHTS, MIN_WEEKDAY_DAYS, NO_PREF_NIGHTS, NOMINAL_WORK_DAYS

MIN_TEAM = 3                # persone nel turno, LUI COMPRESO ("tre con lui")
MIN_COLLEAGUES = MIN_TEAM - 1
NORMAL_MAX = {"giorno": 4, "notte": 3}   # presenza massima normale, lui compreso
TEAM_FULL_SCORE = 1000      # >= MIN_COLLEAGUES colleghi e presenza normale rispettata
TEAM_OVER_SCORE = 600       # >= MIN_COLLEAGUES colleghi ma con lui si supera il massimo
TEAM_PARTIAL_SCORE = 100    # per ogni collega, se sono meno di MIN_COLLEAGUES
# v25.32: weekend liberi (sabato e domenica senza turni), come per gli altri nel motore:
# almeno 2 nel mese, se possibile. Regola MORBIDA (premio), mai causa di "nessuna soluzione".
# Il premio per 2 weekend liberi vale più di 5 turni spostati sopra la presenza normale
# (5 x (1000 - 600) = 2000), quindi pesa più di "non superare il massimo"; il motore
# garantisce già almeno 2 persone per turno, per cui "tre con lui" resta sempre rispettata.
WEEKEND_TWO_FREE_BONUS = 2500
WEEKEND_FREE_BONUS = 30     # per ogni weekend libero (come nel motore)
MIN_FREE_WEEKENDS = 2


def is_training(emp: dict, year: int, month: int) -> bool:
    """Il nuovo agente è in affiancamento solo nel mese indicato in `new_from`."""
    return (not emp.get("is_titular")) and emp.get("new_from") == f"{year}-{month:02d}"


def _quota(nd: int, absent_days: int) -> tuple[int, int]:
    """Giorni di lavoro e di riposo dovuti: stessa formula del motore (Sacri 15)."""
    riposo_teorico = nd - NOMINAL_WORK_DAYS
    presenza = nd - absent_days
    riposo_dovuto = int((presenza * riposo_teorico / nd) + 0.5)
    return max(0, presenza - riposo_dovuto), riposo_dovuto


def _solve(nd, year, month, regs_g, regs_n, cons, target, jolly, level):
    """level 0 = tutte le regole; 1 = senza ritmo 2-2 e rientro dalle ferie;
    2 = senza minimo di Giornate feriali e senza limiti sulle notti;
    3 = solo sicurezza fisica, quota come massimo."""
    m = cp_model.CpModel()
    g = {d: m.NewBoolVar(f"g{d}") for d in range(1, nd + 1)}
    n = {d: m.NewBoolVar(f"n{d}") for d in range(1, nd + 1)}
    work, rest, absent = {}, {}, {}
    for d in range(1, nd + 1):
        absent[d] = 1 if cons.get(d) in ("ferie", "malattia") else 0
        work[d] = m.NewBoolVar(f"w{d}")
        rest[d] = m.NewBoolVar(f"r{d}")
        m.Add(g[d] + n[d] <= 1)
        m.Add(work[d] == g[d] + n[d])
        m.Add(rest[d] == 1 - work[d] - absent[d])
        if absent[d] or cons.get(d) in ("riposo", "recupero"):
            m.Add(work[d] == 0)
        if cons.get(d) == "giorno":
            m.Add(g[d] == 1)
        if cons.get(d) == "notte":
            m.Add(n[d] == 1)

    # sicurezza fisica (sempre)
    for d in range(1, nd):
        m.Add(n[d] + g[d + 1] <= 1)
    for d in range(1, nd - 1):
        m.Add(work[d + 2] == 0).OnlyEnforceIf([n[d], work[d + 1].Not()])
    for d in range(1, nd - 2):
        m.Add(sum(work[d + i] for i in range(4)) <= 3)

    if level <= 1:
        for d in range(1, nd - 2):
            m.Add(sum(rest[d + i] for i in range(4)) <= 3)
    if level == 0:
        for d in range(1, nd):
            if absent[d] and not absent.get(d + 1, 0):
                r = d + 1
                while r <= nd and cons.get(r) in ("riposo", "recupero"):
                    r += 1
                if r <= nd and not absent.get(r, 0):
                    m.Add(work[r] == 1)
        if not jolly:
            for d in range(2, nd):
                if not (absent[d - 1] or absent[d + 1]):
                    m.AddBoolOr([work[d - 1].Not(), rest[d].Not(), work[d + 1].Not()])
                m.AddBoolOr([rest[d - 1].Not(), work[d].Not(), rest[d + 1].Not()])

    if level <= 1:
        weekdays = [d for d in range(1, nd + 1) if date(year, month, d).weekday() < 5]
        req = MIN_WEEKDAY_DAYS * target // NOMINAL_WORK_DAYS if jolly else MIN_WEEKDAY_DAYS
        m.Add(sum(g[d] for d in weekdays) >= min(req, target))
        n_min, n_max = JOLLY_NIGHTS if jolly else NO_PREF_NIGHTS
        m.AddLinearConstraint(sum(n[d] for d in range(1, nd + 1)), min(n_min, target), n_max)

    if level >= 3:
        m.Add(sum(work[d] for d in range(1, nd + 1)) <= target)
    else:
        m.Add(sum(work[d] for d in range(1, nd + 1)) == target)

    def score(regs, kind):
        if regs < MIN_COLLEAGUES:
            return TEAM_PARTIAL_SCORE * regs
        return TEAM_FULL_SCORE if regs + 1 <= NORMAL_MAX[kind] else TEAM_OVER_SCORE

    # v25.32: weekend liberi (stessa definizione del motore: sabato e domenica senza turni;
    # il premio per arrivare a 2 vale solo senza ferie/malattia nel mese, come nel motore).
    bonus = []
    free_weekends = []
    for d in range(1, nd):
        if date(year, month, d).weekday() == 5:
            fw = m.NewBoolVar(f"fw{d}")
            m.Add(fw <= 1 - work[d])
            m.Add(fw <= 1 - work[d + 1])
            m.Add(fw >= (1 - work[d]) + (1 - work[d + 1]) - 1)
            free_weekends.append(fw)
            bonus.append(fw * WEEKEND_FREE_BONUS)
    if free_weekends and not jolly:
        two = m.NewBoolVar("two_free_weekends")
        m.Add(sum(free_weekends) >= MIN_FREE_WEEKENDS).OnlyEnforceIf(two)
        bonus.append(two * WEEKEND_TWO_FREE_BONUS)

    m.Maximize(sum(g[d] * score(regs_g[d], "giorno") + n[d] * score(regs_n[d], "notte")
                   for d in range(1, nd + 1)) + sum(bonus))

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10
    solver.parameters.num_search_workers = 1   # risultato sempre identico a parità di dati
    solver.parameters.random_seed = 1
    status = solver.Solve(m)
    if status not in (cp_model.FEASIBLE, cp_model.OPTIMAL):
        return None
    out = {}
    for d in range(1, nd + 1):
        if solver.Value(g[d]):
            out[d] = "giorno"
        elif solver.Value(n[d]):
            out[d] = "notte"
        elif absent[d]:
            out[d] = cons[d]
        else:
            out[d] = "riposo"
    return out


def apply_trainees(result, trainees: list[dict], constraints: dict, year: int, month: int) -> dict:
    """Aggiunge i nuovi agenti al planning già generato dal motore (`result.days` e le
    quote). Ritorna {id: {shifts, with_team, min_colleagues, relaxed}}."""
    nd = calendar.monthrange(year, month)[1]
    # colleghi per turno PRIMA di aggiungere chiunque: un altro nuovo agente non conta
    regs_g = {d: len(result.days[d]["giorno"]) for d in range(1, nd + 1)}
    regs_n = {d: len(result.days[d]["notte"]) for d in range(1, nd + 1)}
    info = {}
    for emp in trainees:
        eid = emp["id"]
        cons = {d: t for (d, e), t in constraints.items() if e == eid}
        abs_days = sum(1 for t in cons.values() if t in ("ferie", "malattia"))
        target, rest_due = _quota(nd, abs_days)
        plan, level = None, 0
        while plan is None and level <= 3:
            plan = _solve(nd, year, month, regs_g, regs_n, cons, target, abs_days > 0, level)
            if plan is None:
                level += 1
        if plan is None:   # non dovrebbe succedere: solo giorni di riposo, la UI lo segnala
            plan = {d: ("riposo" if cons.get(d) not in ("ferie", "malattia") else cons[d]) for d in range(1, nd + 1)}
            level = 4
        for d, kind in plan.items():
            result.days[d][kind].append(eid)
        shifts = sum(1 for k in plan.values() if k in ("giorno", "notte"))
        regs = {"giorno": regs_g, "notte": regs_n}
        with_team = sum(1 for d, k in plan.items() if k in regs and regs[k][d] >= MIN_COLLEAGUES)
        over_max = sum(1 for d, k in plan.items() if k in regs and regs[k][d] + 1 > NORMAL_MAX[k])
        result.targets[eid] = target
        result.riposi_dovuti[eid] = rest_due
        result.night_targets[eid] = JOLLY_NIGHTS if abs_days else NO_PREF_NIGHTS
        free_we = sum(1 for d in range(1, nd) if date(year, month, d).weekday() == 5
                      and plan[d] not in ("giorno", "notte") and plan[d + 1] not in ("giorno", "notte"))
        info[eid] = {"shifts": shifts, "with_team": with_team, "over_max": over_max,
                     "min_team": MIN_TEAM, "relaxed": level, "free_weekends": free_we}
    result.trainees = info
    return info
