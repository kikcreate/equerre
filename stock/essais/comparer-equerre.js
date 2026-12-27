const { chromium } = require('/opt/node22/lib/node_modules/playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch(),E=await b.newPage(),S=await b.newPage(),err=[];S.on('pageerror',e=>err.push(e.message));
await Promise.all([E.goto('http://localhost:8124/equerre/index.html',{waitUntil:'domcontentloaded'}),S.goto('http://localhost:8124/stock/index.html',{waitUntil:'domcontentloaded'})]);await S.waitForTimeout(800);
const ref=await E.evaluate(()=>{const out=[];const P0=P;let i=0;const add=(n,furn,room)=>{const p={v:1,...(room?{room:{...P0.room,...room}}:{}),id:'t'+(i++),name:n,furn,opt:{pl:2800,pw:2070,ks:4,af:10,prix:{}}};P={...P0,...p,qn:undefined};const L=usedFurn(P),cl=cutList(L),N=nest(cl,P.opt);
 out.push({p:JSON.parse(JSON.stringify(p)),csv:makeCSV(P),cl:cl.map(x=>[x.rep,x.n,x.L,x.l,x.e,MATS[x.m].n,x.q,x.ch,!!MATS[x.m].g,(x.dc||[]).join(' ; ')].join('|')).sort(),h:hardware(L).map(h=>[h[0],h[1]]),sh:N.reduce((a,g)=>a+g.sheets.length,0),big:N.reduce((a,g)=>a+g.big.length,0)})};
 for(const k in TPL){add(k,[TPL[k][1]()])}
 for(let a=0;a<AMB.length;a++){const f=TPL.cbas[1]();setAmb(f,a);add('amb'+a,[f,{...TPL.commode[1](),q:3}])}
 for(const m in MATS)if(m!='alu'&&m!='verre'){add('mat-'+m,[{...TPL.biblio[1](),mat:m,fm:m}])}
 for(const k in APP)add('app-'+k,[baseF({name:k,W:APP[k][1]+38,H:2100,D:620,tree:rows([{...cell('app',0,'',APP[k][3]+5),a:k},cell('etageres',2,'g')])})]);
 {const f=TPL.cbas[1]();const B=build(f);add('explose',[Asm.fresh('x',Asm.explode(B)),exSample()])} // meubles déjà existants, au milieu de la liste
 add('existant',[TPL.biblio[1](),{...TPL.commode[1](),dj:1,q:2},TPL.cbas[1](),{...exSample(),dj:1}]);add('tout-existant',[{...TPL.biblio[1](),dj:1}]);
 // découpes, sens du fil, abattant bas, sens d'ouverture
 {const B=build(TPL.cbas[1]()),ps=Asm.explode(B).filter(p=>!p.deco),C=[{k:'rond',x:0,y:0,w:60,h:60},{k:'rect',x:20,y:10,w:120,h:80,rd:10},{k:'angle',q:[1,1],w:50,h:50,f:0},{k:'rect',x:0,y:0,w:80,h:40,d:5,s:1},{k:'forme',x:0,y:0,p:[[-30,-20],[30,-20],[0,30]]}];ps.forEach((p,i)=>{if(i%2)p.cuts=[{id:'c'+i,...C[(i>>1)%5]}];if(i%3===0){delete p.dm;p.fx=i%2}});const f=Asm.fresh('decoupes',ps);f.jn='tour';add('decoupes',[f,{...JSON.parse(JSON.stringify(f)),name:'decoupes bis',q:2}])}
 for(const k of ['at','ab'])add('front-'+k,[baseF({name:k,tree:cell('vide',0,k)})]);
 for(const a in APO)for(const o of APO[a])add('sens-'+a+o,[baseF({name:a+o,W:APP[a][1]+38,H:2100,D:620,tree:rows([{...cell('app',0,'',APP[a][3]+5),a,o},cell('etageres',2,'g')])})]);
 // rubans LED : chaque position, plusieurs exemplaires, inclinés, posés haut, pièces libres
 for(const k in Led.PO)add('led-'+k,Object.keys(TPL).map((t,i)=>({...TPL[t][1](),led:{p:[k],t:'c',i:2},q:1+i%3})));
 {const mk=(f,L)=>{const B=build(f),R=L(f,B);f.eli=[{id:'a',p:R[0],k:'r',s:4,d:30},{id:'b',p:R[1],k:'s',s:4,d:30,n:3}];f.fil={l:[{id:'w',pts:[{p:R[0],u:[0,.5,1],a:[0,0,0]},{p:R[1],u:[1,.5,1],a:[0,0,0]}]},{id:'x',b:1,pts:[{p:R[1],u:[0,.5,1],a:[0,0,0]},{p:'absente',u:[0,0,0],a:[100,200,300]}]}]};return f};
 add('lampes',[mk(exSample(),f=>f.parts.map(p=>p.id)),{...mk(TPL.biblio[1](),(f,B)=>B.parts.filter(p=>/Étagère|Côté/.test(p.n)).map(p=>p.k+'#0')),q:3}])}
 for(const y of [0,-5,25,400]){const f=exSample();f.vp={h:20,t:'ins',d:'M8'};const d=y-Asm.bbx(f.parts).a[1];f.parts.forEach(p=>p.c[1]+=d);add('pieds'+y,[f])}
 for(const t of Object.keys(MURT))for(const s of MURS.map?MURS.map(q=>q[0]):Object.keys(MURS)){for(const k of ['chaut','cbas']){const f=TPL[k][1]();f.mur={t,s,kg:60,n:0,e:1400};add('mur'+t+s+k,[f])}const g=exSample();g.mur={t,s};add('mur'+t+s+'lib',[g])}{const f=TPL.chaut[1]();f.vs=[{n:'Variante A',d:{W:900,name:'x'}}];f.vn='Variante B';add('variante',[f])}
 // attaches et profilés LED (version 23), avec perçages des tiroirs et des caissons
 for(const t of Object.keys(AT))for(const k of ['cbas','biblio','commode','dressing']){const f=TPL[k][1]();f.fx={};for(const j of Jt.links(build(f)))if(Jt.offers(j).some(q=>q[0]===t))f.fx[j.id]={t};add('att-'+t+k,[{...f,q:2}]);const g=Asm.fresh('lib',Asm.explode(build(TPL[k][1]())));g.fx={};for(const j of Jt.links(build(g)))if(Jt.offers(j).some(q=>q[0]===t))g.fx[j.id]={t,n:3};add('att-lib-'+t+k,[g])}
 // têtes noyées, bouchons, équerres encastrées, distances et trous allongés (version 24)
 for(const x of [{t:'visb',r:'fr'},{t:'visb',r:'bo'},{t:'visb',e:80,n:3},{t:'visb',ob:1},{t:'equ',r:1},{t:'equ',e:60,j:'g',kg:30}])for(const k of ['cbas','biblio','dressing','table']){const f=TPL[k][1]();f.fx={};for(const j of Jt.links(build(f)))if(Jt.offers(j).some(q=>q[0]===x.t))f.fx[j.id]={...x};add('fx-'+JSON.stringify(x)+k,[f])}
 for(const j of Object.keys(JN))for(const k of ['commode','cbas','dressing'])add('jn-'+j+k,[{...TPL[k][1](),jn:j,q:2}]);
 for(const pf of Object.keys(PROF)){add('profil-tout-'+pf,['biblio','cbas','dressing'].map((t,i)=>({...TPL[t][1](),q:1+i,led:{p:['sous','montants'],t:'c',i:2,pf}})));const f=exSample();f.eli=f.parts.slice(0,3).map((p,i)=>({id:'p'+i,p:p.id,k:i===2?'s':'r',s:4,d:30,pf}));add('profil-'+pf,[f,{...JSON.parse(JSON.stringify(f)),name:'bis',q:3}])}
 add('led-tout',[{...TPL.biblio[1](),q:3,led:{p:Object.keys(Led.PO),t:'c',i:2}},{...exSample(),led:{p:['sous','montants'],t:'c',i:2}},{...TPL.commode[1](),dj:1,led:{p:['sous'],t:'c',i:2}}]);
 // calques : « Avant » seul, commun, « Après » seul, deux exemplaires dont un gardé, non posé
 {const ph={l:[{id:'av',n:'Avant'},{id:'ap',n:'Après'}],v:'ap',av:'av'},T=['biblio','commode','cbas','biblio','commode'].map((k,i)=>({...TPL[k][1](),id:'m'+i,name:k+i})),it=[{id:'1',f:'m0',ph:['av']},{id:'2',f:'m1'},{id:'3',f:'m2',ph:['ap']},{id:'4',f:'m3',ph:['av']},{id:'5',f:'m3',ph:['ap']}];
  add('calques',T,{ph,it});add('calques-milieu',[T[1],T[0],T[2]],{ph,it});add('calques-sans-avant',T,{ph:{...ph,av:undefined},it})}
 // découpes sur un meuble calculé
 for(const t of ['cbas','biblio','commode','dressing','sousp'])for(let g=0;g<4;g++){const f=TPL[t][1](),L=[...build(f).parts.filter(p=>!p.deco&&p.k)];L.forEach((p,i)=>{if((i+g)%4)return;const b=bb(p.poly);const C=El.info(f,p.k,build(f));if(!C||C.t==='b')return;const o=El.slot(C);(o.cu||={})[0]={c:[{id:'z'+i,k:g%2?'rond':'rect',x:0,y:0,w:40,h:40,d:g===2?5:0,s:1}],z:[b.x1-b.x0,b.y1-b.y0],a:''}});add('decoupe-calcule-'+t+g,[f])}
 // phases d'un meuble (version 25) : tout le meuble, chaque phase, pièces provisoires, lumières plus tard
 for(const t of ['biblio','cbas','commode','dressing','table'])for(const lib of [0,1])for(const mk of ['','a','b','c']){let f=TPL[t][1]();if(lib)f=Asm.fresh('ph',Asm.explode(build(f)));f.led={p:['sous'],t:'c',i:2};f.ep={l:[{id:'a',n:'Phase 1'},{id:'b',n:'Phase 2'},{id:'c',n:'Phase 3'}],mk,led:'b'};if(lib)f.parts.forEach((p,i)=>{if(i%3)p.ep='bc'[i%3-1];if(i%7===3)p.eo='c'});else[...new Set(build(f).parts.map(p=>p.k).filter(Boolean))].forEach((k,i)=>{const s=Ep.slot(f,k,1);if(!s)return;if(i%3)s.ep='bc'[i%3-1];if(i%7===3)s.eo='c'});add('phases-'+t+lib+mk,[{...f,q:2}])}
 // mécanismes (version 26) : chaque sorte, à la main et avec moteur, meuble calculé ou décomposé, et par phases
 for(const t of Object.keys(MKT))for(const [k,v] of [['biblio',0],['cbas',1],['dressing',2],['commode',3],['commode',1],['biblio',3]]){let f=TPL[k][1]();if(v===2)f=Asm.fresh('mk',Asm.explode(build(f)));try{P={...P0,furn:[f],qn:undefined};cur=f.id;selA=[];selE=null;Mk.create(t);f=P.furn[0];if(!f.mk?.length)continue;if(v===1)f.mk[0].dv={t:'mot'};if(v===3){f.ep={l:[{id:'a',n:'Phase 1'},{id:'b',n:'Phase 2'}],mk:'b'};f.mk[0].ep='b'}}catch(e){out.push({p:{name:'CRÉATION '+t+k+' '+e.message,furn:[]},csv:'',cl:[],h:[],sh:0,big:0});continue}add('mk-'+t+k+v,[JSON.parse(JSON.stringify({...f,q:2}))])}
 // poignées rainurées et push, fixations murales à la main, découpes de forme et rainures sous la face (version 27)
 for(const u of Object.keys(HDS))for(const t of ['commode','cbas','dressing','chaut']){const f=TPL[t][1]();f.hd=u;add('poignee-'+u+t,[{...f,q:2}])}
 {const f=TPL.commode[1](),B=build(f),K=[...new Set(B.parts.filter(p=>/^Façade de tiroir|^Porte/.test(p.n)).map(p=>p.k))];K.forEach((k,x)=>{const [a,kk]=k.split('|'),n=a?a.split('.').reduce((n,i)=>n.k[i],f.tree):f;(n.po??={})[kk]={hd:['rj','push','rb','prof','rf'][x%5]}});add('poignee-seules',[f])}
 for(const t of Object.keys(MURT))for(const k of ['chaut','biblio'])for(const h of [0,1]){const f=TPL[k][1](),B=build(f),I=[...Jt.pids(B)].filter(([p])=>p.cat!=='facade'&&p.cat!=='tiroir');f.mur={t,s:'moi',h,px:[]};let j=0;for(const y of ['equ','con','pla','tas','vis'])for(const [,id] of I.slice(0,9)){const it={id:'x'+j++,t:y,k:id,s:j%2?1:-1,u:j*20-80,w:'agd'[j%3]};if(murIt(B,it))f.mur.px.push(it)}add('murmoi'+t+k+h,[{...f,q:1+h}])}
 {const f=exSample();f.parts.forEach((p,i)=>{p.cuts=[Fo.gen({id:'s'+i,k:'forme',sh:Object.keys(Fo.G)[i%16],w:60,h:45,a:i*20,x:0,y:0,d:0,s:1},[0,0]),{id:'r'+i,k:'rect',u:'autre',x:0,y:60,w:80,h:8,d:8,dz:i%2?3:0,s:1}]});add('formes',[f])}
 // verrous de route du mode van (version 30)
 for(const v of ['push','comp','aim'])for(const k of ['commode','cbas','dressing','vcuis','vhaut']){const f=TPL[k][1]();f.vl=v;add('verrou-'+v+k,[{...f,q:2}])}
 // ralentisseurs (version 27) : tout le meuble, ou une façade sur deux
 for(const k in TPL){const f=TPL[k][1]();f.ral=1;if(k.length%2)f.hd='push';add('ral-'+k,[f])}
 // laqué de couleur libre
 add('laque',[{...TPL.cbas[1](),fm:'#336699',mat:'#aabbcc'}]);
 // réglages d'un élément seul : matière, épaisseur, position, retrait, sur le meuble et sur ses cases
 {const U=[{m:'noyer'},{m:'#336699'},{e:30},{y:300},{h:200},{sup:1},{aj:[0,-40,0,0,0,-30]},{hd:'aucune'}];let j=0;for(const t of ['biblio','cbas','commode','dressing','sousp','table'])U.forEach((u,i)=>{const f=TPL[t][1](),K=[...new Set(build(f).parts.map(p=>p.k))];K.forEach((k,x)=>{if((x+i)%3)return;const [a,kk]=k.split('|'),n=a?a.split('.').reduce((n,i)=>n.k[i],f.tree):f;(n.po??={})[kk]=u});f.q=1+(j++%2);add('po-'+t+i,[f])})}
 for(const c of ['tiroirs','app'])add('porte-'+c,[baseF({name:c,W:1200,H:1200,D:600,tree:cols([cell(c,2,'g'),cell(c,2,'d')])})]);
 P=P0;return out});
const res=await S.evaluate(R=>{const bad=[];let np=0,ch=0;for(const r of R){const L=lireProjet(r.p),pr={...L,id:'x',st:'todo'};
 const cl=L.p.map(x=>[x.r,x.n,x.L,x.l,x.e,mat(x.m).n,x.q*L.meubles[x.f].q,x.ch,!!mat(x.m).g,(x.dc||[]).join(' ; ')].join('|')).sort();np+=cl.length;
 if(JSON.stringify(cl)!==JSON.stringify(r.cl))bad.push(r.p.name+' pieces '+cl.filter(x=>!r.cl.includes(x)).slice(0,3)+' <> '+r.cl.filter(x=>!cl.includes(x)).slice(0,3));
 const H=Object.fromEntries(fournitures({...pr,sansChant:true}).map(h=>[h[0],h[1]])),Q={};r.h.forEach(([n,q])=>Q[n]=(Q[n]||0)+q);for(const n in Q)if(Math.abs((H[n]||0)-Q[n])>.021)bad.push(r.p.name+' '+n+' '+H[n]+' <> '+Q[n]);
 const pl=planifier(pr,{chu:[],pan:[],qui:new Map()});const nb=pl.G.reduce((a,g)=>a+g.bins.length,0);if(nb!==r.sh)bad.push(r.p.name+' panneaux '+nb+' <> '+r.sh);
 if(!r.cl.length)continue;const C=lireCSV(r.csv,'a-debit.csv');const cm=C.p.map(x=>[x.r,x.L,x.l,x.e,mat(x.m).n,x.q,x.ch,!!mat(x.m).g,(x.dc||[]).join(' ; ')].join('|')).sort(),rm=r.cl.map(s=>{const v=s.split('|');v.splice(1,1);return v.join('|')}).sort();if(JSON.stringify(cm)!==JSON.stringify(rm)){ch++;if(ch<4)bad.push(r.p.name+' csv '+cm.filter(x=>!rm.includes(x)).slice(0,2)+' <> '+rm.filter(x=>!cm.includes(x)).slice(0,2))}}
 const last=lireProjet(R.find(r=>r.p.name==='laque').p);bad.push(...(mat(last.p[0].m).c[0]==='#'&&last.p.every(x=>/^#/.test(x.m)===(mat(x.m).c===x.m))?[]:['teinte laquée']));const v=lireProjet({furn:[]});return {vide:v.p.length,led:R.filter(r=>r.h.some(h=>h[0]==='Ruban LED')).length,n:R.length,np,bad,ch}},ref);
console.log(JSON.stringify(res,null,1).slice(0,6000),err);fs.writeFileSync('ref.json',JSON.stringify(ref.map(r=>r.p)));await b.close()})()
