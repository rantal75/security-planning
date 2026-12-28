# Gestione Sicurezza — Planning Turni (riscrittura)

Riscrittura completa della v24.85 (Colab + ipywidgets). Stessa logica di
fondo (Python + Google OR-Tools CP-SAT per il calcolo), ma riorganizzata in
un'applicazione vera: **backend FastAPI** + **database SQLite** + **frontend
web** al posto del notebook Colab.

## Versione

Il salto da v24.x a **v25.x** segna il cambio di architettura (Colab →
FastAPI/SQLite/web); da qui in avanti la numerazione continua in modo
progressivo a ogni modifica. Versione corrente visibile anche nell'interfaccia
(badge accanto al titolo, in alto a sinistra).

| Versione | Data | Cosa è cambiato |
|----------|------|------------------|
| v25.0 | 2026-09-04 | Prima consegna della nuova architettura: riscrittura completa da Colab/ipywidgets a FastAPI + SQLite + frontend web (vedi sezione "Cosa è cambiato rispetto alla v24.85" più sotto). |
| v25.1 | 2026-09-04 | Sostituite tutte le emoji dell'interfaccia (☀️🌙👑🥈🥉⏳🛡️📥🖨️🛠️⚠️ ecc.) con un set di icone SVG disegnate su misura, in stile "console operativa". Palette e font invariati. |
| v25.2 | 2026-09-05 | Corretta la visualizzazione delle icone: su alcuni browser risultavano enormi e spingevano fuori pagina la lista dipendenti. Aggiunte dimensioni esplicite alle icone SVG e reso più robusto il layout a "pillola" (chip) delle preferenze, con andare a capo automatico per una migliore visualizzazione anche su tablet. |
| v25.3 | 2026-11-09 | Riunite le due linee di lavoro: le funzioni sviluppate a settembre partendo dalla v25.0 (straordinario e giorni di recupero, planning salvati e visualizzazione in sola lettura, correzioni manuali con avvisi, continuità con il mese precedente, orientamento di stampa) ora usano le icone SVG e il layout della v25.2. Sostituite con icone anche le emoji rimaste nelle parti nuove (nuove icone: salva, occhio, indietro, archivio, straordinario in verde). |
| v25.4 | 2026-11-09 | Regola Natale/Capodanno. Natale = Giornata o Notte del 24 o del 25 dicembre; Capodanno = Giornata o Notte del 31 e Giornata del 1° gennaio. Chi lavora una festa non lavora l'altra (regola fissa), quindi chi non fa Natale ha il 24 e il 25 di riposo. Le feste ruotano su tutta la squadra: il motore dà la precedenza a chi le ha fatte meno di recente (preferenza forte). Il planning di gennaio legge il dicembre salvato per il 1° gennaio. Nuovo riquadro "Natale e Capodanno — rotazione" in Ferie & Vincoli, con lo storico per anno (automatico dal salvataggio di dicembre e gennaio, inseribile a mano per gli anni passati). Il capo titolare è escluso. |
| v25.5 | 2026-11-09 | Ferie & Vincoli: se "Al giorno" restava più basso di "Dal giorno" (es. cambiando solo "Dal giorno"), il vincolo non veniva aggiunto e non compariva nessun messaggio. Ora "Al giorno" segue da solo "Dal giorno", ogni errore viene mostrato e dopo l'aggiunta compare "Premi Genera planning per applicarlo". Il riquadro mostra anche il mese a cui vanno i vincoli. Motore: un riposo forzato o un recupero subito dopo le ferie non rende più il mese impossibile (il giorno di rientro si sposta in avanti). |
| v25.6 | 2026-11-09 | All'avvio il gestionale propone il mese prossimo invece di Gennaio, così ricaricando la pagina ferie e riposi non finiscono nel mese sbagliato. |
| v25.7 | 2026-11-09 | Riepilogo turni: resoconto weekend per dipendente (lavorati = turno sabato o domenica; liberi = riposo sabato e domenica; solo weekend completi del mese, esclusi quelli in ferie/malattia), in arancione chi ha meno di 2 weekend liberi. Il motore ora considera anche l'ultimo weekend dei mesi che finiscono di domenica. Riepilogo tradotto anche in francese. |
| v25.8 | 2026-11-09 | Variazioni su un planning salvato, senza ricalcolare il mese col motore: si segna chi è assente (malattia/ferie, da un giorno a un altro), il programma mostra i turni rimasti scoperti e suggerisce i colleghi di riposo che possono coprirli (verde = rispetta le regole di sicurezza, arancione = con il motivo). Il sostituto si conferma a mano e matura un giorno di recupero. Variazioni annullabili, evidenziate in tabella e incluse nell'Excel; un mese con variazioni non si può risalvare finché non vengono annullate. Le conferme compaiono in una finestra dentro la pagina (non più quella del browser, che alcuni browser bloccano). |
| v25.9 | 2026-11-09 | Esterni dell'agenzia Boss: per un turno scoperto, in fondo all'elenco dei sostituti c'è "BOSS". Si sceglie solo a mano (il motore non lo usa mai), compare in viola nel planning e nell'Excel, non conta in riepiloghi, recuperi e storico Natale/Capodanno. Il turno resta in elenco con "Sostituisci con collega": quando un collega dà disponibilità prende il posto dell'esterno e matura il recupero. |
| v25.10 | 2026-11-13 | Accesso con utente e password sul server zonefpi: pagina di login (IT/FR) con "Ricordami" per 30 giorni, tasto Esci e nome dell'utente in alto a destra, blocco di 5 minuti dopo 5 tentativi sbagliati. Senza login non si vedono né le pagine né i dati. Attivo solo con `PLANNING_AUTH=1` (servizio sul server): in locale sui PC non cambia nulla. Utenti gestiti da terminale con `python -m backend.auth imposta <utente>`. |
| v25.11 | 2026-11-13 | Corretto il tasto Esci che non faceva nulla: dopo l'aggiornamento il browser usava ancora `app.js` e `style.css` vecchi dalla sua memoria. Ora i file sono richiamati con il numero di versione (`app.js?v=25.11`) e il server chiede al browser di ricontrollarli sempre (`Cache-Control: no-cache`). |
| v25.12 | 2026-11-13 | Ruoli degli utenti: **completo** (vede tutto) e **limitato**. Gli utenti limitati (momo, fabrice) nel menu Personale non vedono "Opzioni avanzate" e nella Squadra vedono solo i nomi, senza icone di preferenze/ruolo; il server non invia loro le preferenze e non le modifica se salvano un dipendente. Possono comunque aggiungere ed eliminare dipendenti. Ruolo da terminale: `python -m backend.auth ruolo <utente> completo|limitato`. Barra in alto che va a capo sugli schermi stretti. |
| v25.13 | 2026-11-16 | Nella scheda "Ferie & Vincoli", nel menu Tipo, due nuove scelte: **Giornata (07-19)** e **Notte (19-07)**. Servono a imporre un turno preciso a un dipendente in uno o più giorni; il motore lo rispetta e organizza il resto intorno. Se il turno imposto non è compatibile con le altre regole, il messaggio di "Nessuna soluzione" lo segnala. |
| v25.14 | 2026-11-17 | Nella scheda Planning, nel riquadro "Planning salvati", nuovo pulsante **Elimina**: cancella il planning salvato del mese scelto (dopo una conferma). Insieme al planning vengono tolte le variazioni di quel mese (assenze, sostituzioni), i giorni di recupero maturati e le righe automatiche dello storico Natale/Capodanno; ferie, riposi e righe inserite a mano restano. Solo per gli utenti con ruolo completo (alex): momo e fabrice non vedono il pulsante e il server rifiuta la richiesta. Il motore dei turni non è stato toccato. |
| v25.15 | 2026-11-17 | Nuova preferenza **Pref. 3 weekend** (Opzioni avanzate del dipendente, icona calendario). Chi la ha viene favorito dal motore per ottenere 3 weekend liberi invece di 2, e l'avviso arancione nel riepilogo scatta sotto i 3. Non è un obbligo: nei mesi in cui le regole (ritmo 2-2, quote, copertura) non lasciano spazio resta a 2. In prova: 3 weekend raggiunti in ottobre 2026 e luglio 2027, negli altri mesi provati 2. Non toglie weekend agli altri nel totale. Nascosta agli utenti limitati. |
| v25.16 | 2026-11-17 | **Febbraio** (28 giorni) ora si genera. Prima dava sempre "Nessuna soluzione": con la regola "un solo blocco da 3 giorni di lavoro al mese" restavano troppo pochi calendari possibili per coprire tutti i giorni. Ora, solo se il mese è impossibile, il motore riprova ammettendo fino a 2 blocchi da 3 giorni e lo segnala con una nota sotto "Genera planning". I mesi che già funzionavano non cambiano. |
| v25.17 | 2026-11-17 | Corretto l'inserimento di riposi, ferie e altri vincoli. 1) Il campo "Al giorno" restava al valore di prima: scegliendo un giorno più basso (es. il 5 dopo il 20) venivano salvati tutti i giorni in mezzo (5–20) invece di uno. Ora segue sempre "Dal giorno", a meno che tu non lo cambi a mano per fare un intervallo. 2) La lista mostrava solo "primo–ultimo giorno": i giorni 9-10 e 16-17 comparivano come "(9–17)". Ora c'è una riga per ogni gruppo di giorni consecutivi, e l'icona X cancella solo quel gruppo. 3) Dopo l'aggiunta il messaggio dice cosa è stato inserito (persona, tipo, giorni). I vincoli già salvati non sono stati toccati. |
| v25.18 | 2026-11-17 | **Ordine dei dipendenti a piacere.** Nella scheda Personale, sotto "Squadra", il pulsante **Cambia ordine** apre un elenco con le frecce su/giù per ogni persona. L'ordine si salva subito e vale ovunque: Squadra, menu a tendina (vincoli, correzioni, storico feste), riepilogo turni, nomi dentro le celle del planning e file Excel. Prima i nomi nelle celle erano in ordine alfabetico; ora seguono il tuo ordine. Un dipendente nuovo va in fondo all'elenco. Il motore dei turni non è stato toccato. |
| v25.19 | 2026-11-17 | **Esporta Excel** non si blocca più. Prima il server ricalcolava da capo tutto il planning (20-45 secondi sul server, senza nessun segnale, e premendo più volte i calcoli si sommavano) e il file poteva anche uscire diverso da quello visto a schermo, perché due calcoli dello stesso mese non sono identici. Ora il file Excel viene costruito dal planning che hai sullo schermo: è pronto subito (meno di un secondo) e identico a quello che vedi. Se non hai ancora generato il planning, il programma te lo ricorda. |
| v25.20 | 2026-11-17 | **Salva planning** salva esattamente il planning che hai sullo schermo, correzioni manuali comprese. Prima il server ricalcolava il mese da capo e, poiché due calcoli dello stesso mese non sono identici, il planning salvato poteva differire da quello che avevi controllato. Ora il server controlla il planning ricevuto (giorni, dipendenti, straordinario) e lo salva così com'è; se i dati non sono validi lo rifiuta senza toccare il salvato. Recuperi maturati e storico Natale/Capodanno si calcolano dal planning salvato come prima. Viene salvato il mese mostrato, non quello scelto nei menu. |
| v25.21 | 2026-12-02 | **Nuovi limiti per le preferenze** e **almeno 4 Giornate dal lunedì al venerdì per tutti**. Al mese: **Pref. Notte** da 8 a 10 notti; **Pref. Giorno** da 8 a 10 turni di Giornata (quindi circa 5-7 notti); **senza preferenza** da 3 a 7 notti (prima 3-8). Per chi ha ferie o malattia nel mese le preferenze non valgono (come prima) e il minimo di Giornate feriali si riduce in proporzione ai giorni lavorati. Sono limiti rigidi: se in un mese non sono compatibili (per esempio troppe persone con Pref. Notte, o troppe assenze) il programma risponde "Nessuna soluzione" e la spiegazione indica le preferenze. Provato su tutti i mesi (febbraio 2026/2027 compresi, con il ripiego di febbraio) con 9-12 persone di turno, con assenze e con la catena dicembre-gennaio. Testo dei limiti nelle Opzioni avanzate del dipendente. |
| v25.22 | 2026-12-03 | **Febbraio con una squadra grande.** Con 13 persone di turno febbraio (28 giorni) non aveva soluzione: i posti di notte (massimo 3 per notte) non bastano. Ora, solo a febbraio e solo se il mese altrimenti non uscirebbe, il programma ammette fino a **4 persone di notte** in alcune notti e lo segnala con una nota sotto "Genera planning". Gli altri mesi e le squadre per cui febbraio già funziona non cambiano. Provato con 13 persone su febbraio 2026 e 2027; i limiti di giorno restano 2-4 e di notte 2-3. |
| v25.23 | 2026-12-03 | Nel **Riepilogo turni** ogni persona mostra ora anche le **Giornate dal lunedì al venerdì** (es. "G lun-ven 5 (min 4)"). Diventa arancione se è sotto il minimo: 4, o in proporzione ai giorni lavorati per chi ha ferie o malattia nel mese. Serve a controllare a colpo d'occhio la regola delle 4 Giornate feriali, che il motore rispetta sempre. Solo visualizzazione: nessun cambiamento nel calcolo. |
| v25.24 | 2026-12-03 | **Capo squadra (SSIAP 2) non insieme.** La casella "Equipe" del dipendente (chef d'équipe) ora si chiama **Capo squadra (SSIAP 2)**. Il motore cerca di non far lavorare due capo squadra (oggi Romeo e Zuppardo) sullo stesso turno, cioè la stessa Giornata o la stessa Notte, perché devono sorvegliare gli operai. È una regola **morbida**: se per far uscire il mese serve farli coincidere, la regola cede e sotto "Genera planning" compare una nota con il numero di turni. Con **più di 3** capo squadra la regola non si applica (sarebbe impossibile) e la nota lo dice. Provato su tutti i mesi: Romeo e Zuppardo non coincidono mai (prima fino a 9 turni a gennaio), senza peggiorare weekend e altre regole. |
| v25.25 | 2026-12-03 | **Nuovo agente in affiancamento.** Nel modulo dipendente c'è la casella **Nuovo agente (affiancato per un mese)** con il **primo mese** (proposto: il mese del planning). In quel mese il nuovo agente lavora **in più** rispetto alla squadra (non conta nella copertura minima né nei massimi di presenza) e viene messo, quando possibile, sui turni dove ci sono già **almeno 3 colleghi**; se in un turno sono meno ci va solo se non c'è altra scelta. Segue le regole personali di tutti (riposi dopo le notti, mai 4 giorni di fila, 15 giorni di lavoro, almeno 4 Giornate lun-ven, ferie e vincoli suoi). Dal mese dopo è un agente normale, da solo. Nel planning il suo nome è sottolineato e sotto "Genera planning" compare quanti turni hanno almeno 3 colleghi. **Il motore dei turni non è stato toccato**: il nuovo agente viene aggiunto dopo, da un pianificatore separato. Provato su tutti i mesi: 13-15 turni su 15 con almeno 3 colleghi, regole sempre rispettate. |
| v25.26 | 2026-12-03 | **Nuovo agente: "tre con lui".** La regola dell'affiancamento ora chiede **almeno 3 persone nel turno, lui compreso** (quindi almeno 2 colleghi), non 3 colleghi. In più il nuovo agente viene messo, quando possibile, sui turni dove con lui non si supera la presenza normale (4 di giorno, 3 di notte). Provato su 14 mesi: tutti i 15 turni in turni da almeno 3 persone; la presenza normale viene superata solo in 3 turni di febbraio. Il motore non è stato toccato. |
| v25.27 | 2026-12-03 | **Continuità col mese precedente, saldo recuperi, storico feste.** Prima di generare un mese il cui precedente non è salvato nel programma (per esempio perché fatto a mano), compare la finestra **Mese precedente** con: 1) gli **ultimi 4 giorni** per ogni persona (G/N/R/F/M, con la riga "Tutti" per riempire in fretta); 2) il **saldo iniziale dei giorni di recupero**, solo la prima volta; 3) lo **storico Natale e Capodanno** degli anni passati, a dicembre e gennaio. Il motore usa gli ultimi giorni per far continuare le regole a cavallo dei due mesi: niente Giornata dopo una Notte, 2 riposi dopo le notti, mai 4 giorni di lavoro o di riposo di fila, niente giorno isolato, rientro dalle ferie. Se il mese precedente è salvato, si usa quello senza chiedere nulla (prima il programma poteva solo avvisare dopo). Se con quei vincoli il mese non esce, il motore li allenta a gradini tenendo il più a lungo possibile "mai Giornata dopo Notte", e lo segnala. Bottoni **Mese precedente** (tab Planning) e **Imposta saldo iniziale** (bilancio recuperi) per inserirli o correggerli in qualsiasi momento. Senza questi dati il calcolo resta identico a prima (verificato byte per byte). Provato: su 11 passaggi di mese consecutivi, senza ultimi giorni 111 problemi a cavallo, con ultimi giorni 0. |
| v25.28 | 2026-12-03 | **Sostituzione automatica del capo.** Quando il capo titolare (Faure) è assente con un vincolo (ferie, malattia, riposo), nei **giorni feriali non festivi** lo sostituisce in automatico l'**Aggiunto** o un **capo squadra (SSIAP 2)**: il motore sceglie chi, di preferenza l'Aggiunto e la stessa persona per giorni consecutivi, rispettando i ritmi di ognuno (un solo sostituto non può fare 5 giorni di fila). Nel tab Planning, sotto il pulsante Genera, si può **scegliere chi può sostituire** (tutti selezionati di default). Il sostituto fa la Giornata come il capo e non conta nella copertura minima; se nessuno può in un giorno, il giorno resta scoperto e la nota lo segnala. In più, quando inserisci a mano una **Sostituzione capo** su sabato, domenica o festivi compare un **avviso** (con conferma): in quei giorni il capo non serve e il sostituto non deve lavorare. **Le regole non sono cambiate**: la sostituzione manuale funziona come prima e nei mesi senza assenza del capo il calcolo è identico (verificato). Caso reale gennaio 2027: Faure in ferie 1-5, il 1° è festivo e 2-3 weekend: serve il sostituto solo lunedì 4 e martedì 5; la sostituzione manuale su 5 giorni di fila rendeva il mese impossibile. |
| v25.29 | 2026-12-03 | **Chi fa il capo.** 1) Il sostituto del capo compare **solo nella colonna Capo**, non anche tra le Giornate (né nel planning né nell'Excel): fa già l'orario del capo. Il suo giorno conta comunque come giorno di lavoro, e nel riepilogo compare "Capo N". 2) **Dopo aver fatto il capo ha diritto a 2 giorni di riposo**: non torna subito nei turni di rotazione (vale per le sostituzioni manuali e per quelle automatiche). 3) Tolta la casella **"Capo titolare presente"**: serviva solo a mostrare o nascondere il nome di Faure nella colonna Capo; ora il capo c'è sempre nei feriali non festivi, tranne ferie, malattia o riposo (allora lo sostituisce qualcuno). Nei mesi senza sostituzioni il calcolo è identico (verificato). Un caso diventa impossibile: sostituzione manuale della stessa persona sia venerdì sia lunedì (dopo il venerdì riposa sabato e domenica, e il lunedì da solo sarebbe un giorno di lavoro isolato); con persone diverse o in automatico funziona. |
| v25.30 | 2026-12-04 | **Niente giorni isolati anche per chi ha ferie o malattia** e **correzioni a mano rispettate dal calcolo.** 1) Fino a ora chi aveva ferie o malattia nel mese poteva avere un giorno di riposo da solo tra due giorni di lavoro, o un giorno di lavoro da solo tra due riposi (a gennaio 2027: Zuppardo, Gamba e Luppino). Ora vale anche per loro la regola di tutti: almeno 2 giorni di riposo di fila e almeno 2 di lavoro di fila. Resta ammesso solo accanto alle ferie, come per tutti. Se in un mese con molte assenze la regola rendesse il mese impossibile, il programma la allenta da solo e lo scrive sotto "Genera planning". 2) Le **correzioni a mano** salvate per un mese ora entrano nel calcolo **prima** della generazione, come un turno imposto: il motore organizza gli altri giorni intorno. Prima venivano rimesse sopra dopo il calcolo e potevano dare, per esempio, una Giornata subito dopo una Notte. Se una correzione non è compatibile con le regole compare "Nessuna soluzione" con la spiegazione, invece di un planning sbagliato. Sotto "Genera planning" compare quante correzioni sono state rispettate. Nei mesi senza assenze e senza correzioni il calcolo è identico (verificato). Provato: gennaio 2027 con i dati veri (nessun giorno isolato, nessuna Giornata dopo Notte, correzioni di Bertrand e Ielo rispettate) e 26 mesi con ferie e malattie a caso, tutti usciti con la regola. |
| v25.31 | 2026-12-04 | **Stampa A4 rifatta.** La stampa parte ora in **verticale** (resta la scelta Orizzontale). **Pagina 1: solo il planning**, con il carattere più grande che ci sta in una pagina A4 (il programma lo misura prima di stampare: circa 14 px per un mese di 31 giorni, 16,5 px per febbraio, prima 9,5 px). **Pagina 2: "Riepilogo turni per dipendente"**, in bianco e nero. Non si stampano più la riga "Se il capo è assente lo sostituisce", il riquadro "Planning salvati", la correzione manuale e i recuperi da scontare. Nelle celle si va a capo solo dopo una virgola, mai a metà di una sigla, e le intestazioni delle colonne restano su una riga. Vale anche stampando con Ctrl+P. A schermo non cambia nulla. Provato con "Salva come PDF" di Chrome: gennaio 2027 (IT), febbraio 2027, gennaio 2027 orizzontale. |
| v25.32 | 2026-12-07 | **Weekend liberi anche per il nuovo agente.** Nel suo primo mese il nuovo agente (casella "Nuovo agente") viene pianificato a parte, e fino a ora non si teneva conto dei weekend: a gennaio 2027 Ielo lavorava 4 weekend su 5. Ora, come per tutti gli altri, il programma cerca di dargli **almeno 2 weekend liberi** (sabato e domenica senza turni); questo conta più di "non superare la presenza normale". Non è un obbligo: non può mai rendere il mese impossibile. Resta sempre in turni con almeno 3 persone, lui compreso. Il calcolo della squadra (motore) non è stato toccato. Provato su 14 mesi con lo stesso planning della squadra: prima 0 weekend liberi in 6 mesi, ora sempre almeno 2 (gennaio 2027: 3 su 5), tutte le altre regole rispettate. |
| v25.33 | 2026-12-28 | **Rotazione dei weekend, modifica del planning salvato, "Riposo".** 1) In "Ferie & Vincoli" il riquadro **Weekend lavorati — rotazione** conta i weekend lavorati e liberi degli ultimi 12 mesi dai planning salvati; chi è sopra la media ha la precedenza per i weekend liberi del mese da generare (preferenza, non obbligo: con il ritmo 2-2 il massimo è quasi sempre 2 weekend liberi, quindi le differenze si riducono piano). 2) Un planning salvato si può modificare durante il mese: "Apri e modifica", poi **Sposta un turno** (Giornata, Notte o Riposo), con gli avvisi se una regola non è rispettata; ogni modifica si può annullare. Il mese non viene ricalcolato. 3) Nel menu Tipo "Riposo forzato" ora si chiama **Riposo**. |
| v25.34 | 2026-12-28 | **Rotazione dei weekend più efficace, a scelta di ognuno.** Nelle Opzioni avanzate del dipendente c'è la casella **Ok 2 blocchi da 3** (spenta di base). Chi la ha, nei mesi in cui risulta aver lavorato almeno 1 weekend più della media degli ultimi 12 mesi, può lavorare 3 giorni di fila due volte invece di una: così può arrivare a 3 weekend liberi. Per tutti gli altri il ritmo non cambia, e restano 15 giorni di lavoro, mai 4 di fila e 2 riposi dopo le notti. In una simulazione di 6 mesi, con la casella attiva per tutti, la distanza tra chi ha lavorato più e meno weekend è scesa da 3,55 a circa 1,6 (prima 2,4-2,9). |
| v25.35 | 2026-12-28 | **Tema chiaro e utenti limitati.** Pulsante sole/luna in alto a destra: ogni utente sceglie tema chiaro o scuro, ricordato nel suo browser (anche nella pagina di accesso). Gli utenti limitati ora possono eliminare un planning salvato (modificarlo potevano già). I limiti di notti per persona, da cui si capivano le preferenze Giorno/Notte, non vengono più inviati ai limitati. Motore non toccato. |
| v25.36 | 2026-12-28 | **Finestra "Il planning non esce".** Quando il calcolo non trova soluzione si apre una finestra che dice chi, quali giorni e quale regola sono in conflitto, propone cosa togliere (correzione già provata) e con "Togli e riprova" rilancia il calcolo. Segnala anche giorni con troppe poche persone, turni imposti a troppe persone, squadra insufficiente, tempo scaduto e server non raggiungibile. Motore non modificato. |

## Struttura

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
│   ├── index.html
│   ├── style.css
│   └── app.js            # Chiama l'API e disegna l'interfaccia — nessuna
│                          # regola di business qui
├── requirements.txt
└── README.md
```

## Avvio (in locale, sul tuo computer)

Serve Python 3.11+ e una connessione internet per installare le dipendenze
(qui non ho potuto testare l'esecuzione reale perché l'ambiente in cui ho
scritto il codice non ha accesso alla rete — vedi nota in fondo).

```bash
cd security-planning
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Poi apri il browser su **http://127.0.0.1:8000/**. Il database
(`planning.db`) viene creato automaticamente al primo avvio, nella stessa
cartella.

Per uso "locale singolo" è già così, di fatto un'app desktop mascherata da
pagina web. Se in futuro vuoi renderla raggiungibile da altri computer
dell'ufficio, basta lanciarla su un piccolo server (anche un Raspberry Pi o
un vecchio PC) e aprirla dal browser degli altri postazioni sulla rete
locale — nessuna riscrittura necessaria.

## Cosa è cambiato rispetto alla v24.85

### Bug corretti
- **Vincoli manuali "eterni"**: nella versione originale un vincolo (ferie,
  riposo forzato...) era identificato solo dal numero del giorno, quindi
  restava attivo per sempre, anche generando un mese diverso. Ora ogni
  vincolo è ancorato ad anno+mese+giorno.
- **Correzioni manuali perse al refresh**: nella versione originale, la
  "Correzione Manuale" post-generazione viveva solo in memoria del notebook
  — bastava ricaricare la pagina per perderla. Ora è salvata nel database.
- **Riposo minimo di 2 giorni**: la regola era descritta nel resoconto ma
  non implementata nel modello — un dipendente poteva ricevere un riposo
  isolato di 1 solo giorno. Ora è un vincolo esplicito.
- **Giorni di lavoro isolati**: senza un vincolo dedicato, il solutore poteva
  scatterare singoli giorni di lavoro pur di raggiungere il target
  numerico, invece di rispettare davvero il ritmo 2-2. Ora è impedito.
- **Conteggio dei blocchi**: sostituita l'euristica `>= 7 blocchi` con una
  struttura che deriva il numero corretto di blocchi direttamente dai
  vincoli su dimensione minima/massima dei blocchi (più robusto, meno
  soggetto a bug nascosti).
- **Riposo dopo un blocco di notti**: la condizione dipendeva da un'altra
  variabile decisa altrove nel modello, con rischio di comportamento non
  garantito. Ora è un'implicazione diretta.

### Funzionalità del resoconto che mancavano e sono state aggiunte
- **Opzione 3-3 (🔄)**: ora il blocco da 3 giorni, per chi ha questa
  preferenza, viene effettivamente premiato quando segue il pattern
  Giorno+Notte+Notte (prima era descritto ma non modellato).
- **Diritto ai weekend** (almeno 2 weekend interi liberi al mese) e
  **sincronizzazione weekend** (Venerdì di preferenza Giorno, Lunedì di
  rientro di preferenza Notte): implementati come obiettivi "morbidi" (il
  motore li premia quando può, ma non li rende obbligatori) per non
  rischiare che il planning diventi irrisolvibile in mesi con calendari
  sfavorevoli.

### Cambi di architettura
- Interfaccia ipywidgets/Colab → **pagina web** autonoma, con stampa A4 nativa
  del browser al posto dell'iniezione di JavaScript nella finestra.
- File JSON → **SQLite**: stessa semplicità (un file unico), ma con
  transazioni vere, niente rischio di corruzione.
- Motore separato dall'interfaccia: `engine.py` non sa nulla di HTTP o di
  interfaccia, è testabile da solo.
- Peso gerarchico: la tabella per cognome (ROMEO 9, BERTRAND 8, ecc.) resta
  identica, ma ora ogni dipendente può anche avere un peso personalizzato
  impostabile dall'interfaccia, senza dover toccare il codice.

## Nota importante

Ho scritto e controllato tutto il codice con la massima attenzione (sintassi
verificata, logica dei vincoli ragionata passo per passo), ma **non ho
potuto eseguire davvero il generatore di planning** in questo ambiente,
perché non ha accesso a internet per installare `ortools`/`fastapi`. Prima
di usarlo in produzione, testalo con la tua squadra reale su un mese vero e
verifica i risultati riga per riga — soprattutto le nuove regole (riposo
minimo, blocchi di lavoro) potrebbero rendere infeasible un mese con vincoli
manuali già molto stretti: se succede, il messaggio d'errore te lo segnala
e la correzione più semplice è allentare qualche vincolo manuale per quel
mese.
