/* ---------- the Developer app's panel ----------
   Only built into "Cluck and Truck Developer": the build puts this file inside the game's own script, so it can reach everything. */
{const css=document.createElement('style');css.textContent=`
#dev{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:30;min-height:44px;padding:0 16px;border-radius:12px;background:#2b1a10;color:#ffd34d;font:16px "Lilita One",system-ui,sans-serif;border:0}#dev.up{bottom:calc(62% + 10px)}#devP:has(input:focus,textarea:focus){height:94%}#devP:has(input:focus,textarea:focus)~#dev{display:none}
#dbg{position:fixed;left:12px;bottom:calc(68px + env(safe-area-inset-bottom));z-index:6;pointer-events:none;background:#1c110ad9;color:#d9f5b5;font:12px/1.45 ui-monospace,monospace;padding:8px 10px;border-radius:8px;white-space:pre}
#dbg[hidden],#devP[hidden]{display:none}
#devP{position:fixed;left:0;right:0;bottom:0;height:62%;z-index:29;background:#fff4d9;color:#2b1a10;border-radius:20px 20px 0 0;box-shadow:0 -6px 24px #0006;font:15px/1.35 system-ui,sans-serif;display:flex;flex-direction:column;touch-action:pan-y}
#devP nav{display:flex;gap:6px;overflow-x:auto;padding:12px 12px 8px;flex:none}
#devP main{overflow-y:auto;padding:4px 14px calc(18px + env(safe-area-inset-bottom));flex:1;overscroll-behavior:contain}
#devP button{min-height:44px;min-width:44px;padding:0 12px;border:0;border-radius:10px;background:#ead9a8;color:#2b1a10;font:600 15px system-ui,sans-serif;flex:none}
#devP button[aria-pressed=true]{background:#2b1a10;color:#fff}#devP button.bad{background:#d8342b;color:#fff}
#devP .r{display:flex;align-items:center;gap:8px;min-height:52px;border-bottom:1px solid #2b1a1018}#devP .r>span{flex:1;min-width:0}
#devP .r output{min-width:34px;text-align:center;font-weight:700;font-variant-numeric:tabular-nums}
#devP .w{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 16px}#devP h3{margin:14px 0 2px;font:18px "Lilita One",system-ui,sans-serif}
#devP input,#devP textarea{width:100%;min-width:0;min-height:44px;border:2px solid #cdb67c;border-radius:10px;padding:6px 10px;font:16px ui-monospace,monospace;background:#fff;color:#2b1a10;user-select:text;-webkit-user-select:text}#devP textarea{height:110px}`;document.head.append(css);
document.body.insertAdjacentHTML('beforeend','<div id="dbg"></div><div id="devP" hidden><nav></nav><main></main></div><button id="dev">Dev</button>');
const P=$('devP'),nav=P.firstChild,main=P.lastChild,D=$('dbg');let page='Stats',acts=[],zones=null,say='';
for(const e of['pointerdown','touchstart','mousedown'])for(const o of[P,$('dev')])o.addEventListener(e,x=>x.stopPropagation());
const esc=t=>String(t).replace(/[&<"]/g,c=>({'&':'&amp;','<':'&lt;','"':'&quot;'})[c]);
const bt=(t,go,on,bad)=>`<button data-i="${acts.push(go)-1}"${on===undefined?'':` aria-pressed="${!!on}"`}${bad?' class="bad"':''}>${esc(t)}</button>`;
const row=(n,v,a)=>`<div class="r"><span>${esc(n)}</span>${v===''?'':`<output>${esc(v)}</output>`}${a}</div>`, wrap=(...b)=>`<div class="w">${b.join('')}</div>`;
const step1=(n,v,max,set)=>row(n,v,bt('−',()=>set(Math.max(0,v-1)))+bt('+',()=>set(Math.min(max,v+1)))+bt('Max',()=>set(max)));
const pay=n=>{S.cash=Math.max(0,Math.min(1e12,Math.floor(n)||0))};
/* building and removing */
const put1=p=>{if(has(p.k))return;S.built[p.k]=1;delete S.paid[p.k];if(p.job)hire(p);if(p.k==='hens')for(let i=0;i<3&&S.hens.length<12;i++)S.hens.push(pk('flock'))};
const gone=p=>{delete S.built[p.k];delete S.paid[p.k];p.shown=-1;p.hold=0;for(let i=crew.length-1;i>=0;i--)if(crew[i].k===p.k)crew.splice(i,1);if(p.k==='house')S.won=false};
const addTo=(s,k,n)=>{for(let i=0;i<n;i++)s.s[k].push({k,q:0,v:items[k].price||0,x:0,y:0,z:0,t:1})};
const pack1=k=>{for(let i=hero.stack.length;i<bagCap(hero);i++)hero.stack.push({k,q:0,v:items[k].price||0,x:0,y:0,z:0,t:1})};
const go1=(x,z)=>{hero.x=x;hero.z=z;hero.v=0};
function outline(on){if(zones){scene.remove(zones);zones.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});zones=null}if(!on)return;
  zones=new T.Group();const add=(list,c,y)=>{const v=[];for(const[x,X,z,Z]of list)v.push(x,y,z,X,y,z, X,y,z,X,y,Z, X,y,Z,x,y,Z, x,y,Z,x,y,z);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:c,depthTest:false,fog:false}));l.renderOrder=9;l.frustumCulled=false;zones.add(l)};
  add(Object.values(st).filter(s=>s.on()).map(s=>s.r),'#ffe600',.3);add(CASH.map(c=>c.r),'#3dff6e',.35);add(solid.filter(s=>(!s.need||has(s.need))&&!(s.lock&&has(s.lock))).map(s=>s.r),'#ff2a2a',.4);scene.add(zones)}
const pages={
  Stats:()=>`<h3>Cash</h3>`+ '<div class="r">'+(`<input id="dCash" inputmode="numeric" aria-label="Cash" value="${Math.floor(S.cash)}">`+bt('Set',()=>pay(+$('dCash').value.replace(/[^\d.]/g,''))))+'</div>'+wrap(...[[1e3,'+1k'],[1e5,'+100k'],[1e7,'+10M']].map(([n,t])=>bt(t,()=>pay(S.cash+n))),bt('Zero',()=>pay(0)))+
    '<h3>Upgrades</h3>'+Object.keys(U).map(k=>step1(U[k].n,S.up[k],U[k].max,v=>S.up[k]=v)).join('')+
    '<h3>Prestige</h3>'+row('Points to spend',S.pres.pts,bt('+10',()=>{S.pres.pts+=10;S.pres.all+=10})+bt('+100',()=>{S.pres.pts+=100;S.pres.all+=100})+bt('Zero',()=>S.pres={n:0,pts:0,all:0,told:false}))+row('Would earn now',gained(),bt('Prestige now',prestige))+Object.keys(PERK).map(k=>step1(PERK[k].n,pk(k),PERK[k].max,v=>{S.perk[k]=v;reprice()})).join('')+
    '<h3>Only here</h3>'+row('Walking speed','',[1,2,4].map(n=>bt(n+'×',()=>TW.walk=n,TW.walk===n)).join(''))+row('Backpack','',bt('Normal',()=>TW.bag=0,!TW.bag)+bt('500',()=>TW.bag=500,TW.bag===500))+row('Walk through things','',bt(TW.clip?'On':'Off',()=>TW.clip=!TW.clip,TW.clip)),
  Animals:()=>{const n=S.hens.length,t=Math.max(0,...S.hens);return'<h3>Hens</h3>'+row('How many',n,bt('−',()=>{if(n>1)S.hens.pop()})+bt('+',()=>{if(n<12)S.hens.push(0)})+bt('Max',()=>{while(S.hens.length<12)S.hens.push(0)}))+'Set every hen to'+wrap(...TIER.map((b,i)=>bt(b.n,()=>S.hens=S.hens.map(()=>i),S.hens.every(h=>h===i))))+
    Object.keys(AN).map(k=>`<h3>${AN[k][0]}</h3>`+(has(AN[k][1])?step1('Extra animals',S.more[k]|0,HERD-2,v=>S.more[k]=v)+step1('Happiness',S.ani[k]|0,LV,v=>S.ani[k]=v)+'Set every one to'+wrap(...BREED[k].map((b,i)=>bt(b,()=>S.breed[k]=Array(HERD).fill(i),Array.from({length:herd(k)},(_,j)=>breedOf(k,j)).every(x=>x===i)))):wrap(bt('Build it first',()=>put1(pads.find(p=>p.k===AN[k][1])))))).join('')},
  Farm:()=>wrap(bt('Build everything',()=>pads.forEach(put1)),bt('Remove everything',()=>pads.forEach(gone),undefined,1))+pads.map(p=>row(p.n,has(p.k)?'':'$'+fmt(p.cost),bt(has(p.k)?'Built':'Build',()=>has(p.k)?gone(p):put1(p),has(p.k)))).join(''),
  Helpers:()=>crew.length?wrap(bt('Train everyone fully',()=>crew.forEach(a=>S.ai[a.k]=LV)),bt('Reset training',()=>S.ai={}))+crew.map(a=>step1(pads.find(p=>p.k===a.k).n,S.ai[a.k]|0,LV,v=>S.ai[a.k]=v)).join(''):'<p>No helpers yet. Build some on the Farm page.</p>',
  World:()=>'<h3>Game speed</h3>'+wrap(...[1,2,5,10].map(n=>bt(n+'×',()=>TW.speed=n,TW.speed===n)))+
    '<h3>Train</h3>'+row(rail.open()?`Here, ${rail.load.length} of ${rail.size} loaded`:rail.state==='away'?'Next in '+clock(S.train.next):'Moving','','')+wrap(bt('Call it now',()=>{if(rail.state==='away')S.train.next=0}),bt('Fill it',()=>{if(rail.open())while(rail.load.length<rail.size)rail.load.push({k:GOODS[rail.load.length%7],q:0,x:TRACK,y:3,z:-20,t:0})}),bt('Send it off',()=>{if(rail.open())railLeave()}))+
    (has('market')?'<h3>Village order</h3>'+row(S.order?`${S.order.got} of ${S.order.n} ${S.order.k}`:'None right now','','')+wrap(bt('Finish it',()=>{const o=S.order;if(o){o.val+=(o.n-o.got)*items[o.k].price;o.got=o.n;orderDone()}}),bt('New order',()=>{S.order=null;orderStep(0)})):'')+'<h3>Goods</h3>'+wrap(bt('100 of each on open stands',()=>{for(const o of STANDS)if(st[o.id].on())for(const k of GOODS)addTo(st[o.id],k,100);if(has('market'))for(const k of ALL)addTo(st.market,k,100)}),bt('Empty the stands',()=>{for(const o of STANDS)for(const k of GOODS)st[o.id].s[k]=[];for(const k of ALL)st.market.s[k]=[]}),bt('100 feed in every trough',()=>{for(const k of FEED)if(st[k].on())for(const c of st[k].take)addTo(st[k],c,100)}),bt('Ripen all crops',()=>plants.forEach(p=>{p.g=1;p.hp=HP[p.k]})))+
    'Fill my backpack with'+wrap(...Object.keys(items).map(k=>bt(k,()=>pack1(k))),bt('nothing',()=>hero.stack=[]))+
    '<h3>Go to</h3>'+wrap(...[['Coop',2.6,-1.8],['Wheat',9,-6],['Train',9.5,-19],['Cows',10,5],['Bakery',3,12.5],['Pigs',-1.5,21.5],['Sheep',14,21.5],['Ducks',29,8],['Goats',29,21.5],['West stands',-4,0],['East stands',48,1],['Valley gate',7.6,44],['Market',37,51.6],['Windmill',-2.8,52],['Oven',12.4,72],['Bees',-2,70],['Alpacas',33,70],['Weaving mill',47.6,72],['Pond',-1,91],['Dairy',12.4,91],['Buffalo',33,90],['Sawmill',44,109.5],['Woods',34,109.5]].map(([n,x,z])=>bt(n,()=>go1(x,z)))),
  Debug:()=>row('Numbers on screen','',bt(D.hidden?'Off':'On',()=>D.hidden=!D.hidden,!D.hidden))+row('Show zones (yellow), cash (green), walls (red)','',bt(zones?'On':'Off',()=>outline(!zones),zones))+
    '<h3>Graphics level</h3>'+wrap(bt('Auto',()=>{TW.lock=false;quality(S.fast?0:4)},!TW.lock),...[4,3,2,1,0].map(q=>bt(q,()=>{TW.lock=true;quality(q)},TW.lock&&level===q)))+'4 is everything, 0 is the plainest.'+
    '<h3>Save file</h3><textarea id="dSave" aria-label="Save file" spellcheck="false">'+esc(JSON.stringify(pack()))+'</textarea>'+(say?`<p role="status">${esc(say)}</p>`:'')+wrap(bt('Load this text',()=>{let d;try{d=JSON.parse($('dSave').value)}catch(e){}if(!d||d.v!==1){say='That is not a Cluck and Truck save.';return}wipe();load(d);say='Loaded.'}),bt('Save now',()=>{save();say='Saved.'}),bt('Erase farm',()=>{wipe();say='Farm erased.'},undefined,1))};
function wipe(){sure=true;$('reset').onclick();sure=false}
function show(){const y=main.scrollTop;acts=[];nav.innerHTML=Object.keys(pages).map(k=>`<button data-p="${k}" aria-pressed="${k===page}">${k}</button>`).join('');main.innerHTML=pages[page]();main.scrollTop=y}
P.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p){page=b.dataset.p;say='';show();main.scrollTop=0;return}if(b.dataset.i===undefined)return;acts[b.dataset.i]();if(zones&&page!=='Debug')outline(true);pads.forEach(p=>p.shown=-1);hud();save();show()};
$('dev').onclick=()=>{start();P.hidden=!P.hidden;$('dev').textContent=P.hidden?'Dev':'Close';$('dev').classList.toggle('up',!P.hidden);say='';if(!P.hidden)show()};
let n0=R.info.render.frame,t0=performance.now();
setInterval(()=>{if(D.hidden)return;const t=performance.now(),n=R.info.render.frame,i=R.info,mem=performance.memory;
  D.textContent=`${((n-n0)*1000/(t-t0)).toFixed(0)} fps  level ${level}  speed ${TW.speed}×\n${i.render.calls} draws  ${(i.render.triangles/1e3).toFixed(0)}k tris\n${i.memory.geometries} shapes  ${i.memory.textures} textures${mem?`  ${mem.usedJSHeapSize>>20} MB`:''}\nx ${hero.x.toFixed(1)}  z ${hero.z.toFixed(1)}  bag ${hero.stack.length}/${bagCap(hero)}\nhelpers ${crew.length}  belt ${belt.length}  crops ${plants.filter(p=>plantOn(p)&&p.g>=1).length} ripe\ntrain ${rail.state} ${rail.load.length}/${rail.size}  next ${clock(S.train.next)}`;n0=n;t0=t},500)}
