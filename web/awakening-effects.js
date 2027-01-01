import * as T from './lib/three.module.min.js'
import {awakeningArt} from './assets/awakening.js'
import {particleBatch} from './particle-batch.js'
import {curveValue,linearValue,particleVariation} from './particle-frame.js'

// The first burst and the regular emission at 100 ms overlap. Seed each
// birth separately so replay seeks preserve its lifetime, spread and tint.
export function strikeBatches(scene,camera,line,map){
  const column=particleBatch(scene,'Storm strike',line,{additive:true})
  const sparks=particleBatch(scene,'Storm forks',map,{additive:true,depthTest:false})
  const point=new T.Vector3(),upright=new T.Quaternion(),vertical=new T.Vector3(0,1,0)
  const {fork,bolt}=awakeningArt
  const delays=fork.delays.slice()
  for(let i=1;i<fork.rate;i++)delays.push(i/fork.rate)
  function add(batch,part,t,width,angle,tint,alpha){
    const {start,columns,rows,frames,stretch,color,opacity}=part
    const tile=Math.floor((start+curveValue(frames,t))%1*columns*rows)
    const rgb=tint.map((c,k)=>255*c*linearValue(color,t,k+1))
    batch.add(point,upright,width*Math.abs(stretch),width,angle,rgb,alpha*linearValue(opacity,t),tile,columns,rows)
  }
  function draw(f,age,target,reduced){
    if(age<0||age>=f.duration)return
    // Stretched billboards run along the U axis of the six-frame sheet.
    upright.setFromAxisAngle(vertical,Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]))
    const t=age/bolt.life[1]
    if(t<1){
      const frame=reduced?.18:t
      const width=curveValue(bolt.width,frame)
      const y=f.height+bolt.y+bolt.speed*age
      point.set(f.p.x,y-width*bolt.stretch/2,f.p.y)
      add(column,bolt,frame,width,Math.PI/2,[1,1,1],reduced?1-t:1)
    }
    if(reduced)return
    const seed=f.start+f.p.x*3+f.p.y
    for(let i=0;i<delays.length;i++){
      const elapsed=age-delays[i]
      if(elapsed<0||elapsed>=fork.life[1])continue
      const pick=k=>particleVariation(seed,i*5+k)
      const phase=elapsed/T.MathUtils.lerp(...fork.life,pick(0))
      if(phase>=1)continue
      const width=curveValue(fork.width,phase)*T.MathUtils.lerp(...fork.size,pick(1))
      const length=width*Math.abs(fork.stretch)
      const angle=Math.PI/2+T.MathUtils.degToRad(fork.spread)*(2*pick(2)-1)
      const [r,g,b,a]=fork.tint[0].map((c,k)=>T.MathUtils.lerp(c,fork.tint[1][k],pick(3)))
      const p=delays[i]?target:f.p
      point.set(p.x,f.height+fork.y,p.y)
      point.addScaledVector(vertical,Math.sin(angle)*(length/2+fork.speed*elapsed))
      const dx=Math.cos(angle)*length/2
      point.x+=dx*camera.matrixWorld.elements[0]
      point.z+=dx*camera.matrixWorld.elements[2]
      add(sparks,fork,phase,width,angle+(pick(4)<.5?0:Math.PI),[r,g,b],a)
    }
  }
  return {draw,finish(){column.finish();sparks.finish()}}
}
