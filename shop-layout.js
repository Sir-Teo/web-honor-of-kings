import {items,quote} from './equipment.js'
import {actives} from './active-items.js'

const layouts=['classic','compact','detailed']
export const layoutFor=settings=>layouts.includes(settings.shopLayout)?settings.shopLayout:'classic'
// The three price bands group starter, intermediate and finished equipment.
// Use full catalogue prices so credit and free exchanges never move an item.
export const tier=item=>item.price<700?'low':item.price<2000?'mid':'high'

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

export function browseRows(e,list){
  if(!e.target.matches('[data-look]')||e.altKey||e.ctrlKey||e.metaKey)return
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  const cells=[...list.children],index=cells.indexOf(e.target)
  const columns=getComputedStyle(list).gridTemplateColumns.split(' ').length
  const to={Home:0,End:cells.length-1,ArrowLeft:index-1,ArrowRight:index+1,
    ArrowUp:index-columns,ArrowDown:index+columns}
  e.preventDefault()
  cells[Math.max(0,Math.min(cells.length-1,to[e.key]))].focus()
}

export function shopRows(player,order,mode){
  return order.map(i=>{
    const item=items[i],deal=quote(player,i)
    const flags=[player.bag.includes(i)&&'held',player.preorder===item.id&&'ordered',
      actives[item.id]&&'activeGear',!deal.affordable&&'saving'].filter(Boolean).join(' ')
    const price=deal.swap?'Switch':deal.cost
    return `<button data-look="${i}" class="${flags}" aria-pressed="false"
        title="${item.name}" aria-label="Inspect · ${item.name} · ${price}${deal.swap?'':' gold'}">
      <span class="gearImage"><img src="${item.icon}" alt=""></span>
      ${mode==='detailed'?'<span class="gearTitle">'+item.name+'</span>':''}
      <b>${price}</b></button>`
  }).join('')
}

// A component may occur several times in one recipe. Preserve the exact
// ownership and credit of each occurrence from the shop's purchase quote.
export function componentTree(player,root,occurrence=0){
  const item=items[root],deal=quote(player,root)
  let position=0
  function node(i,price,held=false){
    const gear=items[i]
    const label=gear.name+' · '+(held?'Owned':price===0?'Free switch':price+' gold')
    return `<button data-node="${i}" data-price="${price}" title="${label}" aria-label="${label}" aria-pressed="${position++===occurrence}"
      class="${held?'held':''} ${player.preorder===gear.id?'ordered':''}">
      <span class="gearImage"><img src="${gear.icon}" alt=""></span>
      <b>${held?'Owned':price}</b></button>`
  }
  function branch({index,owned,parts,credit}){
    return `<div class="gearBranch">${node(index,items[index].price-credit,owned)}
      ${parts.length?'<div>'+parts.map(branch).join('')+'</div>':''}</div>`
  }
  const head=node(root,deal.cost),parts=deal.parts.map(branch).join(''),upgrades=[]
  items.forEach((other,i)=>{
    if(other.recipe.includes(item.id))upgrades.push(node(i,quote(player,i).cost))
  })
  return `<div class="gearRoot"><strong>${item.name}</strong>${head}</div>
    ${parts?'<div class="gearRoots">'+parts+'</div>':''}
    ${upgrades.length?'<h3>Builds into</h3><div class="gearUpgrades">'+upgrades.join('')+'</div>':''}
    ${!deal.parts.length&&!upgrades.length?'<p>Standalone item</p>':''}`
}
