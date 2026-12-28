# Gestione Sicurezza — Planning Turni

Riscrittura completa (in corso, sviluppata insieme a Claude) del vecchio
strumento v24.85 (Python + Google OR-Tools CP-SAT, eseguito su Google Colab
con interfaccia ipywidgets) usato per generare il planning turni H24 di una
squadra di sicurezza (Giorno / Notte / Riposo / Ferie / Malattia).

La nuova architettura (dalla v25.0 in poi) è: **backend FastAPI** + **database
SQLite** + **frontend web** (HTML/CSS/JS vanilla, nessun framework). Stessa
logica di calcolo di fondo (CP-SAT), ma applicazione vera invece di un
notebook.

## Struttura del progetto

```
security-planning/
├── backend/
│   ├── engine.py         # Motore di calcolo (CP-SAT) — la parte più importante
│   ├── models.py         # Tabelle del database (dipendenti, vincoli, correzioni)
│   ├── database.py       # Connessione SQLite
│   ├── schemas.py        # Validazione input/output dell'API
│   ├── excel_export.py   # Generazione del file .xlsx
│   └── main.py           # API FastAPI (le rotte /api/...)
├── frontend/
│   ├── index.html        # Contiene anche lo sprite SVG delle icone (<defs>/<symbol>)
│   ├── style.css
│   └── app.js            # Chiama l'API e disegna l'interfaccia — nessuna
│                          # regola di business qui
├── requirements.txt
└── README.md
```

## Identità visiva

Console operativa dark-theme, non un dashboard SaaS generico. Palette con
significato semantico: ambra calda = Giornata, blu freddo = Notte, grigio =
Riposo, rosso smorzato = Ferie/Malattia, oro = Capo/Titolare. Font: IBM Plex
Sans (UI) + IBM Plex Mono (dati/tabelle). Icone: sprite SVG inline in
`index.html` (niente emoji — sostituite tutte in v25.1 perché ritenute poco
professionali). Interfaccia bilingue IT/FR.

## Schema di versionamento (IMPORTANTE — seguire sempre)

Il salto da v24.x a **v25.x** segna il cambio di architettura. Da qui in
avanti la numerazione continua in modo progressivo (v25.2, v25.3, v25.4, ...)
a **ogni modifica** fatta al progetto. Ad ogni nuova versione, aggiornare
SEMPRE e insieme questi tre punti (mai uno solo):

1. Il badge versione nell'interfaccia: `<span class="version-tag">` in
   `frontend/index.html`, vicino al titolo in alto a sinistra.
2. La tabella changelog nel README, sezione "## Versione".
3. Un tag Git annotato (`git tag -a vXX.Y -m "..."`).

### Cronologia versioni

- **v25.0** — Prima consegna della nuova architettura: riscrittura completa
  da Colab/ipywidgets a FastAPI + SQLite + frontend web.
- **v25.1** — Sostituite tutte le emoji dell'interfaccia con icone SVG
  professionali disegnate su misura, stile "console operativa". Palette e
  font invariati.
- **v25.2** — Corretto un bug di layout: le icone (chip di preferenza/ruolo
  nel form dipendenti, tab Vincoli e Planning) risultavano enormi su alcuni
  browser, spingendo la lista dipendenti e altri contenuti fuori pagina.
  Aggiunte dimensioni esplicite (`width`/`height`/`viewBox`) a ogni
  `<svg class="icon">`, sia in `index.html` sia nell'helper `icon()` in
  `app.js`; rinforzato il CSS delle `.chip` (`flex: 0 0 auto` su chip/input/
  icona) e aggiunto `flex-wrap: wrap` a `.field-row` per non rompere il
  layout su tablet (768px) e PC.
- **v25.3** — Le funzioni sviluppate a settembre (straordinario/recupero,
  planning salvati, correzioni manuali, continuità mese precedente) erano
  partite dalla v25.0 senza le icone: riunite con la v25.2. Le emoji delle
  parti nuove sono diventate icone SVG (`save`, `eye`, `arrow-left`,
  `archive`, `plus-circle` — quest'ultima con classe `icon-ot`, verde
  come lo straordinario). Regola: un elemento con icona tiene `data-i18n`
  su uno `<span>` interno, mai sull'elemento stesso, perché `applyI18n()`
  sostituisce `textContent` e cancellerebbe l'icona.
- **v25.4** — Regola Natale/Capodanno (dettagli nella nota v25.4 in testa
  a `engine.py`). Blocco Natale = G/N del 24-25; blocco Capodanno = G/N del
  31 + G del 1° gennaio; vincolo rigido "mai entrambi". Rotazione tra gli
  anni come penalità nell'obiettivo (tabella `holiday_history`, `year` =
  anno del dicembre). Gennaio legge il dicembre SALVATO (`prev_december`):
  se dicembre non è salvato, il 1° gennaio non ha regole. Lo storico si
  aggiorna al salvataggio (`_record_holidays` in `main.py`, righe
  `auto_dic`/`auto_gen`); le righe `manuale` non si toccano mai. Diagnosi:
  nuova categoria `festivita`. Provato con i dati reali di dicembre 2026 e
  gennaio 2027 (su una copia del db).
- **v25.5** — Form vincoli: niente più errori scartati in silenzio
  (`#constraint-status`), "Al giorno" segue "Dal giorno", mese mostrato in
  `#constraint-period` (il form usa il mese della tab Planning). Motore: la
  regola "rientro dalle ferie si lavora" salta i riposi forzati/recuperi
  messi subito dopo l'assenza.
- **v25.6** — All'avvio (`init()` in `app.js`) mese/anno della tab Planning
  partono dal mese prossimo invece che da Gennaio.
- **v25.7** — Resoconto weekend nel "Riepilogo turni" (`weekendCounts()`
  in `app.js`): solo weekend completi nel mese; lavorato = G/N sabato O
  domenica; libero = riposo entrambi; weekend con ferie/malattia senza
  turni non contati. Avviso arancione (`.wk-warn`) se < 2 liberi, tranne
  per chi ha ferie/malattia nel mese (i "jolly" del motore). Motore: il
  ciclo dei weekend era `range(1, nd - 1)` e saltava l'ultimo weekend dei
  mesi che finiscono di domenica → `range(1, nd)`. Il cambio lingua ora
  ridisegna anche il riepilogo (`lbl_nights` al posto di "notti" fisso).
  Proposta per il futuro: conto annuale dei weekend lavorati per ruotarli.
- **v25.8** — Variazioni su un planning SALVATO (tabella
  `planning_variations`, modello `PlanningVariation`). Il motore NON viene
  rilanciato (scelta dell'utente: il motore funziona e non va toccato):
  `_effective_saved()` in `main.py` sovrappone allo snapshot le righe
  `assenza` (campo `shift` = dove stava nello snapshot) e `sostituzione`
  (`replaces_id`), abbassa le quote del riepilogo per le assenze e mette
  le sostituzioni in `overtime_days` (verde). Lo usano GET saved, export
  del salvato (`/api/planning/saved/{y}/{m}/export`) e `_load_saved_days`
  (gennaio/continuità vedono i giorni effettivi). Ogni sostituzione conta
  come recupero maturato (`_recovery_balance` e `/api/recovery/balances`).
  Risalvare un mese con variazioni → 409 `has_variations`. Annullare
  un'assenza annulla anche la sua sostituzione. Suggerimenti sostituti in
  `substituteCandidates()` (`app.js`): colleghi di riposo, regole di
  `checkRuleViolations()` senza le quote mensili. Prossimo passo (v25.9):
  esterni dell'agenzia **Boss** (sigla tipo "AG"/"BOSS", fuori da quote e
  riepiloghi), messi solo a mano e sostituibili poi da un collega.
  Conferme: mai `confirm()` nativo (il pannello browser dell'app lo
  blocca e risponde "no"): usare `await askConfirm(msg)` in `app.js`.
- **v25.9** — Esterni dell'agenzia **Boss**: variazione `kind="esterno"`
  con `employee_id = "BOSS:<replaces_id>"` (un id per turno coperto; non è
  un dipendente, la FK non è applicata da SQLite). In `_effective_saved`
  entra nel turno ma NON in `overtime_days`; niente recupero; filtrato da
  `_record_holidays`; `excel_export.short_name` e `shortName()`/
  `employeeName()` in `app.js` lo mostrano come "BOSS" (`isBoss()`).
  API `POST /api/planning/variations/external`. Una sostituzione con un
  collega su un turno coperto da Boss rimpiazza l'esterno (stessa
  chiamata `/substitute`). Annullare l'assenza toglie anche l'esterno.
  Il motore non è stato toccato.

- **v25.10** — Login (`backend/auth.py`, middleware `require_login` in
  `main.py`). Attivo SOLO con env `PLANNING_AUTH=1` (in `planning.service`
  sul server); senza, nessun controllo (uso locale sui PC). Utenti in
  `users.json` (hash scrypt) e chiave cookie in `session.key`, entrambi nella
  cartella di lavoro, gitignorati e MAI su Drive/Git. Cookie `zp_planning`
  firmato HMAC (`utente|scadenza|firma`, la firma include un pezzo dell'hash:
  cambiare password chiude le sessioni). Aperti senza login solo
  `auth.OPEN_PATHS` (`/login`, `/style.css`, login/logout). `/api/*` senza
  sessione → 401 (`api()` in `app.js` porta a `/login`), il resto → 303 a
  `/login`. 5 errori per IP → 429 per 5 minuti (in memoria). Pagina
  `frontend/login.html` (IT/FR, lingua in `localStorage.planning_lang`, che
  ora ricorda anche la lingua del planning). Gestione utenti:
  `python -m backend.auth imposta|elenco|rimuovi`.

- **v25.11** — Cache del browser: dopo il deploy della v25.10 il browser
  teneva `app.js`/`style.css` vecchi (tasto Esci visibile ma senza effetto).
  `require_login` aggiunge `Cache-Control: no-cache` a tutto tranne `/api/`
  (anche senza login attivo), e `index.html`/`login.html` richiamano
  `app.js?v=XX.Y` / `style.css?v=XX.Y`. **A ogni nuova versione aggiornare
  anche questi `?v=`** insieme al badge.

- **v25.12** — Ruoli utente (`auth.ROLES`: `completo`/`limitato`; voci di
  `users.json` ora `{"hash", "role"}`, le vecchie stringhe valgono come
  `completo`). `/api/auth/me` restituisce `role`. Per i limitati
  (`_is_limited` in `main.py`): GET `/api/employees` toglie
  `HIDDEN_FOR_LIMITED` (preferenze, aggiunto/equipe/temporaneo, peso) ma
  lascia `is_titular` (serve al frontend per escludere il titolare da
  sostituti/vincoli); POST ignora `LOCKED_FOR_LIMITED` (restano i valori
  salvati o i default). Frontend: `LIMITED` in `app.js` nasconde
  `#btn-toggle-advanced`, tiene chiuso `#emp-advanced` e toglie icone/
  descrizione dai badge della Squadra. `loadCurrentUser()` va atteso prima
  di `loadEmployees()`. Aggiungere/eliminare dipendenti resta permesso.

- **v25.13** — Vincoli manuali `giorno` (07-19) e `notte` (19-07): nuove
  voci del menu Tipo in "Ferie & Vincoli" (`type_giorno`/`type_notte`,
  IT/FR). Il backend le accettava già (`ASSIGNABLE_TYPES`) ma il motore le
  ignorava; ora `engine.py` impone `x_day == 1` / `x_night == 1` (stesso
  schema di `chef2`), le altre regole restano valide. Aggiunte alla
  diagnosi (`relaxable_types`, messaggi `diag_giorno`/`diag_notte`).
  Unico intervento sul motore, minimo: da provare con un mese reale.

- **v25.14** — Eliminare un planning salvato: `DELETE
  /api/planning/saved/{year}/{month}` (`delete_saved_planning` in
  `main.py`), 403 per gli utenti `limitato` (`_is_limited`), 404 se il mese
  non è salvato. Toglie `SavedPlanning` + `PlanningVariation` +
  `RecoveryEarned` del mese + le righe `holiday_history` AUTOMATICHE
  (`auto_dic` per dicembre, `auto_gen` con `year - 1` per gennaio). NON
  tocca `ManualConstraint`, righe `manuale` dello storico feste né il
  motore. Frontend: `#btn-delete-saved` accanto a "Visualizza" (nascosto ai
  limitati in `loadCurrentUser`), conferma con `askConfirm`, messaggio in
  `#saved-status`; se si sta guardando quel mese esce dalla vista salvato.
  Provato su una copia del db con login attivo (completo 200, limitato 403,
  senza login 401). Irreversibile: il recupero è solo dai backup del server.

- **v25.15** — Preferenza `pref_weekend` ("Pref. 3 weekend"): colonna
  nuova su `employees` (creata da sola da `_migrate_add_missing_columns`
  all'avvio), in `models`/`schemas`, nascosta ai limitati
  (`HIDDEN_FOR_LIMITED`). Motore (`engine.py`, dopo `at_least_two`): bonus
  +100 `at_least_three` per chi la ha, SOFT come quello a 2, quindi non può
  rendere un mese impossibile. Frontend: casella `#emp-pref-weekend`, icona
  `calendar` nello sprite, avviso `wkGoal` (3 invece di 2) in
  `renderCounts`. Provato su dati reali: 3 weekend solo nei mesi dove le
  regole lo permettono (ott 2026, lug 2027); un obbligo rigido a 3 è
  IMPOSSIBILE in gran parte dei mesi (ritmo 2-2 + quote). Il risultato
  varia un po' tra una generazione e l'altra (limite di tempo del
  solutore). Nota: febbraio 2027 dà "Nessuna soluzione" anche col motore
  v25.14 e senza vincoli: problema preesistente, da indagare.

- **v25.16** — Febbraio a 28 giorni non aveva soluzione (INFEASIBLE in 0,5 s,
  non timeout): con "esattamente un blocco da 3" restano 56 calendari per
  persona (1015 a 31 giorni) e la squadra non copre tutti i giorni, qualunque
  sia l'organico (provato con CP-SAT solo sui calendari). Ripiego in
  `ShiftEngine.generate`: se lo stato è `INFEASIBLE` (NON se è scaduto il
  tempo) e `allow_two_block3` è False, riprova con 1-2 blocchi da 3;
  `EngineResult.relaxed_block3` e `relaxed_block3` nella risposta di
  `/api/planning/generate`; `doGenerate()` aggiunge `relaxed_note` sotto
  "Genera planning". I mesi che funzionano non passano mai dal ripiego
  (provato su gen 2027, mar 2027, feb 2028). La diagnosi dei vincoli
  impossibili funziona come prima. Con assenze, riposi forzati o turni
  imposti febbraio era impossibile comunque: il ripiego copre anche questi.

- **v25.17** — Form vincoli ("Ferie & Vincoli"), solo frontend. Bug 1:
  `#c-day-to` seguiva `#c-day-from` solo se restava indietro, quindi dopo
  aver inserito il 20 scegliere il 5 salvava 5–20 (16 giorni). Ora
  `syncDayTo()`: "Al giorno" segue sempre, tranne se l'utente l'ha toccato
  (`dayToTouched`); dopo ogni aggiunta riparte da "Dal giorno". Bug 2:
  `loadConstraints()` mostrava "primo–ultimo giorno" per persona+tipo
  (9-10 e 16-17 → "(9–17)"): ora una riga per ogni gruppo di giorni
  consecutivi (`daysLabel`), e la X cancella solo quel gruppo. Il messaggio
  `constraint_added` elenca persona, tipo, giorni e conteggio. I dati nel
  database erano già corretti: nessuna migrazione.

- **v25.18** — Ordine dei dipendenti scelto dall'utente. Colonna
  `employees.sort_order` (NULL = mai ordinato; creata da
  `_migrate_add_missing_columns`). `_employees_in_order()` in `main.py` è
  l'unica fonte dell'ordine: la usano `GET /api/employees` e
  `_load_employees` (quindi anche export Excel, riepiloghi e bilanci).
  `PUT /api/employees/order` `{ids}` salva l'ordine (id sconosciuto → 400, id
  non indicati in coda); un dipendente nuovo va in fondo (si fissa prima
  l'ordine attuale). Frontend: pannello `#order-panel` (frecce, `moveEmployee`),
  `orderIndex(id)` usato nelle celle del planning (prima `.sort()`
  alfabetico) e nello storico feste; Excel ordina con `pos()`. Il motore non
  è stato toccato: ordina già da sé per peso, a parità l'ordine di ingresso
  può cambiare, quindi a parità di dati un planning rigenerato può uscire
  diverso ma ugualmente valido.

- **v25.19** — "Esporta Excel" non si blocca più. Causa: `GET
  /api/planning/export` chiamava `_generate_full` (rilancia il solutore:
  19-43 s sul server ARM, 8 thread al 100%, nessun segnale a video; e due
  generazioni dello stesso mese NON sono identiche, quindi il file poteva
  differire dallo schermo). Ora `POST /api/planning/export`
  (`export_excel_from_screen`, schema `ExportIn`) riceve `days` e
  `overtime_days` di `LAST_RESULT` e chiama solo `build_excel` (0,03 s);
  il frontend lo usa con `exportFromScreen()` (fetch + Blob, pulsante
  disabilitato mentre lavora). Il vecchio GET resta ma non è più usato;
  l'export di un planning SALVATO era già istantaneo.

- **v25.20** — "Salva planning" salva il planning MOSTRATO. Prima
  `POST /api/planning/save` rigenerava con `_generate_full` (due calcoli
  dello stesso mese non sono identici: lo salvato poteva differire dallo
  schermo). Ora `SavePlanningIn.plan` (days, targets, night_targets,
  riposi_dovuti, overtime_days di `LAST_RESULT`) viene controllato da
  `_validated_plan` (giorni 1..N, id esistenti, straordinario nel mese →
  altrimenti 400 `plan_invalid`, senza toccare nulla) e salvato così com'è;
  da lì recuperi (`RecoveryEarned`) e storico feste (`_record_holidays`)
  come prima. Senza `plan` il vecchio comportamento (rigenera) resta come
  compatibilità. Il frontend salva `LAST_RESULT.year/month/chef_present`
  (`doGenerate` ora imposta `LAST_RESULT.chef_present`), non i menu
  mese/anno. Provato: salvato identico allo schermo anche con correzioni
  manuali; 409 `already_saved`/`has_variations` invariati.

- **v25.21** — Limiti per preferenza (costanti in testa a `engine.py`:
  `PREF_NIGHT_NIGHTS=(8,10)`, `PREF_DAY_DAYS=(8,10)`, `NO_PREF_NIGHTS=(3,7)`,
  `JOLLY_NIGHTS=(1,12)`, `MIN_WEEKDAY_DAYS=4`). ATTENZIONE alla lettura:
  Pref. Notte limita le NOTTI (8-10); Pref. Giorno limita le GIORNATE
  (`day_targets`, 8-10 turni di Giornata, quindi ~5-7 notti), non le notti;
  senza preferenza 3-7 notti (era 3-8). Se ha entrambe le preferenze vince
  Notte (ordine dell'`elif`). Chi ha ferie/malattia nel mese ("jolly") non ha
  limiti per preferenza (1-12 notti, come prima). Regola nuova: ogni persona
  di turno fa almeno 4 Giornate (`x_day`) dal lunedì al venerdì
  (`weekday_min`, festivi infrasettimanali contati come feriali); per i jolly
  in proporzione `4 * target // 15`. Il parametro `prefs_rule=False` toglie
  tutto questo e serve solo alla diagnosi: `_diagnose` ha la nuova categoria
  `preferenze` (testo `diag_category_preferenze`). Provato (CP-SAT + verifica
  indipendente dei planning) su tutti i mesi, squadra reale 11 persone + capo
  (5 Notte, 3 Giorno, 3 senza): tutti fattibili, febbraio col ripiego v25.16.
  Squadre da 9 a 12 persone di turno fattibili in tutti i mesi; con 13
  persone di turno FEBBRAIO è impossibile già col motore v25.20 (195 giorni
  di lavoro su 196 posti disponibili, `is_overflow` scatta solo sopra 196).
  Limite strutturale delle notti: al massimo 3 per notte, quindi a febbraio
  il totale notti ≤ 84: 11 persone tutte Pref. Notte (88) è impossibile,
  a marzo (≤ 93) no. Le preferenze 3 weekend e 3-3 non cambiano. Aggiunto
  testo `pref_limits_hint` nelle Opzioni avanzate. Aggiunto/Equipe/Temporaneo
  e il peso gerarchico NON influenzano il calcolo (solo etichette / ordine
  interno).

- **v25.22** — Secondo ripiego di febbraio: fino a 4 persone di NOTTE.
  `allow_night4` (non passarlo a mano) lo attiva `ShiftEngine.generate`
  SOLO se `month == 2`, lo stato è `INFEASIBLE` e il ripiego dei blocchi da
  3 (v25.16) è già attivo; poi `max_n = max(max_n, 4)`. Catena: normale →
  2 blocchi da 3 → 4 di notte. `EngineResult.relaxed_night4` e
  `relaxed_night4` in `/api/planning/generate`; `doGenerate()` aggiunge
  `relaxed_night4_note`. Presenze normali: Giorno 2-4 (5 solo in overflow),
  Notte 2-3 (4 solo in overflow, cioè se i giorni di lavoro totali superano
  7 × giorni del mese). Provato: 13 persone di turno su feb 2026/2027 ok
  (13-14 notti con 4 persone, mai più di 4); 15 mesi con la squadra reale
  non lo attivano; fuori da febbraio un mese impossibile resta impossibile.
  Non attivata la sospensione delle preferenze (terzo gradino proposto):
  richiesta solo la modifica "4 a notte".

- **v25.23** — Colonna "G lun-ven" nel Riepilogo turni (`renderCounts()`,
  `weekdayDays`, `lbl_wd`/`wd_hint`): Giornate lun-ven per persona, minimo
  `min(4, target)` o `floor(4*target/15)` se la persona ha ferie/malattia
  (`wk.absent`, stessa formula di `weekday_min` nel motore). Arancione
  (`.wk-warn`) sotto il minimo. Solo frontend.

- **v25.24** — Capo squadra = SSIAP 2 = campo `is_equipe` (la vecchia
  etichetta "Equipe" era l'abbreviazione di "chef d'équipe"; la colonna
  `ssiap_level` del DB resta inutilizzata). Etichetta rinominata
  `lbl_equipe` "Capo squadra (SSIAP 2)". Regola MORBIDA in `engine.py`
  (prima del blocco Natale): per ogni coppia di capo squadra, per ogni
  giorno e per Giornata e Notte, penalità `SSIAP2_OVERLAP_PENALTY=200` se
  coincidono; attiva solo con 2-3 capo squadra (`SSIAP2_MAX_GROUP=3`); con
  più di 3 è saltata (`ssiap_skipped`), con meno di 2 non c'è nulla da fare.
  `EngineResult.ssiap_active/ssiap_skipped/ssiap_overlaps` (conteggio dei
  turni con >=2 capo squadra insieme, `_count_ssiap_overlaps`), esposti da
  `/api/planning/generate`; note `ssiap_overlap_note`/`ssiap_skipped_note`.
  Analisi di fattibilità (copia del motore, regola DURA): "non sullo stesso
  turno" fattibile con 2-3 persone in ogni mese (feb col ripiego), 4 solo
  nei mesi da 30-31 giorni, 5+ mai (15 turni a testa > 2 turni al giorno);
  "non nello stesso giorno" solo 2 persone e non a febbraio; "uno su ogni
  turno" impossibile. Per questo la regola è morbida. Provato: Romeo+Zuppardo
  0 turni insieme in 14 mesi (prima fino a 9), nessun peggioramento dei
  weekend, turno imposto a mano sullo stesso giorno cede (1 turno insieme).
  Le correzioni manuali successive alla generazione non ricalcolano il
  conteggio.

- **v25.25** — Nuovo agente in affiancamento, SENZA toccare `engine.py`.
  Colonna `employees.new_from` ("AAAA-MM", migrazione automatica; schema
  con `pattern`). `_generate_full` (main.py) toglie dal motore gli agenti con
  `trainee.is_training(e, year, month)` (new_from == mese generato) e i loro
  vincoli; il motore genera la squadra normale; poi
  `trainee.apply_trainees()` (nuovo `backend/trainee.py`, CP-SAT piccolo,
  1 thread, `random_seed=1`: ripetibile) aggiunge il nuovo agente SOPRA come
  soprannumerario (non conta nelle coperture 2-4/2-3): massimizza i turni con
  >= `MIN_COLLEAGUES` colleghi già presenti (vedi v25.26) con le regole personali (giorno dopo notte, 2 riposi dopo
  le notti, max 3 lavoro/riposo di fila, niente giorno isolato, quota Sacri
  15, >= 4 Giornate lun-ven, notti 3-7, ferie/malattia/riposo/giorno/notte
  suoi). Se non esce, allenta a gradini (livello 0-3, `relaxed`). Scrive anche
  targets/riposi_dovuti/night_targets per lui. `/api/planning/generate`
  aggiunge `trainees` {id: {shifts, with_team, min_colleagues, relaxed}}.
  Frontend: casella `#emp-new` + `#emp-new-from` (proposto il mese del
  planning, `syncNewAgentFields`), etichetta "Nuovo agente dal ..." nel
  badge (anche per i limitati), `isTrainee()` → nome sottolineato
  (`.trainee-name`) nelle celle, `trainee_note` dopo la generazione. Dal mese
  dopo è un agente normale (passa dal motore). Interpretazione INIZIALE
  (corretta in v25.26): 3 colleghi oltre a lui. Limite noto: due nuovi agenti nello stesso mese ricevono gli stessi turni.
  Provato (copie): 14 mesi, 13-15/15 turni con >= 3 colleghi, assenze,
  salvataggio, Excel, mese successivo, migrazione.

- **v25.26** — Nuovo agente: "tre con lui" (indicazione dell'utente).
  `trainee.py`: `MIN_TEAM = 3` persone nel turno LUI COMPRESO,
  `MIN_COLLEAGUES = MIN_TEAM - 1 = 2`. Punteggio per turno: 1000 se i
  colleghi sono >= 2 e con lui non si supera la presenza normale
  (`NORMAL_MAX`: 4 di giorno, 3 di notte), 600 se >= 2 ma si supera,
  100 per collega se sono meno di 2. Dato che il motore garantisce sempre
  almeno 2 persone per turno, la condizione "tre con lui" è sempre
  soddisfatta: il criterio che conta in pratica è non superare i massimi.
  `info[eid]` ora ha `with_team`, `over_max`, `min_team` (era
  `min_colleagues`). Testi `trainee_note`/`new_agent_hint` aggiornati.
  Provato (14 mesi, assenze): 15/15 turni in turni da >= 3 persone, oltre
  la presenza normale solo 3 turni a febbraio. Motore non toccato.

- **v25.27** — Continuità col mese precedente + saldo recuperi + storico
  feste. MOTORE (`engine.py`, modifica ADDITIVA): parametro
  `prev_tail` {eid: [ultimi giorni, dal più vecchio]} → `_tail_for()` e, per
  ogni lavoratore, regole a cavallo per `tail_level` (0 = tutte: giorno dopo
  notte, 2 riposi dopo notti, max 3 lavoro e max 3 riposo di fila, rientro
  ferie, giorno di riposo/lavoro isolato, `is_start[1]`; 1 = sicurezza: giorno
  dopo notte, 2 riposi dopo notti, max 3 lavoro; 2 = solo giorno dopo notte;
  3 = nessuna). Gradini in `generate()` DOPO i ripieghi di febbraio
  (blocchi da 3, 4 di notte): `tail_level += 1` se INFEASIBLE.
  `EngineResult.tail_used/tail_dropped/tail_level`. Senza `prev_tail` il
  modello CP-SAT è IDENTICO a v25.26 (confronto del protobuf su 20 casi:
  mesi 2026-28, 13 persone, febbraio, ferie, riposi forzati, storico feste);
  rifarlo a ogni modifica del motore. Catena di 12 mesi: 111 problemi a
  cavallo senza tail, 0 con tail. SERVER (`main.py`): tabelle nuove
  `continuity_tails` (ContinuityTail: ultimi 4 giorni del mese PRECEDENTE,
  JSON) e `recovery_opening` (RecoveryOpening, entra in `_recovery_balance` e
  `/api/recovery/balances`); `_build_prev_tail()` prende il tail dal planning
  SALVATO del mese prima (`_tail_from_saved`, ha la precedenza e vale da
  subito per tutti i mesi) altrimenti da quello manuale; per gennaio senza
  dicembre salvato `_synthesize_prev_december()` ricava il 31 dicembre dal tail
  manuale e Natale dallo storico (serve il 31, altrimenti nulla).
  `/api/planning/generate` aggiunge `tail_used/tail_dropped/tail_level/
  tail_source`. API: `GET/PUT/DELETE /api/continuity/{y}/{m}` (y/m = mese da
  GENERARE; il tail si salva sul precedente), `GET/PUT /api/recovery/opening`,
  `PUT /api/holidays/history/year/{y}` (sostituisce solo le righe `manuale`).
  FRONTEND: finestra `#continuity-overlay` (`openContinuityModal`,
  `ensureContinuity` chiamata da `doGenerate`; "Salta" ricordato in
  `localStorage.planning_cont_skip`), bottoni `#btn-continuity` e
  `#btn-recovery-opening`, note `tail_*_note`. Il trainee (v25.25) non ha
  tail. Nota: con calendari casuali il motore scende ai gradini 1-2; con
  calendari realistici (97% livello 0) quasi mai.

- **v25.28** — Sostituzione AUTOMATICA del capo (`engine.py`, additiva).
  `chef_candidates` (ids; None/[] = nessuna): per ogni giorno feriale non
  festivo (`FIXED_HOLIDAYS`) in cui il titolare ha un vincolo manuale e non
  c'è una `chef2` manuale, variabili `chef_s[w, d] <= x_day[w, d]`, max 1 al
  giorno, e copertura minima `sum(x_day) - sum(chef_s) >= 2` (il sostituto
  non conta come agente di pattuglia, come per `chef2`); obiettivo: premio
  `CHEF_SUB_REWARD`=500 per giorno coperto, +40 se Aggiunto
  (`is_adjoint`), +20 per la stessa persona su giorni feriali consecutivi
  (`chef_same`). Morbida: un giorno non coperto resta tale
  (`EngineResult.chef_uncovered`); `chef_subs` {giorno: id}; `days[d]["chef"]`
  riporta il sostituto. Senza giorni da coprire il modello è IDENTICO a
  v25.27 (confronto del protobuf su 19 casi, anche con capo assente solo nel
  weekend/festivo e con `chef2` manuale). `_generate_full(chef_substitute_ids)`:
  None = tutti gli `is_adjoint`/`is_equipe` non titolari e non nuovi;
  `GenerateIn.chef_substitute_ids`; l'API restituisce `chef_subs` e
  `chef_uncovered`. FRONTEND: chip `#chef-sub-chips` (scelta in
  `localStorage.planning_chef_subs`, nascosti ai limitati), nota
  `chef_sub_note`; AVVISO (non cambia le regole): `updateChefHint()` e conferma
  in `submit` quando una `chef2` manuale include sabato/domenica/festivi
  (`FIXED_HOLIDAYS_JS`, da tenere uguale a `FIXED_HOLIDAYS`). Le `chef2`
  manuali restano com'erano: forzano la Giornata su OGNI giorno indicato,
  anche festivo/weekend, e 5 giorni di fila violano il limite di 3 (causa del
  "Nessuna soluzione" di gennaio 2027). Provato: una settimana, due, mese
  intero, solo Aggiunto (3 coperti + 2 scoperti segnalati), solo capo squadra,
  gennaio 2027 con i dati veri (Bertrand 4, 5 o Zuppardo).

- **v25.29** — Chi fa il capo. (1) VISUALIZZAZIONE: il sostituto (manuale o
  automatico) resta nella lista `giorno` dei dati (così quote, riepiloghi,
  regole e salvataggio non cambiano) ma NON si mostra nella colonna Giorno:
  `fmt((rd.giorno).filter(id => id !== rd.chef))` in `app.js` e filtro in
  `excel_export.build_excel`; riepilogo con "Capo N" (`chefDays`,
  `lbl_chef_days`). (2) MOTORE (additivo, prima della copertura giornaliera):
  dopo l'ultimo giorno di un blocco da capo, `work[w, d+1] == 0` e
  `work[w, d+2] == 0`, per `chef2` manuali (costante) e automatiche
  (`OnlyEnforceIf([chef_s[w,d], not chef_s[w,d+1]])`), tramite `chef_lit`.
  Senza sostituzioni modello identico a v25.28 (18 casi). Regressione nota:
  `chef2` manuale sulla STESSA persona venerdì e lunedì diventa impossibile
  (dopo il venerdì riposa sab-dom; il lunedì isolato viola "niente giorno di
  lavoro isolato"); con persone diverse o in automatico esce.
  (3) Tolta la casella `#p-chef-present`: `chef_present` è sempre true
  (parametro API/DB invariato). Prima serviva solo a mostrare il nome del
  titolare nella colonna Capo. Provato: 15+ generazioni con sostituzioni
  automatiche e manuali, zero violazioni dei 2 giorni di riposo; gennaio
  2027 con i dati veri (Bertrand capo 4-5, poi 6-8 a riposo).

- **v25.30** — (1) MOTORE (additivo): i jolly (ferie/malattia nel mese,
  `is_jolly`) ora hanno anche loro "niente riposo isolato" (saltato accanto a
  un'assenza, come per tutti) e "niente lavoro isolato", comprese le regole a
  cavallo col mese prima a `tail_level` 0; NON il blocco da 3. Blocco separato
  prima di `if not self.is_jolly[eid]`, attivo con `self.jolly_rhythm`
  (default True). Gradino in `generate()`: se INFEASIBLE dopo i ripieghi di
  febbraio, `jolly_rhythm = False` (comportamento v25.29) PRIMA di
  `tail_level += 1`; a ogni gradino di tail si riparte con `jolly_rhythm =
  True`. `EngineResult.jolly_relaxed`, API `jolly_relaxed`, nota
  `jolly_relaxed_note`. (2) SERVER: `_generate_full` passa al motore le
  correzioni salvate (`PlanningOverride`, giorno/notte/riposo) come vincoli
  manuali dello stesso tipo, solo per i lavoratori (no titolare, no nuovi
  agenti) e non sopra ferie/malattia/chef2/recupero dello stesso giorno;
  `_apply_overrides` resta dopo (no-op se già rispettate). Correzione
  incompatibile → 409 con diagnosi (`diag_giorno`/`diag_notte`). API
  `overrides_count`, nota `overrides_note`. Causa: le correzioni sovrapposte
  dopo il calcolo davano Giornata dopo Notte (gennaio 2027, Bertrand G 23-24).
  Senza jolly e senza correzioni modello IDENTICO a v25.29 (25 casi, anche via
  `_generate_full`; anche con assenze e `jolly_rhythm=False`). Provato:
  gennaio 2027 dati veri 3+1 generazioni (anche nel browser) zero problemi al
  verificatore; 26 mesi con assenze casuali, regola mai allentata; correzione
  impossibile (Bertrand N 22 + G 23) rifiutata con diagnosi.

- **v25.31** — Stampa (solo frontend). `#p-print-orientation` parte da
  `portrait`. Classe `.no-print` (nascosta in `@media print`): `#chef-sub-row`,
  card Correzione manuale, recuperi da scontare, card Planning salvati. In
  stampa `#tab-planning .grid-2` torna visibile (block) e la card del
  riepilogo (`.print-page2`) va a pagina nuova (`break-before: page`), card
  bianche. Verticale: `fitPortraitSizing()` clona la tabella in un div
  `.print-measure` (733 px = 194 mm, stesse regole della stampa verticale,
  duplicate nel CSS: TENERLE ALLINEATE) e scende da 18 px di 0,25 finché
  l'altezza è <= `PRINT_PORTRAIT_MAX_H` (1035; area utile 1062 = 281 mm,
  provato: 1051 sta, 1085 sborda). `fmt()` unisce con `,<wbr>` e in stampa
  `word-break: normal; overflow-wrap: anywhere` (a capo dopo le virgole); `th`
  in stampa 0.78em nowrap. `beforeprint` chiama `applyPrintSizing` (Ctrl+P).
  Prova: Chrome headless via CDP `Page.printToPDF` su server di prova.

- **v25.32** — `trainee.py` (motore NON toccato): weekend liberi del nuovo
  agente. In `_solve`, per ogni sabato `fw` = sab e dom senza lavoro (stessa
  definizione del motore), `WEEKEND_FREE_BONUS`=30 ciascuno e, se non jolly,
  `WEEKEND_TWO_FREE_BONUS`=2500 se >= `MIN_FREE_WEEKENDS`=2 (morbido, a ogni
  gradino). 2500 > 5 x (1000-600): pesa più di "non superare NORMAL_MAX".
  `info[eid]["free_weekends"]`. Causa: gennaio 2027 Ielo (`new_from` 2027-01)
  4 weekend lavorati su 5. Provato: 14 mesi (anche con ferie), confronto
  vecchio/nuovo sullo stesso `result` del motore: weekend liberi 0-2 → 2-4,
  `with_team` sempre pieno, `over_max` +1 solo a settembre, regole personali
  rispettate (verificatore indipendente).

- **v25.33** — (1) ROTAZIONE WEEKEND: `backend/weekends.py` (puro) conta dai planning
  SALVATI (giorni effettivi) dei 12 mesi prima weekend lavorati/liberi e `excess` =
  scarto dalla media in proporzione ai weekend disponibili. `GET /api/weekends/balance`,
  riquadro `#wkb-list`. Motore (additivo): `weekend_excess` cambia solo il peso di `fw`
  (30 + `excess` x `WEEKEND_BALANCE_STEP`=80, limiti -25/+180; mai negativo per
  `pref_weekend`). Senza dati salvati modello IDENTICO a v25.32 (protobuf, 72 casi).
  LIMITE misurato enumerando i calendari 2027: il ritmo 2-2 con un blocco da 3 ammette
  al massimo 2 weekend liberi in quasi tutti i mesi, quindi la rotazione decide solo chi
  ne ha 1 invece di 2 (prova: 1,67-1,83 liberi sopra media contro 1,4-1,6 sotto); in una
  catena di 6 mesi lo scarto massimo resta circa uguale (3,55 -> 2,86, senza rotazione
  3,72). Per andare oltre bisognerebbe allentare il ritmo: decisione dell'utente.
  (2) SPOSTAMENTI su un salvato: variazione `kind="spostamento"`, `POST
  /api/planning/variations/move`, nessun recupero; rimettere la persona dov'era toglie la
  riga. Se poi quel giorno è assente o sostituisce, la riga cambia tipo e `moved_shift`
  (colonna nuova, migrazione automatica) ricorda lo spostamento, ripristinato da
  `_remove_variation`. Straordinario spostato a riposo: tolto da `overtime_days` e dal
  recupero (`_cancelled_overtime`). Frontend `#move-form`, `moveWarnings()` (regole +
  copertura minima 2 + capo); `#saved-select` propone il mese in corso.
  (3) `type_riposo` = "Riposo"/"Repos" (valore `riposo` invariato).

- **v25.34** — Secondo blocco da 3 per chi è sopra la media dei weekend (scelta
  dell'utente dopo simulazione), SOLO se la persona ha `employees.extra_block3`
  (casella `#emp-extra-block3`, default spenta, nascosta ai limitati: "non tutti
  amano fare 3 giorni di lavoro"): in `engine.py`, con `weekend_excess >=
  WEEKEND_EXTRA_BLOCK3_FROM` (1.0, stessa soglia dell'arancione in `#wkb-list`) i blocchi
  da 3 sono 1-2 invece di esattamente 1, solo per quella persona. Allarga le soluzioni,
  quindi non può rendere impossibile un mese. `_diagnose` riceve `weekend_excess`.
  Simulazione gen-giu 2027 (ferie inventate, 2 prove, casella attiva per tutti): scarto massimo da 3,55 a 1,55-1,72
  (con 1 blocco 2,43-2,87; con 3 blocchi 1,0, scartato perché più pesante). Senza dati
  salvati modello identico a v25.32.

- **v25.35** — (1) TEMA CHIARO: `data-theme="light"` su `<html>` (assente = scuro),
  `localStorage.planning_theme`, applicato da uno script in `<head>` di `index.html` e `login.html`
  prima del CSS; pulsante `#btn-theme` (`updateThemeButton()`, richiamata da `applyI18n`). Colori
  solo come variabili in testa a `style.css`: per un colore nuovo dare il valore in TUTTI E DUE i
  temi (testo su fondo pieno: `--on-amber`/`--on-blue`/`--on-alert`). La stampa non cambia.
  (2) LIMITATI: `DELETE /api/planning/saved` permesso anche a loro (scelta dell'utente; prima 403), pulsante compreso.
  (3) `_hide_night_limits()`: per i limitati `night_targets` arriva vuoto (rivelava Pref. Giorno/
  Notte) in generate, saved e variazioni; se salvano loro, nello snapshot resta `{}` (nessuno lo
  usa). Motore non toccato.

- **v25.36** — Finestra "Il planning non esce" (`engine.py` NON toccato).
  `backend/explain.py`: `explain(engine)` usato solo dopo un "non ok":
  (1) per persona, mini-modello con le regole personali del motore a ripieghi
  già concessi → gruppo minimo di giorni + regole in conflitto e vincoli da
  togliere (1, altrimenti 2); (2) giorni con < 4 persone o troppi turni
  imposti; (3) squadra insufficiente. **Se si cambia una regola personale in
  `engine.py`, cambiarla anche in `_Person.possible`** e rifare il confronto
  casuale (vincoli di una persona: explain trova un problema <=> il motore non
  ha soluzione; fatto: 236 casi, 53 impossibili, 0 differenze). `_generate_full` chiama
  `generate(diagnose=False)` e poi `_failure_detail()` (main.py), che prova le
  correzioni col motore (`verify_fixes`, max 4) e usa `engine._diagnose()` solo
  se explain non trova nulla. 409 con `{error, diagnosis, problems, tight,
  timed_out}`; ogni giorno ha `constraint_id`/`override_id`. Ai limitati
  `_hide_failure_limits` toglie `nights`/`days_range` (regola generica
  `limits`). Frontend: `#fail-overlay`, `LAST_FAILURE`, `renderFailure()`,
  `removeAndRetry()` (cancella vincolo/correzione e rigenera), testi `fail_*`
  e `rule_*`. Un errore che non è `no_solution` (server giù) mostra il testo
  tecnico, non più "nessuna soluzione".

## Repository Git

Il progetto è versionato con Git e pubblicato su
`https://github.com/rantal75/security-planning` (branch locale `master`,
che corrisponde a `main` su GitHub). La cartella sta su Google Drive
(`G:\Il mio Drive\Lavoro\Prog planning\security-planning`) e l'utente ci
lavora da due PC Windows. Serve Python 3.12 (Python 3.14 non è compatibile
con `pydantic-core`/PyO3 al momento). Ogni PC ha il suo virtualenv in
`C:\venvs\security-planning`, fuori da Drive (fisso e portatile). Il
vecchio `.venv` dentro la cartella di Drive NON va usato: OR-Tools si
blocca all'import perché Drive legge troppo lentamente le sue DLL. Non avviare il
gestionale su entrambi i PC insieme: `planning.db` è sincronizzato da Drive.

## Avvio locale

```bash
cd security-planning
C:\venvs\security-planning\Scripts\uvicorn backend.main:app --reload   # entrambi i PC
```

Poi aprire il browser su http://127.0.0.1:8000/. Il database `planning.db`
viene creato automaticamente al primo avvio.

## Note per chi continua lo sviluppo

- L'utente (Alex) non è uno sviluppatore esperto: scrivere spiegazioni
  chiare, passo per passo, e chiedere sempre conferma prima di comandi
  potenzialmente distruttivi.
- Il codice non è mai stato testato con un ambiente OR-Tools reale prima
  della v25.x: prima di considerare "finita" una modifica alla logica del
  motore (`engine.py`), va verificata con un mese vero e vincoli reali.
- Tab "Ferie & Vincoli" e "Planning" sono state verificate su viewport
  tablet (768px) e desktop (1280px) dopo il fix v25.2: nessuna icona
  sovradimensionata, nessun overflow orizzontale della pagina (la tabella
  del planning scorre correttamente solo al proprio interno, tramite
  `#planning-table-wrap { overflow-x: auto; }`). Nessuna modifica
  aggiuntiva è stata necessaria: il fix CSS di v25.2 era già globale
  (classi `.icon`, `.chip`, `.field-row` condivise da tutte le tab).
- Esiste un secondo progetto separato dell'utente (revisione di schede PDF
  di sicurezza antincendio) che NON ha nulla a che fare con questo — non
  confondere i due contesti.
