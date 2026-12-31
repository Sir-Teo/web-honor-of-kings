import * as T from './lib/three.module.min.js'
import {particleBatch} from './particle-batch.js'
import {particleFrame,particleVariation} from './particle-frame.js'
import {volleyRelease,volleySpeed,volleyDue,volleyAngle,burstAngle,scatterRelease,
  forwardArrow,radialArrow} from './garuda-motion.js'

const arrowLife=forwardArrow.distance/volleySpeed
const radialLife=radialArrow.distance/radialArrow.speed

// The two stripped controllers retain several trail alpha channels.
// Use the longest fade on the arrow and the emitter gradient on the strip.
export function arrowAlpha(track,age){
  const frame=Math.max(0,age*track.rate),i=Math.floor(frame)
  if(i>=track.frames.length-1)return 0
  const a=track.frames[i][0]
  return a+(track.frames[i+1][0]-a)*(frame-i)
}

export async function barrageLayers(parent,data,low){
  const stage=!parent.isScene
  const loader=new T.TextureLoader()
  const load=k=>loader.loadAsync('assets/garuda-'+k+'.png')
  const [arrow,ribbon,flash]=await Promise.all([load('arrow'),!low&&load('trail'),!stage&&load('hit')])
  const trail=ribbon&&particleBatch(parent,'tuowei_03_02',ribbon,{capacity:128})
  const heads=particleBatch(parent,'guangjian_01',arrow,{capacity:96})
  const hits=flash&&particleBatch(parent,'BaoDian01',flash,{additive:true,depthTest:false})
  // Group both normal-blend batches before the light pass on Canvas.
  if(trail)trail.mesh.renderOrder=-1
  if(hits)hits.mesh.renderOrder=2
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),stage?-1.03:-Math.PI/2)
  const center=new T.Vector3()
  const white=g=>[255*g,255*g,255*g]
  const colors={flight:white(data.flight.gain),burst:white(data.burst.gain)}
  function head(x,y,z,dx,dz,age,scatter,scale=1){
    const key=scatter?'burst':'flight',track=data[key]
    const alpha=arrowAlpha(track,age*(track.frames.length-1)/track.rate/(scatter?radialLife:arrowLife))
    if(!alpha)return
    // The art points along U. Place its luminous tip at the leading
    // edge of the trajectory rather than drawing through an interceptor.
    center.set(x-dx*track.offset*scale,y,z-dz*track.offset*scale)
    heads.add(center,rotation,track.length*scale,track.width*scale,-Math.atan2(dz,dx),colors[key],alpha)
  }

  // Use the authored 300 ms lifetime, including the detached section
  // after impact. Sample a fixed gradient once for all arrows.
  const layer=data.trail
  const stops=trail&&Array.from({length:17},(_,i)=>{
    const t=i/16
    const {width,rgb,alpha}=particleFrame(layer,Math.min(.999999,t)*layer.life,true)
    const [r,g,b]=rgb.map(v=>v*layer.gain/255)
    return {u:t,half:width*.5,r,g,b,alpha}
  })
  const points=[{},{}],test={x:0,y:0}
  function tail(x,y,z,dx,dz,length,age,scale=1,sight){
    if(!trail||age>=layer.life||length<=0)return
    const total=layer.life*volleySpeed*scale
    const from=age/layer.life,to=Math.min(1,from+length/total)
    let last,i=0,t=from
    while(true){
      const n=Math.min(15,Math.floor(t*16)),a=stops[n],b=stops[n+1],f=t*16-n
      const p=points[i++%2],d=(t-from)*total
      p.x=x-dx*d;p.y=y;p.z=z-dz*d
      p.half=(a.half+(b.half-a.half)*f)*(stage?.65:1)
      p.u=t
      p.r=a.r+(b.r-a.r)*f;p.g=a.g+(b.g-a.g)*f;p.b=a.b+(b.b-a.b)*f
      p.alpha=a.alpha+(b.alpha-a.alpha)*f
      test.x=p.x;test.y=p.z
      if(sight&&!sight(test))break
      if(last)trail.strip(last,p,dz,-dx)
      last=p
      if(t>=to)break
      t=Math.min(to,(n+1)/16)
    }
  }
  function impact(p,age,camera,start=0){
    const frame=particleFrame(data.hit,age)
    if(!frame)return
    const {width,alpha,rgb}=frame
    const [min,max]=data.hit.rotation
    const angle=min+(max-min)*particleVariation(start*97+p.x*13+p.y*17)
    center.set(p.x,1.5,p.y)
    hits.add(center,camera.quaternion,width,width,angle,rgb,alpha*data.hit.gain)
  }
  function preview(t,recast,reduced){
    if(recast){
      for(let i=0;i<recast.arrows;i++){
        const age=t-scatterRelease(i,recast.arrows)
        if(age<0||age>=radialLife)continue
        const r=.44+age/radialLife*1.9
        const a=burstAngle(i,recast.arrows),dx=Math.cos(a),dz=Math.sin(a)
        head(r*dx,1.46,r*dz,dx,dz,age,true,.29)
      }
      return
    }
    const scale=2.7/forwardArrow.distance
    const first=volleyDue(t-arrowLife-(trail&&!reduced?layer.life:0))
    for(let j=first,last=volleyDue(t);j<last;j++){
      const age=Math.max(0,t-volleyRelease(j)),angle=volleyAngle(j),dx=-Math.sin(angle),dz=Math.cos(angle)
      const length=Math.min(age,arrowLife)*volleySpeed*scale
      const x=dx*length,y=1.42-length*.15,z=.43+dz*length
      if(!reduced)tail(x,y,z,dx,dz,length,Math.max(0,age-arrowLife),scale)
      if(age<arrowLife)head(x,y,z,dx,dz,age,false,.49)
    }
  }
  function finish(){
    heads.finish()
    if(trail)trail.finish()
    if(hits)hits.finish()
  }
  return {head,tail,impact,preview,finish}
}
