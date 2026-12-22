import {recastMode} from './recast.js'

// Stable objects let the HUD change text and images only when a skill
// changes form. A free cast and Legacy can be active at the same time.
const followUps={
  circle:{mode:'circle',label:'Spin',action:'spin',name:'Roaring Sun · Spin',icon:'assets/skills/538-2-circle.png',
    tags:['Spin','Burn'],description:'Cancel the return dash and strike in a circle. The ground burns for 3s.'},
  sweep:{mode:'sweep',label:'Sweep',name:'Roaring Sun · Sweep',icon:'assets/skills/538-2-sweep.png',
    tags:['Sweep','Burn'],description:'Aim a 120° sweep that leaves fire for 3s. Release during the return to attack on landing.'},
  burst:{mode:'burst',label:'Burst',action:'scatter the arrows',name:'Wings of Judgment · Burst',
    tags:['Burst','Fear','Attack reduction'],description:'Scatter the remaining arrows in 12 directions. Nearby enemies flee briefly and lose physical attack from equipment for 2s.'},
  stop:{mode:'stop',label:'Stop',action:'stop the beam',name:'Stop Blazing Brilliance',
    tags:['End beam'],description:'End the beam to move again. You keep control immunity while the shield lasts.'}
}

const thunder=[0,1].map(i=>{
  const icon='assets/skills/537-'+i+'-legacy.png'
  return {legacy:{icon,legacy:true},free:{mode:'free'},both:{mode:'free',legacy:true,icon}}
})

export function alternateIcons(id){
  if(id===538)return [followUps.circle.icon,followUps.sweep.icon]
  if(id===537)return thunder.map(f=>f.legacy.icon)
  return []
}

export function skillForm(p,i,t){
  const mode=recastMode(p,i,t)
  if(p.hero.id===537&&i<2){
    const forms=thunder[i]
    if(p.legacyUntil>t)return mode?forms.both:forms.legacy
    if(mode)return forms.free
  }
  if(mode)return followUps[mode]
}

export function skillTitle(hero,i,form){
  const name=hero.skills[i][0]
  return form?.name??(form?.legacy?name+' · Legacy':name)
}

// The team sees the ongoing beam. Only Angela's own control says Stop.
export function reportTitle(hero,i,form){
  return form?.mode==='stop'?hero.skills[i][0]:skillTitle(hero,i,form)
}
