import {secondsLeft,impactCountdown} from './match-clock.js'
import {dispelPlan} from './dispel.js'
import {shroudThreat,windsThreat,moonThreat} from './defensive-skills.js'
import {recastHint} from './skill-form.js'
import {manaHint} from './skill-mana.js'
import {cooldownText} from './hud-text.js'
import {commonSkills,commonCooldown,canUseCommon,executeTargets,hitOutcome,smiteDamage,smitePreview} from './common.js'
import {actives} from './item-skills.js'
import {activeCooldown} from './item-effects.js'
import {roamReadyAt,roamDuration} from './roaming.js'
import {recallAction,recallProgress} from './recall.js'
import {controlHint} from './area-control.js'
import {finishGuide} from './counter-risk.js'
import {purifyHint} from './purify.js'
import {intimidateForecast} from './intimidate-forecast.js'
import {teamAid,utilityThreats} from './team-aid.js'
import {learnLevel} from './skill-order.js'
import {recoveryCooldown} from './game.js'
import {bossName} from './river.js'
import {campName} from './jungle.js'
import {objectiveMonster} from './targeting.js'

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

function defenseHint(g,p){
  if(g.settings.shotWarnings===false)return
  if(p.hero.id===167){
    const hit=shroudThreat(g,p)
    if(!hit)return
    const wait=impactCountdown(hit.at,g.time)
    const name=hit.u.hero.skills[hit.slot][0]+(hit.shadow?' shadow':hit.source?.kind==='tempest'&&hit.source.launch?' launch':'')
    return {label:'Block',wait,hint:'Block '+name+' in '+wait}
  }
  const plan=windsThreat(g,p)
  if(!plan)return
  const {hit,control,saved,loss}=plan
  const wait=impactCountdown(hit.at,g.time)
  const label=control?'Resist':'Guard'
  const action=control?hit.silence?'Resist silence':'Resist control':hit.structure?
    hit.u.kind==='tower'?'Guard tower shot':'Guard crystal shot':hit.melee?'Guard '+hit.u.hero.name+'’s attack':hit.dagger?'Guard Sling detonation':'Guard physical hit'
  const hint=[action+' in '+wait,saved&&'Save ~'+saved+' HP',loss&&'Still lose ~'+loss+' HP'].filter(Boolean).join(' · ')
  return {label,wait,hint}
}

export function skillReadout(g,button,upgrade,i,describe){
  const p=g.player,hero=p.hero
  const paint=readout(button,button.firstChild)
  const locked=flag(button,'locked'),empty=flag(button,'empty')
  const extra=flag(button,'extra'),letter=flag(button,'letter')
  let available=false,blockHint,learning,resource=''
  return (form,queued,desktop,key,opening)=>{
    const learn=g.canUpgrade(p,i)
    const unlearned=!p.ranks[i]
    const mode=!!form?.mode
    const mana=manaHint(p,i,mode||opening)
    const cd=mode?0:cooldownText(p.cd[i],g.time,g.settings.skillDecimals)
    let label=''
    if(queued)label='Queued'
    else if(opening)label=opening.label
    else if(mode)label=hero.id===538?'':form.label??'Free'
    else if(unlearned){
      const level=learnLevel(p,i)
      label=learn?(desktop?key:numbers[i]):level?'Lv. '+level:''
    }
    else if(cd)label=cd
    else if(mana)label='MP'
    if(hero.id===167&&!i||hero.id===174&&i===1){
      const plan=label?null:defenseHint(g,p)
      const hint=plan?.hint
      if(hint!==blockHint){
        blockHint=hint
        if(hint){
          button.dataset.block=plan.wait
          button.dataset.aidHint=hint
        }else{
          delete button.dataset.block
          delete button.dataset.aidHint
        }
        describe(button)
      }
      if(plan)label=plan.label
    }
    const access=unlearned?(learn?'Available to learn':label?'Learn at '+label:'No skill points'):''
    if(access!==learning){
      learning=access
      if(access)button.dataset.learning=access
      else delete button.dataset.learning
      describe(button)
    }
    const hint=opening?.hint||recastHint(p,form?.mode,g.time)
    if((button.dataset.recastHint||'')!==hint){
      if(hint)button.dataset.recastHint=hint
      else delete button.dataset.recastHint
      if(opening)button.firstChild.dataset.recastWait=opening.wait
      else delete button.firstChild.dataset.recastWait
      describe(button)
    }
    if(mana!==resource){
      resource=mana
      if(mana)button.dataset.manaHint=mana
      else delete button.dataset.manaHint
      describe(button)
    }
    paint(label,cd>0||unlearned)
    if(available!==learn){
      available=learn
      upgrade.hidden=!learn
    }
    locked(unlearned&&!learn)
    extra(mode)
    empty(!!mana)
    letter(label===key)
    return !!mana
  }
}

function itemHint(g,button,describe){
  let previous
  return ()=>{
    const plan=moonThreat(g,g.player)||dispelPlan(g,g.player)
    let hint,wait
    if(plan){
      const {at,hit,control,outcome,clear}=plan
      wait=impactCountdown(at,g.time)
      if(clear)hint=clear+' · Clear now · '+wait+' left'
      else{
        const cause=hit.structure?(hit.u.kind==='tower'?'Tower':'Crystal'):
          hit.storm?'Storm Awakening':hit.item||hit.u.hero.skills[hit.slot]?.[0]||hit.u.hero.name
        if(outcome){
          const lock=control?(control.silence?'Silence':'Stun')+' in '+wait+' · ':''
          hint='Guard now · '+lock+cause+' · '+outcome+' in '+impactCountdown(hit.at,g.time)
        }else{
          const benefit=plan.prevent==='KO'?'Prevent KO':plan.prevent?'Keep '+plan.prevent:'Save ~'+plan.saved+' HP'
          hint='Dispel now · '+cause+' in '+wait+' · '+benefit+' · Still lose ~'+plan.loss+' HP'
        }
      }
    }
    if(hint!==previous){
      previous=hint
      if(hint){
        button.dataset.guard=wait
        button.dataset.guardLabel=plan.clear?'Clear':'Guard'
        button.dataset.aidHint=hint
      }else{
        delete button.dataset.guard
        delete button.dataset.guardLabel
        delete button.dataset.aidHint
      }
      describe(button)
    }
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
    paint(seconds||button.dataset.guard||'',seconds>0)
    return changed
  }
}

function commonControl(g,button,describe,ring){
  const p=g.player,common=p.common,spell=commonSkills[common]
  const paint=readout(button,button.firstChild)
  const empowered=flag(button,'empowered')
  const interrupt=flag(button,'interrupt'),reflect=flag(button,'reflect')
  let channel=false,damageText,aura,purify,smiteHint,smiteTarget,response
  return (smiteAim,acc,finish)=>{
    const t=g.time,remaining=cooldownText(p.commonReady,t,g.settings.skillDecimals)
    const channelChanged=channel!==!!p.teleport
    if(channelChanged){
      channel=!!p.teleport
      button.classList.toggle('channel',channel)
      button.setAttribute('aria-label',channel?'Cancel Teleport':'Teleport')
    }
    const cooldownChanged=ring(channel?0:p.commonReady,p.commonDuration,acc,channel)
    let label=spell.name,detail,hint,action,recipient
    if(common==='smite'){
      // The field has already chosen the aimed target. A null result
      // means a cancelled or invalid aim. Only idle taps need a scan.
      const preview=smiteAim===undefined?smitePreview(g,p):smiteAim
      if(smiteAim===null){
        // Losing the ring mid-drag must not replace a reduced boss hit
        // with the full damage of an idle button.
        label='—'
        if(!g.input.cancel&&canUseCommon(g,p))hint=g.input.castError||'No target marked'
      }else{
        label=Math.floor(preview?.damage??smiteDamage(p))
        detail=label+' damage'+(preview?.target.hero?' · '+preview.target.hero.name:'')+
          (preview?.lethal?' · Lethal':preview?.target.hero?' · '+hitOutcome(preview):'')
        hint=smiteAim?.window?.text
        const target=preview?.target
        if(target?.buff){
          const lock=g.input.lock
          const locked=lock?.target===target&&lock.life===target.life&&objectiveMonster(target)&&g.canLock(target,lock.source)
          recipient=(locked?'Locked · ':'')+(target.boss?bossName(target):campName(target))
        }else if(target?.kind==='minion'){
          recipient=target.vanguard?'Vanguard':target.siege?'Siege minion':target.super?'Super minion':'Minion'
        }
      }
      if(aura!==!!p.jungle){
        aura=!!p.jungle
        button.setAttribute('aria-label',aura?'Smite Aura':'Smite')
      }
      if(preview?.target.hero)finish??=finishGuide(g,[preview])
      empowered(!!preview?.lethal&&!finish?.danger)
    }else if(common==='stun'||common==='intimidate'){
      const hint=remaining?null:controlHint(g,p)
      detail=hint?.detail
      interrupt(!!hint?.interrupt)
      if(hint?.interrupt)label='Stop'
      if(common==='intimidate'&&!remaining){
        const guard=intimidateForecast(g,p)
        if(guard){
          action='Guard'
          label=impactCountdown(guard.at,t)
          detail='Hit in '+label+' · Guard now · ~'+Math.max(1,Math.round(guard.hp))+' HP left'
        }
      }
    }else if(common==='cleanse'){
      const hint=remaining?null:purifyHint(g,p)
      detail=hint?.detail
      label=hint?.label??label
      if(hint?.cue==='prevent')action='Resist'
      if(hint?.cue==='break')action='Clear'
      if(purify!==hint?.cue){
        purify=hint?.cue
        if(purify)button.dataset.purify=purify
        else delete button.dataset.purify
      }
    }else if(common==='execute'){
      finish??=finishGuide(g,remaining?[]:executeTargets(g,p))
      const {hits}=finish,kills=hits.filter(hit=>hit.lethal)
      empowered(!!kills.length&&!finish.danger)
      if(kills.length){
        const who=kills.length>1?kills.length+' heroes':kills[0].target.hero.name
        const refund=+commonCooldown(p,t,true).toFixed(2)
        detail='Lethal · '+who+' · '+refund+'s on kill'
      }else if(hits.length){
        const closest=hits.reduce((a,b)=>a.remaining<=b.remaining?a:b)
        detail=closest.target.hero.name+' · '+hitOutcome(closest)
      }
    }
    if(response!==action){
      response=action
      if(action)button.dataset.response=action
      else delete button.dataset.response
    }
    if(finish?.hits.some(hit=>hit.iceGrant))detail+=' · Ice Armor'
    if(finish?.warning)detail+=' · '+finish.warning
    reflect(!!finish?.danger)
    if(finish?.danger)label='!'
    // Two camps can have identical damage and countdowns on the same tick.
    if(detail!==damageText||hint!==smiteHint||recipient!==smiteTarget){
      if(recipient!==smiteTarget){
        smiteTarget=recipient
        if(recipient)button.dataset.smiteTarget=recipient
        else delete button.dataset.smiteTarget
      }
      if(hint!==smiteHint){
        smiteHint=hint
        if(hint)button.dataset.smiteHint=hint
        else delete button.dataset.smiteHint
      }
      damageText=detail
      if(detail)button.dataset.damage=detail
      else delete button.dataset.damage
      describe(button)
    }
    paint(channel?'Cancel':remaining||label,remaining>0&&!channel)
    return channelChanged||cooldownChanged
  }
}

// A hold takes longer than the prediction window. Warn on the idle
// buttons as well, without changing their hit regions or blocking casts.
export function utilityWarnings(g,recall,recovery,describe){
  function mark(button,risk,gust){
    const hint=risk?(gust?'Fire Falcon gust':'Incoming hit')+' may interrupt '+button.id:undefined
    if(button.dataset.interrupt===hint)return
    if(hint)button.dataset.interrupt=hint
    else delete button.dataset.interrupt
    describe(button)
  }
  return ()=>{
    const p=g.player
    const enabled=g.settings.shotWarnings!==false&&!g.botPlayer&&p.hp&&!p.recall
    const canReturn=enabled&&g.canRecall(p)
    const canHeal=enabled&&(p.hp<p.max||p.mana<p.maxMana)&&g.canRecover(p)
    const danger=canReturn||canHeal?utilityThreats(g,p):null
    mark(recall,canReturn&&danger?.recall,danger?.gust)
    mark(recovery,canHeal&&danger?.recovery)
  }
}

export function utilityHud(g,{commonButton,moon,roam,recovery,recall,skills},describe,flashes,ready){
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
  const updateGuard=itemHint(g,moon,describe)
  const updateItem=itemControl(g,moon,timer(moon)),updateRoam=itemControl(g,roam,timer(roam))
  const recoveryRing=timer(recovery),paint=readout(recovery,recovery.firstChild)
  const recovering=flag(recovery,'active'),channel=flag(recall,'channel')
  const state={effectsChanged:false,recallChanged:false,canFly:false}
  let guard,active,charges,progress=null,recallLabel,keys,aidButton,lastStorm,lastReign
  function updateAid(){
    const plan=p.hero.id===118||p.common==='heal'||p.roam?.skill?teamAid(g,p):null
    const item=plan?.skill==='Rescue'?p.roam.id:plan?.item
    const next=plan?.skill==='Time Flux'?skills[1]:item?roam:plan?commonButton:null
    const changed=next!==aidButton||state.aid?.target!==plan?.target||state.aid?.incoming!==plan?.incoming||
      state.aid?.recovery!==plan?.recovery||state.aidItem!==item||state.aid?.reason!==plan?.reason
    if(!changed)return false
    if(aidButton&&aidButton!==next){
      delete aidButton.dataset.aid
      delete aidButton.dataset.aidHint
      describe(aidButton)
    }
    if(next){
      const who=plan.target===p?'yourself':plan.target.hero.name
      next.dataset.aid=plan.skill
      const reason=plan.reason||(plan.incoming?'Incoming fire':plan.skill==='Time Flux'?'Speed boost':'Low HP')
      next.dataset.aidHint=reason+' · '+plan.skill+' for '+who+
        (plan.recovery?' · About '+plan.recovery+' HP in 2s':'')
      describe(next)
    }
    state.aidItem=item
    state.aid=plan
    aidButton=next
    return true
  }
  return (desktop,bindings,smiteAim,acc,finish)=>{
    const t=g.time
    // Bolt readiness can change between ordinary 100 ms HUD refreshes.
    // Compare the active countdown, including the final tick and expiry.
    const storm=p.stormUntil>t+1e-8?Math.max(0,Math.ceil((p.stormBolt-t-1e-8)*10)):null
    const reign=p.reign>t+1e-8?Math.max(0,Math.ceil((p.boltReady-t-1e-8)*10)):null
    state.effectsChanged=updateCommon(smiteAim,acc,finish)||storm!==lastStorm||reign!==lastReign
    lastStorm=storm
    lastReign=reign
    if(guard!==p.activeItem){
      guard=p.activeItem
      moon.hidden=!guard
    }
    if(active!==p.roam?.skill){
      active=p.roam?.skill
      roam.hidden=!active
      moon.classList.toggle('paired',!!active)
    }
    updateGuard()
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
    const label=recallAction(p,t)
    const canFly=label==='Ride Nimbus Cloud'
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
    state.aidChanged=updateAid()
    state.canFly=canFly
    return state
  }
}
