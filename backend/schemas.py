"""schemas.py — Schemi Pydantic per l'API (validazione input/output)."""

from typing import Optional

from pydantic import BaseModel, Field

# NOTA (2026-09-25): campi "overtime_*" — selezione ad-hoc, valida per una
# sola generazione/salvataggio, dei dipendenti disponibili per lo
# straordinario e del numero massimo di giorni extra concessi. Non è un
# attributo fisso del dipendente (scelta B, confermata dall'utente):
# l'elenco va passato esplicitamente ad ogni chiamata che deve tenerne
# conto (generate/export/save).


class EmployeeIn(BaseModel):
    first_name: str
    last_name: str
    pref_night: bool = False
    pref_day: bool = False
    pref_33: bool = False
    pref_weekend: bool = False
    extra_block3: bool = False  # v25.34
    is_titular: bool = False
    is_adjoint: bool = False
    is_equipe: bool = False
    is_temp: bool = False
    custom_weight: Optional[int] = None
    new_from: Optional[str] = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")  # v25.25


class EmployeeOut(EmployeeIn):
    id: str


class EmployeeOrderIn(BaseModel):
    ids: list[str]  # id dei dipendenti nell'ordine voluto


class ConstraintIn(BaseModel):
    year: int
    month: int = Field(ge=1, le=12)
    day_from: int = Field(ge=1, le=31)
    day_to: int = Field(ge=1, le=31)
    employee_id: str
    type: str  # giorno/notte/riposo/ferie/malattia/chef2/recupero


class OverrideIn(BaseModel):
    year: int
    month: int = Field(ge=1, le=12)
    day: int = Field(ge=1, le=31)
    employee_id: str
    assignment: str  # giorno/notte/riposo


class GenerateIn(BaseModel):
    year: int
    month: int = Field(ge=1, le=12)
    chef_present: bool = True
    # v25.28: chi può sostituire il capo titolare quando è assente. None = Aggiunto e capo squadra;
    # lista vuota = nessuna sostituzione automatica.
    chef_substitute_ids: Optional[list[str]] = None
    overtime_employee_ids: list[str] = Field(default_factory=list)
    overtime_max_extra: int = 0


class ExportIn(BaseModel):
    """Planning già mostrato a schermo, da trasformare in Excel (v25.19)."""
    year: int
    month: int = Field(ge=1, le=12)
    days: dict  # {"1": {"giorno": [...], "notte": [...], "riposo": [...], ...}}
    overtime_days: dict = Field(default_factory=dict)
    lang: str = "IT"


class ContinuityIn(BaseModel):
    """v25.27: ultimi giorni del mese precedente, per dipendente (dal più vecchio al più recente)."""
    shifts: dict[str, list[Optional[str]]]


class RecoveryOpeningIn(BaseModel):
    values: dict[str, int]  # employee_id -> giorni di recupero già maturati


class HolidayYearIn(BaseModel):
    natale: list[str] = Field(default_factory=list)
    capodanno: list[str] = Field(default_factory=list)


class HolidayHistoryIn(BaseModel):
    year: int = Field(ge=2000, le=2100)  # anno del dicembre
    employee_id: str
    holiday: str  # natale/capodanno


class AbsenceVariationIn(BaseModel):
    """v25.8: assenza aggiunta a un planning già salvato."""
    year: int
    month: int = Field(ge=1, le=12)
    day_from: int = Field(ge=1, le=31)
    day_to: int = Field(ge=1, le=31)
    employee_id: str
    absence_type: str  # malattia/ferie


class SubstitutionIn(BaseModel):
    """v25.8: un collega di riposo copre il turno di un assente."""
    year: int
    month: int = Field(ge=1, le=12)
    day: int = Field(ge=1, le=31)
    employee_id: str
    replaces_id: str


class ExternalIn(BaseModel):
    """v25.9: esterno dell'agenzia Boss al posto di un assente."""
    year: int
    month: int = Field(ge=1, le=12)
    day: int = Field(ge=1, le=31)
    replaces_id: str


class MoveIn(BaseModel):
    """v25.33: sposta un dipendente in un altro turno su un planning salvato."""
    year: int
    month: int = Field(ge=1, le=12)
    day: int = Field(ge=1, le=31)
    employee_id: str
    assignment: str  # giorno/notte/riposo


class SavePlanningIn(BaseModel):
    year: int
    month: int = Field(ge=1, le=12)
    chef_present: bool = True
    overtime_employee_ids: list[str] = Field(default_factory=list)
    overtime_max_extra: int = 0
    # Se il mese è già stato salvato in precedenza, l'API rifiuta con 409
    # "already_saved" a meno che questo non sia True: la UI lo usa per
    # chiedere conferma prima di sovrascrivere uno snapshot esistente.
    confirm_overwrite: bool = False
    # v25.20: il planning ESATTO mostrato a schermo (days, targets, night_targets,
    # riposi_dovuti, overtime_days). Se presente, il server lo salva così com'è
    # invece di rigenerare il mese con il motore (che dà risultati diversi
    # a ogni calcolo). Assente = comportamento vecchio (rigenera).
    plan: Optional[dict] = None
