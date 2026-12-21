import {attackControls} from './assets/attack-controls.js'
import {flashHelp} from './flash-combo.js'
import {wheelControls} from './assets/wheel-controls.js'
import {displayControls} from './display.js'

const flashLabels={move:'Movement',face:'Hero facing',smart:'Smart targeting'}

function volume(name,title){
  return `<label class="volumeRow">${title}
    <input type="range" name="${name}" aria-label="${title}" min="0" max="100" step="1">
    <output></output>
  </label>`
}

// Both entry points use one scrollable document so keyboard focus, swiping
// and the section links all navigate the same set of controls.
export function matchFields(extra,hero){
  const groups=[
    ['Battle','Battle settings',`
      ${extra}
      <label>Camera elevation<select name="cameraElevation">
        <option value="standard">Standard</option><option value="close">Close-up</option>
      </select></label>
      <label>Hero names<select name="heroNames">
        <option value="off">Off</option><option value="enemy">Enemies</option><option value="all">Everyone</option>
      </select></label>
      <label>MVP animation<select name="mvpPlayback">
        <option value="full">Full</option><option value="brief">Brief</option><option value="off">Off</option>
      </select></label>
      <label>Auto-decline surrender votes<input name="autoReject" type="checkbox"></label>
      <label><span>Fullscreen<small class="fullStatus" role="status">Applies immediately to this tab</small></span><input class="fullToggle" aria-label="Fullscreen" type="checkbox"></label>
      <label>Keep screen awake in battle<input name="keepAwake" type="checkbox"></label>
      <label>5v5 battle guide<input name="battleGuide" type="checkbox"></label>
      <small class="chaseHelp">Show tips and highlight controls during play. Battle announcer volume controls spoken tips.</small>
      <label>Auto-buy equipment<input type="checkbox" name="autoBuy"></label>
      <small class="chaseHelp">Buy the suggested item after five seconds. Preorders come first. Tap the item or press V to buy early.</small>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Low HP warning<input type="checkbox" name="healthWarning"></label>
      <small class="chaseHelp">The screen edges turn red below 20% HP. The pulse speeds up below 10%. Reduced motion keeps the color steady.</small>
      <label>Enemy portraits<input type="checkbox" name="portraits"></label>
      <label>Offscreen enemy alerts<input type="checkbox" name="edgeAlerts"></label>
      <label>Highlight vision range<input type="checkbox" name="visionRange"></label>
      <small class="chaseHelp">Sharpen the edge of allied sight on the battlefield and minimap. Brush and stealth can still hide enemies inside it.</small>`],
    ['Attack','Basic attacks',`
      <div class="attackModes" role="group" aria-label="Attack layout">
        <button type="button" data-mode="basic"><img width="476" height="296" alt="" src="assets/settings-basic.png"><span>Basic</span></button>
        <button type="button" data-mode="advanced"><img width="476" height="296" alt="" src="assets/settings-advanced.png"><span>Advanced</span></button>
      </div>
      <label>Minion and tower buttons<input type="checkbox" name="advanced"></label>
      <label>Last-hit and sharing hints<input type="checkbox" name="lastHitHints"></label>
      <label>Target priority<select name="target">
        <option value="default">Prefer heroes</option><option value="near">Nearest</option><option value="weak">Lowest HP %</option><option value="absolute">Lowest HP</option>
      </select></label>
      <label>Precise basic attack<input type="checkbox" name="preciseAttack"></label>
      <small class="chaseHelp">Drag Attack toward a target to lock it. Release over empty ground to unlock.</small>
      <label>Auto basic attack<input type="checkbox" name="autoAttack"></label>
      <label>Chase distance<select name="chase">
        <option value="off">Off</option>
        ${attackControls.distances.map(key=>`<option value="${key}">${key==='close'?'Close':'Standard'}</option>`).join('')}
      </select></label>
      <label>Chase while moving<input type="checkbox" name="chaseWhenMove" aria-describedby="chaseHint"></label>
      <small class="chaseHelp" id="chaseHint"></small>`],
    ['Layout','Movement and camera',`
      <div class="layoutEntry">
        <button class="editLayout" type="button" aria-haspopup="dialog"><img src="assets/layout-edit.png" alt="">Customize touch layout</button>
        <small>Move, swap or resize buttons. Portrait and landscape keep separate layouts.</small>
      </div>
      <label>Movement joystick<select name="stickMode">
        <option value="fixed">Fixed</option><option value="follow">Follow</option>
      </select></label>
      <small class="chaseHelp">Follow starts under your thumb near the joystick. Drag beyond the circle to move it.</small>
      <label>Camera drag<select name="panSpeed">
        <option value="off">Off</option><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option>
      </select></label>`],
    ['Skills','Skill controls',`
      <label>Auto-upgrade skills<input type="checkbox" name="auto"></label>
      <label>Unaimed touch skills<select name="touchCast">
        ${wheelControls.touchCast.map(key=>`<option value="${key}">${key==='press'?'On press':'On release'}</option>`).join('')}
      </select></label>
      <small class="chaseHelp">On press casts instantly when no aim is needed. Choose On release to preview, cancel or hold for details.</small>
      <label>Hold to show skill details<input type="checkbox" name="holdSkillInfo"></label>
      <small class="chaseHelp">For skills cast on release, hold still for 1.2s to read it. Lift to close. Drag to aim before details appear. Charged skills and recasts keep their normal controls.</small>
      <div class="wheelSettings"></div>
      <label>Drag past wheel to cancel<input type="checkbox" name="edgeCancel"></label>
      <label>Dash direction<select name="dashAim">
        <option value="target">Enemy target</option><option value="move">Movement</option>
      </select></label>
      <small class="chaseHelp">Movement follows the joystick or movement keys on tap. Aim manually to override.</small>
      <label>Flash direction<select name="flashAim">
        ${wheelControls.flashDirections.map(key=>`<option value="${key}">${flashLabels[key]}</option>`).join('')}
      </select></label>
      <small class="chaseHelp">Movement follows the stick or keys. ${flashHelp(hero)} Drag or aim with the mouse to override.</small>
      <label>Movement collision warning<input type="checkbox" name="collisionWarning"></label>
      <small class="chaseHelp">A red warning marks a destination you can’t reach. The blue circle shows where you’ll land.</small>
      <label>Follow skill aim<input type="checkbox" name="followSkills"></label>
      <label>Long-range aim view<input type="checkbox" name="aimInset"></label>
      <small class="chaseHelp">See distant enemies near your shot as you aim Burning Sun Arrow or Shark Cannon. Your team needs vision of them.</small>`],
    ['Keys','Mouse and keyboard',`
      <label>Match keyboard<select name="keyboard">
        <option value="qwerty">QWERTY · WASD</option><option value="azerty">AZERTY · ZQSD</option>
      </select></label>
      <small class="chaseHelp">By default, AZERTY uses A for the first skill and W for last hits. The number row works without Shift.</small>
      <details class="keyEditor">
        <summary>Customize match keys</summary>
        <small>Choosing a letter swaps the two actions. Each keyboard layout keeps its own keys.</small>
        <div class="keyGrid"></div>
        <small role="status"></small>
        <button type="button">Restore default keys</button>
      </details>
      <label>Keyboard quick cast<input type="checkbox" name="quickCast"></label>
      <small class="chaseHelp">Press a skill key to cast at the cursor. Hold Shift first to preview. Charged skills still cast on release.</small>
      <label>Desktop click to cast<input type="checkbox" name="clickCast"></label>
      <small class="chaseHelp">Select a skill by key or click. Left-click to cast. Right-click to cancel. This turns off quick cast.</small>`],
    ['Audio','Game audio',`
      <label><span><img src="assets/settings-volume.png" alt="">Game audio</span><input type="checkbox" name="sound"></label>
      ${volume('interfaceVolume','Menu sounds')}
      ${volume('effectsVolume','Battle effects')}
      ${volume('announcerVolume','Battle announcer')}
      <label><span><img src="assets/settings-voice.png" alt="">Hero voices</span><input type="checkbox" name="voices"></label>
      ${volume('voiceVolume','Voice volume')}`]
  ]
  return `<div class="settingsBody">
    <div class="settingsIndex" role="navigation" aria-label="Settings sections">
      ${groups.map(([title])=>`<button type="button" aria-controls="options${title}">${title}</button>`).join('')}
    </div>
    <div class="settingScroll">
      ${groups.map(([title,heading,content])=>`<section id="options${title}"><h3>${heading}</h3>${content}</section>`).join('')}
    </div>
  </div>`
}

function navigation(panel){
  const scroll=panel.querySelector('.settingScroll')
  const groups=[...scroll.children],links=[...panel.querySelectorAll('.settingsIndex button')]
  function mark(i){
    links.forEach((link,j)=>{
      if(i===j)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
  }
  mark(0)
  scroll.onscroll=()=>mark(groups.findLastIndex(group=>group.offsetTop<=scroll.scrollTop+2))
  links.forEach((link,i)=>{
    link.onclick=()=>{
      scroll.scrollTop=groups[i].offsetTop
      mark(i)
    }
    link.onkeydown=e=>{
      const j={ArrowUp:i-1,ArrowLeft:i-1,ArrowDown:i+1,ArrowRight:i+1,Home:0,End:links.length-1}[e.key]
      if(j===undefined)return
      e.preventDefault()
      const next=links[(j+links.length)%links.length]
      next.focus()
      next.click()
    }
  })
}

function attackLayout(panel){
  const distance=panel.querySelector('[name=chase]'),moving=panel.querySelector('[name=chaseWhenMove]')
  const chaseHelp=()=>{
    moving.disabled=distance.value==='off'
    panel.querySelector('#chaseHint').textContent=moving.disabled?
      'Choose Close or Standard to chase a target while holding Attack.':
      moving.checked?'Hold Attack to close the gap, even while steering. Release to follow your movement direction.':
      'Hold Attack to approach a target. Steering takes priority, so you can back away while attacking.'
  }
  distance.addEventListener('change',chaseHelp)
  moving.addEventListener('change',chaseHelp)
  chaseHelp()
  const advanced=panel.querySelector('[name=advanced]')
  for(const button of panel.querySelectorAll('.attackModes button')){
    const extra=button.dataset.mode==='advanced'
    const refresh=()=>button.setAttribute('aria-pressed',advanced.checked===extra)
    button.onclick=()=>{if(advanced.checked!==extra)advanced.click()}
    advanced.addEventListener('change',refresh)
    refresh()
  }
}

function volumeMeter(el){
  const update=()=>{
    el.nextElementSibling.textContent=el.value+'%'
    el.style.setProperty('--level',el.value+'%')
  }
  el.oninput=update
  update()
}

export function fillPreferences(panel,settings){
  displayControls(panel)
  navigation(panel)
  const fields=panel.querySelectorAll(':is(input,select)[name]:not(.wheelSettings *)')
  for(const el of fields)el[el.type==='checkbox'?'checked':'value']=settings[el.name]
  attackLayout(panel)
  for(const el of fields){
    if(el.type==='range')volumeMeter(el)
    const other=castAlternative(el.name)
    if(other)el.addEventListener('change',()=>{
      if(el.checked)panel.querySelector('[name='+other+']').checked=false
    })
  }
  return fields
}

function castAlternative(name){
  if(name==='quickCast')return 'clickCast'
  if(name==='clickCast')return 'quickCast'
}

export function readPreference(el,settings){
  const other=castAlternative(el.name)
  if(other&&el.checked)settings[other]=false
  settings[el.name]=el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value
}
