import {onPanelClose} from './dialog.js'
import {heroes,art,cardPreview} from './heroes.js'
import {heroBust,poseCards} from './gallery.js'
import {alternateCards,chosenCard,hasCards,setCard} from './card-art.js'

const roster=heroes.filter(h=>hasCards(h.id))

export function cardPicker(dialog,initial,changed){
  dialog.innerHTML=`<section class="cardPicker" aria-label="Loading cards">
    <header><h2>Loading cards</h2><button aria-label="Close cards">×</button></header>
    <nav aria-label="Heroes with alternate cards">${roster.map(h=>`<button aria-label="${h.name}"><img src="${art(h)}" alt=""><span>${h.name}</span></button>`).join('')}</nav>
    <div class="cardOptions" role="group"></div>
    <footer><div><strong aria-live="polite"></strong><small>Card art only. Battle models stay the same.</small></div>
      <button class="gold"></button></footer>
  </section>`
  const panel=dialog.firstElementChild,grid=panel.querySelector('.cardOptions')
  const tabs=[...panel.querySelectorAll('nav button')]
  const label=panel.querySelector('strong'),use=panel.querySelector('footer button')
  let hero,choices,buttons,index,dispose
  function preview(i,focus=true){
    index=i
    buttons.forEach((b,j)=>{
      b.setAttribute('aria-pressed',i===j)
      b.tabIndex=i===j?0:-1
    })
    label.textContent=hero.name+' · '+choices[i][1]
    use.textContent=choices[i][0]===chosenCard(hero.id)?'Done':'Use card'
    if(focus)buttons[i].focus({preventScroll:true})
  }
  function show(h){
    dispose?.()
    hero=h
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',h===roster[i]))
    const current=chosenCard(h.id)
    choices=[[0,'Classic'],...alternateCards(h.id)]
    grid.setAttribute('aria-label',h.name+' cards')
    grid.innerHTML=choices.map(([id,title],i)=>`<button data-card="${id}" aria-keyshortcuts="${i+1}" aria-label="${title}${current===id?', equipped':''}">
      ${heroBust(h,cardPreview(h,id))}<b>${title}</b>${current===id?'<span>Equipped</span>':''}
    </button>`).join('')
    buttons=[...grid.children]
    buttons.forEach((b,i)=>b.onclick=()=>preview(i))
    dispose=poseCards(grid,buttons)
    preview(choices.findIndex(([id])=>id===current),false)
  }
  tabs.forEach((b,i)=>b.onclick=()=>show(roster[i]))
  panel.querySelector('header button').onclick=()=>dialog.close()
  use.onclick=()=>{
    const [id]=choices[index]
    if(id!==chosenCard(hero.id)){
      setCard(hero.id,id)
      changed()
    }
    dialog.close()
  }
  panel.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const tab=tabs.indexOf(e.target)
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const step=e.key==='ArrowRight'?1:-1
      if(tab>=0){
        const next=(tab+step+tabs.length)%tabs.length
        show(roster[next])
        tabs[next].focus()
      }else preview((index+step+buttons.length)%buttons.length)
    }else if(e.key==='ArrowDown'&&tab>=0)preview(index)
    else if(e.key==='ArrowUp'&&buttons.includes(e.target))tabs[roster.indexOf(hero)].focus()
    else if(/^[1-3]$/.test(e.key)&&buttons[e.key-1])preview(e.key-1)
    else if(e.key==='Enter'&&buttons.includes(e.target))use.click()
    else return
    e.preventDefault()
  }
  show(roster.find(h=>h.id===initial.id)||roster[0])
  onPanelClose(dialog,panel,()=>dispose?.())
  dialog.showModal()
  buttons[index].focus({preventScroll:true})
}
