import flash from './assets/skill-flash.js'
import {linearValue} from './particle-frame.js'

// Fit the shrinking flash to the responsive dock. The ring should cross
// the 78-unit icon near peak intensity, leaving the neighbouring labels clear.
const scale=78/(96*flash.layers[0].size*(1-flash.layers[0].alpha[1][0]))

export function skillFlashes(game,reduced){
  const active=new Map()
  function start(button){
    if(reduced.matches)return
    const track=button.lastElementChild
    const layers=active.get(button)?.layers||flash.layers.map(({image,rgb})=>{
      const el=document.createElement('em')
      el.style.backgroundColor='rgb('+rgb.join(',')+')'
      el.style.maskImage='url(assets/'+image+')'
      return el
    })
    active.set(button,{track,layers,start:game.time})
  }
  function stop(button){
    const cue=active.get(button)
    if(!cue)return
    for(const el of cue.layers)el.remove()
    active.delete(button)
  }
  function paint(){
    for(const [button,cue] of active){
      const {track,layers,start}=cue
      const elapsed=game.time-start
      if(elapsed<0||elapsed>=flash.end||reduced.matches){
        stop(button)
        continue
      }
      if(cue.painted===elapsed)continue
      cue.painted=elapsed
      layers.forEach((el,i)=>{
        const {life,size,alpha}=flash.layers[i]
        const t=Math.min(1,elapsed/life)
        if(el.parentNode!==track)track.append(el)
        el.style.transform='scale('+scale*size*(1-t)+')'
        el.style.opacity=linearValue(alpha,t)
      })
    }
  }
  return {start,stop,paint}
}
