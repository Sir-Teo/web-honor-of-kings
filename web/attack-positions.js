import {advanceTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'
import {flightPositions} from './wukong.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {meleeRoute,skillMotion} from './support-motion.js'

// Walking is optional. Dashes, vaults and Nimbus are already underway.
// Keep one route for each visible body across windup, flight and splashes.
export function attackPositions(g,u,lead,{observer=g.player,attacker=g.livePlayer??g.player}={}){
  const flight=flightPositions(g,lead&&stridePositions(g,u))
  const routes=new Map()
  function route(e){
    if(!routes.has(e))routes.set(e,strikeDash(e)?at=>strikeDashPoint(g,e,at):meleeRoute(g,e,observer))
    return routes.get(e)
  }
  const point=(e,at)=>at>g.time?route(e)?.(at)??flight(e,at):e
  return {point,route,punch:(e,at)=>punchPosition(g,e,at,point,route,attacker)}
}

export function visibleMotion(g,hidden){
  return g.heroes.some(e=>(e.nimbus||strikeDash(e)||skillMotion(e,g.time))&&g.canFocus(e,hidden))
}

// Devara's fist resolves inside the hero movement pass. Storm and
// Stress moves after all heroes, while Starburn has already moved.
function punchPosition(g,e,at,point,route,attacker){
  // After contact the vault moves in the walk pass, already delayed
  // one tick by the projected route. Do not delay that step twice.
  if(e.sweepDash?.kind==='advance'&&route(e)?.contactAt<at)return point(e,at)
  const later=(strikeDash(e)||e.sweepDash||e.dianMotion)&&g.heroes.indexOf(e)>g.heroes.indexOf(attacker)
  return point(e,e.hammerDash||later?advanceTime(at,-1/tickRate):at)
}
