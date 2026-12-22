import * as T from './lib/three.module.min.js'
import {loadActor,motion,animate} from './models.js'
import {lightBody} from './lighting.js'
import {idleBounds,portraitYaw,releasePreview} from './lineup.js'
import {art} from './heroes.js'
import {laneSymbol} from './lane-info.js'
import {commonSkills} from './common.js'
import {teamMotion} from './assets/team-motion.js'

// Reuse the solo canvas. A separate camera lets the lineup fit its labels
// without disturbing the player's rotation, scale or equipped form.
export function teamStage(root,stage,renderer,quality,reduced,resize,prepare){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,50)
  camera.position.z=10
  const panel=document.createElement('section'),button=document.createElement('button')
  panel.id='teamActors'
  panel.hidden=true
  panel.setAttribute('aria-label','Allied lineup')
  stage.after(panel)
  button.id='teamView'
  button.setAttribute('aria-controls',panel.id)
  button.setAttribute('aria-keyshortcuts','Y')
  function label(){
    const text=panel.hidden?'Team':'Hero'
    button.innerHTML=`${text}<span> view</span>`
    button.title=text+' view (Y)'
    button.setAttribute('aria-label',text+' view')
    button.setAttribute('aria-pressed',!panel.hidden)
  }
  label()
  const active=()=>!panel.hidden
  const slots=Array.from({length:5},(_,i)=>{
    const card=document.createElement('button')
    card.setAttribute('aria-haspopup','dialog')
    card.setAttribute('aria-keyshortcuts',i+1)
    card.onclick=()=>{
      card.focus({preventScroll:true})
      const edit=i?root.querySelectorAll('.ally')[i]:root.querySelector('#lanePick')
      edit.click()
    }
    panel.append(card)
    return card
  })
  let heroes,spells,dirty=true,last=-Infinity,running=0
  const actors=new Map()
  const effects=[]
  function cancel(){
    for(const effect of effects)effect.cancel()
    effects.length=0
  }
  function play(element,frames){
    effects.push(element.animate(frames,1000*(frames.length-1)/teamMotion.rate))
  }
  function transition(){
    cancel()
    if(reduced.matches||quality==='eco')return
    const curves=active()?teamMotion.team:teamMotion.solo
    // Convert the prefab's anchored offsets to the available screen space.
    const scale=Math.min(1,root.clientWidth/1700)*(active()?.4:1)
    function slide(node,track){
      play(node,track.map(x=>({transform:`translateX(${(x-track.at(-1))*scale}px)`})))
    }
    slide(root.querySelector('#commonPick img'),curves.spell)
    if(!active()){
      slide(root.querySelector('.bio h1'),curves.hero)
      slide(root.querySelector('.bio .role'),curves.lane)
      play(root.querySelector('.bio .skills'),teamMotion.skills.map(opacity=>({opacity})))
      return
    }
    const {icon}=teamMotion
    for(const slot of slots){
      slide(slot.querySelector('b'),curves.hero)
      slide(slot.querySelector('small'),curves.lane)
      play(slot.querySelector('.teamLane'),icon.x.map((x,j)=>({
        opacity:icon.opacity[j],transform:`translateX(${x*scale}px) scale(${icon.scale[j]})`
      })))
    }
  }
  function removeUnused(){
    for(const [id,item] of actors){
      if(active()&&heroes.some(hero=>hero.id===id))continue
      if(item.body)releasePreview(item.body)
      actors.delete(id)
    }
  }
  async function load(item){
    const {id}=item
    running++
    let body
    try{
      const idle=await motion(id,'Idle')
      if(actors.get(id)!==item)return
      body=await loadActor(id,quality,!!renderer.isWebGLRenderer,true)
      if(actors.get(id)!==item){releasePreview(body);return}
      body.rotation.y=portraitYaw[id]
      lightBody(body,quality)
      const box=idleBounds(body,idle)
      if(box.isEmpty())throw Error('No visible skin for '+id)
      Object.assign(item,{body,idle,box,scale:body.scale.clone()})
      scene.add(body)
    }catch(error){
      if(body)releasePreview(body)
      console.warn(error)
    }finally{
      running--
      dirty=true
      pump()
    }
  }
  function pump(){
    for(const item of actors.values()){
      if(running>=2)break
      if(!item.started){item.started=true;load(item)}
    }
  }
  function refresh(allies,keys){
    heroes=allies
    spells=keys
    root.querySelector('.team').append(button)
    if(!active())return
    removeUnused()
    heroes.forEach(({id,name,lane},i)=>{
      const card=slots[i],key=spells[i],spell=commonSkills[key].name
      if(!actors.has(id))actors.set(id,{id})
      card.dataset.hero=id
      card.title=`${i?'Team setup':'Choose lane'} (${i+1})`
      card.setAttribute('aria-label',`${name} · ${lane} · ${spell} · ${card.title}`)
      card.innerHTML=`<span class="teamPose"><img src="${art(heroes[i])}" alt=""></span>
        <span class="teamPlate"><img class="teamLane" src="${laneSymbol(lane,!i)}" alt="">
        <span><b>${name}</b><small>${lane}</small></span>
        <img class="teamSpell" src="assets/skills/common-${key}.png" alt="${spell}"></span>`
    })
    dirty=true
    pump()
  }
  function layout(){
    const panelRect=panel.getBoundingClientRect(),{width:w,height:h}=panelRect
    if(!w||!h)return
    const ratio=h/4
    camera.right=w/(2*ratio);camera.left=-camera.right
    camera.top=2;camera.bottom=-2
    camera.updateProjectionMatrix()
    slots.forEach((card,i)=>{
      const item=actors.get(heroes[i].id)
      card.classList.toggle('posed',!!item?.body)
      if(!item?.body)return
      const {box,body,scale}=item
      const rect=card.firstElementChild.getBoundingClientRect()
      const fit=.93*Math.min(rect.width/(box.max.x-box.min.x),rect.height/(box.max.y-box.min.y))/ratio
      body.scale.copy(scale).multiplyScalar(fit)
      const x=rect.left-panelRect.left+rect.width/2-w/2
      const y=h/2-(rect.bottom-panelRect.top)+rect.height*.035
      body.position.set(x/ratio-fit*(box.min.x+box.max.x)/2,y/ratio-fit*box.min.y,0)
    })
    dirty=false
  }
  function draw(now){
    if(!dirty&&(reduced.matches||now-last<(quality==='eco'?48:30)))return
    if(dirty)layout()
    last=now
    let index=0
    for(const {body,idle} of actors.values()){
      if(body)animate(body,idle,reduced.matches?0:now/1000+.27*index++)
    }
    renderer.render(scene,camera)
  }
  const observer=new ResizeObserver(()=>{dirty=true})
  observer.observe(panel)
  function toggle(){
    panel.hidden=!panel.hidden
    stage.inert=active()
    root.classList.toggle('teamMode',active())
    label()
    prepare(active())
    if(active()){
      stage.replaceChildren(renderer.domElement)
      refresh(heroes,spells)
    }else removeUnused()
    resize()
    transition()
    button.focus({preventScroll:true})
  }
  button.onclick=toggle
  function dispose(){
    observer.disconnect()
    cancel()
    panel.hidden=true
    removeUnused()
  }
  return {active,toggle,refresh,draw,dispose,slots}
}
