import{e as g,i as u,j as y,b as w,s as b,h as C,d as T,l as x,p as E}from"./engine.js";import{p as R}from"./pack.js";const f=[{id:"activity",title:"Activity",code:`activity
title Order a drink
start
Guest: Choose a drink
Staff: Check the stock
if: In stock?
yes
Staff: Make the drink
else
Guest: Choose another drink
endif
Guest: Pay
stop`},{id:"sequence",title:"Sequence",code:`sequence
actor User
participant App
participant Pay as Payments
User --> App: Pay
App --> Pay: Charge the card
if [accepted]
Pay reply: Receipt
App reply: Order confirmed
else [refused]
Pay reply: Reason
App reply: Try another card
endif`},{id:"er",title:"Entity relationship",code:`er
CUSTOMER ||--o{ ORDER : places
ORDER ||--|{ ORDER_LINE : contains
PRODUCT ||--o{ ORDER_LINE : appears in`},{id:"gantt",title:"Gantt",code:`gantt
title Website launch
start 2026-03-02
section Prepare
Ann: Write the content [5d]
Ben: Design the pages [4d]
section Build
Ben: Develop the pages [6d]
: Connect the shop [3d]`},{id:"chart",title:"Chart",code:`chart stacked bar
title Orders per day
x: Mon, Tue, Wed, Thu, Fri
"In store": 20, 24, 18, 30, 28
"Takeaway": 12, 15, 20, 14, 16`}],k=`!theme cerulean
activity LR
start
: Write
: Review
: Release
stop`,L={home:{copied:"Copied",play:{label:"Try it",examples:"Examples",edit:"Change the text and watch the diagram follow",code:"Pluvaelia code",ready:"Your browser draws it. Nothing is sent to a server.",drawn:e=>`Drawn in ${e} ms by your browser. Nothing is sent to a server.`,open:"Continue in Studio",themes:"Theme"}}},{play:P,copied:S}=L.home,n=e=>document.querySelector(`[data-${e}]`),c=e=>[...document.querySelectorAll(`[data-${e}]`)],s=n("code"),D=n("under"),A=n("numbers"),i=n("status"),d=n("picture");let o=y,h=f[0],O=0;function l(){const e=s.value;D.innerHTML=C(e,0,0),A.innerHTML=e.replace(/[^\n]+/g,"").split(`
`).map((t,a)=>`<div>${a+1}</div>`).join("");try{const t=performance.now(),a=u(e),r=a.theme||a.unknown?T(e):{svg:x(e,`home-${++O}`,o),paper:o.paper},p=performance.now()-t;E(d,r),d.style.setProperty("--paper",r.paper),delete d.dataset.stale,delete i.dataset.error,i.textContent=P.drawn(p<10?p.toFixed(1):p.toFixed(0))}catch(t){d.dataset.stale="",i.dataset.error="",i.textContent=t instanceof Error?t.message:String(t)}}const v=(e,t)=>{for(const a of c(e))a.setAttribute("aria-pressed",String(a===t))};for(const e of c("sample"))e.addEventListener("click",()=>{h=f.find(({id:t})=>t===e.dataset.sample),s.value=h.code,v("sample",e),l()});for(const e of c("theme"))e.addEventListener("click",()=>{o=g.find(({id:t})=>t===e.dataset.theme),v("theme",e),l()});s.addEventListener("input",l);n("open").addEventListener("click",()=>{const t=u(s.value).theme||o===y?s.value:w(s.value,o.id);b({code:t,title:h.title})});for(const e of c("copy")){const t=e.querySelector("span"),a=t.textContent;e.hidden=!navigator.clipboard,e.addEventListener("click",()=>{const r=e.previousElementSibling.innerText.trim();navigator.clipboard.writeText(r).then(()=>{t.textContent=S,setTimeout(()=>t.textContent=a,1500)})})}l();const m=n("address");R(k).then(e=>{const{href:t}=new URL(`${m.dataset.address}/images/${e}.svg`,location.origin);m.textContent=`![Release](${t})`});
