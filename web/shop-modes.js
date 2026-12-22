const layouts=['classic','compact','detailed']
export const layoutFor=settings=>layouts.includes(settings.shopLayout)?settings.shopLayout:'classic'

export function layoutPicker(panel,settings,change){
  const box=panel.querySelector('.shopMode')
  const trigger=box.querySelector('button'),choices=box.querySelector('div')
  choices.innerHTML=layouts.map(name=>`<button data-layout="${name}">${name[0].toUpperCase()+name.slice(1)}</button>`).join('')
  const buttons=[...choices.children]
  function mark(){
    const active=layoutFor(settings)
    trigger.dataset.layout=active
    trigger.setAttribute('aria-label','Shop layout · '+active)
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.layout===active)
  }
  function open(show){
    choices.hidden=!show
    trigger.setAttribute('aria-expanded',show)
    if(show)buttons[layouts.indexOf(layoutFor(settings))].focus()
  }
  mark()
  trigger.onclick=()=>open(choices.hidden)
  for(const b of buttons)b.onclick=()=>{
    open(false)
    settings.shopLayout=b.dataset.layout
    mark()
    change()
    trigger.focus({preventScroll:true})
  }
  panel.addEventListener('pointerdown',e=>{
    if(!choices.hidden&&!box.contains(e.target))open(false)
  })
  // WebKit can focus the dialog between touch-down and click on a button.
  box.onfocusout=e=>{
    if(e.relatedTarget&&panel.contains(e.relatedTarget)&&!box.contains(e.relatedTarget))open(false)
  }
  box.onkeydown=e=>{
    if(choices.hidden||e.metaKey||e.ctrlKey||e.altKey)return
    const i=buttons.indexOf(e.target)
    if(e.key==='Escape'){
      open(false)
      trigger.focus()
    }else if(/^[123]$/.test(e.key))buttons[+e.key-1].click()
    else if(['ArrowUp','ArrowDown'].includes(e.key))buttons[(i+(e.key==='ArrowUp'?2:1))%3].focus()
    else return
    e.preventDefault()
    e.stopPropagation()
  }
}
