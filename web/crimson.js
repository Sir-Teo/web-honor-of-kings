import {controlDuration} from './boots.js'

// Power of the Red Golem. A second strike renews the slow and adds one
// stack. Repeated hits keep one burn timer, even inside a multi-hit attack.
export const crimsonDamage=(level,monster=false)=>(30+7*(level-1))*(monster?2:1)
export const crimsonSlow=u=>.15*u.chillStacks

export function crimsonHit(u,v,t){
  if(!(u.crimson>t)||!v.hp||v.returning||v.kind==='tower'||v.kind==='base')return
  if(!(v.indomitable>t)){
    v.chillStacks=v.chill>t+1e-8?2:1
    v.chill=t+2*controlDuration(v,t)
  }
  v.burn={owner:u,next:v.burn?.next??t+1,left:2}
}

export function burnTick(g,v){
  const b=v.burn
  while(b&&v.burn===b&&b.next<=g.time+1e-8){
    b.next++
    if(!--b.left)v.burn=null
    g.hurt(b.owner,v,crimsonDamage(b.owner.level,!!v.buff),false,true,false,'Crimson buff')
  }
}
