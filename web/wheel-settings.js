import {castOverride,chargedSkill,setCastOverride} from './match-keys.js'
import {heroes} from './heroes.js'
import {validMode,wheelPercent,radiusPercent,wheelSkin,wheelOrigin,validOrigin,cancelDelay} from './skill-wheel.js'
import {wheelControls} from './assets/wheel-controls.js'
import {gestureGuide} from './gesture-guide.js'

// Lobby changes stay in a draft until Save. The pause panel commits each edit.
export function wheelSettings(panel,settings,current,changed){
  const draft={
    skillWheel:validMode(settings.skillWheel)?settings.skillWheel:'normal',
    wheelOrigin:wheelOrigin(settings),
    cancelDelay:cancelDelay(settings.cancelDelay),
    skillRadius:radiusPercent(settings.skillRadius),
    autoByHero:{...settings.autoByHero},
    aimByHero:{...settings.aimByHero},
    castByHero:{...settings.castByHero}
  }
  const box=panel.querySelector('.wheelSettings')
  const roster=[current,...heroes.filter(h=>h.id!==current.id).sort((a,b)=>a.name.localeCompare(b.name))]
  box.innerHTML=`
    <label>Skill settings for<select name="wheelHero">
      <option value="">Global default</option>
      ${roster.map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}
    </select></label>
    <label hidden>${wheelControls.autoAdd.title}<select name="heroAuto">
      <option value="inherit">Use global</option>
      <option value="on">On</option><option value="off">Off</option>
    </select></label>
    <label>Skill wheel position<select name="wheelOrigin">
      <option value="inherit">Use global</option>
      <option value="fixed">Fixed on button</option><option value="finger">Finger position</option>
    </select></label>
    <small class="chaseHelp wheelHelp"></small>
    <label>Touch skill aim<select name="skillWheel">
      <option value="inherit">Use global</option>
      <option value="quick">Quick</option><option value="normal">Normal</option>
      <option value="precise">Precise</option><option value="custom">Custom</option>
    </select></label>
    <div class="aimSample">
      <div class="aimDisc">${wheelSkin('wheelBase')}<img src="assets/stick.png" alt=""></div>
      <div><output aria-live="polite"></output>
        <input aria-label="Skill wheel radius" name="skillRadius" type="range" min="65" max="175" step="1">
        <small>A smaller wheel takes a shorter swipe to reach full range.</small>
      </div>
    </div>
    <div class="cancelDelay">
      <label>Cancel protection · All heroes<output></output>
        <input name="cancelDelay" type="range" min="${wheelControls.minimum}" max="${wheelControls.maximum}" step="1" value="${draft.cancelDelay}">
      </label>
      <button type="button">Use ${wheelControls.preset} ms</button>
      <small class="chaseHelp"></small>
    </div>
    <div class="heroCasting" hidden>
      <small class="chaseHelp">Desktop casting · Shift previews a skill until release. Touch controls stay the same.</small>
      ${[0,1,2,3].map(i=>`<label><span></span><select name="castSlot${i}">
        <option value="inherit">Use global</option><option value="press">On keypress</option>
        <option value="release">On release</option><option value="click">On click</option>
      </select></label>`).join('')}
    </div>`
  const casting=box.querySelector('.heroCasting')
  const slots=[...casting.querySelectorAll('select')]
  slots.forEach((select,i)=>select.onchange=()=>{
    setCastOverride(draft,scope.value,i,select.value)
    if(changed){commit();changed('castByHero')}
  })
  const scope=box.querySelector('[name=wheelHero]'),mode=box.querySelector('[name=skillWheel]')
  const origin=box.querySelector('[name=wheelOrigin]'),help=box.querySelector('.wheelHelp')
  const sample=box.querySelector('.aimSample'),slider=sample.querySelector('input')
  const output=sample.querySelector('output'),disc=box.querySelector('.aimDisc')
  const commit=()=>Object.assign(settings,draft)
  const globalAuto=panel.querySelector('[name=auto]'),auto=box.querySelector('[name=heroAuto]')
  function showDefault(){
    auto.options[0].textContent='Use global ('+(globalAuto.checked?'On':'Off')+')'
    const selected=draft.autoByHero[current.id]
    panel.querySelector('.autoScope').textContent=selected==null?
      'Choose a hero below to override this default.':
      `${current.name} has a separate setting (${selected?'On':'Off'}). Change it under Skill settings for.`
  }
  globalAuto.addEventListener('change',showDefault)
  showDefault()
  auto.onchange=()=>{
    if(!scope.value)return
    if(auto.value==='inherit')delete draft.autoByHero[scope.value]
    else draft.autoByHero[scope.value]=auto.value==='on'
    showDefault()
    if(changed){commit();changed('autoByHero')}
  }
  const buffer=panel.querySelector('[name=skillBuffer]')
  const guide=gestureGuide(box,panel.querySelector('[name=edgeCancel]'),()=>({
    hero:roster.find(h=>h.id===Number(scope.value))||current,percent:Number(slider.value),
    origin:wheelOrigin(draft,scope.value),delay:draft.cancelDelay,buffer:buffer.valueAsNumber
  }))
  buffer.addEventListener('input',guide)
  const delay=box.querySelector('[name=cancelDelay]')
  function showDelay(){
    const value=Number(delay.value)
    const text=value?value+' ms':'Off'
    box.querySelector('.cancelDelay output').textContent=text
    box.querySelector('.cancelDelay small').textContent=value?
      'Hold in the cancel zone until it turns red. Releasing earlier casts the skill.':
      'Cancel immediately on release in the zone. Increase the delay to prevent accidental cancels.'
    delay.setAttribute('aria-valuetext',text)
  }
  delay.oninput=showDelay
  delay.onchange=()=>{
    draft.cancelDelay=cancelDelay(Number(delay.value))
    showDelay()
    guide()
    if(changed){commit();changed('cancelDelay')}
  }
  box.querySelector('.cancelDelay button').onclick=()=>{
    delay.value=wheelControls.preset
    delay.onchange()
  }
  showDelay()
  function preview(){
    const percent=Number(slider.value)
    output.textContent='Radius · '+percent+'% of button width'
    disc.style.width=percent/175*100+'%'
    slider.hidden=mode.value!=='custom'
    slider.setAttribute('aria-valuetext',percent+'% of button width')
    sample.hidden=!scope.value&&slider.hidden
    guide()
  }
  function show(){
    const id=scope.value
    const hero=roster.find(h=>h.id===Number(id))
    casting.hidden=auto.parentElement.hidden=!hero
    if(hero)auto.setAttribute('aria-label',hero.name+' · '+wheelControls.autoAdd.title)
    const enabled=draft.autoByHero[id]
    auto.value=enabled==null?'inherit':enabled?'on':'off'
    if(hero)slots.forEach((select,i)=>{
      select.previousElementSibling.textContent=i===3?'Common skill':hero.skills[i][0]
      select.disabled=chargedSkill(hero.id,i)
      select.value=select.disabled?'release':castOverride(draft,id,i)
    })
    const local=draft.aimByHero[id]
    origin.options[0].hidden=origin.options[0].disabled=!id
    origin.value=id?(validOrigin(local?.origin)?local.origin:'inherit'):draft.wheelOrigin
    help.textContent=wheelOrigin(draft,id)==='fixed'?
      'Aim from the center of the skill button, even when you touch its edge.':
      'Aim from where your finger first touches the skill button.'
    mode.options[0].hidden=mode.options[0].disabled=!id
    mode.value=id?(validMode(local?.mode)?local.mode:'inherit'):draft.skillWheel
    slider.value=wheelPercent(draft,id)
    preview()
  }
  function update(){
    const id=scope.value
    const old=id?draft.aimByHero[id]?.radius:draft.skillRadius
    const radius=mode.value==='custom'?Number(slider.value):radiusPercent(old)
    if(!id){
      draft.skillWheel=mode.value
      draft.skillRadius=radius
      draft.wheelOrigin=origin.value
    }else{
      const entry=validMode(mode.value)?{mode:mode.value,radius}:{}
      if(validOrigin(origin.value))entry.origin=origin.value
      if(Object.keys(entry).length)draft.aimByHero[id]=entry
      else delete draft.aimByHero[id]
    }
    show()
    if(changed){commit();changed('skillWheel')}
  }
  scope.onchange=show
  origin.onchange=update
  mode.onchange=()=>{
    const radius=scope.value?draft.aimByHero[scope.value]?.radius:draft.skillRadius
    if(mode.value==='custom'&&radius!=null)slider.value=radiusPercent(radius)
    update()
  }
  slider.oninput=preview
  slider.onchange=update
  const local=draft.aimByHero[current.id]
  if(validMode(local?.mode)||validOrigin(local?.origin)||draft.castByHero[current.id]||current.id in draft.autoByHero)scope.value=current.id
  show()
  return commit
}
