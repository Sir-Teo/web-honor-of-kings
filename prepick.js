import {heroes,draftPool} from './heroes.js'
import {positions} from './lane-info.js'

const lanes=positions.map(([lane])=>lane)

export function lanePreferences(saved){
  const starters={}
  for(const h of heroes)if(saved?.starters?.[h.lane]===h.id)starters[h.lane]=h.id
  const fill=saved?.fill===true
  const order=saved?.order
  const valid=!fill&&Array.isArray(order)&&order.length===2&&order[0]!==order[1]&&order.every(l=>lanes.includes(l))
  return {starters,fill,order:valid?[...order]:[]}
}

export function toggleLane(plan,lane){
  if(!lanes.includes(lane))return
  plan.fill=false
  const index=plan.order.indexOf(lane)
  if(index>=0)plan.order.splice(index,1)
  else plan.order.splice(1,1,lane)
}

export function firstPick(plan,lane,current,favorites){
  const options=heroes.filter(h=>h.lane===lane)
  return options.find(h=>h.id===plan.starters[lane])||
    options.find(h=>h===current)||options.find(h=>favorites.includes(h.id))||options[0]
}

// In a local match, let one bot claim its best lane first. Fill takes the
// remaining slot after four different roles have been claimed. Keep the
// same shuffled pool for the draft, bot edits and actual battle.
export function prepareDraft(current,settings,pool){
  const plan=lanePreferences(settings.prepick)
  if(!plan.fill&&!plan.order.length)return
  pool??=draftPool()
  const [main,backup]=plan.order
  const lane=plan.fill?[...new Set(pool.map(h=>h.lane))].at(-1):
    pool[0].lane===main?backup:main
  const pick=firstPick(plan,lane,current,settings.favorites)
  return {pick,pool,fixedLane:lane}
}
