import {smiteResponse} from './objective-smite.js'
import {objectiveName} from './signals.js'
import {nextPit} from './river.js'
import {floor} from './replay-motion.js'

// The assembly and attack markers are two phases of one instruction.
// Record substitutions and changes of spell state independently of
// the moving marker so a cooldown never restarts its pulse.
export function rallyRecorder(g){
  const rallies=[]
  let source,rally
  function sample(c){
    if(!c.dispatched)return
    if(source!==c){
      source=c
      const b=c.objective
      const pit=c.spawnAt&&b.boss&&nextPit(g,b)
      rally={at:g.time,name:pit?.name??objectiveName(g,b),spawnAt:c.spawnAt,roles:[]}
      rallies.push(rally)
    }
    let lead=-1,guard=-1,smite=null
    for(const [u,life] of c.responders){
      if(u.life!==life||!u.hp||u.recall||u.retreat||u.teleport||g.portal.channel?.u===u)continue
      if(u===c.guard)guard=g.heroes.indexOf(u)
      else{
        lead=g.heroes.indexOf(u)
        if(u===c.smite)smite=smiteResponse(g,u).text
      }
    }
    const rows=rally.roles
    if(rows.at(-3)!==lead||rows.at(-2)!==guard||rows.at(-1)!==smite)
      rows.push(g.time,lead,guard,smite)
    return rallies.length-1
  }
  // Capture the actual last hit before the monster advances to its next
  // life. Do not infer a kill from despawns, resets or a nearby timestamp.
  g.recordObjective=(u,v,cause)=>{
    if(!source||source!==g.call||source.objective!==v||source.life!==v.life||
       source.spawnAt>g.time||g.time>=source.until||v.returning||!v.defeat?.visible)return
    const by=g.heroes.indexOf(u)
    if(by<0||typeof cause!=='string')return
    rally.finish={at:g.time,by,cause,x:v.x,y:v.y}
  }
  return {sample,finish(){
    delete g.recordObjective
    return rallies
  }}
}

function current(track,time){
  const rows=track?.orders
  if(!Array.isArray(rows)||rows.length%2)return
  const c=rows[floor(rows,time,2)+1]
  if(c?.at<=time&&time<c.until&&Number.isInteger(c.rally)&&c.rally>=0)return c
}

export function rallyAt(track,time){
  const c=current(track,time)
  if(!c)return
  const rally=track.rallies?.[c.rally],rows=rally?.roles
  if(!Array.isArray(rows)||rows.length%4||typeof rally.name!=='string'||!(rally.at<=time))return
  const i=floor(rows,time,4)
  if(i<0)return
  const index=n=>Number.isInteger(n)&&n>=0&&n<10?n:-1
  const lead=index(rows[i+1]),guard=index(rows[i+2])
  const smite=lead>=0&&typeof rows[i+3]==='string'?rows[i+3]:null
  return {rally,lead,guard,smite,gather:c.type==='gather'}
}

export function rallyEvent(track,event,heroes){
  if(!Number.isInteger(event.rally)||event.rally<0)return
  const rally=track.rallies?.[event.rally]
  if(!rally||typeof rally.name!=='string'||!Number.isFinite(rally.at)||rally.at>event.at)return
  const result=rally.finish
  const finish=result&&Number.isFinite(result.at)&&result.at>=rally.at&&
    Number.isInteger(result.by)&&heroes[result.by]&&typeof result.cause==='string'?result:null
  function camera(time){
    const c=current(track,time)
    if(c?.rally===event.rally){
      const p=c.points
      if(!Array.isArray(p)||p.length%3)return
      const i=floor(p,time,3)
      if(i>=0&&Number.isFinite(p[i+1])&&Number.isFinite(p[i+2]))return {x:p[i+1],y:p[i+2]}
    }else if(finish&&time>=finish.at&&time<finish.at+2&&Number.isFinite(finish.x)&&Number.isFinite(finish.y))
      return {x:finish.x,y:finish.y}
  }
  return {rally,finish,camera,icon:'assets/radio-objectives.png'}
}
