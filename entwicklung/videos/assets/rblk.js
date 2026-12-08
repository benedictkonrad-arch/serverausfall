const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:1400,height:900},deviceScaleFactor:2});
await p.goto('file:///home/claude/escape/kampagne9.html');
const L={
 b1:['var:setze [Zwischenspeicher] auf ({lst:Element ({var:Index i}) von [Meine Liste]})'],
 b2:['lst:ersetze Element ({var:Index i}) von [Meine Liste] durch ({lst:Element ({op:({var:Index i}) + (1)}) von [Meine Liste]})'],
 b3:['lst:ersetze Element ({op:({var:Index i}) + (1)}) von [Meine Liste] durch ({var:Zwischenspeicher})'],
 cond:[{k:'ctl:falls ⟨op:({lst:Element ({var:Index i}) von [Meine Liste]}) > ({lst:Element ({op:({var:Index i}) + (1)}) von [Meine Liste]})⟩ dann',b:['var:setze [Zwischenspeicher] auf ({lst:Element ({var:Index i}) von [Meine Liste]})','lst:ersetze Element ({var:Index i}) von [Meine Liste] durch ({lst:Element ({op:({var:Index i}) + (1)}) von [Meine Liste]})','lst:ersetze Element ({op:({var:Index i}) + (1)}) von [Meine Liste] durch ({var:Zwischenspeicher})']}],
};
for(const k in L){ await p.evaluate(([k,a])=>{ document.body.innerHTML=`<div id="x" style="display:inline-block;padding:6px;background:#ffffff">${sbScript(a)}</div>`; document.body.style.background='#fff'; },[k,L[k]]);
 const el=await p.$('#x'); await el.screenshot({path:'/home/claude/vid/blk_'+k+'.png'}); }
await b.close();})();
