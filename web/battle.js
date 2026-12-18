import {commonSkills} from './common.js'
import {sound,stopSounds,voiced} from './audio.js'
import {settings} from './lobby.js'
import {equipment} from './shop.js'
import {items} from './equipment.js'
import {Match,unit} from './game.js'
import {field} from './field.js'
import {art,skillIcon} from './heroes.js'

const time=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':')
export async function start(root,dialog,pick,leave,common,pool){
  const g=new Match(pick,settings,(key,volume)=>{
    if(/^\d/.test(key)&&!voiced.has(Number(key.split('-')[0])))return
    sound(key,volume*.35)
  },pool),p=g.player
  p.common=common
  const spell=commonSkills[common]
  const events=new AbortController(),signal=events.signal
  const $=s=>root.querySelector(s)
  root.className='battle'
  root.innerHTML=`<canvas id="world"></canvas><canvas id="overlay"></canvas>
    <canvas id="mini" width="240" height="240"></canvas>
    <button id="shop" aria-label="Equipment"></button>
    <button id="score" aria-label="Scoreboard"></button><button id="pause" aria-label="Pause"></button>
    <div id="stick"><img src="assets/stick.png"></div>
    <div id="combat"><button id="attack" aria-label="Attack"></button>
    ${pick.id===153?'<button id="shadow" title="T · Shadow">Shadow</button>':''}
    ${pick.skills.map(([name],i)=>`<button class="spell s${i}" aria-label="${name}"><span></span>${skillIcon(pick,i)}<small>${'QER'[i]}</small><i></i></button>
      <button hidden class="upgrade s${i}" aria-label="Upgrade ${name}">+</button>`).join('')}</div>
    <button id="common" aria-label="${spell.name}" title="G · ${spell.name}">${spell.name}</button><button id="recall">Recall</button><div id="status"></div><div id="buffs"></div>
    <section class="loading"><img src="assets/logo.png"><h2>5v5</h2>
    ${[0,1].map(t=>`<div>${g.heroes.filter(u=>u.team===t).map(u=>`<img src="${art(u.hero)}">`).join('')}</div>`).join('')}
    <p>Loading battlefield…</p><button>Back to heroes</button></section>`
  let view,raf,paused=true,last=performance.now(),acc=0,joystick,attack,aimOwner,mouseAim
  const held=new Set(),skills=[...root.querySelectorAll('.spell')]
  function quit(){
    stopSounds()
    events.abort();cancelAnimationFrame(raf);view?.dispose();dialog.close();leave()
  }
  $('.loading button').onclick=quit
  try{view=await field(root,g)}catch(error){
    console.error(error)
    if(!signal.aborted)$('.loading p').textContent='Battlefield could not load.'
    return
  }
  if(signal.aborted){view.dispose();return}
  $('.loading').remove();paused=false;last=performance.now()
  function clear(){
    held.clear();joystick=attack=aimOwner=mouseAim=null
    g.input.attack=false;g.input.move={x:0,y:0};g.input.preview=null
    $('#stick img').style.transform=''
  }
  function resume(){
    if(g.winner!==null)return
    dialog.close();last=performance.now();paused=false
  }
  function menu(title,content,extra=''){
    paused=true;clear();stopSounds()
    dialog.innerHTML=`<h2>${title}</h2>${content}<div class="actions">${g.winner===null?'<button class="gold" id="resume">Resume</button>':''}${extra}</div>`
    dialog.querySelector('#resume')?.addEventListener('click',resume)
    if(!dialog.open)dialog.showModal()
  }
  const scores=()=>[0,1].map(t=>{
    const team=g.heroes.filter(u=>u.team===t)
    const wealth=u=>Math.floor(u.gold+u.bag.reduce((sum,i)=>sum+items[i].price,0))
    return `<div class="board"><b>${t?'Red':'Blue'} · ${g.score[t]}</b>
      <small>${team.reduce((sum,u)=>sum+wealth(u),0)} gold</small>
      <header>Hero damage &nbsp; · &nbsp; K / D / A</header>
      ${team.map(u=>`<div class="${u===p?'you':''}">
        <img alt="" src="${art(u.hero)}">
        <span>${u.hero.name}<small>Lv. ${u.level} · ${wealth(u)} gold</small><small class="gear">${u.bag.map(i=>`<img alt="${items[i].name}" src="${items[i].icon}">`).join('')}</small></span>
        <span>${u.kills} / ${u.deaths} / ${u.assists}<small>${Math.floor(u.damage)} dmg</small></span>
      </div>`).join('')}</div>`
  }).join('')
  function options(){
    menu(g.winner===null?'Paused'+(p.maxMana?' · '+Math.floor(p.mana)+' / '+p.maxMana+' MP':pick.id===105?' · Battle Spirit '+Math.floor(p.spirit)+'%':''):(g.winner?'Defeat':'Victory')+' · '+time(g.time),
      g.winner===null?'<p>Clear the towers in one lane to expose the enemy crystal. Stay behind your minions to avoid tower fire.</p>'+pick.skills.map(([n,c,d],i)=>`<p class="summary">${skillIcon(pick,i)}<b>${'QER'[i]} · ${n}</b> &nbsp; Rank ${p.ranks[i]} · ${+g.cooldown(p,i).toFixed(2)}s${p.maxMana?' · '+pick.cost[i]+' MP':''}<br>${d}</p>`).join('')+`<p><b>G · ${spell.name}</b> &nbsp; ${spell.cd}s<br>${spell.description}</p>${shadow?'<p><b>T · Shadow</b> &nbsp; 24s<br>Fade for 1.5s to enter stealth. Attacking or staying near enemy heroes for 3 seconds reveals you.</p>':''}`:'<section class="boards">'+scores()+'</section>',
      '<button id="replay">Play again</button><button id="leave">Hero selection</button>')
    dialog.querySelector('#leave').onclick=quit
    dialog.querySelector('#replay').onclick=()=>{
      stopSounds();events.abort();cancelAnimationFrame(raf);view.dispose();dialog.close();start(root,dialog,pick,leave,common,pool)
    }
  }
  function shop(){
    paused=true;clear();stopSounds()
    equipment(dialog,settings,{player:p,onClose:resume})
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();resume()},{signal})
  $('#score').onclick=()=>menu('Battle overview','<section class="boards">'+scores()+'</section>')
  $('#pause').onclick=options;$('#shop').onclick=shop
  const shadow=$('#shadow')
  if(shadow)shadow.onclick=()=>g.shadow(p)
  $('#recall').onclick=()=>{if(p.hp&&p.stun<=g.time)p.recall=p.recall?0:g.time+4}
  const stick=$('#stick')
  const offset=(e,el)=>{
    const r=el.getBoundingClientRect()
    return [e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2]
  }
  function move(e){
    if(e.pointerId!==joystick)return
    const [x,y]=offset(e,stick),d=Math.hypot(x,y),v=unit(x,y)
    g.input.move=d<5?{x:0,y:0}:v
    const r=Math.min(d,stick.clientWidth*.42)
    stick.firstChild.style.transform='translate('+v.x*r+'px,'+v.y*r+'px)'
  }
  stick.onpointerdown=e=>{
    if(joystick!=null)return
    joystick=e.pointerId;stick.setPointerCapture(joystick);move(e)
  }
  stick.onpointermove=move
  stick.onlostpointercapture=e=>{if(e.pointerId===joystick){joystick=null;g.input.move={x:0,y:0};stick.firstChild.style.transform=''}}
  for(const el of [$('#attack'),$('#overlay')]){
    el.onpointerdown=e=>{
      if(el.id==='overlay'&&e.pointerType!=='mouse')return
      attack=e.pointerId;el.setPointerCapture(attack)
    }
    el.onlostpointercapture=e=>{if(e.pointerId===attack)attack=null}
  }
  $('#overlay').onpointermove=e=>{
    if(e.pointerType==='mouse'){
      const {x,y}=view.aim(e.clientX,e.clientY)
      mouseAim=unit(x,y)
    }
  }
  const upgrades=[...root.querySelectorAll('.upgrade')]
  upgrades.forEach((b,i)=>b.onclick=()=>g.upgrade(p,i))
  const commonButton=$("#common")
  const casts=[...skills,commonButton]
  casts.forEach((b,i)=>{
    b.onpointerdown=e=>{
      if(aimOwner!=null)return
      aimOwner=e.pointerId;b.setPointerCapture(aimOwner)
    }
    b.onpointermove=e=>{
      if(e.pointerId!==aimOwner)return
      const [x,y]=offset(e,b)
      if(b===commonButton&&common!=='flash')return
      g.input.preview=Math.hypot(x,y)>12?unit(x,y):null
    }
    b.onpointerup=e=>{
      if(e.pointerId!==aimOwner||paused)return
      if(b===commonButton)g.useCommon(p,g.input.preview)
      else if(!p.ranks[i])g.upgrade(p,i)
      else g.cast(p,i,g.input.preview)
    }
    b.onlostpointercapture=e=>{if(e.pointerId===aimOwner){aimOwner=null;g.input.preview=null}}
  })
  window.addEventListener('keydown',e=>{
    if(e.key==='Tab'||e.code==='Space')e.preventDefault()
    if(e.repeat||paused)return
    const k=e.key.toLowerCase()
    if(k==='escape'){e.preventDefault();options();return}
    held.add(k)
    if(['1','2','3'].includes(k))g.upgrade(p,Number(k)-1)
    if(k==='b')shop()
    if(k==='t')shadow?.click()
    if(k==='g')g.useCommon(p,mouseAim)
    if(k==='f')$('#recall').click()
    if(k==='tab')$('#score').click()
    if(['q','e','r'].includes(k))g.cast(p,'qer'.indexOf(k),mouseAim)
  },{signal})
  window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()),{signal})
  window.addEventListener('resize',()=>{clear();view.resize()},{signal})
  window.addEventListener('blur',()=>{if(!paused)options()},{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)options()},{signal})
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  let nextHud=0
  function frame(now){
    raf=requestAnimationFrame(frame)
    if(paused)return
    acc+=Math.min(.16,(now-last)/1000);last=now
    if(joystick==null)g.input.move=unit(axis('d','a'),axis('s','w'))
    g.input.attack=attack!=null||held.has(' ')
    while(acc>=1/30){g.tick(1/30);acc-=1/30}
    view.render()
    if(g.winner!==null){options();if(g.winner===0)sound('clear');return}
    if(now<nextHud)return
    nextHud=now+100
    $('#score').innerHTML=`<b>${g.score[0]}</b> &nbsp; ${time(g.time)} &nbsp; <b>${g.score[1]}</b>`
    $('#shop').innerHTML='Shop<br>'+Math.floor(p.gold)
    skills.forEach((b,i)=>{
      const cd=Math.ceil(p.cd[i]-g.time)
      const empty=p.mana<pick.cost[i]
      b.classList.toggle('empty',empty)
      upgrades[i].hidden=!g.canUpgrade(p,i)
      b.lastElementChild.textContent='•'.repeat(p.ranks[i])
      b.firstChild.textContent=!p.ranks[i]?(g.canUpgrade(p,i)?'QER'[i]:i===2?'Lv. 4':'Lv. 2'):cd>0?cd:empty?'MP':b.children.length===4?'':'QER'[i]
      b.classList.toggle('cool',cd>0||!p.ranks[i])
    })
    const remaining=Math.ceil(p.commonReady-g.time)
    commonButton.textContent=remaining>0?remaining:spell.name
    commonButton.classList.toggle('cool',remaining>0)
    if(shadow)shadow.textContent=p.shadowReady>g.time?Math.ceil(p.shadowReady-g.time):'Shadow'
    $('#buffs').innerHTML=['azure','crimson','reign','enchant','hiddenUntil','fade'].filter(k=>p[k]>g.time)
      .map(k=>`<span class="${k}">${k==='hiddenUntil'?'Stealth':k} ${Math.ceil(p[k]-g.time)}s</span>`).join('')
    $('#status').textContent=!p.hp?'Respawn in '+Math.ceil(p.deadUntil-g.time):p.recall?'Recalling · '+Math.ceil(p.recall-g.time):g.until>g.time?g.message:''
  }
  frame(last)
}
