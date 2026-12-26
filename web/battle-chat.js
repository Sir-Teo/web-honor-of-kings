import {signalCooling,sendSignal,threatenedStructure,visibleTroop,farmWave,canHoldWave,waveIcon,holdLabel,objectiveOrder,currentObjective,objectiveName} from './signals.js'
import {laneNames} from './shadow.js'
import {nextPit,bossName,rallyWindow} from './river.js'
import {golemState} from './jungle.js'
import {objectiveSmite} from './objective-smite.js'
import {secondsLeft} from './match-clock.js'
import {dist} from './kits.js'

// Freeze the order and identities while a finger is choosing a row. A new
// wave or a different tower may become more urgent before the tap lands.
export function quickOrders(g){
  const p=g.player
  const choices=[
    {type:'protect',icon:'gather',text:'I need backup!',target:p},
    {type:'retreat',text:'Retreat!',target:p},
    {type:'attack',text:'Attack together!',target:p}
  ]
  const defense=threatenedStructure(g)
  if(defense)choices.push({type:'objective',icon:'gather',target:defense,life:defense.life,
    text:'Defend '+(defense.kind==='base'?'the crystal':laneNames[defense.lane]+' Lane tower')+'!'})
  let wave,distance=Infinity
  for(const u of g.units){
    if(u.kind!=='minion'||dist(p,u)>=distance||!visibleTroop(g,u))continue
    wave=u
    distance=dist(p,u)
  }
  const hold=farmWave(g)
  if(hold)choices.push({type:'holdWave',target:hold,text:holdLabel(hold)})
  if(wave)choices.push({type:'wave',icon:'attack',target:wave,text:'Clear '+laneNames[wave.lane]+' Lane!'})
  for(const b of g.bosses){
    const order=objectiveOrder(g,b)
    if(!order)continue
    const {pit}=order
    choices.push({...order,
      icon:pit?'gather':'attack',text:pit?'Gather at '+pit.name+'!':'Attack '+bossName(b)+'!'})
  }
  choices.push({type:'missing',text:'Enemy missing!',target:p},{type:'coming',text:'On my way!',target:p})
  return choices
}

export function availableOrder(g,choice){
  const {target,type}=choice
  if(choice.expired)return false
  if(type==='holdWave')return canHoldWave(g,target)
  if(type==='wave')return g.units.includes(target)&&visibleTroop(g,target)
  if(type!=='objective')return target===g.player&&!!target.hp
  if(target.kind==='tower'||target.kind==='base')
    return g.defenses.includes(target)&&!!target.hp&&target.life===choice.life&&target.underAttackUntil>g.time
  return currentObjective(g,choice)
}

export function objectiveOrders(g){
  const choices=[]
  const camps=g.camps.filter(u=>u.kind==='golem').sort((a,b)=>(a.side!==g.player.team)-(b.side!==g.player.team))
  for(const u of [...g.bosses,g.sprite,g.falcon,...camps]){
    const order=objectiveOrder(g,u)
    if(!order)continue
    const side=u.kind==='golem'?(u.side===g.player.team?'Allied ':'Enemy '):''
    const name=order.pit?.name??objectiveName(g,u)
    const icon=u.boss?'notify-'+(order.pit?.icon??u.buff+(u.dark?'-dark':'')):
      u===g.sprite?'map-portal':u===g.falcon?'branch-farm':'map-golem'
    choices.push({...order,icon,text:side+name})
  }
  return choices
}

export function objectiveDetail(g,choice){
  if(!currentObjective(g,choice))return null
  if(choice.spawnAt!=null)return {text:'Assemble · '+secondsLeft(choice.spawnAt,g.time)+'s'}
  const u=choice.target
  if(g.concealed(u,g.player.team))return {text:'Attack · Out of sight'}
  const smite=objectiveSmite(g,u)
  const hp=g.settings.monsterHealth==='hide'?'':Math.ceil(u.hp).toLocaleString('en-US')+' HP'
  if(!smite)return {text:hp?'Attack · '+hp:'Attack'}
  const status=smite.lethal?'lethal':smite.damage??smite.status
  return {text:(hp||'Attack')+' · Smite '+status,lethal:smite.lethal,showAction:!!hp}
}

function objectiveHint(g){
  const times=[...g.bosses,g.sprite,g.falcon].map(u=>nextPit(g,u)?.seconds)
  for(const u of g.camps)if(u.kind==='golem')times.push(golemState(g,u).pit?.seconds)
  const next=Math.min(...times.filter(Number.isFinite))-rallyWindow
  return Number.isFinite(next)&&next>0?'Next rally in '+next+'s':'No objectives to call'
}

export function issueOrder(g,choice){
  if(!choice||g.practice||!g.player.hp||g.shareReady>g.time||!availableOrder(g,choice))return false
  if(!sendSignal(g,choice.type,choice.target))return false
  g.shareReady=g.time+1
  return true
}

// Find a clear rectangle next to the command strip. Prefer the right on
// large screens and leave the stick and actual share targets usable.
function chatBounds(box,blocks,rows=7){
  const gap=5
  const top=box.top+gap,left=box.left+gap,bottom=box.bottom-gap,right=box.right-gap
  const preferred=Math.min(304,Math.max(216,box.width*.27))
  const height=Math.min(390,box.height*.73,rows*Math.max(40,Math.min(50,box.width*.041,box.height*.07))+4)
  let best
  for(const end of [right,...blocks.map(b=>b.left-gap)]){
    if(end-left<156)continue
    for(const width of [Math.min(preferred,end-left),Math.min(195,end-left),156]){
      const x=end-width
      const crossed=blocks.filter(b=>b.left-gap<end&&b.right+gap>x)
      let y=top
      for(const b of [...crossed.sort((a,b)=>a.top-b.top),{top:bottom+gap,bottom}]){
        const h=Math.min(height,b.top-gap-y)
        if(h>=116){
          const score=Math.min(1,h/height)*width/preferred+.36*(end-left)/box.width
          if(!best||score>best.score)best={x,y:y+(b.top-gap-y-h)/2,w:width,h,score}
        }
        y=Math.max(y,b.bottom+gap)
      }
    }
  }
  return best
}

export function battleChat(layer,g,close,extend,bindCommand,beforeSend){
  layer.insertAdjacentHTML('beforeend',`<section class="battleChat" aria-label="Team chat" hidden>
    <div class="radioList" role="group" aria-label="Quick chat"></div>
    <div class="radioObjectives" role="group" aria-label="Objective calls" hidden></div>
    <div class="radioHistory" role="log" aria-label="Team history" hidden></div>
    <div class="radioTabs">
      <button data-radio-tab="orders" aria-label="Quick chat" title="Quick chat (←)"><img src="assets/radio-quick.png" alt=""></button>
      <button data-radio-tab="objectives" aria-label="Objectives" title="Objectives (↑)"><img src="assets/radio-objectives.png" alt=""></button>
      <button data-radio-tab="history" aria-label="Team history" title="Team history (→)"><img src="assets/select-chat-history.png" alt=""></button>
      <button class="radioClose" aria-label="Close team chat" title="Close (Esc)"><img src="assets/radio-close.png" alt=""></button>
    </div>
  </section>`)
  const panel=layer.querySelector('.battleChat'),list=panel.querySelector('.radioList'),history=panel.querySelector('.radioHistory')
  const objectives=panel.querySelector('.radioObjectives')
  const clock=panel.querySelector('[data-radio-tab=history]')
  const latest=()=>history.scrollHeight-history.scrollTop-history.clientHeight<=2
  let choices=[],calls=[],last,unread=0
  function markUnread(count){
    if(unread===count)return
    unread=count
    if(count)clock.dataset.new=count
    else delete clock.dataset.new
    clock.setAttribute('aria-label',count?'Team history · '+count+' new · Jump to latest':'Team history')
  }
  history.onscroll=()=>{if(!history.hidden&&latest())markUnread(0)}
  function drawHistory(jump=false){
    const log=g.teamMessages||[]
    const start=log.indexOf(last)+1
    const follow=jump||!start||latest()
    // Keep the same message at the same height when the oldest entries
    // fall off the 60-message log. Only announce newly appended rows.
    let top=history.scrollTop
    if(!start)history.replaceChildren()
    else while(history.childElementCount>start){
      top-=history.firstChild.getBoundingClientRect().height
      history.firstChild.remove()
    }
    if(!log.length)history.textContent='No messages yet'
    for(const entry of log.slice(start)){
      const item=document.createElement('div')
      const stamp=document.createElement('small')
      const time=[Math.floor(entry.at/60),Math.floor(entry.at%60)].map(v=>String(v).padStart(2,'0')).join(':')
      stamp.textContent=time+' · '+entry.sender
      const icon=new Image()
      icon.src=entry.image
      icon.alt=''
      item.append(icon,stamp,entry.text)
      history.append(item)
    }
    last=log.at(-1)
    history.scrollTop=follow?history.scrollHeight:Math.max(0,top)
    markUnread(follow?0:Math.min(log.length,unread+log.length-start))
  }
  function tab(name,rows){
    extend()
    history.hidden=name!=='history'
    list.hidden=name!=='orders'
    objectives.hidden=name!=='objectives'
    if(!list.hidden){
      choices=rows??quickOrders(g)
      drawOrders(list,choices)
      update()
    }else if(!objectives.hidden){
      calls=[]
      objectives.innerHTML='<p></p>'
      update()
    }
    for(const b of panel.querySelectorAll('[data-radio-tab]'))b.setAttribute('aria-pressed',b.dataset.radioTab===name)
    if(!history.hidden)drawHistory(true)
    else markUnread(0)
  }
  function switchTab(name,e){
    if(!panel.hidden&&beforeSend(e))tab(name)
  }
  for(const b of panel.querySelectorAll('[data-radio-tab]'))bindCommand(b,e=>switchTab(b.dataset.radioTab,e))
  bindCommand(panel.querySelector('.radioClose'),close)
  panel.onpointerdown=extend
  panel.onwheel=extend
  panel.ontouchmove=extend
  function choose(choice,e){
    if(choice&&!panel.hidden&&beforeSend(e)&&issueOrder(g,choice))close()
  }
  function update(){
    if(panel.hidden)return
    if(!history.hidden){
      if(last!==g.teamMessages?.at(-1))drawHistory()
      return
    }
    const cooling=signalCooling(g)
    if(!list.hidden){
      // A second warning at the same tower or renewed vision of a wave
      // needs a fresh selection. A signal cooldown alone never expires it.
      for(const [i,choice] of choices.entries()){
        if(!availableOrder(g,choice))choice.expired=true
        list.children[i].disabled=cooling||!!choice.expired
      }
      return
    }
    if(!calls.length){
      calls=objectiveOrders(g)
      if(!calls.length){
        const hint=objectives.firstChild,text=objectiveHint(g)
        if(hint.textContent!==text)hint.textContent=text
        return
      }
      drawOrders(objectives,calls)
    }
    for(const [i,choice] of calls.entries()){
      const row=objectives.children[i],status=row.querySelector('small')
      const detail=!choice.expired&&objectiveDetail(g,choice)
      if(!detail)choice.expired=true
      const text=detail?.text||'Unavailable'
      row.disabled=cooling||!detail
      if(status.textContent!==text){
        status.textContent=text
        status.classList.toggle('lethal',!!detail?.lethal)
        const action=detail?.showAction?'Attack ':''
        row.setAttribute('aria-label',action+choice.text+' · '+text)
      }
    }
  }
  function show(blocks){
    const rows=quickOrders(g)
    const box=layer.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2
    const around=radius=>chatBounds(box,[...blocks,{
      left:cx-radius,right:cx+radius,top:cy-radius-15,bottom:cy+radius
    }],rows.length)
    const rect=around(39)||around(14)||chatBounds(box,blocks,rows.length)
    if(!rect)return
    Object.assign(panel.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'})
    panel.hidden=false
    tab('orders',rows)
  }
  function drawOrders(host,items){
    host.replaceChildren()
    for(const [i,choice] of items.entries()){
      const b=document.createElement('button')
      b.dataset.order=choice.type
      b.setAttribute('aria-keyshortcuts',String((i+1)%10))
      const img=new Image(),key=document.createElement('kbd')
      img.alt=''
      key.textContent=(i+1)%10
      if(host===objectives){
        img.src='assets/'+choice.icon+'.png'
        const label=document.createElement('span')
        label.append(choice.text,document.createElement('small'))
        b.dataset.buff=choice.target.buff
        b.append(img,label,key)
      }else{
        img.src=choice.type==='holdWave'?waveIcon(choice.target):'assets/signal-'+(choice.icon||choice.type)+'.png'
        b.append(img,choice.text,key)
      }
      bindCommand(b,(e,enabled)=>{
        if(enabled&&!host.hidden&&host.contains(b))choose(choice,e)
      },()=>!b.disabled)
      host.append(b)
    }
    host.scrollTop=0
  }
  function key(k,e){
    if(panel.hidden)return false
    const {repeat}=e
    if(k==='arrowleft'||k==='arrowright'||k==='arrowup'){
      if(!repeat)switchTab(k==='arrowright'?'history':k==='arrowup'?'objectives':'orders',e)
      return true
    }
    if(!history.hidden&&(k==='home'||k==='end')){
      extend()
      history.scrollTop=k==='home'?0:history.scrollHeight
      if(k==='end')markUnread(0)
      return true
    }
    if(k==='pageup'||k==='pagedown'){
      extend()
      const scroll=!history.hidden?history:list.hidden?objectives:list
      scroll.scrollTop+=(k==='pageup'?-1:1)*scroll.clientHeight*.85
      return true
    }
    if(!/^[0-9]$/.test(k))return false
    if(!repeat&&history.hidden)choose((list.hidden?calls:choices)[(+k+9)%10],e)
    return true
  }
  function hide(){
    panel.hidden=true
    choices=[]
    calls=[]
  }
  return {show,hide,update,key}
}
