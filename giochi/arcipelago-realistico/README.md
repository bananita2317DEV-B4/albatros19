# Albatros 19 · Arcipelago Realistico

Versione a parte di Arcipelago con la grafica rifatta da zero. Le regole, le missioni, la fisica, il salvataggio e la modalità sandbox sono quelli di `../arcipelago/`. Cambia solo il modo in cui il mondo viene disegnato.

**Per giocare:** apri `Albatros19-Arcipelago-Realistico.html` con un doppio clic. È un unico file (circa 2,7 MB) che funziona offline e richiede WebGL 2. Il salvataggio è separato da quello della versione normale.

## Cosa c'è di nuovo

| Tecnica | Come è fatta |
| --- | --- |
| **Istanze procedurali** | Alberi (pini, latifoglie, palme), cespugli, ciuffi d'erba e scogli sono `InstancedMesh` generati dal terreno. Ogni isola è divisa in blocchi da 240 m e ogni blocco ha una sfera di visibilità propria, quindi vengono scartati per zona nella vista, nel riflesso e nelle ombre. L'erba sparisce con la distanza. |
| **Texture PBR procedurali** | Roccia, sabbia, erba, corteccia, legno, cemento, intonaco, tegole e lamiera sono create all'avvio nel browser (albedo, rugosità e normal map, senza file esterni). Il terreno le mescola in triplanare con tre pesi per vertice (sabbia, erba, roccia) e scurisce la sabbia bagnata sotto il livello del mare. |
| **Riflessione planare** | Una seconda vista specchiata con piano di taglio obliquo viene disegnata in una texture e letta dall'acqua con distorsione delle onde e dissolvenza verso il cielo analitico. |
| **Bloom emissivo** | La scena è in HDR (half float). Finestre, lampioni, fari, luci di navigazione e insegne superano il bianco e producono alone, con filtro di soglia anti-scintillio e 13 punti di campionamento per livello. |
| **Luce volumetrica** | Raggi di luce dal sole, nebbia in altezza con diffusione verso il sole, fasci rotanti dei fari, fari della barca e alone attorno alle luci. |
| **Color grading** | Mappatura dei toni ACES, bilanciamento in ombre e luci, saturazione, contrasto, vignettatura, grana, aberrazione cromatica e sfocatura di velocità. Quattro look: Naturale, Cinema, Vivido, Nostalgia. Il look si adatta da solo a ora d'oro, notte e tempesta. |
| **Altro** | Cielo con nubi ombreggiate, cirri, Via Lattea e luna con crateri. Mare con normal map a tre scale, schiuma a texture, caustiche nei bassi fondali e riflesso del sole e della luna. Ombre del sole che seguono la barca. Gabbiani con battito d'ali nel vertex shader. Lens flare. FXAA. |

## Opzioni grafiche

Tasto **G** (o il pulsante con il sole). Dal menu iniziale c'è anche il pulsante **Grafica**.

- **Qualità**: Basso, Medio, Alto (predefinita), Ultra. Cambia risoluzione di rendering, riflessi, ombre, raggi di luce, bloom e quantità di vegetazione. La risoluzione del terreno cambia al prossimo avvio.
- **Color grading**: quattro look.
- **Effetti**: riflessioni, bloom, raggi di luce, lens flare, ombre, erba, anti-aliasing, sfocatura di velocità.
- Se il gioco gira sotto 30 immagini al secondo la risoluzione scende, poi scende la qualità. La discesa automatica non viene salvata.
- Se il browser non offre buffer HDR il gioco passa da solo al disegno diretto, senza riflessi planari e senza bloom.

## Struttura

| File | Contenuto |
| --- | --- |
| `src/a1.js` | Renderer, cielo, oceano (shader), meteo, spruzzi, pioggia, fulmini |
| `src/g1.js` | Texture PBR procedurali, geometrie di alberi e rocce, materiali triplanari e vento |
| `src/g2.js` | Pipeline grafica: HDR, riflessione planare, ombre, bloom, raggi, nebbia, flare, grading, FXAA, qualità |
| `src/a2.js` | Suono, barca, fisica, energia |
| `src/a3.js` | Mondo: isole, porti, fari, scogli, traffico, collisioni |
| `src/g3.js` | Aloni, fasci volumetrici, gabbiani, luci di navigazione, fari della barca |
| `src/a4.js`, `src/a5.js` | Missioni, salvataggio, interfaccia, camere, sandbox, pannello grafica |
| `build.py` | Unisce i sorgenti, il modello (`data/albatros.json`) e Three.js r128 (`vendor/`) nel file unico |
| `test/` | `r1.js`, `r2.js`, `r3.js`: immagini a più ore e meteo, pannello grafica. `reg/`: i collaudi di Arcipelago ripetuti sulla versione realistica |

Ricostruire: `python3 build.py`. I collaudi usano Playwright con Chromium e rendering software (SwiftShader).

## Limiti

- I collaudi sono stati fatti solo con rendering software: le immagini sono verificate, le prestazioni su una GPU vera no.
- Con rendering software il gioco gira a pochi fotogrammi al secondo, quindi la discesa automatica di qualità scatta subito. Su una GPU normale non dovrebbe.
- Il suono non è stato modificato e non è stato ascoltato nei collaudi.
