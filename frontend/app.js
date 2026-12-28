// app.js — Logica dell'interfaccia. Nessuna regola di business qui:
// tutto il calcolo del planning avviene lato server (backend/engine.py).
// Questo file si occupa solo di chiamare l'API e presentare i dati.

const API = "/api";

const I18N = {
  IT: {
    app_title: "Gestione Sicurezza", app_sub: "Planning turni H24", btn_logout: "Esci", theme_light: "Tema chiaro", theme_dark: "Tema scuro",
    tab_staff: "Personale", tab_constraints: "Ferie & Vincoli", tab_planning: "Planning",
    staff_form_title: "Aggiungi / modifica dipendente",
    lbl_lastname: "Cognome", lbl_firstname: "Nome",
    pref_limits_hint: "Limiti al mese: Pref. Notte 8–10 notti · Pref. Giorno 8–10 Giornate · senza preferenza 3–7 notti. Per tutti almeno 4 Giornate dal lunedì al venerdì. Con ferie o malattia nel mese le preferenze non valgono.",
    chef_sub_label: "Se il capo è assente lo sostituisce:", chef_sub_hint: "Il motore sceglie tra i selezionati, di preferenza l'Aggiunto.",
    chef_nonwork_warn: "Attenzione: sabato, domenica e festivi il sostituto del capo non deve lavorare. Tra i giorni scelti: {days}.",
    chef_nonwork_confirm: "{days}: sabato, domenica o festivo. In questi giorni il sostituto del capo non deve lavorare.\n\nVuoi inserire comunque la sostituzione?",
    holiday_word: "festivo",
    chef_sub_note: "Capo assente: lo sostituisce {list}.",
    chef_uncovered_note: "Nessun sostituto disponibile del capo il giorno {days}: controlla.",
    btn_continuity: "Mese precedente", btn_recovery_opening: "Imposta saldo iniziale",
    cont_title: "Mese precedente: {m}", cont_title_recovery: "Saldo iniziale dei giorni di recupero",
    cont_intro_tail: "Il planning di {m} non è salvato nel programma. Inserisci gli ultimi 4 giorni (e, se vuoi, recuperi e storico feste): così il nuovo mese non crea doppioni di riposi né troppi giorni di lavoro tra i due mesi.",
    cont_intro_saved: "Il mese precedente ({m}) è salvato: i suoi ultimi giorni vengono usati da soli.",
    cont_tail_title: "Ultimi giorni del mese precedente",
    cont_tail_hint: "Per ogni persona scegli cosa faceva: G = Giornata, N = Notte, R = Riposo, F = Ferie, M = Malattia. Lascia vuoto se non lo sai. Serve a non creare doppioni di riposi o troppi giorni di lavoro tra i due mesi.",
    cont_recovery_title: "Giorni di recupero già maturati",
    cont_recovery_hint: "Quanti giorni di recupero ha già maturato ciascuno prima di usare il programma. Si sommano a quelli dei planning salvati.",
    cont_history_title: "Storico Natale e Capodanno",
    cont_history_hint: "Chi ha lavorato Natale e Capodanno negli anni passati: il motore fa ruotare le feste su tutta la squadra. Tocca i nomi per selezionarli.",
    cont_skip: "Salta", cont_save_generate: "Salva e genera", cont_save_only: "Salva", cont_all: "Tutti",
    cont_row_warn: "Una Giornata subito dopo una Notte: controlla",
    tail_used_note: "Continuità col mese precedente applicata ({src}).",
    tail_src_saved: "dal planning salvato", tail_src_manual: "dagli ultimi giorni inseriti",
    tail_partial_note: "Gli ultimi giorni del mese precedente sono stati rispettati solo in parte: il mese non usciva con tutte le regole.",
    tail_dropped_note: "Gli ultimi giorni del mese precedente non sono stati rispettati perché il mese non usciva: controlla il passaggio tra i due mesi.",
    tail_none_note: "Senza gli ultimi giorni del mese precedente il passaggio tra i due mesi non è controllato.",
    lbl_new_agent: "Nuovo agente (affiancato per un mese)", lbl_new_from: "Primo mese",
    new_agent_hint: "Nel suo primo mese il nuovo agente lavora in più rispetto alla squadra e viene messo su turni dove con lui ci sono almeno 3 persone (quindi almeno 2 colleghi). Dal mese dopo è un agente normale.",
    new_badge: "Nuovo agente dal {m}",
    trainee_note: "Nuovo agente {name}: {k} turni su {n} con almeno 3 persone (lui compreso).",
    lbl_pref_night: "Pref. Notte", lbl_pref_day: "Pref. Giorno", lbl_pref_33: "Pref. 3-3", lbl_pref_weekend: "Pref. 3 weekend", lbl_extra_block3: "Ok 2 blocchi da 3",
    extra_block3_hint: "Ok 2 blocchi da 3: la persona accetta di lavorare 3 giorni di fila due volte nel mese invece di una, per recuperare weekend liberi. Vale solo nei mesi in cui ha lavorato almeno 1 weekend più della media.",
    lbl_titular: "Titolare", lbl_adjoint: "Aggiunto", lbl_equipe: "Capo squadra (SSIAP 2)", lbl_temp: "Temporaneo",
    lbl_weight: "Peso gerarchico personalizzato (opzionale)",
    btn_save: "Salva dipendente", btn_new: "Nuovo",
    btn_show_advanced: "▸ Opzioni avanzate (preferenze, ruolo)",
    btn_hide_advanced: "▾ Nascondi opzioni avanzate",
    staff_list_title: "Squadra",
    constraints_title: "Ferie, malattie e vincoli manuali",
    lbl_from: "Dal giorno", lbl_to: "Al giorno", lbl_employee: "Dipendente", lbl_type: "Tipo",
    type_ferie: "Ferie", type_malattia: "Malattia", type_riposo: "Riposo", type_chef2: "Sostituzione capo",
    type_giorno: "Giornata (07-19)", type_notte: "Notte (19-07)",
    type_recupero: "Recupero straordinario",
    btn_add: "Aggiungi", btn_reset_constraints: "Azzera vincoli del mese",
    recovery_balance_title: "Bilancio giorni di recupero",
    recovery_balance_hint: "Un giorno di straordinario lavorato matura un giorno di recupero. Il bilancio è cumulativo: può essere speso il mese successivo o in quello corrente (vincolo \"Recupero straordinario\" qui sopra).",
    recovery_row_label: "{name}: {balance} disponibili ({earned} maturati, {spent} usati)",
    recovery_empty: "Nessun giorno di straordinario maturato per ora.",
    recovery_pending_title: "Giorni di recupero ancora da scontare",
    recovery_pending_empty: "Nessuno ha giorni di recupero pendenti al momento.",
    insufficient_recovery_balance: "Il dipendente non ha abbastanza giorni di recupero maturati per questo intervallo.",
    lbl_month: "Mese", lbl_year: "Anno", 
    btn_generate: "Genera planning", opt_none: "— Evidenzia nessuno —",
    btn_export: "Esporta Excel", btn_print: "Stampa A4",
    opt_landscape: "Stampa: Orizzontale", opt_portrait: "Stampa: Verticale",
    correction_title: "Correzione manuale", lbl_day: "Giorno", lbl_move_to: "Sposta in",
    type_giorno: "Giornata", type_notte: "Notte",
    btn_apply: "Applica", counts_title: "Riepilogo turni per dipendente",
    col_day: "Giorno", col_date: "Data", col_giorno: "Giornata (07-19)", col_notte: "Notte (19-07)",
    col_riposo: "Riposo", col_chef: "Capo", col_ferie: "Ferie", col_malattia: "Malattia",
    lbl_work_short: "g lav.", lbl_rest_short: "g riposo",
    lbl_chef_days: "Capo", lbl_wd: "G lun-ven", wd_hint: "Giornate (turni di giorno) dal lunedì al venerdì nel mese. Regola: almeno 4 per ciascuno; con ferie o malattia nel mese il minimo scende in proporzione. Arancione = sotto il minimo.",
    lbl_wk: "WE", lbl_wk_worked: "lav.", lbl_wk_free: "liberi", lbl_nights: "notti",
    wk_hint: "Weekend completi del mese. Lavorato = Giornata o Notte di sabato o domenica; libero = riposo sabato e domenica. Arancione = meno di 2 weekend liberi (meno di 3 per chi ha la preferenza 3 weekend).",
    none_sol: "Nessuna soluzione trovata: i vincoli attuali sono in conflitto tra loro per questo mese.",
    generated_ok: "Planning generato.",
    months: ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"],
    days_abbr: ["Lun","Mar","Mer","Gio","Ven","Sab","Dom"],
    correction_warning_intro: "Questa modifica manuale viola una o più regole del planning:",
    correction_warning_confirm: "Vuoi applicarla comunque?",
    warn_day_after_night: "Il dipendente ha fatto Notte il giorno prima: non dovrebbe fare Giornata subito dopo (riposo insufficiente).",
    warn_night_before_day: "Il giorno dopo il dipendente è già di Giornata: non dovrebbe essere messo di Notte oggi (riposo insufficiente).",
    warn_rest_after_nights: "Il dipendente ha fatto Notte nei due giorni precedenti: dopo un blocco di notti è previsto un riposo, non un turno di lavoro.",
    warn_return_from_absence: "Il dipendente rientra da Ferie/Malattia: il giorno del rientro dovrebbe essere lavorato, non un riposo.",
    warn_4_consecutive_work: "Questa modifica crea una sequenza di 4 o più giorni di lavoro consecutivi senza riposo.",
    warn_4_consecutive_rest: "Questa modifica crea una sequenza di 4 o più giorni di riposo consecutivi.",
    warn_exceeds_work_quota: "Con questa modifica il dipendente arriverebbe a {cur}/{target} giorni di lavoro nel mese: supera il numero di giorni lavorativi dovuti (regola dei \"Sacri 15\").",
    warn_exceeds_rest_quota: "Con questa modifica il dipendente arriverebbe a {cur}/{target} giorni di riposo nel mese: supera il numero di giorni di riposo dovuti.",
    btn_save_planning: "Salva planning",
    planning_saved_ok: "Planning salvato.",
    planning_save_error: "Errore durante il salvataggio del planning.",
    confirm_overwrite_saved: "Questo mese è già stato salvato in precedenza. Vuoi sovrascrivere il planning salvato con quello attuale?",
    viewing_saved_banner: "Stai visionando un planning salvato: non viene ricalcolato, puoi spostare turni e segnare assenze e sostituzioni qui sotto.",
    btn_exit_view: "Torna al planning corrente",
    saved_title: "Planning salvati",
    lbl_saved_month: "Mese salvato",
    btn_view_saved: "Apri e modifica",
    btn_delete_saved: "Elimina",
    btn_order_open: "Cambia ordine", btn_order_close: "Chiudi ordine",
    order_hint: "Usa le frecce per spostare i dipendenti. L'ordine vale in tutti i menu, nel planning e nell'Excel.",
    order_up: "Sposta su", order_down: "Sposta giù",
    confirm_delete_saved: "Eliminare il planning salvato di {month}? Vengono tolte anche le variazioni (assenze, sostituzioni) e i giorni di recupero maturati in quel mese, e il mese successivo non lo vedrà più per la continuità. L'operazione non si può annullare.",
    saved_deleted: "Planning di {month} eliminato.",
    export_need_plan: "Genera prima il planning: l'Excel contiene quello che vedi a schermo.",
    export_preparing: "Preparo il file Excel…",
    relaxed_note: "Nota: per questo mese le regole normali non avevano soluzione, quindi ad alcune persone è stato ammesso un secondo blocco da 3 giorni di lavoro.",
    ssiap_overlap_note: "Nota: in {n} turni i capo squadra (SSIAP 2) lavorano insieme perché per far uscire il mese non era possibile evitarlo.",
    ssiap_skipped_note: "Nota: la regola \"capo squadra non insieme\" non è stata applicata perché i capo squadra (SSIAP 2) sono più di 3.",
    relaxed_night4_note: "In alcune notti ci sono 4 persone invece di 3, perché con questa squadra a febbraio i posti normali non bastano.",
    jolly_relaxed_note: "Per chi ha ferie o malattia nel mese ci sono giorni di riposo o di lavoro isolati, perché altrimenti il mese non usciva.",
    overrides_note: "Correzioni a mano rispettate nel calcolo: {n}.",
    saved_empty: "Nessun planning salvato per ora.",
    saved_select_none: "— Seleziona un mese —",
    boundary_warning_title: "Continuità con il mese precedente salvato",
    boundary_night_to_day: "{name}: Notte l'ultimo giorno del mese salvato, Giornata il primo giorno di questo mese — riposo insufficiente.",
    boundary_work_run: "{name}: sommando gli ultimi giorni di lavoro del mese precedente salvato e i primi di questo mese, risultano 4 o più giorni di lavoro consecutivi senza riposo.",
    boundary_rest_run: "{name}: sommando gli ultimi giorni di riposo del mese precedente salvato e i primi di questo mese, risultano 4 o più giorni di riposo consecutivi.",
    btn_reset_overrides: "Azzera correzioni manuali del mese",
    overrides_list_title: "Correzioni manuali attive questo mese",
    override_row_label: "{name} — giorno {day}: {type}",
    overtime_panel_title: "Nessuna soluzione — disponi qualcuno allo straordinario?",
    overtime_panel_hint: "Il motore non trova una soluzione rispettando la quota mensile di tutti. Puoi permettere a uno o più dipendenti di superarla temporaneamente (giorni di straordinario, evidenziati in blu, che maturano un giorno di recupero ciascuno).",
    lbl_overtime_max: "Giorni extra max a testa",
    btn_overtime_regenerate: "Rigenera con straordinario",
    overtime_still_no_solution: "Ancora nessuna soluzione, anche con lo straordinario selezionato. Prova ad aggiungere altri dipendenti disponibili o ad aumentare i giorni extra.",
    overtime_used_ok: "Planning generato con {n} giorno/i di straordinario.",
    fail_title: "Il planning di {month} non esce", fail_see: "Vedi perché",
    fail_error_title: "Il calcolo si è interrotto",
    fail_error: "Non è un problema di turni: la pagina non ha ricevuto risposta dal server. Controlla la connessione e riprova.",
    fail_together: "Questi giorni non possono stare insieme:", fail_single: "Questo giorno non è possibile:",
    fail_absences: "Con le sue assenze e senza altri giorni imposti, i turni non tornano.",
    fail_near: "Assenze vicine: {list}.", fail_why: "Motivo", fail_how: "Come correggere", fail_manual: "correzione a mano",
    fail_fix: "Togli {list}", fail_fix_go: "Togli e riprova", fail_fix_ok: "provato: il planning esce", fail_fix_no: "da solo non basta",
    fail_fix_none: "Non basta togliere uno o due di questi giorni: rivedi tutti i vincoli di questa persona, comprese le assenze.",
    fail_fix_absence: "Sposta o accorcia le assenze di questa persona, poi riprova.",
    fail_day_short: "{day}: troppe persone assenti o a riposo. Ne restano {n}, ne servono almeno {k} (2 di Giornata e 2 di Notte).",
    fail_day_many: "{day}: {shift} imposta a {n} persone, il massimo è {k}.",
    fail_day_remove: "Togli il vincolo ad almeno {n} di queste persone.",
    fail_day_absences: "Tieni disponibili almeno {n} persone in più in quel giorno: togli i riposi o sposta le ferie.",
    fail_team: "Troppe assenze nel mese: in totale ci sono {n} turni disponibili, ma ne servono almeno {k}.",
    fail_team_fix: "Sposta alcune ferie in un altro mese, oppure usa lo straordinario.",
    fail_unknown: "Nessun vincolo da solo spiega il problema: è l'insieme di assenze e giorni imposti che non lascia abbastanza persone.",
    fail_tight: "Guarda prima questi giorni, dove ci sono meno persone: {list}.", fail_tight_day: "{day} ({n} disponibili)",
    fail_timeout: "Il tempo di calcolo è finito prima di trovare una soluzione. Non è detto che il mese sia impossibile: prova ancora.",
    fail_goto: "Vai a Ferie & Vincoli", fail_retry: "Riprova", fail_close: "Chiudi", fail_removed: "Tolto: {list}.",
    rule_day_after_night: "dopo una Notte non si può fare la Giornata il giorno dopo",
    rule_rest2: "finite le Notti servono almeno 2 giorni di riposo",
    rule_work4: "non si lavora più di 3 giorni di fila",
    rule_rest4: "non si fanno più di 3 giorni di riposo di fila",
    rule_return: "il primo giorno dopo ferie o malattia si lavora",
    rule_chef: "dopo aver sostituito il capo servono 2 giorni di riposo",
    rule_iso_rest: "il riposo è di almeno 2 giorni di fila, mai uno solo",
    rule_iso_work: "si lavora almeno 2 giorni di fila, mai uno solo",
    rule_block3: "nel mese servono 1 o 2 blocchi da 3 giorni di lavoro",
    rule_quota: "nel mese deve fare {target} giorni di lavoro",
    rule_nights: "nel mese deve fare da {n1} a {n2} Notti",
    rule_days: "nel mese deve fare da {g1} a {g2} Giornate",
    rule_limits: "deve rispettare il suo numero di Giornate e di Notti nel mese",
    rule_weekday: "deve fare almeno {wd} Giornate dal lunedì al venerdì",
    rule_holiday: "chi lavora a Natale non lavora a Capodanno",
    rule_none: "è in ferie o malattia tutto il mese",
    diag_intro: "Causa probabile:",
    diag_chef2: "la sostituzione del capo per {name} il giorno {day} è in conflitto con le regole di sicurezza (es. impossibile lavorare Giornata il giorno subito dopo una Notte, o copertura insufficiente quel giorno).",
    diag_riposo: "il riposo per {name} il giorno {day} è in conflitto con le altre regole del mese (es. nessun giorno di riposo isolato, massimo 4 giorni di riposo consecutivi).",
    diag_recupero: "il giorno di recupero per {name} il giorno {day} è in conflitto con le altre regole del mese.",
    diag_giorno: "la Giornata imposta a {name} il giorno {day} è in conflitto con le altre regole del mese (es. Giornata subito dopo una Notte, troppi giorni di lavoro consecutivi o copertura insufficiente).",
    diag_notte: "la Notte imposta a {name} il giorno {day} è in conflitto con le altre regole del mese (es. mancato riposo dopo il blocco di notti, troppi giorni di lavoro consecutivi o copertura insufficiente).",
    diag_category_giorno: "una o più Giornate imposte sono in conflitto tra loro o con le altre regole del mese.",
    diag_category_notte: "una o più Notti imposte sono in conflitto tra loro o con le altre regole del mese.",
    diag_category_chef2: "una o più sostituzioni del capo sono in conflitto tra loro o con le regole di sicurezza.",
    diag_category_riposo: "uno o più riposi sono in conflitto tra loro o con le altre regole del mese.",
    diag_category_recupero: "uno o più giorni di recupero sono in conflitto tra loro o con le altre regole del mese.",
    diag_category_preferenze: "i limiti su notti e giornate (Pref. Notte 8–10 notti, Pref. Giorno 8–10 Giornate, senza preferenza 3–7 notti, e almeno 4 Giornate dal lunedì al venerdì per tutti) non sono compatibili con questo mese: ci sono troppe persone con la stessa preferenza, oppure troppe assenze.",
    diag_category_festivita: "la regola Natale/Capodanno (chi lavora una festa non lavora l'altra): con le ferie e le assenze di fine anno non ci sono abbastanza persone per coprire entrambe le feste con gruppi separati.",
    holiday_title: "Natale e Capodanno — rotazione",
    holiday_hint: "Natale = Giornata o Notte del 24 o del 25 dicembre. Capodanno = Giornata o Notte del 31 e Giornata del 1° gennaio. Chi lavora una festa non lavora l'altra. Il motore dà la precedenza a chi l'ha fatta meno di recente. Lo storico si aggiorna da solo quando salvi dicembre e gennaio; gli anni passati puoi inserirli qui.",
    lbl_holiday_year: "Anno (dicembre)", lbl_holiday: "Festa",
    holiday_natale: "Natale", holiday_capodanno: "Capodanno",
    holiday_empty: "Nessuno storico per ora: inserisci chi ha lavorato le feste negli anni passati.",
    holiday_manual: "inserito a mano",
    constraint_period: "Mese: {month} {year} — si cambia dalla tab Planning.",
    constraint_added: "Aggiunto: {what}. Premi \"Genera planning\" per applicarlo.",
    days_short: "gg",
    err_day_order: "\"Al giorno\" deve essere uguale o successivo a \"Dal giorno\".",
    err_generic: "Operazione non riuscita: {msg}",
    btn_cancel: "Annulla", btn_ok: "Conferma",
    // v25.9 — esterni dell'agenzia Boss
    boss_name: "BOSS (esterno agenzia)",
    boss_info: "esterno dell'agenzia Boss · non conta nei riepiloghi né nei recuperi",
    boss_confirm: "Un esterno dell'agenzia Boss farà {shift} il giorno {day} al posto di {absent}. Confermi?",
    boss_row: "{day} — BOSS (esterno) copre {absent} ({shift})",
    boss_replace: "Sostituisci con collega",
    boss_replace_confirm: "{name} farà {shift} il giorno {day} al posto dell'esterno Boss (assente: {absent}) e maturerà un giorno di recupero. Confermi?",
    // v25.33 — spostamenti su un planning salvato, rotazione weekend
    move_title: "Sposta un turno",
    move_hint: "Cambia il turno di una persona in un giorno di questo planning. Per uno scambio fai due spostamenti: prima chi entra nel turno, poi chi esce. Non matura recupero: se copri un assente usa \"Segna assenza\" qui sotto.",
    btn_move: "Sposta",
    absence_title: "Segna un'assenza",
    move_done: "Modifica salvata.",
    move_none: "Niente da cambiare: è già in quel turno.",
    move_row: "{day} — {name} spostato: {shift}",
    warn_low_cover: "In quel turno resterebbero meno di 2 persone.",
    warn_chef_left: "Quel giorno sostituisce il capo: la colonna Capo resterebbe vuota.",
    err_is_absent: "Quel giorno il dipendente è assente o non è nel planning: non si può spostare.",
    wkb_title: "Weekend lavorati — rotazione",
    wkb_hint: "Conta i weekend degli ultimi 12 mesi dai planning salvati, modifiche comprese. Lavorato = turno di sabato o domenica; quelli in ferie o malattia non contano. Chi è sopra la media ha la precedenza per i weekend liberi del mese da generare. Chi è sopra di almeno 1 weekend (in arancione) e ha la casella \"Ok 2 blocchi da 3\" nella scheda Personale può lavorare 3 giorni di fila due volte nel mese, per arrivare anche a 3 weekend liberi. È una preferenza, non un obbligo.",
    wkb_period: "Per generare {month}. Mesi salvati usati: {months}.",
    wkb_empty: "Nessun planning salvato nei 12 mesi prima di {month}: la rotazione parte quando ne salvi uno.",
    wkb_col_worked: "Lavorati", wkb_col_free: "Liberi", wkb_col_diff: "Rispetto alla media",
    // v25.8 — variazioni su un planning salvato
    var_title: "Modifica il planning salvato",
    var_hint: "Il planning salvato non viene ricalcolato: i giorni che non tocchi restano come sono. Segna chi è assente, poi scegli chi lo sostituisce tra i colleghi di riposo. Ogni sostituzione matura un giorno di recupero.",
    btn_mark_absent: "Segna assenza",
    var_uncovered_title: "Turni scoperti",
    var_list_title: "Modifiche inserite",
    var_no_uncovered: "Nessun turno scoperto.",
    var_no_variations: "Nessuna variazione per questo mese.",
    var_uncovered_badge: "SCOPERTO",
    var_find_sub: "Trova sostituto",
    var_confirm_btn: "Conferma",
    var_no_candidates: "Nessun collega di riposo quel giorno.",
    var_ok_rules: "rispetta le regole",
    var_extra_month: "{n} giorni extra nel mese",
    var_absent_row: "{day} — {name}: {type}",
    var_had_shift: " (aveva {shift})",
    var_sub_row: "{day} — {name} sostituisce {absent} ({shift}) · +1 recupero",
    var_added: "Assenza inserita. I turni rimasti scoperti sono qui sotto.",
    var_added_none: "Niente da cambiare: in quei giorni il dipendente era già assente.",
    var_sub_confirm: "{name} farà {shift} il giorno {day} al posto di {absent} e maturerà un giorno di recupero. Confermi?",
    var_sub_warn_confirm: "Attenzione, questa sostituzione non rispetta alcune regole:\n\n{warnings}\n\nVuoi confermarla comunque?",
    var_delete_confirm: "Annullare questa variazione? Se è un'assenza, viene annullata anche l'eventuale sostituzione di quel giorno.",
    err_is_substitute: "Il giorno {day} questo dipendente fa già una sostituzione: annullala prima.",
    err_not_uncovered: "Questo turno è già coperto.",
    err_not_resting: "Il collega scelto non è più di riposo quel giorno.",
    err_day_out_of_month: "Il giorno è fuori dal mese.",
    err_has_variations: "Questo mese ha delle variazioni (spostamenti, assenze, sostituzioni). Risalvarlo rigenererebbe tutto col motore: annulla prima le variazioni.",
  },
  FR: {
    app_title: "Gestion Sécurité", app_sub: "Planning des équipes H24", btn_logout: "Déconnexion", theme_light: "Thème clair", theme_dark: "Thème sombre",
    tab_staff: "Personnel", tab_constraints: "Congés & Contraintes", tab_planning: "Planning",
    staff_form_title: "Ajouter / modifier un agent",
    lbl_lastname: "Nom", lbl_firstname: "Prénom",
    pref_limits_hint: "Limites par mois : Préf. Nuit 8–10 nuits · Préf. Jour 8–10 journées · sans préférence 3–7 nuits. Pour tous au moins 4 journées du lundi au vendredi. Avec congés ou maladie dans le mois, les préférences ne s'appliquent pas.",
    chef_sub_label: "Si le chef est absent il est remplacé par :", chef_sub_hint: "Le moteur choisit parmi les personnes sélectionnées, de préférence l'Adjoint.",
    chef_nonwork_warn: "Attention : le samedi, le dimanche et les jours fériés le remplaçant du chef ne doit pas travailler. Parmi les jours choisis : {days}.",
    chef_nonwork_confirm: "{days} : samedi, dimanche ou férié. Ces jours-là le remplaçant du chef ne doit pas travailler.\n\nVoulez-vous quand même saisir le remplacement ?",
    holiday_word: "férié",
    chef_sub_note: "Chef absent : remplacé par {list}.",
    chef_uncovered_note: "Aucun remplaçant du chef disponible le jour {days} : à vérifier.",
    btn_continuity: "Mois précédent", btn_recovery_opening: "Définir le solde initial",
    cont_title: "Mois précédent : {m}", cont_title_recovery: "Solde initial des jours de récupération",
    cont_intro_tail: "Le planning de {m} n'est pas enregistré dans le programme. Saisissez les 4 derniers jours (et, si vous voulez, récupérations et historique des fêtes) : ainsi le nouveau mois ne crée pas de doublons de repos ni trop de jours de travail entre les deux mois.",
    cont_intro_saved: "Le mois précédent ({m}) est enregistré : ses derniers jours sont utilisés automatiquement.",
    cont_tail_title: "Derniers jours du mois précédent",
    cont_tail_hint: "Pour chaque personne choisissez ce qu'elle faisait : J = Journée, N = Nuit, R = Repos, C = Congés, M = Maladie. Laissez vide si vous ne savez pas. Cela évite les doublons de repos ou trop de jours de travail entre les deux mois.",
    cont_recovery_title: "Jours de récupération déjà acquis",
    cont_recovery_hint: "Combien de jours de récupération chacun a déjà acquis avant d'utiliser le programme. Ils s'ajoutent à ceux des plannings enregistrés.",
    cont_history_title: "Historique Noël et Nouvel An",
    cont_history_hint: "Qui a travaillé Noël et Nouvel An les années passées : le moteur fait tourner les fêtes sur toute l'équipe. Touchez les noms pour les sélectionner.",
    cont_skip: "Passer", cont_save_generate: "Enregistrer et générer", cont_save_only: "Enregistrer", cont_all: "Tous",
    cont_row_warn: "Une Journée juste après une Nuit : à vérifier",
    tail_used_note: "Continuité avec le mois précédent appliquée ({src}).",
    tail_src_saved: "depuis le planning enregistré", tail_src_manual: "depuis les derniers jours saisis",
    tail_partial_note: "Les derniers jours du mois précédent n'ont été respectés qu'en partie : le mois ne sortait pas avec toutes les règles.",
    tail_dropped_note: "Les derniers jours du mois précédent n'ont pas été respectés car le mois ne sortait pas : vérifiez le passage entre les deux mois.",
    tail_none_note: "Sans les derniers jours du mois précédent, le passage entre les deux mois n'est pas contrôlé.",
    lbl_new_agent: "Nouvel agent (accompagné un mois)", lbl_new_from: "Premier mois",
    new_agent_hint: "Pendant son premier mois le nouvel agent s'ajoute à l'équipe et est placé sur des postes où, avec lui, il y a au moins 3 personnes (donc au moins 2 collègues). Dès le mois suivant c'est un agent normal.",
    new_badge: "Nouvel agent depuis {m}",
    trainee_note: "Nouvel agent {name} : {k} postes sur {n} avec au moins 3 personnes (lui compris).",
    lbl_pref_night: "Préf. Nuit", lbl_pref_day: "Préf. Jour", lbl_pref_33: "Préf. 3-3", lbl_pref_weekend: "Préf. 3 week-ends", lbl_extra_block3: "Ok 2 blocs de 3",
    extra_block3_hint: "Ok 2 blocs de 3 : la personne accepte de travailler 3 jours de suite deux fois dans le mois au lieu d'une, pour récupérer des week-ends libres. Valable seulement les mois où elle a travaillé au moins 1 week-end de plus que la moyenne.",
    lbl_titular: "Titulaire", lbl_adjoint: "Adjoint", lbl_equipe: "Chef d'équipe (SSIAP 2)", lbl_temp: "Temporaire",
    lbl_weight: "Poids hiérarchique personnalisé (optionnel)",
    btn_save: "Enregistrer", btn_new: "Nouveau",
    btn_show_advanced: "▸ Options avancées (préférences, rôle)",
    btn_hide_advanced: "▾ Masquer les options avancées",
    staff_list_title: "Équipe",
    constraints_title: "Congés, maladies et contraintes manuelles",
    lbl_from: "Du jour", lbl_to: "Au jour", lbl_employee: "Agent", lbl_type: "Type",
    type_ferie: "Congés", type_malattia: "Maladie", type_riposo: "Repos", type_chef2: "Remplacement chef",
    type_giorno: "Journée (07-19)", type_notte: "Nuit (19-07)",
    type_recupero: "Récupération heures sup.",
    btn_add: "Ajouter", btn_reset_constraints: "Réinitialiser les contraintes du mois",
    recovery_balance_title: "Solde des jours de récupération",
    recovery_balance_hint: "Un jour d'heures supplémentaires travaillé crédite un jour de récupération. Le solde est cumulatif : il peut être utilisé le mois suivant ou le mois en cours (contrainte \"Récupération heures sup.\" ci-dessus).",
    recovery_row_label: "{name} : {balance} disponibles ({earned} acquis, {spent} utilisés)",
    recovery_empty: "Aucun jour d'heures supplémentaires acquis pour l'instant.",
    recovery_pending_title: "Jours de récupération encore à prendre",
    recovery_pending_empty: "Personne n'a de jours de récupération en attente pour le moment.",
    insufficient_recovery_balance: "L'agent n'a pas assez de jours de récupération acquis pour cette période.",
    lbl_month: "Mois", lbl_year: "Année", 
    btn_generate: "Générer le planning", opt_none: "— Ne rien surligner —",
    btn_export: "Exporter Excel", btn_print: "Imprimer A4",
    opt_landscape: "Impression : Paysage", opt_portrait: "Impression : Portrait",
    correction_title: "Correction manuelle", lbl_day: "Jour", lbl_move_to: "Déplacer vers",
    type_giorno: "Journée", type_notte: "Nuit",
    btn_apply: "Appliquer", counts_title: "Récapitulatif des services par agent",
    col_day: "Jour", col_date: "Date", col_giorno: "Journée (07-19)", col_notte: "Nuit (19-07)",
    col_riposo: "Repos", col_chef: "Chef", col_ferie: "Congés", col_malattia: "Maladie",
    lbl_work_short: "j trav.", lbl_rest_short: "j repos",
    lbl_chef_days: "Chef", lbl_wd: "J lun-ven", wd_hint: "Journées (postes de jour) du lundi au vendredi dans le mois. Règle : au moins 4 pour chacun ; avec congés ou maladie dans le mois le minimum baisse proportionnellement. Orange = sous le minimum.",
    lbl_wk: "WE", lbl_wk_worked: "trav.", lbl_wk_free: "libres", lbl_nights: "nuits",
    wk_hint: "Week-ends complets du mois. Travaillé = Jour ou Nuit le samedi ou le dimanche ; libre = repos samedi et dimanche. Orange = moins de 2 week-ends libres (moins de 3 pour qui a la préférence 3 week-ends).",
    none_sol: "Aucune solution trouvée : les contraintes actuelles sont en conflit pour ce mois.",
    generated_ok: "Planning généré.",
    months: ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"],
    days_abbr: ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"],
    correction_warning_intro: "Cette modification manuelle viole une ou plusieurs règles du planning :",
    correction_warning_confirm: "Voulez-vous l'appliquer quand même ?",
    warn_day_after_night: "L'agent a fait Nuit la veille : il ne devrait pas faire Journée juste après (repos insuffisant).",
    warn_night_before_day: "Le lendemain l'agent est déjà en Journée : il ne devrait pas être mis de Nuit aujourd'hui (repos insuffisant).",
    warn_rest_after_nights: "L'agent a fait Nuit les deux jours précédents : après un bloc de nuits un repos est prévu, pas un service.",
    warn_return_from_absence: "L'agent revient de Congés/Maladie : le jour du retour devrait être travaillé, pas un repos.",
    warn_4_consecutive_work: "Cette modification crée une séquence de 4 jours de travail consécutifs ou plus sans repos.",
    warn_4_consecutive_rest: "Cette modification crée une séquence de 4 jours de repos consécutifs ou plus.",
    warn_exceeds_work_quota: "Avec cette modification, l'agent atteindrait {cur}/{target} jours de travail ce mois-ci : cela dépasse le nombre de jours dus (règle des \"Sacri 15\").",
    warn_exceeds_rest_quota: "Avec cette modification, l'agent atteindrait {cur}/{target} jours de repos ce mois-ci : cela dépasse le nombre de jours de repos dus.",
    btn_save_planning: "Enregistrer le planning",
    planning_saved_ok: "Planning enregistré.",
    planning_save_error: "Erreur lors de l'enregistrement du planning.",
    confirm_overwrite_saved: "Ce mois a déjà été enregistré. Voulez-vous écraser le planning enregistré avec celui-ci ?",
    viewing_saved_banner: "Vous consultez un planning enregistré : il n'est pas recalculé, vous pouvez déplacer des postes et saisir absences et remplacements ci-dessous.",
    btn_exit_view: "Revenir au planning en cours",
    saved_title: "Plannings enregistrés",
    lbl_saved_month: "Mois enregistré",
    btn_view_saved: "Ouvrir et modifier",
    btn_delete_saved: "Supprimer",
    btn_order_open: "Changer l'ordre", btn_order_close: "Fermer l'ordre",
    order_hint: "Utilisez les flèches pour déplacer les employés. L'ordre vaut dans tous les menus, dans le planning et dans l'Excel.",
    order_up: "Monter", order_down: "Descendre",
    confirm_delete_saved: "Supprimer le planning enregistré de {month} ? Les modifications (absences, remplacements) et les jours de récupération acquis ce mois-là sont aussi supprimés, et le mois suivant ne le verra plus pour la continuité. Cette action est irréversible.",
    saved_deleted: "Planning de {month} supprimé.",
    export_need_plan: "Générez d'abord le planning : l'Excel contient ce que vous voyez à l'écran.",
    export_preparing: "Préparation du fichier Excel…",
    relaxed_note: "Note : pour ce mois les règles normales n'avaient pas de solution ; certaines personnes ont donc un second bloc de 3 jours de travail.",
    ssiap_overlap_note: "Note : dans {n} postes les chefs d'équipe (SSIAP 2) travaillent ensemble, car il n'était pas possible de l'éviter pour faire sortir le mois.",
    ssiap_skipped_note: "Note : la règle « chefs d'équipe pas ensemble » n'a pas été appliquée car il y a plus de 3 chefs d'équipe (SSIAP 2).",
    relaxed_night4_note: "Certaines nuits comptent 4 personnes au lieu de 3, car avec cette équipe les places normales ne suffisent pas en février.",
    jolly_relaxed_note: "Pour les personnes en congé ou en maladie ce mois-ci, il y a des jours de repos ou de travail isolés, sinon le mois ne sortait pas.",
    overrides_note: "Corrections manuelles respectées dans le calcul : {n}.",
    saved_empty: "Aucun planning enregistré pour l'instant.",
    saved_select_none: "— Sélectionner un mois —",
    boundary_warning_title: "Continuité avec le mois précédent enregistré",
    boundary_night_to_day: "{name} : Nuit le dernier jour du mois enregistré, Journée le premier jour de ce mois — repos insuffisant.",
    boundary_work_run: "{name} : en cumulant les derniers jours de travail du mois précédent enregistré et les premiers de ce mois, cela fait 4 jours de travail consécutifs ou plus sans repos.",
    boundary_rest_run: "{name} : en cumulant les derniers jours de repos du mois précédent enregistré et les premiers de ce mois, cela fait 4 jours de repos consécutifs ou plus.",
    btn_reset_overrides: "Réinitialiser les corrections manuelles du mois",
    overrides_list_title: "Corrections manuelles actives ce mois-ci",
    override_row_label: "{name} — jour {day} : {type}",
    overtime_panel_title: "Aucune solution — rendre quelqu'un disponible pour des heures sup. ?",
    overtime_panel_hint: "Le moteur ne trouve pas de solution en respectant le quota mensuel de tout le monde. Vous pouvez autoriser un ou plusieurs agents à le dépasser temporairement (jours d'heures sup., surlignés en bleu, qui créditent chacun un jour de récupération).",
    lbl_overtime_max: "Jours sup. max par agent",
    btn_overtime_regenerate: "Régénérer avec heures sup.",
    overtime_still_no_solution: "Toujours aucune solution, même avec les heures sup. sélectionnées. Essayez d'ajouter d'autres agents disponibles ou d'augmenter le nombre de jours.",
    overtime_used_ok: "Planning généré avec {n} jour(s) d'heures sup.",
    fail_title: "Le planning ne sort pas : {month}", fail_see: "Voir pourquoi",
    fail_error_title: "Le calcul s'est interrompu",
    fail_error: "Ce n'est pas un problème de services : la page n'a pas reçu de réponse du serveur. Vérifiez la connexion et réessayez.",
    fail_together: "Ces jours ne peuvent pas aller ensemble :", fail_single: "Ce jour n'est pas possible :",
    fail_absences: "Avec ses absences, même sans autre jour imposé, le compte des services n'est pas possible.",
    fail_near: "Absences proches : {list}.", fail_why: "Raison", fail_how: "Comment corriger", fail_manual: "correction manuelle",
    fail_fix: "Retirer {list}", fail_fix_go: "Retirer et réessayer", fail_fix_ok: "testé : le planning sort", fail_fix_no: "seul, cela ne suffit pas",
    fail_fix_none: "Retirer un ou deux de ces jours ne suffit pas : revoyez toutes les contraintes de cette personne, absences comprises.",
    fail_fix_absence: "Déplacez ou raccourcissez les absences de cette personne, puis réessayez.",
    fail_day_short: "{day} : trop de personnes absentes ou en repos. Il en reste {n}, il en faut au moins {k} (2 de Jour et 2 de Nuit).",
    fail_day_many: "{day} : {shift} imposée à {n} personnes, le maximum est {k}.",
    fail_day_remove: "Retirez la contrainte à au moins {n} de ces personnes.",
    fail_day_absences: "Gardez au moins {n} personnes de plus disponibles ce jour-là : retirez des repos ou déplacez des congés.",
    fail_team: "Trop d'absences dans le mois : il y a {n} services disponibles au total, il en faut au moins {k}.",
    fail_team_fix: "Déplacez des congés vers un autre mois, ou utilisez les heures sup.",
    fail_unknown: "Aucune contrainte n'explique seule le problème : c'est l'ensemble des absences et des jours imposés qui ne laisse pas assez de personnes.",
    fail_tight: "Regardez d'abord ces jours, où il y a le moins de monde : {list}.", fail_tight_day: "{day} ({n} disponibles)",
    fail_timeout: "Le temps de calcul s'est terminé avant de trouver une solution. Le mois n'est pas forcément impossible : réessayez.",
    fail_goto: "Aller à Congés & Contraintes", fail_retry: "Réessayer", fail_close: "Fermer", fail_removed: "Retiré : {list}.",
    rule_day_after_night: "après une Nuit, pas de Journée le lendemain",
    rule_rest2: "après les Nuits, il faut au moins 2 jours de repos",
    rule_work4: "pas plus de 3 jours de travail de suite",
    rule_rest4: "pas plus de 3 jours de repos de suite",
    rule_return: "le premier jour après congés ou maladie est travaillé",
    rule_chef: "après avoir remplacé le chef, il faut 2 jours de repos",
    rule_iso_rest: "le repos dure au moins 2 jours de suite, jamais un seul",
    rule_iso_work: "on travaille au moins 2 jours de suite, jamais un seul",
    rule_block3: "il faut 1 ou 2 blocs de 3 jours de travail dans le mois",
    rule_quota: "doit faire {target} jours de travail dans le mois",
    rule_nights: "doit faire de {n1} à {n2} Nuits dans le mois",
    rule_days: "doit faire de {g1} à {g2} Journées dans le mois",
    rule_limits: "doit respecter son nombre de Journées et de Nuits dans le mois",
    rule_weekday: "doit faire au moins {wd} Journées du lundi au vendredi",
    rule_holiday: "qui travaille à Noël ne travaille pas au Nouvel An",
    rule_none: "est en congé ou en maladie tout le mois",
    diag_intro: "Cause probable :",
    diag_chef2: "le remplacement du chef pour {name} le jour {day} est en conflit avec les règles de sécurité (ex. impossible de faire une Journée le lendemain d'une Nuit, ou couverture insuffisante ce jour-là).",
    diag_riposo: "le repos pour {name} le jour {day} est en conflit avec les autres règles du mois (ex. pas de jour de repos isolé, maximum 4 jours de repos consécutifs).",
    diag_recupero: "le jour de récupération pour {name} le jour {day} est en conflit avec les autres règles du mois.",
    diag_giorno: "la Journée imposée à {name} le jour {day} est en conflit avec les autres règles du mois (ex. Journée le lendemain d'une Nuit, trop de jours de travail consécutifs ou couverture insuffisante).",
    diag_notte: "la Nuit imposée à {name} le jour {day} est en conflit avec les autres règles du mois (ex. repos manquant après le bloc de nuits, trop de jours de travail consécutifs ou couverture insuffisante).",
    diag_category_giorno: "une ou plusieurs Journées imposées sont en conflit entre elles ou avec les autres règles du mois.",
    diag_category_notte: "une ou plusieurs Nuits imposées sont en conflit entre elles ou avec les autres règles du mois.",
    diag_category_chef2: "un ou plusieurs remplacements du chef sont en conflit entre eux ou avec les règles de sécurité.",
    diag_category_riposo: "un ou plusieurs repos sont en conflit entre eux ou avec les autres règles du mois.",
    diag_category_recupero: "un ou plusieurs jours de récupération sont en conflit entre eux ou avec les autres règles du mois.",
    diag_category_preferenze: "les limites sur nuits et journées (Préf. Nuit 8–10 nuits, Préf. Jour 8–10 journées, sans préférence 3–7 nuits, et au moins 4 journées du lundi au vendredi pour tous) ne sont pas compatibles avec ce mois : trop de personnes avec la même préférence, ou trop d'absences.",
    diag_category_festivita: "la règle Noël/Nouvel An (qui travaille une fête ne travaille pas l'autre) : avec les congés et absences de fin d'année, il n'y a pas assez d'agents pour couvrir les deux fêtes avec des groupes séparés.",
    holiday_title: "Noël et Nouvel An — rotation",
    holiday_hint: "Noël = Journée ou Nuit du 24 ou du 25 décembre. Nouvel An = Journée ou Nuit du 31 et Journée du 1er janvier. Qui travaille une fête ne travaille pas l'autre. Le moteur donne la priorité à qui l'a faite le moins récemment. L'historique se met à jour tout seul à l'enregistrement de décembre et janvier ; les années passées peuvent être saisies ici.",
    lbl_holiday_year: "Année (décembre)", lbl_holiday: "Fête",
    holiday_natale: "Noël", holiday_capodanno: "Nouvel An",
    holiday_empty: "Aucun historique pour l'instant : saisissez qui a travaillé les fêtes les années passées.",
    holiday_manual: "saisi à la main",
    constraint_period: "Mois : {month} {year} — se change depuis l'onglet Planning.",
    constraint_added: "Ajouté : {what}. Cliquez sur \"Générer le planning\" pour l'appliquer.",
    days_short: "j",
    err_day_order: "\"Au jour\" doit être égal ou postérieur à \"Du jour\".",
    err_generic: "Opération échouée : {msg}",
    btn_cancel: "Annuler", btn_ok: "Confirmer",
    // v25.9 — intérimaires de l'agence Boss
    boss_name: "BOSS (intérimaire agence)",
    boss_info: "intérimaire de l'agence Boss · non compté dans les récapitulatifs ni les récupérations",
    boss_confirm: "Un intérimaire de l'agence Boss fera {shift} le {day} à la place de {absent}. Confirmer ?",
    boss_row: "{day} — BOSS (intérimaire) remplace {absent} ({shift})",
    boss_replace: "Remplacer par un collègue",
    boss_replace_confirm: "{name} fera {shift} le {day} à la place de l'intérimaire Boss (absent : {absent}) et gagnera un jour de récupération. Confirmer ?",
    // v25.33
    move_title: "Déplacer un poste",
    move_hint: "Change le poste d'une personne un jour de ce planning. Pour un échange, faites deux déplacements : d'abord celui qui entre dans le poste, puis celui qui en sort. Pas de récupération : pour couvrir un absent, utilisez \"Marquer l'absence\" ci-dessous.",
    btn_move: "Déplacer",
    absence_title: "Marquer une absence",
    move_done: "Modification enregistrée.",
    move_none: "Rien à changer : l'agent est déjà à ce poste.",
    move_row: "{day} — {name} déplacé : {shift}",
    warn_low_cover: "Il resterait moins de 2 personnes à ce poste.",
    warn_chef_left: "Ce jour-là il remplace le chef : la colonne Chef resterait vide.",
    err_is_absent: "Ce jour-là l'agent est absent ou n'est pas dans le planning : déplacement impossible.",
    wkb_title: "Week-ends travaillés — rotation",
    wkb_hint: "Compte les week-ends des 12 derniers mois à partir des plannings enregistrés, modifications comprises. Travaillé = poste le samedi ou le dimanche ; ceux en congés ou maladie ne comptent pas. Ceux au-dessus de la moyenne sont prioritaires pour les week-ends libres du mois à générer. Ceux qui dépassent d'au moins 1 week-end (en orange) et ont la case \"Ok 2 blocs de 3\" dans l'onglet Personnel peuvent travailler 3 jours de suite deux fois dans le mois, pour atteindre jusqu'à 3 week-ends libres. C'est une préférence, pas une obligation.",
    wkb_period: "Pour générer {month}. Mois enregistrés utilisés : {months}.",
    wkb_empty: "Aucun planning enregistré dans les 12 mois avant {month} : la rotation démarre dès que vous en enregistrez un.",
    wkb_col_worked: "Travaillés", wkb_col_free: "Libres", wkb_col_diff: "Par rapport à la moyenne",
    // v25.8 — modifications d'un planning enregistré
    var_title: "Modifier le planning enregistré",
    var_hint: "Le planning enregistré n'est pas recalculé : les jours non modifiés restent tels quels. Indiquez qui est absent, puis choisissez qui le remplace parmi les collègues au repos. Chaque remplacement donne droit à un jour de récupération.",
    btn_mark_absent: "Marquer l'absence",
    var_uncovered_title: "Postes non couverts",
    var_list_title: "Modifications saisies",
    var_no_uncovered: "Aucun poste non couvert.",
    var_no_variations: "Aucune modification pour ce mois.",
    var_uncovered_badge: "NON COUVERT",
    var_find_sub: "Trouver un remplaçant",
    var_confirm_btn: "Confirmer",
    var_no_candidates: "Aucun collègue au repos ce jour-là.",
    var_ok_rules: "respecte les règles",
    var_extra_month: "{n} jours en plus ce mois",
    var_absent_row: "{day} — {name} : {type}",
    var_had_shift: " (avait {shift})",
    var_sub_row: "{day} — {name} remplace {absent} ({shift}) · +1 récupération",
    var_added: "Absence enregistrée. Les postes non couverts sont ci-dessous.",
    var_added_none: "Rien à changer : l'agent était déjà absent ces jours-là.",
    var_sub_confirm: "{name} fera {shift} le {day} à la place de {absent} et gagnera un jour de récupération. Confirmer ?",
    var_sub_warn_confirm: "Attention, ce remplacement ne respecte pas certaines règles :\n\n{warnings}\n\nVoulez-vous le confirmer quand même ?",
    var_delete_confirm: "Annuler cette modification ? Si c'est une absence, le remplacement éventuel de ce jour est aussi annulé.",
    err_is_substitute: "Le {day}, cet agent fait déjà un remplacement : annulez-le d'abord.",
    err_not_uncovered: "Ce poste est déjà couvert.",
    err_not_resting: "Le collègue choisi n'est plus au repos ce jour-là.",
    err_day_out_of_month: "Le jour est en dehors du mois.",
    err_has_variations: "Ce mois a des modifications (déplacements, absences, remplacements). L'enregistrer à nouveau recalculerait tout : annulez d'abord les modifications.",
  },
};

let LANG = "IT";
let LIMITED = false; // v25.12: utente con ruolo "limitato" (vedi loadCurrentUser)
let EMPLOYEES = [];
let LAST_RESULT = null; // { year, month, num_days, days: {...}, targets, night_targets, riposi_dovuti, overtime_days }
let VIEWING_SAVED = false; // true mentre si visualizza uno snapshot salvato (sola lettura)
let LIVE_RESULT_BACKUP = null; // conserva il planning corrente mentre si visiona uno snapshot

// Selezione ad-hoc (non persistente, valida solo per il mese/generazione
// corrente) dei dipendenti disponibili per lo straordinario — Scelta B
// confermata dall'utente: non un attributo fisso del dipendente, ma una
// scelta fatta al momento, tipicamente dopo un "Nessuna soluzione trovata".
// Viene riportata anche su export ed eventuale salvataggio, così il file
// scaricato e lo snapshot salvato restano coerenti con quanto mostrato a
// schermo.
let OVERTIME_SELECTION = { ids: [], maxExtra: 0 };

function t(key) { return I18N[LANG][key] || key; }

// Restituisce il markup di un'icona SVG dallo sprite in index.html (vedi <defs>).
function icon(name, extraClass = "") {
  return `<svg class="icon ${extraClass}" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;
}

// Conferma dentro la pagina (v25.8) al posto di confirm() del browser:
// alcuni browser (es. il pannello browser dell'app) bloccano le finestre
// native e rispondono "no" da soli. Ritorna una Promise<boolean>.
function askConfirm(message) {
  const overlay = document.getElementById("confirm-overlay");
  document.getElementById("confirm-text").textContent = message;
  overlay.classList.remove("hidden");
  const yes = document.getElementById("confirm-yes");
  const no = document.getElementById("confirm-no");
  yes.focus();
  return new Promise(resolve => {
    const done = (answer) => {
      overlay.classList.add("hidden");
      yes.removeEventListener("click", onYes);
      no.removeEventListener("click", onNo);
      document.removeEventListener("keydown", onKey);
      resolve(answer);
    };
    const onYes = () => done(true);
    const onNo = () => done(false);
    const onKey = (ev) => { if (ev.key === "Escape") done(false); };
    yes.addEventListener("click", onYes);
    no.addEventListener("click", onNo);
    document.addEventListener("keydown", onKey);
  });
}

function applyI18n() {
  updateThemeButton();
  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll(".lang-btn").forEach(b => b.classList.toggle("active", b.dataset.lang === LANG));
}

// ---------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(x => x.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById("tab-" + tab.dataset.tab).classList.add("active");
  });
});

document.querySelectorAll(".lang-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    LANG = btn.dataset.lang;
    try { localStorage.setItem("planning_lang", LANG); } catch (e) {}  // la usa anche la pagina di accesso
    applyI18n();
    renderEmployeeList();
    if (orderPanelOpen) renderOrderList();
    renderEmployeeSelects();
    populateMonthYear();
    if (LAST_RESULT) { renderPlanningTable(); renderCounts(); }
    if (VIEWING_SAVED) renderVariations();
    loadRecoveryBalances();
    loadHolidayHistory();
    loadWeekendBalance();
    loadConstraints();
  });
});

// ---------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------
async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  // v25.10: sessione scaduta o mai aperta → pagina di accesso
  if (res.status === 401) {
    window.location.href = "/login";
    return new Promise(() => {});
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const detail = body.detail;
    // /planning/generate e /planning/save restituiscono un detail
    // strutturato {error, diagnosis} invece di una semplice stringa,
    // così la UI può spiegare la causa probabile del "Nessuna soluzione
    // trovata" invece del solo messaggio generico. Manteniamo comunque
    // e.message come stringa semplice (retrocompatibile con already_saved,
    // insufficient_recovery_balance, ecc.) e aggiungiamo e.detail per chi
    // vuole leggere la diagnosi strutturata.
    const isStructured = detail && typeof detail === "object";
    const err = new Error(isStructured ? (detail.error || `Errore ${res.status}`) : (detail || `Errore ${res.status}`));
    err.detail = detail;
    throw err;
  }
  return res.json();
}

// ---------------------------------------------------------------
// Dipendenti
// ---------------------------------------------------------------
async function loadEmployees() {
  EMPLOYEES = await api("/employees");
  renderEmployeeList();
  renderEmployeeSelects();
}

// v25.9: esterno dell'agenzia Boss (id speciale "BOSS:<id assente>").
function isBoss(id) { return typeof id === "string" && id.startsWith("BOSS:"); }

function employeeName(id) {
  if (isBoss(id)) return t("boss_name");
  const e = EMPLOYEES.find(x => x.id === id);
  return e ? `${e.last_name.toUpperCase()} ${e.first_name}` : id;
}

function renderEmployeeList() {
  const el = document.getElementById("employee-list");
  el.innerHTML = "";
  EMPLOYEES.forEach(e => {
    const roleLabels = [];
    const icons = [];
    if (e.is_titular) { icons.push(icon("crown")); roleLabels.push(t("lbl_titular")); }
    if (e.is_adjoint) { icons.push(icon("user-check")); roleLabels.push(t("lbl_adjoint")); }
    if (e.is_equipe) { icons.push(icon("users")); roleLabels.push(t("lbl_equipe")); }
    if (e.is_temp) { icons.push(icon("hourglass")); roleLabels.push(t("lbl_temp")); }
    if (e.pref_night) { icons.push(icon("moon")); roleLabels.push(t("lbl_pref_night")); }
    else if (e.pref_day) { icons.push(icon("sun")); roleLabels.push(t("lbl_pref_day")); }
    if (e.pref_33) { icons.push(icon("repeat")); roleLabels.push(t("lbl_pref_33")); }
    if (e.pref_weekend) { icons.push(icon("calendar")); roleLabels.push(t("lbl_pref_weekend")); }
    if (e.extra_block3) { icons.push(icon("plus-circle")); roleLabels.push(t("lbl_extra_block3")); }  // v25.34
    // v25.12: utenti "limitati" vedono solo il nome (niente icone né descrizione)
    if (LIMITED) { icons.length = 0; roleLabels.length = 0; }
    if (e.new_from) { icons.unshift(icon("user-plus")); roleLabels.unshift(t("new_badge").replace("{m}", e.new_from)); }  // v25.25
    const badge = document.createElement("div");
    badge.className = "emp-badge";
    badge.title = roleLabels.join(" · ");
    badge.innerHTML = `<span>${e.last_name.toUpperCase()}</span><span class="icons">${icons.join("")}</span><span class="del" data-id="${e.id}">${icon("x")}</span>`;
    badge.addEventListener("click", (ev) => {
      if (ev.target.classList.contains("del")) return;
      fillEmployeeForm(e);
    });
    badge.querySelector(".del").addEventListener("click", async (ev) => {
      ev.stopPropagation();
      if (!await askConfirm(`${e.last_name.toUpperCase()} — confermi l'eliminazione?`)) return;
      await api(`/employees/${e.id}`, { method: "DELETE" });
      await loadEmployees();
    });
    el.appendChild(badge);
  });
}

// ---------------------------------------------------------------
// Toggle "Opzioni avanzate" (preferenze, ruolo, peso) nel form dipendente
// ---------------------------------------------------------------
function setAdvancedOpen(open) {
  if (LIMITED) open = false;  // v25.12: per gli utenti limitati resta sempre chiuso
  const panel = document.getElementById("emp-advanced");
  const btn = document.getElementById("btn-toggle-advanced");
  panel.classList.toggle("hidden", !open);
  const key = open ? "btn_hide_advanced" : "btn_show_advanced";
  btn.dataset.i18n = key;
  btn.textContent = t(key);
}

document.getElementById("btn-toggle-advanced").addEventListener("click", () => {
  const isHidden = document.getElementById("emp-advanced").classList.contains("hidden");
  setAdvancedOpen(isHidden);
});

function fillEmployeeForm(e) {
  document.getElementById("emp-id-hidden").value = e.id;
  document.getElementById("emp-lastname").value = e.last_name;
  document.getElementById("emp-firstname").value = e.first_name;
  document.getElementById("emp-pref-night").checked = e.pref_night;
  document.getElementById("emp-pref-day").checked = e.pref_day;
  document.getElementById("emp-pref-33").checked = e.pref_33;
  document.getElementById("emp-pref-weekend").checked = !!e.pref_weekend;
  document.getElementById("emp-extra-block3").checked = !!e.extra_block3;
  document.getElementById("emp-titular").checked = e.is_titular;
  document.getElementById("emp-adjoint").checked = e.is_adjoint;
  document.getElementById("emp-equipe").checked = e.is_equipe;
  document.getElementById("emp-temp").checked = e.is_temp;
  document.getElementById("emp-weight").value = e.custom_weight ?? "";
  document.getElementById("emp-new").checked = !!e.new_from;
  document.getElementById("emp-new-from").value = e.new_from || "";
  syncNewAgentFields();
  // Apri automaticamente le opzioni avanzate se il dipendente ne ha già
  // impostata almeno una, così modificandolo non "sparisce" nulla.
  const hasAdvanced = e.pref_night || e.pref_day || e.pref_33 || e.pref_weekend || e.extra_block3 || e.is_titular
    || e.is_adjoint || e.is_equipe || e.is_temp || e.custom_weight != null;
  setAdvancedOpen(hasAdvanced);
}

document.getElementById("btn-clear-form").addEventListener("click", () => {
  document.getElementById("employee-form").reset();
  document.getElementById("emp-id-hidden").value = "";
  syncNewAgentFields();
  setAdvancedOpen(false);
});

// v25.25: "Nuovo agente": mostra il mese di inizio, proposto = mese scelto nella tab Planning.
function syncNewAgentFields() {
  const on = document.getElementById("emp-new").checked;
  document.getElementById("emp-new-from-wrap").classList.toggle("hidden", !on);
  document.getElementById("emp-new-hint").classList.toggle("hidden", !on);
  const input = document.getElementById("emp-new-from");
  if (on && !input.value) {
    const { year, month } = currentPeriod();
    input.value = `${year}-${String(month).padStart(2, "0")}`;
  }
}
document.getElementById("emp-new").addEventListener("change", syncNewAgentFields);

document.getElementById("employee-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const payload = {
    last_name: document.getElementById("emp-lastname").value.trim(),
    first_name: document.getElementById("emp-firstname").value.trim(),
    pref_night: document.getElementById("emp-pref-night").checked,
    pref_day: document.getElementById("emp-pref-day").checked,
    pref_33: document.getElementById("emp-pref-33").checked,
    pref_weekend: document.getElementById("emp-pref-weekend").checked,
    extra_block3: document.getElementById("emp-extra-block3").checked,
    is_titular: document.getElementById("emp-titular").checked,
    is_adjoint: document.getElementById("emp-adjoint").checked,
    is_equipe: document.getElementById("emp-equipe").checked,
    is_temp: document.getElementById("emp-temp").checked,
    custom_weight: document.getElementById("emp-weight").value ? parseInt(document.getElementById("emp-weight").value) : null,
    new_from: document.getElementById("emp-new").checked && document.getElementById("emp-new-from").value
      ? document.getElementById("emp-new-from").value : null,
  };
  await api("/employees", { method: "POST", body: JSON.stringify(payload) });
  document.getElementById("employee-form").reset();
  document.getElementById("emp-id-hidden").value = "";
  syncNewAgentFields();
  setAdvancedOpen(false);
  await loadEmployees();
});

// ---------------------------------------------------------------
// v25.28: sostituzione del capo
// ---------------------------------------------------------------
// Festivi fissi del motore (giorno-mese), come FIXED_HOLIDAYS in engine.py: in questi giorni,
// come sabato e domenica, il capo non serve e il suo sostituto non deve lavorare.
const FIXED_HOLIDAYS_JS = new Set(["1-1", "27-1", "1-5", "15-8", "1-11", "19-11", "8-12", "25-12"]);

function nonWorkingDays(year, month, from, to) {
  const out = [];
  const last = new Date(year, month, 0).getDate();
  for (let d = from; d <= Math.min(to, last); d++) {
    const dow = new Date(year, month - 1, d).getDay();
    const holiday = FIXED_HOLIDAYS_JS.has(`${d}-${month}`);
    if (dow === 0 || dow === 6 || holiday) {
      out.push(`${I18N[LANG].days_abbr[(dow + 6) % 7]} ${d}${holiday ? " (" + t("holiday_word") + ")" : ""}`);
    }
  }
  return out;
}

// Avviso (non blocca): ricorda che nel weekend e nei festivi il sostituto del capo non deve lavorare.
function updateChefHint() {
  const hint = document.getElementById("constraint-chef-hint");
  const days = [];
  if (document.getElementById("c-type").value === "chef2") {
    const { year, month } = currentPeriod();
    const from = parseInt(document.getElementById("c-day-from").value), to = parseInt(document.getElementById("c-day-to").value);
    if (from && to) days.push(...nonWorkingDays(year, month, from, to));
  }
  hint.textContent = days.length ? t("chef_nonwork_warn").replace("{days}", days.join(", ")) : "";
  hint.classList.toggle("hidden", days.length === 0);
}
["c-type", "c-day-from", "c-day-to", "p-month", "p-year"].forEach(id => {
  document.getElementById(id).addEventListener("change", updateChefHint);
  document.getElementById(id).addEventListener("input", updateChefHint);
});

// Chi può sostituire il capo quando è assente (Aggiunto e capo squadra), selezionabile.
function chefCandidates() { return EMPLOYEES.filter(e => !e.is_titular && (e.is_adjoint || e.is_equipe)); }

function renderChefSubs() {
  const row = document.getElementById("chef-sub-row");
  const cands = chefCandidates();
  row.classList.toggle("hidden", LIMITED || cands.length === 0 || !EMPLOYEES.some(e => e.is_titular));
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem("planning_chef_subs")); } catch (e) { saved = null; }
  document.getElementById("chef-sub-chips").innerHTML = cands.map(e => {
    const on = Array.isArray(saved) ? saved.includes(e.id) : true;
    return `<button type="button" class="cont-chip${on ? " on" : ""}" data-id="${e.id}">${e.last_name.toUpperCase()} · ${e.is_adjoint ? t("lbl_adjoint") : t("lbl_equipe")}</button>`;
  }).join("");
}
document.getElementById("chef-sub-chips").addEventListener("click", (ev) => {
  const chip = ev.target.closest(".cont-chip");
  if (!chip) return;
  chip.classList.toggle("on");
  try { localStorage.setItem("planning_chef_subs", JSON.stringify(chefSubIds())); } catch (e) { /* solo comodità */ }
});
// undefined = il server usa il predefinito (Aggiunto e capo squadra); lista vuota = nessuna sostituzione automatica
function chefSubIds() {
  if (LIMITED || chefCandidates().length === 0) return undefined;
  return [...document.querySelectorAll("#chef-sub-chips .cont-chip.on")].map(c => c.dataset.id);
}

function renderEmployeeSelects() {
  const opts = EMPLOYEES.map(e => `<option value="${e.id}">${e.last_name.toUpperCase()} ${e.first_name}</option>`).join("");
  ["c-employee", "corr-employee", "h-employee"].forEach(id => {
    const sel = document.getElementById(id);
    const current = sel.value;
    sel.innerHTML = opts;
    if (current) sel.value = current;
  });
  renderChefSubs();   // v25.28
}

// v25.18: ordine scelto dall'utente. EMPLOYEES arriva già in quell'ordine dal
// server; gli id sconosciuti (es. esterni Boss) vanno in fondo.
// v25.25: nuovo agente nel suo primo mese (quello mostrato nel planning)
function isTrainee(id) {
  if (!LAST_RESULT) return false;
  const e = EMPLOYEES.find(x => x.id === id);
  return !!(e && e.new_from === `${LAST_RESULT.year}-${String(LAST_RESULT.month).padStart(2, "0")}`);
}

function orderIndex(id) {
  const i = EMPLOYEES.findIndex(e => e.id === id);
  return i === -1 ? EMPLOYEES.length : i;
}

let orderPanelOpen = false;

function renderOrderList(focus) {
  const el = document.getElementById("order-list");
  el.innerHTML = EMPLOYEES.map((e, i) => `
    <div class="order-row" data-id="${e.id}">
      <span class="pos">${i + 1}</span>
      <span class="name">${e.last_name.toUpperCase()} ${e.first_name}</span>
      <button type="button" class="btn-mini" data-dir="-1" title="${t("order_up")}" aria-label="${t("order_up")}" ${i === 0 ? "disabled" : ""}>${icon("arrow-up")}</button>
      <button type="button" class="btn-mini" data-dir="1" title="${t("order_down")}" aria-label="${t("order_down")}" ${i === EMPLOYEES.length - 1 ? "disabled" : ""}>${icon("arrow-down")}</button>
    </div>`).join("");
  el.querySelectorAll(".btn-mini").forEach(btn => {
    btn.addEventListener("click", () => moveEmployee(btn.closest(".order-row").dataset.id, parseInt(btn.dataset.dir)));
  });
  if (focus) {
    const b = el.querySelector(`.order-row[data-id="${CSS.escape(focus.id)}"] .btn-mini[data-dir="${focus.dir}"]`)
      || el.querySelector(`.order-row[data-id="${CSS.escape(focus.id)}"] .btn-mini:not(:disabled)`);
    if (b) b.focus();
  }
}

let orderSaving = false;
async function moveEmployee(id, dir) {
  if (orderSaving) return;
  const i = EMPLOYEES.findIndex(e => e.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= EMPLOYEES.length) return;
  orderSaving = true;
  try {
    const ids = EMPLOYEES.map(e => e.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await api("/employees/order", { method: "PUT", body: JSON.stringify({ ids }) });
    await loadEmployees();            // ridisegna elenco, menu e tabelle nel nuovo ordine
    renderOrderList({ id, dir });
    if (LAST_RESULT) { renderPlanningTable(); renderCounts(); }
  } finally {
    orderSaving = false;
  }
}

document.getElementById("btn-order-toggle").addEventListener("click", () => {
  orderPanelOpen = !orderPanelOpen;
  document.getElementById("order-panel").classList.toggle("hidden", !orderPanelOpen);
  const btn = document.getElementById("btn-order-toggle");
  btn.dataset.i18n = orderPanelOpen ? "btn_order_close" : "btn_order_open";
  btn.textContent = t(btn.dataset.i18n);
  if (orderPanelOpen) renderOrderList();
});

// ---------------------------------------------------------------
// Vincoli manuali (ferie/malattia/riposo/chef2)
// ---------------------------------------------------------------
function currentPeriod() {
  return {
    year: parseInt(document.getElementById("p-year").value),
    month: parseInt(document.getElementById("p-month").value),
  };
}

// "12" per un giorno, "10–14" per più giorni consecutivi.
function daysLabel(days) {
  return days.length === 1 ? `${days[0]}` : `${days[0]}–${days[days.length - 1]}`;
}

async function loadConstraints() {
  const { year, month } = currentPeriod();
  // Il form non ha un suo mese: usa quello scelto nella tab Planning. Lo
  // mostriamo, così è chiaro a quale mese vanno ferie e riposi (v25.5).
  document.getElementById("constraint-period").textContent = t("constraint_period")
    .replace("{month}", I18N[LANG].months[month - 1]).replace("{year}", year);
  const rows = await api(`/constraints?year=${year}&month=${month}`);
  const el = document.getElementById("constraint-list");
  el.innerHTML = "";
  // raggruppa per dipendente+tipo per una vista più leggibile
  const grouped = {};
  rows.forEach(r => {
    const key = `${r.employee_id}__${r.type}`;
    grouped[key] = grouped[key] || { ids: [], days: [], type: r.type, employee_id: r.employee_id };
    grouped[key].ids.push(r.id);
    grouped[key].days.push(r.day);
  });
  // v25.17: una riga per ogni gruppo di giorni CONSECUTIVI. Prima la riga
  // mostrava solo "primo–ultimo giorno": i giorni 9-10 e 16-17 comparivano
  // come "(9–17)", cioè come 9 giorni di fila, anche se ne erano salvati 4.
  Object.values(grouped).forEach(g => {
    const pairs = g.days.map((day, i) => ({ day, id: g.ids[i] })).sort((a, b) => a.day - b.day);
    const runs = [];
    pairs.forEach(p => {
      const last = runs[runs.length - 1];
      if (last && p.day === last.days[last.days.length - 1] + 1) { last.days.push(p.day); last.ids.push(p.id); }
      else runs.push({ days: [p.day], ids: [p.id] });
    });
    runs.forEach(run => {
      const row = document.createElement("div");
      row.className = "constraint-row";
      row.innerHTML = `<span>${employeeName(g.employee_id)} — ${t("type_" + g.type) || g.type} (${daysLabel(run.days)})</span><span class="del">${icon("x")}</span>`;
      row.querySelector(".del").addEventListener("click", async () => {
        for (const id of run.ids) await api(`/constraints/${id}`, { method: "DELETE" });
        await loadConstraints();
        if (g.type === "recupero") await loadRecoveryBalances();
      });
      el.appendChild(row);
    });
  });
}

document.getElementById("constraint-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const { year, month } = currentPeriod();
  const payload = {
    year, month,
    day_from: parseInt(document.getElementById("c-day-from").value),
    day_to: parseInt(document.getElementById("c-day-to").value),
    employee_id: document.getElementById("c-employee").value,
    type: document.getElementById("c-type").value,
  };
  if (!payload.employee_id) return;
  // MODIFICA (v25.5): prima ogni errore qui veniva scartato in silenzio
  // (es. "Al giorno" rimasto a 1 dopo aver cambiato "Dal giorno"): il
  // vincolo non veniva aggiunto e non compariva nessun messaggio.
  const statusEl = document.getElementById("constraint-status");
  const showError = (msg) => { statusEl.textContent = msg; statusEl.className = "status-msg error"; };
  if (payload.day_to < payload.day_from) {
    showError(t("err_day_order"));
    return;
  }
  if (payload.type === "chef2") {   // v25.28: avviso, le regole non cambiano
    const nonWork = nonWorkingDays(year, month, payload.day_from, payload.day_to);
    if (nonWork.length && !await askConfirm(t("chef_nonwork_confirm").replace("{days}", nonWork.join(", ")))) return;
  }
  try {
    await api("/constraints", { method: "POST", body: JSON.stringify(payload) });
  } catch (e) {
    showError(e.message === "insufficient_recovery_balance"
      ? t("insufficient_recovery_balance")
      : t("err_generic").replace("{msg}", e.message));
    return;
  }
  // v25.17: il messaggio dice cosa è stato davvero aggiunto, così un
  // intervallo troppo largo si nota subito.
  const count = payload.day_to - payload.day_from + 1;
  const range = payload.day_from === payload.day_to ? `${payload.day_from}` : `${payload.day_from}–${payload.day_to}`;
  statusEl.textContent = t("constraint_added").replace("{what}",
    `${employeeName(payload.employee_id)} — ${t("type_" + payload.type)}, ${range} (${count} ${t("days_short")})`);
  statusEl.className = "status-msg ok";
  // il prossimo inserimento riparte da un solo giorno, non dall'intervallo di prima
  document.getElementById("c-day-to").value = document.getElementById("c-day-from").value;
  dayToTouched = false;
  await loadConstraints();
  if (payload.type === "recupero") await loadRecoveryBalances();
});

// "Al giorno" segue "Dal giorno" quando resterebbe indietro: il caso più
// comune (un solo giorno, o un intervallo che parte più avanti) non
// richiede più di correggere a mano anche il secondo campo.
// v25.17: "Al giorno" seguiva "Dal giorno" solo quando restava INDIETRO. Se
// prima avevi inserito il 20 e poi sceglievi il 5, "Al giorno" restava a 20
// e venivano salvati 16 giorni (5–20) invece di uno. Ora segue sempre, a meno
// che tu non l'abbia cambiato a mano per fare un intervallo.
let dayToTouched = false;
document.getElementById("c-day-to").addEventListener("input", () => { dayToTouched = true; });
function syncDayTo() {
  const from = document.getElementById("c-day-from");
  const to = document.getElementById("c-day-to");
  if (!dayToTouched || !to.value || parseInt(to.value) < parseInt(from.value)) to.value = from.value;
}
document.getElementById("c-day-from").addEventListener("change", syncDayTo);
document.getElementById("c-day-from").addEventListener("input", syncDayTo);

document.getElementById("btn-clear-constraints").addEventListener("click", async () => {
  const { year, month } = currentPeriod();
  if (!await askConfirm(t("btn_reset_constraints") + "?")) return;
  await api(`/constraints?year=${year}&month=${month}`, { method: "DELETE" });
  await loadConstraints();
  await loadRecoveryBalances();
});

// ---------------------------------------------------------------
// Bilancio giorni di recupero (cumulativo, su tutti i mesi) — earned da
// giorni di straordinario maturati e salvati, spent da vincoli
// "recupero" già inseriti. Vedi main.py: /api/recovery/balances.
// ---------------------------------------------------------------
function recoveryRowHtml(r) {
  const label = t("recovery_row_label")
    .replace("{name}", employeeName(r.employee_id))
    .replace("{balance}", r.balance)
    .replace("{earned}", r.earned)
    .replace("{spent}", r.spent);
  const cls = "recovery-row" + (r.balance < 0 ? " negative" : "");
  return `<div class="${cls}">${label}</div>`;
}

async function loadRecoveryBalances() {
  const rows = await api("/recovery/balances"); // [{employee_id, earned, spent, balance}]

  // Elenco completo (tab Ferie & Vincoli): chiunque abbia mai maturato
  // straordinario, anche se ormai a saldo zero (storico).
  const fullEl = document.getElementById("recovery-balance-list");
  const withHistory = rows.filter(r => r.earned > 0);
  fullEl.innerHTML = withHistory.length === 0
    ? `<div class="status-msg">${t("recovery_empty")}</div>`
    : withHistory.slice().sort((a, b) => b.balance - a.balance).map(recoveryRowHtml).join("");

  // Elenco "da scontare" (tab Planning): SOLO chi ha ancora un credito
  // residuo positivo — quello che serve controllare mese per mese prima
  // di considerare qualcuno "regolare". Richiesta utente 2026-09-25.
  const pendingEl = document.getElementById("recovery-pending-list");
  if (pendingEl) {
    const pending = rows.filter(r => r.balance > 0).sort((a, b) => b.balance - a.balance);
    pendingEl.innerHTML = pending.length === 0
      ? `<div class="status-msg">${t("recovery_pending_empty")}</div>`
      : pending.map(recoveryRowHtml).join("");
  }
}

// ---------------------------------------------------------------
// Storico Natale/Capodanno (v25.4) — chi ha lavorato le feste, anno per
// anno, per la rotazione. Vedi main.py: /api/holidays/history.
// ---------------------------------------------------------------
async function loadHolidayHistory() {
  const rows = await api("/holidays/history"); // [{id, year, employee_id, holiday, source}]
  const el = document.getElementById("holiday-history");
  if (rows.length === 0) {
    el.innerHTML = `<div class="status-msg">${t("holiday_empty")}</div>`;
    return;
  }
  const years = [...new Set(rows.map(r => r.year))].sort((a, b) => b - a);
  el.innerHTML = "";
  years.forEach(year => {
    const block = document.createElement("div");
    block.className = "holiday-year";
    block.innerHTML = `<div class="holiday-year-title">${year}</div>`;
    ["natale", "capodanno"].forEach(holiday => {
      const entries = rows
        .filter(r => r.year === year && r.holiday === holiday)
        .sort((a, b) => orderIndex(a.employee_id) - orderIndex(b.employee_id));
      if (entries.length === 0) return;
      const line = document.createElement("div");
      line.className = "holiday-line";
      line.innerHTML = `<span class="holiday-label">${t("holiday_" + holiday)}</span>`;
      entries.forEach(r => {
        const chip = document.createElement("span");
        chip.className = "holiday-chip" + (r.source === "manuale" ? " manual" : "");
        if (r.source === "manuale") chip.title = t("holiday_manual");
        const emp = EMPLOYEES.find(x => x.id === r.employee_id);
        chip.innerHTML = `${emp ? emp.last_name.toUpperCase() : r.employee_id}<span class="del">${icon("x")}</span>`;
        chip.querySelector(".del").addEventListener("click", async () => {
          await api(`/holidays/history/${r.id}`, { method: "DELETE" });
          await loadHolidayHistory();
        });
        line.appendChild(chip);
      });
      block.appendChild(line);
    });
    el.appendChild(block);
  });
}

// v25.33: weekend lavorati negli ultimi 12 mesi (dai planning salvati), per il
// mese scelto nella tab Planning. Lo stesso conto entra nel motore.
async function loadWeekendBalance() {
  const { year, month } = currentPeriod();
  const data = await api(`/weekends/balance?year=${year}&month=${month}`);
  const now = currentPeriod();
  if (now.year !== year || now.month !== month) return;  // mese cambiato nel frattempo
  const period = document.getElementById("wkb-period");
  const el = document.getElementById("wkb-list");
  if (data.months.length === 0) {
    period.textContent = t("wkb_empty").replace("{month}", monthLabel(year, month));
    el.innerHTML = "";
    return;
  }
  period.textContent = t("wkb_period").replace("{month}", monthLabel(year, month))
    .replace("{months}", data.months.map(m => monthLabel(m.year, m.month)).join(", "));
  const num = new Intl.NumberFormat(LANG === "FR" ? "fr-FR" : "it-IT",
    { maximumFractionDigits: 1, signDisplay: "exceptZero" });
  el.innerHTML = `<table class="cont-table"><thead><tr><th>${t("lbl_employee")}</th><th>${t("wkb_col_worked")}</th>
    <th>${t("wkb_col_free")}</th><th>${t("wkb_col_diff")}</th></tr></thead><tbody>`
    + data.rows.slice().sort((a, b) => b.excess - a.excess).map(r =>
      `<tr class="${r.excess >= 1 ? "cont-warn" : ""}"><td>${employeeName(r.employee_id)}</td><td>${r.worked}</td><td>${r.free}</td><td>${num.format(r.excess)}</td></tr>`).join("")
    + "</tbody></table>";
}

document.getElementById("holiday-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const payload = {
    year: parseInt(document.getElementById("h-year").value),
    employee_id: document.getElementById("h-employee").value,
    holiday: document.getElementById("h-holiday").value,
  };
  if (!payload.employee_id || !payload.year) return;
  await api("/holidays/history", { method: "POST", body: JSON.stringify(payload) });
  await loadHolidayHistory();
});

// ---------------------------------------------------------------
// Correzioni manuali attive per il mese — elenco e cancellazione.
// MODIFICA (2026-09-24): prima non esisteva alcun modo di rimuovere una
// correzione manuale una volta salvata: ogni "Genera planning" la
// riapplicava per sempre, anche da sessioni di test passate, facendo
// accumulare nel tempo sforamenti della quota mensile senza che l'utente
// avesse toccato nulla di recente. Ora le correzioni attive sono visibili
// e cancellabili, singolarmente o tutte insieme, come già avviene per i
// vincoli (ferie/malattia/riposo).
// ---------------------------------------------------------------
async function loadOverrides() {
  const { year, month } = currentPeriod();
  const rows = await api(`/planning/overrides?year=${year}&month=${month}`);
  const el = document.getElementById("override-list");
  el.innerHTML = "";
  rows
    .slice()
    .sort((a, b) => a.day - b.day)
    .forEach(o => {
      const row = document.createElement("div");
      row.className = "constraint-row";
      const label = t("override_row_label")
        .replace("{name}", employeeName(o.employee_id))
        .replace("{day}", o.day)
        .replace("{type}", t("type_" + o.assignment) || o.assignment);
      row.innerHTML = `<span>${label}</span><span class="del">${icon("x")}</span>`;
      row.querySelector(".del").addEventListener("click", async () => {
        await api(`/planning/override/${o.id}`, { method: "DELETE" });
        await loadOverrides();
      });
      el.appendChild(row);
    });
  return rows;
}

document.getElementById("btn-clear-overrides").addEventListener("click", async () => {
  const { year, month } = currentPeriod();
  if (!await askConfirm(t("btn_reset_overrides") + "?")) return;
  await api(`/planning/overrides?year=${year}&month=${month}`, { method: "DELETE" });
  await loadOverrides();
});

// ---------------------------------------------------------------
// Mese / Anno
// ---------------------------------------------------------------
function populateMonthYear() {
  const monthSel = document.getElementById("p-month");
  const prevMonth = monthSel.value;
  monthSel.innerHTML = I18N[LANG].months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join("");
  if (prevMonth) monthSel.value = prevMonth;

  const yearSel = document.getElementById("p-year");
  if (!yearSel.dataset.filled) {
    const now = new Date();
    for (let y = now.getFullYear(); y <= now.getFullYear() + 2; y++) {
      const opt = document.createElement("option");
      opt.value = y; opt.textContent = y;
      yearSel.appendChild(opt);
    }
    yearSel.dataset.filled = "1";
  }
}

document.getElementById("p-month").addEventListener("change", () => { loadConstraints(); loadOverrides(); loadWeekendBalance(); });
document.getElementById("p-year").addEventListener("change", () => { loadConstraints(); loadOverrides(); loadWeekendBalance(); });

// ---------------------------------------------------------------
// Generazione planning
// ---------------------------------------------------------------
// ---------------------------------------------------------------
// v25.27: mese precedente (ultimi giorni), saldo recuperi, storico feste.
// Il motore riceve gli ultimi giorni del mese prima per non creare doppioni di
// riposi o troppi giorni di lavoro a cavallo dei due mesi.
// ---------------------------------------------------------------
const CONT_KINDS = [["", ""], ["G", "giorno"], ["N", "notte"], ["R", "riposo"], ["F", "ferie"], ["M", "malattia"]];
let CONT_INFO = null;

function contSkipKey(year, month, section) { return `${section}:${year}-${month}`; }
function contSkipped(key) {
  try { return JSON.parse(localStorage.getItem("planning_cont_skip") || "[]").includes(key); } catch (e) { return false; }
}
function contRememberSkip(keys) {
  try {
    const cur = new Set(JSON.parse(localStorage.getItem("planning_cont_skip") || "[]"));
    keys.forEach(k => cur.add(k));
    localStorage.setItem("planning_cont_skip", JSON.stringify([...cur]));
  } catch (e) { /* senza memoria del browser si richiede di nuovo: nessun danno */ }
}

function contWorkers(year, month) {
  const cur = `${year}-${String(month).padStart(2, "0")}`;
  return EMPLOYEES.filter(e => !e.is_titular && e.new_from !== cur);
}

function contSelect(value) {
  return `<select class="cont-sel">${CONT_KINDS.map(([lab, v]) => `<option value="${v}"${v === value ? " selected" : ""}>${LANG === "FR" && lab === "G" ? "J" : LANG === "FR" && lab === "F" ? "C" : lab}</option>`).join("")}</select>`;
}

function contCheckRows() {
  document.querySelectorAll("#cont-tail-table tr[data-id]").forEach(tr => {
    const vals = [...tr.querySelectorAll("select")].map(s => s.value);
    let bad = false;
    for (let i = 0; i < vals.length - 1; i++) if (vals[i] === "notte" && vals[i + 1] === "giorno") bad = true;
    tr.classList.toggle("cont-warn", bad);
    tr.title = bad ? t("cont_row_warn") : "";
  });
}

// sections: "tail" | "recovery" | "history". Ritorna "saved" | "skipped" | "cancel".
function openContinuityModal(info, { year, month, sections, generating, years }) {
  return new Promise(async (resolve) => {
    const $ = id => document.getElementById(id);
    const overlay = $("continuity-overlay");
    const workers = contWorkers(year, month);
    const prevLabel = monthLabel(info.prev_year, info.prev_month);
    $("continuity-title").textContent = sections.length === 1 && sections[0] === "recovery"
      ? t("cont_title_recovery") : t("cont_title").replace("{m}", prevLabel);
    $("continuity-intro").textContent = sections.includes("tail")
      ? t("cont_intro_tail").replace("{m}", prevLabel)
      : (info.prev_saved ? t("cont_intro_saved").replace("{m}", prevLabel) : "");
    ["tail", "recovery", "history"].forEach(s => $("cont-" + s).classList.toggle("hidden", !sections.includes(s)));

    if (sections.includes("tail")) {
      const days = info.days;
      const head = `<tr><th></th>${days.map(d => `<th>${I18N[LANG].days_abbr[(new Date(info.prev_year, info.prev_month - 1, d).getDay() + 6) % 7]} ${d}</th>`).join("")}</tr>`;
      const all = `<tr class="cont-all"><td>${t("cont_all")}</td>${days.map(() => `<td>${contSelect("")}</td>`).join("")}</tr>`;
      const rows = workers.map(e => {
        const saved = (info.tail && info.tail[e.id]) || [];
        return `<tr data-id="${e.id}"><td>${e.last_name.toUpperCase()}</td>${days.map((d, i) => `<td>${contSelect(saved[i] || "")}</td>`).join("")}</tr>`;
      }).join("");
      $("cont-tail-table").innerHTML = head + all + rows;
    }
    if (sections.includes("recovery")) {
      let opening = {};
      try { opening = await api("/recovery/opening"); } catch (e) { /* si parte da zero */ }
      $("cont-recovery-list").innerHTML = workers.map(e =>
        `<label><span>${e.last_name.toUpperCase()}</span><input type="number" min="0" max="365" value="${opening[e.id] ?? 0}" data-id="${e.id}"></label>`).join("");
    }
    if (sections.includes("history")) {
      let rows = [];
      try { rows = await api("/holidays/history"); } catch (e) { /* si parte vuoti */ }
      $("cont-history-list").innerHTML = (years || []).map(y => ["natale", "capodanno"].map(h =>
        `<div class="cont-history-line"><span class="lbl">${t("holiday_" + h)} ${y}</span>${workers.map(e =>
          `<button type="button" class="cont-chip${rows.some(r => r.year === y && r.holiday === h && r.employee_id === e.id) ? " on" : ""}" data-y="${y}" data-h="${h}" data-id="${e.id}">${e.last_name.toUpperCase()}</button>`).join("")}</div>`).join("")).join("");
    }
    contCheckRows();
    $("cont-skip").classList.toggle("hidden", !generating);
    $("cont-save").querySelector("span").textContent = t(generating ? "cont_save_generate" : "cont_save_only");
    overlay.classList.remove("hidden");

    const done = (answer) => {
      overlay.classList.add("hidden");
      $("cont-cancel").removeEventListener("click", onCancel);
      $("cont-skip").removeEventListener("click", onSkip);
      $("cont-save").removeEventListener("click", onSave);
      $("cont-tail-table").removeEventListener("change", onChange);
      overlay.removeEventListener("click", onChip);
      document.removeEventListener("keydown", onKey);
      resolve(answer);
    };
    const onCancel = () => done("cancel");
    const onSkip = () => done("skipped");
    const onKey = (ev) => { if (ev.key === "Escape") done("cancel"); };
    const onChange = (ev) => {
      const tr = ev.target.closest("tr");
      if (tr && tr.classList.contains("cont-all") && ev.target.value) {
        const col = [...tr.querySelectorAll("select")].indexOf(ev.target);
        document.querySelectorAll("#cont-tail-table tr[data-id]").forEach(r => { r.querySelectorAll("select")[col].value = ev.target.value; });
        ev.target.value = "";
      }
      contCheckRows();
    };
    const onChip = (ev) => { const chip = ev.target.closest(".cont-chip"); if (chip) chip.classList.toggle("on"); };
    const onSave = async () => {
      try {
        if (sections.includes("tail")) {
          const shifts = {};
          document.querySelectorAll("#cont-tail-table tr[data-id]").forEach(tr => {
            const vals = [...tr.querySelectorAll("select")].map(s => s.value || null);
            if (vals.some(v => v)) shifts[tr.dataset.id] = vals;
          });
          await api(`/continuity/${year}/${month}`, { method: "PUT", body: JSON.stringify({ shifts }) });
        }
        if (sections.includes("recovery")) {
          const values = {};
          document.querySelectorAll("#cont-recovery-list input").forEach(i => { values[i.dataset.id] = Math.max(0, parseInt(i.value) || 0); });
          await api("/recovery/opening", { method: "PUT", body: JSON.stringify({ values }) });
        }
        if (sections.includes("history")) {
          for (const y of (years || [])) {
            const pick = (h) => [...document.querySelectorAll(`.cont-chip.on[data-y="${y}"][data-h="${h}"]`)].map(c => c.dataset.id);
            await api(`/holidays/history/year/${y}`, { method: "PUT", body: JSON.stringify({ natale: pick("natale"), capodanno: pick("capodanno") }) });
          }
        }
        done("saved");
      } catch (e) {
        $("continuity-intro").textContent = t("err_generic").replace("{msg}", e.message);
      }
    };
    $("cont-cancel").addEventListener("click", onCancel);
    $("cont-skip").addEventListener("click", onSkip);
    $("cont-save").addEventListener("click", onSave);
    $("cont-tail-table").addEventListener("change", onChange);
    overlay.addEventListener("click", onChip);
    document.addEventListener("keydown", onKey);
  });
}

// Prima di generare: se manca il mese precedente (o saldo recuperi / storico feste) lo chiede.
// Ritorna "ok" | "saved" | "skipped" | "cancel".
async function ensureContinuity(year, month) {
  let info;
  try { info = await api(`/continuity/${year}/${month}`); } catch (e) { CONT_INFO = null; return "ok"; }
  CONT_INFO = info;
  const sections = [];
  if (info.needs_tail && !contSkipped(contSkipKey(year, month, "tail"))) sections.push("tail");
  if (info.recovery_missing && !contSkipped("recovery:all")) sections.push("recovery");
  if (info.history_years.length && !contSkipped(contSkipKey(year, month, "history"))) sections.push("history");
  if (!sections.length) return "ok";
  const res = await openContinuityModal(info, { year, month, sections, generating: true, years: info.history_years });
  if (res === "skipped") contRememberSkip(sections.map(s => s === "recovery" ? "recovery:all" : contSkipKey(year, month, s)));
  if (res === "saved") {
    CONT_INFO = await api(`/continuity/${year}/${month}`).catch(() => info);
    await loadRecoveryBalances(); await loadHolidayHistory();
  }
  return res;
}

document.getElementById("btn-continuity").addEventListener("click", async () => {
  const { year, month } = currentPeriod();
  const info = await api(`/continuity/${year}/${month}`);
  const sections = info.prev_saved ? ["recovery"] : ["tail", "recovery"];
  const years = month === 12 ? [year - 1, year - 2, year - 3] : month === 1 ? [year - 1] : [];
  if (years.length) sections.push("history");
  const res = await openContinuityModal(info, { year, month, sections, generating: false, years });
  if (res === "saved") { await loadRecoveryBalances(); await loadHolidayHistory(); }
});

document.getElementById("btn-recovery-opening").addEventListener("click", async () => {
  const { year, month } = currentPeriod();
  const info = await api(`/continuity/${year}/${month}`);
  const res = await openContinuityModal(info, { year, month, sections: ["recovery"], generating: false, years: [] });
  if (res === "saved") await loadRecoveryBalances();
});

document.getElementById("btn-generate").addEventListener("click", async () => {
  // Una nuova generazione "pulita" parte sempre senza straordinario: la
  // selezione precedente (se c'era) riguardava un tentativo passato.
  OVERTIME_SELECTION = { ids: [], maxExtra: 0 };
  hideOvertimePanel();
  await doGenerate();
});

async function doGenerate() {
  const { year, month } = currentPeriod();
  if (await ensureContinuity(year, month) === "cancel") return false;   // v25.27
  const chef_present = true;   // v25.29: il capo c'è sempre, tranne ferie/malattia (allora lo sostituisce qualcuno)
  const statusEl = document.getElementById("planning-status");
  statusEl.textContent = "…";
  statusEl.className = "status-msg";
  document.getElementById("save-status").textContent = "";
  exitSavedView(); // una nuova generazione abbandona sempre la vista storica
  try {
    LAST_RESULT = await api("/planning/generate", {
      method: "POST",
      body: JSON.stringify({
        year, month, chef_present,
        overtime_employee_ids: OVERTIME_SELECTION.ids,
        overtime_max_extra: OVERTIME_SELECTION.maxExtra,
        chef_substitute_ids: chefSubIds(),
      }),
    });
    LAST_RESULT.chef_present = chef_present;  // serve al salvataggio (v25.20)
    const otCount = Object.keys(LAST_RESULT.overtime_days || {}).length;
    statusEl.textContent = otCount > 0 ? t("overtime_used_ok").replace("{n}", otCount) : t("generated_ok");
    if (LAST_RESULT.relaxed_block3) statusEl.textContent += " " + t("relaxed_note");
    if (LAST_RESULT.relaxed_night4) statusEl.textContent += " " + t("relaxed_night4_note");
    if (LAST_RESULT.jolly_relaxed) statusEl.textContent += " " + t("jolly_relaxed_note");
    if (LAST_RESULT.overrides_count) statusEl.textContent += " " + t("overrides_note").replace("{n}", LAST_RESULT.overrides_count);
    const subsByPerson = {};
    Object.entries(LAST_RESULT.chef_subs || {}).forEach(([d, id]) => { (subsByPerson[id] ||= []).push(parseInt(d)); });
    const subList = Object.entries(subsByPerson).map(([id, ds]) => `${employeeName(id)} (${ds.sort((a, b) => a - b).join(", ")})`);
    if (subList.length) statusEl.textContent += " " + t("chef_sub_note").replace("{list}", subList.join(" · "));
    if ((LAST_RESULT.chef_uncovered || []).length) statusEl.textContent += " " + t("chef_uncovered_note").replace("{days}", LAST_RESULT.chef_uncovered.join(", "));
    if (LAST_RESULT.tail_dropped) statusEl.textContent += " " + t("tail_dropped_note");
    else if (LAST_RESULT.tail_used && LAST_RESULT.tail_level > 0) statusEl.textContent += " " + t("tail_partial_note");
    else if (LAST_RESULT.tail_used) statusEl.textContent += " " + t("tail_used_note").replace("{src}", t(LAST_RESULT.tail_source === "salvato" ? "tail_src_saved" : "tail_src_manual"));
    else if (CONT_INFO && !CONT_INFO.prev_saved) statusEl.textContent += " " + t("tail_none_note");
    Object.entries(LAST_RESULT.trainees || {}).forEach(([id, tr]) => {
      statusEl.textContent += " " + t("trainee_note").replace("{name}", employeeName(id)).replace("{k}", tr.with_team).replace("{n}", tr.shifts);
    });
    if (LAST_RESULT.ssiap_skipped) statusEl.textContent += " " + t("ssiap_skipped_note");
    else if (LAST_RESULT.ssiap_overlaps > 0) statusEl.textContent += " " + t("ssiap_overlap_note").replace("{n}", LAST_RESULT.ssiap_overlaps);
    statusEl.className = "status-msg ok";
    hideOvertimePanel();
    populateHighlightSelect();
    populateCorrectionDaySelect();
    renderPlanningTable();
    renderCounts();
    await loadOverrides();
    await checkMonthBoundary();
    await loadRecoveryBalances();
    return true;
  } catch (e) {
    // v25.36: finestra con il motivo; sotto il pulsante resta un messaggio breve per riaprirla.
    const noSolution = e.message === "no_solution";
    LAST_FAILURE = { year, month, detail: e.detail, technical: noSolution ? null : (e.message || "?") };
    statusEl.textContent = (!noSolution ? t("fail_error_title")
      : OVERTIME_SELECTION.ids.length > 0 ? t("overtime_still_no_solution")
      : t("fail_title").replace("{month}", monthLabel(year, month))) + " ";
    statusEl.className = "status-msg error";
    const see = document.createElement("button");
    see.type = "button"; see.className = "btn ghost fail-see"; see.textContent = t("fail_see");
    see.addEventListener("click", openFailure);
    statusEl.appendChild(see);
    if (noSolution) showOvertimePanel();
    openFailure();
    return false;
  }
}

// ---------------------------------------------------------------
// v25.36: finestra che spiega perché il planning non esce e come correggerlo.
// I motivi arrivano dal server (backend/explain.py); qui solo i testi.
// ---------------------------------------------------------------
let LAST_FAILURE = null;   // {year, month, detail} oppure {year, month, technical}

function failDay(d) {
  const dt = new Date(LAST_FAILURE.year, LAST_FAILURE.month - 1, d);
  return `${I18N[LANG].days_abbr[(dt.getDay() + 6) % 7]} ${d}`;
}
function failEntry(x, withName) {
  const manual = x.override_id ? ` (${t("fail_manual")})` : "";
  return `${withName ? employeeName(x.employee_id) + ", " : ""}${t("type_" + x.type)} ${failDay(x.day)}${manual}`;
}
function failRule(r, p) {
  const [n1, n2] = p.nights || [], [g1, g2] = p.days_range || [];
  return t("rule_" + r).replace("{target}", p.target).replace("{n1}", n1).replace("{n2}", n2)
    .replace("{g1}", g1).replace("{g2}", g2).replace("{wd}", p.weekday_min);
}

function renderFailure() {
  const { detail, technical } = LAST_FAILURE;
  const body = document.getElementById("fail-body");
  body.replaceChildren();
  const add = (parent, tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    parent.appendChild(el);
    return el;
  };
  const list = (parent, items) => { const ul = add(parent, "ul"); items.forEach(i => add(ul, "li", i)); };
  document.getElementById("fail-title").textContent = technical ? t("fail_error_title")
    : t("fail_title").replace("{month}", monthLabel(LAST_FAILURE.year, LAST_FAILURE.month));
  if (technical) {
    add(body, "p", t("fail_error"));
    add(body, "p", technical, "fail-tech");
    return;
  }
  const problems = detail.problems || [];
  const fixRow = (parent, entries, fix) => {
    const row = add(parent, "div", "", "fail-fix");
    const txt = add(row, "span", t("fail_fix").replace("{list}", entries.map(x => failEntry(x, false)).join(" + ")));
    if (problems.length < 2 && fix && fix.verified !== undefined) {
      add(txt, "small", fix.verified ? t("fail_fix_ok") : t("fail_fix_no"), fix.verified ? "ok" : "");
    }
    add(row, "button", t("fail_fix_go"), "btn primary").addEventListener("click", () => removeAndRetry(entries));
  };
  problems.forEach(p => {
    const box = add(body, "section", "", "fail-problem");
    if (p.kind === "person") {
      add(box, "h3", employeeName(p.employee_id));
      if (p.entries.length) {
        add(box, "p", t(p.entries.length > 1 ? "fail_together" : "fail_single"));
        list(box, p.entries.map(x => failEntry(x, false)));
      } else add(box, "p", t("fail_absences"));
      if (p.absences.length) {
        add(box, "p", t("fail_near").replace("{list}", p.absences.map(a =>
          `${t("type_" + a.type)} ${a.from === a.to ? a.from : a.from + "–" + a.to}`).join(", ")));
      }
      add(box, "h4", t("fail_why"));
      list(box, (p.rules.length ? p.rules : ["none"]).map(r => failRule(r, p)));
    } else if (p.kind === "team_short") {
      add(box, "p", t("fail_team").replace("{n}", p.shifts).replace("{k}", p.needed));
    } else {
      const short = p.kind === "day_short";
      add(box, "p", t(short ? "fail_day_short" : "fail_day_many").replace("{day}", failDay(p.day))
        .replace("{shift}", t("type_" + p.shift)).replace("{n}", short ? p.available : p.forced)
        .replace("{k}", short ? p.needed : p.max));
      list(box, p.people.map(x => `${employeeName(x.employee_id)} (${t("type_" + x.type)})`));
    }
    add(box, "h4", t("fail_how"));
    if (p.fixes.length) {
      p.fixes.forEach(f => {
        if (p.kind === "person") fixRow(box, f.entries, f);
        else {
          const row = add(box, "div", "", "fail-fix");
          add(row, "span", failEntry(f.entries[0], true));
          add(row, "button", t("fail_fix_go"), "btn primary").addEventListener("click", () => removeAndRetry(f.entries));
        }
      });
    } else if (p.kind === "person") add(box, "p", t(p.entries.length ? "fail_fix_none" : "fail_fix_absence"));
    else if (p.kind === "team_short") add(box, "p", t("fail_team_fix"));
    else add(box, "p", t(p.kind === "day_many" ? "fail_day_remove" : "fail_day_absences").replace("{n}", p.remove));
  });
  if (problems.length) return;

  // Nessuna causa precisa: diagnosi per categorie del motore, tempo scaduto o giorni più stretti
  const box = add(body, "section", "", "fail-problem");
  const findings = detail.diagnosis || [];
  if (detail.timed_out) add(box, "p", t("fail_timeout"));
  else if (findings.length) {
    add(box, "p", t("diag_intro"));
    list(box, diagnosisLines(findings));
    const culprits = findings.flatMap(f => f.culprits || []).filter(c => c.constraint_id || c.override_id);
    if (culprits.length) add(box, "h4", t("fail_how"));
    culprits.slice(0, 6).forEach(c => {
      const row = add(box, "div", "", "fail-fix");
      add(row, "span", failEntry(c, true));
      add(row, "button", t("fail_fix_go"), "btn primary").addEventListener("click", () => removeAndRetry([c]));
    });
  } else add(box, "p", t("fail_unknown"));
  if ((detail.tight || []).length) {
    add(box, "p", t("fail_tight").replace("{list}", detail.tight.map(x =>
      t("fail_tight_day").replace("{day}", failDay(x.day)).replace("{n}", x.available)).join(", ")));
  }
}

function openFailure() {
  renderFailure();
  document.getElementById("fail-overlay").classList.remove("hidden");
  document.querySelector("#fail-overlay .continuity-box").scrollTop = 0;
  document.getElementById("fail-close").focus({ preventScroll: true });
}
function closeFailure() { document.getElementById("fail-overlay").classList.add("hidden"); }

// Toglie i giorni indicati (vincolo e/o correzione a mano) e rilancia il calcolo.
async function removeAndRetry(entries) {
  const what = entries.map(x => failEntry(x, true)).join(" + ");
  document.querySelectorAll("#fail-overlay button").forEach(b => { b.disabled = true; });
  try {
    for (const x of entries) {
      if (x.override_id) await api(`/planning/override/${x.override_id}`, { method: "DELETE" });
      if (x.constraint_id) await api(`/constraints/${x.constraint_id}`, { method: "DELETE" });
    }
    await loadConstraints();
    await loadOverrides();
    await loadRecoveryBalances();
  } catch (e) {
    LAST_FAILURE = { year: LAST_FAILURE.year, month: LAST_FAILURE.month, technical: e.message };
    renderFailure();
    return;
  } finally {
    document.querySelectorAll("#fail-overlay button").forEach(b => { b.disabled = false; });
  }
  closeFailure();
  await doGenerate();
  const statusEl = document.getElementById("planning-status");
  statusEl.prepend(t("fail_removed").replace("{list}", what) + " ");
}

document.getElementById("fail-close").addEventListener("click", closeFailure);
document.getElementById("fail-retry").addEventListener("click", () => { closeFailure(); doGenerate(); });
document.getElementById("fail-goto").addEventListener("click", () => {
  closeFailure();
  document.querySelector('.tab[data-tab="vincoli"]').click();
});
document.addEventListener("keydown", ev => { if (ev.key === "Escape") closeFailure(); });

// Traduce la diagnosi strutturata restituita dal backend quando la
// generazione fallisce (vedi engine.py ShiftEngine._diagnose e main.py
// _generate_full) in una spiegazione leggibile, invece del solo
// "Nessuna soluzione trovata" — richiesta utente 2026-09-25.
function formatDiagnosis(diagnosis) {
  const lines = diagnosisLines(diagnosis || []);
  if (lines.length === 0) return "";
  return "\n" + t("diag_intro") + "\n" + lines.map(l => "• " + l).join("\n");
}

function diagnosisLines(diagnosis) {
  const lines = [];
  diagnosis.forEach(finding => {
    if (finding.culprits && finding.culprits.length > 0) {
      finding.culprits.forEach(c => {
        lines.push(t("diag_" + finding.type)
          .replace("{name}", employeeName(c.employee_id))
          .replace("{day}", c.day));
      });
    } else {
      lines.push(t("diag_category_" + finding.type));
    }
  });
  return lines;
}

// ---------------------------------------------------------------
// Pannello straordinario: mostrato quando la generazione fallisce, per
// permettere di rendere disponibili uno o più dipendenti oltre la quota
// mensile (vedi engine.py, meccanismo "straordinario").
// ---------------------------------------------------------------
function populateOvertimeEmpList() {
  const el = document.getElementById("overtime-emp-list");
  el.innerHTML = EMPLOYEES.filter(e => !e.is_titular).map(e => `
    <label class="chip">
      <input type="checkbox" class="overtime-check" value="${e.id}" ${OVERTIME_SELECTION.ids.includes(e.id) ? "checked" : ""}>
      <span>${e.last_name.toUpperCase()}</span>
    </label>
  `).join("");
}

function showOvertimePanel() {
  populateOvertimeEmpList();
  document.getElementById("overtime-max-extra").value = OVERTIME_SELECTION.maxExtra || 2;
  document.getElementById("overtime-panel").classList.remove("hidden");
}

function hideOvertimePanel() {
  document.getElementById("overtime-panel").classList.add("hidden");
}

document.getElementById("btn-overtime-regenerate").addEventListener("click", async () => {
  const ids = Array.from(document.querySelectorAll(".overtime-check:checked")).map(c => c.value);
  const maxExtra = parseInt(document.getElementById("overtime-max-extra").value) || 0;
  if (ids.length === 0 || maxExtra <= 0) return;
  OVERTIME_SELECTION = { ids, maxExtra };
  await doGenerate();
});

function populateHighlightSelect() {
  const sel = document.getElementById("p-highlight");
  sel.innerHTML = `<option value="">${t("opt_none")}</option>` +
    EMPLOYEES.map(e => `<option value="${e.id}">${e.last_name.toUpperCase()}</option>`).join("");
}
document.getElementById("p-highlight").addEventListener("change", renderPlanningTable);

function populateCorrectionDaySelect() {
  if (!LAST_RESULT) return;
  const sel = document.getElementById("corr-day");
  sel.innerHTML = "";
  for (let d = 1; d <= LAST_RESULT.num_days; d++) {
    const opt = document.createElement("option");
    opt.value = d; opt.textContent = d;
    sel.appendChild(opt);
  }
}

function renderPlanningTable() {
  if (!LAST_RESULT) return;
  const wrap = document.getElementById("planning-table-wrap");
  const highlight = document.getElementById("p-highlight").value;
  const daysAbbr = I18N[LANG].days_abbr;

  let html = `<table class="planning"><thead><tr>
    <th>${t("col_day")}</th><th>${t("col_date")}</th>
    <th>${t("col_giorno")}</th><th>${t("col_notte")}</th><th>${t("col_riposo")}</th>
    <th>${t("col_chef")}</th><th>${t("col_ferie")}</th><th>${t("col_malattia")}</th>
  </tr></thead><tbody>`;

  // v25.8: variazioni di un mese salvato — assenti segnati, turni scoperti.
  const varAbsent = new Set();
  const varMoved = new Set();
  const uncoveredByDay = {};
  if (VIEWING_SAVED) {
    (LAST_RESULT.variations || []).forEach(v => {
      if (v.kind === "assenza") varAbsent.add(`${v.day}|${v.employee_id}`);
      if (v.kind === "spostamento") varMoved.add(`${v.day}|${v.employee_id}`);  // v25.33
    });
    (LAST_RESULT.uncovered || []).forEach(u => { (uncoveredByDay[u.day] ||= []).push(u); });
  }

  for (let d = 1; d <= LAST_RESULT.num_days; d++) {
    const dt = new Date(LAST_RESULT.year, LAST_RESULT.month - 1, d);
    const weekday = (dt.getDay() + 6) % 7; // 0 = lunedì
    const isWeekend = weekday >= 5;
    const rd = LAST_RESULT.days[d];
    const otToday = overtimeIdsForDay(d);

    const fmt = (ids) => (ids || [])
      .slice().sort((a, b) => orderIndex(a) - orderIndex(b))
      .map(id => {
        let s = shortName(id);
        if (isTrainee(id)) s = `<span class="trainee-name" title="${t("new_badge").replace("{m}", LAST_RESULT.year + "-" + String(LAST_RESULT.month).padStart(2, "0"))}">${s}</span>`;
        if (highlight && s === shortName(highlight)) s = `<mark class="hl">${s}</mark>`;
        if (otToday.has(id)) s = `<span class="ot-name" title="${t("overtime_panel_title")}">${s}</span>`;
        if (varAbsent.has(`${d}|${id}`)) s = `<span class="var-abs" title="${t("var_title")}">${s}</span>`;
        if (varMoved.has(`${d}|${id}`)) s = `<span class="var-moved" title="${t("move_title")}">${s}</span>`;
        if (isBoss(id)) s = `<span class="boss-name" title="${t("boss_name")}">${s}</span>`;
        return s;
      })
      // v25.31: <wbr> = in stampa si va a capo dopo una virgola, mai a metà di una sigla
      // (a schermo non cambia nulla: le celle non vanno a capo).
      .join(",<wbr>");
    const holes = (shift) => (uncoveredByDay[d] || []).filter(u => u.shift === shift)
      .map(u => ` <span class="uncovered-badge" title="${shortName(u.employee_id)}">${t("var_uncovered_badge")}</span>`).join("");

    const chefName = rd.chef ? shortName(rd.chef) : "";

    html += `<tr class="${isWeekend ? "weekend" : ""}">
      <td>${daysAbbr[weekday]}</td><td>${d}</td>
      <td class="col-giorno">${fmt((rd.giorno || []).filter(id => id !== rd.chef))}${holes("giorno")}</td>
      <td class="col-notte">${fmt(rd.notte)}${holes("notte")}</td>
      <td class="col-riposo">${fmt(rd.riposo)}</td>
      <td class="col-chef">${chefName}</td>
      <td class="col-ferie">${fmt(rd.ferie)}</td>
      <td class="col-malattia">${fmt(rd.malattia)}</td>
    </tr>`;
  }
  html += "</tbody></table>";
  wrap.innerHTML = html;
}

// Set di employee_id in straordinario per un dato giorno, da
// LAST_RESULT.overtime_days = {employee_id: [giorni]}.
function overtimeIdsForDay(day) {
  const out = new Set();
  const od = LAST_RESULT.overtime_days || {};
  Object.keys(od).forEach(eid => { if (od[eid].includes(day)) out.add(eid); });
  return out;
}

function shortName(id) {
  if (isBoss(id)) return "BOSS";
  const e = EMPLOYEES.find(x => x.id === id);
  if (!e) return "??";
  // short_code arriva dal backend (main.py._compute_short_codes): di
  // norma 2 lettere, allungata solo per chi altrimenti collide con un
  // collega (es. BERTRAND/BEJAOUI -> "BER"/"BEJ") — unica fonte di
  // verità, stessa sigla usata anche nell'export Excel/stampa.
  return e.short_code || e.last_name.slice(0, 2).toUpperCase();
}

function renderCounts() {
  if (!LAST_RESULT) return;
  const el = document.getElementById("counts-list");
  el.innerHTML = "";
  const counts = {};
  EMPLOYEES.forEach(e => counts[e.id] = { work: 0, night: 0, rest: 0 });
  for (let d = 1; d <= LAST_RESULT.num_days; d++) {
    LAST_RESULT.days[d].giorno.forEach(id => { counts[id] && counts[id].work++; });
    LAST_RESULT.days[d].notte.forEach(id => { counts[id] && (counts[id].work++, counts[id].night++); });
    LAST_RESULT.days[d].riposo.forEach(id => { counts[id] && counts[id].rest++; });
  }
  const weekends = weekendCounts();
  // v25.29: giorni passati a fare il capo (il sostituto compare solo nella colonna Capo)
  const chefDays = {};
  EMPLOYEES.filter(e => !e.is_titular).forEach(e => chefDays[e.id] = 0);
  for (let d = 1; d <= LAST_RESULT.num_days; d++) { const c = LAST_RESULT.days[d].chef; if (c in chefDays) chefDays[c]++; }
  // v25.23: Giornate dal lunedì al venerdì (regola: almeno 4 per ciascuno)
  const weekdayDays = {};
  EMPLOYEES.forEach(e => weekdayDays[e.id] = 0);
  for (let d = 1; d <= LAST_RESULT.num_days; d++) {
    const dow = new Date(LAST_RESULT.year, LAST_RESULT.month - 1, d).getDay();
    if (dow === 0 || dow === 6) continue;
    LAST_RESULT.days[d].giorno.forEach(id => { if (id in weekdayDays) weekdayDays[id]++; });
  }
  EMPLOYEES.forEach(e => {
    const target = LAST_RESULT.targets[e.id] ?? 0;
    // Giorni di riposo dovuti nel mese (formula "Sacri 15" pro-rata, esclusi
    // ferie/malattia): varia se il dipendente ha assenze nel mese.
    const restDue = (LAST_RESULT.riposi_dovuti && LAST_RESULT.riposi_dovuti[e.id]) ?? 0;
    if (target === 0 && counts[e.id].work === 0) return;
    const c = counts[e.id];
    const otDays = (LAST_RESULT.overtime_days && LAST_RESULT.overtime_days[e.id]) || [];
    // Con lo straordinario il target di LAVORO viene superato
    // "legittimamente" — e ogni giorno extra lavorato è, per costruzione,
    // un giorno che altrimenti sarebbe stato di riposo (lavoro + riposo +
    // ferie + malattia = giorni del mese, sempre). Quindi anche la quota
    // di RIPOSO attesa va scontata degli stessi giorni, altrimenti il
    // riepilogo segnala come "fuori quota" un dipendente che in realtà è
    // perfettamente in linea (bug corretto il 2026-09-25).
    const expectedWork = target + otDays.length;
    const expectedRest = restDue - otDays.length;
    const ok = c.work === expectedWork && c.rest === expectedRest;
    const row = document.createElement("div");
    row.className = "count-row " + (ok ? "ok" : "warn");
    const otBadge = otDays.length > 0 ? `<span class="ot-badge">+${otDays.length}</span>` : "";
    // Weekend (v25.7): lavorato = Giornata o Notte di sabato O domenica;
    // libero = riposo entrambi i giorni. I weekend con ferie/malattia e
    // nessun turno non contano, e chi ha assenze nel mese ("jolly" nel
    // motore) non riceve l'avviso: per lui il motore non cerca i 2 weekend.
    const wk = weekends[e.id] || { worked: 0, free: 0, absent: false };
    const wkGoal = e.pref_weekend ? 3 : 2;  // v25.15
    const wkWarn = !wk.absent && weekends.total >= wkGoal && wk.free < wkGoal;
    const wkFigures = `<span class="wk${wkWarn ? " wk-warn" : ""}" title="${t("wk_hint")}">${t("lbl_wk")} ${wk.worked} ${t("lbl_wk_worked")} / ${wk.free} ${t("lbl_wk_free")}</span>`;
    // Stessa formula del motore: 4 (o in proporzione ai giorni lavorati se ci sono assenze).
    const wdMin = Math.min(wk.absent ? Math.floor(4 * target / 15) : 4, target);
    const wd = weekdayDays[e.id] || 0;
    const wdFigures = `<span class="wk${wd < wdMin ? " wk-warn" : ""}" title="${t("wd_hint")}">${t("lbl_wd")} ${wd} (min ${wdMin})</span>`;
    row.innerHTML = `<span class="label">${icon(ok ? "check-circle" : "warning")}${e.last_name.toUpperCase()}</span><span class="figures">${c.work}/${target}${otBadge}${t("lbl_work_short")} (${c.night} ${t("lbl_nights")}) — ${c.rest}/${restDue}${t("lbl_rest_short")}${wkFigures}${wdFigures}${chefDays[e.id] ? `<span class="wk">${t("lbl_chef_days")} ${chefDays[e.id]}</span>` : ""}</span>`;
    el.appendChild(row);
  });
}

// Conta i weekend COMPLETI del mese (sabato e domenica entrambi nel mese,
// come fa il motore): {employee_id: {worked, free, absent}, total}.
function weekendCounts() {
  const out = { total: 0 };
  EMPLOYEES.forEach(e => out[e.id] = { worked: 0, free: 0, absent: false });
  const days = LAST_RESULT.days;
  const has = (d, kind, id) => (days[d][kind] || []).includes(id);
  for (let d = 1; d < LAST_RESULT.num_days; d++) {
    const dt = new Date(LAST_RESULT.year, LAST_RESULT.month - 1, d);
    if (dt.getDay() !== 6) continue; // 6 = sabato
    out.total++;
    EMPLOYEES.forEach(e => {
      const w = (x) => has(x, "giorno", e.id) || has(x, "notte", e.id);
      if (w(d) || w(d + 1)) out[e.id].worked++;
      else if (has(d, "riposo", e.id) && has(d + 1, "riposo", e.id)) out[e.id].free++;
    });
  }
  // Chi ha ferie o malattia nel mese: niente avviso (vedi renderCounts).
  for (let d = 1; d <= LAST_RESULT.num_days; d++) {
    ["ferie", "malattia"].forEach(k => (days[d][k] || []).forEach(id => { if (out[id]) out[id].absent = true; }));
  }
  return out;
}

// ---------------------------------------------------------------
// Salvataggio planning e archivio mesi salvati
// ---------------------------------------------------------------

function monthLabel(year, month) {
  return `${I18N[LANG].months[month - 1]} ${year}`;
}

function formatSavedAt(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleString(LANG === "IT" ? "it-IT" : "fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

async function loadSavedList() {
  const rows = await api("/planning/saved"); // [{year, month, num_days, chef_present, saved_at}]
  const sel = document.getElementById("saved-select");
  const emptyEl = document.getElementById("saved-empty");
  const chosen = sel.value;
  sel.innerHTML = rows.map(r =>
    `<option value="${r.year}-${r.month}">${monthLabel(r.year, r.month)} — ${formatSavedAt(r.saved_at)}</option>`
  ).join("");
  // v25.33: proposto il mese in corso (se salvato); poi resta la scelta fatta.
  const today = new Date();
  const wanted = chosen || `${today.getFullYear()}-${today.getMonth() + 1}`;
  if (rows.some(r => `${r.year}-${r.month}` === wanted)) sel.value = wanted;
  emptyEl.style.display = rows.length ? "none" : "";
  sel.style.display = rows.length ? "" : "none";
  document.getElementById("btn-view-saved").disabled = rows.length === 0;
  document.getElementById("btn-delete-saved").disabled = rows.length === 0;
  return rows;
}

document.getElementById("btn-save-planning").addEventListener("click", async () => {
  if (!LAST_RESULT || VIEWING_SAVED) return;
  // v25.20: si salva il planning mostrato (mese e "capo presente" compresi), non
  // quello del menu mese/anno, che potrebbe essere stato cambiato dopo.
  const { year, month } = LAST_RESULT;
  const chef_present = LAST_RESULT.chef_present ?? true;
  const saveStatus = document.getElementById("save-status");
  saveStatus.textContent = "…";
  saveStatus.className = "status-msg";

  async function doSave(confirmOverwrite) {
    return api("/planning/save", {
      method: "POST",
      body: JSON.stringify({
        year, month, chef_present, confirm_overwrite: confirmOverwrite,
        plan: {
          days: LAST_RESULT.days,
          targets: LAST_RESULT.targets,
          night_targets: LAST_RESULT.night_targets,
          riposi_dovuti: LAST_RESULT.riposi_dovuti,
          overtime_days: LAST_RESULT.overtime_days || {},
        },
      }),
    });
  }

  try {
    try {
      await doSave(false);
    } catch (e) {
      if (e.message === "already_saved") {
        if (!await askConfirm(t("confirm_overwrite_saved"))) {
          saveStatus.textContent = "";
          return;
        }
        await doSave(true);
      } else {
        throw e;
      }
    }
    saveStatus.textContent = t("planning_saved_ok");
    saveStatus.className = "status-msg ok";
    await loadSavedList();
    // Il salvataggio azzera lato server le correzioni manuali del mese
    // (sono ormai congelate nello snapshot): aggiorna anche qui l'elenco,
    // che risulterà vuoto.
    await loadOverrides();
    // Il salvataggio ricalcola anche il bilancio giorni di recupero
    // (nuovi crediti da eventuale straordinario in questo mese).
    await loadRecoveryBalances();
    // Dicembre e gennaio aggiornano lo storico Natale/Capodanno (v25.4).
    await loadHolidayHistory();
    await loadWeekendBalance();
  } catch (e) {
    if (e.message === "has_variations") {
      saveStatus.textContent = t("err_has_variations");
      saveStatus.className = "status-msg error";
      return;
    }
    saveStatus.textContent = t("planning_save_error") + formatDiagnosis(e.detail && e.detail.diagnosis);
    saveStatus.className = "status-msg error";
  }
});

function setViewingSaved(on) {
  VIEWING_SAVED = on;
  document.getElementById("view-saved-banner").classList.toggle("hidden", !on);
  // In sola lettura: niente correzioni, salvataggi o export su uno storico.
  document.querySelectorAll("#correction-form input, #correction-form select, #correction-form button")
    .forEach(el => { el.disabled = on; });
  document.getElementById("btn-save-planning").disabled = on;
  // v25.8: l'export di un mese salvato usa lo snapshot + variazioni.
  document.getElementById("btn-export").disabled = false;
  document.getElementById("btn-clear-overrides").disabled = on;
  document.getElementById("variations-card").classList.toggle("hidden", !on);
}

document.getElementById("btn-view-saved").addEventListener("click", async () => {
  const sel = document.getElementById("saved-select");
  if (!sel.value) return;
  const [y, m] = sel.value.split("-").map(Number);
  try {
    const saved = await api(`/planning/saved/${y}/${m}`);
    if (!VIEWING_SAVED) LIVE_RESULT_BACKUP = LAST_RESULT;
    LAST_RESULT = saved;
    setViewingSaved(true);
    populateHighlightSelect();
    renderPlanningTable();
    renderCounts();
    resetVariationForm();
    renderVariations();
    document.getElementById("boundary-warnings").classList.add("hidden");
  } catch (e) {
    // nessun planning salvato per quel mese (non dovrebbe accadere, la
    // select è popolata solo con mesi effettivamente salvati)
  }
});

// v25.14: elimina un planning salvato (dalla v25.35 per tutti gli utenti).
document.getElementById("btn-delete-saved").addEventListener("click", async () => {
  const sel = document.getElementById("saved-select");
  const status = document.getElementById("saved-status");
  if (!sel.value) return;
  const [y, m] = sel.value.split("-").map(Number);
  const label = monthLabel(y, m);
  if (!await askConfirm(t("confirm_delete_saved").replace("{month}", label))) return;
  try {
    await api(`/planning/saved/${y}/${m}`, { method: "DELETE" });
    if (VIEWING_SAVED && LAST_RESULT && LAST_RESULT.year === y && LAST_RESULT.month === m) exitSavedView();
    await loadSavedList();
    await loadRecoveryBalances();
    await loadHolidayHistory();
    await loadWeekendBalance();
    status.textContent = t("saved_deleted").replace("{month}", label);
    status.className = "status-msg";
  } catch (e) {
    status.textContent = e.message;
    status.className = "status-msg error";
  }
});

function exitSavedView() {
  if (!VIEWING_SAVED) return;
  LAST_RESULT = LIVE_RESULT_BACKUP;
  LIVE_RESULT_BACKUP = null;
  setViewingSaved(false);
  populateHighlightSelect();
  populateCorrectionDaySelect();
  if (LAST_RESULT) {
    renderPlanningTable();
    renderCounts();
  } else {
    document.getElementById("planning-table-wrap").innerHTML = "";
    document.getElementById("counts-list").innerHTML = "";
  }
}

document.getElementById("btn-exit-view").addEventListener("click", exitSavedView);

// ---------------------------------------------------------------
// Continuità tra mesi: confronta il fine mese precedente SALVATO con
// l'inizio del mese appena generato, per segnalare (non bloccare) le
// stesse regole fisiche già controllate nelle correzioni manuali, ma a
// cavallo tra due generazioni separate — il motore genera un mese alla
// volta e non "vede" quello prima o dopo.
// ---------------------------------------------------------------
async function checkMonthBoundary() {
  const box = document.getElementById("boundary-warnings");
  box.classList.add("hidden");
  box.innerHTML = "";
  if (!LAST_RESULT) return;

  let prevYear = LAST_RESULT.year, prevMonth = LAST_RESULT.month - 1;
  if (prevMonth < 1) { prevMonth = 12; prevYear -= 1; }

  let prev;
  try {
    prev = await api(`/planning/saved/${prevYear}/${prevMonth}`);
  } catch (e) {
    return; // mese precedente non salvato: nessun confronto possibile
  }

  const issues = [];
  EMPLOYEES.forEach(e => {
    const eid = e.id;
    const lastOfPrev = prev.days[prev.num_days] ? getAssignmentFrom(prev, prev.num_days, eid) : null;
    const secondLastOfPrev = prev.num_days > 1 ? getAssignmentFrom(prev, prev.num_days - 1, eid) : null;
    const thirdLastOfPrev = prev.num_days > 2 ? getAssignmentFrom(prev, prev.num_days - 2, eid) : null;
    const firstOfNew = getAssignment(1, eid);
    const secondOfNew = LAST_RESULT.num_days > 1 ? getAssignment(2, eid) : null;
    const thirdOfNew = LAST_RESULT.num_days > 2 ? getAssignment(3, eid) : null;

    if (lastOfPrev === "notte" && firstOfNew === "giorno") {
      issues.push(t("boundary_night_to_day").replace("{name}", e.last_name.toUpperCase()));
    }

    // Sequenza di lavoro/riposo a cavallo: fino a 3 giorni finali del mese
    // salvato + fino a 3 giorni iniziali del nuovo mese, stessa logica di
    // checkRuleViolations() ma su due generazioni separate.
    const seq = [thirdLastOfPrev, secondLastOfPrev, lastOfPrev, firstOfNew, secondOfNew, thirdOfNew];
    let workRun = 0, restRun = 0, maxWorkRun = 0, maxRestRun = 0;
    seq.forEach(a => {
      workRun = isWorkAssignment(a) ? workRun + 1 : 0;
      restRun = a === "riposo" ? restRun + 1 : 0;
      maxWorkRun = Math.max(maxWorkRun, workRun);
      maxRestRun = Math.max(maxRestRun, restRun);
    });
    if (maxWorkRun >= 4) issues.push(t("boundary_work_run").replace("{name}", e.last_name.toUpperCase()));
    if (maxRestRun >= 4) issues.push(t("boundary_rest_run").replace("{name}", e.last_name.toUpperCase()));
  });

  if (issues.length > 0) {
    box.innerHTML = `<strong>${icon("warning")}${t("boundary_warning_title")}</strong><ul>${issues.map(i => `<li>${i}</li>`).join("")}</ul>`;
    box.classList.remove("hidden");
  }
}

function getAssignmentFrom(result, day, eid) {
  const rd = result.days[day];
  if (!rd) return null;
  for (const k of ["giorno", "notte", "riposo", "ferie", "malattia"]) {
    if (rd[k] && rd[k].includes(eid)) return k;
  }
  return null;
}

// ---------------------------------------------------------------
// Correzione manuale — controllo regole prima di applicare
// ---------------------------------------------------------------

// Legge il tipo di assegnazione di un dipendente in un dato giorno dal
// risultato corrente (LAST_RESULT.days). Ritorna "giorno" | "notte" |
// "riposo" | "ferie" | "malattia" | null (giorno fuori mese / non trovato).
function getAssignment(day, eid) {
  const rd = LAST_RESULT.days[day];
  if (!rd) return null;
  for (const k of ["giorno", "notte", "riposo", "ferie", "malattia"]) {
    if (rd[k] && rd[k].includes(eid)) return k;
  }
  return null;
}

function isWorkAssignment(a) {
  return a === "giorno" || a === "notte";
}

// Conta i giorni di lavoro e di riposo effettivamente assegnati a un
// dipendente in tutto il mese corrente (LAST_RESULT.days), come mostrato
// nel riepilogo "Riepilogo turni per dipendente".
function countMonthlyTotals(eid) {
  let work = 0, rest = 0;
  for (let d = 1; d <= LAST_RESULT.num_days; d++) {
    const a = getAssignment(d, eid);
    if (isWorkAssignment(a)) work++;
    else if (a === "riposo") rest++;
  }
  return { work, rest };
}

// Verifica, usando le stesse regole "dure" del motore (engine.py), se
// assegnare `newAssignment` a `eid` nel giorno `day` violerebbe una regola.
// Ritorna un array di chiavi I18N (warn_...) — vuoto se nessuna violazione.
// Il controllo è solo informativo: la decisione finale resta all'utente.
function checkRuleViolations(day, eid, newAssignment) {
  const warnings = [];
  const numDays = LAST_RESULT.num_days;

  const prevA = day - 1 >= 1 ? getAssignment(day - 1, eid) : null;
  const nextA = day + 1 <= numDays ? getAssignment(day + 1, eid) : null;
  const prev2A = day - 2 >= 1 ? getAssignment(day - 2, eid) : null;

  // 1. Giornata subito dopo una Notte: riposo insufficiente.
  if (prevA === "notte" && newAssignment === "giorno") {
    warnings.push("warn_day_after_night");
  }
  // 1b. Notte oggi, ma il giorno dopo è già Giornata per lo stesso dipendente.
  if (newAssignment === "notte" && nextA === "giorno") {
    warnings.push("warn_night_before_day");
  }

  // 2. Dopo un blocco di due Notti consecutive è previsto un riposo, non
  //    un altro turno di lavoro.
  if (prev2A === "notte" && prevA === "notte" && isWorkAssignment(newAssignment)) {
    warnings.push("warn_rest_after_nights");
  }

  // 3. Rientro da Ferie/Malattia: il giorno del rientro va lavorato, non
  //    messo a riposo.
  if ((prevA === "ferie" || prevA === "malattia") && newAssignment === "riposo") {
    warnings.push("warn_return_from_absence");
  }

  // 4. Nessuna sequenza di 4+ giorni di lavoro (giorno/notte) o di 4+
  //    giorni di riposo consecutivi, considerando l'assegnazione ipotetica.
  const seq = [];
  for (let d = Math.max(1, day - 3); d <= Math.min(numDays, day + 3); d++) {
    seq.push(d === day ? newAssignment : getAssignment(d, eid));
  }
  let workRun = 0, restRun = 0, maxWorkRun = 0, maxRestRun = 0;
  seq.forEach((a) => {
    workRun = isWorkAssignment(a) ? workRun + 1 : 0;
    restRun = a === "riposo" ? restRun + 1 : 0;
    maxWorkRun = Math.max(maxWorkRun, workRun);
    maxRestRun = Math.max(maxRestRun, restRun);
  });
  if (maxWorkRun >= 4) warnings.push("warn_4_consecutive_work");
  if (maxRestRun >= 4) warnings.push("warn_4_consecutive_rest");

  // 5. Conteggio mensile: la formula dei "Sacri 15" fissa un numero preciso
  //    di giorni di lavoro/riposo dovuti nel mese. Il motore lo rispetta
  //    sempre alla generazione (vincolo rigido), ma una correzione manuale
  //    aggira quel vincolo spostando un singolo giorno: qui verifichiamo
  //    se il totale del mese, dopo la modifica, sforerebbe la quota.
  const target = LAST_RESULT.targets ? (LAST_RESULT.targets[eid] ?? null) : null;
  const restDue = LAST_RESULT.riposi_dovuti ? (LAST_RESULT.riposi_dovuti[eid] ?? null) : null;
  if (target != null || restDue != null) {
    const totals = countMonthlyTotals(eid);
    // Rimuove il conteggio del giorno che si sta modificando (l'assegnazione
    // attuale, prima della modifica) e aggiunge la nuova ipotetica.
    const before = getAssignment(day, eid);
    if (isWorkAssignment(before)) totals.work--;
    else if (before === "riposo") totals.rest--;
    if (isWorkAssignment(newAssignment)) totals.work++;
    else if (newAssignment === "riposo") totals.rest++;

    if (target != null && totals.work > target) {
      warnings.push({ key: "warn_exceeds_work_quota", cur: totals.work, target });
    }
    if (restDue != null && totals.rest > restDue) {
      warnings.push({ key: "warn_exceeds_rest_quota", cur: totals.rest, target: restDue });
    }
  }

  return warnings;
}

// Traduce una voce di avviso (chiave semplice o oggetto con placeholder
// {cur}/{target}) nel testo da mostrare nel popup.
function formatWarning(w) {
  if (typeof w === "string") return t(w);
  return t(w.key).replace("{cur}", w.cur).replace("{target}", w.target);
}

document.getElementById("correction-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (!LAST_RESULT || VIEWING_SAVED) return;
  const { year, month } = currentPeriod();
  const payload = {
    year, month,
    day: parseInt(document.getElementById("corr-day").value),
    employee_id: document.getElementById("corr-employee").value,
    assignment: document.getElementById("corr-dest").value,
  };

  const warnings = checkRuleViolations(payload.day, payload.employee_id, payload.assignment);
  if (warnings.length > 0) {
    const msg = t("correction_warning_intro") + "\n\n"
      + warnings.map(w => "• " + formatWarning(w)).join("\n")
      + "\n\n" + t("correction_warning_confirm");
    if (!await askConfirm(msg)) return;
  }

  await api("/planning/override", { method: "POST", body: JSON.stringify(payload) });

  // aggiorna la vista locale senza dover rigenerare tutto il planning
  const rd = LAST_RESULT.days[payload.day];
  ["giorno", "notte", "riposo"].forEach(k => {
    const idx = rd[k].indexOf(payload.employee_id);
    if (idx !== -1) rd[k].splice(idx, 1);
  });
  rd[payload.assignment].push(payload.employee_id);
  renderPlanningTable();
  renderCounts();
  await loadOverrides();
});

// ---------------------------------------------------------------
// Variazioni su un planning salvato (v25.8): assenze e sostituzioni
// inserite a mano. Il motore non viene rilanciato: il backend sovrappone
// le variazioni allo snapshot (main.py, _effective_saved) e restituisce
// il mese aggiornato, che sostituisce LAST_RESULT.
// ---------------------------------------------------------------

function dayLabel(d) {
  const dt = new Date(LAST_RESULT.year, LAST_RESULT.month - 1, d);
  return `${I18N[LANG].days_abbr[(dt.getDay() + 6) % 7]} ${d}`;
}

function shiftLabel(shift) { return t("type_" + shift); }

function resetVariationForm() {
  const sel = document.getElementById("v-employee");
  sel.innerHTML = EMPLOYEES.filter(e => !e.is_titular)
    .map(e => `<option value="${e.id}">${employeeName(e.id)}</option>`).join("");
  const max = LAST_RESULT ? LAST_RESULT.num_days : 31;
  ["v-from", "v-to"].forEach(id => { const el = document.getElementById(id); el.max = max; });
  const msel = document.getElementById("m-employee");   // v25.33
  const chosen = msel.value;
  msel.innerHTML = sel.innerHTML;
  if (chosen) msel.value = chosen;
  const mday = document.getElementById("m-day");
  mday.innerHTML = Array.from({ length: max }, (_, i) => `<option value="${i + 1}">${dayLabel(i + 1)}</option>`).join("");
  const today = new Date();
  if (today.getFullYear() === LAST_RESULT.year && today.getMonth() + 1 === LAST_RESULT.month) mday.value = today.getDate();
  document.getElementById("variation-status").textContent = "";
}

// Come nel form vincoli: "Al giorno" non resta mai prima di "Dal giorno".
document.getElementById("v-from").addEventListener("change", () => {
  const from = document.getElementById("v-from"), to = document.getElementById("v-to");
  if (parseInt(to.value) < parseInt(from.value)) to.value = from.value;
});

function setVariationStatus(text, kind) {
  const el = document.getElementById("variation-status");
  el.textContent = text;
  el.className = "status-msg" + (kind ? " " + kind : "");
}

function variationErrorText(e) {
  const key = "err_" + e.message;
  if (I18N[LANG][key]) return t(key).replace("{day}", (e.detail && e.detail.day) || "");
  return t("err_generic").replace("{msg}", e.message);
}

// Mostra il mese aggiornato dopo una variazione.
async function applyVariationResult(result) {
  LAST_RESULT = result;
  renderPlanningTable();
  renderCounts();
  renderVariations();
  await loadRecoveryBalances();
  await loadHolidayHistory();
  await loadWeekendBalance();
}

// Colleghi che possono coprire `shift` il giorno `day`: chi quel giorno è
// di riposo (capo titolare escluso). Per ognuno, le regole di sicurezza
// del motore che verrebbero violate (stesso controllo della correzione
// manuale, senza le quote mensili: il giorno in più è voluto e diventa
// straordinario). Ordine: prima chi rispetta tutte le regole, poi chi ha
// fatto meno giorni extra nel mese, poi chi ha lavorato meno.
function substituteCandidates(day, shift) {
  return EMPLOYEES
    .filter(e => !e.is_titular && getAssignment(day, e.id) === "riposo")
    .map(e => {
      const warnings = checkRuleViolations(day, e.id, shift)
        .filter(w => typeof w === "string" && w !== "warn_4_consecutive_rest");
      const extra = ((LAST_RESULT.overtime_days || {})[e.id] || []).length;
      return { e, warnings, extra, work: countMonthlyTotals(e.id).work };
    })
    .sort((a, b) => (a.warnings.length > 0) - (b.warnings.length > 0)
      || a.extra - b.extra || a.work - b.work);
}

function renderVariations() {
  if (!LAST_RESULT || !VIEWING_SAVED) return;
  const uncovered = LAST_RESULT.uncovered || [];
  const variations = LAST_RESULT.variations || [];

  // v25.9: i turni coperti da un esterno Boss restano in elenco (bordo
  // viola), per poterli passare a un collega quando dà disponibilità.
  const bossCovered = variations.filter(v => v.kind === "esterno")
    .map(v => ({ day: v.day, shift: v.shift, employee_id: v.replaces_id, boss: true }));
  const items = [...uncovered, ...bossCovered].sort((a, b) => a.day - b.day);

  const ul = document.getElementById("uncovered-list");
  ul.innerHTML = items.length ? "" : `<div class="status-msg">${t("var_no_uncovered")}</div>`;
  items.forEach(u => {
    const box = document.createElement("div");
    box.className = "uncovered-item" + (u.boss ? " boss-covered" : "");
    const who = u.boss ? ` → <span class="boss-name">BOSS</span>` : "";
    box.innerHTML = `<div class="uncovered-head">
        <span><strong>${dayLabel(u.day)}</strong> — ${shiftLabel(u.shift)} — ${employeeName(u.employee_id)}${who}</span>
        <button type="button" class="btn small info">${icon("users")}<span>${t(u.boss ? "boss_replace" : "var_find_sub")}</span></button>
      </div><div class="candidates hidden"></div>`;
    const cands = box.querySelector(".candidates");
    box.querySelector("button").addEventListener("click", () => {
      if (!cands.classList.contains("hidden")) { cands.classList.add("hidden"); return; }
      renderCandidates(cands, u);
      cands.classList.remove("hidden");
    });
    ul.appendChild(box);
  });

  const vl = document.getElementById("variation-list");
  vl.innerHTML = variations.length ? "" : `<div class="status-msg">${t("var_no_variations")}</div>`;
  variations.forEach(v => {
    const row = document.createElement("div");
    row.className = "constraint-row " + ({ assenza: "var-row-abs", esterno: "var-row-boss", spostamento: "var-row-move" }[v.kind] || "var-row-sub");
    const label = v.kind === "spostamento"
      ? t("move_row").replace("{day}", dayLabel(v.day)).replace("{name}", employeeName(v.employee_id))
          .replace("{shift}", shiftLabel(v.shift))
      : v.kind === "esterno"
      ? t("boss_row").replace("{day}", dayLabel(v.day)).replace("{absent}", employeeName(v.replaces_id))
          .replace("{shift}", shiftLabel(v.shift))
      : v.kind === "assenza"
      ? t("var_absent_row").replace("{day}", dayLabel(v.day)).replace("{name}", employeeName(v.employee_id))
          .replace("{type}", t("type_" + v.absence_type))
        + (v.shift === "giorno" || v.shift === "notte" ? t("var_had_shift").replace("{shift}", shiftLabel(v.shift)) : "")
      : t("var_sub_row").replace("{day}", dayLabel(v.day)).replace("{name}", employeeName(v.employee_id))
          .replace("{absent}", employeeName(v.replaces_id)).replace("{shift}", shiftLabel(v.shift));
    row.innerHTML = `<span>${label}</span><span class="del">${icon("x")}</span>`;
    row.querySelector(".del").addEventListener("click", async () => {
      if (!await askConfirm(t("var_delete_confirm"))) return;
      try {
        await applyVariationResult(await api(`/planning/variations/${v.id}`, { method: "DELETE" }));
        setVariationStatus("", "");
      } catch (e) { setVariationStatus(variationErrorText(e), "error"); }
    });
    vl.appendChild(row);
  });
}

function renderCandidates(container, u) {
  const list = substituteCandidates(u.day, u.shift);
  container.innerHTML = list.length ? "" : `<div class="status-msg">${t("var_no_candidates")}</div>`;
  list.forEach(c => {
    const ok = c.warnings.length === 0;
    const row = document.createElement("div");
    row.className = "candidate-row " + (ok ? "ok" : "warn");
    const reasons = ok ? t("var_ok_rules") : c.warnings.map(w => formatWarning(w)).join(" ");
    row.innerHTML = `<span class="cand-name">${icon(ok ? "check-circle" : "warning")}${employeeName(c.e.id)}</span>
      <span class="cand-info">${reasons} · ${t("var_extra_month").replace("{n}", c.extra)}</span>
      <button type="button" class="btn small ${ok ? "primary" : "ghost"}">${t("var_confirm_btn")}</button>`;
    row.querySelector("button").addEventListener("click", async () => {
      const msg = t(u.boss ? "boss_replace_confirm" : "var_sub_confirm").replace("{name}", employeeName(c.e.id))
        .replace("{shift}", shiftLabel(u.shift)).replace("{day}", dayLabel(u.day))
        .replace("{absent}", employeeName(u.employee_id));
      const warnMsg = ok ? "" : t("var_sub_warn_confirm")
        .replace("{warnings}", c.warnings.map(w => "• " + formatWarning(w)).join("\n")) + "\n\n";
      if (!await askConfirm(warnMsg + msg)) return;
      try {
        await applyVariationResult(await api("/planning/variations/substitute", {
          method: "POST",
          body: JSON.stringify({ year: LAST_RESULT.year, month: LAST_RESULT.month, day: u.day,
                                 employee_id: c.e.id, replaces_id: u.employee_id }),
        }));
        setVariationStatus("", "");
      } catch (e) { setVariationStatus(variationErrorText(e), "error"); }
    });
    container.appendChild(row);
  });

  // v25.9: in fondo, l'esterno dell'agenzia Boss (solo per turni ancora
  // scoperti). Non conta in quote, riepiloghi e recuperi.
  if (u.boss) return;
  const row = document.createElement("div");
  row.className = "candidate-row boss";
  row.innerHTML = `<span class="cand-name">${icon("users")}<span class="boss-name">BOSS</span></span>
    <span class="cand-info">${t("boss_info")}</span>
    <button type="button" class="btn small ghost">${t("var_confirm_btn")}</button>`;
  row.querySelector("button").addEventListener("click", async () => {
    const msg = t("boss_confirm").replace("{shift}", shiftLabel(u.shift)).replace("{day}", dayLabel(u.day))
      .replace("{absent}", employeeName(u.employee_id));
    if (!await askConfirm(msg)) return;
    try {
      await applyVariationResult(await api("/planning/variations/external", {
        method: "POST",
        body: JSON.stringify({ year: LAST_RESULT.year, month: LAST_RESULT.month, day: u.day,
                               replaces_id: u.employee_id }),
      }));
      setVariationStatus("", "");
    } catch (e) { setVariationStatus(variationErrorText(e), "error"); }
  });
  container.appendChild(row);
}

// v25.33: sposta un turno su un planning salvato. Stessi avvisi della correzione
// manuale, più la copertura minima (2 persone, senza contare chi fa il capo).
function moveWarnings(day, eid, to) {
  const rd = LAST_RESULT.days[day];
  const from = getAssignment(day, eid);
  const warnings = checkRuleViolations(day, eid, to);
  if (isWorkAssignment(from)
      && rd[from].filter(id => id !== eid && !(from === "giorno" && id === rd.chef)).length < 2
      && rd.chef !== eid) warnings.push("warn_low_cover");
  if (rd.chef === eid && to !== "giorno") warnings.push("warn_chef_left");
  return warnings;
}

document.getElementById("move-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (!LAST_RESULT || !VIEWING_SAVED) return;
  const payload = {
    year: LAST_RESULT.year, month: LAST_RESULT.month,
    day: parseInt(document.getElementById("m-day").value),
    employee_id: document.getElementById("m-employee").value,
    assignment: document.getElementById("m-dest").value,
  };
  const from = getAssignment(payload.day, payload.employee_id);
  if (from === payload.assignment) { setVariationStatus(t("move_none"), "ok"); return; }
  const warnings = ["giorno", "notte", "riposo"].includes(from)
    ? moveWarnings(payload.day, payload.employee_id, payload.assignment) : [];
  if (warnings.length > 0) {
    const msg = t("correction_warning_intro") + "\n\n"
      + warnings.map(w => "• " + formatWarning(w)).join("\n")
      + "\n\n" + t("correction_warning_confirm");
    if (!await askConfirm(msg)) return;
  }
  try {
    await applyVariationResult(await api("/planning/variations/move", { method: "POST", body: JSON.stringify(payload) }));
    setVariationStatus(t("move_done"), "ok");
  } catch (e) { setVariationStatus(variationErrorText(e), "error"); }
});

document.getElementById("variation-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (!LAST_RESULT || !VIEWING_SAVED) return;
  const from = parseInt(document.getElementById("v-from").value);
  const to = parseInt(document.getElementById("v-to").value);
  if (!from || !to || to < from) { setVariationStatus(t("err_day_order"), "error"); return; }
  try {
    const result = await api("/planning/variations/absence", {
      method: "POST",
      body: JSON.stringify({
        year: LAST_RESULT.year, month: LAST_RESULT.month, day_from: from, day_to: to,
        employee_id: document.getElementById("v-employee").value,
        absence_type: document.getElementById("v-type").value,
      }),
    });
    await applyVariationResult(result);
    setVariationStatus(result.added > 0 ? t("var_added") : t("var_added_none"), "ok");
  } catch (e) { setVariationStatus(variationErrorText(e), "error"); }
});

// ---------------------------------------------------------------
// Export / Stampa
// ---------------------------------------------------------------
document.getElementById("btn-export").addEventListener("click", () => {
  if (VIEWING_SAVED && LAST_RESULT) {
    // v25.8: mese salvato → Excel dello snapshot con le variazioni.
    window.location.href = `${API}/planning/saved/${LAST_RESULT.year}/${LAST_RESULT.month}/export?lang=${LANG}`;
    return;
  }
  exportFromScreen();
});

// v25.19: l'Excel nasce dal planning mostrato a schermo (istantaneo e
// identico a ciò che vedi). Prima il server ricalcolava tutto: 20-45
// secondi senza nessun segnale e un file che poteva essere diverso.
async function exportFromScreen() {
  const statusEl = document.getElementById("planning-status");
  const btn = document.getElementById("btn-export");
  if (!LAST_RESULT) {
    statusEl.textContent = t("export_need_plan");
    statusEl.className = "status-msg error";
    return;
  }
  const { year, month } = LAST_RESULT;
  const prev = { text: statusEl.textContent, cls: statusEl.className };
  btn.disabled = true;
  statusEl.textContent = t("export_preparing");
  statusEl.className = "status-msg";
  try {
    const res = await fetch(API + "/planning/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, month, days: LAST_RESULT.days, overtime_days: LAST_RESULT.overtime_days || {}, lang: LANG }),
    });
    if (res.status === 401) { window.location.href = "/login"; return; }
    if (!res.ok) throw new Error(`Errore ${res.status}`);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Planning_${year}_${String(month).padStart(2, "0")}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    statusEl.textContent = prev.text;
    statusEl.className = prev.cls;
  } catch (e) {
    statusEl.textContent = t("err_generic").replace("{msg}", e.message);
    statusEl.className = "status-msg error";
  } finally {
    btn.disabled = false;
  }
}

// Calcola font-size e padding delle celle per la stampa. Il comportamento
// dipende dall'orientamento scelto:
// - Orizzontale (A4 landscape, il layout originale): la larghezza basta
//   per stare su una riga sola, quindi qui il vincolo è l'ALTEZZA — un
//   mese più corto ha più spazio verticale libero e può usare un font più
//   grande restando su una pagina sola. Soglie tarate su un'area utile di
//   stampa di ~733px, line-height 1.15, bordi 1px/riga.
// - Verticale (A4 portrait, MODIFICA 2026-09-25, richiesta utente): qui è
//   la LARGHEZZA a mancare (circa il 70% di quella orizzontale), quindi le
//   celle con più nomi (tipicamente Riposo) vanno spesso a capo su più
//   righe — combinato con le sigle a 2 lettere e le virgole senza spazio
//   (vedi shortName()/fmt() sopra) per ridurre quanto possibile quanto
//   spesso serve andare a capo. Non si forza più una pagina sola: con 31
//   giorni e una squadra numerosa è realistico che serva una seconda
//   pagina, ed è preferibile a un font illeggibile.
// v25.31: area utile A4 verticale con margini 8 mm = 194 x 281 mm = 733 x 1062 px (96 dpi).
// Si tiene un margine di sicurezza in altezza per gli arrotondamenti del browser.
const PRINT_PORTRAIT_MAX_H = 1035;
function fitPortraitSizing() {
  const table = document.querySelector("#planning-table-wrap table.planning");
  const fallback = { fontSize: "9.5px", padV: "2.5px", padH: "3px" };
  if (!table) return fallback;
  const box = document.createElement("div");
  box.className = "print-measure";
  box.appendChild(table.cloneNode(true));
  document.body.appendChild(box);
  let best = null;
  for (let fs = 18; fs >= 7; fs -= 0.25) {
    const padV = Math.max(1, Math.round(fs * 0.22 * 4) / 4);
    box.style.setProperty("--print-font-size", fs + "px");
    box.style.setProperty("--print-cell-pad-v", padV + "px");
    box.style.setProperty("--print-cell-pad-h", "3px");
    if (box.offsetHeight <= PRINT_PORTRAIT_MAX_H) { best = { fontSize: fs + "px", padV: padV + "px", padH: "3px" }; break; }
  }
  box.remove();
  return best || { fontSize: "7px", padV: "1px", padH: "2px" };
}

function applyPrintSizing() {
  const numDays = LAST_RESULT ? LAST_RESULT.num_days : 31;
  const portrait = document.getElementById("p-print-orientation").value === "portrait";
  let fontSize, padV, padH;
  if (portrait) {
    // v25.31: il planning deve riempire UNA pagina A4 verticale con il carattere più grande
    // possibile (il riepilogo va a pagina 2). Si misura una copia nascosta della tabella,
    // larga quanto l'area utile (194 mm = 733 px), scendendo di 0,25 px finché sta in altezza.
    ({ fontSize, padV, padH } = fitPortraitSizing());
  } else if (numDays <= 28) {
    fontSize = "12px"; padV = "3.5px"; padH = "6px";
  } else if (numDays <= 30) {
    fontSize = "11.5px"; padV = "3.5px"; padH = "6px";
  } else {
    fontSize = "11px"; padV = "3px"; padH = "5px"; // 31 giorni: il caso più stretto
  }
  const root = document.documentElement.style;
  root.setProperty("--print-font-size", fontSize);
  root.setProperty("--print-cell-pad-v", padV);
  root.setProperty("--print-cell-pad-h", padH);
  document.querySelector(".shell").classList.toggle("print-portrait", portrait);
}

document.getElementById("btn-print").addEventListener("click", () => {
  applyPrintSizing();
  window.print();
});
// v25.31: stessa impaginazione anche stampando con Ctrl+P dal browser.
window.addEventListener("beforeprint", applyPrintSizing);

// ---------------------------------------------------------------
// Avvio
// ---------------------------------------------------------------
// v25.10: utente collegato e tasto Esci (solo se il login è attivo sul server)
// v25.12: ruolo "limitato" → niente Opzioni avanzate e niente icone nella Squadra.
// Il server comunque non invia né accetta le preferenze per questi utenti.
async function loadCurrentUser() {
  const info = await api("/auth/me").catch(() => ({ auth: false }));
  if (!info.auth || !info.user) return;
  LIMITED = info.role === "limitato";
  if (LIMITED) {
    document.getElementById("btn-toggle-advanced").classList.add("hidden");
    setAdvancedOpen(false);
  }
  const who = document.getElementById("current-user");
  who.textContent = info.user;
  who.classList.remove("hidden");
  document.getElementById("btn-logout").classList.remove("hidden");
}

// v25.35: tema chiaro/scuro, scelta di ogni utente ricordata nel suo browser. Lo applica
// subito lo script in <head> di index.html/login.html, qui si aggiorna solo il pulsante.
function updateThemeButton() {
  const light = document.documentElement.dataset.theme === "light";
  const label = t(light ? "theme_dark" : "theme_light");
  const btn = document.getElementById("btn-theme");
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.querySelector("use").setAttribute("href", light ? "#icon-moon" : "#icon-sun");
}
document.getElementById("btn-theme").addEventListener("click", () => {
  const root = document.documentElement;
  if (root.dataset.theme === "light") delete root.dataset.theme;
  else root.dataset.theme = "light";
  try { localStorage.setItem("planning_theme", root.dataset.theme || "dark"); } catch (e) {}
  updateThemeButton();
});

document.getElementById("btn-logout").addEventListener("click", async () => {
  await fetch(API + "/auth/logout", { method: "POST" }).catch(() => {});
  window.location.href = "/login";
});

(async function init() {
  try { if (localStorage.getItem("planning_lang") === "FR") LANG = "FR"; } catch (e) {}
  applyI18n();
  await loadCurrentUser();  // prima dei dipendenti: serve sapere il ruolo
  populateMonthYear();
  // All'avvio propone il mese prossimo (v25.6): il planning si prepara in
  // anticipo, e prima la pagina ripartiva sempre da Gennaio — ricaricando,
  // ferie e riposi finivano nel mese sbagliato senza accorgersene.
  const next = new Date();
  next.setDate(1);
  next.setMonth(next.getMonth() + 1);
  document.getElementById("p-month").value = next.getMonth() + 1;
  document.getElementById("p-year").value = next.getFullYear();
  await loadEmployees();
  await loadConstraints();
  await loadOverrides();
  await loadSavedList();
  await loadRecoveryBalances();
  // Default: il dicembre dell'anno scorso, il caso più comune da inserire
  document.getElementById("h-year").value = new Date().getFullYear() - 1;
  await loadHolidayHistory();
  await loadWeekendBalance();
})();