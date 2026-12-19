// Unity size tracks have independent incoming and outgoing tangents.
// Color and opacity interpolate linearly on separate time axes.
function sample(keys,t,channel=1,cubic=false){
  if(t<=keys[0][0])return keys[0][channel]
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i]
    if(t>b[0])continue
    const span=b[0]-a[0],f=(t-a[0])/span
    if(!cubic)return a[channel]+(b[channel]-a[channel])*f
    const c=f*f*(3-2*f)
    return a[1]+(b[1]-a[1])*c+span*f*(1-f)*((1-f)*a[3]-f*b[2])
  }
  return keys.at(-1)[channel]
}

export function particleFrame(layer,age){
  if(!(age>=0&&age<layer.life))return
  const t=age/layer.life
  const alpha=sample(layer.opacity,t)
  if(!alpha)return
  const width=sample(layer.width,t,1,true)
  const height=layer.length?sample(layer.length,t,1,true):width
  const rgb=[1,2,3].map(channel=>Math.round(255*sample(layer.color,t,channel)))
  const frame={width,height,alpha,rgb}
  // The crystal beam has a fixed depth, the Cudgel wave a third size track.
  if(layer.depth!=null)frame.depth=Array.isArray(layer.depth)?sample(layer.depth,t,1,true):layer.depth
  return frame
}
