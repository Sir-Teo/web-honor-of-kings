import {pathFreeze} from './shadow.js'
import {reignDuration} from './reign.js'
import {awakened,awakeningDuration,stormCapacity} from './awakening.js'
import {battlefieldBounds as bounds} from './battle-projection.js'
import {riverSites} from './assets/terrain/camps.js'
import {typedKey} from './match-keys.js'
import {shadowSpawn,stormSpawn} from './river-clock.js'
import {riverWindup} from './river-attacks.js'
import {bossQuote} from './river-income.js'
import {bossName,bossStats} from './river.js'
import {canTeleport} from './common.js'
import {practiceRiver,restoreRiverClock,canPracticeVanguard,practiceVanguard,practiceReign,practiceAwakening} from './practice.js'

const stages=['Opening','Shadow','Tempest']
const pits=['Upper river','Lower river']

// Preview only. Choosing a different pit or stage never changes the field
// until the player confirms a fight or a single attack.
export function riverPractice(dialog,g,resume){
  const panel=dialog.firstElementChild,scroll=dialog.scrollTop
  const current=g.practice.river
  let stage=current?.stage??(g.time>=stormSpawn?2:g.time>=shadowSpawn?1:0)
  let pit=current?.pit??(g.storm.hp?g.storm.pitIndex:Number(g.player.x>50))
  const guide=document.createElement('section')
  guide.className='campGuide riverPractice'
  guide.setAttribute('aria-label','River bosses')
  guide.innerHTML=`<header><img src="assets/notify-storm.png" alt=""><h2>River bosses</h2>
    ${current?'<button data-clock>Use match clock</button>':''}<button data-back>Back</button></header>
    <div class="campBody">
      <div class="campTerrain">
        <img alt="" src="assets/terrain/battlefield-low.webp" style="left:${bounds.left}%;top:${bounds.top}%;width:${bounds.width}%;height:${bounds.height}%">
        ${pits.map((_,i)=>`<button data-site="${i}" tabindex="-1"><img alt=""></button>`).join('')}
      </div>
      <div class="campChoices">
        <div class="campList stages">${stages.map((name,i)=>`<button data-stage="${i}" aria-keyshortcuts="${i+1}"><kbd>${i+1}</kbd>${name}</button>`).join('')}</div>
        <div class="campList pits">${pits.map((name,i)=>`<button data-pit="${i}"><img alt=""><span>${name}<b></b></span></button>`).join('')}</div>
        <div class="campInfo" role="status"></div>
        <div class="campActions pitDrills"><button data-special></button><button data-slam></button><button data-counter></button></div>
        <div class="campActions"><button data-awakening hidden>Try Awakening</button><button data-reign hidden>Try Reign</button><button data-vanguard hidden>Try Vanguard</button><button class="gold" data-fight>Fight now</button></div>
      </div>
    </div>`
  const list=selector=>[...guide.querySelectorAll(selector)]
  const tabs=list('[data-stage]'),choices=list('[data-pit]'),sites=list('[data-site]')
  const special=guide.querySelector('[data-special]'),fight=guide.querySelector('[data-fight]')
  const counter=guide.querySelector('[data-counter]')
  const slam=guide.querySelector('[data-slam]'),info=guide.querySelector('.campInfo')
  const vanguard=guide.querySelector('[data-vanguard]')
  vanguard.disabled=!canPracticeVanguard(g)
  vanguard.onclick=()=>{if(!vanguard.hidden&&practiceVanguard(g))resume(true)}
  const locked=!canTeleport(g,g.player)
  const reign=guide.querySelector('[data-reign]')
  reign.disabled=locked||g.player.reign>g.time
  reign.onclick=()=>{if(!reign.hidden&&practiceReign(g,stage))resume(true)}
  const awakening=guide.querySelector('[data-awakening]')
  awakening.disabled=locked||awakened(g.player,g.time)
  awakening.onclick=()=>{if(!awakening.hidden&&practiceAwakening(g))resume(true)}
  for(const button of [special,slam,counter,fight])button.disabled=locked
  function preview(){
    const storm=stage===2,dark=stage===1
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',stage===i))
    choices.forEach((button,i)=>{
      const buff=storm?'storm':g.practice.fixedBosses[i].buff
      const site=riverSites[buff][storm?i:stage],marker=sites[i]
      const name=bossName({buff,dark})
      button.querySelector('b').textContent=name
      marker.setAttribute('aria-label',pits[i]+' · '+name)
      Object.assign(marker.style,{left:site.x+'%',top:site.y+'%'})
      const icon=buff+(dark?'-dark':'')
      button.querySelector('img').src='assets/notify-'+icon+'.png'
      marker.querySelector('img').src='assets/map-'+icon+'.png'
      for(const el of [button,marker])el.setAttribute('aria-pressed',pit===i)
    })
    reign.hidden=storm||pit!==1
    vanguard.hidden=!dark||pit!==0
    awakening.hidden=!storm
    const buff=storm?'storm':g.practice.fixedBosses[pit].buff
    const roar=storm||pit===1
    counter.hidden=storm
    function drill(button,label,kind){
      const delay=riverWindup(buff,dark,kind,g.player.primalUntil>g.time+1)
      button.innerHTML='Try '+label+(storm?' · '+delay:'<span>'+delay+'</span>')
    }
    drill(special,roar?'roar':'sweep',roar?'pulse':'sweep')
    drill(slam,'slam','slam')
    if(!storm)drill(counter,'thunder','counter')
    const last=g.practice.lastPit
    const result=last?.stage===stage&&last.pit===pit?last.label:null
    const {max,atk,baseDefense}=bossStats(buff,dark,g.time)
    const quote=bossQuote(g,buff,dark,g.time)
    const hp=max.toLocaleString('en-US')
    const hint=locked?(g.player.hp?'Finish your current action first.':'Revive before entering a pit.'):
      'Drills start in 1s.'
    const tip=storm&&!locked?(awakening.disabled?'Storm Awakening already active.':'Try a '+stormCapacity(g.player,g.time).toLocaleString('en-US')+' HP shield and lightning for '+awakeningDuration+'s.'):
      !reign.hidden&&!locked?(reign.disabled?'Reign already active.':(dark?'Try lightning and speed':'Try chain lightning')+' for '+reignDuration+'s.'):
      !vanguard.hidden&&!locked?(vanguard.disabled?'Summon or Shadow Path already active.':`Summon to freeze heroes for ${pathFreeze}s along a lane.`):
      current?'Use match clock to restore normal spawns.':'Starting a drill or fight fixes the river at this stage.'
    info.innerHTML=`<strong>${bossName({buff,dark})}</strong><span>${hp} HP</span>
      <small class="pitStats">${atk} attack · ${baseDefense.armor} armor · ${baseDefense.resist} magic defense</small>
      <small><b>Your last hit · ${quote.last}</b> · ${hint}</small>
      <small>${result?'Last '+result:tip}</small>`
  }
  function back(){
    guide.replaceWith(panel)
    dialog.scrollTop=scroll
    panel.querySelector('[data-river]').focus({preventScroll:true})
  }
  guide.querySelector('[data-back]').onclick=back
  if(current)guide.querySelector('[data-clock]').onclick=()=>{if(restoreRiverClock(g))resume()}
  const launch=kind=>{if(practiceRiver(g,stage,pit,kind))resume(true)}
  fight.onclick=()=>launch(null)
  special.onclick=()=>launch(stage===2||pit?'pulse':'sweep')
  slam.onclick=()=>launch('slam')
  counter.onclick=()=>launch('counter')
  tabs.forEach((button,i)=>button.onclick=()=>{stage=i;preview()})
  choices.forEach((button,i)=>button.onclick=sites[i].onclick=()=>{pit=i;preview()})
  guide.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
    const key=typedKey(e,g.settings)
    if(e.key==='Escape'){e.preventDefault();back();return}
    const arrow=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)
    if(/^[1-3]$/.test(key)){
      e.preventDefault()
      stage=Number(key)-1
    }else if(arrow){
      e.preventDefault()
      pit=1-pit
    }else if(e.key==='Enter'&&(choices.includes(e.target)||sites.includes(e.target))){
      e.preventDefault()
      if(!e.repeat)fight.click()
      return
    }else return
    preview()
    choices[pit].focus({preventScroll:true})
  }
  panel.replaceWith(guide)
  dialog.scrollTop=0
  preview()
  choices[pit].focus({preventScroll:true})
}
