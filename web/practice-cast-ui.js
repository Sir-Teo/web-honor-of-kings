import {slashReach,slashContact,landing as leapLanding,sweepContact,arenaRadius} from './lu-bu.js'
import {shockAndAwe,hammerBonus} from './wuyan.js'
import {judgmentBlasts,judgmentRadius} from './judgment.js'
import {windHit,windLast,windRadius} from './qiao-timing.js'
import {lapseDelay} from './sun-bin.js'
import {blowfish,airBomb,timeLapse} from './projectiles.js'
import {afterglow} from './aim.js'
import {art,skillIcon,skillImage} from './heroes.js'
import {castAim,drillRange,drillLanding,castInterval,burstDelays,starEndings,moonFollow,drillItems as items,startEnemyCast} from './practice-cast.js'
import {dist} from './kits.js'
import {phantomRadius,phantomDuration,impactRadius,impactDelay,impactSlowRate} from './defensive-actives.js'
import {freezeDuration} from './zhaojun.js'
import {iceContact,iceRadius,prisonWarning,winterSchedule} from './zhaojun-timing.js'
import {scatterDread,scatterReach,scatterStart,volleyCount,volleyDue,goldSchedule} from './garuda-motion.js'
import {transformDelay,burnRadius,burnInterval} from './kaizer-motion.js'
import {magmaLabel,magmaScale} from './lian-po.js'
import {magmaContact,contacts,tremorRadius} from './lian-po-timing.js'
import {starburn,spin,sweep,moonslash} from './ying-timing.js'
import {whirl} from './arthur-timing.js'
import {slamLastScan} from './wukong.js'
import {tenthsLeft,impactTime} from './match-clock.js'

const itemName=id=>({1341:'Frigid Charge',1351:'Winter',1350:'Phantom',1327:'Spikemail'})[id]
const itemImage=id=>'assets/items/'+id+'.png'

export function enemyCastMenu(dialog,g,resume,back){
  const state=g.practice,d=state.enemyCast,u=g.heroes[1],hero=u.hero
  let slot=d?.i??state.lastEnemySkill??0
  dialog.innerHTML=`<section class="practicePicker castMenu">
    <header><img src="${art(hero)}" alt=""><div><h2>Enemy cast · ${hero.name}</h2>
      <small>Starts in 1s. Turns off enemy AI.</small></div>
    </header>
    <div class="castSlots" role="group" aria-label="Enemy skill">
      ${hero.skills.map(([name],i)=>`<button aria-keyshortcuts="${i+1}" value="${i}"><kbd>${i+1}</kbd>${skillIcon(hero,i)}<strong>${name}</strong></button>`).join('')}
    </div>
    <div class="castItems" role="group" aria-label="Enemy equipment">
      ${items.map((id,i)=>`<button aria-keyshortcuts="${i+4}" value="${id}"><kbd>${i+4}</kbd><img src="${itemImage(id)}" alt="">${itemName(id)}</button>`).join('')}
    </div>
    <div class="castNotes">
      ${hero.id===110?`<div class="castTiming burstDelay" role="group" aria-label="Burst delay after cast" aria-keyshortcuts="T" hidden>
        <span>Burst delay <kbd>T</kbd></span>
        ${burstDelays.map(delay=>`<button value="${delay}"><strong>${delay}s</strong><span>${volleyCount-volleyDue(delay)} arrows</span></button>`).join('')}
      </div>`:hero.id===538?`<div class="castTiming" role="group" aria-label="Starburn ending" aria-keyshortcuts="T" hidden>
        <span>Ending <kbd>T</kbd></span>
        ${starEndings.map(e=>`<button value="${e.value}"><strong>${e.name}</strong><span>${e.delay?+e.delay.toFixed(2)+'s':'No recast'}</span></button>`).join('')}
      </div>`:''}
      <div aria-live="polite"><p></p><small></small></div>
    </div>
    <div class="castOptions">
      <label><input type="checkbox" aria-keyshortcuts="F" ${d?.point?'checked':''}>Fix aim here</label>
      <label title="Try one basic attack after recovery"><input type="checkbox" aria-keyshortcuts="A" ${d?.attack?'checked':''}>Then attack</label>
      <label><input type="checkbox" aria-keyshortcuts="R" ${d?.repeat?'checked':''}>Repeat every ${castInterval}s</label>
      ${hero.id===110?`<label hidden><input type="checkbox" aria-keyshortcuts="B" ${d?.burst?'checked':''}>Use Burst</label>`:
        hero.id===538?`<label hidden><input type="checkbox" aria-keyshortcuts="B" ${d?.ending?.value===moonFollow.value?'checked':''}>Add Moonslash</label>`:''}
    </div>
    <footer><button data-back>Back</button>${d?'<button data-stop>Stop</button>':''}<button class="gold" aria-keyshortcuts="Enter"></button></footer>
  </section>`
  const menu=dialog.firstElementChild,buttons=[...menu.querySelectorAll('.castSlots button,.castItems button')]
  const [fixed,attack,repeat,extra]=menu.querySelectorAll('input')
  const burst=hero.id===110?extra:null,moon=hero.id===538?extra:null
  const timing=menu.querySelector('.castTiming')
  let choice=burst?String(d?.burstDelay??burstDelays[0]):(d?.i===2&&d.ending?.value)||starEndings[0].value
  const begin=menu.querySelector('.gold')
  function show(i){
    slot=i
    const kind=castAim(hero,i),phantom=kind==='phantom',item=items.includes(i)
    const ready=g.player.hp&&u.hp&&(item||u.ranks[i])
    const radius=phantom?phantomRadius:item&&impactRadius(i===1351)
    buttons.forEach(b=>b.setAttribute('aria-pressed',i===Number(b.value)))
    if(extra)extra.parentElement.hidden=extra.disabled=burst?i!==2:i!==1||!u.ranks[0]
    const chain=moon?.checked&&!moon.disabled
    if(timing)timing.hidden=i!==2||!ready||burst?.checked===false
    fixed.disabled=kind!=='aim'
    fixed.parentElement.hidden=fixed.disabled
    menu.querySelector('p').textContent=kind==='counter'?
      'For 3s, the enemy reflects up to 35% of HP lost as true damage. Distance reduces the amount.':phantom?
      `The ring lasts ${phantomDuration}s. Take magic damage within ${radius} units on entry and once per second.`:item?
      `${Math.round(impactSlowRate(u,i===1351)*100)}% slow within ${radius} units at cast. The ring moves and freezes enemies after ${impactDelay}s.`:hero.skills[i][2]
    const note=menu.querySelector('.castNotes small')
    note.textContent=!ready?(item?'Revive both heroes first.':'Revive both heroes and learn this skill first.'):
      kind==='counter'?'Attack while Reflect is visible, then check Recent hits.':
      item?(dist(g.player,u)>radius?'Move closer to enter the ring.':g.player.common==='flash'?
        'You are in range. Walk or use Flash to escape.':phantom?'Leave the ring before the next hit.':'You are in range. Leave the ring before it freezes.'):
      kind==='self'?'Activates on the enemy hero.':
      kind==='target'?'Stay in sight and in range until the cast.':
      hero.id===142&&i===2?(fixed.checked?'Holds the beam on your starting spot.':'Steers the beam toward you while you stay in sight.'):
      fixed.checked?'Aims at the spot where you start, even if you move away.':
      'Aims at you when the timer ends. Stay in sight.'
    if(ready&&hero.id===105&&i===2){
      const times=contacts.map(t=>impactTime(0,t).toFixed(2)+'s')
      note.textContent=(fixed.checked?'Jumps here.':'Jumps toward you.')+' Hits after '+times.slice(0,2).join(', ')+
        ' and '+times[2]+'. Leave the '+tremorRadius+'-unit ring before the launch.'
    }
    if(ready&&hero.id===123&&i===2){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      note.textContent=aim+' Leave the '+arenaRadius+'-unit circle before launch at '+leapLanding+
        's after cast. The sweep follows Lu Bu and hits at '+sweepContact+'s.'
    }
    if(ready&&hero.id===117&&i===1){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      const {delay,inner,width}=shockAndAwe
      note.textContent=aim+' Hit '+impactTime(0,delay).toFixed(2)+'s after cast. Leave the '+inner+
        '-unit center to avoid '+Math.round((hammerBonus-1)*100)+'% extra damage, or move beyond '+width+' units.'
    }
    if(ready&&hero.id===537&&i===1){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      note.textContent=aim+' Blast '+judgmentBlasts.join('s or ')+'s after cast. Leave the '+judgmentRadius+
        '-unit circle to avoid knockback.'
    }
    if(ready&&hero.id===152&&i===1){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      note.textContent=aim+' Hit '+iceContact[1]+'s after cast. You have '+prisonWarning+'s to leave the '+
        iceRadius[1]+'-unit circle and avoid up to '+freezeDuration+'s of freeze.'
    }
    const field=hero.id===152&&i===2?winterSchedule:hero.id===110&&i===0?goldSchedule:null
    if(ready&&field){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      const first=field===winterSchedule?iceContact[2]:field.first
      note.textContent=aim+' First pulse '+first+'s after cast. Leave the '+field.radius+
        '-unit circle to avoid up to '+field.count+' hits at '+field.interval+'s intervals.'
    }
    if(ready&&hero.id===106&&i===1){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      const start=impactTime(0,windHit).toFixed(2),end=impactTime(0,windLast).toFixed(2)
      note.textContent=aim+' Stay outside the '+windRadius+'-unit circle from '+start+'s to '+end+'s after cast to avoid the launch.'
    }
    if(ready&&hero.id===169&&i===1){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      note.textContent=aim+' Hit '+impactTime(0,afterglow.delay).toFixed(2)+'s after cast. Leave the '+afterglow.inner+
        '-unit center for half damage and slow. Move beyond '+afterglow.width+' units to dodge.'
    }
    if(ready&&hero.id===112&&i===0){
      const aim=fixed.checked?'Aim fixed here.':'Aims at you in 1s.'
      note.textContent=aim+' Hit '+impactTime(0,blowfish.delay)+'s after cast. Leave the '+blowfish.width+'-unit circle to avoid the slow and reveal.'
    }
    if(ready&&hero.id===112&&i===2){
      const aim=fixed.checked?'Flies toward this spot.':'Flies toward you in 1s.'
      note.textContent=aim+' Each bomb targets a fresh spot. Leave its '+airBomb.radius+'-unit circle within '+impactTime(0,airBomb.delay)+'s.'
    }
    const cudgel=hero.id===167&&i===2
    const range=ready&&drillRange(g,i,!cudgel&&attack.checked,choice)
    if(range){
      const {action,reach,closer}=range
      const advice=closer?'Move '+closer+' '+(closer===1?'unit':'units')+' closer.':'Stay in range.'
      note.textContent=action+' range '+reach+' · '+advice
      if(cudgel)note.textContent=advice+' Late entries can be hit up to '+slamLastScan.toFixed(2)+'s after cast.'
      if(action==='Moonslash'){
        const [first,second]=moonslash.hits.map(t=>Number(impactTime(0,t).toFixed(2)))
        note.textContent=(closer?advice+' ':'')+'Launch at '+first+'s, second hit at '+second+'s after cast.'
      }
      if(action==='Magma Slam'){
        const band=closer?advice:magmaLabel(magmaScale(dist(g.player,u)))+' damage here. Move outward to reduce it.'
        note.textContent='Blast '+magmaContact+'s after cast within '+reach+' units. '+band
      }
      if(action==='Time Lapse'){
        note.textContent=action+' range '+reach+' · '+(closer?advice+' ':'')+
          'Leave the '+timeLapse.blast+'-unit circle before it hits again '+lapseDelay+'s later.'
      }
      if(action==='Whirl')note.textContent+=' First hit within '+whirl.scan+'s of entry.'
      if(action==='Armor blast'){
        const burn=dist(g.player,u)<=burnRadius?'Inside burn range.':'Outside burn range.'
        note.textContent='Blast after '+transformDelay+'s within '+reach+' units. '+(closer?advice:burn)+
          ' Burns every '+burnInterval+'s within '+burnRadius+' units.'
      }
      if(kind==='aim')note.textContent+=fixed.checked?' Aim fixed here.':' Aims at you in 1s.'
      if(kind==='target')note.textContent+=' Stay visible.'
    }
    if(ready&&hero.id===123&&i===0){
      const aim=fixed.checked?'Faces this spot.':'Aims at you in 1s.'
      const closer=range?.closer?' Move '+range.closer+(range.closer===1?' unit':' units')+' closer to practice dodging.':''
      note.textContent=aim+closer+' Hit '+impactTime(0,slashContact).toFixed(2)+'s after cast. Step behind Lu Bu or beyond '+slashReach+' units.'
    }
    if(ready&&hero.id===538&&i===2){
      const aim=fixed.checked?'Aim fixed. ':''
      const summary=menu.querySelector('p')
      if(choice==='sweep'){
        summary.textContent=aim+'Sweep on return · '+sweep.angle+'° arc.'
        const move=range?.closer
        note.textContent='Reach '+sweep.radius+' units. '+(move?'Move '+move+(move===1?' unit':' units')+' closer.':
          fixed.checked?'Dodge sideways.':'Ying aims again on landing.')
      }else if(choice==='spin'){
        summary.textContent=aim+'Spin stops the return.'
        note.textContent='Leave the '+spin.radius+'-unit circle at the dash tip before it burns.'
      }else{
        summary.textContent=aim+'Dash out and back.'
        note.textContent='Dodge sideways. Launches at '+starburn.windup+'s and '+starburn.back+'s after cast.'
      }
    }
    if(ready&&burst?.checked&&!burst.disabled){
      menu.querySelector('p').textContent=(fixed.checked?'Aim fixed. ':'')+'Fear hits '+scatterStart+'s after Burst.'
      note.textContent=`Burst after ${choice}s. Fear within ${scatterDread} units. Arrows reach ${scatterReach} units.`
    }
    const landing=ready&&drillLanding(g,i,attack.checked,chain)
    if(ready&&chain){
      menu.querySelector('p').textContent='Cloudchaser → Moonslash after '+moonFollow.delay+'s.'
      note.textContent=fixed.checked?'Both casts aim here.':'Ying aims again on landing.'
    }
    if(landing){
      if(chain)note.textContent+=landing.moon?' In Moonslash range.':' Outside Moonslash range.'
      else note.textContent=fixed.checked?'Aim fixed here.':'Aims at you in 1s. Stay visible.'
      if(landing.advance){
        const hit=landing.advance
        note.textContent+=hit==='blocked'?' Another unit intercepts the dash.':hit==='miss'?
          ' Outside dash contact range.':' Dash hits you '+hit+' after cast.'
      }
      if(landing.tempest){
        const [slash,launch]=landing.tempest
        note.textContent+=slash||launch?' '+[slash&&'Slash '+slash,launch&&'Launch '+launch].filter(Boolean).join(' · ')+' after cast.':' Outside both cuts.'
      }
      if(landing.strike!=null)note.textContent+=landing.strike?' In Strike’s path.':' Outside Strike’s path.'
      if(attack.checked){
        const {gap,reach,inRange}=landing
        const distance=!inRange&&Number(gap.toFixed(1))<=reach?'over '+reach:gap.toFixed(1)
        const next=chain?' '+landing.form+' is ':' Then one basic attack. Here you’re '
        note.textContent+=next+(inRange?'in range':'out of range')+
          ' ('+distance+' away · '+reach+' reach).'
      }
    }else if(range?.action==='Strafe')note.textContent+=' Then three rounds in a fixed line.'
    else if(range?.action==='Feather')note.textContent+=' Then a piercing attack.'
    else if(range&&cudgel&&attack.checked){
      const staff=drillRange(g,i,true)
      note.textContent+=' Staff follow-up '+(staff.closer?'out of range':'in range')+' ('+staff.reach+' units).'
    }else if(ready&&attack.checked)note.textContent+=timing&&!timing.hidden?' Then one basic attack.':' The enemy tries one basic attack.'
    if(timing&&!timing.hidden)for(const b of timing.querySelectorAll('button'))
      b.setAttribute('aria-pressed',b.value===choice)
    begin.disabled=!ready
    begin.textContent=d?'Restart cast':'Start cast'
  }
  buttons.forEach(b=>b.onclick=()=>show(Number(b.value)))
  fixed.onchange=attack.onchange=()=>show(slot)
  if(extra)extra.onchange=()=>show(slot)
  if(timing)for(const b of timing.querySelectorAll('button'))b.onclick=()=>{choice=b.value;show(slot)}
  menu.querySelector('[data-back]').onclick=back
  if(d)menu.querySelector('[data-stop]').onclick=()=>{state.enemyCast=null;resume()}
  begin.onclick=()=>{
    const ending=burst?burst.checked:slot===1&&moon?.checked?moonFollow.value:slot===2&&hero.id===538&&choice
    const delay=burst?Number(choice):undefined
    if(!startEnemyCast(g,slot,repeat.checked,fixed.checked,attack.checked,ending,delay))return
    state.lastEnemySkill=slot
    resume()
  }
  show(slot)
  dialog.scrollTop=0
  buttons.find(b=>Number(b.value)===slot).focus({preventScroll:true})
}

export function castMenuKey(menu,key,e){
  if(key==='enter'&&e.target.closest?.('footer,.castTiming'))return
  if(key==='t'){
    const timing=menu.querySelector('.castTiming:not([hidden])')
    if(!timing)return
    e.preventDefault()
    const current=timing.querySelector('[aria-pressed=true]')
    const next=current.nextElementSibling||timing.querySelector('button')
    next.click()
    return
  }
  if(!['1','2','3','4','5','6','7','f','a','r','b','enter'].includes(key))return
  const button=menu.querySelector('[aria-keyshortcuts="'+(key==='enter'?'Enter':key.toUpperCase())+'"]')
  if(!button)return
  e.preventDefault()
  if(button.matches('.castSlots button,.castItems button'))button.focus({preventScroll:true})
  button.click()
}

// Share the Practice button with the timer. Leave the other slots free
// for single stepping, the combo guide and enemy portraits on phones.
export function enemyCastClock(button,g){
  const timer=button.querySelector('time')
  let last
  return ()=>{
    const d=g.practice.enemyCast
    if(d!==last){
      last=d
      button.classList.toggle('casting',!!d)
      if(d){
        const hero=g.heroes[1].hero,item=items.includes(d.i)
        const image=item?itemImage(d.i):skillImage(hero,d.i)
        const name=item?itemName(d.i):hero.skills[d.i][0]
        button.style.setProperty('--enemy-icon','url("'+image+'")')
        const recast=d.ending?' then '+d.ending.name+' after '+Number(d.ending.delay.toFixed(2))+'s':
          d.burst?' then Burst after '+d.burstDelay+'s':''
        button.setAttribute('aria-description',hero.name+' · '+name+recast+(d.attack?' then attack':'')+(d.repeat?' · Repeating':''))
      }else{
        button.style.removeProperty('--enemy-icon')
        button.removeAttribute('aria-description')
        timer.textContent=''
      }
    }
    if(!d)return
    const text=d.follow?'ATK':tenthsLeft(d.recastAt??d.at,g.time)+'s'
    if(timer.textContent!==text)timer.textContent=text
  }
}
