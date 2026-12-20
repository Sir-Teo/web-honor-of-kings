import {mvp} from './awards.js'
import {art} from './heroes.js'
import {wealth} from './equipment.js'
import {mvpStage} from './mvp-stage.js'
import {mvpCrest} from './mvp-crest.js'

export function mvpStats(g,u){
  const total=g.heroes.reduce((sum,p)=>sum+(p.team===u.team?p.damage:0),0)
  const share=(n,d)=>d>0?(Math.min(n/d,1)*100).toFixed(1)+'%':'—'
  return [
    ['Hero damage',Math.floor(u.damage).toLocaleString('en-US')],
    ['Damage share',share(u.damage,total)],
    ['Participation',share(u.kills+u.assists,g.score[u.team])],
    ['Gold',wealth(u).toLocaleString('en-US')]
  ]
}

export function showMvp(g,firstTeam,done){
  const settings=g.settings||{}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const brief=!!done&&settings.mvpPlayback==='brief'
  const length=brief?1900:4300
  const picks=[0,1].map(side=>mvp(g.heroes.filter(u=>u.team===side)))
  const dialog=document.createElement('dialog')
  dialog.className='mvpView'
  dialog.setAttribute('aria-label','Match MVP')
  dialog.innerHTML=`<div class="mvpScene" aria-hidden="true"></div>
    <div class="mvpSummary" aria-live="polite">
      <div class="mvpCrest" role="img" aria-label="MVP"></div>
      <div class="mvpIdentity"><small></small><h2></h2></div>
      <div class="mvpKda"></div>
      <dl></dl>
    </div>
    <footer>
      <button class="swapMvp" aria-keyshortcuts="ArrowLeft ArrowRight" title="Switch MVP (← / →)"></button>
      <button class="mvpNext gold" autofocus>${done?'Continue':'Back'} ›</button>
    </footer>`
  document.body.append(dialog)
  dialog.showModal()
  const find=s=>dialog.querySelector(s)
  const stage=mvpStage(find('.mvpScene'),settings,reduced)
  const sigil=find('.mvpCrest'),swap=find('.swapMvp'),next=find('.mvpNext')
  let team,crest,timer,raf,started,lastFrame
  function close(){
    if(!dialog.open)return
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    stage.dispose()
    crest?.dispose()
    dialog.close()
    dialog.remove()
    done?.()
  }
  function draw(now){
    if(!dialog.open)return
    const t=Math.max(0,now-started)/1000
    if(!reduced)raf=requestAnimationFrame(draw)
    if(now-lastFrame<32)return
    lastFrame=now
    stage.frame(t)
    if(crest){
      const alpha=crest.draw(reduced||brief?crest.duration+t:t)
      dialog.style.setProperty('--mvp-text',alpha)
    }
  }
  function select(side){
    const u=picks[side],other=picks[1-side]
    team=side
    dialog.dataset.side=team?'red':'blue'
    dialog.dataset.hero=u.hero.id
    find('.mvpIdentity small').textContent=(side===g.winner?'Victory':'Defeat')+' · '+u.hero.lane
    find('h2').textContent=u.hero.name
    find('.mvpKda').innerHTML=[['kill','Kills',u.kills],['death','Deaths',u.deaths],['assist','Assists',u.assists]]
      .map(([key,label,value])=>`<span><img src="assets/score-${key}.png" alt="${label}">${value}</span>`).join('')
    find('dl').innerHTML=mvpStats(g,u).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')
    swap.innerHTML=`<img src="${art(other.hero)}" alt=""><span>${team?'Blue':'Red'} team MVP<small>${other.hero.name} ›</small></span>`
    if(!crest)sigil.innerHTML=`<img src="assets/award-${team===g.winner?'victory':'defeat'}.png" alt="">`
    started=performance.now()
    lastFrame=-Infinity
    stage.show(u.hero,brief).catch(console.warn)
    cancelAnimationFrame(raf)
    draw(started)
  }
  function change(){
    clearTimeout(timer)
    select(1-team)
  }
  swap.onclick=change
  next.onclick=close
  next.focus({preventScroll:true})
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      if(!e.repeat)change()
    }
  }
  select(firstTeam)
  mvpCrest().then(model=>{
    if(!dialog.open){model.dispose();return}
    crest=model
    crest.draw(reduced||brief?crest.duration:(performance.now()-started)/1000)
    sigil.replaceChildren(crest.canvas)
  }).catch(console.warn)
  if(done)timer=setTimeout(close,length)
}
