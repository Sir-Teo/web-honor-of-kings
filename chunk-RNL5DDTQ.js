import{a as u,b}from"./chunk-OB5E2KYX.js";import{c as k,d as w,e as S,g as A,h as C}from"./chunk-K6MMRNAA.js";import{Mc as v,Xb as g,_b as h}from"./chunk-5HJGCT5V.js";import{J as $}from"./chunk-7E4J7FD3.js";function L(l,n=0){return`<div class="copyGear">${l.map((d,e)=>{let s=g[h(d)];return`<span class="${e<n?"copied":""}"><img src="${s.icon}" alt="">${s.name}</span>`}).join("")}</div>`}function M(l,n,d){let e=document.createElement("dialog"),s=S(l,u),c=k(l,u),a=s.findIndex((t,o)=>o!==c);e.setAttribute("aria-label","Copy build"),e.innerHTML=`<section class="loadouts copyBuild">
    <header><img src="${$(l)}" alt=""><div><h2>${l.name} \xB7 Copy build</h2>
      <small>Arcana and skill order stay the same.</small></div></header>
    <nav>${s.map((t,o)=>`<button>Loadout ${o+1}${o===c?"<small>In use</small>":""}</button>`).join("")}</nav>
    <div class="copyPreview" aria-live="polite"></div>
    <footer><button>Cancel</button><button class="gold"></button></footer>
  </section>`;let i=[...e.querySelectorAll("nav button")],y=e.querySelector(".copyPreview"),[x,m]=e.querySelectorAll("footer button");function p(t){a=t,i.forEach((P,q)=>P.setAttribute("aria-pressed",t===q));let o=s[t],r=A(l,n,o);m.textContent="Save to loadout "+(t+1),m.disabled=!r;let f=w(l,o);y.innerHTML=r?`
      <b>Preview \xB7 ${n.length} copied${n.length<6?" \xB7 "+(6-n.length)+" kept":""}</b>
      ${L(r.ids,n.length)}
      <p>${r.spell===f?"Common skill \xB7 "+v[f].name:"Smite replaces "+v[f].name+" for jungle equipment."}</p>
      <b>Current loadout ${t+1}</b>${L(r.old)}
      <small>${t===c?"Updates the active build.":"Loadout "+(c+1)+" stays active."} Your current match skill stays the same.</small>`:"<p>This inventory cannot form a compatible six-item build.</p>",y.scrollTop=0}i.forEach((t,o)=>t.onclick=()=>p(o)),x.onclick=()=>e.close(),m.onclick=()=>{C(l,u,a,n)&&(d(b()?"Saved to "+(a+1):"Session only"),e.close())},e.onkeydown=t=>{if(t.stopPropagation(),t.altKey||t.metaKey||t.ctrlKey)return;let o=t.key==="ArrowRight"?1:t.key==="ArrowLeft"?-1:0;!o&&!/^[123]$/.test(t.key)||(t.preventDefault(),p(o?(a+o+i.length)%i.length:Number(t.key)-1),i[a].focus())},e.onclose=()=>e.remove(),p(a),document.body.append(e),e.showModal(),i[a].focus()}export{M as a};
