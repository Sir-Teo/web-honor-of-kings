import {particleFrame} from './particle-frame.js'

// The standard prefab animates the parent pivot at 60 Hz. Its child
// particles spin independently. Low has a single combined mesh.
function pivotScale(keys,frame){
  for(let i=1;i<keys.length;i++){
    const [to,b]=keys[i]
    if(frame>to)continue
    const [from,a]=keys[i-1]
    return a+(b-a)*(frame-from)/(to-from)
  }
  return keys.at(-1)[1]
}

export function whirlFrame(data,age,reduced=false){
  const shield=particleFrame(data.shield,age)
  if(!shield)return
  const trail=particleFrame(data.trail,age)
  const time=reduced?0:age
  const scale=!data.pivots||reduced?1:pivotScale(data.scale,age*data.rate)
  const yaw=data.pivots?data.turn*time:-data.shield.speed*time
  const radius=(data.radius||0)*scale
  if(reduced)shield.alpha*=Math.min(1,age*10,(data.shield.life-age)*10)
  return {
    shields:(data.pivots||[0]).map(offset=>{
      const heading=yaw+offset
      return {x:radius*Math.sin(heading),z:radius*Math.cos(heading),yaw:heading,
        spin:data.pivots?data.shield.speed*time:0,size:scale*shield.width,opacity:shield.alpha}
    }),
    trail:trail&&{...trail,yaw:data.trail.yaw+data.trail.speed*time,height:data.trail.height-data.height}
  }
}
