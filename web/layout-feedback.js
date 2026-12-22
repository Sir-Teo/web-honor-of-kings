import {layoutArt,swapBurst} from './assets/layout-art.js'
import {particleFrame,curveValue,linearValue} from './particle-frame.js'
import {particleTravel,stamp} from './ui-particles.js'

const layers=swapBurst.layers
const sparks=layers[3],rate=60
const mix=(a,b,t)=>a+(b-a)*t
const sample=i=>(i*.61803398875)%1

// Draw deterministic samples from the prefab's cone and random tracks.
// The two exchanged buttons share a frame, including the star pattern.
function star(i){
  const dir=i*2.39996323
  const r=Math.sin(sparks.cone*Math.PI/180)*Math.sqrt((i+.5)/sparks.count)
  const pick=([a,b],offset)=>mix(a,b,sample(i+offset))
  return {x:r*Math.cos(dir),y:r*Math.sin(dir),life:pick(sparks.life,3),
    spin:pick(sparks.spin,5),angle:dir,speed:pick(sparks.speed,1),size:pick(sparks.size,8),
    curve:sample(i+4),tint:sparks.tint[0].map((a,j)=>mix(a,sparks.tint[1][j],sample(i+6)))}
}

const stars=Array.from({length:sparks.count},(_,i)=>star(i))
export function swapFrame(age){
  const parts=[]
  if(age<0||age>=sparks.life[1])return parts
  for(let cell=0;cell<3;cell++){
    const layer=layers[cell],part=particleFrame(layer,age)
    if(part)parts.push({...part,cell,angle:layer.spin*age,x:0,y:0,alpha:part.alpha*Math.min(1,layer.gain),count:Math.max(1,layer.gain)})
  }
  for(const p of stars){
    if(age>=p.life)continue
    const t=age/p.life
    const radius=particleTravel(sparks,p.speed,age,rate)
    const width=p.size*mix(curveValue(sparks.width[0],t),curveValue(sparks.width[1],t),p.curve)
    const rgb=p.tint.map((v,i)=>Math.round(v*255*linearValue(sparks.color,t,i+1)))
    parts.push({cell:3,x:p.x*radius,y:p.y*radius,width,angle:p.angle+p.spin*age,alpha:sparks.gain,rgb,count:1})
  }
  return parts
}

function surface(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  canvas.className='layoutBurst'
  canvas.setAttribute('aria-hidden','true')
  return canvas.getContext('2d')
}

export function swapFeedback(settings){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let image,first,second,draw,raf,start,last
  if(settings.quality!=='eco'&&!reduced.matches){
    image=new Image()
    image.src='assets/layout-burst.png'
  }
  function stop(){
    cancelAnimationFrame(raf)
    first?.canvas.remove()
    second?.canvas.remove()
  }
  function tick(now){
    if(reduced.matches||!first.canvas.isConnected)return stop()
    const frame=Math.max(0,Math.floor((now-start)*rate/1000))
    if(frame!==last){
      last=frame
      const parts=swapFrame(frame/rate)
      if(!parts.length)return stop()
      first.clearRect(-64,-64,128,128)
      for(const part of parts)draw(first,part)
      second.drawImage(first.canvas,0,0)
    }
    raf=requestAnimationFrame(tick)
  }
  function play(a,b){
    if(!image?.naturalWidth||reduced.matches)return
    stop()
    if(!first){
      first=surface()
      second=surface()
      const scale=128*swapBurst.scale/layoutArt.lower.size
      first.setTransform(scale,0,0,scale,128,128)
      first.globalCompositeOperation='lighter'
      second.globalCompositeOperation='copy'
      draw=stamp(image,layers.map(layer=>layer.crop))
    }
    a.append(first.canvas)
    b.append(second.canvas)
    start=performance.now()
    last=-1
    tick(start)
  }
  return {play,stop}
}
