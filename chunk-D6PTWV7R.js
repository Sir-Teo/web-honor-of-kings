import{b as le}from"./chunk-ZRJ2TY44.js";import{a as X,b as W,f as me,h as he,i as fe}from"./chunk-XWPCUNKG.js";import{c as ve}from"./chunk-4KAP3PYT.js";import{a as P,d as q,g as se,i as U,j as z,k as ie,m as V,n as Q,o as re,p as ce,q as N,r as ue,t as te,u as de,v as pe}from"./chunk-MBBX5UHW.js";import{b as ye,c as ge}from"./chunk-BU3SV62E.js";import{d as oe,e as ne,f as ee}from"./chunk-FCCSTCUX.js";import{b as ae,ea as be,va as Z}from"./chunk-DCFNRXAV.js";import{g as C}from"./chunk-OWBVNQBM.js";function je(e,l,s){let t=e.querySelector("[name=keyboard]"),a=e.querySelector(".keyEditor"),o={...l.keyLayouts},n=()=>W({keyboard:t.value,keyLayouts:o}),r=a.querySelector("button"),m=a.querySelector("[role=status]"),c=[...W({})].sort().map(p=>"<option>"+p+"</option>").join(""),f=a.querySelector(".keyGrid");f.innerHTML=X.map(p=>`<label>${p}<select aria-label="${p} key">${c}</select></label>`).join("");let b=[...f.querySelectorAll("select")];function k(p=""){for(let y of t.options){let g=W({keyboard:y.value,keyLayouts:o}).slice(0,4);y.textContent=y.value.toUpperCase()+" \xB7 "+g}let w=n();b.forEach((y,g)=>y.value=w[g]),r.disabled=w===W({keyboard:t.value}),m.textContent=p}function x(){l.keyLayouts={...o},s?.("keyboard")}function v(p,w){p===W({keyboard:t.value})?delete o[t.value]:o[t.value]=p,k(w),s&&x()}return b.forEach((p,w)=>p.onchange=()=>{let y=[...n()],g=y.indexOf(p.value);if(g<0||g===w)return;let d=y[w];y[w]=y[g],y[g]=d,v(y.join(""),X[w]+" \u2192 "+y[w]+" \xB7 "+X[g]+" \u2192 "+d)}),r.onclick=()=>v(W({keyboard:t.value}),"Default keys restored."),t.addEventListener("change",()=>k()),k(),x}function Ae(e,l,s,t,a){let o=e.frames[Math.min(e.frames.length-1,Math.floor(l*e.rate))],[n,r,m,c,f,b,k,x,v]=o,p=b-e.frames[0][5],w=e.frames[0][6]-k,y=s/105,g=p*y*.58,d=w*y*.58;if(t){let D=e.frames.at(-1);g=p/(D[5]-e.frames[0][5])*(a?s*.67:t.x),d=w/(e.frames[0][6]-D[6])*(a?-s*1.5:t.y)}return{scale:n,alpha:r,cancelAlpha:m,x:c*y,y:-f*y,handX:g,handY:d,handAlpha:x,cancel:v>.65}}function ke(e,l,s){let t=document.createElement("details");t.className="gestureGuide",t.innerHTML=`<summary>Try touch aiming</summary>
    <div class="gestureLesson">
    <div class="gestureChoices"><button type="button">Skill 1</button><button type="button">Skill 2</button><button type="button">Cancel drag</button></div>
    <div class="gestureField">
      <div class="gestureTarget" aria-hidden="true">${N("wheelCancel")}</div>
      <button type="button" class="gestureSkill"><img alt="" draggable="false"></button>
      <div class="gestureWheel" aria-hidden="true">${N("wheelBase")}<img src="assets/stick.png" alt=""></div>
      <div class="gestureHand" aria-hidden="true"><img alt="" draggable="false">${N("wheelShine")}</div>
    </div>
    <div class="gestureHint" role="status"></div></div>`,e.querySelector(".cancelDelay").after(t);let[a,o,n]=t.querySelectorAll(".gestureChoices button"),r=t.querySelector(".gestureField"),m=t.querySelector(".gestureHint"),c=r.querySelector("button"),f=r.querySelector(".gestureTarget"),b=se(c),k=r.querySelector(".gestureWheel"),x=r.querySelector(".gestureHand"),v=0,p="first",w,y,g,d,D,L,$,E,O=(i,h,S)=>i.style.transform=`translate(calc(-50% + ${h}px),calc(-50% + ${S}px))`;function M({scale:i=1,x:h=0,y:S=0,alpha:T=1,cancel:A=!1,waiting:j=!1,cancelAlpha:J=1,handAlpha:_=0,handX:He=0,handY:$e=0}={}){c.firstChild.style.transform=`scale(${i})`,k.classList.toggle("active",A),f.classList.toggle("active",A),k.classList.toggle("waiting",j),f.classList.toggle("waiting",j),f.style.opacity=J,k.style.opacity=T,O(k.lastChild,h,S),x.style.opacity=_,O(x,He,$e)}function F(){b(),cancelAnimationFrame(g),d&&c.hasPointerCapture(d.id)&&c.releasePointerCapture(d.id),d=null}function B(){if(F(),!t.open||!r.clientWidth)return;let{hero:i,percent:h,delay:S}=s();$=l.checked;let T=Math.min(r.clientWidth*.35,r.clientHeight*.38),A=Math.min(54,r.clientWidth*.19,r.clientHeight*.23,T/($?ue:1)*100/h);D=A*h/100,L={x:r.clientWidth*.42,y:-r.clientHeight*.44,width:A*1.08},c.style.width=A+"px",O(k,0,0),k.style.width=D*2+"px",x.style.width=A*1.56*(w?.[p].handScale??.8)/.8+"px",f.style.width=L.width+"px",O(f,L.x,L.y),f.hidden=$,k.classList.toggle("edge",$),E=i.name+" \xB7 "+i.skills[v][0],c.setAttribute("aria-label","Drag to aim "+E),c.firstChild.src=Z(i,v);let j=$?"past the dashed ring":"over \xD7";m.textContent=E+" \xB7 Drag to aim. "+(S?"Hold "+j+" for "+S+" ms to cancel.":"Release "+j+" to cancel.");for(let[J,_]of[a,o,n].entries())_.setAttribute("aria-pressed",String(p===["first","second","cancel"][J]));M()}function u(){if(B(),!w||!t.open||!r.clientWidth)return;let i=w[p],h=performance.now(),S=matchMedia("(prefers-reduced-motion: reduce)").matches;function T(A){if(!r.isConnected||!r.clientWidth||!t.open)return;let j=S?1.1:Math.max(0,(A-h)/1e3);if(j*i.rate>=i.frames.length){M();return}M(Ae(i,j,D,p==="cancel"?L:null,$)),S||(g=requestAnimationFrame(T))}T(h)}t.ontoggle=()=>{if(!t.open){F();return}if(B(),r.parentElement.scrollIntoView({block:"nearest"}),w){u();return}y||(x.firstChild.src="assets/wheel-hand.png",y=fetch("assets/gesture.json").then(i=>i.json()).then(i=>{w=i,d||u()}).catch(()=>{y=null}))},a.onclick=()=>{v=0,p="first",u()},o.onclick=()=>{v=1,p="second",u()},n.onclick=()=>{p="cancel",u()},c.onpointerdown=i=>{if(d||i.button!==0)return;B(),c.setPointerCapture(i.pointerId);let h=c.getBoundingClientRect(),{origin:S,delay:T,buffer:A}=s();d={id:i.pointerId,buffer:A,guard:de(T),...re(i,h,S)},O(k,d.x-h.left-h.width/2,d.y-h.top-h.height/2),b(!0)};function H(){if(!d||!t.open||!r.isConnected)return;let i=d.guard.state(),h=i==="waiting";M({...d.aim,cancel:i==="active",waiting:h});let S=h?"Hold to cancel":i?"Release to cancel":d.range?E+" \xB7 "+d.range+"% of wheel radius":"Tap \xB7 Auto aim";m.textContent!==S&&(m.textContent=S),h&&(g=requestAnimationFrame(H))}function R(i){let h=ce(i,d,d.buffer);if(d.range==null&&!h||h&&i.pointerType!=="mouse"&&d.range!=null&&ge(i,d.lastX,d.lastY))return;d.lastX=i.clientX,d.lastY=i.clientY;let S=h?i.clientX-d.x:0,T=h?i.clientY-d.y:0,A=pe(i,S,T,D,$,h?f:null);d.guard.move(h&&A.cancel,i.timeStamp),d.aim=A,d.range=Math.round(A.fraction*100)}return c.onpointermove=i=>{i.pointerId===d?.id&&(ye(i,R),R(i),d.range!=null&&(cancelAnimationFrame(g),H()))},c.onpointerup=i=>{if(i.pointerId!==d?.id)return;c.onpointermove(i);let{guard:h,range:S}=d,T=h.state(i.timeStamp)==="active";cancelAnimationFrame(g),d=null,b(!1),O(k,0,0),M(),m.textContent=T?"Canceled \xB7 Drag again to practice":S?E+" \xB7 Released at "+S+"%":"Tap \xB7 Auto aim"},c.onlostpointercapture=c.onpointercancel=i=>{i.pointerId===d?.id&&B()},c.onclick=i=>{i.detail||u()},l.addEventListener("change",B),new ResizeObserver(()=>{t.open&&r.clientWidth&&(L?.x!==r.clientWidth*.42||L?.y!==-r.clientHeight*.44)&&B()}).observe(r),B}function Qe(e,l,s,t){let a={skillWheel:U(l.skillWheel)?l.skillWheel:"normal",wheelOrigin:Q(l),cancelDelay:te(l.cancelDelay),skillRadius:z(l.skillRadius),autoByHero:{...l.autoByHero},aimByHero:{...l.aimByHero},castByHero:{...l.castByHero}},o=e.querySelector(".wheelSettings"),n=[s,...be.filter(u=>u.id!==s.id).sort((u,H)=>u.name.localeCompare(H.name))];o.innerHTML=`
    <label>Skill settings for<select name="wheelHero">
      <option value="">Global default</option>
      ${n.map(u=>`<option value="${u.id}">${u.name}</option>`).join("")}
    </select></label>
    <label hidden>${C.autoAdd.title}<select name="heroAuto">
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
      <div class="aimDisc">${N("wheelBase")}<img src="assets/stick.png" alt=""></div>
      <div><output aria-live="polite"></output>
        <input aria-label="Skill wheel radius" name="skillRadius" type="range" min="65" max="175" step="1">
        <small>A smaller wheel takes a shorter swipe to reach full range.</small>
      </div>
    </div>
    <div class="cancelDelay">
      <label>Cancel protection \xB7 All heroes<output></output>
        <input name="cancelDelay" type="range" min="${C.minimum}" max="${C.maximum}" step="1" value="${a.cancelDelay}">
      </label>
      <button type="button">Use ${C.preset} ms</button>
      <small class="chaseHelp"></small>
    </div>
    <div class="heroCasting" hidden>
      <small class="chaseHelp">Desktop casting \xB7 Shift previews a skill until release. Touch controls stay the same.</small>
      ${[0,1,2,3].map(u=>`<label><span></span><select name="castSlot${u}">
        <option value="inherit">Use global</option><option value="press">On keypress</option>
        <option value="release">On release</option><option value="click">On click</option>
      </select></label>`).join("")}
    </div>`;let r=o.querySelector(".heroCasting"),m=[...r.querySelectorAll("select")];m.forEach((u,H)=>u.onchange=()=>{fe(a,c.value,H,u.value),t&&(y(),t("castByHero"))});let c=o.querySelector("[name=wheelHero]"),f=o.querySelector("[name=skillWheel]"),b=o.querySelector("[name=wheelOrigin]"),k=o.querySelector(".wheelHelp"),x=o.querySelector(".aimSample"),v=x.querySelector("input"),p=x.querySelector("output"),w=o.querySelector(".aimDisc"),y=()=>Object.assign(l,a),g=e.querySelector("[name=auto]"),d=o.querySelector("[name=heroAuto]");function D(){d.options[0].textContent="Use global ("+(g.checked?"On":"Off")+")";let u=a.autoByHero[s.id];e.querySelector(".autoScope").textContent=u==null?"Choose a hero below to override this default.":`${s.name} has a separate setting (${u?"On":"Off"}). Change it under Skill settings for.`}g.addEventListener("change",D),D(),d.onchange=()=>{c.value&&(d.value==="inherit"?delete a.autoByHero[c.value]:a.autoByHero[c.value]=d.value==="on",D(),t&&(y(),t("autoByHero")))};let L=ke(o,e.querySelector("[name=edgeCancel]"),()=>({hero:n.find(u=>u.id===Number(c.value))||s,percent:Number(v.value),origin:Q(a,c.value),delay:a.cancelDelay,buffer:e.querySelector("[name=skillBuffer]").valueAsNumber})),$=o.querySelector("[name=cancelDelay]");function E(){let u=Number($.value),H=u?u+" ms":"Off";o.querySelector(".cancelDelay output").textContent=H,o.querySelector(".cancelDelay small").textContent=u?"Hold in the cancel zone until it turns red. Releasing earlier casts the skill.":"Cancel immediately on release in the zone. Increase the delay to prevent accidental cancels.",$.setAttribute("aria-valuetext",H)}$.oninput=E,$.onchange=()=>{a.cancelDelay=te(Number($.value)),E(),L(),t&&(y(),t("cancelDelay"))},o.querySelector(".cancelDelay button").onclick=()=>{$.value=C.preset,$.onchange()},E();function O(){let u=Number(v.value);p.textContent="Radius \xB7 "+u+"% of button width",w.style.width=u/175*100+"%",v.hidden=f.value!=="custom",v.setAttribute("aria-valuetext",u+"% of button width"),x.hidden=!c.value&&v.hidden,L()}function M(){let u=c.value,H=n.find(h=>h.id===Number(u));r.hidden=d.parentElement.hidden=!H,H&&d.setAttribute("aria-label",H.name+" \xB7 "+C.autoAdd.title);let R=a.autoByHero[u];d.value=R==null?"inherit":R?"on":"off",H&&m.forEach((h,S)=>{h.previousElementSibling.textContent=S===3?"Common skill":H.skills[S][0],h.disabled=me(H.id,S),h.value=h.disabled?"release":he(a,u,S)});let i=a.aimByHero[u];b.options[0].hidden=b.options[0].disabled=!u,b.value=u?V(i?.origin)?i.origin:"inherit":a.wheelOrigin,k.textContent=Q(a,u)==="fixed"?"Aim from the center of the skill button, even when you touch its edge.":"Aim from where your finger first touches the skill button.",f.options[0].hidden=f.options[0].disabled=!u,f.value=u?U(i?.mode)?i.mode:"inherit":a.skillWheel,v.value=ie(a,u),O()}function F(){let u=c.value,H=u?a.aimByHero[u]?.radius:a.skillRadius,R=f.value==="custom"?Number(v.value):z(H);if(!u)a.skillWheel=f.value,a.skillRadius=R,a.wheelOrigin=b.value;else{let i=U(f.value)?{mode:f.value,radius:R}:{};V(b.value)&&(i.origin=b.value),Object.keys(i).length?a.aimByHero[u]=i:delete a.aimByHero[u]}M(),t&&(y(),t("skillWheel"))}c.onchange=M,b.onchange=F,f.onchange=()=>{let u=c.value?a.aimByHero[c.value]?.radius:a.skillRadius;f.value==="custom"&&u!=null&&(v.value=z(u)),F()},v.oninput=O,v.onchange=F;let B=a.aimByHero[s.id];return(U(B?.mode)||V(B?.origin)||a.castByHero[s.id]||s.id in a.autoByHero)&&(c.value=s.id),M(),y}var Ce={move:"Movement",face:"Hero facing",smart:"Smart targeting"},G={monsterHealth:{...P.monsterHealth,help:{display:"Show current HP above monsters. The Smite marker shows the finishing threshold.",hide:"Hide monster HP numbers. Health bars, reset warnings and Smite markers stay visible."}},stickMode:{title:"Movement joystick",labels:ne,help:{follow:"Touch near the wheel to place it under your thumb. Drag farther to move the wheel with you.",visual:"Touch near the wheel to steer from that point. The wheel stays in place.",fixed:"Drag from the wheel itself. Its center stays fixed."}},preciseAttack:{title:"Precise Basic Attack",labels:q.modes,help:{off:"Tap Attack to strike immediately. Hold to repeat.",precise:"Drag Attack to place the crosshair on an enemy. Release on gold to lock or red to unlock.",fan:"Drag Attack to aim the fan. Release to lock the enemy closest to its center line."}},minimapAim:{...C.minimapAim,slider:C.indicator.slider,help:{stable:"Hold the minimap with one finger and drag the skill wheel with another. Small movements fine-tune Burning Sun Arrow and Shark Cannon.",direct:"Hold the minimap and drag the skill wheel. Burning Sun Arrow and Shark Cannon follow every movement directly."}},skillIndicator:{title:"Precise Skill Indicator",labels:C.indicator.modes,slider:C.indicator.slider,help:{fan:"Drag Daji\u2019s second skill or Consort Yu\u2019s ultimate to pick the enemy closest to the center line of a 90\xB0 fan.",precise:"Drag Daji\u2019s second skill or Consort Yu\u2019s ultimate to aim the crosshair. Release on a distant target to approach and cast."}},precisionCast:{title:"Casting Method",labels:q.casting,help:{lift:"Release to attack. You can aim first without striking the default target.",tap:"Attack immediately, then drag to change your target for the next strike.",adaptive:"A quick drag aims first. Holding Attack starts repeating after a short delay that adapts to your swipes."}}};function I(e){let{title:l,labels:s,slider:t=ee}=G[e],{width:a,height:o,thumb:n,trackHeight:r}=t;return`<label class="modeRow">${l}
    <span class="modeOptions" style="--stops:${Object.keys(s).length};--track-width:${a}px;--track-height:${r}px;--thumb:${100*n/a}%;--height:${o}px">
      <input type="range" min="0" max="${Object.keys(s).length-1}" step="1" name="${e}" aria-describedby="${e}Help">
      <span aria-hidden="true">${Object.values(s).map(m=>`<span>${m}</span>`).join("")}</span>
    </span>
  </label><small class="chaseHelp" id="${e}Help"></small>`}function qe(e,l){let{labels:s,help:t}=G[e.name],a=Object.keys(s),o=()=>{let n=a[e.valueAsNumber];e.setAttribute("aria-valuetext",s[n]);let{start:r,travel:m,width:c}=G[e.name].slider??ee,f=r+m*e.valueAsNumber/(a.length-1);e.parentElement.style.setProperty("--handle-left",100*f/c+"%"),Array.from(e.nextElementSibling.children).forEach((b,k)=>b.classList.toggle("selected",k===e.valueAsNumber)),e.closest("label").nextElementSibling.textContent=t[n],e.name==="preciseAttack"&&(e.closest("section").querySelector(".precisionOptions").hidden=n==="off")};e.value=a.indexOf(l),e.addEventListener("input",o),o()}function we(e){let{min:l,max:s,point:t,tint:a}=q.buffer,o=e?"skillBuffer":"attackBuffer",n=e?o:"precisionBuffer",r=(e?"Skill":"Basic Attack")+" Buffer Zone",m=e?Z(e,0):"assets/attack.png",c=e?q.buffer.skillFace:q.buffer.face;return`<label class="bufferRow">
    <span class="bufferPreview" aria-hidden="true" style="--icon:url(${m});--point:${100*t/c}%;--tint:${a/255}"></span>
    ${r}
    <output for="${o}"></output>
    <input id="${o}" type="range" name="${n}" aria-label="${r}" aria-describedby="${o}Help" min="${l}" max="${s}" step=".1">
  </label>
  <small class="chaseHelp" id="${o}Help">Release inside the blue circle for smart targeting. Release outside to aim manually.</small>`}function Te(e){let{ring:l,preset:s}=q.buffer,t=e.name==="skillBuffer"?q.buffer.skillFace:q.buffer.face,a=e.closest("label"),o=a.querySelector("output"),n=()=>{o.textContent=e.valueAsNumber.toFixed(1),a.style.setProperty("--zone",100*l/t*e.valueAsNumber/s+"%"),e.style.setProperty("--level",100*(e.valueAsNumber-e.min)/(e.max-e.min)+"%")};e.addEventListener("input",n),n()}function Se(e,{title:l,labels:s},t){return`<div class="battleChoices ${e==="target"?"targetPriority":e}">
    <details>
      <summary><span id="${e}Title">${l}</span><img src="assets/target-help.png" alt="Help"></summary>
      ${t}
    </details>
    <div role="radiogroup" aria-labelledby="${e}Title">
      ${Object.entries(s).map(([a,o])=>`<label><input type="radio" name="${e}" value="${a}"><span>${o}</span></label>`).join("")}
    </div>
  </div>`}function De(){let{width:e,height:l,thumb:s,fillHeight:t,fillInset:a,min:o,max:n}=oe;return`<label class="cameraSpeed" for="panSpeed">
    <span>Camera sensitivity <output for="panSpeed"></output></span>
    <span class="cameraRange" style="--track-width:${e}px;--thumb:${s}px;--bar:${l}px;--fill:${t}px;--inset:${a}px">
      <span class="cameraTrack" aria-hidden="true"></span>
      <input id="panSpeed" type="range" name="panSpeed" min="${o}" max="${n}" step=".01" aria-label="Camera sensitivity">
      <span class="cameraLimits" aria-hidden="true"><span>Slow</span><span>Fast</span></span>
    </span>
  </label>`}function Y(e,l=""){return`<label class="infoToggle"><span>${P[e].title}</span>${l}
    <input type="checkbox" name="${e}"></label>`}function Le(){let{min:e,max:l}=P.visionStrength;return`<h3 class="infoTitle">Battle information</h3>
    ${Y("targetInfo",'<img alt="" src="assets/info-sample-target.png">')}
    <small class="chaseHelp">See the selected enemy\u2019s health, physical attack, physical defense, magic attack and magic defense.</small>
    ${Y("showFps",'<img alt="" src="assets/info-sample-fps.png">')}
    ${Y("avatarGold")}
    <small class="chaseHelp">Show total gold value on teammate and visible enemy portraits. Timers take priority.</small>
    ${Y("skillLabels",'<span class="exampleSkill" aria-hidden="true">Damage</span>')}
    ${Y("skillDecimals",'<span class="exampleCD" aria-hidden="true">4.3</span>')}
    <small class="chaseHelp">Show tenths in the last 5 seconds of a skill cooldown.</small>
    ${I("monsterHealth")}
    <label>Highlight vision range<input type="checkbox" name="visionRange"></label>
    <label class="volumeRow visionStrength">Fog intensity
      <input type="range" name="visionStrength" aria-label="Fog intensity" min="${e}" max="${l}" step="1">
      <output></output>
    </label>
    <small class="chaseHelp">Adjust the darkness outside allied sight on the field and map. Brush and stealth can still hide enemies inside it.</small>`}function K(e,l){return`<label class="volumeRow">${l}
    <input type="range" name="${e}" aria-label="${l}" min="0" max="100" step="1">
    <output></output>
  </label>`}function ot(e,l){let s=[["Battle","Battle settings",`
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
      ${Se("scoreGesture",P.scoreGesture,`
        <p>Choose one gesture for all heroes. Use it on the score for the report or on the gear to pause and open Settings.</p>
        <p>Double-tap allows ${P.scoreGesture.doubleMs} ms between taps. Tap and Hold opens the panel after ${P.scoreGesture.holdMs} ms.</p>
        <p>With Single Tap, hold the score for a live preview. Tab and Esc keep their shortcuts.</p>`)}
      <label>Auto-decline surrender votes<input name="autoReject" type="checkbox"></label>
      <label><span>Fullscreen<small class="fullStatus" role="status">Applies immediately to this tab</small></span><input class="fullToggle" aria-label="Fullscreen" type="checkbox"></label>
      <label>Keep screen awake in battle<input name="keepAwake" type="checkbox"></label>
      <label>5v5 battle guide<input name="battleGuide" type="checkbox"></label>
      <small class="chaseHelp">Show tips and highlight controls during play. Battle announcer volume controls spoken tips.</small>
      <label>Auto-buy equipment<input type="checkbox" name="autoBuy"></label>
      <small class="chaseHelp">Buy the suggested item after five seconds. Preorders come first. Tap the item or press V to buy early.</small>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Low HP warning<input type="checkbox" name="healthWarning"></label>
      <small class="chaseHelp">The screen edges turn red below 20% HP. The pulse speeds up below 10%. Reduced motion keeps the color steady.</small>
      <label>${q.portraits.title}<input type="checkbox" name="portraits" aria-describedby="portraitHelp"></label>
      <small class="chaseHelp" id="portraitHelp">Tap a portrait to lock and attack in range. Tap again to unlock. Drag a skill to a portrait to aim one cast.</small>
      <label>Offscreen enemy alerts<input type="checkbox" name="edgeAlerts"></label>
      ${Le()}`],["Attack","Basic attacks",`
      <div class="attackModes" role="group" aria-label="Attack layout">
        <button type="button" data-mode="basic"><img width="476" height="296" alt="" src="assets/settings-basic.png"><span>Basic</span></button>
        <button type="button" data-mode="advanced"><img width="476" height="296" alt="" src="assets/settings-advanced.png"><span>Advanced</span></button>
      </div>
      <label>Minion and tower buttons<input type="checkbox" name="advanced"></label>
      <label>Slide between attack buttons<input type="checkbox" name="slideAttack" aria-describedby="slideAttackHelp"></label>
      <small class="chaseHelp" id="slideAttackHelp"></small>
      <label>Last-hit, tower and sharing hints<input type="checkbox" name="lastHitHints"></label>
      <label>Tap enemy health bars<input type="checkbox" name="tapHealthBars" aria-describedby="barTapHelp"></label>
      <small class="chaseHelp" id="barTapHelp">Tap a hero\u2019s bar or level badge to lock on and attack once if in range. Tap again to unlock. Drags still steer or pan.</small>
      ${Se("target",q.priority,`
        <p>Health options favor heroes. At 500 of 5,000 HP (10%) versus 300 of 1,000 HP (30%), percentage picks the first hero. Absolute health picks the second.</p>
        <p>Nearest Unit can pick a closer minion, monster or exposed structure. Lock an enemy to override your priority.</p>`)}
      ${I("preciseAttack")}
      <div class="precisionOptions" hidden>
        ${I("precisionCast")}
        ${we()}
      </div>
      <label>Auto basic attack<input type="checkbox" name="autoAttack"></label>
      <label>Chase distance<select name="chase">
        <option value="off">Off</option>
        ${q.distances.map(t=>`<option value="${t}">${t==="close"?"Close":"Standard"}</option>`).join("")}
      </select></label>
      <label>Chase while moving<input type="checkbox" name="chaseWhenMove" aria-describedby="chaseHint"></label>
      <small class="chaseHelp" id="chaseHint"></small>`],["Layout","Movement and camera",`
      <div class="layoutEntry">
        <button class="editLayout" type="button" aria-haspopup="dialog"><img src="assets/layout-edit.png" alt="">Customize touch layout</button>
        <small>Tap two skills to swap them, or drag any button. Portrait and landscape keep separate layouts.</small>
      </div>
      ${I("stickMode")}
      <label>Camera movement<select name="cameraMovement" aria-describedby="cameraHelp">
        <option value="off">Off</option><option value="swipe">Swipe</option><option value="wheel">Wheel</option>
      </select></label>
      <small class="chaseHelp" id="cameraHelp"></small>
      <div class="cameraGestures">
        ${De()}
        <label>Dynamic sensitivity<input type="checkbox" name="dynamicSensitivity"></label>
        <small class="chaseHelp">Swipe faster to cover more ground. Swipe slowly for small adjustments.</small>
      </div>
      <label><span><img src="assets/camera-eye.png" alt="">Camera shift button</span><input type="checkbox" name="cameraShift"></label>
      <small class="chaseHelp">Drag the camera icon to keep the view ahead of your hero. Tap it to center again.</small>`],["Skills","Skill controls",`
      <label>${C.autoAdd.title}<input type="checkbox" name="auto"></label>
      <small class="chaseHelp">Use recommended upgrades after ${ae} seconds. <span class="autoScope"></span></small>
      <label>Unaimed touch skills<select name="touchCast">
        ${C.touchCast.map(t=>`<option value="${t}">${t==="press"?"On press":"On release"}</option>`).join("")}
      </select></label>
      <small class="chaseHelp">On press casts instantly when no aim is needed. Choose On release to preview, cancel or hold for details.</small>
      <label>Hold to show skill details<input type="checkbox" name="holdSkillInfo"></label>
      <small class="chaseHelp">For skills cast on release, hold still for 1 second to read it. Lift to close. Drag to aim before details appear. Charged skills and recasts keep their normal controls.</small>
      ${I("skillIndicator")}
      ${we(l)}
      <div class="wheelSettings"></div>
      <label>Drag past wheel to cancel<input type="checkbox" name="edgeCancel"></label>
      <label>Dash direction<select name="dashAim">
        <option value="target">Enemy target</option><option value="move">Movement</option>
      </select></label>
      <small class="chaseHelp">Movement follows the joystick or movement keys on tap. Aim manually to override.</small>
      <label>No target on tap<select name="noTarget">
        <option value="cancel">Cancel cast</option><option value="move">Farthest point</option>
      </select></label>
      <small class="chaseHelp">When Lu Bu or Lian Po has no target for his ultimate, cancel the tap or jump the full distance along the movement direction. Standing still uses the hero\u2019s facing.</small>
      <label>Flash direction<select name="flashAim">
        ${C.flashDirections.map(t=>`<option value="${t}">${Ce[t]}</option>`).join("")}
      </select></label>
      <small class="chaseHelp">Movement follows the stick or keys. ${ve(l)} Drag or aim with the mouse to override.</small>
      <label>Movement collision warning<input type="checkbox" name="collisionWarning"></label>
      <small class="chaseHelp">A red warning marks a destination you can\u2019t reach. The blue circle shows where you\u2019ll land.</small>
      <label>Follow skill aim<input type="checkbox" name="followSkills"></label>
      ${I("minimapAim")}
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
      ${K("interfaceVolume","Menu sounds")}
      ${K("effectsVolume","Battle effects")}
      ${K("announcerVolume","Battle announcer")}
      <label><span><img src="assets/settings-voice.png" alt="">Hero voices</span><input type="checkbox" name="voices"></label>
      ${K("voiceVolume","Voice volume")}`]];return`<div class="settingsBody">
    <div class="settingsIndex" role="navigation" aria-label="Settings sections">
      ${s.map(([t])=>`<button type="button" aria-controls="options${t}">${t}</button>`).join("")}
    </div>
    <div class="settingScroll">
      ${s.map(([t,a,o])=>`<section id="options${t}"><h3>${a}</h3>${o}</section>`).join("")}
    </div>
  </div>`}function Be(e){let l=e.querySelector(".settingScroll"),s=[...l.children],t=[...e.querySelectorAll(".settingsIndex button")];function a(o){t.forEach((n,r)=>{o===r?n.setAttribute("aria-current","location"):n.removeAttribute("aria-current")})}a(0),l.onscroll=()=>a(s.findLastIndex(o=>o.offsetTop<=l.scrollTop+2)),t.forEach((o,n)=>{o.onclick=()=>{l.scrollTop=s[n].offsetTop,a(n)},o.onkeydown=r=>{let m={ArrowUp:n-1,ArrowLeft:n-1,ArrowDown:n+1,ArrowRight:n+1,Home:0,End:t.length-1}[r.key];if(m===void 0)return;r.preventDefault();let c=t[(m+t.length)%t.length];c.focus(),c.click()}})}function Ee(e){let l=e.querySelector("[name=chase]"),s=e.querySelector("[name=chaseWhenMove]"),t=()=>{s.disabled=l.value==="off",e.querySelector("#chaseHint").textContent=s.disabled?"Choose Close or Standard to chase a target while holding Attack.":s.checked?"Hold Attack to close the gap, even while steering. Release to follow your movement direction.":"Hold Attack to approach a target. Steering takes priority, so you can back away while attacking."};l.addEventListener("change",t),s.addEventListener("change",t),t();let a=e.querySelector("[name=advanced]"),o=e.querySelector("[name=preciseAttack]"),n=e.querySelector("[name=slideAttack]"),r=()=>{let m=Object.keys(q.modes)[o.valueAsNumber]!=="off";n.disabled=!a.checked||m,e.querySelector("#slideAttackHelp").textContent=a.checked?m?"Set Precise Basic Attack to Off to free up the drag gesture.":"Hold Attack, the helmet or the tower. Slide onto another button to switch targets while steering.":"Enable Minion and tower buttons to slide between attacks."};a.addEventListener("change",r),o.addEventListener("input",r),r();for(let m of e.querySelectorAll(".attackModes button")){let c=m.dataset.mode==="advanced",f=()=>m.setAttribute("aria-pressed",a.checked===c);m.onclick=()=>{a.checked!==c&&a.click()},a.addEventListener("change",f),f()}}function Oe(e){let l=()=>{e.nextElementSibling.textContent=e.value+"%",e.style.setProperty("--level",100*(e.valueAsNumber-e.min)/(e.max-e.min)+"%")};e.oninput=l,l()}function Me(e){let l=e.querySelector("[name=cameraMovement]"),s=["cameraShift","dynamicSensitivity"].map(b=>e.querySelector("[name="+b+"]")),t=e.querySelector("#cameraHelp"),a=e.querySelector("[name=panSpeed]"),o=a.closest(".cameraGestures"),n=o.querySelector("output"),r=()=>{let b=Math.round(a.valueAsNumber*100)+"%";n.textContent=b,a.setAttribute("aria-valuetext",b),o.style.setProperty("--level",b)};a.addEventListener("input",r),r();let m;function c(){m=l.value,o.hidden=m==="off",t.textContent=m==="off"?"Field dragging and edge scrolling are off. Use the minimap to look around.":m==="wheel"?"Drag the upper right of the field to pan continuously. Release to follow your hero.":"Swipe the field to look around. Release to return to your hero."}function f(b){let k=b.currentTarget,x=s.filter(g=>g.checked);if(l.value!=="wheel"||!x.length){c();return}b.stopImmediatePropagation();let v=k===l;v?l.value=m:k.checked=!1;let p=document.createElement("dialog");p.className="cameraPrompt",p.setAttribute("aria-labelledby","cameraQuestion");let w=x.map(g=>g.closest("label").textContent.toLowerCase()).join(" and "),y=v?"Switching to Wheel turns off "+w+".":"Enabling "+w+" switches camera movement to Swipe.";p.innerHTML='<h2 id="cameraQuestion">Switch camera movement?</h2><p>'+y+'</p><button type="button">Cancel</button> <button type="button" class="gold">Switch</button>',document.body.append(p),p.onclose=()=>p.remove(),p.querySelector("button").onclick=()=>p.close(),p.lastElementChild.onclick=()=>{if(p.close(),!!e.isConnected){l.value=v?"wheel":"swipe";for(let g of x)g.checked=!v;for(let g of[l,...x])g.dispatchEvent(new Event("change",{bubbles:!0}))}},p.showModal()}for(let b of[l,...s])b.addEventListener("change",f);c()}function nt(e,l){le(e),Be(e);let s=e.querySelectorAll(":is(input,select)[name]:not(.wheelSettings *)");for(let n of s)n.type==="radio"?n.checked=n.value===l[n.name]:G[n.name]?qe(n,l[n.name]):n[n.type==="checkbox"?"checked":"value"]=l[n.name];Ee(e),Me(e);let t=e.querySelector("[name=visionRange]"),a=e.querySelector(".visionStrength"),o=()=>{a.hidden=!t.checked};t.addEventListener("change",o),o();for(let n of s){n.closest(".bufferRow")?Te(n):n.closest(".volumeRow")&&Oe(n);let r=xe(n.name);r&&n.addEventListener("change",()=>{n.checked&&(e.querySelector("[name="+r+"]").checked=!1)})}return s}function xe(e){if(e==="quickCast")return"clickCast";if(e==="clickCast")return"quickCast"}function st(e,l){if(e.type==="radio"&&!e.checked)return;let s=xe(e.name);if(s&&e.checked&&(l[s]=!1),G[e.name]){l[e.name]=Object.keys(G[e.name].labels)[e.valueAsNumber];return}l[e.name]=e.type==="checkbox"?e.checked:e.type==="range"?e.valueAsNumber:e.value}function it(e,l,s,t,a){let o=l.touchLayouts,n=e.querySelector(".editLayout"),r=()=>{l.touchLayouts=o};return n.onclick=async()=>{let m=e.closest("dialog"),c=n.nextElementSibling,f=c.textContent;if(n.hasAttribute("aria-busy"))return;n.setAttribute("aria-busy","true");let b=setTimeout(()=>{c.textContent="Loading touch layout\u2026"},150);try{let{editLayout:k}=await import("./chunk-5GINKTLA.js");if(c.textContent=f,!m.open||!n.isConnected||!n.getClientRects().length)return;let x=e.querySelector("[name=advanced]").checked;k(m,o,s,x,a,l,v=>{o=v,t&&(r(),t("touchLayouts"))})}catch(k){console.warn(k),c.textContent="Touch layout unavailable. Reload the game when you return to the lobby."}finally{clearTimeout(b),n.removeAttribute("aria-busy")}},r}export{je as a,Qe as b,ot as c,nt as d,st as e,it as f};
