import {dist} from './kits.js'
import {enemyRanges} from './tower-route.js'
import {inSight} from './vision.js'
import {respawnClock,respawnProgress} from './respawn.js'
import {reviveDelay} from './sanctuary.js'

// Use the saved return point, even if a displacement moved the model.
// Report current vision only. A quiet patch of fog is not a safe landing.
function exposure(g,p,point){
  const defense=enemyRanges(g,p).find(d=>dist(d,point)<=d.range)
  if(defense)return defense.kind==='base'?'Crystal range':defense.kind==='tower'?'Tower range':'Enemy fountain'
  const count=g.heroes.filter(h=>h.hp&&h.team!==p.team&&dist(h,point)<=11&&!g.concealed(h,p.team)).length
  if(count)return count+' visible '+(count===1?'enemy':'enemies')
  if(!inSight(g,point,p.team))return 'In fog'
}

export function respawnReadout(g){
  const p=g.player,t=g.time
  if(p.hp||g.winner!=null||g.replay||g.botPlayer)return
  const left=respawnClock(p,t)
  if(!p.sanctuary)return {kind:'spawn',text:'Respawn in '+left,remaining:respawnProgress(p,t)}
  const hp=Math.min(p.max,p.sanctuary.hp)
  const risk=exposure(g,p,p.sanctuary)
  const detail='+'+hp.toLocaleString('en-US')+' HP'+(risk?' · '+risk:'')
  return {kind:'revive',text:'Reviving here in '+left+'\n'+detail,danger:!!risk,
    remaining:Math.min(1,Math.max(0,(p.deadUntil-t)/reviveDelay))}
}
