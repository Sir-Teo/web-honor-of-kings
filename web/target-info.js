import {infoPanel} from './assets/battle-info.js'
import {healthSegments} from './health.js'
import {attacker} from './recap.js'
import {campName} from './jungle.js'
import {actorIcon} from './objective-banners.js'
import {art} from './heroes.js'
import {basePower} from './strikes.js'
import {defense} from './mitigation.js'
import {labelText} from './hud-text.js'

const {layers,stats,statY,fontSize}=infoPanel
const panelWidth=Math.ceil(layers.portrait[0]+layers.portrait[2])
const labels={attack:'Physical attack',armor:'Physical defense',magic:'Magic attack',resist:'Magic defense'}

// Find a free horizontal interval at the top of the screen. A candidate
// row starts at the safe inset or immediately below an existing control.
// Run only when HUD measurements change, never on combat ticks.
export function topSlot(safe,obstacles,width,height,preferred,inset=3,{gap=3,depth=.32}={}){
  const rows=[safe.top+inset]
  const limit=safe.top+(safe.bottom-safe.top)*depth
  for(const box of obstacles)if(box.bottom>safe.top&&box.bottom+gap<=limit)rows.push(box.bottom+gap)
  rows.sort((a,b)=>a-b)
  const leftEdge=safe.left+gap,rightEdge=safe.right-width-gap
  if(rightEdge<leftEdge)return
  const home=Math.max(leftEdge,Math.min(preferred,rightEdge))
  for(const top of rows){
    const bottom=top+height
    if(bottom>safe.bottom)continue
    const blockers=obstacles.filter(b=>top<b.bottom+gap&&bottom>b.top-gap)
    let left
    function tryX(x){
      if(x<leftEdge||x>rightEdge||left!=null&&Math.abs(x-home)>=Math.abs(left-home))return
      if(!blockers.some(b=>x+width>b.left-gap&&x<b.right+gap))left=x
    }
    tryX(home)
    if(left==null)for(const b of blockers){tryX(b.right+gap);tryX(b.left-width-gap)}
    if(left!=null)return {left,top,right:left+width,bottom,width,height}
  }
}

const area=([x,y,w,h])=>'left:'+x+'em;top:'+y+'em;width:'+w+'em;height:'+h+'em'
const mount=panel=>{
  panel.style.width=panelWidth+'em'
  panel.style.height=infoPanel.height+'em'
  panel.style.setProperty('--type',fontSize+'em')
  panel.innerHTML=Object.entries(layers).map(([name,rect])=>{
    const content=name==='portrait'?'<img alt="">':name==='health'?'<i></i><i></i><i></i>':
      name==='resource'?'<i></i>':name==='value'?'<b></b>':''
    return '<div class="info-'+name+'" style="'+area(rect)+'">'+content+'</div>'
  }).join('')+stats.map(({key,center,size,text})=>{
    const start=center-size/2
    const rect=area([start,statY-size/2,2*(text-start)-size,size])
    return '<div class="info-stat" style="'+rect+'"><img alt="'+labels[key]+'" src="assets/info-'+key+'.png"><b></b></div>'
  }).join('')
  return {
    portrait:panel.querySelector('.info-portrait img'),value:panel.querySelector('.info-value b'),
    health:panel.querySelectorAll('.info-health i'),resource:panel.querySelector('.info-resource i'),
    stats:panel.querySelectorAll('.info-stat b')
  }
}

function stat(node,value){
  const text=String(Math.round(value))
  if(node.textContent===text)return
  node.classList.toggle('long',text.length>3)
  node.textContent=text
}

function fraction(node,amount){
  const width=Math.max(0,Math.min(100,amount*100)).toFixed(2)+'%'
  if(node.style.getPropertyValue('--fill')!==width)node.style.setProperty('--fill',width)
}

export function infoOverlay(root,g){
  const controls=root.querySelector('#battleControls')
  if(!controls)return
  const panel=controls.querySelector('#targetInfo')
  if(!panel)return
  const status=controls.querySelector('#status')
  let box,fields,last
  function position(el,rect,safe){
    el.style.left=rect.left-safe.left+'px'
    el.style.top=rect.top-safe.top+'px'
  }
  function layout(bounds,shop,score){
    box=null
    if(!g.settings.targetInfo){
      if(!panel.hidden)panel.hidden=true
      return
    }
    const safe=controls.getBoundingClientRect(),w=safe.width,h=safe.height
    // A second purchase slot reserves space in CSS even when empty.
    // The visible buttons have their own bounds and are sufficient here.
    const obstacles=bounds.filter(b=>b!==shop)
    if(status){
      const text=status.firstElementChild
      if(text.textContent)obstacles.push(text.getBoundingClientRect())
      else if(!text.nextElementSibling.hidden)obstacles.push(status.getBoundingClientRect())
    }
    const edge=score.left-(root.classList.contains('desktop')&&w>600?35:0)
    if(edge<score.left)obstacles.push({left:edge,right:score.left,top:score.top,bottom:score.bottom})
    const normal=Math.min(1.35,Math.max(.72,Math.min(w/960,h/540)))
    // The panel art already includes a top inset. Fit its compact
    // version before displacing the whole panel into the battle.
    for(const scale of [normal,.66]){
      const width=Math.ceil(scale*panelWidth),height=Math.ceil(scale*infoPanel.height)
      const candidate=topSlot(safe,obstacles,width,height,safe.right-infoPanel.right*h/640-width/2,0)
      if(!candidate||box&&box.top<=candidate.top)continue
      box=candidate
      panel.style.fontSize=scale+'px'
      if(box.top<=safe.top+h*.2)break
    }
    if(box)position(panel,box,safe)
    else panel.hidden=true
  }

  function observe(observer){
    if(status&&observer){
      if(g.settings.targetInfo)observer.observe(status)
      else observer.unobserve(status)
    }
  }

  function update(marker,hidden,smite,interceptor){
    if(!box)return
    const {input,player,time}=g
    const aiming=input.preview&&!input.cancel
    const casting=aiming&&(input.castError||input.skillIndicator||input.castTarget)
    const u=smite?.target??interceptor??(casting?input.castTarget:marker?.engagement?.target??marker?.target)
    if(!player.hp||g.winner!=null||!u||!g.canFocus(u,hidden)){
      if(!panel.hidden)panel.hidden=true
      last=null
      return
    }
    if(panel.hidden)panel.hidden=false
    fields??=mount(panel)
    if(last!==u){
      const name=u.kind==='golem'?campName(u):attacker(u)
      fields.portrait.src=u.hero?art(u.hero):'assets/'+(actorIcon(name,u.team)||'notify-wild')+'.png'
      fields.portrait.alt=name
      last=u
    }
    // Instant casts can consume shields and HP between simulation steps.
    // Each field skips unchanged writes, even on a paused practice clock.
    const {general,veil,total}=healthSegments(u,time,false)
    fraction(fields.health[0],u.hp/total)
    fraction(fields.health[1],general/total)
    fraction(fields.health[2],veil/total)
    const resource=u.maxMana?u.mana/u.maxMana:u.hero?.id===105?u.spirit/100:u.hero?.id===537?u.resolve/6:0
    fraction(fields.resource,resource||0)
    fields.resource.classList.toggle('energy',!u.maxMana)
    const hideHP=u.buff&&g.settings.monsterHealth==='hide'
    labelText(fields.value,hideHP?fields.portrait.alt:Math.ceil(u.hp)+'/'+Math.ceil(u.max))
    stat(fields.stats[0],basePower(u,time)||0)
    stat(fields.stats[1],defense(u,time,false))
    stat(fields.stats[2],u.magic||0)
    stat(fields.stats[3],defense(u,time,true))
    return box
  }
  return {layout,update,observe}
}
