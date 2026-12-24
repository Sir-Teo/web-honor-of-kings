import {art} from './heroes.js'
import {secondsLeft} from './match-clock.js'

export function rallyRole(state,i){
  if(!state)return
  const {lead,guard,smite,gather,rally}=state
  if(i===guard)return {icon:'guard',text:'Guarding '+rally.name}
  if(i!==lead)return
  const icon=smite?smite==='Smite · Ready'?'smite':'cooldown':gather?'gather':'attack'
  const text=(gather?'Assembling at ':'Attacking ')+rally.name+(smite?' · '+smite:'')
  return {icon,text}
}

// Keep this strip anchored when the viewer scrubs out of the call.
// Selecting a portrait or another event releases the objective camera.
export function rallyReview(root,g,clock,seek,release){
  const bar=document.createElement('div')
  bar.className='trackRally'
  bar.hidden=true
  bar.setAttribute('role','group')
  bar.setAttribute('aria-label','Objective review')
  bar.innerHTML=`<img alt=""><div><strong></strong><small></small></div>
    <button type="button" title="Jump to the original call">Start</button>
    <button type="button" title="Jump to the finishing hit">Finish</button>
    <button type="button" aria-label="Exit objective review" title="Exit objective review">×</button>`
  root.querySelector('.trackTools').before(bar)
  const icon=bar.firstElementChild,title=bar.querySelector('strong'),detail=bar.querySelector('small')
  const [start,end,close]=bar.querySelectorAll('button')
  let current
  start.onclick=()=>seek(current.rally.at)
  end.onclick=()=>seek(current.finish.at)
  close.onclick=release
  return (event,state,time)=>{
    if(!event?.rally){
      if(current){
        current=null
        root.classList.remove('rallyView')
        bar.hidden=true
      }
      return
    }
    const {rally,finish}=event
    if(current!==event){
      current=event
      bar.hidden=false
      root.classList.add('rallyView')
      end.hidden=!finish
      start.title='Jump to the call at '+clock(rally.at)
      if(finish)end.title='Jump to the finish at '+clock(finish.at)
    }
    let status,summary,image='assets/radio-objectives.png'
    if(finish&&time>=finish.at){
      const u=g.heroes[finish.by]
      status=u.team===g.player.team?'Secured':'Lost'
      summary=u.hero.name+' · '+finish.cause
      image=art(u.hero)
    }else if(state?.rally===rally){
      const remaining=secondsLeft(rally.spawnAt,time)
      status=state.gather?(remaining?'Assemble · '+remaining+'s':'Assemble'):'Attack'
      const names=[]
      if(state.lead>=0){
        names.push(g.heroes[state.lead].hero.name)
        if(state.smite)names.push(state.smite)
      }
      if(state.guard>=0)names.push('Guard · '+g.heroes[state.guard].hero.name)
      summary=names.join(' · ')||'No allies available'
      image='assets/signal-'+(state.gather?'gather':'attack')+'.png'
    }else{
      status=time<rally.at?'Before call':'Call ended'
      summary='Team call at '+clock(rally.at)
    }
    if(icon.getAttribute('src')!==image)icon.src=image
    const text=rally.name+' · '+status
    if(title.textContent!==text)title.title=title.textContent=text
    if(detail.textContent!==summary)detail.title=detail.textContent=summary
  }
}
