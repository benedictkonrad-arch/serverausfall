// Farbige Bilder der Arbeitsblätter rendern (wird von farbe.py aufgerufen).
// node bilder.js <index.html> <assets-ordner> <ziel-ordner> [Schlüssel ...]
// Jeder Schlüssel (z. B. B5_18) ist das n-te Bild in data198.txt.
//   sb:   Scratch-Skript für sbScript (Stapelblöcke)
//   rep:  einzelner Reporter / Bedingung (sbParse)
//   html: freies HTML; <sb-k>kat:Text</sb-k> = Stapelblock, <sb-r>{kat:Text}</sb-r> = Reporter
//   breite: Anzeigebreite im Arbeitsblatt (px); ohne Angabe = natürliche Größe
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [,,INDEX,ASSETS,ZIEL,...NUR]=process.argv;

// Leeres Eingabefeld: geschützte Leerzeichen, damit das weiße Oval Höhe bekommt
const L='(   )';
const C={lst:'#FF661A',op:'#59C059',sns:'#5CB1D6',my:'#FF6680',mydk:'#FF4D6A',var:'#FF8C1A',blau:'#4C97FF',dlg:'#855CD6',text:'#575E75',gruen:'#3BA55C'};
const A=(projekt,name)=>{ const d=path.join(ASSETS,projekt); const f=fs.readdirSync(d).find(x=>x.slice(0,x.lastIndexOf('.'))===name);
  if(!f) throw new Error('Asset fehlt: '+projekt+'/'+name);
  const typ=f.endsWith('.svg')?'image/svg+xml':'image/png'; return `data:${typ};base64,`+fs.readFileSync(path.join(d,f)).toString('base64'); };
const img=(projekt,name,stil)=>`<img src="${A(projekt,name)}" style="display:block;${stil||''}">`;
const reihe=(inhalt,gap=10,stil='')=>`<div style="display:flex;align-items:center;gap:${gap}px;${stil}">${inhalt}</div>`;
const knoepfe=(projekt,namen,h=44)=>reihe(namen.map(n=>img(projekt,n,`height:${h}px`)).join(''),12);

// ---------- Scratch-Dialoge ----------
const dialog=(titel,inhalt,w)=>`<div style="width:${w}px;border-radius:8px;overflow:hidden;font:13px Helvetica,Arial,sans-serif;background:#fff;border:1px solid #0002">
 <div style="background:${C.dlg};color:#fff;font-weight:700;text-align:center;padding:11px;position:relative">${titel}<span style="position:absolute;right:10px;top:7px;width:22px;height:22px;border-radius:50%;background:#0002;line-height:22px;font-size:12px">✕</span></div>
 <div style="padding:14px 18px;color:${C.text}">${inhalt}</div></div>`;
const btns=`<div style="text-align:right;margin-top:14px"><span style="display:inline-block;border:1px solid #ccc;border-radius:6px;padding:7px 12px;font-weight:700;margin-right:6px">Abbrechen</span><span style="display:inline-block;background:${C.dlg};color:#fff;border-radius:6px;padding:7px 18px;font-weight:700">OK</span></div>`;
const oval=(w=22)=>`<span style="display:inline-block;width:${w}px;height:18px;border-radius:9px;background:#fff;vertical-align:middle"></span>`;
const hex=(w=26,farbe='#fff')=>`<span style="display:inline-block;width:${w}px;height:18px;background:${farbe};vertical-align:middle;clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 50%,calc(100% - 8px) 100%,8px 100%,0 50%)"></span>`;
const myBlock=(inhalt,stil='')=>`<span style="display:inline-flex;align-items:center;gap:5px;background:${C.my};color:#fff;font-weight:600;padding:6px 9px;border-radius:5px;${stil}">${inhalt}</span>`;

// ---------- Diagramme und Tabellen ----------
function bubbleTabelle(){
  const zelle=(v,s)=>{ const st={b:`background:${C.blau};color:#fff`,s:`background:#fff;color:#222;border:2px solid ${C.lst}`,f:`background:${C.op};color:#fff`}[s];
    return `<span style="display:inline-flex;width:26px;height:26px;align-items:center;justify-content:center;border-radius:5px;font-weight:700;box-sizing:border-box;${st}">${v}</span>`; };
  const zeile=(d,t,cells,tausch,bg)=>{ let h=''; cells.forEach((c,i)=>{ h+=zelle(c[0],c[1]); if(i<3) h+=`<span style="width:20px;text-align:center;color:${C.lst};font-weight:900">${tausch===i?'⇄':''}</span>`; });
    return `<div style="display:flex;align-items:center;padding:4px 8px;background:${bg}"><b style="width:96px">${d}</b><span style="width:64px">${t}</span>${h}</div>`; };
  const P=s=>s.split(' ').map(x=>[x[0],x[1]]);
  const g1='#EEF4FF',g2='#FFF3EA',g3='#EEF8EE';
  return `<div style="font:13px Helvetica,Arial,sans-serif;color:#333;width:340px">
   ${zeile('<span style="white-space:nowrap">Liste n = 4</span>','',P('7b 5b 4b 1b'),-1,'transparent')}
   <div style="height:6px"></div>
   ${zeile('1. Durchgang','1. Tausch',P('5s 7s 4b 1b'),0,g1)}${zeile('','2. Tausch',P('5b 4s 7s 1b'),1,g1)}${zeile('','3. Tausch',P('5b 4b 1s 7s'),2,g1)}
   <div style="height:6px"></div>
   ${zeile('2. Durchgang','4. Tausch',P('4s 5s 1b 7f'),0,g2)}${zeile('','5. Tausch',P('4b 1s 5s 7f'),1,g2)}
   <div style="height:6px"></div>
   ${zeile('3. Durchgang','6. Tausch',P('1s 4s 5f 7f'),0,g3)}
   <div style="height:6px"></div>
   ${zeile('','',P('1f 4f 5f 7f'),-1,'transparent')}</div>`;
}
function suchSchema(){
  const box=t=>`<div style="background:${C.lst};color:#fff;border-radius:6px;padding:5px 0;width:58px;text-align:center;font-weight:700;line-height:1.25">Element<br><span style="font-weight:600">${t}</span></div>`;
  const spalten=[['i = 1','= e?'],['i = 1+1','= e?'],['i = …','= e?'],null,['i = …','= e?'],['i = n−1','<span style="background:'+C.op+';color:#fff;border-radius:4px;padding:2px 8px">= e ✓</span>'],['i = n','<b style="color:'+C.gruen+';white-space:nowrap">Ausgabe: Position i</b>']];
  return `<div style="display:flex;gap:8px;align-items:flex-start;font:12px Helvetica,Arial,sans-serif;color:#333">${spalten.map(s=>s?`<div style="display:flex;flex-direction:column;align-items:center;gap:8px">${box(s[0])}<div style="font-weight:700;height:20px;display:flex;align-items:center">${s[1]}</div></div>`:`<div style="padding-top:14px;color:${C.lst};font-size:18px;font-weight:900;letter-spacing:2px">···</div>`).join('')}</div>`;
}
function pyramide(){
  let h='';
  for(let s=2;s<=12;s++){ const paare=[]; for(let a=Math.max(1,s-6);a<=Math.min(6,s-1);a++) paare.push(`${a}+${s-a}`);
    h+=`<div style="display:flex;flex-direction:column-reverse;align-items:center;gap:2px"><b style="font-size:14px;color:#333;margin-top:3px">${s}</b>${paare.map(p=>`<span style="background:${C.blau};color:#fff;border-radius:3px;width:31px;text-align:center;font-size:10.5px;font-weight:700;padding:2px 0">${p}</span>`).join('')}</div>`; }
  return `<div style="display:flex;gap:2px;align-items:flex-end;font-family:Helvetica,Arial,sans-serif">${h}</div>`;
}
function histogramm(titel,werte,max,schritt,linie){
  const W=200,H=190,l=42,r=6,t=28,b=34,pw=W-l-r,ph=H-t-b,y=v=>t+ph*(1-v/max);
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica,Arial,sans-serif" font-size="10" fill="${C.text}">`;
  for(let v=0;v<=max;v+=schritt) s+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="#E3E5EC"/><text x="${l-4}" y="${y(v)+3.5}" text-anchor="end">${v}</text>`;
  const bw=pw/6;
  werte.forEach((v,i)=>{ const x=l+i*bw+3, w=bw-6, yy=y(v), rr=Math.min(4,(t+ph-yy)/2);
    s+=`<path d="M${x},${t+ph} V${yy+rr} Q${x},${yy} ${x+rr},${yy} H${x+w-rr} Q${x+w},${yy} ${x+w},${yy+rr} V${t+ph} Z" fill="${C.blau}"/><text x="${x+w/2}" y="${t+ph+13}" text-anchor="middle">${i+1}</text>`; });
  s+=`<line x1="${l}" x2="${W-r}" y1="${y(linie)}" y2="${y(linie)}" stroke="${C.lst}" stroke-width="2"/>`;
  s+=`<line x1="${l}" x2="${W-r}" y1="${t+ph}" y2="${t+ph}" stroke="#9AA0B3"/>`;
  s+=`<text x="${l+pw/2}" y="14" text-anchor="middle" font-size="12.5" font-weight="700" fill="#333">${titel}</text>`;
  s+=`<text x="${l+pw/2}" y="${H-4}" text-anchor="middle">Augenzahl</text><text transform="translate(10 ${t+ph/2}) rotate(-90)" text-anchor="middle">Anzahl Würfe</text></svg>`;
  return s;
}
function zettel(){
  return `<div style="position:relative;width:290px;padding:30px 22px 20px;background:#FFF39A;box-shadow:3px 4px 0 #0002;transform:rotate(-1deg);font:15px 'Segoe Print','Comic Sans MS',cursive;color:#2b2b2b;line-height:1.35">
   <div style="position:absolute;top:-6px;right:70px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ff8a80,#d32f2f 60%,#8e1b1b);box-shadow:2px 3px 3px #0004"></div>
   <div style="font:800 24px Helvetica,Arial,sans-serif;color:${C.lst}">EXTRA</div>
   <div style="font-size:24px;margin-bottom:8px">Schaltjahre</div>
   <p style="margin:0 0 8px">Schaltjahre sind durch 400 oder 4 teilbar. Jahre, die durch 100 teilbar sind, sind keine Schaltjahre.</p>
   <p style="margin:0 0 8px">Erstelle ein Programm, das nach einer Jahreszahl fragt und ausgibt, ob es sich um ein Schaltjahr handelt oder nicht.</p>
   <p style="margin:0">Arbeite dabei mit nur einer Abfrage und nutze die Operatoren UND, ODER, NICHT und mod.</p></div>`;
}
const ergebnis=v=>`<div style="margin-top:8px;align-self:center;position:relative;background:#fff;border:1px solid #C9CDD8;border-radius:6px;padding:3px 14px;font:600 13px Helvetica,Arial,sans-serif;color:#333;box-shadow:0 2px 4px #0001">${v}<span style="position:absolute;top:-6px;left:50%;margin-left:-5px;width:10px;height:10px;background:#fff;border-left:1px solid #C9CDD8;border-top:1px solid #C9CDD8;transform:rotate(45deg)"></span></div>`;
const spalte=(inhalt)=>`<div style="display:flex;flex-direction:column;align-items:center">${inhalt}</div>`;
const leer=hex(28,'#3E9A3E');

const P={B3:'B3_Meine_Staedte_Start',B4:'B4_Listen_anwenden_Start',B5:'B5_Gemeinden_finden_Start',B6:'B6_BubbleSort_Start',B7:'B7_Farbbalken_Start',B8:'B8_Wuerfelspiel_Start',B9:'B9_Memory_Start'};
const zahlen=['eins','zwei','drei','vier','fuenf','sechs'];

const BILDER={
 B3_01:{breite:200,html:()=>dialog('Neue Liste',`<div style="font-weight:700;margin-bottom:6px">Neuer Listenname:</div>
   <div style="border:2px solid ${C.dlg};border-radius:6px;padding:7px 10px;box-shadow:0 0 0 3px ${C.dlg}33">meine Liste</div>
   <div style="display:flex;gap:14px;margin:12px 0 4px;font-size:12px"><span><b style="color:${C.dlg}">◉</b> Für alle Figuren</span><span>○ Nur für diese Figur</span></div>${btns}`,280)},
 B3_02:{sb:["sns:frage (What's your name?) und warte"]},
 B3_03:{sb:['lst:füge (Ding) zu [meine Liste] hinzu']},
 B3_04:{sb:['lst:lösche alles aus [meine Liste]']},
 B3_05:{rep:'{lst:Länge von [meine Liste]}'},
 B3_06:{rep:'{lst:Element (1) von [meine Liste]}'},
 B3_07:{rep:'{lst:Nummer von (Ding) in [meine Liste]}'},
 B3_08:{rep:'⟨lst:[meine Liste] enthält (Ding) ?⟩'},
 B3_09:{breite:200,foto:1,html:()=>img(P.B3,'Stadt','width:480px;background:#fff')},
 B3_10:{breite:300,html:()=>knoepfe(P.B3,['Button_Werte_hinzufuegen','Button_Werte_loeschen'])},

 B4_11:{sb:['lst:ersetze Element (1) von [meine Liste] durch (Ding)']},
 B4_12:{sb:['lst:füge (Ding) bei (1) in [meine Liste] ein']},
 B4_13:{sb:['lst:lösche (1) aus [meine Liste]']},
 B4_14:{html:()=>`<div style="display:grid;grid-template-columns:auto auto;gap:12px 26px">${['+','*','-','/'].map(o=>`<sb-r>{op:${L} ${o} ${L}}</sb-r>`).join('')}</div>`},
 B4_15:{html:()=>reihe(`${['=','&gt;','&lt;'].map(o=>`<sb-r>⟨op:${L} ${o} (50)⟩</sb-r>`).join('')}`,14)},
 B4_16:{breite:200,foto:1,html:()=>img(P.B4,'EMS-Kraus_Tafel','width:480px')},
 B4_17:{breite:200,html:()=>`<div style="width:240px;padding:12px 0;border-radius:8px;background:url(${A(P.B4,'EMS-Kraus_Tafel')}) center/cover;display:flex;flex-direction:column;align-items:center;gap:10px">${['Button_Summe','Button_Maximum','Button_Minimum'].map(n=>img(P.B4,n,'height:44px')).join('')}</div>`},

 B5_18:{breite:450,html:suchSchema},
 B5_19:{rep:'{lst:Element ({var:meine Variable}) von [meine Liste]}'},
 B5_20:{rep:'⟨op:(apple) enthält (a) ?⟩'},
 B5_21:{rep:'{op:Zeichen (1) von (apple)}'},
 B5_22:{breite:150,foto:1,html:()=>img(P.B5,'Baden-Wuerttemberg','width:480px')},
 B5_23:{breite:290,html:()=>knoepfe(P.B5,['Button_Gemeinde_suchen2','Button_Anfangsbuchstabe'])},

 B6_24:{breite:300,html:bubbleTabelle},
 B6_25:{breite:200,foto:1,html:()=>img(P.B6,'BubbleSort','width:480px')},
 B6_26:{breite:290,html:()=>knoepfe(P.B6,['Button_Liste-befuellen','Button_Werte-sortieren'])},

 B7_27:{html:()=>reihe(`<span class="sbs" style="margin:0"><span class="sbbool" style="background:${C.op}">${leer} und ${leer}</span></span><span class="sbs" style="margin:0"><span class="sbbool" style="background:${C.op}">${leer} oder ${leer}</span></span><span class="sbs" style="margin:0"><span class="sbbool" style="background:${C.op}">nicht ${leer}</span></span>`,14)},
 B7_28:{html:()=>reihe(spalte(`<sb-r>{op:${L} mod ${L}}</sb-r>`)+spalte('<sb-r>{op:(10) mod (2)}</sb-r>'+ergebnis(0))+spalte('<sb-r>{op:(10) mod (3)}</sb-r>'+ergebnis(1)),22,'align-items:flex-start')},
 B7_29:{breite:190,foto:1,html:()=>img(P.B7,'Farben','width:480px;background:#fff')},
 B7_30:{breite:290,html:()=>reihe(img(P.B7,'Mann_laeuft','height:90px')+img(P.B7,'Mann_sitzt','height:90px')+`<div style="display:flex;flex-direction:column;gap:12px">${['Balken_blau','Balken_rot','Balken_gelb'].map(n=>img(P.B7,n,'width:170px')).join('')}</div>`,12)},
 B7_31:{breite:240,html:zettel},

 B8_32:{breite:260,html:pyramide},
 B8_33:{breite:230,html:()=>`<div style="display:grid;grid-template-columns:auto auto;gap:6px 10px;background:#fff">${histogramm('30 Würfe',[4,5,2,6,6,7],7,1,5)}${histogramm('300 Würfe',[61,44,46,44,57,48],70,10,50)}${histogramm('3000 Würfe',[518,500,485,498,472,527],700,100,500)}${histogramm('30000 Würfe',[4990,4985,4995,5010,5040,4980],7000,1000,5000)}</div>`},
 B8_34:{rep:'{op:Zufallszahl von (1) bis (10)}'},
 B8_35:{breite:200,foto:1,html:()=>img(P.B8,'Tisch_Wuerfelspiel2','width:480px')},
 B8_36:{breite:290,html:()=>reihe(zahlen.map(z=>img(P.B8,'Wuerfel_weiss_'+z,'height:52px')).join(''),8)},
 B8_37:{breite:290,html:()=>reihe(zahlen.map(z=>img(P.B8,'Wuerfel_blau_'+z,'height:52px')).join(''),8)},

 B9_38:{html:()=>{ const hut=inhalt=>`<span class="sbs" style="margin:0"><div class="sbk hat" style="background:${C.my};padding-bottom:9px">Definiere ${inhalt}</div></span>`;
   const proto=inhalt=>`<span style="display:inline-flex;align-items:center;gap:5px;background:${C.mydk};border:1px solid #0003;border-radius:5px;padding:5px 8px">${inhalt}</span>`;
   const par=n=>`<span class="sbrep" style="background:${C.my}">${n}</span>`;
   return `<div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start">${reihe('<sb-k>my:mein Block</sb-k>'+hut(proto('mein Block')),26)}<sb-k>my:Figur zu x: ${L} y: ${L} bewegen</sb-k>${hut(proto(`Figur zu x: ${par('x')} y: ${par('y')} bewegen`))}</div>`; }},
 B9_39:{breite:330,html:()=>dialog('Neuer Block',`
   <div style="background:#F9F9FB;border-radius:6px;padding:16px 0 22px;text-align:center;position:relative"><div style="font-size:14px;margin-bottom:4px;margin-left:120px">🗑</div>
    ${myBlock(`text ${oval()} text ${oval()}`,'font-size:12px;box-shadow:0 0 0 2px #fff,0 0 0 4px '+C.my)}</div>
   <div style="display:flex;gap:10px;margin-top:14px">${[[myBlock(oval(26),'padding:6px 10px'),'Eingabefeld hinzufügen','Zahl oder Text'],[myBlock(hex(30),'padding:6px 8px'),'Eingabefeld hinzufügen','Wahrheitswert'],[myBlock('text','font-size:11px'),'Beschriftung hinzufügen','']].map(k=>`<div style="flex:1;border:1px solid #D9DCE5;border-radius:6px;padding:12px 6px;text-align:center;font-size:12px"><div style="margin-bottom:8px">${k[0]}</div><b style="color:#333">${k[1]}</b><br>${k[2]}</div>`).join('')}</div>
   <div style="margin-top:12px;font-size:12px">☐ Ohne Bildschirmaktualisierung laufen lassen</div>${btns}`,440)},
 B9_40:{breite:200,foto:1,html:()=>img(P.B9,'Tischplatte','width:480px')},
 B9_41:{breite:290,html:()=>{ const k=n=>img(P.B9,'Karte_'+n,'height:56px');
   return `<div style="display:flex;flex-direction:column;gap:8px">${reihe(['Chip','Computer','Kamera','Controller','Smartphone'].map(k).join(''),8)}${reihe(['Kopfhoerer','Lautsprecher','Maus','Telefon','Uhr','blau'].map(k).join(''),8)}</div>`; }},
};

(async()=>{
  const keys=Object.keys(BILDER).filter(k=>!NUR.length||NUR.includes(k));
  const b=await chromium.launch({channel:'msedge'});
  const p=await b.newPage({viewport:{width:1400,height:1000},deviceScaleFactor:2});
  const fehler=[]; p.on('pageerror',e=>fehler.push(e.message));
  await p.goto('file:///'+path.resolve(INDEX).replace(/\\/g,'/'));
  const infoPfad=path.join(ZIEL,'info.json'); const info=fs.existsSync(infoPfad)?JSON.parse(fs.readFileSync(infoPfad,'utf8')):{};
  for(const k of keys){ const s=BILDER[k];
    const html=s.html?s.html():'';
    await p.evaluate(([s,html])=>{
      let h; if(s.sb) h=sbScript(s.sb); else if(s.rep) h=`<span class="sbs" style="margin:0">${sbParse(s.rep)}</span>`; else h=html;
      document.documentElement.style.background='transparent'; document.body.style.cssText='background:transparent;margin:0';
      document.body.innerHTML=`<div id="x" style="display:inline-block;padding:${s.foto?0:3}px">${h}</div>`;
      document.querySelectorAll('sb-k').forEach(e=>{ e.outerHTML=`<span class="sbs" style="margin:0">${sbLine(e.textContent)}</span>`; });
      document.querySelectorAll('sb-r').forEach(e=>{ e.outerHTML=`<span class="sbs" style="margin:0">${sbParse(e.textContent)}</span>`; });
    },[{sb:s.sb,rep:s.rep,foto:s.foto},html]);
    await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
    const el=await p.$('#x'); const box=await el.boundingBox();
    await el.screenshot({path:path.join(ZIEL,k+'.png'),omitBackground:true});
    info[k]={breite:s.breite||Math.round(box.width), qualitaet:s.foto?80:88};
    console.log(k, Math.round(box.width)+'×'+Math.round(box.height), '->', info[k].breite+'px');
  }
  fs.writeFileSync(infoPfad,JSON.stringify(info,null,1));
  await b.close();
  if(fehler.length){ console.error('Fehler auf der Seite:',fehler); process.exit(1); }
})().catch(e=>{console.error(e);process.exit(1)});
