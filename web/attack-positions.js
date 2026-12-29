import {stridePositions} from './stride.js'
import {flightPositions} from './wukong.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {meleeRoute,skillMotion} from './support-motion.js'

// Walking is optional. Dashes, vaults and Nimbus are already underway.
// Keep one route for each visible body across windup, flight and splashes.
export function attackPositions(g,u,lead){
  const flight=flightPositions(g,lead&&stridePositions(g,u))
  const routes=new Map()
  function route(e){
    if(!routes.has(e))routes.set(e,strikeDash(e)?at=>strikeDashPoint(g,e,at):meleeRoute(g,e))
    return routes.get(e)
  }
  const point=(e,at)=>at>g.time?route(e)?.(at)??flight(e,at):e
  return {point,route}
}

export function visibleMotion(g,hidden){
  return g.heroes.some(e=>(e.nimbus||strikeDash(e)||skillMotion(e,g.time))&&g.canFocus(e,hidden))
}
