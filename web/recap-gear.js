import {indexOf,items,quote} from './equipment.js'
import {gearChanges} from './gear-change.js'
import {awaitingSpawn} from './respawn.js'

// These are options to inspect, never changes to the player's build.
// True damage bypasses both defenses. Favor extra HP when it leads.
const options={
  physical:[1333,1327,1338,1336],
  magic:[1335,1334,1347,1331],
  health:[1332,1334,1333,1335],
  mixed:[1331,1534,1332,1334]
}
const number=n=>n.toLocaleString('en-US')

export function recapGear(player,recap){
  const totals={physical:0,magic:0,true:0}
  for(const hit of recap.hits)totals[hit.type]+=hit.amount
  const {physical,magic,true:pure}=totals
  if(!physical&&!magic&&!pure)return
  const kind=pure>=Math.max(physical,magic)?'health':
    physical>magic&&physical>=magic+pure?'physical':
    magic>physical&&magic>=physical+pure?'magic':'mixed'
  for(const id of options[kind]){
    const i=indexOf(id)
    if(player.bag.includes(i))continue
    const deal=quote(player,i)
    if(!deal.allowed)continue
    // A component may already provide the finished item's entire bonus.
    // Display only the net increase, using the same calculation as the shop.
    const {rows}=gearChanges(player,i,deal)
    const delta=name=>rows.find(r=>r.name===name)?.change||0
    const armor=delta('Armor'),resist=delta('Magic defense'),hp=delta('Max HP')
    let reason
    if(kind==='physical'&&armor>0)reason='Physical · +'+number(armor)+' armor'
    if(kind==='magic'&&resist>0)reason='Magic · +'+number(resist)+' resist'
    if(kind==='health'&&hp>0)reason='True damage · +'+number(hp)+' HP'
    if(kind==='mixed'&&armor>0&&resist>0)reason='+'+number(armor)+' armor · +'+number(resist)+' resist'
    if(reason)return {i,kind,reason,cost:deal.cost}
  }
}

export function bindRecapGear(dialog,g,bindCommand,beforeCommand,shop){
  if(g.practice||g.replay||!awaitingSpawn(g))return
  const {player,lastRecap:recap}=g
  const summary=dialog.querySelector('.liveRecap .recapStats')
  const row=document.createElement('div')
  row.className='recapOverview'
  const button=document.createElement('button')
  button.className='recapGear'
  summary.before(row)
  row.append(summary,button)
  let offer,bag,level,bonus
  function render(next){
    button.hidden=!next
    if(offer?.i===next?.i&&offer?.cost===next?.cost&&offer?.reason===next?.reason)return
    offer=next
    if(!offer)return
    const {i,kind,reason,cost}=offer,item=items[i]
    button.dataset.item=i
    button.dataset.kind=kind
    button.innerHTML=`<img src="${item.icon}" alt="">
      <span><strong>${item.name}</strong><small>${reason}</small></span>
      <span><b>Inspect ›</b><small>${number(cost)} gold</small></span>`
  }
  function update(){
    // Income alone can change affordability without retiring the offer.
    if(player.bag!==bag||level!==player.level||bonus!==player.bonus){
      bag=player.bag
      level=player.level
      bonus=player.bonus
      render(recapGear(player,recap))
    }
    if(offer)button.classList.toggle('affordable',player.gold>=offer.cost)
  }
  const active=()=>dialog.open&&dialog.contains(button)&&g.lastRecap===recap&&awaitingSpawn(g)
  function inspect(e,pressed){
    if(!pressed||!active()||!beforeCommand(e)||!active())return
    update()
    if(offer===pressed)shop(offer.i)
  }
  bindCommand(button,inspect,()=>offer)
  // Space activates on keyup. Keep the offer seen before an auto-buy.
  let space
  button.onkeydown=e=>{
    if(e.key!==' ')return
    e.preventDefault()
    if(!e.repeat)space=offer
  }
  button.onblur=()=>space=null
  button.onkeyup=e=>{
    if(e.key!==' ')return
    e.preventDefault()
    inspect(e,space)
    space=null
  }
  update()
  return update
}
