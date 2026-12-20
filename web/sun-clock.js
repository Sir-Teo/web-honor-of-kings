import {particleFrame,curveValue} from './particle-frame.js'

// The frame curve runs backwards through a 2x2 sheet. Only three cells
// contain digits. Follow the authored transitions, including the held key.
export function bombDigit(layer,age,reduced=false){
  const frame=particleFrame(layer,age)
  if(!frame)return
  const cell=Math.floor(curveValue(layer.frames,age/layer.life)*layer.rows*layer.columns)
  return {digit:cell+1,u:cell%layer.columns,v:Math.floor(cell/layer.columns),
    scale:reduced?1:Math.min(1.65,frame.width*2),alpha:reduced?1:frame.alpha}
}

export function fluxHand(data,age,enemy,low){
  const layer=data[(enemy?'enemyFlux':'fluxClock')+(low?'Low':'')]
  if(age<0||age>=2)return
  const frame=particleFrame(layer,age)
  if(frame)return {angle:layer.angle+age*layer.speed,alpha:frame.alpha,rgb:frame.rgb}
}

// Radii are relative to the damaging area. The cast indicator underneath
// stays at full radius even during the entry animation and the last pulse.
export function clockParts(data,age,field,low,enemy,reduced,draw){
  const face=field?data.dial:data.timer
  if(age<0||age>=face.life)return
  function add(key,layer,scale,height,rotation){
    const elapsed=age-layer.delay
    // Keep the time encoded by both hands. Hold decorative rotation and
    // remove the bright pulses near detonation when motion is reduced.
    const frame=particleFrame(layer,reduced?.5*layer.life:elapsed)
    if(!frame)return
    const yaw=rotation??-(layer.angle||0)-(reduced?0:elapsed)*(layer.speed||0)
    const rgb=enemy?[255,79,56]:frame.rgb
    draw(key,scale*frame.width,height,yaw,frame.alpha,rgb)
  }
  add(field?'dial':'timer',face,1/(.21*face.width.at(-1)[1]),.14)
  if(!field)return
  const {hour,minute}=low?data.low:data.standard
  add('minute',minute,1/6,.18,-minute.angle-age*minute.speed)
  add('hour',hour,1/6,.19,-hour.angle-age*hour.speed)
  if(enemy)add('warning',data.warning,1/(10*.498),.13,0)
  if(low)return
  add('rim',data.rim,1/(6*.802),.12,0)
  add('band',data.band,1/6,.15)
  if(!reduced)add('tip',data.tip,1/6,.21,-minute.angle-age*minute.speed)
}

// Reserve the same space through the whole pulse so the health bar does
// not jump when the number changes. A bomb takes priority over a rewind.
export function overheadTimer(u,t,width){
  const bomb=u.bomb?.until>t
  if(!bomb&&!(u.flux?.until>t))return
  const size=Math.max(20,Math.min(30,width*.29))
  return {bomb,size,height:Math.ceil(size*(bomb?1.52:1))+2,
    age:bomb?3-(u.bomb.until-t):2-(u.flux.until-t)}
}

export function drawTimer(ctx,assets,timer,x,top,reduced){
  const {digits,face,needle,back,clocks,enemy,low}=assets
  const {bomb,size,age,height}=timer
  const frame=bomb?bombDigit(clocks.digits,age,reduced):fluxHand(clocks,age,enemy,low)
  if(!frame)return
  ctx.save()
  ctx.translate(Math.round(x),Math.round(top+height/2))
  ctx.shadowColor='#081026'
  ctx.shadowBlur=3
  if(bomb){
    const w=size*frame.scale
    ctx.globalAlpha=Math.min(1,frame.alpha*1.45)
    ctx.drawImage(digits,frame.u*64,frame.v*64,64,64,-w/2,-w/2,w,w)
  }else{
    ctx.globalAlpha=frame.alpha
    ctx.drawImage(back,-size*.62,-size*.62,size*1.24,size*1.24)
    ctx.drawImage(face,-size/2,-size/2,size,size)
    ctx.shadowBlur=0
    ctx.rotate(frame.angle)
    ctx.globalCompositeOperation='lighter'
    ctx.drawImage(needle,-size/2,-size/2,size,size)
  }
  ctx.restore()
}
