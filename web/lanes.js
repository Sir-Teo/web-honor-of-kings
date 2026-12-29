import {onPanelClose} from './dialog.js'
import {positions,laneSymbol} from './lane-info.js'
import {firstCamp} from './jungle.js'
import {campWalkRange,openingThreat} from './camp-route.js'
import {openingRoute} from './lane-routes.js'
import {groundRoute} from './ground-route.js'
import {planStops} from './map-route.js'
import {teamFor,matchTeams,art} from './heroes.js'
import {spellFor} from './loadouts.js'
import {commonSkills,selectedSpell} from './common.js'
import {swapMotion} from './assets/swap-motion.js'

export {positions,laneSymbol}

export function assigned(hero,lane){
  return lane!==hero.lane&&positions.some(([name])=>name===lane)?{...hero,lane}:hero
}

// matchTeams takes the first available bot in every lane. Freeze all nine
// slots in spawn order so the previous enemy laner cannot become an ally.
export function swapPlayerLane(player,pool,to){
  if(to===player.lane)return
  const [allies,enemies]=matchTeams(player,pool)
  const other=allies.find(h=>h.lane===to)
  if(!other)return
  const ally=assigned(other,player.lane)
  const bots=[...allies.slice(1),...enemies]
  const bench=pool.filter(h=>!bots.includes(h))
  // Trade the spare lane slot too. Future hero changes still need the
  // original lane counts, even if the player picks a benched hero.
  const spare=bench.find(h=>h.lane===player.lane)
  if(!spare)return
  return {player:assigned(player,to),ally,pool:[
    ...bots.map(h=>h===other?ally:h),
    ...bench.map(h=>h===spare?assigned(h,to):h)
  ]}
}
export function animateSwap(pair,settings){
  if(settings.quality!=='eco'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    pair.animate?.({opacity:swapMotion.fade},(swapMotion.fade.length-1)*1000/swapMotion.rate)
}

// In WebKit a click can put focus on the dialog outside its content.
export function bindLaneSwap(dialog,offer,buttons){
  function shortcut(e){
    if(!offer.isConnected||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.repeat||
       e.target.matches('select,input:not([type=checkbox])'))return
    if(e.key.toLowerCase()==='s'&&!offer.hidden){e.preventDefault();offer.click()}
    if(buttons&&/^[1-5]$/.test(e.key)){
      const target=buttons[+e.key-1]
      target.click()
      target.focus({preventScroll:true})
    }
  }
  dialog.addEventListener('keydown',shortcut)
  onPanelClose(dialog,offer,()=>dialog.removeEventListener('keydown',shortcut))
}

export function confirmLaneSwap(opener,swap,settings,spells,apply){
  opener.focus({preventScroll:true})
  const prompt=document.createElement('dialog')
  prompt.className='swapPrompt'
  prompt.setAttribute('aria-labelledby','swapQuestion')
  const cell=(h,who,spell)=>`<div class="bpRecipient">
    <small>${who} · ${h.name}</small>
    <span class="bpBranch"><img alt="" src="${laneSymbol(h.lane,who==='You')}"></span>
    <b>${h.lane}</b>
    <span><img alt="" src="assets/skills/common-${spell}.png">${commonSkills[spell].name}</span>
  </div>`
  prompt.innerHTML=`<h2 id="swapQuestion">Swap lanes?</h2>
    <div class="bpTradePair">
      ${cell(swap.player,'You',spellFor(swap.player,settings))}
      <img src="assets/bp-swap-lanes.png" alt="">
      ${cell(swap.ally,'Ally',selectedSpell(swap.ally,spells))}
    </div>
    <footer>
      <button id="cancelSwap"><img alt="" src="assets/bp-swap-cancel.png">Cancel</button>
      <button id="acceptSwap" autofocus><img alt="" src="assets/bp-swap-accept.png">Swap lanes</button>
    </footer>`
  document.body.append(prompt)
  prompt.onclose=()=>prompt.remove()
  prompt.querySelector('#cancelSwap').onclick=()=>prompt.close()
  prompt.querySelector('#acceptSwap').onclick=()=>{prompt.close();apply(swap)}
  prompt.showModal()
  animateSwap(prompt.querySelector('.bpTradePair'),settings)
}

export function lanePicker(dialog,hero,lane,pool,settings,apply,keep=false,spells){
  let selected=lane
  dialog.innerHTML=`<section class="lanePicker">
    <header><h2>Choose lane</h2>
      <label title="Keep this lane when changing heroes"><input type="checkbox" id="keepLane" ${keep?'checked':''}>Keep lane<span> when changing heroes</span></label>
      <button aria-label="Cancel lane selection">×</button></header>
    <div class="laneBody">
      <div class="laneMap">${positions.map(([name,key,x,y])=>
        `<button data-position="${key}" aria-label="${name}" style="left:${x}%;top:${y}%"><img alt=""><span>${name}</span></button>`).join('')}</div>
      <div class="laneChoice"><h3></h3><p></p><div class="laneTeam"></div><div class="laneSpell"></div>
        <footer><button id="offerSwap" aria-haspopup="dialog" aria-keyshortcuts="S"></button>
          <button id="applyLane" class="gold">Confirm lane</button></footer></div>
    </div></section>`
  const $=s=>dialog.querySelector(s)
  const buttons=[...dialog.querySelectorAll('[data-position]')]
  const offer=$('#offerSwap')
  function preview(i){
    const [name,,,,description]=positions[i]
    selected=name
    const player=assigned(hero,name),spell=spellFor(player,settings)
    buttons.forEach((button,j)=>{
      button.setAttribute('aria-pressed',i===j)
      button.querySelector('img').src='assets/branch-'+positions[j][1]+(i===j?'':'-blue')+'.png'
    })
    $('h3').textContent=name+(hero.lane===name?' · Recommended':'')
    $('p').textContent=description
    $('.laneTeam').innerHTML=teamFor(player,pool).map((h,j)=>
      `<div><img src="${art(h)}" alt="${h.name}"><small>${j?h.lane.split(' ')[0]:'You'}</small></div>`).join('')
    $('.laneSpell').innerHTML=`<img src="assets/skills/common-${spell}.png" alt="">${commonSkills[spell].name}${name==='Jungle'&&spell!=='smite'?' · Smite recommended':''}`
    const swap=swapPlayerLane(assigned(hero,lane),pool,name)
    offer.hidden=!swap
    if(swap){
      offer.title='Swap lanes with '+swap.ally.name+' (S)'
      offer.innerHTML=`<img alt="" src="assets/select-swap.png"><span>Swap with ${swap.ally.name}</span>`
      offer.onclick=()=>confirmLaneSwap(offer,swap,settings,spells,next=>{
        dialog.close()
        apply(name,$('#keepLane').checked,next.pool)
      })
    }
  }
  bindLaneSwap(dialog,offer,buttons)
  buttons.forEach((button,i)=>button.onclick=()=>preview(i))
  $('header button').onclick=()=>dialog.close()
  $('#applyLane').onclick=()=>{dialog.close();apply(selected,$('#keepLane').checked)}
  preview(positions.findIndex(([name])=>name===selected))
  dialog.showModal()
  $('button[aria-pressed=true]').focus({preventScroll:true})
}

// Match the walkable approach used by bots, without changing the player's orders.
export function openingGuide(g){
  const u=g.player,jungle=u.hero.lane==='Jungle'
  const goals=jungle?[firstCamp(g,u).spawn]:openingRoute(u)
  const points=[u.spawn],stops=[]
  for(const goal of goals){
    const steps=groundRoute(points.at(-1),goal)
    // Keep the opening guide sampled at sub-unit intervals along each leg.
    for(const end of steps.reverse()){
      const start=points.at(-1),dx=end.x-start.x,dy=end.y-start.y
      const n=Math.ceil(Math.hypot(dx,dy)*2)
      for(let j=1;j<n;j++)points.push({x:start.x+dx*j/n,y:start.y+dy*j/n})
      points.push(end)
    }
    if(!steps.length)points.push(goal)
    stops.push(points.length-1)
  }
  // Keep the badge at the tower or Azure. Stage beside the tower like
  // the lane bots, or at the first sample in range on the final approach.
  if(!jungle)stops.pop()
  else{
    const camp=points.at(-1),reach=campWalkRange(u)
    let i=points.length-1
    while(i>1&&Math.hypot(points[i-1].x-camp.x,points[i-1].y-camp.y)<=reach)i--
    stops[0]=i
  }
  const key=positions.find(([name])=>name===u.hero.lane)[1]
  return {points,stops,key,until:jungle?30:20}
}

export function openingActive(g,guide){
  if(g.time>=guide.until)return false
  const u=g.player,end=guide.points.at(-1)
  if(g.practice||!u.hp||u.lastFight>=0||Math.hypot(u.x-end.x,u.y-end.y)<6)guide.until=0
  return guide.until>0&&!openingThreat(g)
}

export function openingAvailable(g,guide){
  return openingActive(g,guide)&&!g.input.order
}

export function openingStops(g,guide){
  const u=g.player
  let nearest=0,best=Infinity
  for(const [i,p] of guide.points.entries()){
    const d=Math.hypot(p.x-u.x,p.y-u.y)
    if(d<best){best=d;nearest=i}
  }
  // Approaching across the lane can put the nearest sample past the
  // last bend while the player is still outside the arrival circle.
  const last=guide.stops.at(-1)
  if(nearest>=last&&openingActive(g,guide))return [guide.points[last]]
  return guide.stops.filter(i=>i>nearest).map(i=>guide.points[i])
}

export function openingPlan(g,guide,attackMove=false){
  if(openingAvailable(g,guide))return planStops(g,openingStops(g,guide),false,attackMove)
}

export function followOpening(g,guide,attackMove=false){
  const plan=openingPlan(g,guide,attackMove)
  if(!plan)return false
  g.orderStops(plan.stops,false)
  return !!g.input.order
}

export function laneBadge(u,player){
  const key=positions.find(([name])=>name===u.hero.lane)?.[1]
  if(!key)return ''
  const side=u===player?'':u.team===player.team?'-blue':'-red'
  return `<i class="laneBadge" role="img" title="${u.hero.lane}" aria-label="${u.hero.lane}" style="background-image:url(assets/branch-${key}${side}.png)"></i>`
}
