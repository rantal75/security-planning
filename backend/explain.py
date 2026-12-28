"""explain.py — Perché il planning non esce, in modo preciso (v25.36).

Si usa SOLO quando il motore ha già detto che il mese è impossibile: non decide nulla e non
cambia il calcolo. Cerca, nell'ordine:

1. persone i cui vincoli a mano (Riposo, Giornata, Notte, capo, recupero) si contraddicono con
   le regole personali: trova il gruppo più piccolo di giorni e di regole in conflitto e quali
   vincoli basta togliere. Le regole sono quelle del motore con TUTTI i ripieghi già concessi
   (blocchi da 3 allentati, jolly liberi, niente mese precedente): se una persona è impossibile
   qui, lo è anche per il motore. Se si cambia una regola personale in engine.py, va
   cambiata anche qui (prova: confronto casuale con il motore, vedi CLAUDE.md v25.36);
2. giorni con troppe poche persone, o con troppi turni imposti;
3. squadra troppo piccola per il mese.

Le correzioni proposte vengono poi provate con il motore (verify_fixes).
"""

from __future__ import annotations

from datetime import date
from itertools import combinations

from ortools.sat.python import cp_model

from .engine import CAPODANNO_DAY, FIXED_HOLIDAYS, NATALE_DAYS, holiday_groups_from_december

ABSENCE = ("ferie", "malattia")
OFF = ("riposo", "recupero")
# Dalla regola più complicata alla più semplice: si prova a farne a meno in quest'ordine, così
# la spiegazione usa, se può, le regole più facili da capire.
RULES = ("block3", "weekday", "nights", "days", "quota", "holiday", "iso_rest", "iso_work",
         "return", "rest4", "work4", "chef", "rest2", "day_after_night")
MIN_PER_SHIFT = 2
MAX_FIX_PAIRS = 120


class _Person:
    """Regole personali di un dipendente, come nel motore (vedi nota in testa)."""

    def __init__(self, engine, eid: str):
        self.e, self.eid = engine, eid
        self.nd = engine.num_days
        mine = {d: t for (d, x), t in engine.manual_constraints.items() if x == eid}
        self.absent = {d for d, t in mine.items() if t in ABSENCE}
        self.entries = {d: t for d, t in mine.items() if t not in ABSENCE}
        self.target = engine.targets[eid]
        self.jolly = engine.is_jolly[eid]
        self.group = None
        if engine.holiday_rule and engine.month == 1 and engine.prev_december is not None:
            g = holiday_groups_from_december(engine.prev_december)
            self.group = eid in g["natale"] or eid in g["night31"]

    def may_be_chef(self, d: int) -> bool:
        """Il motore potrebbe continuare da solo la sostituzione del capo quel giorno: in quel
        caso i 2 riposi non sono certi e la regola non si usa (mai accuse sbagliate)."""
        e = self.e
        if d > self.nd or not e.titular or self.eid not in (e.chef_candidates or []):
            return False
        return (date(e.year, e.month, d).weekday() < 5 and (d, e.month) not in FIXED_HOLIDAYS
                and e.manual_constraints.get((d, e.titular["id"])) is not None)

    def possible(self, entries: dict, rules=RULES, strict: bool = False) -> bool:
        """strict = anche le regole di ritmo che il motore toglie per ultime ai jolly."""
        nd, e, rules = self.nd, self.e, set(rules)
        if self.target == 0:
            return not any(t in ("giorno", "notte", "chef2") for t in entries.values())
        m = cp_model.CpModel()
        g, n, work, rest = {}, {}, {}, {}
        for d in range(1, nd + 1):
            g[d], n[d] = m.NewBoolVar(""), m.NewBoolVar("")
            m.Add(g[d] + n[d] <= 1)
            work[d] = g[d] + n[d]
            rest[d] = 1 - work[d] - (1 if d in self.absent else 0)
            if d in self.absent:
                m.Add(work[d] == 0)
            t = entries.get(d)
            if t in OFF:
                m.Add(work[d] == 0)
            elif t in ("giorno", "chef2"):
                m.Add(g[d] == 1)
            elif t == "notte":
                m.Add(n[d] == 1)
        if "quota" in rules:
            extra = e.overtime_max_extra if self.eid in e.overtime_ids else 0
            m.AddLinearConstraint(sum(work.values()), self.target, self.target + extra)
        if "nights" in rules:
            m.AddLinearConstraint(sum(n.values()), *e.night_targets[self.eid])
        if "days" in rules and e.day_targets.get(self.eid):
            m.AddLinearConstraint(sum(g.values()), *e.day_targets[self.eid])
        if "weekday" in rules and e.weekday_min.get(self.eid, 0) > 0:
            m.Add(sum(g[d] for d in g if date(e.year, e.month, d).weekday() < 5) >= e.weekday_min[self.eid])
        if "day_after_night" in rules:
            for d in range(1, nd):
                m.Add(n[d] + g[d + 1] <= 1)
        if "rest2" in rules:      # n[d] e non work[d+1]  ->  non work[d+2]
            for d in range(1, nd - 1):
                m.Add(n[d] - work[d + 1] + work[d + 2] <= 1)
        if "work4" in rules:
            for d in range(1, nd - 2):
                m.Add(sum(work[d + i] for i in range(4)) <= 3)
        if "rest4" in rules:
            for d in range(1, nd - 2):
                m.Add(sum(rest[d + i] for i in range(4)) <= 3)
        if "return" in rules:
            for d in range(1, nd):
                if d in self.absent and d + 1 not in self.absent:
                    r = d + 1
                    while r <= nd and entries.get(r) in OFF:
                        r += 1
                    if r <= nd and r not in self.absent:
                        m.Add(work[r] == 1)
        if "chef" in rules:
            for d, t in entries.items():
                if t == "chef2" and entries.get(d + 1) != "chef2" and not self.may_be_chef(d + 1):
                    for k in (1, 2):
                        if d + k <= nd:
                            m.Add(work[d + k] == 0)
        if "holiday" in rules and e.holiday_rule:
            if e.month == 12:
                for d in NATALE_DAYS:
                    m.Add(work[d] + work[CAPODANNO_DAY] <= 1)
            elif self.group:
                m.Add(g[1] == 0)
        rhythm = not self.jolly or strict
        if rhythm and "iso_rest" in rules:
            for d in range(2, nd):
                if d - 1 not in self.absent and d + 1 not in self.absent:
                    m.Add(work[d - 1] + rest[d] + work[d + 1] <= 2)
        if rhythm and "iso_work" in rules:
            for d in range(2, nd):
                m.Add(rest[d - 1] + work[d] + rest[d + 1] <= 2)
        if not self.jolly and "block3" in rules:   # 1 o 2 blocchi da 3 (con il ripiego del motore)
            blocks = []
            for d in range(1, nd - 1):
                b = m.NewBoolVar("")
                before = work[d - 1] if d > 1 else 0
                for x in (work[d], work[d + 1], work[d + 2], 1 - before):
                    m.Add(b <= x)
                m.Add(b >= work[d] + work[d + 1] + work[d + 2] - before - 2)
                blocks.append(b)
            m.AddLinearConstraint(sum(blocks), 1, 2)
        s = cp_model.CpSolver()
        s.parameters.num_search_workers = 1
        s.parameters.max_time_in_seconds = 3
        return s.Solve(m) != cp_model.INFEASIBLE   # nel dubbio: possibile (nessuna accusa)

    def conflict(self):
        """(giorni imposti, regole): il gruppo più piccolo che basta a rendere impossibile il mese."""
        rules, entries = list(RULES), dict(self.entries)
        for r in RULES:
            less = [x for x in rules if x != r]
            if not self.possible(entries, less):
                rules = less
        for d in sorted(entries, reverse=True):
            less = {k: v for k, v in entries.items() if k != d}
            if not self.possible(less, rules):
                entries = less
        for r in list(rules):      # con meno giorni può servire qualche regola in meno
            less = [x for x in rules if x != r]
            if not self.possible(entries, less):
                rules = less
        return entries, rules

    def fixes(self, involved: dict) -> list[dict]:
        """Gruppi di vincoli da togliere (uno solo se basta, altrimenti due)."""
        def without(days):
            return {d: t for d, t in self.entries.items() if d not in days}
        out = [(d,) for d in sorted(self.entries) if self.possible(without((d,)))]
        if not out:
            pairs = [p for p in combinations(sorted(self.entries), 2) if p[0] in involved or p[1] in involved]
            out = [p for p in pairs[:MAX_FIX_PAIRS] if self.possible(without(p))]
        # prima quelle che rispettano anche il ritmo normale e toccano i giorni del conflitto
        rows = [{"days": list(p), "natural": self.possible(without(p), strict=True)} for p in out]
        rows.sort(key=lambda r: (not r["natural"], not all(d in involved for d in r["days"])))
        return rows[:4]

    def near_absences(self, days) -> list[dict]:
        """Ferie/malattia vicine ai giorni del conflitto (o tutte, se non ci sono giorni imposti)."""
        out, run = [], []
        for d in sorted(self.absent) + [0]:
            if run and d == run[-1] + 1:
                run.append(d)
                continue
            if run and (not days or any(run[0] - 4 <= x <= run[-1] + 4 for x in days)):
                out.append({"from": run[0], "to": run[-1],
                            "type": self.e.manual_constraints[(run[0], self.eid)]})
            run = [d]
        return out


def _day_problems(engine) -> list[dict]:
    ids = [w["id"] for w in engine.workers]
    mc = engine.manual_constraints
    max_g, max_n = (5, 4) if engine.is_overflow else (4, 3)
    if engine.month == 2:
        max_n = 4
    out = []
    for d in range(1, engine.num_days + 1):
        kinds = {i: mc.get((d, i)) for i in ids}
        off = [i for i in ids if kinds[i] in ABSENCE + OFF or engine.targets[i] == 0]
        chief = [i for i in ids if kinds[i] == "chef2"]
        free = len(ids) - len(off) - (1 if chief else 0)
        if free < 2 * MIN_PER_SHIFT:
            out.append({"kind": "day_short", "day": d, "available": free, "needed": 2 * MIN_PER_SHIFT,
                        "people": [{"employee_id": i, "type": kinds[i]} for i in off if kinds[i]],
                        "remove": 2 * MIN_PER_SHIFT - free,
                        "fixes": [{"entries": [{"day": d, "employee_id": i, "type": kinds[i]}]}
                                  for i in off if kinds[i] in OFF and free == 2 * MIN_PER_SHIFT - 1][:4]})
        for shift, top, types in (("giorno", max_g, ("giorno", "chef2")), ("notte", max_n, ("notte",))):
            forced = [i for i in ids if kinds[i] in types]
            if len(forced) > top:
                out.append({"kind": "day_many", "day": d, "shift": shift, "forced": len(forced), "max": top,
                            "people": [{"employee_id": i, "type": kinds[i]} for i in forced],
                            "remove": len(forced) - top,
                            "fixes": [{"entries": [{"day": d, "employee_id": i, "type": kinds[i]}]}
                                      for i in forced if kinds[i] != "chef2" and len(forced) == top + 1][:4]})
    return out


def explain(engine) -> list[dict]:
    """Problemi trovati, senza lanciare il motore (meno di un secondo o pochi secondi)."""
    problems = []
    for w in engine.workers:
        p = _Person(engine, w["id"])
        if p.possible(p.entries):
            continue
        entries, rules = p.conflict()
        row = lambda d: {"day": d, "employee_id": p.eid, "type": p.entries[d]}
        problems.append({
            "kind": "person", "employee_id": p.eid, "rules": rules,
            "entries": [row(d) for d in sorted(entries)], "absences": p.near_absences(entries),
            "target": p.target, "nights": list(engine.night_targets[p.eid]),
            "days_range": list(engine.day_targets.get(p.eid) or []),
            "weekday_min": engine.weekday_min.get(p.eid, 0),
            "fixes": [{"entries": [row(d) for d in f["days"]], "natural": f["natural"]} for f in p.fixes(entries)],
        })
    problems += _day_problems(engine)
    total = sum(engine.targets.values()) + len(engine.overtime_ids) * engine.overtime_max_extra
    needed = 2 * MIN_PER_SHIFT * engine.num_days
    if total < needed:
        problems.append({"kind": "team_short", "shifts": total, "needed": needed, "fixes": []})
    return problems


def tight_days(engine, top: int = 4) -> list[dict]:
    """I giorni con meno persone disponibili: aiuto quando non c'è una causa unica."""
    ids = [w["id"] for w in engine.workers]
    rows = []
    for d in range(1, engine.num_days + 1):
        off = sum(1 for i in ids if engine.manual_constraints.get((d, i)) in ABSENCE + OFF)
        rows.append({"day": d, "available": len(ids) - off, "off": off})
    rows = [r for r in rows if r["off"]]
    return sorted(rows, key=lambda r: (r["available"], r["day"]))[:top]


def verify_fixes(problems: list[dict], month_ok, limit: int = 4) -> None:
    """Prova le correzioni con il motore vero: month_ok({(giorno, id)}) -> bool, senza quei
    vincoli. Con più problemi insieme si toglie anche la prima correzione degli altri."""
    def slots(fix):
        return {(x["day"], x["employee_id"]) for x in fix["entries"]}
    if any(not p["fixes"] for p in problems):
        return     # c'è almeno un problema che non si risolve togliendo un vincolo
    done = 0
    for p in problems:
        others = set().union(*(slots(q["fixes"][0]) for q in problems if q is not p))
        for f in p["fixes"]:
            if done >= limit:
                return
            done += 1
            f["verified"] = bool(month_ok(slots(f) | others))
        p["fixes"].sort(key=lambda f: not f.get("verified", False))

