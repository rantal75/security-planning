"""weekends.py — Conto dei weekend lavorati negli ultimi 12 mesi (v25.33).

Legge solo i planning SALVATI (giorni effettivi, variazioni comprese) e dice chi ha
lavorato più weekend della media. Il motore usa lo scarto per far ruotare i weekend
(vedi `weekend_excess` in engine.py). Nessun dato salvato = nessun effetto.
"""

from __future__ import annotations

from calendar import monthrange
from datetime import date, timedelta

WINDOW_MONTHS = 12


def window(year: int, month: int) -> list[tuple[int, int]]:
    """I 12 mesi prima di (year, month), dal più vecchio."""
    k = year * 12 + month - 1
    return [((k - i) // 12, (k - i) % 12 + 1) for i in range(WINDOW_MONTHS, 0, -1)]


def _kind(days: dict, d: int, eid: str):
    rd = days.get(d) or days.get(str(d)) or {}
    for k in ("giorno", "notte", "riposo", "ferie", "malattia"):
        if eid in (rd.get(k) or []):
            return k
    return None


def balance(months: dict[tuple[int, int], dict], ids: list[str]) -> dict[str, dict]:
    """months: {(anno, mese): days}. Per ogni persona: worked (turno di sabato O di
    domenica), free (riposo sabato E domenica), excess (weekend lavorati in più, o in meno
    se negativo, rispetto alla media della squadra). Il confronto è in proporzione ai
    weekend in cui la persona era disponibile: quelli in ferie/malattia, o prima del suo
    arrivo, non contano. Un weekend a cavallo di due mesi conta se sono salvati entrambi."""
    out = {eid: {"worked": 0, "free": 0, "excess": 0.0} for eid in ids}
    for (y, m), days in months.items():
        for d in range(1, monthrange(y, m)[1] + 1):
            sat = date(y, m, d)
            if sat.weekday() != 5:
                continue
            sun = sat + timedelta(days=1)
            sun_days = months.get((sun.year, sun.month))
            if sun_days is None:
                continue
            for eid in ids:
                kinds = (_kind(days, d, eid), _kind(sun_days, sun.day, eid))
                if "giorno" in kinds or "notte" in kinds:
                    out[eid]["worked"] += 1
                elif kinds == ("riposo", "riposo"):
                    out[eid]["free"] += 1
    worked = sum(r["worked"] for r in out.values())
    total = worked + sum(r["free"] for r in out.values())
    if total:
        rate = worked / total
        for r in out.values():
            r["excess"] = round(r["worked"] - (r["worked"] + r["free"]) * rate, 2)
    return out
