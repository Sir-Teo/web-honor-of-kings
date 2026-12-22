import {particleFrame} from './particle-frame.js'

// The effect clock starts at sword contact. Keep both opening bursts at
// their authored times and fit the delayed fade inside the five-second zone.
export function excaliburFrame(layer,age,reduced=false){
  if(!(age>=0&&age<5))return
  const field=layer.life===5
  if(reduced&&!field)return
  const elapsed=age-layer.delay
  const t=reduced?Math.max(.8,age):field&&age>4?elapsed+(age-4)*layer.delay:elapsed
  const frame=particleFrame(layer,t)
  if(!frame)return
  if(layer.velocity)frame.drop=layer.velocity*t
  if(layer.scroll){
    // The material clip runs on the parent Animator from prefab spawn.
    const {frames,rate}=layer.scroll
    const at=Math.min(frames.length-1,(reduced?1:age)*rate)
    const i=Math.floor(at)
    frame.offset=frames[i][0]+(frames[Math.ceil(at)][0]-frames[i][0])*(at-i)
  }
  return frame
}
