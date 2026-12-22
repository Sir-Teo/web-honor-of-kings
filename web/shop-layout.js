import {items,indexOf,quote} from './equipment.js'
import {actives} from './item-skills.js'

// Both recipe views use the same reverse links. A recipe with two
// identical components is one upgrade, but still charges for both parts.
const groups={All:[]}
export const upgradesByPart=items.map(()=>[])
for(const [i,item] of items.entries()){
  groups.All.push(i)
  const group=groups[item.category]??=[]
  group.push(i)
  for(const id of new Set(item.recipe))upgradesByPart[indexOf(id)].push(i)
}

export function catalogOrder(category,first){
  const order=groups[category]??[]
  const at=first>=0?order.indexOf(first):-1
  if(at<=0)return order
  return [first,...order.slice(0,at),...order.slice(at+1)]
}

// The three price bands group starter, intermediate and finished equipment.
// Use full catalogue prices so credit and free exchanges never move an item.
export const tier=item=>item.price<700?'low':item.price<2000?'mid':'high'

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

export function shopRows(player,order,mode,offer=i=>quote(player,i)){
  return order.map(i=>{
    const item=items[i],deal=offer(i)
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
  const head=node(root,deal.cost),parts=deal.parts.map(branch).join('')
  const upgrades=upgradesByPart[root].map(i=>node(i,quote(player,i).cost))
  return `<div class="gearRoot"><strong>${item.name}</strong>${head}</div>
    ${parts?'<div class="gearRoots">'+parts+'</div>':''}
    ${upgrades.length?'<h3>Builds into</h3><div class="gearUpgrades">'+upgrades.join('')+'</div>':''}
    ${!deal.parts.length&&!upgrades.length?'<p>Standalone item</p>':''}`
}
