import {Quaternion,Vector3} from './lib/three.module.min.js'
import {towerSmoke as smoke} from './assets/tower-smoke.js'
import {defenseCore} from './defense-origin.js'
import {lastImpact} from './hurt.js'
import {particleBatch} from './particle-batch.js'
import {linearValue,particleVariation} from './particle-frame.js'

const light=[[72,182,255],[255,92,36]],white=[255,229,165]
const smokeSpan=smoke.life[1]+(smoke.limit-1)/smoke.rate
export const towerLanding=.56
const decay=-60*Math.log1p(-smoke.dampen)

// The four yan emitters agree on a 77-degree cone, two random atlas
// rows and a four-particle cap. Approximate Unity's per-step damping
// analytically so paused frames and arbitrary seeks use the same pose.
export function towerPuffs(age,seed,draw){
  if(!(age>=0&&age<smokeSpan))return
  for(let i=0;i<smoke.limit;i++){
    const t=age-i/smoke.rate
    if(t<0)break
    const random=n=>particleVariation(seed+i*13,n)
    const sample=([a,b],n)=>a+(b-a)*random(n)
    const phase=t/sample(smoke.life,0)
    if(phase>=1)continue
    const yaw=(i+random(1))*Math.PI*2/smoke.limit
    const pitch=smoke.cone*Math.PI/180*Math.sqrt(random(2))
    const speed=sample(smoke.speed,3)
    const across=speed*Math.sin(pitch),up=smoke.up+speed*Math.cos(pitch)
    const v=Math.hypot(across,up),limit=sample(smoke.cap,4)
    const distance=(limit*t+(v-limit)*-Math.expm1(-decay*t)/decay)/v
    const radius=smoke.radius+distance*across
    const height=up*distance-.5*9.81*smoke.gravity*t*t
    const rgb=[1,2,3].map(c=>255*linearValue(smoke.color,phase,c))
    draw(Math.cos(yaw)*radius,Math.max(.05,height),Math.sin(yaw)*radius,
      sample(smoke.size,5),sample(smoke.angle,6)+t*sample(smoke.spin,7),
      rgb,linearValue(smoke.opacity,phase),Math.floor(random(8)*4))
  }
}

export function towerEffects(scene,camera,game){
  let clouds,flash,chips,wave
  function attach(name,map){
    if(name==='dust')clouds=particleBatch(scene,'jiantashouji_tongyong',map)
    if(name==='glow')flash=particleBatch(scene,'TowerFlare',map,{additive:true})
    if(name==='shards')chips=particleBatch(scene,'TowerShards',map,{additive:true,capacity:16})
    if(name==='wave')wave=particleBatch(scene,'TowerLanding',map,{additive:true})
  }
  const pos=new Vector3(),q=camera.quaternion
  const flat=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2)
  function plume(d,age,seed,base,scale){
    if(!clouds)return
    towerPuffs(age,seed,(x,y,z,size,angle,rgb,alpha,tile)=>{
      pos.set(d.x+x*scale,base+y,d.y+z*scale)
      clouds.add(pos,q,size*scale,size*scale,angle,rgb,alpha,tile,2,2)
    })
  }
  function fracture(d,age){
    const core=defenseCore(d),tint=light[d.team]
    if(age<.36&&flash){
      const phase=age/.36
      pos.set(core.x,core.height,core.y)
      const size=3+3.6*Math.sqrt(phase)
      flash.add(pos,q,size,size,0,tint,1-phase)
      flash.add(pos,q,size*.56,size*.56,0,white,(1-phase)**2)
    }
    if(chips&&age<.78)for(let i=0;i<14;i++){
      const seed=i+d.x+d.y
      const life=.36+.42*particleVariation(seed)
      if(age>=life)continue
      const yaw=i*2.39996+core.yaw
      const radius=(.1+age*(2+3*particleVariation(seed,1)))
      const y=core.height+age*(4*particleVariation(seed,2)-1)-11*age*age
      if(y<.12)continue
      pos.set(core.x+radius*Math.cos(yaw),y,core.y+radius*Math.sin(yaw))
      const size=.19+.35*particleVariation(seed,3)
      chips.add(pos,q,size,size,yaw+age*8,i%3?tint:white,Math.min(1,4*(1-age/life)),i%4,2,2)
    }
    // Separate the foot of the collapsing column and the final landing.
    plume(d,age-.12,d.x,.35,1.45)
    const impact=age-towerLanding
    plume(d,impact,d.y,.14,1.85)
    if(wave&&impact>=0&&impact<.42){
      const phase=impact/.42,size=2+5.4*(1-(1-phase)**3)
      pos.set(d.x,.13,d.y)
      wave.add(pos,flat,size,size,core.yaw,white,.9*(1-phase)**2)
    }
  }
  function draw(visible,sight,reduced,ending,now=game.time){
    if(!reduced&&ending==null)for(const d of game.defenses){
      if(d.kind!=='tower')continue
      if(d.hp){
        const hit=d.replayHit??lastImpact(d)
        if(!hit||hit.life!==d.life)continue
        const age=now-hit.at
        if(age>=0&&age<smokeSpan&&visible(d)&&sight.sees(d))plume(d,age,hit.at,1.45,1)
      }else{
        // Destruction is public. Do not use the attacker or its position.
        const age=now-d.destroyedAt
        if(age>=0&&age<towerLanding+smokeSpan&&visible(d))fracture(d,age)
      }
    }
    clouds?.finish()
    flash?.finish()
    chips?.finish()
    wave?.finish()
  }
  return {draw,attach}
}
