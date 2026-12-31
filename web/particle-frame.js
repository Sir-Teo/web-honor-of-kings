// Unity size tracks have independent incoming and outgoing tangents.
// Color and opacity interpolate linearly on separate time axes.
function sample(keys,t,channel=1,cubic=false){
  if(t<=keys[0][0])return keys[0][channel]
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i]
    if(t>b[0])continue
    const span=b[0]-a[0],f=(t-a[0])/span
    if(!cubic)return a[channel]+(b[channel]-a[channel])*f
    // A null tangent represents Unity's infinite slope (constant segment).
    if(a[3]===null||b[2]===null)return t<b[0]?a[1]:b[1]
    const c=f*f*(3-2*f)
    return a[1]+(b[1]-a[1])*c+span*f*(1-f)*((1-f)*a[3]-f*b[2])
  }
  return keys.at(-1)[channel]
}

export const linearValue=(keys,t,channel=1)=>sample(keys,t,channel)
export const curveValue=(keys,t)=>sample(keys,t,1,true)

// Independent of frame rate, replay seeks and combat rolls.
export function particleVariation(seed,index=0){
  const phase=Math.sin(seed*37.71+index*17.31)*43758.5453
  return phase-Math.floor(phase)
}

export function particleFrame(layer,age,includeTransparent=false){
  if(!(age>=0&&age<layer.life))return
  const t=age/layer.life
  const alpha=sample(layer.opacity,t)
  if(!alpha&&!includeTransparent)return
  const width=curveValue(layer.width,t)
  const height=layer.length?curveValue(layer.length,t):width
  const rgb=[1,2,3].map(channel=>Math.round(255*sample(layer.color,t,channel)))
  const frame={width,height,alpha,rgb}
  // The crystal beam has a fixed depth, the Cudgel wave a third size track.
  if(layer.depth!=null)frame.depth=Array.isArray(layer.depth)?curveValue(layer.depth,t):layer.depth
  return frame
}

// Integrate each cubic Hermite segment of angular velocity directly. The
// last trail key ends just before 1, so hold its value for the final span.
export function particleAngle(layer,age,keys=layer.spin){
  const t=Math.min(1,Math.max(0,age/layer.life))
  let angle=layer.angle
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i],span=b[0]-a[0]
    const f=Math.min(1,(t-a[0])/span),p=f*f,q=p*f,r=q*f
    // Infinite tangents hold the left angular speed up to the next key.
    const sum=a[3]===null||b[2]===null?a[1]*f:
      a[1]*(f-q+r/2)+b[1]*(q-r/2)+span*(a[3]*(p/2-2*q/3+r/4)+b[2]*(r/4-q/3))
    angle+=sum*span*layer.life
    if(t<=b[0])return angle
  }
  const last=keys.at(-1)
  return angle+last[1]*(t-last[0])*layer.life
}
