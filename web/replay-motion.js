// Last key at or before the playhead, including after backwards seeks.
export function floor(keys,time,stride=1){
  let lo=-1,hi=keys.length/stride
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(keys[mid*stride]<=time)lo=mid
    else hi=mid
  }
  return lo*stride
}

export function move(u,{times,points,blinks},time,travel=u.replayTravel){
  const i=floor(times,time),p=i*4,q=p+4
  const x=points[p],y=points[p+1]
  const span=times[i+1]-times[i]
  let f=0
  if(span>0&&u.hp&&!blinks?.includes(times[i+1])){
    const distance=Math.hypot(points[q]-x,points[q+1]-y)/256
    // Blink, portal and respawn are instantaneous.
    if(travel||distance<=Math.min(3.5,span*23))f=(time-times[i])/span
  }
  const lerp=j=>f?points[p+j]+(points[q+j]-points[p+j])*f:points[p+j]
  u.x=lerp(0)/256;u.y=lerp(1)/256
  if(!u.face)return
  const yaw=(points[p+2]<<16>>16)*Math.PI/32767
  u.face.x=Math.sin(yaw);u.face.y=Math.cos(yaw)
  u.runYaw=u.moving?yaw:undefined
  u.runDistance=lerp(3)/128
}
