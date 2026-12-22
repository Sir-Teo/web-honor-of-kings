import {secondsLeft} from './match-clock.js'
import {cooldownText} from './hud-text.js'
import {commonSkills,executeMarker,smiteDamage,smitePreview} from './common.js'
import {actives} from './item-skills.js'
import {activeCooldown} from './item-effects.js'
import {roamReadyAt,roamDuration} from './roaming.js'
import {recallProgress} from './recall.js'
import {recoveryCooldown} from './game.js'

// Controls can change between ticks, and several paints can share a tick.
// Keep the last painted values here instead of querying inline styles.
export function cooldownRing(button,skill=false){
  const property=skill?'--sweep':'--progress'
  let previous=null
  return (left,duration)=>{
    const turn=left>1e-8&&duration>0?Math.max(0,1-left/duration):null
    if(turn===previous)return false
    const changed=turn===null||previous===null
    if(changed)button.classList.toggle('recharging',turn!==null)
    if(turn===null)button.style.removeProperty(property)
    else button.style.setProperty(property,skill?turn.toFixed(5)+'turn':(100*turn).toFixed(2)+'%')
    previous=turn
    return changed
  }
}

function flag(button,name){
  let shown=false
  return enabled=>{
    if(shown===enabled)return false
    shown=enabled
    button.classList.toggle(name,enabled)
    return true
  }
}

function readout(button,node){
  const cooling=flag(button,'cool')
  let text
  return (value,cool)=>{
    if(text!==value){
      text=value
      node.textContent=value
    }
    cooling(cool)
  }
}

const numbers=['I','II','III']
export function skillReadout(g,button,upgrade,i){
  const p=g.player,hero=p.hero
  const paint=readout(button,button.firstChild)
  const locked=flag(button,'locked'),empty=flag(button,'empty')
  const extra=flag(button,'extra'),letter=flag(button,'letter')
  let available=false
  return (form,queued,desktop,key)=>{
    const learn=g.canUpgrade(p,i)
    const unlearned=!p.ranks[i]
    const mode=!!form?.mode
    const low=!mode&&p.mana<hero.cost[i]
    const cd=mode?0:cooldownText(p.cd[i],g.time,g.settings.skillDecimals)
    let label=''
    if(queued)label='Queued'
    else if(mode)label=hero.id===538?'':form.label??'Free'
    else if(unlearned)label=learn?(desktop?key:numbers[i]):'Lv. '+Math.max(p.level+1,p.skillOrder.indexOf(i)+1)
    else if(cd)label=cd
    else if(low)label='MP'
    paint(label,cd>0||unlearned)
    if(available!==learn){
      available=learn
      upgrade.hidden=!learn
    }
    locked(unlearned&&!learn)
    extra(mode)
    empty(low)
    letter(label===key)
  }
}

function itemControl(g,button,ring){
  const paint=readout(button,button.firstChild)
  let shown,keyboard
  return (id,skill,end,duration,desktop,acc)=>{
    if(!id){
      if(!shown)return false
      shown=null
      return ring(0,0,acc,true)
    }
    const swapped=id!==shown
    if(swapped||desktop!==keyboard){
      button.title=(desktop?button.dataset.key+' · ':'')+skill.name+' · '+skill.text
      keyboard=desktop
      if(swapped){
        shown=id
        button.setAttribute('aria-label',skill.name)
        button.dataset.item=id
        button.style.backgroundImage='url(assets/items/'+id+'.png)'
      }
    }
    const changed=ring(end,duration,acc,swapped)
    const seconds=secondsLeft(end,g.time)
    paint(seconds||'',seconds>0)
    return changed
  }
}

function commonControl(g,button,describe,ring){
  const p=g.player,common=p.common,spell=commonSkills[common]
  const paint=readout(button,button.firstChild)
  const empowered=flag(button,'empowered')
  let channel=false,damageText,aura
  return (smiteAim,acc)=>{
    const t=g.time,remaining=cooldownText(p.commonReady,t,g.settings.skillDecimals)
    const channelChanged=channel!==!!p.teleport
    if(channelChanged){
      channel=!!p.teleport
      button.classList.toggle('channel',channel)
      button.setAttribute('aria-label',channel?'Cancel Teleport':'Teleport')
    }
    const cooldownChanged=ring(channel?0:p.commonReady,p.commonDuration,acc,channel)
    let label=spell.name
    if(common==='smite'){
      // The field has already chosen the aimed target. A null result
      // means a cancelled or invalid aim. Only idle taps need a scan.
      const preview=smiteAim===undefined?smitePreview(g,p):smiteAim
      const damage=Math.floor(preview?.damage??smiteDamage(p))
      label=damage
      if(aura!==!!p.jungle){
        aura=!!p.jungle
        button.setAttribute('aria-label',aura?'Smite Aura':'Smite')
      }
      const detail=damage+' damage'+(preview?.target.hero?' · '+preview.target.hero.name:'')+(preview?.lethal?' · Lethal':'')
      if(detail!==damageText){
        button.dataset.damage=damageText=detail
        describe(button)
      }
      empowered(!!preview?.lethal)
    }else if(common==='execute'){
      empowered(!remaining&&g.heroes.some(v=>executeMarker(g,v)?.lethal))
    }
    paint(channel?'Cancel':remaining||label,remaining>0&&!channel)
    return channelChanged||cooldownChanged
  }
}

export function utilityHud(g,{commonButton,moon,roam,recovery,recall},describe,flashes,ready){
  const p=g.player
  // A cooldown that is already running when a slot appears is not a
  // new cast. Selling or rebinding an item must also retire its effects.
  function timer(button){
    const sweep=cooldownRing(button,true)
    let mounted=false
    return (end,duration,acc,reset=false)=>{
      const left=end-g.time
      const changed=sweep(left,duration)
      if(reset||changed){
        if(!reset&&mounted&&left>1e-8)flashes.start(button)
        else flashes.stop(button)
      }
      ready(button,end,reset,acc)
      mounted=true
      return changed
    }
  }
  const updateCommon=commonControl(g,commonButton,describe,timer(commonButton))
  const updateItem=itemControl(g,moon,timer(moon)),updateRoam=itemControl(g,roam,timer(roam))
  const recoveryRing=timer(recovery),paint=readout(recovery,recovery.firstChild)
  const recovering=flag(recovery,'active'),channel=flag(recall,'channel')
  const state={effectsChanged:false,recallChanged:false,canFly:false}
  let guard,active,charges,progress=null,recallLabel,keys
  return (desktop,bindings,smiteAim,acc)=>{
    const t=g.time
    state.effectsChanged=updateCommon(smiteAim,acc)
    if(guard!==p.activeItem){
      guard=p.activeItem
      moon.hidden=!guard
    }
    if(active!==p.roam?.skill){
      active=p.roam?.skill
      roam.hidden=!active
      moon.classList.toggle('paired',!!active)
    }
    const skill=guard&&actives[guard]
    if(updateItem(guard,skill,skill&&p[skill.ready]||0,activeCooldown,desktop,acc))state.effectsChanged=true
    if(updateRoam(active&&p.roam.id,active,active&&roamReadyAt(g,p),active&&roamDuration(g,p),desktop,acc))
      state.effectsChanged=true
    const count=active?.name==='Starburst'?p.stars??2:undefined
    if(count!==charges){
      charges=count
      if(count==null)delete roam.dataset.charges
      else roam.dataset.charges=count
    }
    recoveryRing(p.recoveryReady,recoveryCooldown,acc)
    const left=secondsLeft(p.recoveryReady,t)
    paint(left||'',left>0)
    if(recovering(p.recoverUntil>t))state.effectsChanged=true
    const recalling=p.recall>t
    channel(recalling)
    const canFly=p.hero.id===167&&recalling&&!p.nimbus&&Math.hypot(p.x-p.spawn.x,p.y-p.spawn.y)>=1
    const label=canFly?'Ride Nimbus Cloud':p.nimbus?'Cancel flight':recalling?'Cancel recall':'Recall'
    state.recallChanged=label!==recallLabel
    if(state.recallChanged||keys!==bindings){
      recallLabel=label
      keys=bindings
      recall.title=bindings.recall+' · '+label
      recall.setAttribute('aria-label',label)
    }
    const next=recalling?recallProgress(p,t):null
    if(progress!==next){
      progress=next
      if(next===null)recall.style.removeProperty('--progress')
      else recall.style.setProperty('--progress',100*next+'%')
    }
    state.canFly=canFly
    return state
  }
}
