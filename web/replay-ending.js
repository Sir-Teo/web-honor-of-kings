import {endBanner,endingDuration} from './end-banner.js'

// The recording stops on the deciding tick. Keep the cinematic on its own
// clock so the last sample and the recap's frame stepping stay exact.
export function replayEnding(root,g,sites,watch){
  const stage=root.querySelector('.trackField')
  const lost=1-g.winner,side=lost?'red':'blue'
  const base=sites.find(s=>s.kind==='base'&&s.team===lost)
  const event=g.objectives.findLast(e=>e.time===g.time&&(
    e.name==='Crystal'&&e.team===g.winner||e.name==='Surrender'&&e.team===lost))
  const victory=g.winner===g.player.team
  const message=event?.name==='Surrender'?(victory?'Enemy team':'Your team')+' surrendered · '+event.by:
    event?event.by+' destroyed the '+side+' crystal':(victory?'Blue':'Red')+' team won'
  const panel=document.createElement('div')
  panel.className='trackFinish'
  panel.hidden=true
  panel.innerHTML='<div role="status"><strong></strong><span></span></div><button type="button">Watch finish</button>'
  panel.querySelector('strong').textContent=victory?'Victory':'Defeat'
  panel.querySelector('span').textContent=message
  panel.querySelector('button').onclick=watch
  stage.parentElement.append(panel)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let age,banner
  return {
    event,
    focus:event&&base?{name:message,icon:'assets/map-base-'+side+'.png',
      camera:t=>t>=g.time-4?base:null}:null,
    get age(){return age},
    get active(){return age!=null&&age<endingDuration},
    advance(field,dt){
      if(!event||stage.hidden||reduced.matches||!field?.canFinish()){
        if(age!=null)this.reset()
        return
      }
      if(age==null){
        banner=endBanner(stage,g.winner)
        stage.classList.add('showEnding')
        age=0
      }else age=Math.min(endingDuration,age+dt)
      banner.draw(age)
    },
    reset(){
      age=undefined
      banner?.remove()
      banner=null
      stage.classList.remove('showEnding')
    },
    update(time){
      panel.hidden=time<g.time||this.active
    }
  }
}
