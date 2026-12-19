import {keyActions,keyOrder} from './match-keys.js'

// Lobby edits are staged until Save. The pause menu supplies a live callback.
export function keyEditor(panel,settings,changed){
  const keyboard=panel.querySelector('[name=keyboard]')
  const editor=panel.querySelector('.keyEditor')
  const layouts={...settings.keyLayouts}
  const current=()=>keyOrder({keyboard:keyboard.value,keyLayouts:layouts})
  const reset=editor.querySelector('button'),status=editor.querySelector('[role=status]')
  const options=[...keyOrder({})].sort().map(k=>'<option>'+k+'</option>').join('')
  const grid=editor.querySelector('.keyGrid')
  grid.innerHTML=keyActions.map(label=>`<label>${label}<select aria-label="${label} key">${options}</select></label>`).join('')
  const fields=[...grid.querySelectorAll('select')]
  function refresh(message=''){
    for(const option of keyboard.options){
      const move=keyOrder({keyboard:option.value,keyLayouts:layouts}).slice(0,4)
      option.textContent=option.value.toUpperCase()+' · '+move
    }
    const order=current()
    fields.forEach((field,i)=>field.value=order[i])
    reset.disabled=order===keyOrder({keyboard:keyboard.value})
    status.textContent=message
  }
  function save(){
    settings.keyLayouts={...layouts}
    changed?.('keyboard')
  }
  function apply(order,message){
    if(order===keyOrder({keyboard:keyboard.value}))delete layouts[keyboard.value]
    else layouts[keyboard.value]=order
    refresh(message)
    if(changed)save()
  }
  fields.forEach((field,i)=>field.onchange=()=>{
    const keys=[...current()],other=keys.indexOf(field.value)
    if(other<0||other===i)return
    const previous=keys[i]
    keys[i]=keys[other]
    keys[other]=previous
    apply(keys.join(''),keyActions[i]+' → '+keys[i]+' · '+keyActions[other]+' → '+previous)
  })
  reset.onclick=()=>apply(keyOrder({keyboard:keyboard.value}),'Default keys restored.')
  keyboard.addEventListener('change',()=>refresh())
  refresh()
  return save
}
