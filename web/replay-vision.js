import {hasVision,mapVision} from './vision-recording.js'

// Keep the side selection local to this report. A saved match without
// sight decisions can only be inspected with both teams visible.
export function replayVision(root,g,track,clock,change,jump){
  if(!hasVision(track.field))return
  const read=mapVision(track.field,g.heroes)
  const toggle=document.createElement('button')
  toggle.className='trackVision'
  toggle.title='Cycle vision (V)'
  toggle.setAttribute('aria-keyshortcuts','V')
  toggle.innerHTML='<img src="assets/stealth-visible.png" alt=""><b></b>'
  root.querySelector('.trackView').after(toggle)
  const back=document.createElement('button')
  back.className='trackSeen'
  back.hidden=true
  back.innerHTML='<img src="assets/stealth-hidden.png" alt=""><span></span>'
  root.querySelector('.trackStage').append(back)
  let team=null,last
  function label(){
    const name=team==null?'Both':team?'Red':'Blue'
    toggle.lastElementChild.textContent=name
    toggle.dataset.team=team??''
    toggle.setAttribute('aria-label','Vision: '+name+(team==null?' teams':' team'))
  }
  label()
  toggle.onclick=()=>{
    team=team==null?0:team===0?1:null
    label()
    change(team)
    toggle.focus({preventScroll:true})
  }
  back.onclick=()=>{if(last)jump(last.at)}
  return {
    toggle,
    get team(){return team},
    update(frame,time,selected,following){
      if(team!=null){
        const state=read(time,team)
        frame.sight=state.sight
        frame.markers=state.markers
        frame.units=state.units
        frame.scouts=state.scouts
        frame.team=team
        for(const [i,u] of state.heroes.entries()){
          const hero=frame.heroes[i]
          hero.missing=u.missing
          hero.lastSeen=u.lastSeen
          if(!u.missing&&u.hp){hero.x=u.x;hero.y=u.y}
        }
      }
      let point=following?.camera(time)
      if(point&&team!=null&&following.caster!=null&&g.heroes[following.caster].team!==team&&!frame.sight.sees(point))
        point=null
      const focus=frame.heroes[selected]
      last=focus.lastSeen
      const hide=!focus.missing||time>=g.time||!!point
      if(back.hidden!==hide)back.hidden=hide
      if(!back.hidden){
        const name=g.heroes[selected].hero.name
        const text=last?'Last seen '+clock(last.at):'No sighting'
        const label=name+' · '+text
        if(back.getAttribute('aria-label')!==label){
          back.dataset.hero=name
          back.disabled=!last
          back.lastElementChild.textContent=text
          back.title=last?'Jump to the last sighting of '+name:'This team has not seen '+name
          back.setAttribute('aria-label',label)
        }
      }
      return point
    }
  }
}
