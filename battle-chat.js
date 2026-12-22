import {signalCooling,sendSignal,threatenedStructure,visibleTroop,farmWave,canHoldWave,waveIcon,holdLabel} from './signals.js'
import {laneNames} from './shadow.js'
import {nextPit,bossName,rallyWindow} from './river.js'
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
    const pit=nextPit(g,b)
    if(!b.hp&&!(pit?.seconds<=rallyWindow))continue
    choices.push({type:'objective',target:b,life:pit?.life??b.life,spawnAt:pit?.at,
      icon:pit?'gather':'attack',text:pit?'Gather at '+pit.name+'!':'Attack '+bossName(b)+'!'})
  }
  choices.push({type:'missing',text:'Enemy missing!',target:p},{type:'coming',text:'On my way!',target:p})
  return choices
}

export function availableOrder(g,choice){
  const {target,type}=choice
  if(type==='holdWave')return canHoldWave(g,target)
  if(type==='wave')return g.units.includes(target)&&visibleTroop(g,target)
  if(type!=='objective')return target===g.player&&!!target.hp
  if(!target.boss)return !!target.hp&&target.life===choice.life&&target.underAttackUntil>g.time
  if(!g.bosses.includes(target))return false
  if(choice.spawnAt!=null)return nextPit(g,target)?.at===choice.spawnAt
  return !!target.hp&&target.life===choice.life
}

export function issueOrder(g,choice){
  if(!choice||g.practice||!g.player.hp||g.shareReady>g.time||!availableOrder(g,choice))return false
  if(!sendSignal(g,choice.type,choice.target))return false
  g.shareReady=g.time+1
  return true
}

// Find a clear rectangle next to the command strip. Prefer the right on
// large screens and leave the stick and actual share targets usable.
export function chatBounds(box,blocks,rows=7){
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

export function battleChat(layer,g,close,extend){
  layer.insertAdjacentHTML('beforeend',`<section class="battleChat" aria-label="Team chat" hidden>
    <div class="radioList" role="group" aria-label="Quick chat"></div>
    <div class="radioHistory" role="log" aria-label="Team history" hidden></div>
    <div class="radioTabs">
      <button data-radio-tab="orders" aria-label="Quick chat" title="Quick chat (←)"><img src="assets/radio-quick.png" alt=""></button>
      <button data-radio-tab="history" aria-label="Team history" title="Team history (→)"><img src="assets/select-chat-history.png" alt=""></button>
      <button class="radioClose" aria-label="Close team chat" title="Close (Esc)"><img src="assets/radio-close.png" alt=""></button>
    </div>
  </section>`)
  const panel=layer.querySelector('.battleChat'),list=panel.querySelector('.radioList'),history=panel.querySelector('.radioHistory')
  let choices=[],last
  function drawHistory(){
    history.replaceChildren()
    if(!g.teamMessages?.length)history.textContent='No messages yet'
    for(const entry of g.teamMessages||[]){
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
    last=g.teamMessages?.at(-1)
    history.scrollTop=history.scrollHeight
  }
  function tab(name){
    extend()
    history.hidden=name!=='history'
    list.hidden=!history.hidden
    for(const b of panel.querySelectorAll('[data-radio-tab]'))b.setAttribute('aria-pressed',b.dataset.radioTab===name)
    if(!history.hidden)drawHistory()
  }
  for(const b of panel.querySelectorAll('[data-radio-tab]'))b.onclick=()=>tab(b.dataset.radioTab)
  panel.querySelector('.radioClose').onclick=close
  panel.onpointerdown=extend
  panel.onwheel=extend
  panel.ontouchmove=extend
  function choose(i){
    if(issueOrder(g,choices[i]))close()
  }
  function update(){
    if(panel.hidden)return
    if(!history.hidden){
      if(last!==g.teamMessages?.at(-1))drawHistory()
      return
    }
    const cooling=signalCooling(g)
    for(const [i,choice] of choices.entries())list.children[i].disabled=cooling||!availableOrder(g,choice)
  }
  function show(blocks){
    choices=quickOrders(g)
    const box=layer.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2
    const around=radius=>chatBounds(box,[...blocks,{
      left:cx-radius,right:cx+radius,top:cy-radius-15,bottom:cy+radius
    }],choices.length)
    const rect=around(39)||around(14)||chatBounds(box,blocks,choices.length)
    if(!rect)return
    Object.assign(panel.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'})
    panel.hidden=false
    list.replaceChildren()
    for(const [i,choice] of choices.entries()){
      const b=document.createElement('button')
      b.dataset.order=choice.type
      b.setAttribute('aria-keyshortcuts',String((i+1)%10))
      const img=new Image(),key=document.createElement('kbd')
      img.src=choice.type==='holdWave'?waveIcon(choice.target):'assets/signal-'+(choice.icon||choice.type)+'.png'
      img.alt=''
      key.textContent=(i+1)%10
      b.append(img,choice.text,key)
      b.onclick=()=>choose(i)
      list.append(b)
    }
    tab('orders')
    list.scrollTop=0
    update()
  }
  function key(k,repeat){
    if(panel.hidden)return false
    if(k==='arrowleft'||k==='arrowright'){
      if(!repeat)tab(k==='arrowright'?'history':'orders')
      return true
    }
    if(k==='pageup'||k==='pagedown'){
      extend()
      const scroll=history.hidden?list:history
      scroll.scrollTop+=(k==='pageup'?-1:1)*scroll.clientHeight*.85
      return true
    }
    if(!/^[0-9]$/.test(k))return false
    if(!repeat&&history.hidden)choose((+k+9)%10)
    return true
  }
  function hide(){
    panel.hidden=true
    choices=[]
  }
  return {show,hide,update,key}
}
