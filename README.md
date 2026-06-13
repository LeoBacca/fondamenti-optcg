<div align="center">

# 🏴‍☠️ Fondamenti OPTCG — Cervellone Interattivo

**I fondamentali competitivi del *One Piece Card Game*, trasformati in una mappa da esplorare e in un tutor che ti allena.**

[![apri il sito](https://img.shields.io/badge/apri%20il%20sito-online-FFCF5C?style=for-the-badge)](https://leobacca.github.io/fondamenti-optcg/)
&nbsp;
![One Piece TCG](https://img.shields.io/badge/One%20Piece-TCG-f2685f?style=for-the-badge)
![quiz](https://img.shields.io/badge/quiz-238%20domande-34c4a8?style=for-the-badge)
![gratis e offline](https://img.shields.io/badge/100%25-gratis%20%26%20offline-4ea3f5?style=for-the-badge)

### ▶️ &nbsp; [**leobacca.github.io/fondamenti-optcg**](https://leobacca.github.io/fondamenti-optcg/) &nbsp; ◀️

*Apri il link, esplora la mappa, allenati col tutor. Funziona anche da telefono — niente da installare.*

</div>

---

## ✨ Cos'è

Una base di conoscenza costruita da **9 fonti** dei migliori creator e pro player dell'OPTCG (8 video + un manuale scritto), distillata in una **rete di 195 concetti collegati**, organizzata in **8 aree tematiche** e arricchita con un **tutor gamificato** per impararli sul serio.

Tutto in italiano; le citazioni dei creator restano in inglese. Ogni concetto è tracciabile alla fonte. Pensato per chi impara **visivamente**: schemi, connessioni, percorso guidato.

---

## 🗺️ Cosa trovi

### La mappa interattiva
Il grafo di tutti i concetti, colorato per area. Trascini, fai zoom, **clicchi un nodo** e si apre la scheda con spiegazione, **schema su misura** e collegamenti cliccabili. Cerca, filtra, esplora.

### Il percorso in 8 tappe 🧵
Non è materiale sparso: c'è un **filo conduttore**. Ogni tappa prepara la successiva.

| | Tappa | |  | Tappa |
|--|--|--|--|--|
| 1 | Risorse & Matematica del Combattimento | | 5 | Matematica del Lethal |
| 2 | Macro & Assegnazione dei Ruoli | | 6 | Costruzione & Tuning del Mazzo |
| 3 | Piano di Gioco Strategico | | 7 | Pratica & Mental Game |
| 4 | Archetipi & Inevitabilità | | 8 | VOD Review & Miglioramento |

Ogni area ha la sua pagina di approfondimento: intro, takeaway, il «filo dell'area», e i concetti **in ordine didattico**, ognuno con uno schema (formule, alberi decisionali, flussi, bilance, soglie…) o una mappa delle connessioni.

### 🎮 Il Tutor — allenati con Bussolo 🧭
La mascotte **Bussolo** ti fa da nocchiero in una palestra gamificata:

- **238 domande** a risposta multipla nelle 8 tappe — si sbloccano una dopo l'altra.
- **XP, gradi e medaglie**: da *Mozzo* a *Leggenda dei Mari*, con bonus per le combo e 17 achievement.
- **Spaced Repetition System**: i concetti tornano al ripasso al momento giusto, così si fissano davvero.
- **Se sbagli o non sai** → spiegazione + un bottone che ti porta **dritto alla risorsa** che lo spiega.

---

## 🧠 Le 9 fonti

samsansOP · Josh "Impact" Graham (semusleh) · Austin Yost (FPP) · FlecheTCG · real_joshua · + un manuale scritto di sintesi. Macro, teoria delle risorse, pratica deliberata, deck building, lethal math e gioco mentale da torneo.

---

## ⚙️ Sotto il cofano

- **Sito statico, self-contained, zero dipendenze**: si apre con un doppio click su `index.html` e funziona **offline**. Nessun server, nessuna libreria esterna.
- Grafo e schemi disegnati **a mano in JS/SVG**; dati incorporati (niente fetch, nessun problema di CORS in locale).
- I progressi del quiz si salvano nel browser di ciascuno (localStorage): ognuno tiene i suoi.
- Generato a partire da una knowledge base con community detection sul grafo dei concetti.

```
index.html              → Hub con la mappa
quiz.html               → Tutor gamificato
aree/area-0..7.html     → le 8 pagine di approfondimento
assets/                 → dati, motore grafo, schemi, stile
```

---

<div align="center">
<sub>Cervellone interattivo dei fondamentali OPTCG · contenuti in italiano, citazioni dei creator in inglese · ogni concetto è tracciabile alla fonte.</sub>
</div>
