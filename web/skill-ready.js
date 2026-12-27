import {stamp,particleTravel} from './ui-particles.js'
import cue from './assets/skill-ready.js'
import {particleAngle,particleFrame,curveValue,linearValue} from './particle-frame.js'

// The prefab emits from a sphere. Sample evenly across it and project
// onto the button. Use fixed samples so pause, seek and redraw agree.
const sparks=cue.sparks
const tile=128/sparks.tiles
const crops=[[0,0,128],[128,0,128],[0,128,128],
  [128+sparks.cell%sparks.tiles*tile,128+Math.floor(sparks.cell/sparks.tiles)*tile,tile]]
const between=([a,b],f)=>a+(b-a)*f
const sample=i=>(i*.61803398875)%1
function scatter(i){
  const azimuth=i*2.39996323
  const z=(2*i+1)/sparks.count-1,r=Math.sqrt(1-z*z)
  const speed=between(sparks.speed,sample(i+1))
  return {
    x:Math.cos(azimuth)*r,y:Math.sin(azimuth)*r,speed,
    life:between(sparks.life,sample(i+5)),size:between(sparks.size,sample(i+7)),
    angle:between(sparks.angle,sample(i+2)),spin:between(sparks.spin,sample(i+4)),
    gradient:sparks.gradients[i%2]
  }
}

const particles=Array.from({length:sparks.count},(_,i)=>scatter(i))
function sparkAt(p,age){
  if(age<0||age>=p.life)return
  const t=age/p.life
  const radius=particleTravel(sparks,p.speed,age,cue.rate)
  const width=curveValue(sparks.width,t)*p.size
  return {x:p.x*radius,y:p.y*radius,width,angle:p.angle+p.spin*age,
    alpha:sparks.opacityScale*linearValue(p.gradient.opacity,t),
    rgb:[1,2,3].map(c=>Math.round(255*linearValue(p.gradient.color,t,c)))}
}

// Cache the small numeric tracks. No bitmaps, canvas or texture fetches
// are needed in Low graphics or reduced-motion matches.
const frames=[]
export function readyFrame(index){
  if(index<0||index>=cue.stop)return
  if(frames[index])return frames[index]
  const age=index/cue.rate
  const parts=[]
  for(const [cell,layer] of [cue.glow,cue.rim,cue.ring].entries()){
    const part=particleFrame(layer,age)
    if(part)parts.push({...part,cell,alpha:part.alpha*layer.opacityScale,angle:layer.spin?particleAngle(layer,age):0,
      x:0,y:0,count:layer.count})
  }
  for(const p of particles){
    const part=sparkAt(p,age-sparks.delay)
    if(part)parts.push({...part,cell:3,count:1})
  }
  frames[index]=parts
  return parts
}

function surface(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=252
  canvas.className='skillReady'
  canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')
  // 84 prefab units across. The 30-unit rim meets the 78-unit skill face.
  ctx.setTransform(3,0,0,3,126,126)
  ctx.globalCompositeOperation='lighter'
  return ctx
}

export function skillReady(game,reduced){
  const slots=new Map()
  let image,draw
  return (button,end,mode,remainder,lowMana=false)=>{
    const now=game.time,cooling=end>now+1e-8
    let slot=slots.get(button)
    if(!cooling&&slot?.end==null&&slot?.start==null&&!slot?.waiting)return
    const enabled=!reduced.matches&&game.settings.quality!=='eco'
    if(!slot){
      if(!enabled)return
      slot={track:button.lastElementChild,end:null,start:null,frame:-1}
      slots.set(button,slot)
    }
    if(cooling&&enabled&&!image){
      image=new Image()
      image.src='assets/skill-ready.png'
    }
    // A cooldown can finish before mana recovers. Start the full
    // effect on the first affordable frame, even after a refund. A
    // later mana spend stops the glow without arming a second burst.
    const available=!cooling&&!mode&&enabled&&game.player.hp
    if(!available||lowMana)slot.start=null
    else if(slot.end!=null||slot.waiting){
      slot.start=slot.end===end?end:now
      slot.frame=-1
    }
    slot.waiting=!!(available&&lowMana&&(slot.end!=null||slot.waiting))
    slot.end=cooling&&enabled?end:null
    if(slot.start!=null){
      const frame=Math.floor((now-slot.start+remainder)*cue.rate+1e-6)
      const parts=readyFrame(frame)
      if(parts){
        if(!image?.naturalWidth)return
        draw??=stamp(image,crops)
        const ctx=slot.ctx??=surface()
        if(ctx.canvas.parentNode!==slot.track)slot.track.append(ctx.canvas)
        if(frame===slot.frame)return
        slot.frame=frame
        ctx.clearRect(-42,-42,84,84)
        for(const part of parts)draw(ctx,part)
        return
      }
      slot.start=null
    }
    if(slot.frame!==-1){
      slot.ctx.canvas.remove()
      slot.frame=-1
    }
  }
}
