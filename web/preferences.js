import {displayControls} from './display.js'

// Shared by the lobby form and the live match settings panel.
export const matchFields=`
      <label><span>Fullscreen<small class="fullStatus" role="status">Applies immediately to this tab</small></span><input class="fullToggle" aria-label="Fullscreen" type="checkbox"></label>
      <label>Keep screen awake in battle<input name="keepAwake" type="checkbox"></label>
      <label>Target priority<select name="target">
        <option value="default">Prefer heroes</option><option value="near">Nearest</option><option value="weak">Lowest HP %</option><option value="absolute">Lowest HP</option>
      </select></label>
      <label>Precise basic attack<input type="checkbox" name="preciseAttack"></label>
      <small class="chaseHelp">Drag Attack toward a target to lock it. Release over empty ground to unlock.</small>
      <label>Auto basic attack<input type="checkbox" name="autoAttack"></label>
      <label>Chase distance<select name="chase">
        <option value="off">Off</option><option value="close">Close</option><option value="long">Long</option>
      </select></label>
      <small class="chaseHelp">Auto attacks work while standing still. Hold Attack to chase. Move to steer instead.</small>
      <label>Enemy portraits<input type="checkbox" name="portraits"></label>
      <label>Offscreen enemy alerts<input type="checkbox" name="edgeAlerts"></label>
      <label>Highlight vision range<input type="checkbox" name="visionRange"></label>
      <small class="chaseHelp">Sharpen the edge of allied sight on the battlefield and minimap. Brush and stealth can still hide enemies inside it.</small>
      <label>Minion and tower buttons<input type="checkbox" name="advanced"></label>
      <label>Minion last-hit hints<input type="checkbox" name="lastHitHints"></label>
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
      </select></label>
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
      <small class="chaseHelp">Select a skill by key or click. Left-click to cast. Right-click to cancel. This turns off quick cast.</small>
      <div class="wheelSettings"></div>
      <label>Drag past wheel to cancel<input type="checkbox" name="edgeCancel"></label>
      <label>Dash direction<select name="dashAim">
        <option value="target">Enemy target</option><option value="move">Movement</option>
      </select></label>
      <small class="chaseHelp">Movement follows the joystick or movement keys on tap. Aim manually to override.</small>
      <label>Follow skill aim<input type="checkbox" name="followSkills"></label>
      <label>Game audio<input type="checkbox" name="sound"></label>
      <label>Hero voices<input type="checkbox" name="voices"></label>
      <label>Damage numbers<input type="checkbox" name="numbers"></label>
      <label>Auto-upgrade skills<input type="checkbox" name="auto"></label>
`

export function fillPreferences(panel,settings){
  displayControls(panel)
  const fields=panel.querySelectorAll(':is(input,select)[name]:not(.wheelSettings *)')
  for(const el of fields)el[el.type==='checkbox'?'checked':'value']=settings[el.name]
  for(const el of fields){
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
  settings[el.name]=el.type==='checkbox'?el.checked:el.value
}
