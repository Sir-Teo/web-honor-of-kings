import {cheerMotion as clip} from './assets/cheer-motion.js'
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
  const image='assets/cheer-sent.png'
  g.scoreMessage={text,image,until:g.time+3}
  rememberMessage(g,text,image)
}
