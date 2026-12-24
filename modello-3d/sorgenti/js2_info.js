/* ===== Schede dei componenti (testi e dati dal progetto Albatros 19) ===== */
(function(){
const A=window.AL;
const I={};
const def=(id,layer,name,mass,x,desc,specs)=>{I[id]={layer,name,mass,x,desc,specs};};
// scafi e struttura
['s','p'].forEach(k=>def('hull_'+k,'scafi',k==='s'?'Scafo di dritta':'Scafo di sinistra',1100,8.5,
 'Scafo stretto a doppio gradino, in sandwich di carbonio con anima in schiuma PET riciclata. Contiene metà dei sistemi: un motore, metà delle celle, dell\'idrogeno e delle batterie.',
 [['Lunghezza','19,0 m fuori tutto; 17,5 m al galleggiamento (progetto)'],['Larghezza','1,15 m; interasse 3,7 m'],['Gradini','a 5,3 m e 10,2 m da poppa'],['Pescaggio a riposo','0,57 m'],['Costruzione','Carbonio, resina epossidica in parte di origine biologica']]));
def('wing','ponte','Ponte-ala',500,10.9,
 'Superficie portante tra i due scafi, lunga circa 15 m. Il piano superiore è piatto, mentre la pianta si restringe verso la punta e segue il muso del guscio; il fondo risale e il bordo d\'attacco resta sottile per ridurre la resistenza. A 205 km/h sostiene il 39% del peso. Sotto il modulo abitativo ospita cavi, serbatoi e depurazione dell\'acqua.',
 [['Area','55 m² (progetto)'],['Coefficiente di portanza','0,45'],['Portanza a 205 km/h','49 kN, il 39% del peso'],['Posizione','tra 3 e 18,0 m da poppa'],['Punta','piano piatto, bordo d\'attacco di circa 8 cm'],['Distanza dall\'acqua a riposo','0,67 m']]);
def('shell','guscio','Guscio centrale',800,10.5,
 'Carena centrale in carbonio: il modulo abitativo (4,3-9,7 m), la dorsale che scende dolcemente fino al cockpit, integrato nella stessa linea, e il muso arrotondato che poggia sul ponte-ala.',
 [['Modulo abitativo','5,4 × 3,0 m, alto 1,95 m all\'interno'],['Altezza massima','3,7 m sul tetto del modulo (punto più alto)'],['Finestre','fascia di vetro continua sui due lati'],['Accesso','sotto i 40 km/h; in sprint il modulo è chiuso']]);
def('solar','solare','Tetto solare',210,9.2,
 'Pannelli monocristallini neri integrati nella linea del tetto, dal modulo abitativo fino al cockpit. Alimentano i servizi di bordo e ricaricano la batteria.',
 [['Area','circa 30 m² (progetto)'],['Rendimento','22%'],['Potenza di picco','6,6 kWp'],['Produzione media','19 kWh al giorno (6,7 in dicembre, 31,8 in luglio)'],['Copre i servizi di bordo','da febbraio a ottobre']]);
// cockpit
def('canopy','cockpit','Canopy integrato',150,15.1,'Parabrezza e tetto in vetro che proseguono la linea della carena centrale. La cerniera è sul davanti: il vetro si solleva dal lato posteriore e si richiude con un comando nel pannello o in questa scheda. Si apre solo sotto i 40 km/h, sopra un fermo meccanico lo tiene chiuso. Si sgancia con un comando di emergenza anche a barca capovolta.',
 [['Dimensioni','3,7 m di lunghezza, fino a 2,3 m di larghezza'],['Altezza','circa 1,3 m sopra il pavimento sul posto di guida'],['Cerniera','sul davanti, a 16,9 m da poppa'],['Apertura','sotto i 40 km/h, con il vetro sollevato di circa 17°']]);
def('seats','cockpit','Sedili e cinture',130,14.7,'Il pilota siede davanti al centro, i due passeggeri affiancati dietro. Cinture a 5 punti e sedili con corsa ammortizzata.',
 [['Posti','3: 1 alla guida, 2 dietro'],['Corsa ammortizzata','100 mm (ipotesi)'],['Cinture','5 punti']]);
def('dash','cockpit','Plancia a 180°',70,16.1,'Console bassa a ferro di cavallo che avvolge il pilota da un fianco all\'altro, 0,5 m sopra il pavimento e sotto la linea del vetro: davanti non resta nessun montante o schermo alto a coprire la vista. Il quadro strumenti sta davanti al volante, ai lati due schermi inclinati verso il pilota (radar e AIS a sinistra, energia a destra). Il proiettore HUD è incassato nel piano e scrive sul parabrezza.',
 [['Forma','semicerchio di 1,24 m intorno al pilota, filo di bronzo lungo il bordo'],['Schermi','quadro strumenti da circa 15", due multifunzione da circa 12"'],['Computer di controllo','3, con voto a maggioranza'],['Radar e LiDAR','portata 800 m, circa 14 s a 205 km/h'],['Sicurezza','bussola magnetica di riserva, bocchette di sbrinamento']]);
def('helm','cockpit','Comandi di guida',20,15.7,'Sterzo elettrico (nessun collegamento meccanico) con volante a yoke aperto in alto, per non coprire la vista. A destra le due manette lineari, una per elica, e il tasto rosso protetto per lo Sprint. A sinistra il joystick per le manovre lente con i pod. Il selettore a quattro posizioni (Ormeggio, Manovra, Crociera, Sprint) gira con lo stato scelto e le manette seguono la potenza.',
 [['Sterzo','volante yoke, due palette per il trim dei flap'],['Potenza','2 manette; per lo Sprint si alza la protezione del tasto rosso'],['Manovra','joystick per i due pod a 360°'],['Arresto di emergenza','cordino di arresto agganciato al pilota'],['Dotazioni','radio VHF con microfono, interruttori, sgancio vetro a T']]);
def('cage','cockpit','Cellula di sopravvivenza',280,14.7,'Gabbia di carbonio a deformazione controllata attorno ai tre sedili, con rinforzi laterali. Davanti si appoggia alla plancia, che fa parte della struttura.',
 [['Funzione','proteggere i tre occupanti negli urti'],['Materiale','carbonio']]);
// interni
def('bed','interni','Letto matrimoniale',110,5.3,'Letto doppio a poppa, lato sinistro, con vani sotto il materasso.',[['Misure','1,9 × 1,5 m']]);
def('galley','interni','Cucina',230,6.0,'Lungo la parete di dritta: lavello, piano a induzione a 2 zone, frigorifero da 90 L e dispensa.',
 [['Piano','induzione, 2 zone (1,5 kWh al giorno)'],['Frigorifero','90 L (0,9 kWh al giorno)'],['Acqua','potabile dal serbatoio di bordo']]);
def('bath','interni','Bagno',130,8.7,'WC, doccia con recupero dell\'acqua e lavabo, in un vano a prua lato sinistro.',[['Acque nere','serbatoio da 80 L con trattamento biologico a membrana']]);
def('lounge','interni','Zona giorno',130,8.6,'Dinette con tavolo a prua, lato dritta. La porta verso il passaggio per il cockpit è sulla parete di prua.',[['Clima','pompa di calore reversibile (3,5 kWh al giorno)']]);
def('water','acqua','Acqua: serbatoi e depurazione',440,7.0,
 'Sotto il pavimento del modulo, dentro il ponte-ala: dissalatore a osmosi inversa, carboni attivi, lampada UV, rimineralizzazione e serbatoi.',
 [['Serbatoio potabile','300 L'],['Dissalatore','osmosi inversa, 60 L/h'],['Consumo di progetto','8 Wh/L; 120 L al giorno per 3 persone'],['Acque nere','80 L, trattamento biologico a membrana'],['Acque grigie','filtro e disinfezione UV']]);
// propulsione
['s','p'].forEach(k=>{const n=k==='s'?'dritta':'sinistra';
 def('motor_'+k,'propulsione','Motore e inverter ('+n+')',257,2.3,'Motore sincrono a magneti permanenti, raffreddato a liquido, con inverter al carburo di silicio.',
  [['Potenza','1,1 MW di picco per 20 minuti'],['Continua','0,5 MW (ipotesi)'],['Densità','6 kW/kg il motore, 15 kW/kg l\'inverter']]);
 def('gear_'+k,'propulsione','Riduttore e asse ('+n+')',110,1.3,'Riduttore a rapporto fisso e asse di trasmissione che esce dallo specchio di poppa.',[['Rapporto','fisso']]);
 def('prop_'+k,'propulsione','Elica di superficie ('+n+')',60,0.4,'Elica a 5 pale in bronzo al nichel-alluminio: le pale escono e rientrano in acqua, così evita i limiti di cavitazione delle eliche immerse.',
  [['Pale','5'],['Rendimento di progetto','0,70 (la fonte indica 60-70%)'],['Diametro','circa 1,0 m']]);
 def('ctl_'+k,'propulsione','Timone, interceptor e flap ('+n+')',90,1.0,'Timone bilanciato, interceptor a poppa e flap sul bordo di uscita del ponte-ala: tengono l\'assetto di beccheggio sotto la soglia di sicurezza.',
  [['Interceptor','lame regolabili sul fondo di poppa'],['Flap','sul bordo di uscita del ponte-ala']]);
 def('pod_'+k,'pod','Pod di bassa velocità ('+n+')',90,13.0,'Propulsore elettrico orientabile a 360° che esce dal fondo dello scafo. Si ritrae sopra i 20 km/h per non creare resistenza.',
  [['Potenza','30 kW'],['Orientamento','360°'],['Uso','ormeggio e manovra, fino a 8 km/h']]);
 def('fc_'+k,'celle','Celle a combustibile ('+n+')',400,4.0,'Moduli a membrana polimerica (PEM) alimentati a idrogeno. Danno la potenza di base e l\'unico scarico è acqua.',
  [['Potenza per scafo','200 kW; totale 400 kW (385 netti)'],['Efficienza','50% (la fonte indica 41-53%)'],['Massa di sistema','0,5 kW/kg (ipotesi)']]);
 def('h2_'+k,'idrogeno','Serbatoi di idrogeno ('+n+')',500,5.45,'Due serbatoi compositi di tipo IV per scafo, in vani ventilati con rilevatori di gas e valvole di sfiato a pressione.',
  [['Idrogeno per scafo','25 kg a 700 bar; totale 50 kg = 832 kWh'],['Massa serbatoi','5% dell\'idrogeno immagazzinato (ipotesi)'],['Sfiato','tubo verso il ponte']]);
 def('bat_'+k,'batterie','Batteria ('+n+')',1715,7.15,'Due stringhe indipendenti per scafo, con raffreddamento a liquido e monitor di isolamento.',
  [['Energia per scafo','257 kWh nominali; totale 514 (424 utilizzabili)'],['Densità','150 Wh/kg a livello di pacco (ipotesi)'],['Scarica in sprint','circa 2,8 C']]);
});
def('cables','impianti','Cavi e tubazioni',300,7.0,'Cavi ad alta tensione (arancio) tra batterie, celle, inverter e il collegamento tra i due scafi dentro il ponte-ala; tubazioni dell\'idrogeno (blu) e del raffreddamento (azzurro).',
 [['Collegamento tra gli scafi','cavo nel ponte-ala, a 3,6 m da poppa'],['Idrogeno','linee a doppia parete'],['Raffreddamento','a liquido: motori, inverter, batterie']]);
def('mast','dotazioni','Antenne e albero radar',90,5.6,'Si trovano a poppa del tetto, il punto più alto e senza ostacoli intorno, quindi con la vista libera a 360° e lontano dalla gabbia metallica del cockpit. L’albero con radar, AIS, VHF e antenna satellitare si alza solo a bassa velocità. La pinna bassa davanti all’albero (GNSS, 4G/5G e VHF di riserva) resta fissa, inclinata all’indietro per non disturbare il flusso.',[['Posizione','poppa del tetto, sull’asse centrale'],['Albero alzato','1,25 m sopra il tetto, 4,96 m in tutto'],['Pinna fissa','0,55 m di lunghezza, 0,17 m di altezza'],['Stato','l’albero si ritrae sopra i 20 km/h']]);
def('lidar','dotazioni','Radar e LiDAR di prua',80,17.4,'Sensori a lungo raggio sul muso: a 205 km/h danno circa 14 secondi per vedere un ostacolo.',[['Portata','800 m (ipotesi)']]);
def('lights','dotazioni','Luci di navigazione',10,10.0,'Fanale rosso a sinistra, verde a dritta e luce di testa d\'albero.',[['Colori','rosso a sinistra, verde a dritta, bianca']]);
def('hatch','dotazioni','Boccaporti, gallocce e sfiati',120,9.0,'Boccaporti di servizio sui due scafi, prese d\'aria per le celle, gallocce di ormeggio e sfiati dell\'idrogeno.',[['Boccaporti','6 per scafo']]);
A.INFO=I;
A.EXTRA=[{name:'Occupanti e bagaglio',mass:520,x:13.5}];
A.addPart=function(group,id,exp){const i=I[id]; if(!i) throw new Error('info mancante '+id);
  return A.part(group,Object.assign({id},i,{exp:exp||[0,0,0]}));};
})();
