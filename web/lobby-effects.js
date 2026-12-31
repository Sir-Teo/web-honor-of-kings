import {lobbyMotion as clip} from './assets/lobby-motion.js'

const percent=n=>n*100+'%'

// The screen is cropped differently in portrait. Anchor the wind in
// viewport space and vary its speed and parallax across three depths.
export function petalFlight(i){
  const depth=i%3,phase=i*2.399963,fall=40+8*depth
  const frames=[]
  for(let j=0;j<=32;j++){
    const t=j/32,wave=t*10+phase
    const x=t*(30+depth*8)+4*Math.sin(wave)
    const y=t*fall+2*Math.sin(1.7*wave)
    const yaw=phase+4*t+Math.sin(wave)
    const tilt=Math.cos(phase+13*t)
    frames.push({
      transform:`translate(${x}vw,${y}dvh) rotate(${yaw}rad) scaleY(${tilt})`,
      opacity:Math.min(1,t*6,(1-t)*6)*(.47+depth*.21)
    })
  }
  const duration=13000-2400*depth+170*(i%7)
  return {frames,duration,delay:-duration*((i*.618034+.33)%1)}
}

function sky(root,animations){
  const layer=document.createElement('div')
  layer.className='lobbySky'
  layer.setAttribute('aria-hidden','true')
  root.prepend(layer)
  for(let i=0;i<18;i++){
    const petal=document.createElement('i')
    const tile=i*7%16
    Object.assign(petal.style,{
      left:((i*47)%119-29)+'%',top:((i*37)%85-15)+'%',
      backgroundPosition:percent(tile%4/3)+' '+percent((tile>>2)/3)
    })
    layer.append(petal)
    const {frames,duration,delay}=petalFlight(i)
    animations.push(petal.animate(frames,{duration,delay,iterations:Infinity}))
  }
  return layer
}

// Unity samples the clamped texture with u' = sx*u + offset. Invert it
// to place the image inside the mesh rectangle. Negative U mirrors the art.
export function sweepFrames({quad:[x,y,w,h],uv:[sx,sy,oy],sweep}=clip){
  return {
    quad:{left:percent(.5+(x-w/2)/280),top:percent(.5-(y+h/2)/88),width:percent(w/280),height:percent(h/88)},
    image:{width:percent(-1/sx),height:percent(1/sy),top:percent(1-(1-oy)/sy)},
    motion:sweep.map(offset=>'translateX('+percent(offset-1)+') scaleX(-1)')
  }
}

// Move the artwork inside the controls so taps and clicks always land in
// the same place, even if an input arrives on the first frame.
export function lobbyEffects(root,settings){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const sweep=root.querySelector('.launchSweep')
  const animations=[]
  let enabled,air
  function play(selector,keyframes,frames,iterations=1){
    const duration=1000*(frames-1)/clip.rate
    for(const el of root.querySelectorAll(selector)){
      animations.push(el.animate(keyframes,{duration,iterations}))
    }
  }
  function enter(){
    const lift=(values,height)=>values.map(y=>'translateY('+percent((values.at(-1)-y)/height)+')')
    play('header,nav',{opacity:clip.alpha},clip.alpha.length)
    play('.profile span, #settings img',{transform:lift(clip.profile,80)},clip.profile.length)
    play('nav span',{transform:lift(clip.nav,64)},clip.nav.length)
    play('.launch',{opacity:clip.panel},clip.panel.length)
    play('#play',{opacity:clip.start},clip.start.length)
    play('#solo',{opacity:clip.feature},clip.feature.length)
  }
  function clear(){
    for(const anim of animations)anim.cancel()
    animations.length=0
    air?.remove()
    air=null
    sweep.hidden=true
  }
  function sync(){
    const active=settings.quality!=='eco'&&!reduced.matches&&typeof sweep.animate==='function'
    if(enabled===active)return
    if(active){
      if(enabled==null)enter()
      air=sky(root,animations)
      const {quad,image,motion}=sweepFrames()
      Object.assign(sweep.style,quad)
      Object.assign(sweep.firstElementChild.style,image)
      sweep.hidden=false
      play('.launchSweep i',{transform:motion},motion.length,Infinity)
      play('.launchLine',{opacity:clip.glow},clip.glow.length,Infinity)
    }else clear()
    enabled=active
  }
  sync()
  reduced.addEventListener('change',sync)
  return {sync,dispose(){
    reduced.removeEventListener('change',sync)
    clear()
  }}
}
