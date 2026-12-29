import {healingOrder} from './match-clock.js'

export const active=(u,plan,t)=>u.hp&&u.life===plan.life&&u[plan.key]===plan.until&&plan.until>t&&plan.left&&
  (plan.key!=='soulUntil'||u.shield>0&&u.shieldUntil===plan.until)

// Register in queue order. At the HP cap, the first pulse due on a
// shared tick gets credit before the next one spends the remaining space.
export function planRecovery(g,u,key,plan){
  const start=g.time
  const plans=u.healPlans??=[]
  for(let i=plans.length-1;i>=0;i--){
    if(plans[i].key===key||!active(u,plans[i],start))plans.splice(i,1)
  }
  Object.assign(plan,{key,order:healingOrder(g),life:u.life,until:u[key]})
  plans.push(plan)
  return plan
}
