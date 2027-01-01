import {flameHits as art} from './assets/flame-hits.js'
import {curveValue,linearValue,particleVariation} from './particle-frame.js'

// Keep impacts stationary at contact. A projectile can land after Angela
// falls, and a defeated target may disappear before the particles do.
export function flameHit(g,v,slot=-1){
  if(g.concealed(v,g.player.team))return
  // Five converging shots still deal five hits. Avoid drawing five
  // superimposed white flashes at the same position on the same tick.
  if(slot===0)for(let i=g.fx.length-1;i>=0;i--){
    const f=g.fx[i]
    if(f.start===g.time&&f.kind==='flameHit'&&f.slot===0&&f.p.x===v.x&&f.p.y===v.y)return
  }
  const duration=slot===0?art.burst.life[1]:art.fire.life[1]
  g.effect('flameHit',v,v,null,duration).slot=slot
}

// Approximate the velocity limiter by halving the excess each 60 Hz
// sample. Its integral is seekable without accumulating frame deltas.
function travel(part,speed,age){
  const drag=-60*Math.log1p(-part.damp)
  return part.limit*age-(speed-part.limit)*Math.expm1(-drag*age)/drag
}

export function flameImpact(f,age,low,reduced,draw){
  if(age<0||age>=f.duration)return
  const seed=f.start*97+f.p.x*13+f.p.y*17
  const height=art.height[f.slot+1]
  function emit(part){
    const count=reduced?1:Math.round(part.count[0]+particleVariation(seed)*(part.count[1]-part.count[0]))
    const colors=low&&f.slot===2?art.beamColor:part.color
    for(let i=0;i<count;i++){
      const rand=k=>particleVariation(seed,1+i*8+k)
      const mix=(pair,k)=>pair[0]+(pair[1]-pair[0])*rand(k)
      const phase=age/mix(part.life,0)
      if(phase>=1)continue
      const t=reduced?.25:phase
      const width=curveValue(part.width,t)*mix(part.size,1)
      const alpha=linearValue(part.opacity,t)*(reduced?.55*(1-phase):1)
      if(!(width>0&&alpha>0))continue
      const rgb=[1,2,3].map(c=>255*linearValue(colors,t,c))
      let x=f.p.x,y=height,z=f.p.y,tile=0
      if(part.tiles){
        tile=Math.floor(curveValue(part.tiles,t)*part.cols*part.rows)
        if(!reduced){
          const angle=2*Math.PI*rand(2),up=rand(3)
          const d=travel(part,mix(part.speed,4),age)
          const radius=part.radius*Math.sqrt(rand(5))+d*Math.sqrt(1-up*up)
          x+=radius*Math.cos(angle)
          y+=d*up
          z+=radius*Math.sin(angle)
        }
      }
      draw(part,x,y,z,width,mix(part.rotation,6),rgb,alpha,tile)
    }
  }
  if(f.slot===0){
    emit(art.star)
    if(low&&!reduced)emit(art.burst)
  }else emit(low?art.low:art.fire)
}
