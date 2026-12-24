/* ---------- contenuti e dati del progetto ---------- */
const ROUTES=['home','progetto','componenti','prestazioni','modello','gioco','video','sostenibilita','info'];

const REQ=[
 ['Energia sostenibile, senza CO₂','Idrogeno verde, batterie e solare; l’unico scarico è acqua','ok'],
 ['3 posti: 1 alla guida, 2 dietro','Cockpit a canopy: pilota davanti, due sedili affiancati dietro','ok'],
 ['Alta sostenibilità','Materiali riciclabili o di origine biologica, nessun biocida, batterie a seconda vita','ok'],
 ['Almeno 200 km/h','205 km/h in sprint, circa 17 minuti, acqua calma','warn'],
 ['Max 5 m di larghezza, 4-5 m di altezza, 19 m di lunghezza','4,85 m × 3,7 m (4,96 m con l’albero) × 19,0 m','ok'],
 ['Funzionamento 100%','Bilanci di potenza, energia, peso e acqua chiusi; motori, batterie e pompe ridondanti','ok'],
 ['Unità abitativa completa','Modulo di 5,4 m: cucina, letto doppio, bagno, depurazione acqua','ok'],
 ['Modalità a bassa velocità','Due pod retrattili da 30 kW: 8 km/h, circa 765 km con riserva del 20%','ok'],
 ['Facile manovrabilità','Joystick e pod a 360° a bassa velocità; assetto attivo in sprint','ok'],
 ['Pannelli solari','Circa 30 m², 6,6 kWp, circa 19 kWh al giorno in media annua','ok'],
 ['Aerodinamica','CdA 2,1 m²; il ponte-ala porta il 39% del peso a 205 km/h','ok'],
 ['Resistenza','Sandwich carbonio e schiuma; cellula di sopravvivenza per i 3 sedili','ok'],
 ['Durabilità e stabilità nei lunghi viaggi','Scafi stretti, GM 6,8 m a riposo, 5 giorni a 8 km/h; il rifornimento H₂ richiede porti attrezzati','warn'],
 ['Sicura','Idrogeno in vani ventilati, due motori indipendenti, cinture a 5 punti, canopy sganciabile','ok'],
 ['Esteticamente bella','Linea bassa e continua, tetto solare integrato, canopy a bolla','ok']
];

const DATI=[
 ['Lunghezza fuori tutto','19,0 m'],
 ['Larghezza massima','4,85 m (limite 5,0 m)'],
 ['Altezza dalla chiglia al tetto','3,7 m; 4,96 m con l’albero radar alzato'],
 ['Scafi','2, lunghi 17,5 m al galleggiamento e larghi 1,15 m; interasse 3,7 m'],
 ['Dislocamento a pieno carico','13,0 t (12.964 kg)'],
 ['Baricentro (LCG)','7,78 m da poppa, 44% della lunghezza al galleggiamento'],
 ['Pescaggio a riposo','0,57 m per scafo'],
 ['Motori elettrici','2 × 1,1 MW di picco (2,2 MW)'],
 ['Batterie','514 kWh nominali, 424 kWh utilizzabili'],
 ['Celle a combustibile','400 kW PEM (385 kW netti)'],
 ['Idrogeno','50 kg a 700 bar, pari a 832 kWh elettrici'],
 ['Pannelli solari','circa 30 m² (30,7 m² sul modello), 6,6 kWp'],
 ['Acqua dolce','300 L; produzione 60 L/h'],
 ['Sprint','205 km/h per circa 17 minuti'],
 ['Crociera veloce','55 km/h con le sole celle a combustibile'],
 ['Bassa velocità','8 km/h con due pod elettrici retrattili'],
 ['Posti','3 nel cockpit; letto doppio nel modulo abitativo']
];

/* andature: [chiave, etichetta, km/h, kW, sorgente, autonomia teorica, con riserva, nota] */
const MODES=[
 {k:'moor',lab:'Ormeggio',km:0,kw:0,src:'Pannelli solari',img:'mode_moor',w:1300,h:661,alt:'Albatros 19 all’ormeggio, con vetro aperto, pod abbassati e albero radar alzato',
  note:'Ferma all’ormeggio. Albero radar alzato, pod abbassati per le manovre. I pannelli ricaricano le batterie e le sole batterie alimentano l’alloggio per circa 43 giorni.',
  rng:'—',res:'—',dur:'43 giorni di alloggio'},
 {k:'slow',lab:'Bassa velocità',km:8,kw:11,src:'Pod · batteria',img:'mode_slow',w:1300,h:663,alt:'Albatros 19 a 8 km/h sui due pod',
  note:'8 km/h con i due pod orientabili a 360°: la barca gira su se stessa e si accosta di lato. Le eliche principali sono ferme.',
  rng:'956 km',res:'765 km',dur:'5 giorni'},
 {k:'cruise',lab:'Crociera veloce',km:55,kw:382,src:'Celle a combustibile',img:'mode_cruise',w:1300,h:535,alt:'Albatros 19 a 55 km/h con pod e albero ritratti',
  note:'55 km/h solo con le celle a combustibile, senza scaricare le batterie. Pod e albero radar sono ritratti.',
  rng:'181 km',res:'145 km',dur:'3 h 17 min'},
 {k:'sprint',lab:'Sprint',km:205,kw:1853,src:'Celle + batterie',img:'mode_sprint',w:1300,h:488,alt:'Albatros 19 in sprint a 205 km/h, scafo sollevato',
  note:'205 km/h per circa 17 minuti: il ponte-ala porta il 39% del peso, gli interceptor scendono e i flap lavorano. Eliche di superficie in presa.',
  rng:'59 km',res:'47 km',dur:'17 min'}
];
const MODES_T=[
 ['Sprint','205 km/h','Batterie + celle','1.850 kW','59 km (17 min)','47 km'],
 ['Planata veloce','80 km/h','Batterie + celle','570 kW','177 km','142 km'],
 ['Crociera veloce','55 km/h','Solo celle','380 kW','181 km','145 km'],
 ['Bassa velocità','8 km/h','Pod, celle e batterie','11 kW','956 km (5 giorni)','765 km'],
 ['Solo solare','5 km/h','Pannelli','2 kW','24 km al giorno (media annua), 58 km in luglio','—']
];

const PROP=[
 ['Motori','2 sincroni a magneti permanenti, raffreddati a liquido; 1,1 MW di picco per 20 minuti, 0,5 MW continui ciascuno (ipotesi)','367 kg'],
 ['Inverter','2 × 1,1 MW al carburo di silicio','147 kg'],
 ['Riduttori, assi, eliche','Rapporto fisso; eliche di superficie a 5 pale','520 kg'],
 ['Pod di bassa velocità','2 × 30 kW, orientabili a 360°, retrattili sopra i 20 km/h','180 kg']
];

const HAB=[
 ['Cucina','Piano a induzione a 2 zone, lavello, frigorifero da 90 L, dispensa'],
 ['Letto','Matrimoniale di 1,9 × 1,5 m con vani sotto il materasso'],
 ['Bagno','WC, doccia con recupero dell’acqua, lavabo'],
 ['Clima','Pompa di calore reversibile'],
 ['Depurazione acqua','Dissalatore a osmosi inversa da 60 L/h, filtro a carboni attivi, lampada UV, rimineralizzazione; serbatoio potabile da 300 L'],
 ['Reflui','Acque grigie filtrate e disinfettate con UV; acque nere in un serbatoio da 80 L con trattamento biologico a membrana; nessuno scarico in acque protette']
];
const LOAD=[['Clima',3.5],['Cucina',1.5],['Elettronica',1.2],['Depurazione',1.0],['Usi vari',1.0],['Frigorifero',0.9],['Luci',0.5],['Reflui',0.3]];

const MAT=[
 ['Scafi e ponte','Sandwich di carbonio, resina epossidica in parte di origine biologica, anima in schiuma PET riciclata','Massa minima con rigidezza e resistenza agli urti'],
 ['Parti a contatto con l’acqua salata','Titanio e bronzo al nichel-alluminio; nessun accoppiamento galvanico','Resistenza alla corrosione nei lunghi periodi in mare'],
 ['Antivegetativa','Rivestimento siliconico senza biocidi','Nessun veleno nell’acqua'],
 ['Interni','Sughero, lino, legno certificato FSC','Materiali rinnovabili e leggeri'],
 ['Batterie','Celle al litio ad alta potenza, a 4 stringhe sostituibili','Dopo l’uso in barca, seconda vita come accumulo fisso'],
 ['Idrogeno','Solo idrogeno verde, da elettrolisi con energia rinnovabile; serbatoi in composito di tipo IV','Nessuna CO₂ a monte del rifornimento']
];

const MASS=[
 ['Batterie, 514 kWh',3430,7.0],['Scafi e ponte (struttura)',3000,8.8],['Modulo abitativo',1100,7.0],['Idrogeno e serbatoi, 50 kg',1000,6.0],
 ['Celle a combustibile, 400 kW',800,5.4],['Cockpit, 3 sedili e canopy',650,15.6],['Ausiliari, controllo, sicurezza',600,8.0],['Riduttori, assi, eliche',520,1.6],
 ['Persone e bagaglio',520,13.5],['Motori e inverter',514,2.6],['Acqua, dissalatore, reflui',440,7.5],['Pannelli solari',210,8.0],['Pod di bassa velocità',180,13.0]
];

/* velocità massima [L/D][rendimento elica 0,60 / 0,65 / 0,70] */
const SENS=[[4.5,158,171,184],[5.0,176,190,205],[5.5,193,209,225],[6.0,211,228,246]];

const NEXT=[
 ['CFD e vasca','Simulare lo scafo a gradino con ponte-ala e provare un modello in vasca, per confermare L/D.'],
 ['Eliche','Misurare il rendimento delle eliche di superficie su un modello a 100 nodi equivalenti.'],
 ['Potenza','Se L/D è sotto 5,7, passare a motori da 1,25 MW (circa 70 kg in più, stima).'],
 ['Fornitori','Confermare con i fornitori batterie, celle e serbatoi.'],
 ['Rischi','Analisi dei pericoli dell’idrogeno e del carico strutturale da urto; stima dei costi e piano di certificazione.']
];

const SOURCES=[
 ['Electrek, record elettrico dell’Università di Princeton','183 km/h con un idroplano D-Stock e un motore da 150 kW.','https://electrek.co/2023/10/27/world-top-speed-record-for-electric-powerboat-shattered-by-university-team/'],
 ['Porsche Newsroom, Frauscher x Porsche 850 Fantom','49,84 nodi (92,3 km/h) di media con una propulsione fino a 400 kW.','https://newsroom.porsche.com/en/2025/products/porsche-frauscher-850-fantom-monaco-energy-boat-challenge-40075.html'],
 ['Scaling for speed on the water (arXiv)','Limiti di cavitazione delle eliche immerse; eliche di superficie con rendimento di picco del 60-70%.','https://arxiv.org/pdf/1602.00900'],
 ['Yachting Monthly, guida ai dissalatori','20-60 L/h con recupero di energia a 4-5 Wh/L; unità ad alta pressione da 2 a 3 volte tanto.','https://www.yachtingmonthly.com/gear/everything-you-need-to-know-about-watermakers-92817'],
 ['MARAD, Nautilus Phase I Report','Efficienza delle celle PEM del 41-53%; potere calorifico dell’idrogeno di 119,96 MJ/kg.','https://www.maritime.dot.gov/sites/marad.dot.gov/files/2023-10/Final%20Final%20Final%20Final%20Nautilus%20Phase%20I%20Report.pdf']
];

const CMP=[
 ['Albatros 19 (progetto)','Sprint 205 km/h','Celle + batterie, 2,2 MW installati','Concetto: non costruito, non provato'],
 ['Record elettrico, idroplano D-Stock','183 km/h','Motore da 150 kW','Record dichiarato nella fonte (Electrek)'],
 ['Frauscher x Porsche 850 Fantom','92,3 km/h di media','Propulsione fino a 400 kW','Barca da regata (Porsche Newsroom)']
];

const FAQ=[
 ['Può davvero fare 200 km/h?','Sulla carta sì, per circa 17 minuti e solo in acqua calma: servono 1.853 kW, di cui 1.470 dalle batterie. Il risultato dipende da due numeri non verificati: il rapporto portanza/resistenza (L/D 6) e il rendimento dell’elica (0,70). Con L/D 5 e rendimento 0,60 si scende a 176 km/h. Per saperlo davvero servono CFD e una prova in vasca.'],
 ['Perché non usa i foil?','A 205 km/h (110 nodi) i foil convenzionali cavitano. La portanza viene invece da scafi a doppio gradino e da un ponte-ala che porta il 39% del peso. Sul modello lo scafo si solleva di 0,45 m.'],
 ['Dove si rifornisce l’idrogeno?','Il rifornimento a 700 bar richiede porti attrezzati, che oggi sono pochi. Il progetto non include produzione a bordo. A 8 km/h la barca naviga cinque giorni e l’alloggio vive 43 giorni sulle batterie, ma per tratte lunghe il limite è l’idrogeno.'],
 ['Quanto costa?','Il costo non è stato stimato. Fa parte dei prossimi passi, insieme al piano di certificazione.'],
 ['Zero CO₂ vuol dire a emissioni zero?','Vuol dire nessuna CO₂ in esercizio: l’unico scarico è acqua. Carbonio e batterie hanno un costo di produzione che il progetto riduce con riciclo e seconda vita, senza azzerarlo. L’idrogeno è verde solo se prodotto con energia rinnovabile.'],
 ['Si può costruire?','Non ancora. È un progetto concettuale con bilanci chiusi e ipotesi dichiarate. Per costruirlo servono CFD, vasca, un prototipo in scala, conferme dai fornitori e un percorso di omologazione dedicato, perché nessuna categoria standard copre una barca abitabile a 200 km/h.']
];

const GLOSS=[
 ['Ponte-ala','Superficie portante tra i due scafi: tiene insieme la barca e, ad alta velocità, ne sostiene il 39% del peso.'],
 ['Catamarano a gradino','Due scafi stretti con interruzioni nel fondo, i gradini, che riducono la superficie bagnata in planata.'],
 ['L/D','Rapporto tra portanza e resistenza: più è alto, meno potenza serve per la stessa velocità.'],
 ['CdA','Coefficiente di resistenza per l’area frontale: dice quanto l’aria frena la barca. Qui 2,1 m².'],
 ['PEM','Cella a combustibile a membrana polimerica: trasforma idrogeno e ossigeno in elettricità e acqua.'],
 ['kWp','Potenza di picco dei pannelli solari in condizioni standard. Qui 6,6 kWp.'],
 ['C (di scarica)','Velocità di scarica della batteria rispetto alla sua capacità: 2,8 C vuol dire svuotarla in circa 21 minuti.'],
 ['GM','Altezza metacentrica: misura la stabilità a riposo. Più è grande, più la barca resiste a inclinarsi. Qui 6,8 m.'],
 ['LCG','Posizione longitudinale del baricentro, misurata dalla poppa. Qui 7,78 m.'],
 ['Interceptor','Lame regolabili sul fondo di poppa che modificano l’assetto di beccheggio.'],
 ['Eliche di superficie','Eliche con le pale che escono e rientrano in acqua: evitano i limiti di cavitazione di quelle immerse.'],
 ['Cavitazione','Formazione di bolle di vapore sulle pale ad alta velocità: consuma l’elica e ne riduce la spinta.'],
 ['CFD','Simulazione fluidodinamica al computer del flusso intorno a scafo e ponte.'],
 ['EPIRB','Radiofaro di emergenza che segnala la posizione via satellite.'],
 ['AIS e DSC','Sistemi di identificazione e di chiamata digitale via radio, per evitare collisioni e chiedere aiuto.'],
 ['GNSS RTK','Posizionamento satellitare di precisione, usato per l’attracco assistito.']
];

const STATUS=[
 ['Fatto','Concetto','Requisiti verificati, bilanci chiusi, modello 3D, gioco, video e questo sito.',true],
 ['Proposto','CFD e vasca','Conferma di portanza/resistenza e rendimento delle eliche.',false],
 ['Proposto','Modello in scala','Prototipo per prove di assetto, sprint e controllo attivo.',false],
 ['Proposto','Barca prototipo','Costruzione con fornitori confermati per batterie, celle e serbatoi.',false],
 ['Proposto','Omologazione','Percorso di certificazione dedicato per una barca abitabile a 200 km/h.',false]
];

const LOG=[
 ['Rev. A','Documento di progetto: requisiti, bilanci di potenza, energia, pesi e rischi.'],
 ['Rev. B','Modello 3D: cockpit integrato, vetro apribile, antenna a poppa, ponte-ala rastremato, plancia a 180° con comandi realistici, modulo abitativo arretrato di 0,8 m.'],
 ['Rev. C','Video di presentazione (1:34) e gioco di guida Traversata con cinque stati di mare.'],
 ['Rev. D','Questo sito: documentazione, catalogo, calcolatori, modello, gioco e video in un unico posto.']
];

const CHAPS=[
 [0,'Titolo','La barca in mare e il nome del progetto.','ch_titolo'],
 [5,'Esterno','Giro attorno allo scafo: 19 m di lunghezza, 4,85 m di larghezza.','ch_esterno'],
 [16,'Scafi e ponte-ala','Due scafi a gradino e il ponte che li unisce.','ch_scafi'],
 [24,'Tetto solare','I pannelli integrati nella linea del tetto.','ch_solare'],
 [30,'Cockpit','Canopy a bolla, sedili e plancia a 180°.','ch_cockpit'],
 [41,'Interni','Cucina, letto, bagno e zona giorno.','ch_interni'],
 [53,'Sistemi','Batterie, celle, idrogeno e propulsione.','ch_sistemi'],
 [64,'Quattro andature','Dall’ormeggio allo sprint a 205 km/h.','ch_modi'],
 [83,'Scheda tecnica','I numeri principali.','ch_scheda'],
 [90,'Finale','L’ultima inquadratura.','ch_finale']
];
const VID_END=94.5;

const SEAS=[
 {k:'calmo',n:'Calmo',s:'Forza 2 · onde 0,4 m',lv:1,d:'Onde corte e vento leggero. Il mare per imparare.',img:'game_calmo'},
 {k:'mosso',n:'Mosso',s:'Forza 4 · onde 1,3 m',lv:2,d:'La barca comincia a muoversi sotto di te.',img:'game_mosso'},
 {k:'agitato',n:'Agitato',s:'Forza 6 · onde 3,2 m',lv:3,d:'Onde lunghe, schiuma e pioggia leggera. Scegli la potenza con cura.',img:'game_agitato'},
 {k:'tempesta',n:'Tempesta',s:'Forza 9 · onde 6,5 m',lv:5,d:'Pioggia, fulmini e onde di sei metri e mezzo. Ogni colpo conta.',img:'game_tempesta'},
 {k:'notte',n:'Notte',s:'Forza 3 · onde 1,0 m',lv:2,d:'Mare quasi calmo, ma al buio: contano la lampada di prua e la bussola.',img:'game_notte'}
];

const SOLAR_H=[1.8,2.6,3.8,4.8,5.8,6.4,6.7,5.9,4.6,3.1,1.9,1.4];
const MONTHS=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const MON3=['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];

/* costanti del bilancio */
const K={ETOT:1256,EBAT:424,EH2:832,FC:385,KWP:6.6,SYS:0.72,H2KWH:16.65,ETA_EL:0.94,LOAD:9.9,WEIGHT_KG:12964,L:19};
