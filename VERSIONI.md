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

## Non inclusi

Screenshot di collaudo, render PNG, clip intermedie del video, la traccia audio (`music.wav`, rigenerabile con `video/sorgenti/music.py`) e le dipendenze di sviluppo.
