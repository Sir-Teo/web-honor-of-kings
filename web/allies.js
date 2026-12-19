import {activeCall,commands} from './signals.js'
import {art} from './heroes.js'

export const allyKeys='7890'

export function allyState(g,u){
  if(!u.hp)return {health:0,state:'dead',seconds:Math.max(1,Math.ceil(u.deadUntil-g.time))}
  const health=Math.ceil(100*u.hp/u.max)
  if(!u.ranks[2])return {health,state:'locked'}
  if(g.canRecast(u,2))return {health,state:'active'}
  if(u.cd[2]>g.time)return {health,state:'cooldown',seconds:Math.ceil(u.cd[2]-g.time)}
  if(u.mana<u.hero.cost[2])return {health,state:'mana'}
  return {health,state:'ready'}
}

function describe(u,{health,state,seconds}){
  if(state==='dead')return u.hero.name+' · Respawn in '+seconds+'s'
  const ult={locked:'locked',active:'active',cooldown:seconds+'s',mana:'low mana',ready:'ready'}
  return u.hero.name+' · '+health+'% HP · Ult '+ult[state]
}

// Manual map pans temporarily override the chosen teammate. The selection
// survives release and menu changes, but never carries into the next life.
export function spectator(g,allies){
  const {input,player}=g
  function select(u){
    if(player.hp||player.sanctuary||!u?.hp||!allies.includes(u))return false
    input.spectator=input.spectator===u?null:u
    return true
  }
  function cycle(direction=1){
    if(player.hp||player.sanctuary)return
    const index=allies.indexOf(input.spectator)
    const start=index<0&&direction<0?0:index
    for(let step=1;step<=allies.length;step++){
      const ally=allies[(start+step*direction+allies.length)%allies.length]
      if(ally.hp){input.spectator=ally;return}
    }
    input.spectator=null
  }
  function sync(){
    if(!input.spectator)return
    if(player.hp||player.sanctuary)input.spectator=null
    else if(!input.spectator.hp)cycle()
  }
  return {select,cycle,sync}
}

export function allyPortraits(panel,g,toggle){
  const allies=g.heroes.filter(u=>u.team===g.player.team&&u!==g.player)
  const spectate=spectator(g,allies)
  const infoLine=toggle.closest('#status').querySelector('#watchInfo')
  toggle.onclick=()=>{
    if(g.input.spectator)g.input.spectator=null
    else spectate.cycle()
    update()
  }
  let watch=null
  function release(owner){
    if(!watch||owner!=null&&owner!==watch.owner)return
    if(g.input.camera===watch.u)g.input.camera=null
    watch.button.classList.remove('watching')
    watch=null
  }
  function follow(i,owner){
    const u=allies[i]
    if(g.player.sanctuary)return false
    if(!g.player.hp){
      spectate.select(u)
      update()
      return false
    }
    if(!u?.hp||g.input.camera&&!watch)return false
    release()
    watch={u,owner,button:buttons[i]}
    g.input.camera=u
    watch.button.classList.add('watching')
    return true
  }
  const buttons=allies.map((u,i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-keyshortcuts',allyKeys[i])
    button.innerHTML=`<img src="${art(u.hero)}" alt=""><i></i><b></b><kbd>${allyKeys[i]}</kbd><span></span>`
    button.onpointerdown=e=>{
      if(e.button===0&&follow(i,e.pointerId))button.setPointerCapture(e.pointerId)
    }
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>release(e.pointerId)
    panel.append(button)
    return button
  })
  function update(){
    const dead=!g.player.hp&&!g.player.sanctuary
    if(watch&&(!watch.u.hp||dead))release()
    const pinned=g.input.spectator
    toggle.hidden=!dead||!allies.some(u=>u.hp)
    const text=pinned?'Stop watching':'Watch ally'
    if(toggle.textContent!==text)toggle.textContent=text
    const summary=pinned?describe(pinned,allyState(g,pinned)):''
    if(infoLine.textContent!==summary)infoLine.textContent=summary
    toggle.setAttribute('aria-pressed',String(!!pinned))
    for(const [i,u] of allies.entries()){
      const button=buttons[i],info=allyState(g,u)
      const call=u.hp&&!u.recall&&!u.retreat&&activeCall(g,u)
      const command=call&&commands.find(([type])=>type===call.type)
      const label=describe(u,info)+(command?' · Assigned to '+(call.label||command[1]):'')
      if(command&&button.dataset.signal!==call.type){
        button.dataset.signal=call.type
        button.style.setProperty('--signal','url(assets/signal-'+call.type+'.png)')
      }else if(!command&&button.dataset.signal){
        delete button.dataset.signal
        button.style.removeProperty('--signal')
      }
      const selected=u===pinned
      const hint=!u.hp||g.player.sanctuary?'':!dead?' · Hold to view':selected?' · Stop watching':' · Watch'
      if(button.dataset.label===label+hint)continue
      button.dataset.label=label+hint
      button.setAttribute('aria-label',label+hint)
      if(dead&&u.hp)button.setAttribute('aria-pressed',String(selected))
      else button.removeAttribute('aria-pressed')
      button.classList.toggle('watching',selected||watch?.u===u)
      button.dataset.state=info.state
      button.style.setProperty('--health',info.health+'%')
      button.querySelector('b').textContent=info.state==='dead'?info.seconds:''
      button.querySelector('span').textContent=label
    }
  }
  update()
  return {update,follow,release,cycle:spectate.cycle,sync:spectate.sync}
}
