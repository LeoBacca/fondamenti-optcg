# Fondamenti OPTCG — Cervellone interattivo

Sito web interattivo generato dalla knowledge base `Cervellone_Fundamentals` (9 fonti, grafo di 195 nodi / 461 collegamenti / 8 community).

## Come si apre

**Basta un doppio click su `index.html`.** È tutto self-contained: nessun server, nessuna libreria esterna, nessuna connessione internet. Funziona offline in qualsiasi browser moderno.

## Il filo conduttore

Non è materiale sparso: c'è un **percorso in 8 tappe**, in ordine didattico. Lo trovi come roadmap nell'hub, e ogni pagina-area è una "Tappa N di 8" con un'intro che racconta *come si concatenano* i concetti (il «filo di quest'area») e i pulsanti **← tappa precedente / tappa successiva →**.

L'ordine del percorso:
1. Risorse & Matematica del Combattimento → 2. Macro & Assegnazione dei Ruoli → 3. Piano di Gioco Strategico → 4. Archetipi & Inevitabilità → 5. Matematica del Lethal → 6. Costruzione & Tuning del Mazzo → 7. Pratica & Mental Game → 8. VOD Review & Miglioramento.

## Il Tutor gamificato 🎮 — `quiz.html`

Una palestra interattiva con la mascotte **Bussolo** (la bussola che ti fa da nocchiero):
- **Quiz a risposta multipla** (238 domande) organizzati nelle 8 tappe del percorso. Ogni tappa si sblocca completando la precedente.
- **XP, livelli e gradi** (Mozzo → Marinaio → Gabbiere → Nocchiero → Navigatore → … → Leggenda dei Mari), barra di avanzamento, bonus per le serie (combo) e per chi risponde senza aiuti.
- **17 medaglie/achievement** (prima vittoria, combo, sessione perfetta, maestro di ogni area, tesoro completo…).
- **Spaced Repetition (SRS)**: ogni domanda entra in un sistema a ripasso programmato (intervalli 1·2·4·8·16·32 giorni); sbagli → torna nel "Ripasso di oggi". Così i concetti si fissano davvero.
- **Se sbagli o non sai** (pulsante "🤔 Non lo so — spiegamelo") → spiegazione + **"📖 Vai alla risorsa che lo spiega"** che ti porta dritto al concetto nella sua pagina.
- Frasi motivanti, espressioni della mascotte (festeggia, pensa, incoraggia), quiz rapido misto.

I progressi si salvano nel browser (localStorage): puoi chiudere e riprendere. C'è un link "azzera i progressi" in fondo.

## Cosa c'è

- **`index.html` — l'Hub.** In cima il **percorso** (le 8 tappe). Poi il grafo interattivo di tutti i concetti, colorato per area: trascina per muoverti, rotella per lo zoom, clicca un nodo per aprirne la scheda (spiegazione + schema + **mappa delle connessioni** + collegamenti). In basso la legenda filtra le aree; in alto la ricerca. Sotto: le 8 tappe in card, la gerarchia dei fondamentali e le convergenze/divergenze tra i creator.
- **`aree/area-0.html` … `area-7.html` — le 8 pagine di approfondimento.** Una per tappa, in stile manuale: intro, takeaway, il «filo di quest'area», indice laterale numerato, e ogni concetto **in ordine didattico** con spiegazione lunga, uno schema su misura e i link ai concetti collegati.

## Schemi — uno per OGNI concetto

Ogni concetto ha un visual. 141 concetti hanno uno **schema su misura** (formule, alberi decisionali, flussi, cicli, bilance/trade-off, confronti, soglie numeriche, il triangolo delle 3 risorse, le formule del lethal, la gerarchia). I restanti mostrano una **mappa delle connessioni**: il concetto al centro coi suoi legami attorno, cliccabili. → copertura visiva 100%.

## Struttura tecnica

```
Sito_Fondamentali/
├── index.html              Hub con il grafo
├── aree/area-0..7.html     Le 8 pagine di approfondimento
└── assets/
    ├── graph_data.js       Nodi, archi, posizioni, community (dal grafo)
    ├── content_data.js     Testi + schemi di ogni concetto (in italiano)
    ├── graph.js            Motore del grafo interattivo (SVG, senza dipendenze)
    ├── diagrams.js         Renderer degli schemi
    ├── app.js              Logica pagine (markdown, pannello, aree)
    └── style.css           Stile
```

I contenuti sono in italiano; le citazioni dei creator restano in inglese. Tutto è tracciabile alle fonti originali in `../02_Analisi/`.

## Rigenerare il sito

Se aggiorni le analisi e il grafo, i contenuti si ricostruiscono dagli intermedi in `../_site_build/` con `prep.py` → estrazione → `merge.py`.
