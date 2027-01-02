import{b as ue}from"./chunk-ZRJ2TY44.js";import{a as ee,b as I,f as xe,h as He,i as Ae}from"./chunk-XWPCUNKG.js";import{c as Be}from"./chunk-XQTKC7WK.js";import{a as q,d as be,f as U,g as K,h as ye,j as Q,k as Z,l as ge,m as J,n as ke,o as _,p as se,q as G,r as ve,t as V,u as ie,v as we,y as Se}from"./chunk-ZECUKTBA.js";import{a as F}from"./chunk-LAUKVLPJ.js";import{d as de,e as me,f as ne,i as pe,j as he}from"./chunk-MVIWG4XX.js";import{b as Te,c as qe}from"./chunk-ZXNLWLXI.js";import{d as fe}from"./chunk-C4QDCUGT.js";import{G as $e,X as te}from"./chunk-7E4J7FD3.js";import{l as ce}from"./chunk-MSZAUQBY.js";import{dc as Ce}from"./chunk-MNBGAQZU.js";import{l as T}from"./chunk-7ZQYYNXK.js";function Qe(e,o,s){let t=e.querySelector("[name=keyboard]"),a=e.querySelector(".keyEditor"),l={...o.keyLayouts},n=()=>I({keyboard:t.value,keyLayouts:l}),i=a.querySelector("button"),d=a.querySelector("[role=status]"),c=[...I({})].sort().map(h=>"<option>"+h+"</option>").join(""),p=a.querySelector(".keyGrid");p.innerHTML=ee.map(h=>`<label>${h}<select aria-label="${h} key">${c}</select></label>`).join("");let f=[...p.querySelectorAll("select")];function S(h=""){for(let v of t.options){let w=I({keyboard:v.value,keyLayouts:l}).slice(0,4);v.textContent=v.value.toUpperCase()+" \xB7 "+w}let k=n();f.forEach((v,w)=>v.value=k[w]),i.disabled=k===I({keyboard:t.value}),d.textContent=h}function y(){o.keyLayouts={...l},s?.("keyboard")}function g(h,k){h===I({keyboard:t.value})?delete l[t.value]:l[t.value]=h,S(k),s&&y()}return f.forEach((h,k)=>h.onchange=()=>{let v=[...n()],w=v.indexOf(h.value);if(w<0||w===k)return;let H=v[k];v[k]=v[w],v[w]=H,g(v.join(""),ee[k]+" \u2192 "+v[k]+" \xB7 "+ee[w]+" \u2192 "+H)}),i.onclick=()=>g(I({keyboard:t.value}),"Default keys restored."),t.addEventListener("change",()=>S()),S(),y}var je={x:0,y:0,startX:0,startY:0};function De(e,o,s,t,a,l){let[n,i,d,c,p,f,S,y]=e.frames[o],g=2*s/fe.size,h=c*g,k=-p*g,v=1/0;if(t){let m=e.frames[0],E=e.frames.at(-1);h=(f-m[5])/(E[5]-m[5])*(a?s*.67:t.x),k=(S-m[6])/(E[6]-m[6])*(a?-s*1.5:t.y),v=Math.hypot(h-t.x,k-t.y)}let w=n<1&&i>0&&se({clientX:h,clientY:k},je,l),H=Se(w?h:0,w?k:0,s,a,v,t?.width??0);return{scale:n,alpha:i,cancelAlpha:d,x:H.x,y:H.y,handX:h,handY:k,handAlpha:y,cancel:w&&H.cancel}}function We(e,o,s,t,a,{delay:l,buffer:n}={}){let i=o*e.rate+1e-9,d=Math.min(e.frames.length-1,Math.floor(i)),c=De(e,d,s,t,a,n);if(!c.cancel||!V(l))return c;let p=d,f=Math.max(0,d-Math.ceil(l*e.rate/1e3));for(;p>f&&De(e,p-1,s,t,a,n).cancel;)p--;let S=ie(l);S.move(!0,0);let y=(i-p)*1e3/e.rate,g=S.state(y)==="waiting";return{...c,cancel:!g,waiting:g,progress:S.progress(y)}}function Le(e,o,s){let t=document.createElement("details");t.className="gestureGuide",t.innerHTML=`<summary>Try touch aiming</summary>
    <div class="gestureLesson">
    <div class="gestureChoices"><button type="button">Skill 1</button><button type="button">Skill 2</button><button type="button">Cancel drag</button></div>
    <div class="gestureField">
      <div class="gestureTarget" aria-hidden="true">${G("wheelCancel")}</div>
      <button type="button" class="gestureSkill"><img alt="" draggable="false"></button>
      <div class="gestureWheel" aria-hidden="true">${G("wheelBase")}${ke}<img src="assets/stick.png" alt=""></div>
      <div class="gestureHand" aria-hidden="true"><img alt="" draggable="false">${G("wheelShine")}</div>
      <b class="gestureCue" aria-hidden="true"></b>
    </div>
    <div class="gestureHint" role="status"></div></div>`,e.querySelector(".cancelDelay").after(t);let[a,l,n]=t.querySelectorAll(".gestureChoices button"),i=t.querySelector(".gestureField"),d=t.querySelector(".gestureHint"),c=i.querySelector("button"),p=i.querySelector(".gestureTarget"),f=i.querySelector(".gestureCue"),S=be(c),y=i.querySelector(".gestureWheel"),g=i.querySelector(".gestureHand"),h=0,k="first",v,w,H,m,E,D,C,O,M=(r,b,x)=>r.style.transform=`translate(calc(-50% + ${b}px),calc(-50% + ${x}px))`;function P({scale:r=1,x:b=0,y:x=0,alpha:B=1,cancel:$=!1,waiting:L=!1,progress:W=0,cancelAlpha:oe=1,handAlpha:le=0,handX:Me=0,handY:Pe=0}={}){c.firstChild.style.transform=`scale(${r})`,y.classList.toggle("active",$),p.classList.toggle("active",$),y.classList.toggle("waiting",L),p.classList.toggle("waiting",L),L&&(C?y:p).style.setProperty("--cancel-progress",W);let re=m?"":L?"Hold to cancel":$?"Release to cancel":"";f.textContent!==re&&(f.textContent=re),p.style.opacity=oe,y.style.opacity=B,M(y.lastChild,b,x),g.style.opacity=le,M(g,Me,Pe)}function N(){S(),cancelAnimationFrame(H),m&&c.hasPointerCapture(m.id)&&c.releasePointerCapture(m.id),m=null}function R(){if(N(),!t.open||!i.clientWidth)return;let{hero:r,percent:b,delay:x,buffer:B}=s();_(y,J(B)),C=o.checked;let $=Math.min(i.clientWidth*.35,i.clientHeight*.38),L=Math.min(54,i.clientWidth*.19,i.clientHeight*.23,$/(C?ve:1)*100/b);E=L*b/100,D={x:i.clientWidth*.42,y:-i.clientHeight*.44,width:L*1.08},c.style.width=L+"px",M(y,0,0),y.style.width=E*2+"px",g.style.width=L*1.56*(v?.[k].handScale??.8)/.8+"px",p.style.width=D.width+"px",M(p,D.x,D.y),p.hidden=C,y.classList.toggle("edge",C),O=r.name+" \xB7 "+r.skills[h][0],c.setAttribute("aria-label","Drag to aim "+O),c.firstChild.src=te(r,h);let W=C?"past the dashed ring":"over \xD7";d.textContent=O+" \xB7 Drag to aim. "+(x?"Hold "+W+" for "+x+" ms to cancel.":"Release "+W+" to cancel.");for(let[oe,le]of[a,l,n].entries())le.setAttribute("aria-pressed",String(k===["first","second","cancel"][oe]));P()}function u(){if(R(),!v||!t.open||!i.clientWidth)return;let r=v[k],b=performance.now(),x=s(),B=matchMedia("(prefers-reduced-motion: reduce)").matches;function $(L){if(!i.isConnected||!i.clientWidth||!t.open)return;let W=B?k==="cancel"?1.3:1.1:Math.max(0,(L-b)/1e3);if(W*r.rate>=r.frames.length){P();return}P(We(r,W,E,k==="cancel"?D:null,C,x)),B||(H=requestAnimationFrame($))}$(b)}t.ontoggle=()=>{if(!t.open){N();return}if(R(),i.parentElement.scrollIntoView({block:"nearest"}),v){u();return}w||(g.firstChild.src="assets/wheel-hand.png",w=fetch("assets/gesture.json").then(r=>r.json()).then(r=>{v=r,m||u()}).catch(()=>{w=null}))},a.onclick=()=>{h=0,k="first",u()},l.onclick=()=>{h=1,k="second",u()},n.onclick=()=>{k="cancel",u()},c.addEventListener("touchmove",r=>{m&&r.cancelable&&r.preventDefault()},{passive:!1}),c.onpointerdown=r=>{if(m||r.button!==0)return;R(),c.setPointerCapture(r.pointerId);let b=c.getBoundingClientRect(),{origin:x,delay:B,buffer:$}=s();m={id:r.pointerId,buffer:$,guard:ie(B),...ge(r,b,x)},_(y,J($),m),M(y,m.x-b.left-b.width/2,m.y-b.top-b.height/2),S(!0)};function A(){if(!m||!t.open||!i.isConnected)return;let r=m.guard.state(),b=r==="waiting";y.classList.toggle("tapAim",m.range===0),P({...m.aim,cancel:r==="active",waiting:b,progress:m.guard.progress()});let x=b?"Hold to cancel":r?"Release to cancel":m.range?O+" \xB7 "+m.range+"% of wheel radius":"Tap \xB7 Auto aim";d.textContent!==x&&(d.textContent=x),b&&(H=requestAnimationFrame(A))}function j(r){let b=se(r,m,m.buffer);if(b&&r.pointerType!=="mouse"&&m.lastX!=null&&qe(r,m.lastX,m.lastY)||(m.lastX=r.clientX,m.lastY=r.clientY,m.range==null&&!b))return;let x=b?r.clientX-m.x:0,B=b?r.clientY-m.y:0,$=we(r,x,B,E,C,b?p:null);m.guard.move(b&&$.cancel,r.timeStamp),m.aim=$,m.range=Math.round($.fraction*100)}return c.onpointermove=r=>{r.pointerId===m?.id&&(Te(r,j),j(r),m.range!=null&&(cancelAnimationFrame(H),A()))},c.onpointerup=r=>{if(r.pointerId!==m?.id)return;c.onpointermove(r);let{guard:b,range:x,buffer:B}=m;_(y,J(B));let $=b.state(r.timeStamp)==="active";cancelAnimationFrame(H),m=null,S(!1),M(y,0,0),P(),d.textContent=$?"Canceled \xB7 Drag again to practice":x?O+" \xB7 Released at "+x+"%":"Tap \xB7 Auto aim"},c.onlostpointercapture=c.onpointercancel=r=>{r.pointerId===m?.id&&R()},c.onclick=r=>{r.detail||u()},o.addEventListener("change",R),new ResizeObserver(()=>{t.open&&i.clientWidth&&(D?.x!==i.clientWidth*.42||D?.y!==-i.clientHeight*.44)&&R()}).observe(i),R}function rt(e,o,s,t){let a={skillWheel:U(o.skillWheel)?o.skillWheel:"normal",wheelOrigin:Z(o),cancelDelay:V(o.cancelDelay),skillRadius:K(o.skillRadius),autoByHero:{...o.autoByHero},aimByHero:{...o.aimByHero},castByHero:{...o.castByHero}},l=e.querySelector(".wheelSettings"),n=[s,...$e.filter(u=>u.id!==s.id).sort((u,A)=>u.name.localeCompare(A.name))];l.innerHTML=`
    <label>Skill settings for<select name="wheelHero">
      <option value="">Global default</option>
      ${n.map(u=>`<option value="${u.id}">${u.name}</option>`).join("")}
    </select></label>
    <label hidden>${T.autoAdd.title}<select name="heroAuto">
      <option value="inherit">Use global</option>
      <option value="on">On</option><option value="off">Off</option>
    </select></label>
    <label>Skill wheel position<select name="wheelOrigin">
      <option value="inherit">Use global</option>
      <option value="fixed">Fixed on button</option><option value="finger">Finger position</option>
    </select></label>
    <small class="chaseHelp wheelHelp"></small>
    <label>Touch skill aim<select name="skillWheel">
      <option value="inherit">Use global</option>
      <option value="quick">Quick</option><option value="normal">Normal</option>
      <option value="precise">Precise</option><option value="custom">Custom</option>
    </select></label>
    <div class="aimSample">
      <div class="aimDisc">${G("wheelBase")}<img src="assets/stick.png" alt=""></div>
      <div><output aria-live="polite"></output>
        <input aria-label="Skill wheel radius" name="skillRadius" type="range" min="65" max="175" step="1">
        <small>A smaller wheel takes a shorter swipe to reach full range.</small>
      </div>
    </div>
    <div class="cancelDelay">
      <label>Cancel protection \xB7 All heroes<output></output>
        <input name="cancelDelay" type="range" min="${T.minimum}" max="${T.maximum}" step="1" value="${a.cancelDelay}">
      </label>
      <button type="button">Use ${T.preset} ms</button>
      <small class="chaseHelp"></small>
    </div>
    <div class="heroCasting" hidden>
      <small class="chaseHelp">Desktop casting \xB7 Shift previews a skill until release. Touch controls stay the same.</small>
      ${[0,1,2,3].map(u=>`<label><span></span><select name="castSlot${u}">
        <option value="inherit">Use global</option><option value="press">On keypress</option>
        <option value="release">On release</option><option value="click">On click</option>
      </select></label>`).join("")}
    </div>`;let i=l.querySelector(".heroCasting"),d=[...i.querySelectorAll("select")];d.forEach((u,A)=>u.onchange=()=>{Ae(a,c.value,A,u.value),t&&(v(),t("castByHero"))});let c=l.querySelector("[name=wheelHero]"),p=l.querySelector("[name=skillWheel]"),f=l.querySelector("[name=wheelOrigin]"),S=l.querySelector(".wheelHelp"),y=l.querySelector(".aimSample"),g=y.querySelector("input"),h=y.querySelector("output"),k=l.querySelector(".aimDisc"),v=()=>Object.assign(o,a),w=e.querySelector("[name=auto]"),H=l.querySelector("[name=heroAuto]");function m(){H.options[0].textContent="Use global ("+(w.checked?"On":"Off")+")";let u=a.autoByHero[s.id];e.querySelector(".autoScope").textContent=u==null?"Choose a hero below to override this default.":`${s.name} has a separate setting (${u?"On":"Off"}). Change it under Skill settings for.`}w.addEventListener("change",m),m(),H.onchange=()=>{c.value&&(H.value==="inherit"?delete a.autoByHero[c.value]:a.autoByHero[c.value]=H.value==="on",m(),t&&(v(),t("autoByHero")))};let E=e.querySelector("[name=skillBuffer]"),D=Le(l,e.querySelector("[name=edgeCancel]"),()=>({hero:n.find(u=>u.id===Number(c.value))||s,percent:Number(g.value),origin:Z(a,c.value),delay:a.cancelDelay,buffer:E.valueAsNumber}));E.addEventListener("input",D);let C=l.querySelector("[name=cancelDelay]");function O(){let u=Number(C.value),A=u?u+" ms":"Off";l.querySelector(".cancelDelay output").textContent=A,l.querySelector(".cancelDelay small").textContent=u?"Hold in the cancel zone until it turns red. Releasing earlier casts the skill.":"Cancel immediately on release in the zone. Increase the delay to prevent accidental cancels.",C.setAttribute("aria-valuetext",A)}C.oninput=O,C.onchange=()=>{a.cancelDelay=V(Number(C.value)),O(),D(),t&&(v(),t("cancelDelay"))},l.querySelector(".cancelDelay button").onclick=()=>{C.value=T.preset,C.onchange()},O();function M(){let u=Number(g.value);h.textContent="Radius \xB7 "+u+"% of button width",k.style.width=u/175*100+"%",g.hidden=p.value!=="custom",g.setAttribute("aria-valuetext",u+"% of button width"),y.hidden=!c.value&&g.hidden,D()}function P(){let u=c.value,A=n.find(b=>b.id===Number(u));i.hidden=H.parentElement.hidden=!A,A&&H.setAttribute("aria-label",A.name+" \xB7 "+T.autoAdd.title);let j=a.autoByHero[u];H.value=j==null?"inherit":j?"on":"off",A&&d.forEach((b,x)=>{b.previousElementSibling.textContent=x===3?"Common skill":A.skills[x][0],b.disabled=xe(A.id,x),b.value=b.disabled?"release":He(a,u,x)});let r=a.aimByHero[u];f.options[0].hidden=f.options[0].disabled=!u,f.value=u?Q(r?.origin)?r.origin:"inherit":a.wheelOrigin,S.textContent=Z(a,u)==="fixed"?"Aim from the center of the skill button, even when you touch its edge.":"Aim from where your finger first touches the skill button.",p.options[0].hidden=p.options[0].disabled=!u,p.value=u?U(r?.mode)?r.mode:"inherit":a.skillWheel,g.value=ye(a,u),M()}function N(){let u=c.value,A=u?a.aimByHero[u]?.radius:a.skillRadius,j=p.value==="custom"?Number(g.value):K(A);if(!u)a.skillWheel=p.value,a.skillRadius=j,a.wheelOrigin=f.value;else{let r=U(p.value)?{mode:p.value,radius:j}:{};Q(f.value)&&(r.origin=f.value),Object.keys(r).length?a.aimByHero[u]=r:delete a.aimByHero[u]}P(),t&&(v(),t("skillWheel"))}c.onchange=P,f.onchange=N,p.onchange=()=>{let u=c.value?a.aimByHero[c.value]?.radius:a.skillRadius;p.value==="custom"&&u!=null&&(g.value=K(u)),N()},g.oninput=M,g.onchange=N;let R=a.aimByHero[s.id];return(U(R?.mode)||Q(R?.origin)||a.castByHero[s.id]||s.id in a.autoByHero)&&(c.value=s.id),P(),v}var Fe={move:"Movement",face:"Hero facing",smart:"Smart targeting"},z={monsterHealth:{...F.monsterHealth,help:{display:"Show current HP above monsters. The Smite marker shows the finishing threshold.",hide:"Hide monster HP numbers. Health bars, reset warnings and Smite markers stay visible."}},stickMode:{title:"Movement joystick",labels:me,help:{follow:"Touch near the wheel to place it under your thumb. Drag farther to move the wheel with you.",visual:"Touch near the wheel to steer from that point. The wheel stays in place.",fixed:"Drag from the wheel itself. Its center stays fixed."}},preciseAttack:{title:"Precise Basic Attack",labels:q.modes,help:{off:"Tap Attack to strike immediately. Hold to repeat.",precise:"Drag Attack to place the crosshair on an enemy. Release on gold to lock or red to unlock.",fan:"Drag Attack to aim the fan. Release to lock the enemy closest to its center line."}},minimapAim:{...T.minimapAim,slider:T.indicator.slider,help:{stable:"Hold the minimap with one finger and drag the skill wheel with another. Small movements fine-tune Burning Sun Arrow and Shark Cannon.",direct:"Hold the minimap and drag the skill wheel. Burning Sun Arrow and Shark Cannon follow every movement directly."}},skillIndicator:{title:"Precise Skill Indicator",labels:T.indicator.modes,slider:T.indicator.slider,help:{fan:"Drag Daji\u2019s second skill or Consort Yu\u2019s ultimate to pick the enemy closest to the center line of a 90\xB0 fan.",precise:"Drag Daji\u2019s second skill or Consort Yu\u2019s ultimate to aim the crosshair. Release on a distant target to approach and cast."}},precisionCast:{title:"Casting Method",labels:q.casting,help:{lift:"Release to attack. You can aim first without striking the default target.",tap:"Attack immediately, then drag to change your target for the next strike.",adaptive:"A quick drag aims first. Holding Attack starts repeating after a short delay that adapts to your swipes."}}};function Y(e){let{title:o,labels:s,slider:t=ne}=z[e],{width:a,height:l,thumb:n,trackHeight:i}=t;return`<label class="modeRow">${o}
    <span class="modeOptions" style="--stops:${Object.keys(s).length};--track-width:${a}px;--track-height:${i}px;--thumb:${100*n/a}%;--height:${l}px">
      <input type="range" min="0" max="${Object.keys(s).length-1}" step="1" name="${e}" aria-describedby="${e}Help">
      <span aria-hidden="true">${Object.values(s).map(d=>`<span>${d}</span>`).join("")}</span>
    </span>
  </label><small class="chaseHelp" id="${e}Help"></small>`}function Ie(e,o){let{labels:s,help:t}=z[e.name],a=Object.keys(s),l=()=>{let n=a[e.valueAsNumber];e.setAttribute("aria-valuetext",s[n]);let{start:i,travel:d,width:c}=z[e.name].slider??ne,p=i+d*e.valueAsNumber/(a.length-1);e.parentElement.style.setProperty("--handle-left",100*p/c+"%"),Array.from(e.nextElementSibling.children).forEach((f,S)=>f.classList.toggle("selected",S===e.valueAsNumber)),e.closest("label").nextElementSibling.textContent=t[n],e.name==="preciseAttack"&&(e.closest("section").querySelector(".precisionOptions").hidden=n==="off")};e.value=a.indexOf(o),e.addEventListener("input",l),l()}function Ee(e){let{min:o,max:s,point:t,tint:a}=q.buffer,l=e?"skillBuffer":"attackBuffer",n=e?l:"precisionBuffer",i=(e?"Skill":"Basic Attack")+" Buffer Zone",d=e?te(e,0):"assets/attack.png",c=e?q.buffer.skillFace:q.buffer.face;return`<label class="bufferRow">
    <span class="bufferPreview" aria-hidden="true" style="--icon:url(${d});--point:${100*t/c}%;--tint:${a/255}"></span>
    ${i}
    <output for="${l}"></output>
    <input id="${l}" type="range" name="${n}" aria-label="${i}" aria-describedby="${l}Help" min="${o}" max="${s}" step=".1">
  </label>
  <small class="chaseHelp" id="${l}Help">Release inside the blue circle for smart targeting. Drag outside to aim manually. ${e?"On a fixed wheel you can also return to your first touch.":"Return to the circle to keep your current lock."}</small>`}function Ne(e){let{ring:o,preset:s}=q.buffer,t=e.name==="skillBuffer"?q.buffer.skillFace:q.buffer.face,a=e.closest("label"),l=a.querySelector("output"),n=()=>{l.textContent=e.valueAsNumber.toFixed(1),a.style.setProperty("--zone",100*o/t*e.valueAsNumber/s+"%"),e.style.setProperty("--level",100*(e.valueAsNumber-e.min)/(e.max-e.min)+"%")};e.addEventListener("input",n),n()}function Re(e,{title:o,labels:s},t){return`<div class="battleChoices ${e==="target"?"targetPriority":e}">
    <details>
      <summary><span id="${e}Title">${o}</span><img src="assets/target-help.png" alt="Help"></summary>
      ${t}
    </details>
    <div role="radiogroup" aria-labelledby="${e}Title">
      ${Object.entries(s).map(([a,l])=>`<label><input type="radio" name="${e}" value="${a}"><span>${l}</span></label>`).join("")}
    </div>
  </div>`}function Ge(){let{width:e,height:o,thumb:s,fillHeight:t,fillInset:a,min:l,max:n}=de;return`<label class="cameraSpeed" for="panSpeed">
    <span>Camera sensitivity <output for="panSpeed"></output></span>
    <span class="cameraRange" style="--track-width:${e}px;--thumb:${s}px;--bar:${o}px;--fill:${t}px;--inset:${a}px">
      <span class="cameraTrack" aria-hidden="true"></span>
      <input id="panSpeed" type="range" name="panSpeed" min="${l}" max="${n}" step=".01" aria-label="Camera sensitivity">
      <span class="cameraLimits" aria-hidden="true"><span>Slow</span><span>Fast</span></span>
    </span>
  </label>`}function X(e,o=""){return`<label class="infoToggle"><span>${F[e].title}</span>${o}
    <input type="checkbox" name="${e}"></label>`}function Ye(){let{min:e,max:o}=F.visionStrength;return`<h3 class="infoTitle">Battle information</h3>
    ${X("targetInfo",'<img alt="" src="assets/info-sample-target.png">')}
    <small class="chaseHelp">See the selected enemy\u2019s health, physical attack, physical defense, magic attack and magic defense.</small>
    ${X("showFps",'<img alt="" src="assets/info-sample-fps.png">')}
    ${X("avatarGold")}
    <small class="chaseHelp">Show total gold value on teammate and visible enemy portraits. Timers take priority.</small>
    ${X("skillLabels",'<span class="exampleSkill" aria-hidden="true">Damage</span>')}
    ${X("skillDecimals",'<span class="exampleCD" aria-hidden="true">4.3</span>')}
    <small class="chaseHelp">Show tenths in the last 5 seconds of a skill cooldown.</small>
    ${Y("monsterHealth")}
    <label>Highlight vision range<input type="checkbox" name="visionRange"></label>
    <label class="volumeRow visionStrength">Fog intensity
      <input type="range" name="visionStrength" aria-label="Fog intensity" min="${e}" max="${o}" step="1">
      <output></output>
    </label>
    <small class="chaseHelp">Adjust the darkness outside allied sight on the field and map. Brush and stealth can still hide enemies inside it.</small>`}function ae(e,o){return`<label class="volumeRow">${o}
    <input type="range" name="${e}" aria-label="${o}" min="0" max="100" step="1">
    <output></output>
  </label>`}function vt(e,o){let s=[["Battle","Battle settings",`
      ${e}
      <label>Camera elevation<select name="cameraElevation">
        <option value="standard">Standard</option><option value="close">Close-up</option>
      </select></label>
      <label>Hero names<select name="heroNames">
        <option value="off">Off</option><option value="enemy">Enemies</option><option value="all">Everyone</option>
      </select></label>
      <label>MVP animation<select name="mvpPlayback">
        <option value="full">Full</option><option value="brief">Brief</option><option value="off">Off</option>
      </select></label>
      ${Re("scoreGesture",F.scoreGesture,`
        <p>Choose one gesture for all heroes. Use it on the score for the report or on the gear to pause and open Settings.</p>
        <p>Double-tap allows ${F.scoreGesture.doubleMs} ms between taps. Tap and Hold opens the panel after ${F.scoreGesture.holdMs} ms.</p>
        <p>With Single Tap, hold the score for a live preview. Tab and Esc keep their shortcuts.</p>`)}
      <label>Auto-decline surrender votes<input name="autoReject" type="checkbox"></label>
      <label><span>Fullscreen<small class="fullStatus" role="status">Applies immediately to this tab</small></span><input class="fullToggle" aria-label="Fullscreen" type="checkbox"></label>
      <label>Keep screen awake in battle<input name="keepAwake" type="checkbox"></label>
      <label>5v5 battle guide<input name="battleGuide" type="checkbox"></label>
      <small class="chaseHelp">Show tips and highlight controls during play. Battle announcer volume controls spoken tips.</small>
      <label>Auto-buy equipment<input type="checkbox" name="autoBuy"></label>
      <small class="chaseHelp">Buy the suggested item after five seconds. Preorders come first. Tap or press V to buy early. Hold a price to inspect it. The timer keeps running.</small>
      <label>Show next item<input type="checkbox" name="showNextItem" aria-describedby="nextItemHelp"></label>
      <small class="chaseHelp" id="nextItemHelp">Between purchases, show how much gold you still need. Tap the estimate or press Shift + B to see the recipe. You can still buy affordable items with this off.</small>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Damage direction<input type="checkbox" name="damageDirections" aria-describedby="directionHelp"></label>
      <small class="chaseHelp" id="directionHelp">When you lose HP, an arrow beside your hero briefly points toward the attacker. Orange means physical damage, violet means magic and white means true damage. Only visible heroes, bosses and defenses trigger it.</small>
      <label>Low HP warning<input type="checkbox" name="healthWarning"></label>
      <small class="chaseHelp">The screen edges turn red below 20% HP. The pulse speeds up below 10%. Reduced motion keeps the color steady.</small>
      <label>${q.portraits.title}<input type="checkbox" name="portraits" aria-describedby="portraitHelp"></label>
      <small class="chaseHelp" id="portraitHelp">Tap a portrait to lock and attack in range. Tap again to unlock. Drag a skill to a portrait to aim one cast. With incoming shot warnings on, a red ! marks attacks that could draw tower or crystal fire.</small>
      <label>Incoming shot warnings<input type="checkbox" name="shotWarnings" aria-describedby="shotHelp"></label>
      <small class="chaseHelp" id="shotHelp">Timers and hit counts follow your movement. Entering means stopping avoids the marked attack. Locked means it follows you. Follow teal arrows to dodge, or amber arrows to avoid some hits. Aim Flash to check your landing against attacks and tower range. Guard, Resist, Block and Clear show when a skill or item can protect you. Reflect warns of damage from Spikemail.</small>
      <label>Offscreen enemy alerts<input type="checkbox" name="edgeAlerts"></label>
      ${Ye()}`],["Attack","Basic attacks",`
      <div class="attackModes" role="group" aria-label="Attack layout">
        <button type="button" data-mode="basic"><img width="476" height="296" alt="" src="assets/settings-basic.png"><span>Basic</span></button>
        <button type="button" data-mode="advanced"><img width="476" height="296" alt="" src="assets/settings-advanced.png"><span>Advanced</span></button>
      </div>
      <label>Minion and tower buttons<input type="checkbox" name="advanced"></label>
      <label>Slide between attack buttons<input type="checkbox" name="slideAttack" aria-describedby="slideAttackHelp"></label>
      <small class="chaseHelp" id="slideAttackHelp"></small>
      <label>Last-hit, tower, camp and sharing hints<input type="checkbox" name="lastHitHints"></label>
      <label>Attack timing meter<input type="checkbox" name="attackTiming" aria-describedby="attackTimingHelp"></label>
      <small class="chaseHelp" id="attackTimingHelp">Under your health bar, orange shows windup. Move on blue. Tap when the end lights up to queue a swing. Tap a sword portrait to lock and attack. An orange ! warns that the target could slip out of range. Drag Attack in Precise or Fan-shaped mode to see your target and when you can queue a hit.</small>
      <label>Tap enemy health bars<input type="checkbox" name="tapHealthBars" aria-describedby="barTapHelp"></label>
      <small class="chaseHelp" id="barTapHelp">Tap a hero, boss, golem, Falcon or Sprite bar to lock and attack once in range. Tap again to unlock. Hold overlapping bars and slide to choose.</small>
      ${Re("target",q.priority,`
        <p>Health options favor heroes. At 500 of 5,000 HP (10%) versus 300 of 1,000 HP (30%), percentage picks the first hero. Absolute health picks the second.</p>
        <p>Nearest Unit can pick a closer minion, monster or exposed structure. Lock an enemy to override your priority.</p>`)}
      ${Y("preciseAttack")}
      <div class="precisionOptions" hidden>
        ${Y("precisionCast")}
        ${Ee()}
      </div>
      <label>Auto basic attack<input type="checkbox" name="autoAttack"></label>
      <label>Chase distance<select name="chase" aria-describedby="chaseHint">
        <option value="off">Off</option>
        ${q.distances.map(t=>`<option value="${t}">${t==="close"?"Close":"Standard"}</option>`).join("")}
      </select></label>
      <label>Chase while moving<input type="checkbox" name="chaseWhenMove" aria-describedby="chaseHint"></label>
      <small class="chaseHelp" id="chaseHint"></small>`],["Layout","Movement and camera",`
      <div class="layoutEntry">
        <button class="editLayout" type="button" aria-haspopup="dialog"><img src="assets/layout-edit.png" alt="">Customize touch layout</button>
        <small>Tap two skills to swap them, or drag any button. Portrait and landscape keep separate layouts.</small>
      </div>
      ${Y("stickMode")}
      ${pe}
      <label>Camera movement<select name="cameraMovement" aria-describedby="cameraHelp">
        <option value="off">Off</option><option value="swipe">Swipe</option><option value="wheel">Wheel</option>
      </select></label>
      <small class="chaseHelp" id="cameraHelp"></small>
      <div class="cameraGestures">
        ${Ge()}
        <label>Dynamic sensitivity<input type="checkbox" name="dynamicSensitivity"></label>
        <small class="chaseHelp">Swipe faster to cover more ground. Swipe slowly for small adjustments.</small>
      </div>
      <label><span><img src="assets/camera-eye.png" alt="">Camera shift button</span><input type="checkbox" name="cameraShift"></label>
      <small class="chaseHelp">Drag the camera icon to keep the view ahead of your hero. Tap it to center again.</small>`],["Skills","Skill controls",`
      <label>${T.autoAdd.title}<input type="checkbox" name="auto"></label>
      <small class="chaseHelp">Use recommended upgrades after ${ce} seconds. <span class="autoScope"></span></small>
      <label>Unaimed touch skills<select name="touchCast">
        ${T.touchCast.map(t=>`<option value="${t}">${t==="press"?"On press":"On release"}</option>`).join("")}
      </select></label>
      <small class="chaseHelp">On press casts instantly when no aim is needed. Choose On release to preview, cancel or hold for details.</small>
      <label>Hold to show skill details<input type="checkbox" name="holdSkillInfo"></label>
      <small class="chaseHelp">Hold + for 1 second to compare ranks in either cast mode. Hold Recall, Recovery or a skill cast on release for 1 second to read its details. Lift to close. Drag to aim before details appear. Charged skills and recasts keep their normal controls.</small>
      ${Y("skillIndicator")}
      ${Ee(o)}
      <div class="wheelSettings"></div>
      <label>Drag past wheel to cancel<input type="checkbox" name="edgeCancel"></label>
      <label>Lead moving targets<input type="checkbox" name="leadAim"></label>
      <small class="chaseHelp">Tap a delayed ground spell, Earworm, Time Bomb, Time Lapse, Divine Judgment, Burning Sun Arrow, Shark Cannon, Blossoming Fan, Vortex Brand, Burst Ram, Thunderblaze, Cloudchaser, Strike, Moonslash, Soul Impact, Oak Bolt, Scorching Barrage, Chaos Cinders or Blazing Brilliance to aim ahead of a moving hero. The dotted line estimates their position at first impact. Garuda aims for more hits from the first 15 arrows of Wings of Judgment. Moonslash checks whether the launch will hold the target for the second cut. Blade Tempest checks both cuts without steering the dash. Drag to place the spell yourself. Attack timing warns if a hero may leave range before your swing. Tower and crystal warnings check where the hero will be when you hit.</small>
      <label>Group aim on tap<input type="checkbox" name="groupAim"></label>
      <small class="chaseHelp">Catch nearby heroes while keeping your target in the attack. Gold marks the main target or stronger hits. Green marks other hits. Burst Ram, Thunderblaze, Cloudchaser and Strike can turn slightly to catch another hero. Movement-directed dashes keep your heading. Garuda can catch another hero without giving up predicted hits on your target. Xiao Qiao looks for extra fan hits. Angela can line up several heroes for the first beam pulse. Sun Bin can aim around a soldier or catch several heroes in Time Lapse. Angela, Cai Yan, Consort Yu and Kaizer look for paths past blockers. Kaizer can bounce Vortex Brand through visible units to reach a hero. Drag to aim manually.</small>
      <label>Dash direction<select name="dashAim">
        <option value="target">Enemy target</option><option value="move">Movement</option>
      </select></label>
      <small class="chaseHelp">Movement follows the joystick or movement keys on tap. Aim manually to override.</small>
      <label>No target on tap<select name="noTarget">
        <option value="cancel">Cancel cast</option><option value="move">Farthest point</option>
      </select></label>
      <small class="chaseHelp">When Lu Bu or Lian Po has no target for his ultimate, cancel the tap or jump the full distance along the movement direction. Standing still uses the hero\u2019s facing.</small>
      <label>Flash direction<select name="flashAim">
        ${T.flashDirections.map(t=>`<option value="${t}">${Fe[t]}</option>`).join("")}
      </select></label>
      <small class="chaseHelp">Movement follows the stick or keys. ${Be(o)} Drag or aim with the mouse to override.</small>
      <label>Movement collision warning<input type="checkbox" name="collisionWarning" aria-describedby="collisionHelp"></label>
      <small class="chaseHelp" id="collisionHelp">Red marks a blocked destination. Blue shows where you\u2019ll land. Short landing compares the distance you can travel with the distance you aimed for.</small>
      <label>Follow skill aim<input type="checkbox" name="followSkills"></label>
      ${Y("minimapAim")}
      <label>Long-range aim view<input type="checkbox" name="aimInset"></label>
      <small class="chaseHelp">See distant enemies near your shot as you aim Burning Sun Arrow or Shark Cannon. Your team needs vision of them.</small>`],["Keys","Mouse and keyboard",`
      <label>Match keyboard<select name="keyboard">
        <option value="qwerty">QWERTY \xB7 WASD</option><option value="azerty">AZERTY \xB7 ZQSD</option>
      </select></label>
      <small class="chaseHelp">By default, AZERTY uses A for the first skill and W for last hits. The number row works without Shift.</small>
      <details class="keyEditor">
        <summary>Customize match keys</summary>
        <small>Choosing a letter swaps the two actions. Each keyboard layout keeps its own keys.</small>
        <div class="keyGrid"></div>
        <small role="status"></small>
        <button type="button">Restore default keys</button>
      </details>
      <label>Keyboard quick cast<input type="checkbox" name="quickCast"></label>
      <small class="chaseHelp">Press a skill key to cast at the cursor. Hold Shift first to preview. Charged skills still cast on release.</small>
      <label>Desktop click to cast<input type="checkbox" name="clickCast"></label>
      <small class="chaseHelp">Select a skill by key or click. Left-click to cast. Right-click to cancel. This turns off quick cast.</small>`],["Audio","Game audio",`
      <label><span><img src="assets/settings-volume.png" alt="">Game audio</span><input type="checkbox" name="sound"></label>
      ${ae("interfaceVolume","Menu sounds")}
      ${ae("effectsVolume","Battle effects")}
      ${ae("announcerVolume","Battle announcer")}
      <label><span><img src="assets/settings-voice.png" alt="">Hero voices</span><input type="checkbox" name="voices"></label>
      ${ae("voiceVolume","Voice volume")}`]];return`<div class="settingsBody">
    <div class="settingsIndex" role="navigation" aria-label="Settings sections">
      ${s.map(([t])=>`<button type="button" aria-controls="options${t}">${t}</button>`).join("")}
    </div>
    <div class="settingScroll">
      ${s.map(([t,a,l])=>`<section id="options${t}"><h3>${a}</h3>${l}</section>`).join("")}
    </div>
  </div>`}function ze(e){let o=e.querySelector(".settingScroll"),s=[...o.children],t=[...e.querySelectorAll(".settingsIndex button")];function a(l){t.forEach((n,i)=>{n.tabIndex=l===i?0:-1,l===i?n.setAttribute("aria-current","location"):n.removeAttribute("aria-current")})}a(0),o.onscroll=()=>a(s.findLastIndex(l=>l.offsetTop<=o.scrollTop+2)),t.forEach((l,n)=>{let i=()=>s[n].querySelector(":is(button,input,select):enabled:not([hidden])");s[n].addEventListener("keydown",d=>{d.key==="Tab"&&d.shiftKey&&l.hasAttribute("aria-current")&&d.target===i()&&(d.preventDefault(),l.focus())}),l.onclick=()=>{o.scrollTop=s[n].offsetTop,a(n)},l.onkeydown=d=>{if(d.key==="Tab"&&!d.shiftKey){let f=i();f&&(d.preventDefault(),f.focus());return}let c={ArrowUp:n-1,ArrowLeft:n-1,ArrowDown:n+1,ArrowRight:n+1,Home:0,End:t.length-1}[d.key];if(c===void 0)return;d.preventDefault();let p=t[(c+t.length)%t.length];p.focus(),p.click()}})}function Ue(e){let o=e.querySelector("[name=chase]"),s=e.querySelector("[name=chaseWhenMove]"),t=()=>{s.disabled=o.value==="off",e.querySelector("#chaseHint").textContent=s.disabled?"Choose Close or Standard to chase a target while holding Attack.":"Search up to "+Ce(o.value)+" units beyond attack range. "+(s.checked?"Hold Attack to approach even while steering. Release to follow your stick or keys.":"Hold Attack to approach. Steering takes priority, so you can back away while attacking.")};o.addEventListener("change",t),s.addEventListener("change",t),t();let a=e.querySelector("[name=advanced]"),l=e.querySelector("[name=preciseAttack]"),n=e.querySelector("[name=slideAttack]"),i=()=>{let d=Object.keys(q.modes)[l.valueAsNumber]!=="off";n.disabled=!a.checked||d,e.querySelector("#slideAttackHelp").textContent=a.checked?d?"Set Precise Basic Attack to Off to free up the drag gesture.":"Hold Attack, the helmet or the tower. Slide onto another button to switch targets while steering.":"Enable Minion and tower buttons to slide between attacks."};a.addEventListener("change",i),l.addEventListener("input",i),i();for(let d of e.querySelectorAll(".attackModes button")){let c=d.dataset.mode==="advanced",p=()=>d.setAttribute("aria-pressed",a.checked===c);d.onclick=()=>{a.checked!==c&&a.click()},a.addEventListener("change",p),p()}}function Ve(e){let o=()=>{e.nextElementSibling.textContent=e.value+"%",e.style.setProperty("--level",100*(e.valueAsNumber-e.min)/(e.max-e.min)+"%")};e.oninput=o,o()}function Xe(e){let o=e.querySelector("[name=cameraMovement]"),s=["cameraShift","dynamicSensitivity"].map(f=>e.querySelector("[name="+f+"]")),t=e.querySelector("#cameraHelp"),a=e.querySelector("[name=panSpeed]"),l=a.closest(".cameraGestures"),n=l.querySelector("output"),i=()=>{let f=Math.round(a.valueAsNumber*100)+"%";n.textContent=f,a.setAttribute("aria-valuetext",f),l.style.setProperty("--level",f)};a.addEventListener("input",i),i();let d;function c(){d=o.value,l.hidden=d==="off",t.textContent=d==="off"?"Field dragging and edge scrolling are off. Use the minimap to look around.":d==="wheel"?"Drag the upper right of the field to pan continuously. Release to follow your hero.":"Swipe the field to look around. Release to return to your hero."}function p(f){let S=f.currentTarget,y=s.filter(w=>w.checked);if(o.value!=="wheel"||!y.length){c();return}f.stopImmediatePropagation();let g=S===o;g?o.value=d:S.checked=!1;let h=document.createElement("dialog");h.className="cameraPrompt",h.setAttribute("aria-labelledby","cameraQuestion");let k=y.map(w=>w.closest("label").textContent.toLowerCase()).join(" and "),v=g?"Switching to Wheel turns off "+k+".":"Enabling "+k+" switches camera movement to Swipe.";h.innerHTML='<h2 id="cameraQuestion">Switch camera movement?</h2><p>'+v+'</p><button type="button">Cancel</button> <button type="button" class="gold">Switch</button>',document.body.append(h),h.onclose=()=>h.remove(),h.querySelector("button").onclick=()=>h.close(),h.lastElementChild.onclick=()=>{if(h.close(),!!e.isConnected){o.value=g?"wheel":"swipe";for(let w of y)w.checked=!g;for(let w of[o,...y])w.dispatchEvent(new Event("change",{bubbles:!0}))}},h.showModal()}for(let f of[o,...s])f.addEventListener("change",p);c()}function wt(e,o){ue(e),ze(e);let s=e.querySelectorAll(":is(input,select)[name]:not(.wheelSettings *)");for(let n of s)n.type==="radio"?n.checked=n.value===o[n.name]:z[n.name]?Ie(n,o[n.name]):n[n.type==="checkbox"?"checked":"value"]=o[n.name];he(e),Ue(e),Xe(e);let t=e.querySelector("[name=visionRange]"),a=e.querySelector(".visionStrength"),l=()=>{a.hidden=!t.checked};t.addEventListener("change",l),l();for(let n of s){n.closest(".bufferRow")?Ne(n):n.closest(".volumeRow")&&Ve(n);let i=Oe(n.name);i&&n.addEventListener("change",()=>{n.checked&&(e.querySelector("[name="+i+"]").checked=!1)})}return s}function Oe(e){if(e==="quickCast")return"clickCast";if(e==="clickCast")return"quickCast"}function St(e,o){if(e.type==="radio"&&!e.checked)return;let s=Oe(e.name);if(s&&e.checked&&(o[s]=!1),z[e.name]){o[e.name]=Object.keys(z[e.name].labels)[e.valueAsNumber];return}o[e.name]=e.type==="checkbox"?e.checked:e.type==="range"?e.valueAsNumber:e.value}function xt(e,o,s,t,a){let l=o.touchLayouts,n=e.querySelector(".editLayout"),i=()=>{o.touchLayouts=l};return n.onclick=async()=>{let d=e.closest("dialog"),c=n.nextElementSibling,p=c.textContent;if(n.hasAttribute("aria-busy"))return;n.setAttribute("aria-busy","true");let f=setTimeout(()=>{c.textContent="Loading touch layout\u2026"},150);try{let{editLayout:S}=await import("./chunk-BGL2TOOU.js");if(c.textContent=p,!d.open||!n.isConnected||!n.getClientRects().length)return;let y=e.querySelector("[name=advanced]").checked;S(d,l,s,y,a,o,g=>{l=g,t&&(i(),t("touchLayouts"))})}catch(S){console.warn(S),c.textContent="Touch layout unavailable. Reload the game when you return to the lobby."}finally{clearTimeout(f),n.removeAttribute("aria-busy")}},i}export{Qe as a,rt as b,vt as c,wt as d,St as e,xt as f};
