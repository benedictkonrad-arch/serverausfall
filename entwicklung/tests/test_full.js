const { chromium } = require('playwright');
const FILE=process.argv[2]||'index.html';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined});
 const p=await b.newPage({viewport:{width:1200,height:900}}); const errs=[];
 p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('file://'+require('path').resolve(__dirname,'../..',FILE).replace(/\\/g,'/'));
 await p.fill('#team','Test'); await p.click('text=Mission starten');
 const E=(f,a)=>p.evaluate(f,a);
 const done=(c,s)=>E(([c,s])=>!!S.done[c+'-'+s],[c,s]);
 const go=(c,s)=>E(([c,s])=>{openCh(c);goStep(s)},[c,s]);
 const quizAns=(id,ans)=>E(([id,ans])=>{ QUIZ[id].qs.forEach((q,i)=>{ if(q.type==='mc'){document.querySelector(`input[name="${id}q${i}"][value="${ans[i]}"]`).checked=true}else $(id+'q'+i).value=ans[i]; }); quizCheck(id); },[id,ans]);
 const mis=(id,keys,code)=>E(([id,keys,code])=>{ keys.forEach((k,i)=>$(id+'k'+i).value=k); if(code)$(id+'ap').value=code; missionCheck(id); },[id,keys,code]);
 const logb=()=>E(()=>{document.querySelectorAll('select[data-a]').forEach(s=>s.value=s.dataset.a); $('heftok').checked=true; logCheck(S.ch);});
 const wissen=()=>E(()=>stepDone('x'));
 const bsSolve=id=>E(id=>{ const b=BS[id]; let g=0; while(!b.done&&g++<50) bsClick(id,Math.floor((b.lo+b.hi)/2)); },id);
 const bmRun=id=>E(id=>{ const m=BM[id]; let g=0; while(!m.done&&g++<300){ const c=cmpv(m.a[m.i],m.a[m.i+1]); bmDo(id, m.desc?c<0:c>0);} },id);
 const unlockNext=async c=>{ await E(()=>toMap()); const code=await E(c=>CH[c].code,c); const f=await E(c=>codeFound(c).join(''),c); if(f!==code) throw new Error('Code unvollständig für '+c+': '+f); if(await p.isVisible('#st'+c)) await p.click('#st'+c); await p.click(`#zu${c} .aus`); await p.fill('#code'+c,code.toLowerCase()); await p.click(`#code${c} + button`); };
 const R={};
 // K1
 await go(0,0); await E(()=>{ for(let i=0;i<12;i++) if(!A1.done) a1open(i); }); await quizAns('a1',['12']);
 await go(0,1); await E(()=>{ a2start(true); let g=0; while(!A2.done&&g++<20){ a2open(Math.floor((A2.lo+A2.hi)/2)); } });
 await go(0,2); await wissen();
 await go(0,3); for(let k=0;k<4;k++){ await bsSolve('bs'+k); await p.waitForTimeout(1600); }
 await go(0,4); await quizAns('a5',[1,'100','7',1]); await go(0,5); await logb();
 R.k1=await E(()=>chDone(0));
 await go(0,6); await bsSolve('bs7'); await quizAns('a7',['10','20','1']); R.k1kann=await done(0,6);
 await unlockNext(1);
 // K2
 await go(1,0); await E(()=>{ for(let n=0;n<10&&!B1.ok;n++) for(let i=0;i<5;i++) if(!B1.ok && B1.a[i][1]>B1.a[i+1][1]) b1sw(i); });
 await go(1,1); await bmRun('bm1'); await quizAns('b2',[1,'5']);
 await go(1,2); await wissen(); await go(1,3); for(let k=0;k<5;k++){ await bmRun('bm4'); await p.waitForTimeout(1600);} 
 await go(1,4); await E(()=>{ OW.ow5.a=[1,4,2,5,8]; }); await E(()=>{ QUIZ.b5.qs.forEach((q,i)=>{}); }); await E(()=>{ $('b5q0').value='5'; document.querySelector('input[name="b5q1"][value="1"]').checked=true; b5check(); });
 await go(1,5); await logb(); R.k2=await E(()=>chDone(1));
 await go(1,6); await bmRun('bmk'); await quizAns('bk',['10','190','19']); R.k2kann=await done(1,6);
 await unlockNext(2);
 // K3
 await go(2,0); await quizAns('c1',[0,1,0,1]); await go(2,1); await quizAns('c2',[0,0,0,0,0]);
 await go(2,2); await E(()=>{ for(let k=0;k<7;k++) c3ans(T3[C3.z-1]>C3.max); T3.forEach((x,i)=>$('c3n'+i).value=Math.min(...T3.slice(0,i+1))); c3check(); });
 await go(2,3); await mis('m31',['1101']); await go(2,4); await mis('m32',['326','55','39']); await go(2,5); await quizAns('c6',[1]); await go(2,6); await logb(); R.k3=await E(()=>chDone(2));
 await go(2,7); await mis('m33',['46,6','4']); R.k3kann=await done(2,7);
 await unlockNext(3);
 // K4
 await go(3,0); await E(()=>{ let g=0; while(!D0.fin&&g++<20) d0ans(D0L[D0.i-1]===D0T[D0.run]); D0={run:1,i:1,log:[]}; g=0; while(D0.i<=D0L.length&&g++<20) d0ans(false); d0over(true); });
 await go(3,1); await E(()=>{ for(let k=0;k<3;k++){ d1pick(k); d1put(k);} d1check(); });
 await go(3,2); await E(()=>{ const p=PZ.pz4; for(let k=0;k<D4SOL.length;k++){ const i=p.pool.findIndex(o=>o.id===k); pzAdd('pz4',i);} pzCheck('pz4'); }); await p.waitForTimeout(4000);
 await go(3,3); await wissen(); await go(3,4); await mis('m4',['292','Ort nicht in Liste']); await go(3,5); await quizAns('d5',['292','1101',1]); await go(3,6); await logb(); R.k4=await E(()=>chDone(3));
 await go(3,7); await mis('m42',['65','57']); await go(3,8); await mis('m41',['111']); R.k4kann=await done(3,8)&&await done(3,7);
 await unlockNext(4);
 // K5
 await go(4,0); await E(()=>{ cupClick('A');cupClick('Z');cupClick('B');cupClick('A');cupClick('Z');cupClick('B'); });
 await go(4,1); await E(()=>{ const p=PZ.pz5; for(let k=0;k<3;k++){ const i=p.pool.findIndex(o=>o.id===k); pzAdd('pz5',i);} pzCheck('pz5'); });
 await go(4,2); await E(()=>{ let g=0; while(IM.phase!=='fin'&&g++<100){ if(IM.phase==='dec') imDec(IM.a[IM.i-1]>IM.a[IM.i]); else imSw(IM.z); } }); R.im=await done(4,2);
 await go(4,3); await E(()=>{ Object.keys(BPO).forEach(k=>$('bp_'+k).value='0'); bpCheck(); }); await go(4,4); await mis('m5',['1 3 5 7 8 9','11']); await go(4,5); await logb(); R.k5=await E(()=>chDone(4));
 await go(4,6); await mis('m51',['6 5 4 3 2 1','15']); R.k5kann=await done(4,6);
 await unlockNext(5);
 // K6
 await go(5,0); await quizAns('f1',[0,1,2,1]);
 await go(5,1); await E(()=>{ const rows=[[1,1],[1,0],[0,1],[0,0]]; rows.forEach((r,i)=>{TT['u'+i]=!!(r[0]&&r[1]);TT['o'+i]=!!(r[0]||r[1]);TT['n'+i]=!r[0];}); ttCheck(); });
 await go(5,2); await wissen(); await go(5,3); await E(()=>{ LT=[false,true,true,true]; L4={K:true,L:true,H:false,A:false}; l4check(); });
 await go(5,4); await E(()=>{ document.querySelectorAll('.sj').forEach(x=>x.checked=['2000','2024','2400'].includes(x.value)); sjCheck(); });
 await go(5,5); await mis('m6',[],'BALKEN'); await go(5,6); await logb(); R.k6=await E(()=>chDone(5));
 await go(5,7); await mis('m62',['Kein Schaltjahr!','Schaltjahr']); await go(5,8); await mis('m61',['49']); R.k6kann=await done(5,7)&&await done(5,8);
 await unlockNext(6);
 // K7
 await go(6,0); await E(()=>zRoll(1000)); await quizAns('g1',['1/6',1]);
 await go(6,1); await E(()=>{ for(let r=1;r<=6;r++) for(let c=1;c<=6;c++) if(r+c===7) $('dg'+r+c).classList.add('sel'); dgCheck(); });
 await go(6,2); await wissen(); await go(6,3); const bad=await E(()=>Z.bad); await quizAns('g4',[bad,'Pseudozufallszahlen']);
 await go(6,4); await E(()=>{document.querySelector('input[name="g5q0"][value="1"]').checked=true;}); await mis('m7',[],'FAIR'); await go(6,5); await logb(); R.k7=await E(()=>chDone(6));
 await go(6,6); await quizAns('gk',['1/36','1/6','6/36',1]); R.k7kann=await done(6,6);
 await unlockNext(7);
 // K8
 await go(7,0); await quizAns('h1',[1,'6','18']);
 await go(7,1); await E(()=>{ ['vor','vor','vor','vor','rechts','vor','vor','vor'].forEach(c=>rbAdd('rb1','main',c)); rbRun('rb1'); }); await p.waitForTimeout(3500);
 await go(7,2); await E(()=>{ ['vor','rechts','vor','links'].forEach(c=>rbAdd('rb2','sub',c)); for(let i=0;i<4;i++) rbAdd('rb2','main','SUB'); rbRun('rb2'); }); await p.waitForTimeout(6500);
 await go(7,3); await wissen(); await go(7,4); await mis('m8',['20','7'],'MEMORY'); await go(7,5); await logb(); R.k8=await E(()=>chDone(7)); R.finBtn=await p.isVisible('text=Weiter zum Neustart (Finale)');
 await go(7,6); await E(()=>{ ['vor','vor','rechts','vor','vor','links'].forEach(c=>rbAdd('rb3','sub',c)); for(let i=0;i<3;i++) rbAdd('rb3','main','SUB'); rbRun('rb3'); }); await p.waitForTimeout(7000); R.k8kann=await done(7,6);
 await E(()=>toMap()); await p.click('button:has-text("Zum Neustart")'); await p.fill('#fin','ZMJWWBMV'); await p.click('text=Server neu starten'); R.encMsg=(await p.textContent('#sfb')).slice(0,40); await p.evaluate(()=>{$('csh').value=8;csDraw();}); R.cs=await p.textContent('#csres'); await p.screenshot({path:'./fin.png',fullPage:true}); await p.fill('#fin','rebooten'); await p.click('text=Server neu starten');
 R.cert=await p.isVisible('.cert'); R.certText=(await p.textContent('.cert')).match(/\d+ von 24.*/)[0];
 console.log(JSON.stringify(R)); console.log('ERR',errs); await b.close();
})();
