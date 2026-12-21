const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 const ctx=await b.newContext({viewport:{width:1200,height:900}}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/index.html'); await p.fill('#team','Bubble Bobbies'); await p.click('text=Mission starten');
 // random states roundtrip
 const r=await p.evaluate(()=>{ const out=[]; const L=scLayout(); let maxlen=0;
  for(let t=0;t<300;t++){ S.done={}; S.hints={};
   L.forEach((l,c)=>{ const k=Math.floor(Math.random()*(l.P.length+1)); for(let i=0;i<k;i++) S.done[sk(c,l.P[i])]=true; if(k===l.P.length){ const h=[0,1,3][Math.floor(Math.random()*3)]; if(h) S.hints[sk(c,l.P[1])]=h+1; } l.K.forEach(s=>{ if(Math.random()<.5) S.done[sk(c,s)]=true; }); });
   const code=shortCode(); maxlen=Math.max(maxlen,code.length); const T=readShort(code);
   const same=JSON.stringify(Object.keys(S.done).sort())===JSON.stringify(Object.keys(T.done).sort()) && L.every((l,c)=>!chDoneT(c,S)||scStars(c,S)===scStars(c,T));
   if(!same) out.push(code); }
  function chDoneT(c,X){ return CH[c].steps.every((st,s)=>st.kann||X.done[sk(c,s)]); }
  // max state
  L.forEach((l,c)=>{ CH[c].steps.forEach((st,s)=>S.done[sk(c,s)]=true); S.hints[sk(c,0)]=4; }); const mx=shortCode();
  let typo=0,tests=0; const base=shortCode(); const d=base.split('_')[1];
  for(let i=0;i<d.length;i++){ if(d[i]==='-') continue; for(let x=0;x<10;x++){ if(String(x)===d[i]) continue; tests++; try{ readShort('Bubble Bobbies_'+d.slice(0,i)+x+d.slice(i+1)); }catch(e){ typo++; } } }
  let wrongTeam; try{ readShort('Andere Gruppe_'+d); wrongTeam='angenommen'; }catch(e){ wrongTeam='abgelehnt'; }
  return {fails:out.length, maxlen, mx, typo:typo+'/'+tests, wrongTeam, ex:base, lower:(()=>{try{readShort('bubble bobbies '+d.replace(/-/g,' '));return 'ok'}catch(e){return e.message}})()}; });
 console.log(JSON.stringify(r));
 // UI flow: set partial progress and transfer to new context
 await p.evaluate(()=>{ S.done={}; S.hints={}; for(let c=0;c<3;c++) CH[c].steps.forEach((st,s)=>{ if(!st.kann) S.done[sk(c,s)]=true; }); S.done[sk(3,0)]=true; S.done[sk(3,1)]=true; S.hints['1-2']=3; S.unlocked=[0,1,2,3]; save(); toMap(); });
 await p.click('#menu > button'); await p.click('text=Spielstand mitnehmen'); await p.waitForTimeout(700);
 const code=(await p.textContent('#shortcode')).trim(); await p.screenshot({path:'./short.png'});
 const before=await p.evaluate(()=>({done:Object.keys(S.done).sort(),stars:CH.map((_,c)=>chDone(c)?stars(c):0),log:Object.keys(S.log||{})}));
 const c2=await b.newContext({viewport:{width:1200,height:900}}); const q=await c2.newPage(); q.on('pageerror',e=>errs.push(e.message));
 await q.goto('http://localhost:8765/index.html'); await q.fill('#introcode',code); await q.click('text=Code übernehmen'); await q.waitForTimeout(300);
 const msg=await q.textContent('#introfb'); await q.click('#introfb button:has-text("Übernehmen")'); await q.waitForTimeout(300);
 const after=await q.evaluate(()=>({done:Object.keys(S.done).sort(),stars:CH.map((_,c)=>chDone(c)?stars(c):0),log:Object.keys(S.log||{}),team:S.team,unl:S.unlocked}));
 await q.screenshot({path:'./short_after.png'});
 await q.fill('#syncin','x').catch(()=>{});
 console.log(code, '|', msg.slice(0,90)); console.log(JSON.stringify(before), JSON.stringify(after));console.log(JSON.stringify(before)===JSON.stringify({done:after.done,stars:after.stars,log:after.log}), JSON.stringify(after.stars), after.team, after.unl, after.log);
 console.log('ERR',errs); await b.close(); })();
