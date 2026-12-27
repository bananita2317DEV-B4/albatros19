# Versioni

Qui sono elencate le versioni che esistono come file. Le date sono quelle di salvataggio dei file. Gli stati intermedi che non sono mai stati salvati come copia non esistono e non si possono recuperare.

## Modello 3D (`modello-3d/`)

| Data | File | Note |
| --- | --- | --- |
| 15 dic | `versioni/t0.html`, `t1.html`, `t2.html`, `t3.html` | Primi prototipi del visualizzatore |
| 16 dic | `versioni/t4.html`, `t8.html` | Prototipi successivi |
| 16 dic | `versioni/*.bak`, `*.bak2` | Copie dei moduli (scafo, corpo, sistemi, interfaccia) prima delle modifiche |
| 17 dic | `versioni/*.bak3` | Copie prima delle ultime modifiche a corpo, sistemi e informazioni |
| 17 dic | `visualizzatore-albatros19.html`, `sorgenti/` | Versione finale |

## Progetto e video

| Data | File | Note |
| --- | --- | --- |
| 18 dic | `progetto/progetto-albatros-19.md` | Esportazione del documento di progetto. Non include le modifiche successive al modello 3D |
| 18 dic | `video/Albatros-19-video-showcase-completo.mp4` | Versione completa (36 MB) |
| 18 dic | `video/Albatros-19-showcase-web.mp4` | Versione per il sito (14 MB) |

## Traversata (`giochi/traversata/`)

| Data | File | Note |
| --- | --- | --- |
| 18 dic | `sorgenti/` | Prima versione del gioco |
| 22 dic | `versioni/*.bak` | Copie dei sorgenti e del modello prima dell'aggiornamento del 22 dic |
| 23 dic | `versioni/pubblicata-23dic-prima-fix-cupola.html` | Versione pubblicata in cui la cupola non si chiudeva |
| 23 dic | `versioni/pubblicata-23dic-fix-cupola.html` | Cupola corretta, vista cockpit ancora dietro il sedile |
| 24 dic | `rotta.html`, `sorgenti/` | Versione attuale, con la vista dal sedile del pilota |

## Sito (`sito/`)

| Data | File | Note |
| --- | --- | --- |
| 19-20 dic | `sorgenti/` | Sorgenti delle nove sezioni |
| 23 dic | `versioni/index-pubblicata-23dic-prima-fix-cupola.html`, `game-pubblicata-23dic-prima-fix-cupola.html` | Pagina e gioco prima della correzione della cupola |
| 23 dic | `versioni/game-pubblicata-23dic-fix-cupola.html` | Gioco con la cupola corretta |
| 24 dic | `index.html`, `game.html`, `model.html` | Versione attuale |
| 24 dic | `Albatros19-sito-offline.html` | Tutto il sito in un unico file da 25 MB, che funziona offline con un doppio clic |

Gli script in `sito/sorgenti/` (`build.py`, `mkoffline.py`) usano i percorsi della cartella di lavoro originale, quindi vanno adattati prima di rieseguirli.

## Arcipelago (`giochi/arcipelago/`)

| Data | File | Note |
| --- | --- | --- |
| 22-23 dic | `src/` | Gioco a missioni: porti, meteo, officina, rivali, regata, tempesta |
| 24 dic | `src/`, `Albatros19-Arcipelago.html` | Vista cockpit dal sedile del pilota, modalità sandbox, pulsanti su telefono in due righe |

## Arcipelago Realistico (`giochi/arcipelago-realistico/`)

| Data | File | Note |
| --- | --- | --- |
| 27 dic | `src/g1.js`, `g2.js`, `a1.js` | Pipeline grafica: HDR, texture PBR, riflessione planare, ombre, bloom, raggi di luce, grading. Commit `8345e51` |
| 27 dic | `src/a3.js`, `g3.js` | Mondo con istanze procedurali, porti e fari in PBR, gabbiani, luci. Commit `0274765` |
| 27 dic | `src/a4.js`, `a5.js`, `head.html` | Pannello grafica (tasto G) e integrazione. Commit `0ee6bb3` |
| 27 dic | `Albatros19-Arcipelago-Realistico.html`, `test/`, `README.md` | File unico offline (2,7 MB) e collaudi. Commit `4c9e1af` |

## Poster (`poster/`)

| Data | File | Note |
| --- | --- | --- |
| 24 dic | `sorgenti/`, `html/`, `png/` | Sei poster A3 (1123 x 1587 px): 205 km/h, tavola generale, energia, casa a bordo, cinque velocità, Arcipelago. Commit `598efa5` |

## Rivista statica (`rivista/statica/`)

| Data | File | Note |
| --- | --- | --- |
| 24-26 dic | `sorgenti/`, `html/`, `png/` | Venti pagine A4 (794 x 1123 px). Include le correzioni di impaginazione fatte dopo il primo controllo (numero 205 del poster, simbolo CO₂ in quarta di copertina, spaziatura di pagina 19). Commit `495b5d0` |

## Rivista interattiva 3D (`rivista/interattiva/`)

| Data | File | Note |
| --- | --- | --- |
| 26-27 dic | `src/`, `build.py`, `pages/`, `lo/`, `vendor/` | Versione 1.0: pagine che si piegano, tre luci, tre viste, lettura ingrandita, sommario cliccabile, suono, tocco. Commit `54f1ffc` |
| 26-27 dic | `Albatros19-Rivista-offline.html` | La stessa versione in un unico file da 4,8 MB, offline. Commit `58a62cb` |
| 26-27 dic | `collaudi/` | Script di collaudo (desktop, telefono, file offline). Commit `039685b` |

GitHub non ha accettato la creazione di tag in questo repository, quindi le versioni sono identificate dai commit indicati qui sopra (`git checkout <commit>`).

Le tappe intermedie della rivista interattiva (prove di piega, luci, inquadratura) non sono mai state salvate come copie, quindi non esistono come versioni: il primo stato salvato è la 1.0. Gli script in `collaudi/` e `grafica/strumenti/` partono dalla radice del repository o dalla cartella di lavoro originale: controllare i percorsi prima di rieseguirli.

## Non inclusi

Screenshot di collaudo, render PNG, clip intermedie del video, la traccia audio (`music.wav`, rigenerabile con `video/sorgenti/music.py`) e le dipendenze di sviluppo.
