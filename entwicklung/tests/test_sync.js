const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 const ctx=await b.newContext({viewport:{width:1200,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/index.html'); await p.fill('#team','Bubble Bobbies'); await p.click('text=Mission starten');
 // simulate progress: mark chapters 0-2 done, logbook, ab notes, check results
 await p.evaluate(async()=>{ for(let c=0;c<3;c++){ CH[c].steps.forEach((st,s)=>{ if(!st.kann) S.done[sk(c,s)]=true; }); const st=CH[c].steps.find(s=>s.t==='Logbuch'); st.html(); S.log[c]=LOG[c].map(t=>t.replace(/\[\[([^\]]+)\]\]/g,(m,g)=>'<b><u>'+g.split('|')[0]+'</u></b>')); }
   S.unlocked=[0,1,2,3]; S.ab={'B3-0':true,'B3-1':true,'B4-t0':'Unsere Notiz zur Summe: startet bei 0'}; S.hints['0-3']=2;
   const buf=await (await fetch('/sb3sol_B4.sb3')).arrayBuffer().catch(()=>null); save(); toMap(); });
 const fs=require('fs'); const sol=fs.readFileSync(require('path').join(__dirname,'fixtures','B4_Listen_anwenden_Loesung.sb3'));
 await p.evaluate(()=>openWB('B4')); await p.setInputFiles('#wbab .abup input',require('path').join(__dirname,'fixtures','B4_Listen_anwenden_Loesung.sb3')); await p.waitForTimeout(600); await p.evaluate(()=>toggleWB(false));
 await p.evaluate(()=>toMap()); await p.click('#menu > button'); await p.click('text=Spielstand mitnehmen'); await p.waitForTimeout(800);
 const code=await p.inputValue('#synccode'); const qr=await p.isVisible('#ovcard svg');
 console.log('Codelänge',code.length,'QR',qr); await p.screenshot({path:'./sync.png'});
 const before=await p.evaluate(()=>JSON.stringify({done:S.done,ab:S.ab,log:Object.keys(S.log),chk:S.chk.B4.ok+'/'+S.chk.B4.n,hints:S.hints,team:S.team}));
 // 2. Gerät: Link öffnen
 const p2=await ctx.browser().newContext().then(c=>c.newPage()); p2.on('pageerror',e=>errs.push(e.message));
 await p2.goto('http://localhost:8765/index.html#s='+code.slice(5)); await p2.waitForTimeout(800); await p2.click('text=✅ Übernehmen');
 const after=await p2.evaluate(()=>JSON.stringify({done:S.done,ab:S.ab,log:Object.keys(S.log),chk:S.chk.B4.ok+'/'+S.chk.B4.n,hints:S.hints,team:S.team}));
 console.log('Link-Import identisch:', before===after, await p2.evaluate(()=>location.hash));
 // 3. Gerät: Code einfügen auf Startseite
 const p3=await ctx.browser().newContext().then(c=>c.newPage()); p3.on('pageerror',e=>errs.push(e.message));
 await p3.goto('http://localhost:8765/index.html'); await p3.fill('#introcode',code); await p3.click('text=Code übernehmen'); await p3.waitForTimeout(500); await p3.click('text=✅ Übernehmen');
 const after3=await p3.evaluate(()=>JSON.stringify({done:S.done,ab:S.ab,log:Object.keys(S.log),chk:S.chk.B4.ok+'/'+S.chk.B4.n,hints:S.hints,team:S.team}));
 console.log('Code-Import identisch:', before===after3, 'Logbuch-Text:', await p3.evaluate(()=>S.log[1][0].slice(0,60)));
 await p3.fill('#introcode','quatsch').catch(()=>{}); 
 console.log('ERR',errs); await b.close(); })();
