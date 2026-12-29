import {timerLayers as layers,timerTracks as tracks} from './assets/charge-timers.js'
import {lubanActions} from './assets/luban-actions.js'
import {devaraActions} from './assets/devara-actions.js'
import {stormSearches,stormDuration,stormInterval} from './qiao-timing.js'
import {hymnDuration,hymnInterval} from './song-timing.js'
import {chargeLevel} from './ying-timing.js'

// The simulation decides whether a track is active. Interpolate only the
// length of the strip between ticks. All of these clocks survive replay seeks.
export function castTimer(u,t,now=t){
  if(!u.hp)return
  let track,end,duration
  switch(u.hero?.id){
    case 538:{
      if(u.chargingAt==null||u.stun>t||u.silence>t||u.fearUntil>t)return
      track=tracks.cloud
      end=u.chargingAt+track.duration/1000
      break
    }
    case 112:{
      const m=u.swingMotion
      if(m?.strafe==null||m.step!=null||u.action!==m.action||m.start!==u.attackAt||
         u.recall>t||u.teleport||u.stun>t||u.moonUntil>t)return
      // The last release includes the attack rate at launch. The next
      // attack deadline can carry a fractional tick from an earlier shot.
      track=tracks.strafe
      duration=(m.contact-m.start)*track.duration/lubanActions.strafe.releases.at(-1)
      end=m.start+duration
      break
    }
    case 110:
      if(!u.volley||t+1e-8<u.volley.start+tracks.volley.at/1000)return
      track=tracks.volley;end=u.volley.end
      break
    case 537:
      if(u.rising>t+1e-8){track=tracks.rise;end=u.rising}
      else{
        track=tracks.legacy;end=u.legacyUntil
        // The timer outlasts the transformation by 100 ms.
        duration=Math.min(track.duration,devaraActions.echo.legacy)/1000
      }
      break
    case 106:track=tracks.storm;end=u.meteorUntil;break
    case 184:track=tracks.hymn;end=u.songEnd;break
    case 167:track=tracks.shroud;end=u.shroud;break
    case 129:track=tracks.fury;end=u.fury;break
    default:return
  }
  duration??=track.duration/1000
  if(!(end>t+1e-8&&end-t<=duration+1e-8))return
  if(track.mode===1){
    const full=chargeLevel(u,t)>=1-1e-8
    return {track,fill:full?1:chargeLevel(u,Math.max(t,now)),full}
  }
  const timer={track,fill:Math.max(0,Math.min(1,(end-Math.max(t,now))/duration))}
  // The opening pulse starts the bar. Interior ticks belong to the
  // simulation clock even when rendering between steps or seeking.
  const interval=track===tracks.hymn?hymnInterval:track===tracks.storm?stormInterval:0
  if(interval)timer.remaining=Math.max(0,Math.ceil((end-t-1e-8)/interval)-1)
  return timer
}

// Build each sliced sprite once at the prefab's pixel size. Draw a single
// image per layer at match scale so fractional pixels never split the seams.
function sliced(image,[sx,sy,sw,sh],{width,height,sliceX:x,sliceY:y}){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d')
  // The gold frame's two caps meet exactly. Extend their inner edge.
  const cols=[[0,x,0,x],[x,Math.max(1,sw-2*x),x,width-2*x],[sw-x,x,width-x,x]]
  const rows=[[0,y,0,y],[y,sh-2*y,y,height-2*y],[sh-y,y,height-y,y]]
  for(const [u,w,left,dw] of cols)for(const [v,h,top,dh] of rows)
    ctx.drawImage(image,sx+u,sy+v,w,h,left,top,dw,dh)
  return canvas
}

export function timerPainter(image,rects){
  const frames=new Map()
  for(const layer of Object.values(layers))if(layer.sliceX)
    frames.set(layer,sliced(image,rects[layer.sprite],layer))
  return (ctx,{track,fill,full,top,remaining},k,fired)=>{
    const frame=full?layers.litFrame:layers.frame
    const layer=track.mode===1?(full?layers.litCharge:layers.charge):
      track.mode===3?layers.channel:layers.duration
    const left=(186-layer.width)*k/2
    const y=top+(frame.height-layer.height)*k/2
    ctx.drawImage(frames.get(frame),(186-frame.width)*k/2,top,frame.width*k,frame.height*k)
    if(fill>0){
      const [sx,sy,w,h]=rects[layer.sprite]
      ctx.drawImage(image,sx,sy,w*fill,h,left,y,layer.width*k*fill,layer.height*k)
    }
    if(track===tracks.storm)drawStormSearches(ctx,left,y,k,remaining)
    if(track===tracks.hymn)drawHymnPulses(ctx,left,y,k,remaining)
    if(track===tracks.strafe&&fired!=null)drawRounds(ctx,left,y,k,fired)
    if(track.mode===1){
      const tip=full?layers.litDivider:layers.divider
      ctx.drawImage(frames.get(tip),left+(layer.width*fill-tip.width/2)*k,top,tip.width*k,tip.height*k)
    }
  }
}

// The opening search starts the strip. Each interior notch represents
// another search, even if the storm finds no target on that tick.
export function drawStormSearches(ctx,left,y,k,remaining){
  drawIntervals(ctx,left,y,k,remaining,stormSearches,stormInterval/stormDuration)
}

export function drawHymnPulses(ctx,left,y,k,remaining){
  drawIntervals(ctx,left,y,k,remaining,hymnDuration/hymnInterval,hymnInterval/hymnDuration)
}

function drawIntervals(ctx,left,y,k,remaining,count,step){
  const {width,height}=layers.duration
  const h=Math.max(4,Math.round(height*k))
  for(let i=1;i<count;i++){
    const x=Math.round(left+width*k*(1-i*step))
    const leftToPick=count-i
    ctx.fillStyle=leftToPick===remaining?'#ffe389':leftToPick<remaining?'#331c42':'#566477'
    ctx.fillRect(x,Math.round(y),leftToPick===remaining?2:1,h)
  }
}

// The channel drains from the right. Both the animation and shot
// times scale by the same attack rate, so the marks stay in place.
const rounds=lubanActions.strafe.releases.map(ms=>1-ms/tracks.strafe.duration)
export function drawRounds(ctx,left,y,k,fired){
  const {width,height}=layers.channel
  const h=Math.max(4,Math.round(height*k))
  for(let i=0;i<rounds.length;i++){
    const x=Math.round(left+rounds[i]*width*k)
    ctx.fillStyle='#091a2e'
    ctx.fillRect(x-2,Math.round(y),4,h)
    ctx.fillStyle=i<fired?'#566477':'#ffda63'
    ctx.fillRect(x-1,Math.round(y),2,h)
  }
}

// Keep the full width of the glowing tip inside the reserved rectangle.
export const timerHalfWidth=(layers.litCharge.width+layers.litDivider.width)/2
export const timerHeight=layers.frame.height
