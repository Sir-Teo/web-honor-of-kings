import {art} from './heroes.js'
import {items,indexOf,quote} from './equipment.js'

// Base recommendations on the public lineup, equipped items and damage
// already taken by this player. No target positions or hidden cast clocks.
const magic=h=>h.role==='Mage'||h.role==='Support'||h.id===537
const sustain=new Map([[184,0],[118,1],[129,1],[193,0]])
const control=new Map([[109,1],[152,1],[142,1],[114,1],[184,1],[169,2]])
const sum=(u,key)=>u.bag.reduce((n,i)=>n+(items[i].stats[key]||0),0)
const number=n=>Math.floor(n).toLocaleString('en-US')

export function keyEquipment(g){
  if(!g||g.practice)return []
  const p=g.player,h=p.hero,caster=magic(h),tank=h.role==='Tank',ranged=h.range>4
  const enemies=g.heroes.filter(u=>u.team!==p.team)
  const results=[]
  function add(id,enemy,reason){
    const i=indexOf(id)
    results.push({i,hero:enemy.hero,reason})
  }
  const taken=(u,type)=>u.damageTo?.[h.id]?.[type]||0
  const best=score=>enemies.reduce((a,b)=>score(b)>(a?score(a):0)?b:a,null)
  const healer=best(u=>sustain.has(u.hero.id)?(u.hero.id===184?3:2):
    sum(u,'drain')>=20||sum(u,'vamp')>=20?1:0)
  if(healer){
    const source=healer.hero.skills[sustain.get(healer.hero.id)]?.[0]||'Lifesteal'
    add(tank?1331:caster?12211:11210,healer,source+' · Cut healing by 35%')
  }
  const mage=best(u=>taken(u,1)||(magic(u.hero)?1:0))
  if(mage){
    const amount=taken(mage,1)
    add(tank||caster?1335:1125,mage,amount>=1?number(amount)+' magic damage to you':'Magic damage')
  }
  const attacker=best(u=>taken(u,0)||(u.hero.role==='Marksman'?2:magic(u.hero)?0:1))
  if(attacker){
    const amount=taken(attacker,0)
    add(1333,attacker,amount>=1?number(amount)+' physical damage to you':'Slow attackers on hit')
  }
  const stopper=enemies.find(u=>control.has(u.hero.id))
  if(stopper)add(1422,stopper,stopper.hero.skills[control.get(stopper.hero.id)][0]+' · Shorten control')
  const protection=caster?'resist':'armor'
  const wall=best(u=>sum(u,protection)||(u.hero.role==='Tank'?1:0))
  if(wall&&!tank&&h.id!==123){
    const amount=sum(wall,protection)
    const stat=caster?'magic defense':'armor'
    add(caster?1231:ranged?1155:1131,wall,amount?'+'+amount+' '+stat+' from gear':'Pierce '+stat)
  }
  const bulky=best(u=>sum(u,'health'))
  if(bulky&&!tank&&!caster&&sum(bulky,'health')>=1000)
    add(1126,bulky,'+'+number(sum(bulky,'health'))+' HP from gear')
  if(caster){
    const assassin=enemies.find(u=>u.hero.role==='Assassin')
    if(assassin)add(1239,assassin,'Avoid burst with 1.5s immunity')
  }
  return results
}

export function keyRows(p,rows){
  return rows.map(({i,hero,reason})=>{
    const item=items[i],deal=quote(p,i)
    const held=p.bag.includes(i),ordered=p.preorder===item.id
    const price=held?'Owned':deal.swap?'Free switch':deal.swapWait?'Switch in '+Math.ceil(deal.swapWait)+'s':deal.cost+' gold'
    return `<button data-look="${i}" aria-pressed="false" class="${held?'held':''} ${ordered?'ordered':''}">
      <span class="gearImage"><img src="${item.icon}" alt=""></span>
      <span class="counterGear">${item.name}<b${!held&&deal.swapWait?' data-switch="'+i+'"':''}>${price}</b></span>
      <span class="matchThreat"><img src="${art(hero)}" alt=""><span>${hero.name}<small>${reason}</small></span></span>
    </button>`
  }).join('')
}
