import {banMotion} from './assets/ban-motion.js'
import {art} from './heroes.js'

const {board,reveal}=banMotion
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const scale=values=>values.map(([x,y])=>`scale(${x},${y})`)
const duration=(values,rate)=>(values.length-1)*1000/rate

export function boardIntro(root){
  if(reduced()||!root.animate)return
  const move=(el,values,span)=>{
    el.animate({transform:values.map(v=>`translateX(${100*(v-values.at(-1))/span}%)`)},
      {duration:duration(values,board.rate)})
  }
  const arena=root.querySelector('.bpArena')
  arena.animate({opacity:board.alpha},{duration:duration(board.alpha,board.rate)})
  // The source panels are 368 units wide. Slide the content inside stationary
  // seats so a player can tap a slot immediately, even on a narrow screen.
  for(const [i,values] of [board.left,board.right].entries()){
    const side=arena.querySelector('[data-side="'+i+'"]')
    if(side.offsetWidth>arena.offsetWidth*.4)continue
    for(const el of side.querySelectorAll('.bpSlotContent'))move(el,values,368)
  }
}

export function boardHeading(root){
  if(reduced()||!root.animate)return
  const timer=root.querySelector('#bpTurn')
  const lift=values=>values.map(y=>`translateY(${(values.at(-1)-y)/64*100}%)`)
  const heading=root.querySelector('.bpBar div')
  heading.animate({transform:lift(board.tips),opacity:board.title},{duration:duration(board.tips,board.rate)})
  if(!timer.hidden)timer.animate({transform:lift(board.timer)},{duration:duration(board.timer,board.rate)})
}

// Show the six confirmed bans while the pick clock is stopped. Do not
// replace the underlying cards, their order, or the user's scroll position.
export function banDisplay(arena,bans,first,done){
  if(reduced()||!arena.animate)return null
  const panel=document.createElement('button')
  panel.className='banRecap'
  const names=side=>bans[side].map(h=>h.name).join(', ')
  panel.setAttribute('aria-label',`Enemy bans include ${names(1)}. Allied bans include ${names(0)}. Continue to picks`)
  panel.innerHTML='<span class="banRows">'+[1,0].map(side=>{
    const color=side===first?'blue':'red'
    return `<span class="banRow" data-color="${color}">
      <strong>${side?'Enemy bans':'Allied bans'}</strong>
      <span class="banFaces">${bans[side].map(h=>`<span class="banFace">
        <span><img src="${art(h)}" alt=""><img src="assets/bp-lock-${color}.png" alt=""></span>
        ${h.name}
      </span>`).join('')}</span>
    </span>`
  }).join('')+'</span>'
  const center=arena.querySelector('.bpCenter')
  center.inert=true
  arena.append(panel)
  const pending=[]
  const enter=duration(reveal.show,reveal.rate)
  // One second to read the names between the two APK clips.
  const exit=enter+1000
  const end=exit+duration(reveal.hide,reveal.rate)
  function play(el,frames,delay=0,fill='none'){
    const time=duration(Object.values(frames)[0],reveal.rate)
    const anim=el.animate(frames,{duration:time,delay,fill})
    pending.push(anim)
    return anim
  }
  const grid=center.querySelector('#bpGrid'),tabs=center.querySelector('nav')
  // Continue from the closed pose until the second clip takes over.
  const openAt=end-duration(reveal.open.grid,reveal.rate)
  play(grid,{opacity:reveal.close.grid,transform:scale(reveal.close.scale)},0,'forwards')
  play(tabs,{opacity:reveal.close.tabs},0,'forwards')
  play(grid,{opacity:reveal.open.grid,transform:scale(reveal.open.scale)},openAt)
  play(tabs,{opacity:reveal.open.tabs},openAt)
  play(panel,{opacity:reveal.show})
  for(const title of panel.querySelectorAll('strong'))
    play(title,{opacity:reveal.titleOpacity,transform:scale(reveal.title)})
  panel.querySelectorAll('.banFace').forEach((face,i)=>{
    play(face,{opacity:reveal.opacity[i%3],transform:scale(i%3===1?reveal.middle:reveal.outer)})
  })
  play(panel.firstElementChild,{transform:scale(reveal.shrink)},exit)
  play(panel,{opacity:reveal.hide},exit).onfinish=()=>done()
  panel.onclick=()=>done()
  return ()=>{
    for(const a of pending){a.onfinish=null;a.cancel()}
    center.inert=false
    panel.remove()
  }
}
