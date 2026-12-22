import {cheerMotion as clip} from './assets/cheer-motion.js'
import {openingMotion as opening} from './assets/cheer-opening.js'
import {particleFrame} from './particle-frame.js'
import {art} from './heroes.js'
import {rememberMessage} from './team-messages.js'

export function cheerPanel(){
  return `<div class="cheerTeam" aria-hidden="true">
    <div class="cheerRow">
      <img class="cheerBanner" src="assets/cheer-banner.png" alt="">
      <i></i><i></i>
      <div class="cheerFaces"></div>
      <img class="cheerFist" src="assets/cheer-fist.png" alt="">
    </div>
  </div>`
}

export const cheerControl=`<div class="cheerAction">
  <button class="cheerButton" aria-label="Cheer for your team" aria-keyshortcuts="J"
    title="Cheer for your team (J)" aria-pressed="false">
    <img alt="" src="assets/cheer-send.png">
    <strong>Cheer <kbd>J</kbd></strong>
  </button>
  <output aria-live="polite">0 / 5</output>
</div>`

function celebrate(row,play){
  row.classList.add('full')
  const {banner,lines,tint,burst,fist,rate}=clip
  play(row.querySelector('.cheerBanner'),{opacity:banner},banner.length)
  // The sprite occupies 248 UI units. Keep all transforms relative to it
  // so a phone rotation can resize the running animation in place.
  row.querySelectorAll('i').forEach((node,i)=>{
    node.style.backgroundColor='rgb('+tint.join(',')+')'
    const frames=lines[i].map(([x,w,h,opacity])=>({
      opacity,transform:`translateX(${100*x/248}%) scale(${w/248},${h/54})`
    }))
    play(node,frames,frames.length)
  })
  const frames=Array.from({length:burst+rate*fist.life+1},(_,i)=>{
    const f=particleFrame(fist,(i-burst)/rate)
    return {opacity:f?.alpha||0,transform:'scale('+(f?f.width/36:0)+')'}
  })
  play(row.querySelector('.cheerFist'),frames,frames.length)
}

// Local bot cheers follow loading progress. No timers or network requests
// gate entry, even when the field is already cached or Canvas streams later.
export function loadingCheers(screen,g,play){
  const button=screen.querySelector('.cheerButton')
  if(!button)return
  const row=screen.querySelector('.cheerRow')
  const output=screen.querySelector('.cheerAction output')
  const allies=g.heroes.filter(u=>u.team===g.player.team&&u!==g.player)
  let count=0,bots=0,sent=false,closed=false
  function add(u){
    const portrait=new Image()
    portrait.src=art(u.hero)
    portrait.alt=''
    portrait.title=u.hero.name
    portrait.style.left=100*clip.slots[count]/212+'%'
    row.querySelector('.cheerFaces').append(portrait)
    play(portrait,{opacity:clip.opacity},clip.opacity.length)
    output.textContent=++count+' / 5'
    row.classList.add('active')
    if(count===5)celebrate(row,play)
  }
  function cheer(){
    if(sent||closed)return
    sent=true
    button.setAttribute('aria-pressed','true')
    button.setAttribute('aria-disabled','true')
    button.querySelector('img').src='assets/cheer-sent.png'
    button.querySelector('strong').textContent='Sent'
    add(g.player)
  }
  button.onclick=cheer
  return {
    cheer,
    progress(percent){
      if(closed)return
      while(bots<allies.length&&percent>=15+20*bots)add(allies[bots++])
    },
    dispose(){
      closed=true
      button.disabled=true
      button.onclick=null
    },
    get complete(){return count===5&&sent}
  }
}

export function openingCheer(g){
  const text='All five cheered! Glory belongs to the team.'
  const image='assets/cheer-punch.png'
  g.scoreMessage={text,image,cheeredAt:g.time,until:g.time+(opening.opacity.length-1)/opening.rate}
  rememberMessage(g,text,image)
}

// The mesh and glow live outside the CanvasGroup that fades the banner.
export function updateCheer(node,g,reduced){
  const start=g.scoreMessage?.cheeredAt
  if(node.hidden||start==null){
    if(node.classList.contains('openingCheer')){
      node.classList.remove('openingCheer')
      for(const key of ['band','fist','fistPose','glow','glowPose'])node.style.removeProperty('--'+key)
    }
    return false
  }
  const {opacity,fist,rate,burst,glow}=opening
  const frame=Math.floor((g.time-start)*rate+1e-7)
  const steady=reduced.matches||g.settings.quality==='eco'
  const pose=!steady&&fist[frame]
  const flash=!steady&&particleFrame(glow,(frame-burst)/rate)
  node.classList.add('openingCheer')
  node.style.setProperty('--band',steady?1:opacity[frame]??0)
  node.style.setProperty('--fist',pose?pose[3]:0)
  if(pose){
    const [y,w,h]=pose
    node.style.setProperty('--fistPose',`translateY(${-y/24}em) scale(${w/80},${h/80})`)
  }
  node.style.setProperty('--glow',flash?flash.alpha:0)
  if(flash)node.style.setProperty('--glowPose',
    `translate(${glow.x/24}em,${-glow.y/24}em) scale(${flash.width*glow.sx/80},${flash.height*glow.sy/80})`)
  return true
}
