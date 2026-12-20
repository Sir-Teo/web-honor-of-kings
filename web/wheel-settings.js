import {castOverride,chargedSkill,setCastOverride} from './match-keys.js'
import {heroes} from './heroes.js'
import {validMode,wheelPercent,radiusPercent,wheelSkin} from './skill-wheel.js'
import {gestureGuide} from './gesture-guide.js'

// Lobby changes stay in a draft until Save. The pause panel commits each edit.
export function wheelSettings(panel,settings,current,changed){
  const draft={
    skillWheel:validMode(settings.skillWheel)?settings.skillWheel:'normal',
    skillRadius:radiusPercent(settings.skillRadius),
    aimByHero:{...settings.aimByHero},
    castByHero:{...settings.castByHero}
  }
  const box=panel.querySelector('.wheelSettings')
  const roster=[current,...heroes.filter(h=>h.id!==current.id).sort((a,b)=>a.name.localeCompare(b.name))]
  box.innerHTML=`
    <label>Aim settings for<select name="wheelHero">
      <option value="">Global default</option>
      ${roster.map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}
    </select></label>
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
  const slider=box.querySelector('input'),sample=box.querySelector('.aimSample')
  const output=box.querySelector('output'),disc=box.querySelector('.aimDisc')
  const commit=()=>Object.assign(settings,draft)
  const guide=gestureGuide(box,panel.querySelector('[name=edgeCancel]'),()=>({
    hero:roster.find(h=>h.id===Number(scope.value))||current,percent:Number(slider.value)
  }))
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
    casting.hidden=!hero
    if(hero)slots.forEach((select,i)=>{
      select.previousElementSibling.textContent=i===3?'Common skill':hero.skills[i][0]
      select.disabled=chargedSkill(hero.id,i)
      select.value=select.disabled?'release':castOverride(draft,id,i)
    })
    const local=draft.aimByHero[id]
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
    }else if(mode.value==='inherit')delete draft.aimByHero[id]
    else draft.aimByHero[id]={mode:mode.value,radius}
    show()
    if(changed){commit();changed('skillWheel')}
  }
  scope.onchange=show
  mode.onchange=()=>{
    const radius=scope.value?draft.aimByHero[scope.value]?.radius:draft.skillRadius
    if(mode.value==='custom'&&radius!=null)slider.value=radiusPercent(radius)
    update()
  }
  slider.oninput=preview
  slider.onchange=update
  if(validMode(draft.aimByHero[current.id]?.mode)||draft.castByHero[current.id])scope.value=current.id
  show()
  return commit
}
