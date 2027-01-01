import {skillCost} from './skill-mana.js'
import {avatarGold,labelText} from './hud-text.js'
import {wealth} from './equipment.js'
import {secondsLeft} from './match-clock.js'
import {respawnSeconds} from './respawn.js'
import {activeCall,defenseStatus,waveStatus,gankPing,signalChoices,signalIcon,liveCall} from './signals.js'
import {defenseOrder} from './base-defense.js'
import {laneNames} from './shadow.js'
import {smiteResponse} from './objective-smite.js'
import {art} from './heroes.js'
import {watchMotion} from './assets/watch-motion.js'
import {allyPanel} from './assets/battle-info.js'
import {recastFraction} from './recast.js'
import {healthSegments} from './health.js'
import {teamHealing} from './recovery.js'
import {linkRisk} from './starburst.js'

const fillRows=allyPanel.rows
export const allyKeys='7890'

// Use raw HP so the warning can appear before a rounded 20% becomes 19%.
export const lowHealth=u=>u.hp>0&&u.hp<u.max/5

export function allyState(g,u){
  if(!u.hp)return {health:0,state:u.sanctuary?'reviving':'dead',seconds:Math.max(1,respawnSeconds(u.deadUntil,g.time))}
  const health=Math.ceil(100*u.hp/u.max)
  if(!u.ranks[2])return {health,state:'locked'}
  if(g.canRecast(u,2))return {health,state:'active'}
  const seconds=secondsLeft(u.cd[2],g.time)
  if(seconds)return {health,state:'cooldown',seconds}
  if(u.mana<skillCost(u,2))return {health,state:'mana'}
  return {health,state:'ready'}
}

// The tiny portrait and the field use the same denominator. Describe
// the uncropped heal even when the shields already fill the entire strip.
export function allyVitals(u,t,forecast){
  const {general,veil,total,preview,pending}=healthSegments(u,t,true,forecast)
  const width=value=>Math.round(value*10000/total)/100+'%'
  const gain=Math.round(pending)
  const detail=(general?' · '+Math.ceil(general)+' shield':'')+
    (veil?' · '+Math.ceil(veil)+' magic shield':'')+(gain?' · '+gain+' HP expected':'')
  return {health:width(u.hp),shield:width(general),veil:width(veil),heal:width(preview),gain,detail}
}

function ultimateLabel({state,seconds}){
  return 'Ult '+({locked:'locked',active:'active',cooldown:seconds+'s',mana:'low mana',ready:'ready'})[state]
}

function describe(u,info){
  const {health,state,seconds}=info
  if(state==='reviving')return u.hero.name+' · Revives here in '+seconds+'s'
  if(state==='dead')return u.hero.name+' · Respawn in '+seconds+'s'
  return u.hero.name+' · '+health+'% HP · '+ultimateLabel(info)
}

// Keep direct Defend and Clear wave estimates on the portrait and
// camera peek even after the short reply fades.
export function allyAssignment(g,u,attack){
  if(!u.hp||u.recall||u.retreat)return
  // Mark only allies who actually held fire on this simulation tick.
  const waiting=g.call?.waiting?.get(u)===g.time&&liveCall(g)&&g.call
  const call=attack&&attack===u.gank?attack:activeCall(g,u)||defenseOrder(g,u)||waiting
  if(!call)return
  if(!call.defenseArrivals&&!call.waveArrivals)return {call}
  const status=call.waveArrivals?waveStatus(g,call,u):defenseStatus(g,call,u)
  if(!status||g.replay||g.botPlayer)return
  const walking=status.startsWith('~')
  let peek
  if(call.waveArrivals){
    const lane=laneNames[call.waveTarget.lane]
    peek=lane+(status==='in range'?' in range':' wave '+(walking?status:'late'))
  }else{
    const d=call.objective
    const post=d.kind==='base'?'Crystal':laneNames[d.lane]+' '+['','high','inner','outer'][d.tier]
    // On touch the compact card replaces the full portrait tooltip.
    // Keep the route and ETA distinct while the channel is active.
    if(status==='nearby')peek='At '+post
    else if(walking||status==='delayed')peek=post+' '+(walking?status:'late')
    else peek=(d.kind==='base'?'Crystal':laneNames[d.lane])+' '+status.replace('Teleport ','TP ')
  }
  return {call,status:walking?'Walking '+status:status,peek}
}

// The ready image fills vertically from the bottom. Limit writes to
// the image's 16 rows, keeping the final row for the actual ready tick.
export function ultimateRows(u,t,state){
  if(state==='active')return Math.max(0,Math.ceil(recastFraction(u,t)*fillRows-1e-8))
  if(state!=='cooldown')return 0
  const duration=u.cdDuration?.[2]
  if(!(duration>0))return 0
  const progress=1-(u.cd[2]-t)/duration
  return Math.max(0,Math.min(fillRows-1,Math.floor(fillRows*progress+1e-8)))
}

// Compute the prefab's layer boxes once. Percentages keep their positions
// in the 40 × 46 slot when a phone rotates, without a layout read.
function portraitStyle(){
  const {slot:[w,h],border,health,blue,black,cooldown,death,revive}=allyPanel
  const styles=[`--slot-height:${h/w}`,`--hp-blue:${blue}`,`--hp-black:${black}`]
  function inset([x,y,width,height],base=[0,0,w,h]){
    const [l,t,bw,bh]=base
    return [100*(y-t)/bh,100*(1-(x+width-l)/bw),100*(1-(y+height-t)/bh),100*(x-l)/bw]
      .map(n=>+n.toFixed(4)+'%').join(' ')
  }
  for(const key of ['face','ring','low','border','watch','tab'])styles.push('--ally-'+key+':'+inset(allyPanel[key]))
  styles.push('--ally-health:'+inset(health,border),`--face-width:${100*allyPanel.face[2]/w}%`)
  const [,,tw,th]=allyPanel.tab,[,,mw,mh]=allyPanel.mana
  styles.push(`--mana-size:${100*mw/tw}% ${100*mh/th}%`)
  for(const [key,{box:[x,y,width,height],size,color}] of Object.entries({cooldown,death,revive})){
    styles.push(`--${key}-x:${100*(x+width/2)/w}%`,`--${key}-y:${100*(y+height/2)/h}%`,
      `--${key}-size:calc(var(--ally-slot) * ${size/w})`,`--${key}-color:${color}`)
  }
  return styles.join(';')
}
const geometry=portraitStyle()

// Manual map pans temporarily override the chosen teammate. The selection
// survives release and menu changes, but never carries into the next life.
export function spectator(g,allies){
  const {input,player}=g
  let automatic=false,holdUntil=0
  function stop(){
    automatic=false
    input.spectator=null
  }
  function priority(u){
    if(u.heroCombat>g.time-3)return 3
    if(g.bosses.some(b=>b.hp&&b.aggro===u))return 2
    return u.lastFight>g.time-2?1:0
  }
  function director(){
    if(input.spectator?.hp&&(input.camera||g.time<holdUntil))return
    // Retain the current view on ties so trading blows won't shake the camera.
    let best=input.spectator?.hp?input.spectator:null
    let score=best?priority(best):-1
    for(const ally of allies){
      if(!ally.hp||ally===best)continue
      const value=priority(ally)
      if(value>score){best=ally;score=value}
    }
    if(!best){stop();return}
    if(best!==input.spectator){
      input.spectator=best
      holdUntil=g.time+2
    }
  }
  function auto(){
    if(player.hp||player.sanctuary)return
    automatic=true
    holdUntil=0
    director()
  }
  function select(u){
    if(player.hp||player.sanctuary||!u?.hp||!allies.includes(u))return false
    automatic=false
    input.spectator=input.spectator===u?null:u
    return true
  }
  function cycle(direction=1){
    if(player.hp||player.sanctuary)return
    automatic=false
    const index=allies.indexOf(input.spectator)
    const start=index<0&&direction<0?0:index
    for(let step=1;step<=allies.length;step++){
      const ally=allies[(start+step*direction+allies.length)%allies.length]
      if(ally.hp){input.spectator=ally;return}
    }
    input.spectator=null
  }
  function sync(){
    if(!automatic&&!input.spectator)return
    if(player.hp||player.sanctuary){stop();return}
    if(automatic)director()
    else if(input.spectator&&!input.spectator.hp)cycle()
  }
  return {select,cycle,sync,auto,stop,get automatic(){return automatic}}
}

// The camera and its backing share one entrance clip on PanelAllHeroInfo.
// Animate the artwork only. The tap target stays in place throughout.
function spectatorCamera(panel,spectate){
  const strip=document.createElement('div'),button=document.createElement('button')
  strip.id='watchStrip'
  strip.setAttribute('aria-hidden','true')
  button.id='watchNext'
  button.title='Watch next living teammate (→)'
  button.setAttribute('aria-label','Watch next living teammate')
  button.setAttribute('aria-keyshortcuts','ArrowRight')
  const camera=document.createElement('em')
  button.append(camera)
  button.onclick=()=>spectate.cycle()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  return visible=>{
    if(visible===button.isConnected)return
    if(!visible){
      strip.remove()
      button.remove()
      return
    }
    panel.append(strip,button)
    if(reduced.matches)return
    const {frames,rate,width}=watchMotion
    const duration=(frames.length-1)*1000/rate
    const scale=panel.clientWidth/width
    strip.animate(frames.map(([sx,,opacity])=>({opacity,transform:`scaleX(${sx})`})),duration)
    camera.animate(frames.map(([,x,opacity])=>({opacity,transform:`translateX(${x*scale}px)`})),duration)
  }
}

export function allyPortraits(panel,g,toggle){
  const allies=g.heroes.filter(u=>u.team===g.player.team&&u!==g.player)
  const spectate=spectator(g,allies)
  const showCamera=spectatorCamera(panel,spectate)
  const infoLine=toggle.closest('#status').querySelector('#watchInfo')
  const peek=panel.parentElement.querySelector('#allyPeek')
  const [name,hp,ultimate,amount]=peek.children
  function showPeek(u,info,vitals,assignment){
    labelText(name,u.hero.name)
    labelText(hp,info.health+(vitals.gain?'%':'% HP'))
    const gain=vitals.gain?'+'+vitals.gain:''
    if(hp.dataset.gain!==gain)hp.dataset.gain=gain
    labelText(ultimate,assignment?.peek??ultimateLabel(info))
    labelText(amount,g.settings.avatarGold?wealth(u):'')
    peek.classList.toggle('low-health',lowHealth(u))
    if(peek.hidden)peek.hidden=false
  }
  toggle.onclick=()=>{
    if(g.input.spectator||spectate.automatic)spectate.stop()
    else spectate.auto()
    update()
  }
  let watch=null
  function release(owner){
    if(!watch||owner!=null&&owner!==watch.owner)return
    if(g.input.camera===watch.u)g.input.camera=null
    watch.button.classList.remove('watching')
    peek.hidden=true
    watch=null
  }
  function sync(){
    // Stop a peek before projecting the next frame, including when a
    // delayed frame spans a defeat and revival between portrait updates.
    if(watch&&(!g.player.hp||!watch.u.hp||g.player.life!==watch.playerLife||
       watch.u.life!==watch.life||g.input.camera!==watch.u))release()
    spectate.sync()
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
    watch={u,owner,button:buttons[i],life:u.life,playerLife:g.player.life}
    g.input.camera=u
    watch.button.classList.add('watching')
    showPeek(u,allyState(g,u),allyVitals(u,g.time,teamHealing(g,u.team)?.get(u)),allyAssignment(g,u))
    return true
  }
  const rows=[],aidIcons=[],meters=[],previews=[]
  if(allies.length)panel.style.cssText=geometry
  const buttons=allies.map((u,i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-keyshortcuts',allyKeys[i])
    button.className='teammate'
    button.innerHTML=`<img src="${art(u.hero)}" alt=""><div class="allyRing"></div>`+
      '<div class="allyTrack"><div><i></i><i></i><i></i><i></i></div></div><b></b>'+
      '<div class="allyGain" aria-hidden="true"></div>'+
      `<div class="allyFill"></div><small aria-hidden="true"></small><kbd>${allyKeys[i]}</kbd><span></span>`
    button.onpointerdown=e=>{
      if(e.button===0&&follow(i,e.pointerId))button.setPointerCapture(e.pointerId)
    }
    panel.append(button)
    return button
  })
  // Selection changes must reach the portraits on the same frame as
  // the field rings, including cancellation between normal HUD ticks.
  let aiming=false
  function preview(aim){
    if(!aim&&!aiming)return
    aiming=!!aim
    for(const [i,u] of allies.entries()){
      const hit=aim?.targets.find(row=>row.target===u)
      const previous=previews[i]
      if(!hit&&!previous||hit&&previous?.name===aim.name&&previous.amount===hit.amount&&previous.detail===hit.detail)continue
      const button=buttons[i]
      if(hit){
        previews[i]={name:aim.name,amount:hit.amount,detail:hit.detail}
        button.dataset.coverage=aim.name
        if(hit.color)button.style.setProperty('--cast-color',hit.color)
        else button.style.removeProperty('--cast-color')
        const when=aim.name==='Time Flux'?' in 2s':aim.name==='Heal'?'':' on first pulse'
        const detail=hit.detail||(hit.amount?'+'+hit.amount+' HP'+when:'')
        button.setAttribute('aria-description',aim.name+' in range'+(detail?' · '+detail:''))
      }else{
        previews[i]=null
        delete button.dataset.coverage
        button.style.removeProperty('--cast-color')
        button.removeAttribute('aria-description')
      }
      labelText(button.querySelector('.allyGain'),hit?.gain??(hit?.amount?'+'+hit.amount:''))
    }
  }
  function update(aid,healing=teamHealing(g,g.player.team),tether){
    const dead=!g.player.hp&&!g.player.sanctuary
    const pinned=g.input.spectator
    toggle.toggleAttribute('hidden',!dead||!allies.some(u=>u.hp))
    showCamera(!toggle.hidden)
    const label=spectate.automatic?'Stop auto':pinned?'Stop watching':'Auto view'
    // Reserve the same footprint for the route and recap controls even
    // when a watched hero replaces the idle camera on a compact phone.
    const text=pinned&&toggle.closest('.narrowHud')?'Exit':label
    if(toggle.getAttribute('aria-label')!==label)toggle.setAttribute('aria-label',label)
    const mode=spectate.automatic?'auto':pinned?'manual':'off'
    if(toggle.dataset.mode!==mode)toggle.dataset.mode=mode
    if(toggle.textContent!==text)toggle.textContent=text
    const summary=pinned?describe(pinned,allyState(g,pinned)):toggle.hidden?'':'Choose a teammate to watch'
    if(infoLine.textContent!==summary)infoLine.textContent=summary
    const pressed=String(!!pinned)
    if(toggle.getAttribute('aria-pressed')!==pressed)toggle.setAttribute('aria-pressed',pressed)
    const attack=gankPing(g)
    for(const [i,u] of allies.entries()){
      const button=buttons[i],info=allyState(g,u)
      const vitals=allyVitals(u,g.time,healing?.get(u))
      const assignment=allyAssignment(g,u,attack),call=assignment?.call
      if(watch?.u===u)showPeek(u,info,vitals,assignment)
      for(const key of ['health','shield','veil','heal']){
        if(meters[i]?.[key]!==vitals[key])button.style.setProperty(key==='health'?'--health':'--ally-'+key+'-fill',vitals[key])
      }
      meters[i]=vitals
      const fill=ultimateRows(u,g.time,info.state)
      if(rows[i]!==fill){
        rows[i]=fill
        button.style.setProperty('--empty-rows',(fillRows-fill)*100/fillRows+'%')
      }
      const command=call&&signalChoices.find(([type])=>type===call.type)
      const skill=aid?.target===u?aid.skill:undefined
      const item=skill==='Rescue'?g.player.roam.id:skill&&aid.item
      const iconId=item??skill
      if(iconId!==aidIcons[i]){
        if(skill){
          button.dataset.aid=skill
          const src=item?'items/'+iconId:skill==='Time Flux'?'skills/118-1':'skills/common-heal'
          button.style.setProperty('--aid-icon','url(assets/'+src+'.png)')
        }else{
          delete button.dataset.aid
          button.style.removeProperty('--aid-icon')
        }
        aidIcons[i]=iconId
      }
      const partner=u===tether?.partner
      const risk=partner&&!g.replay&&linkRisk(tether.link,healing?.get(u))
      const state=partner?(tether.warning||risk?'stretch':'linked'):undefined
      if(button.dataset.tether!==state){
        if(state)button.dataset.tether=state
        else delete button.dataset.tether
      }
      const linkText=state?' · Starburst ×'+tether.link.left+(tether.warning?' · Move closer':'')+(risk?' · '+risk:''):''
      const warning=lowHealth(u)
      const gold=avatarGold(button,u,g.settings.avatarGold&&!!u.hp)
      const smite=call?.smite===u&&smiteResponse(g,u)
      const guard=call?.guard===u
      const role=smite?' · '+smite.text:guard?' · Guarding the objective':assignment?.status?' · '+assignment.status:''
      const label=describe(u,info)+vitals.detail+linkText+(gold?' · '+gold:'')+(warning?' · Low HP':'')+
        (skill?' · '+skill+' in range':'')+(!command?'':call.holdWave?' · Waiting for you to farm':call===attack?' · Attacking '+attack.heroTarget.hero.name:
        ' · Assigned to '+(call.label||command[1])+role)
      const icon=smite?smite.icon:guard?'guard':command&&signalIcon(call)
      if(command&&(button.dataset.icon!==icon||button.dataset.signal!==call.type)){
        button.dataset.signal=call.type
        button.dataset.icon=icon
        const src=smite?smite.image:guard?'assets/guard-blue.png':'assets/signal-'+icon+'.png'
        button.style.setProperty('--signal','url('+src+')')
      }else if(!command&&button.dataset.signal){
        delete button.dataset.signal
        delete button.dataset.icon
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
      button.classList.toggle('low-health',warning)
      button.dataset.state=info.state
      labelText(button.querySelector('b'),!u.hp?info.seconds:'')
      labelText(button.querySelector('small'),info.state==='cooldown'?info.seconds:'')
      labelText(button.lastElementChild,label)
    }
  }
  update()
  return {update,preview,follow,release,cycle:spectate.cycle,sync,stop:spectate.stop}
}
