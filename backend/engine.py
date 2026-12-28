"""
engine.py — Motore di generazione del planning turni.

Riscrittura completa del motore originale. Rispetto alla versione v24.85:

CORREZIONI DI BUG:
  - I vincoli manuali (ferie/malattia/riposo forzato/ecc.) ora sono correttamente
    ancorati a (anno, mese, giorno) e non solo al numero del giorno: nella
    versione originale un vincolo sul "giorno 15" restava valido per SEMPRE,
    anche generando un mese diverso.
  - La regola "riposo minimo di 2 giorni consecutivi" (Sez. 4 del resoconto)
    non era implementata: un dipendente poteva ricevere un giorno di riposo
    isolato. Ora è un vincolo esplicito.
  - La regola simmetrica "nessun giorno di lavoro isolato" (necessaria per
    ottenere davvero il ritmo 2-2-2-2-2-2-3 descritto) non esisteva: senza di
    essa il solutore poteva sparpagliare singoli giorni di lavoro pur di
    raggiungere il target numerico. Ora è un vincolo esplicito.
  - Il conteggio dei "blocchi" (per garantire il pattern 2-2 con un solo
    blocco da 3) usava una euristica (`starts >= 7`) invece di derivare la
    struttura direttamente dai vincoli sulla dimensione dei blocchi: ora il
    numero di blocchi non è più imposto a mano, emerge automaticamente da
    "blocco minimo 2, massimo 3, un solo blocco da 3".
  - Il vincolo "riposo di almeno 2 giorni dopo un blocco di notti" dipendeva,
    nella versione originale, da un'altra variabile già decisa altrove
    (rischio di infeasibility "silenziosa" o di comportamento non garantito).
    Ora è un'implicazione diretta e autosufficiente.

NUOVE REGOLE IMPLEMENTATE (assenti nella v24.85, presenti nel resoconto):
  - Sez. 4 Opzione 3-3 (🔄): per chi la attiva, il blocco unico da 3 giorni
    viene premiato (bonus nell'obiettivo) se segue il pattern preferito
    Giorno + Notte + Notte, invece di essere lasciato del tutto casuale.
  - Sez. 7 "Diritto ai weekend": bonus nell'obiettivo per chi ottiene almeno
    2 weekend interi liberi al mese (regola trattata come obiettivo morbido,
    non vincolo rigido, per non rischiare di rendere il modello infeasible
    in mesi con calendari sfavorevoli).
  - Sez. 7 "Sincronizzazione weekend": bonus per Venerdì-Giorno prima di un
    weekend di riposo e Lunedì-Notte al rientro da un weekend di riposo.

REGOLE CONFERMATE E MANTENUTE (già presenti, verificate corrette):
  - Formula dei "Sacri 15" (target pro-rata in caso di assenza).
  - Divieto di 4+ giorni consecutivi di lavoro o di riposo (riposo escluse
    ferie/malattia).
  - Mai turno Giorno il giorno successivo a un turno Notte.
  - Range di notti mensili secondo la preferenza (Notte/Giorno/Neutro).
  - Modalità "Jolly" per chi ha assenze nel mese: perde i vincoli di ritmo
    rigido (blocco da 3, niente giorni isolati) per dare flessibilità al
    solutore nel coprire i buchi. MODIFICA (v25.30): i giorni isolati sono
    di nuovo vietati anche ai Jolly (resta libero solo il blocco da 3); se il
    mese non esce, generate() torna al comportamento precedente.
  - Rientro dalle ferie: il primo giorno dopo un'assenza deve essere lavorato.
  - Pesi gerarchici (ROMEO 9, BERTRAND 8, ZUPPARDO 8, FUSCO 7, altri 5).
  - Esubero/carenza squadra: allargamento della copertura giornaliera.

MODIFICA (2026-09-18): il calcolo dei "Sacri 15" produceva internamente un
valore `riposo_dovuto` (giorni di riposo pro-rata, escluse ferie/malattia)
usato SOLO come passaggio intermedio per derivare il target di giorni di
LAVORO, e poi scartato — non era mai esposto. Ora viene conservato in
`self.riposi_dovuti` e restituito in `EngineResult.riposi_dovuti`, così da
poter mostrare quanti giorni di riposo spettano a ciascun dipendente nel
mese (valore che varia in base a ferie/malattia), non solo i giorni di
lavoro dovuti.

MODIFICA (2026-09-25): aggiunto il meccanismo "straordinario". Il vincolo
`sum(work[w,d]) == target` era un'uguaglianza ESATTA senza alcun margine:
se un'assenza prolungata (es. malattia per tutto il mese) toglie un
lavoratore dalla rotazione, il solutore può non avere più alcuna soluzione
ammissibile per ridistribuire quel carico sugli altri, anche quando in
teoria ci sarebbe abbastanza "capacità umana" per farlo — da qui i
"Nessuna soluzione trovata" su mesi con assenze pesanti. Per i soli
dipendenti scelti esplicitamente come disponibili per lo straordinario
(`overtime_ids`), il vincolo diventa un range [target, target+extra] con
una penalità nell'obiettivo che scoraggia (senza vietare) il superamento
della quota: il solutore usa lo straordinario solo se e quanto serve per
trovare una soluzione, mai per scelta "gratuita". I giorni di lavoro
eccedenti la quota vengono poi individuati (gli ultimi N giorni lavorati
in ordine cronologico, N = extra effettivamente usato) e restituiti in
`EngineResult.overtime_days` per l'evidenziazione in blu lato UI/export.

Aggiunto anche il tipo di vincolo "recupero": si comporta esattamente come
"riposo forzato" nel motore (giorno bloccato a non-lavoro, quota mensile
invariata) — la differenza è puramente amministrativa e vive fuori dal
motore (main.py): scala un giorno dal "bilancio" di giorni di recupero
maturati con lo straordinario.

MODIFICA (2026-11-09, v25.4): regola delle festività di fine anno, decisa
con l'utente. Due "blocchi":
  - Natale    = Giornata o Notte del 24 o del 25 dicembre;
  - Capodanno = Giornata o Notte del 31 dicembre + Giornata del 1° gennaio.
Chi lavora in un blocco NON può lavorare nell'altro (vincolo rigido, solo a
dicembre e il 1° gennaio). Ne segue da sé che chi non fa Natale ha il 24 e
il 25 di riposo. Il capo titolare non è un worker del motore, quindi resta
escluso come richiesto.
  - Dicembre: la rotazione tra gli anni è una preferenza forte (non un
    vincolo): far lavorare una festa a chi l'ha già fatta di recente costa
    nell'obiettivo (HOLIDAY_RECENCY_PENALTY), così ruota tutta la squadra.
    Una piccola penalità base tiene i gruppi piccoli: più persone si
    godono entrambe le feste.
  - Gennaio: il motore non conosce il mese precedente, quindi il 1° gennaio
    si basa sul dicembre SALVATO (`prev_december`). Chi ha fatto Natale o la
    Notte del 31 non può fare la Giornata del 1° (la Notte del 31 seguita
    dalla Giornata del 1° violerebbe anche il "mai giorno dopo notte").
    Preferenza: la Giornata del 1° a chi ha fatto la Giornata del 31, e
    riposo il 1° per chi non ha lavorato né Natale né il 31.
"""

from __future__ import annotations

import calendar
from dataclasses import dataclass, field
from itertools import combinations
from datetime import date
from typing import Optional

from ortools.sat.python import cp_model

# --- Festività fisse (stesse della versione originale) ---
FIXED_HOLIDAYS = {(1, 1), (27, 1), (1, 5), (15, 8), (1, 11), (19, 11), (8, 12), (25, 12)}

# --- Pesi gerarchici di default, per cognome (Sez. 6 del resoconto) ---
DEFAULT_WEIGHTS = {"ROMEO": 9, "BERTRAND": 8, "ZUPPARDO": 8, "FUSCO": 7}
DEFAULT_WEIGHT = 5

# --- Limiti per preferenza, turni al mese (v25.21) ---
# Sono vincoli RIGIDI. Chi ha ferie/malattia nel mese ("jolly") non li ha, come prima.
PREF_NIGHT_NIGHTS = (8, 10)    # Pref. Notte: da 8 a 10 notti
PREF_DAY_DAYS = (8, 10)        # Pref. Giorno: da 8 a 10 turni di Giornata
NO_PREF_NIGHTS = (3, 7)        # nessuna preferenza: da 3 a 7 notti
JOLLY_NIGHTS = (1, 12)         # con ferie/malattia nel mese: invariato
MIN_WEEKDAY_DAYS = 4           # tutti: almeno 4 Giornate dal lunedì al venerdì...
NOMINAL_WORK_DAYS = 15         # ...su 15 giorni di lavoro; con assenze si riduce in proporzione

# --- Capo squadra / SSIAP 2 (v25.24) ---
# Chi ha la casella "Equipe" (= chef d'équipe, SSIAP 2) non dovrebbe lavorare INSIEME a un
# altro capo squadra sullo stesso turno (stessa Giornata o stessa Notte): devono sorvegliare gli
# operai. È una regola MORBIDA: se per far uscire il mese serve, viene sacrificata. Con più di
# SSIAP2_MAX_GROUP capo squadra sarebbe impossibile (15 turni a testa): la regola si salta.
SSIAP2_OVERLAP_PENALTY = 200   # costo per ogni turno in cui due capo squadra coincidono
SSIAP2_MAX_GROUP = 3

# --- Sostituzione automatica del capo (v25.28) ---
# Nei giorni feriali (non festivi) in cui il capo titolare è assente, uno tra i candidati (Aggiunto e
# capo squadra) fa il capo: Giornata, non conta nella copertura minima, come la sostituzione manuale.
# È un obiettivo (non obbligo): se non si riesce, il giorno resta senza sostituto e viene segnalato.
CHEF_SUB_REWARD = 500          # per ogni giorno coperto
CHEF_SUB_ADJOINT_BONUS = 40    # a parità, meglio l'Aggiunto
CHEF_SUB_CONTINUITY = 20       # meglio la stessa persona per giorni consecutivi

# --- Rotazione dei weekend (v25.33): chi negli ultimi 12 mesi ha lavorato più weekend della
# media riceve un premio maggiore per ogni weekend libero, chi ne ha lavorati meno uno minore
# (30 a testa di base). Solo pesi dell'obiettivo: non può rendere un mese impossibile.
WEEKEND_BALANCE_STEP = 80      # punti per ogni weekend sopra/sotto la media
WEEKEND_BALANCE_MAX = 180
WEEKEND_BALANCE_MIN = -25      # il premio per un weekend libero resta sempre positivo
# v25.34: chi ha la casella "Ok 2 blocchi da 3" (extra_block3) ED è sopra la media di almeno
# questi weekend può avere fino a 2 blocchi da 3 giorni di lavoro invece di 1. Con un solo blocco il ritmo 2-2 ammette quasi sempre al massimo 2
# weekend liberi al mese e la rotazione non può funzionare. Resta il divieto di 4 giorni di fila.
WEEKEND_EXTRA_BLOCK3_FROM = 1.0

ASSIGNABLE_TYPES = {"giorno", "notte", "riposo", "ferie", "malattia", "chef2", "recupero"}

# --- Festività di fine anno (vedi nota v25.4 in testa al file) ---
NATALE_DAYS = (24, 25)
CAPODANNO_DAY = 31
# Penalità per chi rifà una festa già fatta N anni fa (N = chiave). Più è
# recente, più costa: 400 supera di molto i bonus weekend (30-100), ma resta
# sotto lo straordinario (-2000), quindi non forza mai giorni extra.
HOLIDAY_RECENCY_PENALTY = {1: 400, 2: 200, 3: 100}
HOLIDAY_OLD_PENALTY = 50     # 4 o più anni fa
HOLIDAY_BASE_PENALTY = 40    # tiene piccoli i gruppi Natale/Capodanno
JAN1_PREFERENCE_BONUS = 60


def holiday_groups_from_december(dec_days: dict) -> dict[str, set[str]]:
    """Dai giorni di un planning di dicembre (struttura `days` del motore o
    di uno snapshot salvato, con chiavi int o str) ricava chi ha fatto
    Natale, chi la Giornata del 31 e chi la Notte del 31."""
    def shift(day: int, kind: str) -> set[str]:
        entry = dec_days.get(day) or dec_days.get(str(day)) or {}
        return set(entry.get(kind) or [])

    natale = set()
    for d in NATALE_DAYS:
        natale |= shift(d, "giorno") | shift(d, "notte")
    return {
        "natale": natale,
        "day31": shift(CAPODANNO_DAY, "giorno"),
        "night31": shift(CAPODANNO_DAY, "notte"),
    }


def get_employee_weight(employee: dict) -> int:
    """Peso gerarchico: usa il peso personalizzato se impostato, altrimenti
    ricade sulla tabella per cognome, altrimenti il default."""
    if employee.get("custom_weight") is not None:
        return int(employee["custom_weight"])
    last_name = (employee.get("last_name") or "").upper()
    return DEFAULT_WEIGHTS.get(last_name, DEFAULT_WEIGHT)


@dataclass
class EngineResult:
    ok: bool
    days: dict = field(default_factory=dict)  # {day: {"giorno": [...], "notte": [...], ...}}
    targets: dict = field(default_factory=dict)
    night_targets: dict = field(default_factory=dict)
    riposi_dovuti: dict = field(default_factory=dict)
    # {employee_id: [giorni]} — giorni di lavoro eccedenti la quota mensile
    # (Sacri 15), assegnati per necessità di copertura ai soli dipendenti
    # scelti come disponibili per lo straordinario. Vuoto per chi non ha
    # superato la propria quota.
    overtime_days: dict = field(default_factory=dict)
    # Diagnosi automatica quando ok=False (vedi ShiftEngine._diagnose):
    # [{"type": "chef2"|"riposo"|"recupero", "culprits": [{"day": int, "employee_id": str}, ...]}]
    # "culprits" vuoto = la categoria è implicata ma non si è riusciti a
    # isolare la singola voce responsabile entro il budget di prove.
    diagnosis: list = field(default_factory=list)
    error: Optional[str] = None
    # v25.16: True se il mese è stato generato col ripiego "fino a 2 blocchi da 3"
    # (vedi generate): la regola normale (esattamente 1) non aveva soluzione.
    relaxed_block3: bool = False
    # v25.22: True se a febbraio è servito ammettere fino a 4 persone di notte
    # (di solito il massimo è 3): vedi generate.
    relaxed_night4: bool = False
    # v25.24: regola "capo squadra non insieme" (morbida). attiva = 2-3 capo squadra;
    # saltata = più di 3; overlaps = turni in cui due capo squadra coincidono comunque.
    ssiap_active: bool = False
    ssiap_skipped: bool = False
    ssiap_overlaps: int = 0
    # v25.27: continuità col mese precedente. used = gli ultimi giorni del mese prima sono
    # stati rispettati; dropped = il mese non usciva con quei vincoli ed è stato generato senza.
    tail_used: bool = False
    tail_dropped: bool = False
    # v25.27: quante regole a cavallo sono state applicate: 0 = tutte, 1 = solo quelle di sicurezza,
    # 2 = solo "mai Giornata dopo Notte", 3 = nessuna (dropped)
    tail_level: int = 0
    # v25.28: sostituzione automatica del capo: {giorno: employee_id} scelti dal motore e
    # giorni in cui il capo mancava e nessuno ha potuto sostituirlo.
    chef_subs: dict = field(default_factory=dict)
    chef_uncovered: list = field(default_factory=list)
    # v25.30: True se per chi ha ferie/malattia nel mese è stato necessario ammettere
    # giorni di riposo o di lavoro isolati (il mese non usciva con la regola).
    jolly_relaxed: bool = False


class ShiftEngine:
    """Genera il planning per un mese dato un elenco di dipendenti e un
    insieme di vincoli manuali già filtrati per quel mese/anno."""

    def __init__(self, employees: list[dict], year: int, month: int,
                 manual_constraints: dict[tuple[int, str], str], chef_present: bool,
                 overtime_ids: Optional[set[str]] = None, overtime_max_extra: int = 0,
                 holiday_history: Optional[dict[str, dict[str, list[int]]]] = None,
                 prev_december: Optional[dict] = None, holiday_rule: bool = True,
                 allow_two_block3: bool = False, prefs_rule: bool = True,
                 allow_night4: bool = False,
                 prev_tail: Optional[dict[str, list[str]]] = None,
                 chef_candidates: Optional[list[str]] = None,
                 weekend_excess: Optional[dict[str, float]] = None):
        """
        employees: lista di dict dipendente (id, first_name, last_name,
            pref_night, pref_day, pref_33, is_titular, is_adjoint, is_equipe,
            is_temp, custom_weight)
        manual_constraints: dict {(giorno, employee_id): tipo} GIÀ filtrato
            per l'anno/mese corrente (vedi main.py: la scelta di filtrare qui
            e non nel motore mantiene il motore stesso puro e testabile).
        overtime_ids: id dei dipendenti disponibili per lo straordinario in
            questo mese (scelta ad-hoc, non un attributo fisso del
            dipendente — vedi nota 2026-09-25 sopra).
        overtime_max_extra: numero massimo di giorni di lavoro oltre la
            quota mensile che ciascun dipendente in overtime_ids può
            ricevere. 0 (default) equivale a nessuno straordinario, anche
            se overtime_ids non è vuoto.
        holiday_history: solo per dicembre — {employee_id: {"natale":
            [anni], "capodanno": [anni]}} degli anni precedenti, per la
            rotazione delle feste (vedi nota v25.4).
        prev_december: solo per gennaio — `days` del dicembre precedente
            salvato, per la regola del 1° gennaio. None = nessun dicembre
            salvato: il 1° gennaio non ha regole particolari.
        holiday_rule: False disattiva la regola delle feste; usato solo
            dalla diagnosi per capire se è lei a rendere il mese impossibile.
        allow_two_block3: True ammette da 1 a 2 blocchi da 3 giorni di
            lavoro invece di esattamente 1. Non va passato a mano: lo
            attiva generate() da solo, solo se il mese è impossibile.
        prefs_rule: False toglie i limiti per preferenza e il minimo di Giornate
            feriali; usato solo dalla diagnosi (vedi _diagnose).
        chef_candidates: id di chi può sostituire il capo titolare quando è assente (v25.28).
            None o vuoto = nessuna sostituzione automatica (restano quelle manuali).
        prev_tail: {employee_id: [ultimi giorni del mese PRIMA, dal più vecchio al più
            recente]} con valori giorno/notte/riposo/ferie/malattia (v25.27). Serve a far
            continuare le regole (niente Giornata dopo Notte, 2 riposi dopo le notti, mai 4
            giorni di lavoro o di riposo di fila, niente giorno isolato, rientro dalle ferie)
            a cavallo dei due mesi. None = come prima. Se il mese non esce con questi
            vincoli, generate() allenta le regole a gradini (tail_level) fino a toglierle.
        weekend_excess: {employee_id: weekend lavorati in più (+) o in meno (-) della media
            negli ultimi 12 mesi} (v25.33, vedi weekends.py). None o vuoto = come prima.
        allow_night4: True ammette fino a 4 persone di notte. Non va passato a
            mano: lo attiva generate() da solo, solo a febbraio e solo se il
            mese è impossibile anche con i blocchi da 3 allentati.
        """
        self.employees = sorted(employees, key=lambda e: -get_employee_weight(e))
        self.year, self.month = year, month
        self.manual_constraints = manual_constraints
        self.chef_present = chef_present
        self.num_days = calendar.monthrange(year, month)[1]
        self.overtime_ids = set(overtime_ids or set())
        self.overtime_max_extra = max(0, int(overtime_max_extra or 0))
        self.allow_two_block3 = allow_two_block3
        self.prefs_rule = prefs_rule
        self.ssiap_active = False
        self.ssiap_skipped = False
        self.allow_night4 = allow_night4
        self.prev_tail = prev_tail
        self.chef_candidates = chef_candidates
        self.weekend_excess = weekend_excess or {}
        # v25.30: niente giorno isolato (riposo o lavoro) anche per chi ha ferie/malattia nel mese;
        # diventa False solo se il mese non esce con la regola (gradino in generate).
        self.jolly_rhythm = True
        self.tail_level = 0   # 0 = tutte le regole a cavallo; 1 = solo sicurezza; 2 = solo Giornata dopo Notte; 3 = nessuna
        self.holiday_history = holiday_history or {}
        self.prev_december = prev_december
        self.holiday_rule = holiday_rule

        self.titular = next((e for e in self.employees if e.get("is_titular")), None)
        self.workers = [e for e in self.employees if not e.get("is_titular")]

        self.targets: dict[str, int] = {}
        self.night_targets: dict[str, tuple[int, int]] = {}
        self.day_targets: dict[str, Optional[tuple[int, int]]] = {}  # v25.21: solo Pref. Giorno
        self.weekday_min: dict[str, int] = {}                          # v25.21: Giornate lun-ven
        self.is_jolly: dict[str, bool] = {}
        # Giorni di riposo dovuti nel mese per dipendente, formula "Sacri 15"
        # pro-rata sui giorni di presenza effettiva (esclusi ferie/malattia).
        # Varia in funzione delle assenze: in un mese di 30gg senza assenze
        # il riposo teorico è 15gg; con ferie/malattia viene riproporzionato
        # sui soli giorni di presenza.
        self.riposi_dovuti: dict[str, int] = {}

        riposo_teorico = self.num_days - 15
        total_target_capacity = 0

        for emp in self.workers:
            eid = emp["id"]
            abs_days = sum(
                1 for (d, name), t in self.manual_constraints.items()
                if name == eid and t in ("ferie", "malattia")
            )
            self.is_jolly[eid] = abs_days > 0
            presenza = self.num_days - abs_days
            # Sacri 15: formula pro-rata, arrotondamento "0.5 verso l'alto"
            riposo_dovuto = int((presenza * riposo_teorico / self.num_days) + 0.5)
            target = max(0, presenza - riposo_dovuto)
            self.targets[eid] = target
            self.riposi_dovuti[eid] = riposo_dovuto
            total_target_capacity += target

            self.day_targets[eid] = None
            self.weekday_min[eid] = 0
            if not self.prefs_rule:
                self.night_targets[eid] = (0, self.num_days)
            else:
                req = MIN_WEEKDAY_DAYS
                if self.is_jolly[eid]:
                    req = MIN_WEEKDAY_DAYS * target // NOMINAL_WORK_DAYS
                self.weekday_min[eid] = min(req, target)
                if self.is_jolly[eid]:
                    self.night_targets[eid] = JOLLY_NIGHTS
                elif emp.get("pref_night"):
                    self.night_targets[eid] = PREF_NIGHT_NIGHTS
                elif emp.get("pref_day"):
                    # il limite è sulle Giornate, non sulle notti
                    self.night_targets[eid] = (0, self.num_days)
                    self.day_targets[eid] = PREF_DAY_DAYS
                else:
                    self.night_targets[eid] = NO_PREF_NIGHTS

        # Capacità standard di copertura: 4 posti/giorno + 3 posti/notte.
        # Se il target complessivo richiesto supera questa capacità (squadra
        # ridotta rispetto al numero di "quote" da coprire), si passa alla
        # copertura allargata (5 giorno + 4 notte), come da Sez. 3 del resoconto.
        standard_capacity = self.num_days * (4 + 3)
        self.is_overflow = total_target_capacity > standard_capacity

    # ------------------------------------------------------------------
    def _diagnose(self) -> list[dict]:
        """Quando il modello non ha soluzione, prova a capire perché invece
        di limitarsi a "Nessuna soluzione trovata". Approccio: per ogni
        categoria di vincolo manuale che ha senso "rilassare" a scopo
        diagnostico (sostituzione capo, riposo forzato, recupero — NON
        ferie/malattia, che sono assenze reali e non un errore da
        segnalare), rigenera rapidamente (poche secondi, sola
        soddisfacibilità) SENZA quella categoria: se diventa risolvibile,
        la categoria è coinvolta. In quel caso prova a restringere
        ulteriormente rimuovendo una singola voce alla volta, per indicare
        il giorno/dipendente specifico responsabile invece di una
        categoria generica. Il numero di prove è limitato (budget) per non
        far esplodere i tempi di attesa su mesi con molti vincoli."""
        findings: list[dict] = []
        relaxable_types = ("chef2", "riposo", "recupero", "giorno", "notte")
        probes_budget = 20
        probes_used = 0

        def probe_ok(constraints: dict, time_limit: float, holiday_rule: bool = self.holiday_rule,
                     prefs_rule: bool = self.prefs_rule) -> bool:
            probe = ShiftEngine(self.employees, self.year, self.month, constraints, self.chef_present,
                                overtime_ids=self.overtime_ids, overtime_max_extra=self.overtime_max_extra,
                                holiday_history=self.holiday_history, prev_december=self.prev_december, prev_tail=self.prev_tail,
                                chef_candidates=self.chef_candidates, weekend_excess=self.weekend_excess,
                                holiday_rule=holiday_rule, prefs_rule=prefs_rule)
            return probe.generate(time_limit=time_limit, feasibility_only=True, diagnose=False).ok

        # Regola Natale/Capodanno (v25.4): è la prima da provare a dicembre e
        # a gennaio, perché con molte ferie a fine anno è la più probabile.
        if self.holiday_rule and self.month in (12, 1):
            probes_used += 1
            if probe_ok(self.manual_constraints, 6.0, holiday_rule=False):
                findings.append({"type": "festivita", "culprits": []})

        # v25.21: limiti per preferenza e minimo di Giornate feriali. Se togliendoli
        # il mese diventa possibile, sono loro (o il loro intreccio) il problema.
        if self.prefs_rule:
            probes_used += 1
            if probe_ok(self.manual_constraints, 6.0, prefs_rule=False):
                findings.append({"type": "preferenze", "culprits": []})

        for t in relaxable_types:
            entries = [(d, eid) for (d, eid), ty in self.manual_constraints.items() if ty == t]
            if not entries or probes_used >= probes_budget:
                continue

            reduced = {k: v for k, v in self.manual_constraints.items() if v != t}
            probes_used += 1
            if not probe_ok(reduced, 6.0):
                continue  # rimuovere l'intera categoria non basta: non è (solo) lei

            culprits = []
            for (d, eid) in entries:
                if probes_used >= probes_budget:
                    break
                reduced2 = dict(self.manual_constraints)
                del reduced2[(d, eid)]
                probes_used += 1
                if probe_ok(reduced2, 4.0):
                    culprits.append({"day": d, "employee_id": eid})
            findings.append({"type": t, "culprits": culprits})

        return findings

    # ------------------------------------------------------------------
    def generate(self, time_limit: float = 50.0, feasibility_only: bool = False,
                 diagnose: bool = True) -> EngineResult:
        """
        time_limit: secondi massimi concessi al solutore. Usato più basso
            (poche secondi) dalle prove di diagnosi (vedi _diagnose sotto),
            dove serve solo sapere SE esiste una soluzione, non la migliore.
        feasibility_only: se True, il modello non ha obiettivo da
            ottimizzare (nessuna model.Maximize) — il solutore si ferma
            alla prima soluzione trovata, molto più veloce. Usato solo
            dalle prove di diagnosi.
        diagnose: se True (default per una chiamata "vera") e il modello
            risulta senza soluzione, prova a individuare la causa più
            probabile rieseguendo prove rapide con singoli vincoli
            rimossi (vedi _diagnose). Le prove interne passano False per
            evitare ricorsione.
        """
        model = cp_model.CpModel()
        W = len(self.workers)
        nd = self.num_days

        x_day: dict[tuple[int, int], cp_model.IntVar] = {}
        x_night: dict[tuple[int, int], cp_model.IntVar] = {}
        work: dict[tuple[int, int], cp_model.IntVar] = {}
        is_abs: dict[tuple[int, int], int] = {}
        rest: dict[tuple[int, int], cp_model.IntVar] = {}

        for w in range(W):
            eid = self.workers[w]["id"]
            for d in range(1, nd + 1):
                x_day[w, d] = model.NewBoolVar(f"day_{w}_{d}")
                x_night[w, d] = model.NewBoolVar(f"night_{w}_{d}")
                work[w, d] = model.NewBoolVar(f"work_{w}_{d}")
                rest[w, d] = model.NewBoolVar(f"rest_{w}_{d}")
                is_abs[w, d] = 1 if self.manual_constraints.get((d, eid)) in ("ferie", "malattia") else 0

                # Un solo turno al giorno (giorno XOR notte XOR niente)
                model.Add(x_day[w, d] + x_night[w, d] <= 1)
                model.Add(work[w, d] == x_day[w, d] + x_night[w, d])
                if is_abs[w, d]:
                    model.Add(work[w, d] == 0)
                # riposo effettivo = non lavora e non è assente (le ferie non sono "riposo")
                model.Add(rest[w, d] == 1 - work[w, d] - is_abs[w, d])

                # Vincolo manuale esplicito "riposo forzato" — "recupero" si
                # comporta identicamente nel motore (blocca il giorno), la
                # differenza è solo amministrativa (bilancio ore recupero,
                # gestito fuori dal motore).
                if self.manual_constraints.get((d, eid)) in ("riposo", "recupero"):
                    model.Add(work[w, d] == 0)

                # Sostituzione del capo (chef2): quel giorno chi sostituisce
                # lavora la Giornata (07-19) come farebbe il capo titolare —
                # NON è un giorno di riposo. Prima questo vincolo non
                # esisteva: "chef2" era solo un'etichetta applicata DOPO la
                # generazione, senza alcun legame col motore. Se il
                # solutore assegnava comunque un riposo quel giorno al
                # sostituto, il dipendente "spariva" da tutte le colonne
                # (non Giornata/Notte perché a riposo per il motore, non
                # Riposo perché già "occupato" come capo nell'etichettatura
                # finale) — falsando il conteggio mensile lavoro/riposo
                # mostrato in UI (bug segnalato dall'utente il 2026-09-25).
                if self.manual_constraints.get((d, eid)) == "chef2":
                    model.Add(x_day[w, d] == 1)

                # Turno imposto a mano (v25.13): "giorno" = 07-19, "notte" = 19-07.
                # Le altre regole (riposi, blocchi, copertura) restano valide.
                if self.manual_constraints.get((d, eid)) == "giorno":
                    model.Add(x_day[w, d] == 1)
                elif self.manual_constraints.get((d, eid)) == "notte":
                    model.Add(x_night[w, d] == 1)

        # Giorni con sostituzione del capo, e chi (indice worker) sostituisce
        # — usato per escludere il sostituto dal conteggio minimo di
        # copertura: quel giorno lui FA il capo, non è uno dei security
        # agent "di pattuglia". Devono comunque esserci almeno 2 agenti
        # normali IN PIÙ a lui, esattamente come quando c'è il capo
        # titolare Faure (che non è nemmeno un worker del motore e quindi
        # non entra mai in questo conteggio) — segnalato dall'utente il
        # 2026-09-25.
        eid_to_widx = {self.workers[w]["id"]: w for w in range(W)}
        chef2_widx_by_day: dict[int, int] = {}
        for (d, eid), t in self.manual_constraints.items():
            if t == "chef2" and eid in eid_to_widx:
                chef2_widx_by_day[d] = eid_to_widx[eid]

        # --- Sostituzione automatica del capo (v25.28) ---
        # Giorni in cui serve: feriali non festivi, capo titolare con un vincolo (ferie, malattia, riposo...)
        # e nessuna sostituzione manuale (quella resta com'è). Solo se ci sono questi giorni si
        # aggiungono variabili: negli altri mesi il modello è identico a prima.
        chef_s: dict[tuple[int, int], cp_model.IntVar] = {}
        chef_needed: list[int] = []
        cand_w: list[int] = []
        if self.titular and self.chef_candidates:
            cids = set(self.chef_candidates)
            cand_w = [w for w in range(W) if self.workers[w]["id"] in cids]
            manual_chef_days = {dd for (dd, _e), tt in self.manual_constraints.items() if tt == "chef2"}
            for d in range(1, nd + 1):
                if date(self.year, self.month, d).weekday() >= 5 or (d, self.month) in FIXED_HOLIDAYS:
                    continue
                if self.manual_constraints.get((d, self.titular["id"])) is None or d in manual_chef_days:
                    continue
                chef_needed.append(d)
        if cand_w:
            for d in chef_needed:
                for w in cand_w:
                    chef_s[w, d] = model.NewBoolVar(f"chefsub_{w}_{d}")
                    model.Add(chef_s[w, d] <= x_day[w, d])
                model.Add(sum(chef_s[w, d] for w in cand_w) <= 1)
        chef_needed_set = set(chef_needed) if cand_w else set()

        # --- Dopo aver fatto il capo, 2 giorni di riposo (v25.29) ---
        # Chi sostituisce il capo ha diritto a 2 giorni di riposo al rientro: non torna subito nei
        # turni di rotazione. Vale per le sostituzioni manuali (chef2) e per quelle automatiche.
        # Senza sostituzioni nel mese non si aggiunge nulla (modello identico).
        chef_lit: dict[int, dict[int, object]] = {}      # w -> {giorno: True (manuale) | variabile (automatica)}
        for (d, eid), t in self.manual_constraints.items():
            if t == "chef2" and eid in eid_to_widx:
                chef_lit.setdefault(eid_to_widx[eid], {})[d] = True
        for (w, d), var in chef_s.items():
            chef_lit.setdefault(w, {}).setdefault(d, var)
        for w, lits in chef_lit.items():
            for d, lit in lits.items():
                nxt = lits.get(d + 1)
                if nxt is True:
                    continue                              # il blocco da capo continua
                cond = []
                if lit is not True:
                    cond.append(lit)
                if nxt is not None:
                    cond.append(nxt.Not())
                for k in (1, 2):
                    if d + k <= nd:
                        c = model.Add(work[w, d + k] == 0)
                        if cond:
                            c.OnlyEnforceIf(cond)

        # --- Copertura giornaliera (Sez. 3: allargamento in caso di esubero/carenza) ---
        max_g, max_n = (5, 4) if self.is_overflow else (4, 3)
        if self.allow_night4:
            max_n = max(max_n, 4)  # v25.22: solo febbraio, solo come ripiego
        for d in range(1, nd + 1):
            chef_w = chef2_widx_by_day.get(d)
            day_workers = [w for w in range(W) if w != chef_w] if chef_w is not None else list(range(W))
            if d in chef_needed_set:
                # chi fa il capo quel giorno non conta tra gli agenti "di pattuglia"
                model.Add(sum(x_day[w, d] for w in day_workers) - sum(chef_s[w, d] for w in cand_w) >= 2)
            else:
                model.Add(sum(x_day[w, d] for w in day_workers) >= 2)
            model.Add(sum(x_day[w, d] for w in range(W)) <= max_g)
            model.Add(sum(x_night[w, d] for w in range(W)) >= 2)
            model.Add(sum(x_night[w, d] for w in range(W)) <= max_n)

        objective_terms = []
        extra_vars: dict[int, cp_model.IntVar] = {}

        for w in range(W):
            emp = self.workers[w]
            eid = emp["id"]
            target = self.targets[eid]
            if target == 0:
                # Assente tutto il mese: nessun turno da assegnare.
                for d in range(1, nd + 1):
                    model.Add(work[w, d] == 0)
                continue

            if eid in self.overtime_ids and self.overtime_max_extra > 0:
                # Straordinario: la quota diventa un range [target, target+extra]
                # invece di un'uguaglianza rigida. Una forte penalità
                # nell'obiettivo scoraggia il solutore dall'usare lo
                # straordinario a meno che non sia l'unico modo per trovare
                # una soluzione ammissibile (vedi nota 2026-09-25 in testa
                # al file).
                extra = model.NewIntVar(0, self.overtime_max_extra, f"extra_{w}")
                model.Add(sum(work[w, d] for d in range(1, nd + 1)) == target + extra)
                objective_terms.append(extra * -2000)
                extra_vars[w] = extra
            else:
                model.Add(sum(work[w, d] for d in range(1, nd + 1)) == target)

            n_min, n_max = self.night_targets[eid]
            model.AddLinearConstraint(sum(x_night[w, d] for d in range(1, nd + 1)), n_min, n_max)
            day_rng = self.day_targets.get(eid)
            if day_rng:
                model.AddLinearConstraint(sum(x_day[w, d] for d in range(1, nd + 1)), day_rng[0], day_rng[1])
            if self.weekday_min.get(eid, 0) > 0:
                weekdays = [d for d in range(1, nd + 1) if date(self.year, self.month, d).weekday() < 5]
                model.Add(sum(x_day[w, d] for d in weekdays) >= self.weekday_min[eid])

            # --- Sicurezza fisica (Sez. 5), SEMPRE valide, anche per i Jolly ---
            # Mai giorno dopo notte
            for d in range(1, nd):
                model.Add(x_night[w, d] + x_day[w, d + 1] <= 1)

            # Almeno 2 giorni di riposo dopo un blocco di notti
            for d in range(1, nd - 1):
                model.Add(work[w, d + 2] == 0).OnlyEnforceIf([x_night[w, d], work[w, d + 1].Not()])

            # Divieto di 4+ giorni consecutivi di lavoro
            for d in range(1, nd - 2):
                model.Add(sum(work[w, d + i] for i in range(4)) <= 3)

            # Divieto di 4+ giorni consecutivi di riposo (le ferie non contano come riposo)
            for d in range(1, nd - 2):
                model.Add(sum(rest[w, d + i] for i in range(4)) <= 3)

            # Rientro dalle ferie: il primo giorno dopo un'assenza si lavora.
            # MODIFICA (v25.5): i riposi forzati/recuperi messi a mano subito
            # dopo le ferie spostano in avanti il giorno di rientro, invece
            # di rendere il mese impossibile (prima un riposo forzato il
            # giorno dopo la fine delle ferie dava sempre "Nessuna soluzione").
            for d in range(1, nd):
                if is_abs[w, d] and not is_abs.get((w, d + 1), 0):
                    r = d + 1
                    while r <= nd and self.manual_constraints.get((r, eid)) in ("riposo", "recupero"):
                        r += 1
                    if r <= nd and not is_abs.get((w, r), 0):
                        model.Add(work[w, r] == 1)

            # --- Continuità col mese precedente (v25.27): sicurezza fisica ---
            # Solo se si conoscono gli ultimi giorni del mese prima. Senza, non si aggiunge nulla.
            tail = self._tail_for(eid)
            if tail:
                last = tail[-1]
                prev = tail[-2] if len(tail) >= 2 else None
                prev2 = tail[-3] if len(tail) >= 3 else None
                is_w = lambda x: x is not None and x[1] == "W"
                is_r = lambda x: x is not None and x[1] == "R"
                is_a = lambda x: x is not None and x[1] == "A"
                kw = lambda x: 1 if is_w(x) else 0
                kr = lambda x: 1 if is_r(x) else 0
                lvl = self.tail_level
                # mai Giornata dopo Notte (sempre, finché c'è la continuità)
                if last[0] == "notte":
                    model.Add(x_day[w, 1] == 0)
                # livello 0-1: dopo un blocco di notti almeno 2 riposi; mai 4 giorni di lavoro di fila
                if lvl <= 1:
                    if last[0] == "notte" and nd >= 2:
                        model.Add(work[w, 2] == 0).OnlyEnforceIf(work[w, 1].Not())
                    if prev is not None and prev[0] == "notte" and not is_w(last):
                        model.Add(work[w, 1] == 0)
                    if nd >= 3:
                        model.Add(kw(last) + sum(work[w, i] for i in (1, 2, 3)) <= 3)
                    if prev is not None and nd >= 2:
                        model.Add(kw(prev) + kw(last) + work[w, 1] + work[w, 2] <= 3)
                    if prev2 is not None:
                        model.Add(kw(prev2) + kw(prev) + kw(last) + work[w, 1] <= 3)
                # livello 0: mai 4 giorni di riposo di fila; rientro dalle ferie
                if lvl == 0:
                    if nd >= 3:
                        model.Add(kr(last) + sum(rest[w, i] for i in (1, 2, 3)) <= 3)
                    if prev is not None and nd >= 2:
                        model.Add(kr(prev) + kr(last) + rest[w, 1] + rest[w, 2] <= 3)
                    if prev2 is not None:
                        model.Add(kr(prev2) + kr(prev) + kr(last) + rest[w, 1] <= 3)
                # rientro dalle ferie: il primo giorno utile dopo l'assenza si lavora
                if lvl == 0 and is_a(last) and not is_abs[w, 1]:
                    r = 1
                    while r <= nd and self.manual_constraints.get((r, eid)) in ("riposo", "recupero"):
                        r += 1
                    if r <= nd and not is_abs.get((w, r), 0):
                        model.Add(work[w, r] == 1)

            # --- v25.30: anche i Jolly (ferie/malattia nel mese) non hanno giorni isolati ---
            # Stesse regole dei non-jolly qui sotto, SENZA il blocco da 3. Accanto a un'assenza
            # il riposo isolato resta ammesso (come per tutti). Blocco separato e solo per i
            # jolly: per chi non ha assenze il modello non cambia.
            if self.is_jolly[eid] and self.jolly_rhythm:
                if tail and self.tail_level == 0:
                    if prev is not None and is_w(prev) and is_r(last) and not is_abs[w, 1]:
                        model.Add(work[w, 1] == 0)
                    if is_w(last) and nd >= 2 and not is_abs[w, 2]:
                        model.AddBoolOr([rest[w, 1].Not(), work[w, 2].Not()])
                    if prev is not None and is_r(prev) and is_w(last):
                        model.Add(rest[w, 1] == 0)
                    if is_r(last) and nd >= 2:
                        model.AddBoolOr([work[w, 1].Not(), rest[w, 2].Not()])
                for d in range(2, nd):
                    if is_abs[w, d - 1] or is_abs[w, d + 1]:
                        continue
                    model.AddBoolOr([work[w, d - 1].Not(), rest[w, d].Not(), work[w, d + 1].Not()])
                for d in range(2, nd):
                    model.AddBoolOr([rest[w, d - 1].Not(), work[w, d].Not(), rest[w, d + 1].Not()])

            # --- Ritmo 2-2 (Sez. 4), rilassato per i Jolly ---
            if not self.is_jolly[eid]:
                if tail and self.tail_level == 0:
                    # niente giorno di riposo isolato a cavallo dei due mesi
                    if prev is not None and is_w(prev) and is_r(last) and not is_abs[w, 1]:
                        model.Add(work[w, 1] == 0)
                    if is_w(last) and nd >= 2 and not is_abs[w, 2]:
                        model.AddBoolOr([rest[w, 1].Not(), work[w, 2].Not()])
                    # niente giorno di lavoro isolato a cavallo dei due mesi
                    if prev is not None and is_r(prev) and is_w(last):
                        model.Add(rest[w, 1] == 0)
                    if is_r(last) and nd >= 2:
                        model.AddBoolOr([work[w, 1].Not(), rest[w, 2].Not()])
                # Nessun giorno di riposo isolato (blocco minimo di riposo = 2),
                # eccetto in prossimità di un'assenza (sincronizzazione post-ferie).
                for d in range(2, nd):
                    if is_abs[w, d - 1] or is_abs[w, d + 1]:
                        continue
                    model.AddBoolOr([work[w, d - 1].Not(), rest[w, d].Not(), work[w, d + 1].Not()])

                # Nessun giorno di lavoro isolato (blocco minimo di lavoro = 2)
                for d in range(2, nd):
                    model.AddBoolOr([rest[w, d - 1].Not(), work[w, d].Not(), rest[w, d + 1].Not()])

                # Individua l'inizio di ogni blocco di lavoro (linearizzazione AND)
                is_start = {}
                for d in range(1, nd + 1):
                    is_start[d] = model.NewBoolVar(f"start_{w}_{d}")
                    prev_work = (work[w, d - 1] if d > 1
                                 else model.NewConstant(1 if (tail and self.tail_level == 0 and tail[-1][1] == "W") else 0))
                    model.Add(is_start[d] <= work[w, d])
                    model.Add(is_start[d] <= 1 - prev_work)
                    model.Add(is_start[d] >= work[w, d] - prev_work)

                # Blocco da 3 giorni: esattamente uno al mese (Sez. 4, "Numero 15")
                is_block3 = []
                for d in range(1, nd - 1):
                    b3 = model.NewBoolVar(f"block3_{w}_{d}")
                    model.Add(b3 <= is_start[d])
                    model.Add(b3 <= work[w, d + 1])
                    model.Add(b3 <= work[w, d + 2])
                    model.Add(b3 >= is_start[d] + work[w, d + 1] + work[w, d + 2] - 2)
                    is_block3.append((d, b3))
                # v25.16: a febbraio (28 giorni) con 15 giorni di lavoro restano
                # solo 56 calendari possibili per persona e la squadra non
                # riesce a coprire tutti i giorni. In quel caso generate()
                # riprova ammettendo un secondo blocco da 3.
                if self.allow_two_block3 or (emp.get("extra_block3") and
                                             self.weekend_excess.get(eid, 0) >= WEEKEND_EXTRA_BLOCK3_FROM):
                    model.Add(sum(b for _, b in is_block3) >= 1)
                    model.Add(sum(b for _, b in is_block3) <= 2)
                else:
                    model.Add(sum(b for _, b in is_block3) == 1)

                # Opzione 3-3 (🔄): se attiva, premia il pattern Giorno+Notte+Notte
                # nell'unico blocco da 3 giorni disponibile.
                if emp.get("pref_33"):
                    for d, b3 in is_block3:
                        pattern_gnn = model.NewBoolVar(f"gnn_{w}_{d}")
                        model.Add(pattern_gnn <= b3)
                        model.Add(pattern_gnn <= x_day[w, d])
                        model.Add(pattern_gnn <= x_night[w, d + 1])
                        model.Add(pattern_gnn <= x_night[w, d + 2])
                        model.Add(pattern_gnn >= b3 + x_day[w, d] + x_night[w, d + 1] + x_night[w, d + 2] - 3)
                        objective_terms.append(pattern_gnn * 50)

            # --- Weekend (Sez. 7), trattati come bonus morbido ---
            free_weekends = []
            # v25.33: rotazione dei weekend sugli ultimi 12 mesi
            wk_bonus = max(WEEKEND_BALANCE_MIN, min(WEEKEND_BALANCE_MAX, round(
                self.weekend_excess.get(eid, 0) * WEEKEND_BALANCE_STEP)))
            if emp.get("pref_weekend"):
                wk_bonus = max(0, wk_bonus)   # la preferenza "3 weekend" non viene mai penalizzata
            # range(1, nd): il sabato può essere il penultimo giorno del mese
            # (domenica = ultimo giorno). Fino alla v25.6 era range(1, nd - 1)
            # e l'ultimo weekend dei mesi che finiscono di domenica veniva
            # ignorato (corretto in v25.7).
            for d in range(1, nd):
                dt = date(self.year, self.month, d)
                if dt.weekday() == 5:  # Sabato
                    sat, sun = d, d + 1
                    fw = model.NewBoolVar(f"freeweekend_{w}_{d}")
                    model.Add(fw <= 1 - work[w, sat])
                    model.Add(fw <= 1 - work[w, sun])
                    model.Add(fw >= (1 - work[w, sat]) + (1 - work[w, sun]) - 1)
                    free_weekends.append(fw)
                    objective_terms.append(fw * (30 + wk_bonus))

                    # Venerdì preferibilmente Giorno, se il weekend è di riposo
                    if sat - 1 >= 1:
                        fri_day_ok = model.NewBoolVar(f"friday_day_{w}_{d}")
                        model.Add(fri_day_ok <= fw)
                        model.Add(fri_day_ok <= x_day[w, sat - 1])
                        model.Add(fri_day_ok >= fw + x_day[w, sat - 1] - 1)
                        objective_terms.append(fri_day_ok * 10)

                    # Lunedì di rientro preferibilmente Notte
                    if sun + 1 <= nd:
                        mon_night_ok = model.NewBoolVar(f"monday_night_{w}_{d}")
                        model.Add(mon_night_ok <= fw)
                        model.Add(mon_night_ok <= x_night[w, sun + 1])
                        model.Add(mon_night_ok >= fw + x_night[w, sun + 1] - 1)
                        objective_terms.append(mon_night_ok * 10)

            if not self.is_jolly[eid] and free_weekends:
                # Bonus extra se si raggiungono almeno 2 weekend liberi (soft,
                # non hard, per non rischiare infeasibility su mesi sfavorevoli)
                at_least_two = model.NewBoolVar(f"two_weekends_{w}")
                model.Add(sum(free_weekends) >= 2).OnlyEnforceIf(at_least_two)
                objective_terms.append(at_least_two * 100)

                # v25.15: chi ha la preferenza weekend punta a 3 weekend
                # liberi. Stesso schema del bonus a 2 e sempre soft: in un
                # mese stretto non rende mai il modello impossibile.
                if emp.get("pref_weekend"):
                    at_least_three = model.NewBoolVar(f"three_weekends_{w}")
                    model.Add(sum(free_weekends) >= 3).OnlyEnforceIf(at_least_three)
                    objective_terms.append(at_least_three * 100)

        # --- Capo squadra (SSIAP 2) non insieme sullo stesso turno (v25.24, morbida) ---
        s2 = [w for w in range(W) if self.workers[w].get("is_equipe")]
        self.ssiap_skipped = len(s2) > SSIAP2_MAX_GROUP
        self.ssiap_active = 2 <= len(s2) <= SSIAP2_MAX_GROUP
        if self.ssiap_active:
            for i, j in combinations(s2, 2):
                for d in range(1, nd + 1):
                    for kind, xs in (("g", x_day), ("n", x_night)):
                        ov = model.NewBoolVar(f"s2ov_{kind}_{i}_{j}_{d}")
                        model.Add(ov >= xs[i, d] + xs[j, d] - 1)
                        objective_terms.append(ov * -SSIAP2_OVERLAP_PENALTY)

        # --- Sostituzione automatica del capo: premi (v25.28) ---
        for d in chef_needed_set:
            for w in cand_w:
                bonus = CHEF_SUB_ADJOINT_BONUS if self.workers[w].get("is_adjoint") else 0
                objective_terms.append(chef_s[w, d] * (CHEF_SUB_REWARD + bonus))
        needed_sorted = sorted(chef_needed_set)
        for d1, d2 in zip(needed_sorted, needed_sorted[1:]):
            if d2 - d1 <= 3:   # giorni feriali consecutivi (anche venerdì-lunedì)
                for w in cand_w:
                    same = model.NewBoolVar(f"chefsame_{w}_{d1}")
                    model.Add(same <= chef_s[w, d1])
                    model.Add(same <= chef_s[w, d2])
                    objective_terms.append(same * CHEF_SUB_CONTINUITY)

        # --- Festività di fine anno (v25.4, vedi nota in testa al file) ---
        if self.holiday_rule and self.month == 12 and nd >= CAPODANNO_DAY:
            for w in range(W):
                eid = self.workers[w]["id"]
                natale = model.NewBoolVar(f"natale_{w}")
                model.AddMaxEquality(natale, [work[w, d] for d in NATALE_DAYS])
                capodanno = work[w, CAPODANNO_DAY]
                # Vincolo rigido: o Natale o Capodanno, mai entrambi
                model.Add(natale + capodanno <= 1)

                past = self.holiday_history.get(eid, {})
                for var, holiday in ((natale, "natale"), (capodanno, "capodanno")):
                    penalty = HOLIDAY_BASE_PENALTY
                    for y in past.get(holiday, []):
                        gap = self.year - y
                        if gap >= 1:
                            penalty += HOLIDAY_RECENCY_PENALTY.get(gap, HOLIDAY_OLD_PENALTY)
                    objective_terms.append(var * -penalty)

        if self.holiday_rule and self.month == 1 and self.prev_december is not None:
            groups = holiday_groups_from_december(self.prev_december)
            for w in range(W):
                eid = self.workers[w]["id"]
                if eid in groups["natale"] or eid in groups["night31"]:
                    model.Add(x_day[w, 1] == 0)
                elif eid in groups["day31"]:
                    objective_terms.append(x_day[w, 1] * JAN1_PREFERENCE_BONUS)
                else:
                    objective_terms.append(rest[w, 1] * JAN1_PREFERENCE_BONUS)

        # --- Priorità post-assenza: preferenza per rientro in notte (comportamento
        # ereditato dalla v24.85, mantenuto) ---
        for w in range(W):
            eid = self.workers[w]["id"]
            for d in range(1, nd):
                if is_abs.get((w, d), 0) and not is_abs.get((w, d + 1), 0):
                    objective_terms.append(x_night[w, d + 1] * 5)

        if not feasibility_only:
            model.Maximize(sum(objective_terms) if objective_terms else 0)
        # feasibility_only=True: nessun obiettivo -> problema di sola
        # soddisfacibilità, il solutore si ferma alla prima soluzione.

        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = time_limit
        solver.parameters.num_search_workers = 8
        status = solver.Solve(model)

        if status == cp_model.INFEASIBLE and not self.allow_two_block3:
            # Ripiego (v25.16): solo se il mese è PROVATO impossibile (non se
            # il tempo è scaduto), si riprova con la regola dei blocchi da 3
            # allentata. I mesi che già funzionano non passano mai di qui.
            self.allow_two_block3 = True
            return self.generate(time_limit=time_limit, feasibility_only=feasibility_only,
                                 diagnose=diagnose)

        if (status == cp_model.INFEASIBLE and self.allow_two_block3
                and not self.allow_night4 and self.month == 2):
            # Secondo ripiego (v25.22), solo febbraio: con 28 giorni e una squadra
            # grande i posti di notte (3 per notte) non bastano. Si ammette il
            # quarto. Se il mese è già possibile non si arriva mai qui.
            self.allow_night4 = True
            return self.generate(time_limit=time_limit, feasibility_only=feasibility_only,
                                 diagnose=diagnose)

        if (status == cp_model.INFEASIBLE and self.jolly_rhythm and any(self.is_jolly.values())
                and self.allow_two_block3 and (self.month != 2 or self.allow_night4)):
            # v25.30: il mese non esce con "niente giorno isolato" per i jolly: si riprova
            # come prima della v25.30 (jolly liberi), prima di allentare le regole a cavallo.
            self.jolly_rhythm = False
            return self.generate(time_limit=time_limit, feasibility_only=feasibility_only,
                                 diagnose=diagnose)

        if (status == cp_model.INFEASIBLE and self.prev_tail and self.tail_level < 3
                and self.allow_two_block3 and (self.month != 2 or self.allow_night4)):
            # Ultimi ripieghi (v25.27): il mese non esce nemmeno con i ripieghi precedenti
            # rispettando gli ultimi giorni del mese prima. Si allentano a gradini (prima si
            # tolgono le regole di ritmo, poi quelle di sicurezza, in ultimo tutte): meglio un
            # planning con meno continuità (segnalato) che nessun planning.
            self.tail_level += 1
            self.jolly_rhythm = True   # v25.30: a ogni gradino si riprova prima con la regola dei jolly
            return self.generate(time_limit=time_limit, feasibility_only=feasibility_only,
                                 diagnose=diagnose)

        if status not in (cp_model.FEASIBLE, cp_model.OPTIMAL):
            diagnosis = self._diagnose() if diagnose else []
            return EngineResult(ok=False, error="no_solution", diagnosis=diagnosis)

        # Giorni di straordinario per dipendente: gli ultimi N giorni
        # lavorati in ordine cronologico, dove N = extra realmente usato dal
        # solutore per quel dipendente (può essere 0 anche se il dipendente
        # era disponibile per lo straordinario, se non è servito).
        overtime_days: dict[str, list[int]] = {}
        for w, extra_var in extra_vars.items():
            extra_used = solver.Value(extra_var)
            if extra_used <= 0:
                continue
            eid = self.workers[w]["id"]
            worked_days = [d for d in range(1, nd + 1)
                           if solver.Value(x_day[w, d]) or solver.Value(x_night[w, d])]
            overtime_days[eid] = worked_days[-extra_used:]

        days_out = {
            d: {"giorno": [], "notte": [], "riposo": [], "ferie": [], "malattia": [], "chef": None}
            for d in range(1, nd + 1)
        }
        chef_auto = {d: self.workers[w]["id"] for (w, d), v in chef_s.items() if solver.Value(v)}

        for d in range(1, nd + 1):
            for w in range(W):
                eid = self.workers[w]["id"]
                if solver.Value(x_day[w, d]):
                    days_out[d]["giorno"].append(eid)
                elif solver.Value(x_night[w, d]):
                    days_out[d]["notte"].append(eid)

            for emp in self.employees:
                t = self.manual_constraints.get((d, emp["id"]))
                if t in ("ferie", "malattia"):
                    days_out[d][t].append(emp["id"])

            dt = date(self.year, self.month, d)
            is_holiday = (d, self.month) in FIXED_HOLIDAYS
            if not (dt.weekday() >= 5 or is_holiday):
                substitute_id = next(
                    (eid for (day, eid), t in self.manual_constraints.items()
                     if day == d and t == "chef2"), None
                )
                if substitute_id:
                    days_out[d]["chef"] = substitute_id
                elif d in chef_auto:
                    days_out[d]["chef"] = chef_auto[d]
                elif self.chef_present and self.titular:
                    if self.manual_constraints.get((d, self.titular["id"])) is None:
                        days_out[d]["chef"] = self.titular["id"]

            for emp in self.employees:
                eid = emp["id"]
                is_chef_today = days_out[d]["chef"] == eid
                already_placed = (
                    eid in days_out[d]["giorno"] or eid in days_out[d]["notte"]
                    or eid in days_out[d]["ferie"] or eid in days_out[d]["malattia"]
                    or is_chef_today
                )
                if not already_placed:
                    days_out[d]["riposo"].append(eid)

        return EngineResult(
            ok=True,
            days=days_out,
            targets=dict(self.targets),
            night_targets=dict(self.night_targets),
            riposi_dovuti=dict(self.riposi_dovuti),
            overtime_days=overtime_days,
            relaxed_block3=self.allow_two_block3,
            relaxed_night4=self.allow_night4,
            tail_used=bool(self.prev_tail) and self.tail_level < 3,
            tail_dropped=bool(self.prev_tail) and self.tail_level >= 3,
            tail_level=self.tail_level if self.prev_tail else 0,
            chef_subs=dict(chef_auto),
            chef_uncovered=sorted(d for d in chef_needed_set if d not in chef_auto),
            ssiap_active=self.ssiap_active,
            ssiap_skipped=self.ssiap_skipped,
            ssiap_overlaps=self._count_ssiap_overlaps(days_out) if self.ssiap_active else 0,
            jolly_relaxed=any(self.is_jolly.values()) and not self.jolly_rhythm,
        )

    def _tail_for(self, eid: str):
        """Ultimi giorni del mese prima per `eid` come [(nome, 'W'|'R'|'A')], dal più vecchio al
        più recente; None se non ci sono o se sono stati scartati (tail_dropped)."""
        if self.tail_level >= 3 or not self.prev_tail:
            return None
        cls = {"giorno": "W", "notte": "W", "riposo": "R", "ferie": "A", "malattia": "A"}
        out = [(r, cls[r]) for r in (self.prev_tail.get(eid) or []) if r in cls]
        return out or None

    def _count_ssiap_overlaps(self, days_out: dict) -> int:
        """Turni (Giornata o Notte di un giorno) in cui almeno due capo squadra lavorano insieme."""
        s2 = {e["id"] for e in self.workers if e.get("is_equipe")}
        return sum(
            1 for day in days_out.values() for kind in ("giorno", "notte")
            if len(s2 & set(day[kind])) >= 2
        )
