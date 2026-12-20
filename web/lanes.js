import {firstCamp} from './jungle.js'
import {openingRoute} from './lane-routes.js'
import {route} from './nav.js'
import {teamFor,matchTeams,art} from './heroes.js'
import {spellFor} from './loadouts.js'
import {commonSkills} from './common.js'

export const positions=[
  ['Clash Lane','clash',12,23,'Ranged minions give extra XP before 4:00. Contest the Teleportation Sprite.'],
  ['Jungle','jungle',30,43,'Start at the Azure Golem. Camps spawn at 0:30.'],
  ['Mid Lane','mid',50,50,'Clear the middle wave and rotate to the river.'],
  ['Roaming','roam',57,72,'Join your Farm Lane ally and help nearby teammates.'],
  ['Farm Lane','farm',83,83,'Ranged minions give extra gold before 4:00. Contest the Fire Falcon.']
]
export function laneSymbol(name,selected=false){
  const [,key]=positions.find(([lane])=>lane===name)
  return 'assets/select-'+key+(selected?'-gold':'')+'.png'
}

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
export function lanePicker(dialog,hero,lane,pool,settings,apply,keep=false){
  let selected=lane
  dialog.innerHTML=`<section class="lanePicker">
    <header><h2>Choose lane</h2>
      <label title="Keep this lane when changing heroes"><input type="checkbox" id="keepLane" ${keep?'checked':''}>Keep lane<span> when changing heroes</span></label>
      <button aria-label="Cancel lane selection">×</button></header>
    <div class="laneBody">
      <div class="laneMap">${positions.map(([name,key,x,y])=>
        `<button data-position="${key}" aria-label="${name}" style="left:${x}%;top:${y}%"><img alt=""><span>${name}</span></button>`).join('')}</div>
      <div class="laneChoice"><h3></h3><p></p><div class="laneTeam"></div><div class="laneSpell"></div>
        <button id="applyLane" class="gold">Confirm lane</button></div>
    </div></section>`
  const $=s=>dialog.querySelector(s)
  const buttons=[...dialog.querySelectorAll('[data-position]')]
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
  }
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
    const steps=route(points.at(-1),goal)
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
  // Stage beside the outer tower like the lane bots. The line continues
  // to the structure so the badge still identifies that defense.
  if(!jungle)stops.pop()
  const key=positions.find(([name])=>name===u.hero.lane)[1]
  return {points,stops,key,until:jungle?30:20}
}

export function openingActive(g,guide){
  if(g.time>=guide.until)return false
  const u=g.player,end=guide.points.at(-1)
  if(g.practice||!u.hp||u.lastFight>=0||Math.hypot(u.x-end.x,u.y-end.y)<6)guide.until=0
  return guide.until>0
}

export function openingAvailable(g,guide){
  return openingActive(g,guide)&&!g.input.order
}

export function followOpening(g,guide,attackMove=false){
  if(!openingAvailable(g,guide))return false
  const u=g.player
  let nearest=0,best=Infinity
  for(const [i,p] of guide.points.entries()){
    const d=Math.hypot(p.x-u.x,p.y-u.y)
    if(d<best){best=d;nearest=i}
  }
  // Rejoin ahead of the hero when the player already walked partway.
  // Use normal orders so manual steering, Stop and queue editing work.
  for(const i of guide.stops)if(i>nearest){
    g.order(guide.points[i],null,!!g.input.order,attackMove)
  }
  return !!g.input.order
}

export function laneBadge(u,player){
  const key=positions.find(([name])=>name===u.hero.lane)?.[1]
  if(!key)return ''
  const side=u===player?'':u.team===player.team?'-blue':'-red'
  return `<i class="laneBadge" role="img" title="${u.hero.lane}" aria-label="${u.hero.lane}" style="background-image:url(assets/branch-${key}${side}.png)"></i>`
}
