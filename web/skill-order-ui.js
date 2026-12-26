import {skillIcon} from './heroes.js'
import {completeOrder,rankLevel,skillOrder,validOrder} from './skill-order.js'

export function editOrder(dialog,hero,page,onSave){
  let order=skillOrder(hero,page),step=0
  // Recommendations follow the lane. Only an explicit choice should pin
  // an order, even when it happens to match the current recommendation.
  let custom=validOrder(page.orders?.[hero.id])
  const labels=matchMedia('(pointer:fine)').matches?'QER':['I','II','III']
  dialog.innerHTML=`<section class="orderEditor">
    <header><b>${hero.name} · Skill order</b><button aria-label="Cancel">×</button></header>
    <p>Choose a level, then a skill. <button data-recommend>Restore recommended</button></p>
    <nav>${order.map((_,i)=>`<button data-level="${i+1}"><small>${i+1}</small><strong></strong></button>`).join('')}</nav>
    <h3 aria-live="polite"></h3>
    <div>${hero.skills.map(([name],i)=>`<button data-rank="${i}">${skillIcon(hero,i)}<b>${labels[i]} · ${name}</b><small></small></button>`).join('')}</div>
    <footer><button>Max ${labels[0]} first</button><button>Max ${labels[1]} first</button><button class="gold">Use order</button></footer>
  </section>`
  const levels=[...dialog.querySelectorAll('nav button')]
  const choices=[...dialog.querySelectorAll('[data-rank]')]
  function render(){
    levels.forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===step)
      b.setAttribute('aria-label','Level '+(i+1)+' · '+hero.skills[order[i]][0])
      b.dataset.skill=order[i]
      b.lastChild.textContent=labels[order[i]]
    })
    dialog.querySelector('h3').textContent='Level '+(step+1)+' · '+hero.skills[order[step]][0]
    choices.forEach((b,i)=>{
      const rank=order.slice(0,step).filter(s=>s===i).length
      const level=rankLevel(i,rank+1)
      b.disabled=level==null||level>step+1
      b.setAttribute('aria-pressed',order[step]===i)
      b.lastChild.textContent=b.disabled?(level?'Lv. '+level:'Max rank'):'Rank '+(rank+1)
    })
  }
  levels.forEach((b,i)=>b.onclick=()=>{step=i;render()})
  choices.forEach((b,i)=>b.onclick=()=>{
    custom=true
    order[step]=i
    order=completeOrder(order)
    step=Math.min(order.length-1,step+1)
    render()
    levels[step].focus()
  })
  dialog.querySelector('header button').onclick=()=>dialog.close()
  dialog.querySelector('[data-recommend]').onclick=()=>{
    custom=false
    order=skillOrder(hero)
    step=0
    render()
  }
  const [first,second,save]=dialog.querySelectorAll('footer button')
  ;[first,second].forEach((b,i)=>b.onclick=()=>{custom=true;order=completeOrder([],i);step=0;render()})
  save.onclick=()=>{
    if(custom){
      page.orders??={}
      page.orders[hero.id]=order
    }else delete page.orders?.[hero.id]
    onSave?.()
    dialog.close()
  }
  dialog.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    const skill=['q','e','r'].indexOf(e.key.toLowerCase())
    if(skill>=0)choices[skill].click()
    else if(['ArrowLeft','ArrowRight'].includes(e.key)){
      step=(step+order.length+(e.key==='ArrowLeft'?-1:1))%order.length
      render()
      levels[step].focus()
    }else return
    e.preventDefault()
  }
  render()
  dialog.showModal()
  levels[0].focus()
}
