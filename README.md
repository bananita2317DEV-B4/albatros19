# Albatros 19

Progetto di una barca a zero emissioni: catamarano di 19 m con celle a combustibile a idrogeno, batterie e pannelli solari, 205 km/h in sprint, tre posti e un'unità abitativa completa. Il repository contiene il progetto, il modello 3D, il video, il sito, i due giochi, sei poster e la rivista (statica e interattiva in 3D), con le versioni che sono state salvate durante il lavoro (vedi `VERSIONI.md`).

## Cartelle

| Cartella | Contenuto |
| --- | --- |
| `progetto/` | Il documento di progetto, esportato in Markdown |
| `modello-3d/` | Visualizzatore 3D finale, sorgenti e prototipi del modello |
| `video/` | Video showcase (versione completa e versione per il web) e script di montaggio |
| `giochi/traversata/` | "Albatros 19 Traversata": guida tra le boe in cinque condizioni di mare |
| `giochi/arcipelago/` | "Albatros 19 · Arcipelago": missioni, meteo dinamico, officina e modalità sandbox |
| `giochi/arcipelago-realistico/` | "Albatros 19 · Arcipelago Realistico": lo stesso gioco con grafica rifatta (istanze procedurali, texture PBR, riflessione planare, bloom, luce volumetrica, color grading) |
| `sito/` | Il sito completo, con sorgenti e versioni pubblicate |
| `poster/` | Sei poster A3: sorgenti, pagine HTML e immagini PNG |
| `rivista/statica/` | La rivista di venti pagine A4: sorgenti, pagine HTML e immagini PNG |
| `rivista/interattiva/` | La rivista da sfogliare in 3D, appoggiata sull'acqua: sorgenti, build, file offline e collaudi |
| `grafica/` | Immagini e caratteri condivisi da poster e rivista, e lo script che genera le pagine HTML |
| `strumenti/` | Script usati per collaudare, fotografare e verificare il lavoro |

## Come si usa

**Arcipelago.** Apri `giochi/arcipelago/Albatros19-Arcipelago.html` nel browser con un doppio clic. È un unico file che funziona offline e richiede WebGL.

**Arcipelago Realistico.** Apri `giochi/arcipelago-realistico/Albatros19-Arcipelago-Realistico.html` con un doppio clic: un unico file offline da 2,7 MB, richiede WebGL 2. Il tasto `G` apre le opzioni grafiche (qualità, color grading, effetti). Ha un salvataggio proprio. Dettagli in `giochi/arcipelago-realistico/README.md`.

**Rivista 3D.** Apri `rivista/interattiva/Albatros19-Rivista-offline.html` con un doppio clic (serve WebGL). Si sfoglia trascinando le pagine, con le frecce della tastiera, toccando i bordi o il sommario. `L` cambia luce, `V` cambia vista, `Invio` apre la lettura ingrandita, `S` attiva il suono, `?` mostra tutti i comandi. Per ricostruirla: `cd rivista/interattiva && python3 build.py offline`.

**Poster e rivista statica.** Le pagine in `poster/html/` e `rivista/statica/html/` si aprono direttamente nel browser. Le immagini PNG sono già in `png/`. Per rigenerare tutto: `python3 grafica/strumenti/genera_html.py --png`.

**Sito offline.** Apri `sito/Albatros19-sito-offline.html` con un doppio clic: contiene tutto il sito in un unico file, senza server.

**Sito e Traversata dalle cartelle.** Le pagine caricano il modello con `fetch`, quindi vanno servite da un piccolo server locale:

```
cd sito
python3 -m http.server 8000
```

Poi apri `http://localhost:8000`. Lo stesso vale per `giochi/traversata/rotta.html`, che carica anche Three.js da internet.

**Ricostruire Arcipelago.** `cd giochi/arcipelago && python3 build.py` (oppure `giochi/arcipelago-realistico`) unisce `src/`, il modello (`data/albatros.json`) e Three.js r128 (`vendor/three.min.js`) nel file unico.

## Comandi di Arcipelago

| Tasto | Azione |
| --- | --- |
| `W` `S` | Manetta. `S` a manetta zero fa la retromarcia lenta |
| `A` `D` | Timone |
| `1` `2` `3` | Manetta su pod, crociera, sprint |
| `V` | Apre e chiude la cupola. Sopra i 40 km/h si chiude da sola |
| `E` | Ormeggia, sotto i 6 km/h vicino al molo |
| `C` `M` `R` | Camera (inseguimento, alto, cockpit, libera), mappa, portata del radar |
| `N` `P` | Suono, pausa |
| `B` | Pannello sandbox |

La modalità **Sandbox** si avvia dal menu iniziale. Permette di scegliere ora e meteo, teletrasportarsi a porti, fari e isole, e attivare energia infinita, scafo indistruttibile, barca al massimo, traffico marittimo e collisioni. Non modifica la partita salvata.

## Licenze

Three.js è distribuito con licenza MIT. Per il resto del progetto non è ancora stata scelta una licenza.
