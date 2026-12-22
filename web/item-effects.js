import {restore,dist} from './kits.js'

export const activeCooldown=75
const scale=u=>1+(u.level-1)/14
export const tempestStacks=(u,t)=>u.tempestUntil>t?u.tempestCount:0
export const gainTempest=count=>Math.min(5,count+1)
export const tempestBonus=(u,t,count=tempestStacks(u,t))=>.02*count

export function traceless(u,t){
  const lost=(u.recentLoss||[]).reduce((n,hit)=>hit.at>t-3?n+hit.amount:n,0)
  u.traceUntil=t+(u.hero.range>4?2.5:1.25)
  u.traceRegen=130*scale(u)+.06*lost
  u.traceBreak=0
}

export function breakStealth(u,t){
  if(u.traceUntil>t&&!u.traceBreak)u.traceBreak=t+.5
}

export function traceTick(g,u,dt){
  const end=Math.min(u.traceUntil,u.traceBreak||Infinity)
  const step=Math.min(end,g.time)-(g.time-dt)
  if(step>0)restore(g,u,step*u.traceRegen,null,false)
  if(g.time>=end)u.traceUntil=0
}

export function damageTaken(g,v,u,amount,cause){
  const t=g.time
  if(v.weapons?.has(1161)){
    v.recentLoss=(v.recentLoss||[]).filter(hit=>hit.at>t-3)
    v.recentLoss.push({at:t,amount})
  }
  if(v.counterUntil>t&&cause!=='Countersiege'&&u.hp&&u.kind!=='tower'&&u.kind!=='base'){
    const reflected=.35*amount*Math.max(.5,1-dist(u,v)/20)
    // Finish the original hit and defeat bookkeeping before reflecting it.
    g.later(u,0,()=>{if(u.hp)g.hurt(v,u,reflected,false,true,true,'Countersiege')})
  }
}

function firstlight(g,u){
  const t=g.time
  const ally=g.heroes.filter(a=>a!==u&&a.hp&&a.team===u.team&&dist(a,u)<=8)
    .sort((a,b)=>a.hp/a.max-b.hp/b.max||dist(a,u)-dist(b,u))[0]
  const shield=(250*scale(u)+.04*u.max)*(ally?1:1.5)
  for(const a of ally?[u,ally]:[u]){
    if(a.lightUntil>t&&a.lightShield>shield)continue
    a.lightShield=shield;a.lightUntil=t+3;a.lightSource=u
  }
  u.lightReady=t+(u.hero.range>4?12.5:10)
}

export function dragonDamage(u,v,t){
  if(!u.defenseItems?.has(1534))return 0
  const farm=v.kind==='minion'||v.buff
  if(!farm&&!v.hero&&v.kind!=='tower')return 0
  if((farm?u.blowReady:u.divinePowerReady)>t)return 0
  return u.max*(farm?.07:.035)*(u.hero.range>4?.5:1)
}

export const frostbiteDamage=(u,t)=>u.weapons?.has(1128)&&!(u.frostbiteReady>t)?135*scale(u)+.45*(u.bonus.attack||0):0

export function gearHit(g,u,v,cause){
  const t=g.time
  if(cause!=='Basic attack'&&!u.hero.skills.some(([name])=>name===cause))return
  if(u.defenseItems?.has(1353)&&v.hero&&!(u.lightReady>t))firstlight(g,u)
  const dragon=dragonDamage(u,v,t)
  if(dragon&&v.hp){
    const farm=v.kind==='minion'||v.buff,life=v.life
    u[farm?'blowReady':'divinePowerReady']=t+2
    g.later(u,0,()=>{
      if(!v.hp||v.life!==life)return
      const hp=v.hp
      g.hurt(u,v,dragon,false,false,true,farm?'Devastating Blow':'Divine Power')
      if(farm&&u.hp)restore(g,u,(hp-v.hp)*.5)
    })
  }
  if(v.kind==='tower'||v.kind==='base')return
  if(u.weapons?.has(1159)){
    u.tempestCount=gainTempest(tempestStacks(u,t))
    u.tempestUntil=t+2.5
  }
  if(u.weapons?.has(1128)&&v.hp){
    if(!(v.indomitable>t)){
      v.freezeCount=v.freezeSlow>t?2:1
      v.freezeRate=.05*scale(u)*v.freezeCount
      v.freezeSlow=t+1.5
    }
    if(!(u.frostbiteReady>t)){
      const damage=frostbiteDamage(u,t),life=v.life
      u.frostbiteReady=t+3
      g.later(u,0,()=>{if(v.hp&&v.life===life)g.hurt(u,v,damage,false,false,true,'Frostbite')})
    }
  }
}
