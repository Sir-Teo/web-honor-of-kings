import {stickZoneRow,bindStickZone} from './stick-zone.js'
import {infoControls} from './assets/battle-info.js'
import {attackControls} from './assets/attack-controls.js'
import {chaseGap} from './targeting.js'
import {joystickModes,joystickSlider,cameraSensitivity} from './assets/joystick.js'
import {skillImage} from './heroes.js'
import {flashHelp} from './flash-windup.js'
import {autoSkillDelay} from './skill-order.js'
import {wheelControls} from './assets/wheel-controls.js'
import {displayControls} from './display.js'

const flashLabels={move:'Movement',face:'Hero facing',smart:'Smart targeting'}

const sliders={
  monsterHealth:{...infoControls.monsterHealth,help:{
    display:'Show current HP above monsters. The Smite marker shows the finishing threshold.',
    hide:'Hide monster HP numbers. Health bars, reset warnings and Smite markers stay visible.'
  }},
  stickMode:{title:'Movement joystick',labels:joystickModes,help:{
    follow:'Touch near the wheel to place it under your thumb. Drag farther to move the wheel with you.',
    visual:'Touch near the wheel to steer from that point. The wheel stays in place.',
    fixed:'Drag from the wheel itself. Its center stays fixed.'
  }},
  preciseAttack:{title:'Precise Basic Attack',labels:attackControls.modes,help:{
    off:'Tap Attack to strike immediately. Hold to repeat.',
    precise:'Drag Attack to place the crosshair on an enemy. Release on gold to lock or red to unlock.',
    fan:'Drag Attack to aim the fan. Release to lock the enemy closest to its center line.'
  }},
  minimapAim:{...wheelControls.minimapAim,slider:wheelControls.indicator.slider,help:{
    stable:'Hold the minimap with one finger and drag the skill wheel with another. Small movements fine-tune Burning Sun Arrow and Shark Cannon.',
    direct:'Hold the minimap and drag the skill wheel. Burning Sun Arrow and Shark Cannon follow every movement directly.'
  }},
  skillIndicator:{title:'Precise Skill Indicator',labels:wheelControls.indicator.modes,slider:wheelControls.indicator.slider,help:{
    fan:'Drag Daji’s second skill or Consort Yu’s ultimate to pick the enemy closest to the center line of a 90° fan.',
    precise:'Drag Daji’s second skill or Consort Yu’s ultimate to aim the crosshair. Release on a distant target to approach and cast.'
  }},
  precisionCast:{title:'Casting Method',labels:attackControls.casting,help:{
    lift:'Release to attack. You can aim first without striking the default target.',
    tap:'Attack immediately, then drag to change your target for the next strike.',
    adaptive:'A quick drag aims first. Holding Attack starts repeating after a short delay that adapts to your swipes.'
  }}
}

function modeSlider(name){
  const {title,labels,slider=joystickSlider}=sliders[name]
  const {width,height,thumb,trackHeight}=slider
  return `<label class="modeRow">${title}
    <span class="modeOptions" style="--stops:${Object.keys(labels).length};--track-width:${width}px;--track-height:${trackHeight}px;--thumb:${100*thumb/width}%;--height:${height}px">
      <input type="range" min="0" max="${Object.keys(labels).length-1}" step="1" name="${name}" aria-describedby="${name}Help">
      <span aria-hidden="true">${Object.values(labels).map(label=>`<span>${label}</span>`).join('')}</span>
    </span>
  </label><small class="chaseHelp" id="${name}Help"></small>`
}

function bindModeSlider(el,value){
  const {labels,help}=sliders[el.name],modes=Object.keys(labels)
  const update=()=>{
    const mode=modes[el.valueAsNumber]
    el.setAttribute('aria-valuetext',labels[mode])
    const {start,travel,width}=sliders[el.name].slider??joystickSlider
    const left=start+travel*el.valueAsNumber/(modes.length-1)
    el.parentElement.style.setProperty('--handle-left',100*left/width+'%')
    Array.from(el.nextElementSibling.children).forEach((label,i)=>label.classList.toggle('selected',i===el.valueAsNumber))
    el.closest('label').nextElementSibling.textContent=help[mode]
    if(el.name==='preciseAttack')el.closest('section').querySelector('.precisionOptions').hidden=mode==='off'
  }
  el.value=modes.indexOf(value)
  el.addEventListener('input',update)
  update()
}

function bufferSlider(hero){
  const {min,max,point,tint}=attackControls.buffer
  const id=hero?'skillBuffer':'attackBuffer',name=hero?id:'precisionBuffer'
  const title=(hero?'Skill':'Basic Attack')+' Buffer Zone'
  const icon=hero?skillImage(hero,0):'assets/attack.png'
  const face=hero?attackControls.buffer.skillFace:attackControls.buffer.face
  return `<label class="bufferRow">
    <span class="bufferPreview" aria-hidden="true" style="--icon:url(${icon});--point:${100*point/face}%;--tint:${tint/255}"></span>
    ${title}
    <output for="${id}"></output>
    <input id="${id}" type="range" name="${name}" aria-label="${title}" aria-describedby="${id}Help" min="${min}" max="${max}" step=".1">
  </label>
  <small class="chaseHelp" id="${id}Help">Release inside the blue circle for smart targeting. Release outside to aim manually.</small>`
}

function bindBuffer(el){
  const {ring,preset}=attackControls.buffer
  const face=el.name==='skillBuffer'?attackControls.buffer.skillFace:attackControls.buffer.face
  const row=el.closest('label'),out=row.querySelector('output')
  const update=()=>{
    out.textContent=el.valueAsNumber.toFixed(1)
    row.style.setProperty('--zone',100*ring/face*el.valueAsNumber/preset+'%')
    el.style.setProperty('--level',100*(el.valueAsNumber-el.min)/(el.max-el.min)+'%')
  }
  el.addEventListener('input',update)
  update()
}

function radioGroup(name,{title,labels},help){
  return `<div class="battleChoices ${name==='target'?'targetPriority':name}">
    <details>
      <summary><span id="${name}Title">${title}</span><img src="assets/target-help.png" alt="Help"></summary>
      ${help}
    </details>
    <div role="radiogroup" aria-labelledby="${name}Title">
      ${Object.entries(labels).map(([key,label])=>`<label><input type="radio" name="${name}" value="${key}"><span>${label}</span></label>`).join('')}
    </div>
  </div>`
}

function cameraSlider(){
  const {width,height,thumb,fillHeight,fillInset,min,max}=cameraSensitivity
  return `<label class="cameraSpeed" for="panSpeed">
    <span>Camera sensitivity <output for="panSpeed"></output></span>
    <span class="cameraRange" style="--track-width:${width}px;--thumb:${thumb}px;--bar:${height}px;--fill:${fillHeight}px;--inset:${fillInset}px">
      <span class="cameraTrack" aria-hidden="true"></span>
      <input id="panSpeed" type="range" name="panSpeed" min="${min}" max="${max}" step=".01" aria-label="Camera sensitivity">
      <span class="cameraLimits" aria-hidden="true"><span>Slow</span><span>Fast</span></span>
    </span>
  </label>`
}

function infoToggle(name,example=''){
  return `<label class="infoToggle"><span>${infoControls[name].title}</span>${example}
    <input type="checkbox" name="${name}"></label>`
}

function battleInfoFields(){
  const {min,max}=infoControls.visionStrength
  return `<h3 class="infoTitle">Battle information</h3>
    ${infoToggle('targetInfo','<img alt="" src="assets/info-sample-target.png">')}
    <small class="chaseHelp">See the selected enemy’s health, physical attack, physical defense, magic attack and magic defense.</small>
    ${infoToggle('showFps','<img alt="" src="assets/info-sample-fps.png">')}
    ${infoToggle('avatarGold')}
    <small class="chaseHelp">Show total gold value on teammate and visible enemy portraits. Timers take priority.</small>
    ${infoToggle('skillLabels','<span class="exampleSkill" aria-hidden="true">Damage</span>')}
    ${infoToggle('skillDecimals','<span class="exampleCD" aria-hidden="true">4.3</span>')}
    <small class="chaseHelp">Show tenths in the last 5 seconds of a skill cooldown.</small>
    ${modeSlider('monsterHealth')}
    <label>Highlight vision range<input type="checkbox" name="visionRange"></label>
    <label class="volumeRow visionStrength">Fog intensity
      <input type="range" name="visionStrength" aria-label="Fog intensity" min="${min}" max="${max}" step="1">
      <output></output>
    </label>
    <small class="chaseHelp">Adjust the darkness outside allied sight on the field and map. Brush and stealth can still hide enemies inside it.</small>`
}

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
      ${radioGroup('scoreGesture',infoControls.scoreGesture,`
        <p>Choose one gesture for all heroes. Use it on the score for the report or on the gear to pause and open Settings.</p>
        <p>Double-tap allows ${infoControls.scoreGesture.doubleMs} ms between taps. Tap and Hold opens the panel after ${infoControls.scoreGesture.holdMs} ms.</p>
        <p>With Single Tap, hold the score for a live preview. Tab and Esc keep their shortcuts.</p>`)}
      <label>Auto-decline surrender votes<input name="autoReject" type="checkbox"></label>
      <label><span>Fullscreen<small class="fullStatus" role="status">Applies immediately to this tab</small></span><input class="fullToggle" aria-label="Fullscreen" type="checkbox"></label>
      <label>Keep screen awake in battle<input name="keepAwake" type="checkbox"></label>
      <label>5v5 battle guide<input name="battleGuide" type="checkbox"></label>
      <small class="chaseHelp">Show tips and highlight controls during play. Battle announcer volume controls spoken tips.</small>
      <label>Auto-buy equipment<input type="checkbox" name="autoBuy"></label>
      <small class="chaseHelp">Buy the suggested item after five seconds. Preorders come first. Tap or press V to buy early. Hold a price to inspect it. The timer keeps running.</small>
      <label>Show next item<input type="checkbox" name="showNextItem" aria-describedby="nextItemHelp"></label>
      <small class="chaseHelp" id="nextItemHelp">Between purchases, show how much gold you still need. Tap the estimate or press Shift + B to see the recipe. You can still buy affordable items with this off.</small>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Damage direction<input type="checkbox" name="damageDirections" aria-describedby="directionHelp"></label>
      <small class="chaseHelp" id="directionHelp">When you lose HP, an arrow beside your hero briefly points toward the attacker. Orange means physical damage, violet means magic and white means true damage. Only visible heroes, bosses and defenses trigger it.</small>
      <label>Low HP warning<input type="checkbox" name="healthWarning"></label>
      <small class="chaseHelp">The screen edges turn red below 20% HP. The pulse speeds up below 10%. Reduced motion keeps the color steady.</small>
      <label>${attackControls.portraits.title}<input type="checkbox" name="portraits" aria-describedby="portraitHelp"></label>
      <small class="chaseHelp" id="portraitHelp">Tap a portrait to lock and attack in range. Tap again to unlock. Drag a skill to a portrait to aim one cast. With incoming shot warnings on, a red ! marks attacks that could draw tower or crystal fire.</small>
      <label>Incoming shot warnings<input type="checkbox" name="shotWarnings" aria-describedby="shotHelp"></label>
      <small class="chaseHelp" id="shotHelp">See when your route crosses the path or blast of Burning Sun Arrow and Shark Cannon, or either pass of Blossoming Fan. Check where Sling, Soul Impact, Oak Bolt, Time Bomb and Time Lapse will hit as you steer. See when Earworm and Vortex Brand can bounce to you and when a locked hit will land. See Vaulting Shot, both cuts of Blade Tempest, fireballs and the Chaos Cinders stun. Follow arrows to escape shots, beams, spins, ground attacks and boss strikes. Amber arrows help you avoid part of the damage. See where a tower can target you and when its shot will land as you steer. Check Flash landings against tower range, incoming spells and melee swings. Guard helps time Moonguard, Dispel, Intimidate and Protecting Winds. Resist warns of control you can prevent with Purify or Protecting Winds. Block marks a skill you can stop with Protective Shroud. Clear marks control Sky Dome can remove. Reflect warns about Spikemail damage from attacks, Execute and Smite Aura.</small>
      <label>Offscreen enemy alerts<input type="checkbox" name="edgeAlerts"></label>
      ${battleInfoFields()}`],
    ['Attack','Basic attacks',`
      <div class="attackModes" role="group" aria-label="Attack layout">
        <button type="button" data-mode="basic"><img width="476" height="296" alt="" src="assets/settings-basic.png"><span>Basic</span></button>
        <button type="button" data-mode="advanced"><img width="476" height="296" alt="" src="assets/settings-advanced.png"><span>Advanced</span></button>
      </div>
      <label>Minion and tower buttons<input type="checkbox" name="advanced"></label>
      <label>Slide between attack buttons<input type="checkbox" name="slideAttack" aria-describedby="slideAttackHelp"></label>
      <small class="chaseHelp" id="slideAttackHelp"></small>
      <label>Last-hit, tower, camp and sharing hints<input type="checkbox" name="lastHitHints"></label>
      <label>Attack timing meter<input type="checkbox" name="attackTiming" aria-describedby="attackTimingHelp"></label>
      <small class="chaseHelp" id="attackTimingHelp">Under your health bar, orange shows windup. Move on blue. Tap when the end lights up to queue a swing. Tap a sword portrait to lock and attack. An orange ! warns that the target could slip out of range. Drag Attack in Precise or Fan-shaped mode to see your target and when you can queue a hit.</small>
      <label>Tap enemy health bars<input type="checkbox" name="tapHealthBars" aria-describedby="barTapHelp"></label>
      <small class="chaseHelp" id="barTapHelp">Tap a hero, boss, golem, Falcon or Sprite bar to lock and attack once in range. Tap again to unlock. Hold overlapping bars and slide to choose.</small>
      ${radioGroup('target',attackControls.priority,`
        <p>Health options favor heroes. At 500 of 5,000 HP (10%) versus 300 of 1,000 HP (30%), percentage picks the first hero. Absolute health picks the second.</p>
        <p>Nearest Unit can pick a closer minion, monster or exposed structure. Lock an enemy to override your priority.</p>`)}
      ${modeSlider('preciseAttack')}
      <div class="precisionOptions" hidden>
        ${modeSlider('precisionCast')}
        ${bufferSlider()}
      </div>
      <label>Auto basic attack<input type="checkbox" name="autoAttack"></label>
      <label>Chase distance<select name="chase" aria-describedby="chaseHint">
        <option value="off">Off</option>
        ${attackControls.distances.map(key=>`<option value="${key}">${key==='close'?'Close':'Standard'}</option>`).join('')}
      </select></label>
      <label>Chase while moving<input type="checkbox" name="chaseWhenMove" aria-describedby="chaseHint"></label>
      <small class="chaseHelp" id="chaseHint"></small>`],
    ['Layout','Movement and camera',`
      <div class="layoutEntry">
        <button class="editLayout" type="button" aria-haspopup="dialog"><img src="assets/layout-edit.png" alt="">Customize touch layout</button>
        <small>Tap two skills to swap them, or drag any button. Portrait and landscape keep separate layouts.</small>
      </div>
      ${modeSlider('stickMode')}
      ${stickZoneRow}
      <label>Camera movement<select name="cameraMovement" aria-describedby="cameraHelp">
        <option value="off">Off</option><option value="swipe">Swipe</option><option value="wheel">Wheel</option>
      </select></label>
      <small class="chaseHelp" id="cameraHelp"></small>
      <div class="cameraGestures">
        ${cameraSlider()}
        <label>Dynamic sensitivity<input type="checkbox" name="dynamicSensitivity"></label>
        <small class="chaseHelp">Swipe faster to cover more ground. Swipe slowly for small adjustments.</small>
      </div>
      <label><span><img src="assets/camera-eye.png" alt="">Camera shift button</span><input type="checkbox" name="cameraShift"></label>
      <small class="chaseHelp">Drag the camera icon to keep the view ahead of your hero. Tap it to center again.</small>`],
    ['Skills','Skill controls',`
      <label>${wheelControls.autoAdd.title}<input type="checkbox" name="auto"></label>
      <small class="chaseHelp">Use recommended upgrades after ${autoSkillDelay} seconds. <span class="autoScope"></span></small>
      <label>Unaimed touch skills<select name="touchCast">
        ${wheelControls.touchCast.map(key=>`<option value="${key}">${key==='press'?'On press':'On release'}</option>`).join('')}
      </select></label>
      <small class="chaseHelp">On press casts instantly when no aim is needed. Choose On release to preview, cancel or hold for details.</small>
      <label>Hold to show skill details<input type="checkbox" name="holdSkillInfo"></label>
      <small class="chaseHelp">Hold + for 1 second to compare ranks in either cast mode. Hold Recall, Recovery or a skill cast on release for 1 second to read its details. Lift to close. Drag to aim before details appear. Charged skills and recasts keep their normal controls.</small>
      ${modeSlider('skillIndicator')}
      ${bufferSlider(hero)}
      <div class="wheelSettings"></div>
      <label>Drag past wheel to cancel<input type="checkbox" name="edgeCancel"></label>
      <label>Lead moving targets<input type="checkbox" name="leadAim"></label>
      <small class="chaseHelp">Tap a delayed ground spell, Earworm, Time Bomb, Time Lapse, Divine Judgment, Burning Sun Arrow, Shark Cannon, Blossoming Fan, Vortex Brand, Burst Ram, Soul Impact, Oak Bolt, Scorching Barrage, Chaos Cinders or Blazing Brilliance to aim ahead of a moving hero. The dotted line estimates their position at first impact. Garuda aims for more hits from the first 15 arrows of Wings of Judgment. Blade Tempest checks both cuts without steering the dash. Drag to place the spell yourself. Attack timing warns if a hero may leave range before your swing. Tower and crystal warnings check where the hero will be when you hit.</small>
      <label>Group aim on tap<input type="checkbox" name="groupAim"></label>
      <small class="chaseHelp">Catch nearby heroes while keeping your target in the attack. Gold marks the main target or stronger hits. Green marks other hits. Burst Ram can turn slightly to catch another hero. Movement-directed dashes keep your heading. Garuda can catch another hero without giving up predicted hits on your target. Xiao Qiao looks for extra fan hits. Angela can line up several heroes for the first beam pulse. Sun Bin can aim around a soldier or catch several heroes in Time Lapse. Angela, Cai Yan, Consort Yu and Kaizer look for paths past blockers. Kaizer can bounce Vortex Brand through visible units to reach a hero. Drag to aim manually.</small>
      <label>Dash direction<select name="dashAim">
        <option value="target">Enemy target</option><option value="move">Movement</option>
      </select></label>
      <small class="chaseHelp">Movement follows the joystick or movement keys on tap. Aim manually to override.</small>
      <label>No target on tap<select name="noTarget">
        <option value="cancel">Cancel cast</option><option value="move">Farthest point</option>
      </select></label>
      <small class="chaseHelp">When Lu Bu or Lian Po has no target for his ultimate, cancel the tap or jump the full distance along the movement direction. Standing still uses the hero’s facing.</small>
      <label>Flash direction<select name="flashAim">
        ${wheelControls.flashDirections.map(key=>`<option value="${key}">${flashLabels[key]}</option>`).join('')}
      </select></label>
      <small class="chaseHelp">Movement follows the stick or keys. ${flashHelp(hero)} Drag or aim with the mouse to override.</small>
      <label>Movement collision warning<input type="checkbox" name="collisionWarning" aria-describedby="collisionHelp"></label>
      <small class="chaseHelp" id="collisionHelp">Red marks a blocked destination. Blue shows where you’ll land. Short landing compares the distance you can travel with the distance you aimed for.</small>
      <label>Follow skill aim<input type="checkbox" name="followSkills"></label>
      ${modeSlider('minimapAim')}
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
      link.tabIndex=i===j?0:-1
      if(i===j)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
  }
  mark(0)
  scroll.onscroll=()=>mark(groups.findLastIndex(group=>group.offsetTop<=scroll.scrollTop+2))
  links.forEach((link,i)=>{
    // All sections share one scroller. Tab should enter the chosen section
    // instead of returning to the first control at the top of the document.
    const first=()=>groups[i].querySelector(':is(button,input,select):enabled:not([hidden])')
    groups[i].addEventListener('keydown',e=>{
      if(e.key==='Tab'&&e.shiftKey&&link.hasAttribute('aria-current')&&e.target===first()){
        e.preventDefault()
        link.focus()
      }
    })
    link.onclick=()=>{
      scroll.scrollTop=groups[i].offsetTop
      mark(i)
    }
    link.onkeydown=e=>{
      if(e.key==='Tab'&&!e.shiftKey){
        const field=first()
        if(field){
          e.preventDefault()
          field.focus()
        }
        return
      }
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
      'Search up to '+chaseGap(distance.value)+' units beyond attack range. '+(moving.checked?
        'Hold Attack to approach even while steering. Release to follow your stick or keys.':
        'Hold Attack to approach. Steering takes priority, so you can back away while attacking.')
  }
  distance.addEventListener('change',chaseHelp)
  moving.addEventListener('change',chaseHelp)
  chaseHelp()
  const advanced=panel.querySelector('[name=advanced]')
  const precise=panel.querySelector('[name=preciseAttack]'),slide=panel.querySelector('[name=slideAttack]')
  const slideHelp=()=>{
    const aiming=Object.keys(attackControls.modes)[precise.valueAsNumber]!=='off'
    slide.disabled=!advanced.checked||aiming
    panel.querySelector('#slideAttackHelp').textContent=!advanced.checked?
      'Enable Minion and tower buttons to slide between attacks.':aiming?
      'Set Precise Basic Attack to Off to free up the drag gesture.':
      'Hold Attack, the helmet or the tower. Slide onto another button to switch targets while steering.'
  }
  advanced.addEventListener('change',slideHelp)
  precise.addEventListener('input',slideHelp)
  slideHelp()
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
    el.style.setProperty('--level',100*(el.valueAsNumber-el.min)/(el.max-el.min)+'%')
  }
  el.oninput=update
  update()
}

// Wheel and the two swipe modifiers are mutually exclusive. Keep a
// change pending until confirmed, including in the live pause settings.
function cameraOptions(panel){
  const movement=panel.querySelector('[name=cameraMovement]')
  const modifiers=['cameraShift','dynamicSensitivity'].map(name=>panel.querySelector('[name='+name+']'))
  const help=panel.querySelector('#cameraHelp')
  const speed=panel.querySelector('[name=panSpeed]')
  const slider=speed.closest('.cameraGestures'),percent=slider.querySelector('output')
  const level=()=>{
    const value=Math.round(speed.valueAsNumber*100)+'%'
    percent.textContent=value
    speed.setAttribute('aria-valuetext',value)
    slider.style.setProperty('--level',value)
  }
  speed.addEventListener('input',level)
  level()
  let current
  function describe(){
    current=movement.value
    slider.hidden=current==='off'
    help.textContent=current==='off'?'Field dragging and edge scrolling are off. Use the minimap to look around.':
      current==='wheel'?'Drag the upper right of the field to pan continuously. Release to follow your hero.':
      'Swipe the field to look around. Release to return to your hero.'
  }
  function change(e){
    const field=e.currentTarget
    const selected=modifiers.filter(el=>el.checked)
    if(movement.value!=='wheel'||!selected.length){describe();return}
    e.stopImmediatePropagation()
    const wheel=field===movement
    if(wheel)movement.value=current
    else field.checked=false
    const prompt=document.createElement('dialog')
    prompt.className='cameraPrompt'
    prompt.setAttribute('aria-labelledby','cameraQuestion')
    const names=selected.map(el=>el.closest('label').textContent.toLowerCase()).join(' and ')
    const message=wheel?'Switching to Wheel turns off '+names+'.':'Enabling '+names+' switches camera movement to Swipe.'
    prompt.innerHTML='<h2 id="cameraQuestion">Switch camera movement?</h2><p>'+message+
      '</p><button type="button">Cancel</button> <button type="button" class="gold">Switch</button>'
    document.body.append(prompt)
    prompt.onclose=()=>prompt.remove()
    prompt.querySelector('button').onclick=()=>prompt.close()
    prompt.lastElementChild.onclick=()=>{
      prompt.close()
      if(!panel.isConnected)return
      movement.value=wheel?'wheel':'swipe'
      for(const el of selected)el.checked=!wheel
      for(const el of [movement,...selected])el.dispatchEvent(new Event('change',{bubbles:true}))
    }
    prompt.showModal()
  }
  for(const el of [movement,...modifiers])el.addEventListener('change',change)
  describe()
}

export function fillPreferences(panel,settings){
  displayControls(panel)
  navigation(panel)
  const fields=panel.querySelectorAll(':is(input,select)[name]:not(.wheelSettings *)')
  for(const el of fields){
    if(el.type==='radio')el.checked=el.value===settings[el.name]
    else if(sliders[el.name])bindModeSlider(el,settings[el.name])
    else el[el.type==='checkbox'?'checked':'value']=settings[el.name]
  }
  bindStickZone(panel)
  attackLayout(panel)
  cameraOptions(panel)
  const vision=panel.querySelector('[name=visionRange]')
  const strength=panel.querySelector('.visionStrength')
  const sync=()=>{strength.hidden=!vision.checked}
  vision.addEventListener('change',sync)
  sync()
  for(const el of fields){
    if(el.closest('.bufferRow'))bindBuffer(el)
    else if(el.closest('.volumeRow'))volumeMeter(el)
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
  if(el.type==='radio'&&!el.checked)return
  const other=castAlternative(el.name)
  if(other&&el.checked)settings[other]=false
  if(sliders[el.name]){
    settings[el.name]=Object.keys(sliders[el.name].labels)[el.valueAsNumber]
    return
  }
  settings[el.name]=el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value
}

// Keep the shadow preview and its effects off both match and settings
// startup. Lobby edits wait for Save. Pause edits apply immediately.
export function layoutSettings(panel,settings,pick,changed,common){
  let layouts=settings.touchLayouts
  const open=panel.querySelector('.editLayout')
  const commit=()=>{settings.touchLayouts=layouts}
  open.onclick=async()=>{
    const parent=panel.closest('dialog')
    const status=open.nextElementSibling,help=status.textContent
    if(open.hasAttribute('aria-busy'))return
    open.setAttribute('aria-busy','true')
    const timer=setTimeout(()=>{status.textContent='Loading touch layout…'},150)
    try{
      const {editLayout}=await import('./layout-editor.js')
      status.textContent=help
      // The match may have resumed or the lobby replaced the dialog.
      if(!parent.open||!open.isConnected||!open.getClientRects().length)return
      const advanced=panel.querySelector('[name=advanced]').checked
      editLayout(parent,layouts,pick,advanced,common,settings,next=>{
        layouts=next
        if(changed){commit();changed('touchLayouts')}
      })
    }catch(error){
      console.warn(error)
      status.textContent='Touch layout unavailable. Reload the game when you return to the lobby.'
    }finally{
      clearTimeout(timer)
      open.removeAttribute('aria-busy')
    }
  }
  return commit
}
