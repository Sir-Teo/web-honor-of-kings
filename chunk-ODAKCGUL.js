import{m as H,o as j,p as q}from"./chunk-OFMMV4LF.js";import{f as w,g as M,h as L,i as S,l as T}from"./chunk-NLQ2QWVX.js";import"./chunk-XWPCUNKG.js";import"./chunk-2ZBWC2I4.js";import"./chunk-34FASQ5U.js";import"./chunk-VTKZYMXJ.js";import"./chunk-YKPDKGAK.js";import"./chunk-MBBX5UHW.js";import"./chunk-DOJRNKPC.js";import"./chunk-PIQ5SYSY.js";import"./chunk-TS4YVYOU.js";import"./chunk-4KRSTY43.js";import"./chunk-KC6RKMSC.js";import"./chunk-FCCSTCUX.js";import"./chunk-MBM2ONGS.js";import{Yc as u}from"./chunk-LD5EYWLN.js";import{ha as $}from"./chunk-DCFNRXAV.js";import"./chunk-ELTSVV6U.js";import"./chunk-R4GMJGSX.js";import"./chunk-MXUSRCT3.js";import"./chunk-6TNL77M4.js";import"./chunk-CS747M3U.js";import"./chunk-OWBVNQBM.js";var D=new Intl.DateTimeFormat(void 0,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}),F=e=>T(e.heroes.filter(o=>!o.team))===e.player;function E(e,o){let s=e.player;return`<button class="matchRow ${e.winner?"lost":"won"}" data-match="${o}">
    <img class="playedHero" src="${$(s.hero)}" alt="">
    <span class="outcome"><strong>${e.winner?"Defeat":"Victory"}</strong><small>${s.hero.name} \xB7 ${s.hero.lane}</small></span>
    <span class="performance">${s.kills} / ${s.deaths} / ${s.assists}
      <small>${e.score[0]} \u2013 ${e.score[1]} &nbsp; \xB7 &nbsp; ${H(e.time)}</small></span>
    <span class="historyGear">${s.bag.map(r=>`<img alt="${u[r].name}" src="${u[r].icon}">`).join("")}</span>
    <span class="historyAward">${F(e)?`<img src="assets/award-${e.winner?"defeat":"victory"}.png" alt="MVP">`:""}</span>
    <time>${D.format(e.finished)}</time>
    <span aria-hidden="true">\u203A</span>
  </button>`}function I(e,o,s){let r=L(),k=[...new Map(r.map(a=>[a.player.hero.id,a.player.hero])).values()],c="",m=0;function d(a){if(e.innerHTML=`<section class="history">
      <header><h2>Match history</h2><button aria-label="Close history" autofocus>\xD7</button></header>
      ${r.length?`<div class="historySummary">
        <select aria-label="Filter by hero"><option value="">All heroes</option>
          ${k.map(t=>`<option value="${t.id}">${t.name}</option>`).join("")}
        </select><div></div></div>
        <div class="historyList"></div>`:'<div class="noMatches"><img src="assets/record.png" alt=""><h3>No matches yet</h3><p>Finish a 5v5 battle to review both teams and the combat log.</p></div>'}
      <footer>Hero\u2019s Gorge \xB7 5v5 vs AI <small>${S()?"Storage unavailable \xB7 This tab only":"Last "+w+" matches on this browser"}</small></footer>
    </section>`,e.querySelector("header button").onclick=()=>e.close(),!r.length)return;let h=e.querySelector("select"),i=e.querySelector(".historyList");h.value=c;function y(){let t=r.filter(n=>!c||n.player.hero.id===Number(c)),f=t.filter(n=>!n.winner).length;e.querySelector(".historySummary div").innerHTML=[[t.length,"Played"],[f,"Wins"],[Math.round(100*f/t.length)+"%","Win rate"],[t.filter(F).length,"MVP"]].map(([n,l])=>`<span><b>${n}</b><small>${l}</small></span>`).join(""),i.innerHTML=t.map(E).join(""),i.scrollTop=m;for(let n of i.children)n.onclick=()=>{let l=Number(n.dataset.match);m=i.scrollTop;function p(A){A.preventDefault(),v()}function v(){e.removeEventListener("cancel",p),d(l)}e.addEventListener("cancel",p);let b=o&&M(t[l]);j(e,{...t[l],settings:s},{back:v,copyGear:q,reuse:b&&(()=>{e.removeEventListener("cancel",p),e.close(),o(b)})})}}h.onchange=()=>{c=h.value,m=0,y()},y(),a!=null&&i.children[a].focus({preventScroll:!0})}d(),e.showModal()}export{I as showHistory};
