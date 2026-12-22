import flash from './assets/skill-flash.js'

function opacity(keys,t){
  for(let i=1;i<keys.length;i++){
    const [end,b]=keys[i]
    if(t>end)continue
    const [start,a]=keys[i-1]
    return a+(b-a)*(t-start)/(end-start)
  }
  return 0
}

// Fit the shrinking flash to the responsive dock. The ring should cross
// the 78-unit icon near peak intensity, leaving the neighbouring labels clear.
const scale=78/(96*flash.layers[0].size*(1-flash.layers[0].alpha[1][0]))

export function skillFlashes(game,buttons){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const active=new Map()
  game.onCooldown=slot=>{
    if(reduced.matches)return
    const track=buttons[slot].lastElementChild
    const layers=active.get(slot)?.layers||flash.layers.map(({image,rgb})=>{
      const el=document.createElement('em')
      el.style.backgroundColor='rgb('+rgb.join(',')+')'
      el.style.maskImage='url(assets/'+image+')'
      return el
    })
    active.set(slot,{track,layers,start:game.time})
  }
  return ()=>{
    for(const [slot,{track,layers,start}] of active){
      const elapsed=game.time-start
      if(elapsed<0||elapsed>=flash.end||reduced.matches){
        for(const el of layers)el.remove()
        active.delete(slot)
        continue
      }
      layers.forEach((el,i)=>{
        const {life,size,alpha}=flash.layers[i]
        const t=Math.min(1,elapsed/life)
        if(el.parentNode!==track)track.append(el)
        el.style.transform='scale('+scale*size*(1-t)+')'
        el.style.opacity=opacity(alpha,t)
      })
    }
  }
}
