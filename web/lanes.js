import {teamFor,art} from './heroes.js'
import {spellFor} from './loadouts.js'
import {commonSkills} from './common.js'

export const positions=[
  ['Clash Lane','clash',12,23,'Hold the upper lane and contest the Teleportation Sprite.'],
  ['Jungle','jungle',30,43,'Start at the Azure Golem. Camps spawn at 0:30.'],
  ['Mid Lane','mid',50,50,'Clear the middle wave and rotate to the river.'],
  ['Roaming','roam',57,72,'Join your Farm Lane ally and help nearby teammates.'],
  ['Farm Lane','farm',83,83,'Farm the lower lane and contest the Fire Falcon.']
]
export function assigned(hero,lane){
  return lane!==hero.lane&&positions.some(([name])=>name===lane)?{...hero,lane}:hero
}
export function lanePicker(dialog,hero,lane,pool,settings,apply){
  let selected=lane
  dialog.innerHTML=`<section class="lanePicker">
    <header><h2>Choose lane</h2><button aria-label="Cancel lane selection">×</button></header>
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
  $('#applyLane').onclick=()=>{dialog.close();apply(selected)}
  preview(positions.findIndex(([name])=>name===selected))
  dialog.showModal()
  $('button[aria-pressed=true]').focus({preventScroll:true})
}
