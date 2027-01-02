import {typedKey} from './match-keys.js'
import {battlefieldBounds as bounds} from './battle-projection.js'
import {canTeleport} from './common.js'
import {practiceSpirit} from './practice.js'
import {dispelDuration,watchRadius,travelTime} from './vision-spirit.js'
import {laneNames} from './shadow.js'

// The preview uses the same coordinates as the running model. Browsing
// lanes and switching sides leave the paused field untouched.
export function spiritPractice(dialog,g,resume){
  const panel=dialog.firstElementChild,scroll=dialog.scrollTop
  const guide=document.createElement('section')
  guide.className='campGuide spiritPractice'
  guide.setAttribute('aria-label','Vision Spirit')
  const last=g.practice.spirit
  let team=last?.team??0,lane=last?.lane??0,selected
  guide.innerHTML=`<header><img src="assets/map-spirit-blue.png" alt=""><h2>Vision Spirit</h2><button data-back>Back</button></header>
    <div class="campBody">
      <div class="campTerrain" role="img">
        <img alt="" src="assets/terrain/battlefield-low.webp" style="left:${bounds.left}%;top:${bounds.top}%;width:${bounds.width}%;height:${bounds.height}%">
        <svg viewBox="0 0 100 100" aria-hidden="true"></svg>
      </div>
      <div class="campChoices">
        <div class="campSides" role="group" aria-label="Spirit drill">
          <button data-side="0" aria-keyshortcuts="1">Wake ally</button>
          <button data-side="1" aria-keyshortcuts="2">Drive away</button>
        </div>
        <div class="campList" role="group" aria-label="Lane">
          <button data-lane="0">Clash Lane</button><button data-lane="2">Farm Lane</button>
        </div>
        <div class="campInfo" role="status"></div>
        <div class="campActions"><button class="gold" data-try-spirit>Start drill</button></div>
      </div>
    </div>`
  const by=selector=>guide.querySelector(selector)
  const sides=guide.querySelectorAll('[data-side]'),lanes=guide.querySelectorAll('[data-lane]')
  const start=by('[data-try-spirit]'),info=by('.campInfo'),map=by('.campTerrain')
  start.disabled=!canTeleport(g,g.player)
  function preview(){
    selected=g.spirits.find(s=>s.team===team&&s.lane===lane)
    const {spawn,path}=selected,end=path.at(-1),color=team?'red':'blue'
    const icon=(p,key)=>`<image x="${p.x-5}" y="${p.y-5}" width="10" height="10" href="assets/map-${key}-${color}.png"/>`
    const points=[spawn,...path].map(p=>p.x+','+p.y).join(' ')
    map.setAttribute('aria-label',laneNames[lane]+' Lane · '+(team?'Enemy':'Allied')+' route from the inner tower to the jungle brush')
    by('svg').innerHTML=`<g stroke="${team?'#ff9993':'#79edff'}">
      <circle cx="${end.x}" cy="${end.y}" r="${watchRadius}" stroke-width=".6" fill="${team?'#ff666626':'#55cbff26'}"/>
      <polyline points="${points}" fill="none" stroke-dasharray="1.6 1" stroke-width=".9"/>
      </g>${icon(spawn,'watch')}${icon(end,'spirit')}`
    for(const b of sides)b.setAttribute('aria-pressed',Number(b.dataset.side)===team)
    for(const b of lanes)b.setAttribute('aria-pressed',Number(b.dataset.lane)===lane)
    const tip=team?'Find the enemy spirit in the same brush. Stay on it without leaving to earn 1 gold.':
      'After your inner tower falls, step on the blue spirit. It runs to the brush and shares vision inside the circle.'
    const hint=start.disabled?(g.player.hp?'Finish your current action first.':'Revive first.'):
      'Tap or right-click the field marker to move. Towers stay intact during the drill.'
    info.innerHTML=`<strong>${team?'Hold contact':'Travel time'}</strong><b>${team?dispelDuration:Math.round(travelTime)}s</b>
      <small>${tip}</small><small>${hint}</small>`
  }
  function back(){
    guide.replaceWith(panel)
    dialog.scrollTop=scroll
    panel.querySelector('[data-spirits]').focus({preventScroll:true})
  }
  by('[data-back]').onclick=back
  for(const b of sides)b.onclick=()=>{team=Number(b.dataset.side);preview()}
  for(const b of lanes)b.onclick=()=>{lane=Number(b.dataset.lane);preview()}
  start.onclick=()=>{if(practiceSpirit(g,selected))resume(true)}
  guide.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
    const key=typedKey(e,g.settings)
    if(e.key==='Escape')back()
    else if(key==='1'||key==='2')sides[Number(key)-1].click()
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')lanes[1-lane/2].click()
    else return
    e.preventDefault()
    if(guide.isConnected)start.focus({preventScroll:true})
  }
  panel.replaceWith(guide)
  dialog.scrollTop=0
  preview()
  start.focus({preventScroll:true})
}
