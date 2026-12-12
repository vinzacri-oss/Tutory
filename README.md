# Tutory — tutor di inglese per il Cambridge C1 Advanced

Tutory è un'app web che fa da tutor personale per chi prepara l'esame **Cambridge C1 Advanced** partendo da un livello B2. È pensata per studenti italiani: spiega la grammatica in italiano, mette a confronto inglese e italiano e corregge gli errori tipici di chi parla italiano.

L'ho progettata per prepararmi io stesso all'esame. L'ho costruita con **Claude Code**, l'assistente di programmazione di Anthropic.

**In breve**
- **Per chi:** studenti italofoni che si preparano da soli al C1 Advanced, a partire dal B2.
- **Come insegna:** una unit alla volta, con test d'ingresso e soglia 8/10; suggerimento prima della soluzione; quaderno degli errori con ripasso distanziato a 1, 3, 7 e 14 giorni (vedi *Le scelte didattiche, e perché*).
- **Ruolo dell'IA:** Claude Code ha scritto il codice e i contenuti seguendo il metodo che ho definito io. L'app calcola in modo esatto tutto ciò che si può calcolare e usa l'IA solo per le risposte aperte (vedi *Come l'ho costruito con Claude Code*).

**Provala**
- **Demo senza account:** https://vinzacri-oss.github.io/Tutory/ . La lezione della Unit 1 funziona con esercizi già scritti e correzione automatica.
- **Versione completa con l'IA:** https://claude.ai/artifact/N9ZGmCcrVEnwEBvb2BtYuL . Serve un account Claude. Gli esercizi sono generati e corretti da Claude, con chat e voce.

| Dashboard (Mac) | Teoria (Mac) | Dashboard (iPhone) |
|---|---|---|
| ![Dashboard](docs/dashboard-mac.png) | ![Teoria](docs/teoria-mac.png) | ![iPhone](docs/dashboard-iphone.png) |

---

## A chi è rivolto

- **Livello di partenza:** B2 (inglese intermedio-avanzato).
- **Obiettivo:** superare il C1 Advanced. Sulla scala Cambridge (160-210) il C1 parte da 180.
- **Chi lo usa:** studenti italofoni che si preparano da soli, con poco tempo ogni giorno e senza un insegnante fisso.

## Che cosa fa

| Sezione | Che cosa trovi |
|---|---|
| **Lezione** | 28 unit di grammatica, dalla più semplice alla più avanzata. Si passa alla unit successiva solo con un voto di almeno **8/10** nel test. |
| **Recupero** | Gli errori ancora aperti, raggruppati per argomento. Si rifanno con esercizi nuovi: chi risponde giusto toglie l'errore dalla lista. |
| **Teoria** | Per ogni unit: tabella delle regole, esempi in inglese britannico, errori tipici di un italofono, lessico C1. Si può scaricare una dispensa PDF. |
| **Esame** | Le quattro prove (Reading and Use of English, Writing, Listening, Speaking) con strategie, esercizi generati e una simulazione completa a tempo. |
| **Livello** | Un level test iniziale: grammatica e lessico da B1 a C2, lettura, un breve Writing e lo Speaking. |
| **Dashboard** | Minuti di studio, unit chiuse, errori da ripassare, stima del punteggio, ritmo necessario per arrivare all'esame. |
| **Chat** | In ogni sezione puoi fare domande al tutor, che sa in quale sezione e in quale unit ti trovi. |
| **Impostazioni** | Nome, data e formato dell'esame, tema chiaro o scuro, dimensione del testo, voce, collegamento a Notion, backup dei dati. |

## Come funziona una lezione

Ogni unit segue lo stesso ciclo, un passo alla volta:

1. **Ripasso:** 3-5 errori dei giorni precedenti, scaduti secondo il ripasso distanziato.
2. **Lessico:** poche parole o collocazioni C1 da richiamare a memoria.
3. **Test d'ingresso:** si parte dal test, senza spiegazione. Con 8 o più la unit è già chiusa.
4. Se il voto è sotto 8:
   - **Regola:** tabella in italiano, con esempi e contrasto con l'italiano.
   - **Esercizi guidati:** al primo errore arriva un suggerimento, non la soluzione; poi un secondo tentativo.
   - **Esercizi da solo:** nessun aiuto fino alla correzione finale.
   - **Traduzioni:** frasi da tradurre, alternando italiano→inglese e inglese→italiano.
5. **Nuovo test:** 8 domande da 1 punto e 6 *key word transformation* da 2 punti, cioè 20 punti; voto = punti / 2. Sotto 8 si resta sulla unit con esercizi di tipo diverso, finché non arriva l'8.

### Esempio di scambio (esercizio guidato, Unit 1)

> **Tutory:** *I ___ the answer to this question.*
> A) am knowing B) know C) knowing D) am know
>
> **Studente:** A
>
> **Tutory:** Non ancora. 💡 *Know descrive uno stato mentale, non un'azione.* Riprova.
>
> **Studente:** B
>
> **Tutory:** ✓ Corretto. *Know è un verbo di stato: non si usa al continuous.*

Quando la risposta resta sbagliata, la correzione ha sempre la stessa forma: risposta data, risposta corretta, regola in una riga, una nuova frase d'esempio. L'errore entra nel **Quaderno degli errori** e torna per il ripasso dopo 1, 3, 7 e 14 giorni.

## Le scelte didattiche, e perché

- **Una unit alla volta, con soglia 8/10.** La soglia dell'80% è più severa del 60% che basta per il C1. Il voto di unit misura se una struttura è davvero acquisita: non è una stima del punteggio d'esame, e l'app lo dichiara.
- **Il test prima della regola.** Se la struttura è già nota non si perde tempo. Se non lo è, gli errori del test indicano su cosa concentrarsi.
- **Suggerimento prima della soluzione.** Chi ci arriva da solo ricorda meglio. La soluzione arriva solo al secondo errore.
- **Traduzione in entrambe le direzioni.** Dall'italiano all'inglese emergono i calchi, per esempio *I have seen him yesterday*. Dall'inglese all'italiano si controlla di aver capito davvero la sfumatura, per esempio *is always complaining*, cioè "non fa che lamentarsi".
- **Ripasso distanziato (1, 3, 7, 14 giorni).** Un errore torna finché non lo si sbaglia più. Se ci si ricade, il conteggio riparte.
- **Errori tipici degli italofoni.** Ogni unit ha una lista di errori frequenti, per esempio *I'm not understanding*, *since two years*, *informations*. Gli esercizi sono costruiti su questi.
- **False friends.** Non c'è un modulo dedicato. Compaiono negli errori tipici delle unit e nella chat, se lo studente lo chiede. È uno dei miglioramenti previsti (vedi sotto).
- **Registro.** Per ogni genere del Writing (essay, email, report, proposal, review) le strategie indicano il registro adatto, per esempio formale e impersonale nel report. La correzione segue i quattro criteri ufficiali (Content, Communicative Achievement, Organisation, Language); il registro rientra in Communicative Achievement.
- **Onestà sui punteggi.** Le stime usano le tabelle di conversione pubblicate da Cambridge per i test ufficiali. Hanno sempre un margine di incertezza, e l'app dice quando un testo è B2 e non C1.

## Come l'ho costruito con Claude Code

**Cosa ho deciso io**
- Il metodo, che viene da un file di istruzioni ("skill") che avevo già scritto per il mio tutor:
  - le 28 unit in ordine;
  - la soglia 8/10;
  - il ciclo regola → guidati → da solo → traduzioni → test;
  - il formato della correzione;
  - il ripasso a 1-3-7-14 giorni.
- Le sezioni dell'app, e l'aggiunta di Recupero e Impostazioni dopo averla usata.
- Il collegamento facoltativo a Notion, per tenere il registro dei progressi.
- La grafica (verde e viola, testo grande) e l'uso su iPhone e Mac.
- Cosa tenere fuori dal progetto pubblico (dati personali, materiale Cambridge).

**Cosa ha fatto l'IA (Claude Code)**
- Ha scritto il codice dell'app (HTML, CSS e JavaScript, senza framework).
- Ha scritto il contenuto delle 28 unit e del level test, seguendo il programma: regole, esempi originali, errori tipici.
- Ha scritto le istruzioni che l'app manda a Claude a ogni richiesta.
- Ha provato l'app in un browser automatico (Playwright) su formato iPhone e Mac, e ha corretto gli errori trovati.

**Le istruzioni al modello.** L'app non lascia l'IA libera: ogni richiesta ha un formato fisso. Per esempio, per gli esercizi:
- risposta solo in JSON;
- item originali in inglese britannico, sugli errori degli italofoni;
- per ogni item una regola in una riga e un suggerimento che **non** riveli la risposta;
- tipi di esercizio stabiliti (scelta multipla, completamento, word formation, key word transformation, correzione d'errore, riordino, traduzione).

Per il Writing il modello fa l'esaminatore, con l'istruzione esplicita di "non gonfiare: se è B2 dillo". Le istruzioni si trovano nel file `app.js`, cercando `ask(`.

**Cosa calcola l'app, senza IA.** Il punteggio delle risposte chiuse, il voto, il passaggio di unit, il calendario dei ripassi e la conversione sulla scala Cambridge. All'IA vanno solo le risposte aperte (key word transformation non identiche al modello, traduzioni, Writing, Speaking), per non affidarle ciò che si può controllare in modo esatto.

**Struttura dei file**

```
index.html        grafica e struttura della pagina
app.js            tutta la logica dell'app (commentata in italiano)
units.json        le 28 unit: regole, esempi, errori tipici, lessico
level.json        il level test
demo.json         esercizi già scritti per la demo senza Claude
materials/        file tuoi, che restano privati (vedi materials/README.md)
docs/             schermate per questo README
```

## Come si usa

**Per provarla:** apri uno dei due link in cima alla pagina.

**Per avere la tua copia completa**, con i tuoi progressi salvati:
1. Scarica il repository (pulsante verde *Code* → *Download ZIP*).
2. In Claude Code, o in una conversazione con Claude che può pubblicare artifact, chiedi di pubblicare la cartella come artifact con i permessi per Claude, Notion (facoltativo), voce e download.
3. Apri il link: puoi usarla nel browser, installarla sul Mac dall'app Claude per desktop o aggiungerla alla schermata Home dell'iPhone da Safari.

**Collegare Notion (facoltativo).** In Impostazioni → Notion incolla il link della tua pagina "Piano di studio", con una tabella "Avanzamento delle unit", e del tuo database "Quaderno degli errori", con le colonne Errore, Forma corretta, Regola, Prova, Ripasso, Data. L'app importa i progressi e invia errori e lezioni.

**I tuoi materiali (facoltativo).** Nella cartella `materials/` puoi aggiungere:
- i progressi di partenza (`seed.json`);
- i sample paper ufficiali scaricati dal sito Cambridge (immagini delle pagine, audio, chiavi).

Restano sul tuo computer: il `.gitignore` li esclude dal repository. Le istruzioni sono in `materials/README.md`.

**I tuoi dati.** I progressi sono salvati nel browser e, nella versione Claude, nel tuo spazio Claude, così Mac e iPhone restano allineati. Da Impostazioni puoi esportare e reimportare un backup.

## Limiti

- Fuori da Claude funziona solo la demo: chat, voce, Writing, Speaking ed esercizi generati richiedono Claude.
- La pronuncia non viene valutata: lo Speaking è giudicato sulla trascrizione.
- I paper ufficiali Cambridge non sono inclusi, per copyright.
- Le stime di punteggio sono indicative, non sostituiscono un test ufficiale.
- Nelle unit 22-28 alcune voci di lessico (10 su 168) e due esempi di grammatica nella unit 22 non hanno ancora la frase d'esempio: sono da completare.

## Cosa ho imparato e come lo migliorerei

**Cosa ho imparato**
- Con l'IA conviene essere precisi sul *formato* e sui *limiti*: le istruzioni su cosa non fare (non rivelare la soluzione, non gonfiare il voto) contano quanto quelle su cosa fare.
- Tutto ciò che si può correggere in modo esatto va fatto senza IA: è più affidabile, più veloce e costa meno.
- Un'app di studio va provata usandola davvero: Recupero e Impostazioni sono nate dopo i primi giorni d'uso.
- Rendere un progetto pubblico chiede attenzione: dati personali e materiali protetti vanno separati fin dall'inizio.

**Come lo migliorerei**
- Un modulo dedicato ai false friends e alle collocazioni, con ripasso distanziato.
- Più unit nella demo senza Claude.
- Un confronto tra il voto dato dall'IA e quello di un insegnante su alcuni testi di Writing, per misurare quanto è affidabile.
- La valutazione della pronuncia, quando sarà possibile farla in modo affidabile.

---

*Progetto personale. Cambridge, C1 Advanced e i nomi collegati sono marchi di Cambridge University Press & Assessment: questo progetto non è affiliato né approvato da loro. Il contenuto didattico (unit, level test, esercizi della demo, tracce di Writing e Speaking) è originale.*
