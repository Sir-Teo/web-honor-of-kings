import {art} from './heroes.js'

export const allyKeys='7890'

export function allyState(g,u){
  if(!u.hp)return {health:0,state:'dead',seconds:Math.max(1,Math.ceil(u.deadUntil-g.time))}
  const health=Math.ceil(100*u.hp/u.max)
  if(!u.ranks[2])return {health,state:'locked'}
  if(g.canRecast(u,2))return {health,state:'active'}
  if(u.cd[2]>g.time)return {health,state:'cooldown',seconds:Math.ceil(u.cd[2]-g.time)}
  if(u.mana<u.hero.cost[2])return {health,state:'mana'}
  return {health,state:'ready'}
}

function describe(u,{health,state,seconds}){
  if(state==='dead')return u.hero.name+' · Respawn in '+seconds+'s'
  const ult={locked:'locked',active:'active',cooldown:seconds+'s',mana:'low mana',ready:'ready'}
  return u.hero.name+' · '+health+'% HP · Ult '+ult[state]
}

export function allyPortraits(panel,g){
  const allies=g.heroes.filter(u=>u.team===g.player.team&&u!==g.player)
  let watch=null
  function release(owner){
    if(!watch||owner!=null&&owner!==watch.owner)return
    if(g.input.camera===watch.u)g.input.camera=null
    watch.button.classList.remove('watching')
    watch=null
  }
  function follow(i,owner){
    const u=allies[i]
    if(!u?.hp||g.input.camera&&!watch)return false
    release()
    watch={u,owner,button:buttons[i]}
    g.input.camera=u
    watch.button.classList.add('watching')
    return true
  }
  const buttons=allies.map((u,i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-keyshortcuts',allyKeys[i])
    button.innerHTML=`<img src="${art(u.hero)}" alt=""><i></i><b></b><kbd>${allyKeys[i]}</kbd><span></span>`
    button.onpointerdown=e=>{
      if(e.button===0&&follow(i,e.pointerId))button.setPointerCapture(e.pointerId)
    }
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>release(e.pointerId)
    panel.append(button)
    return button
  })
  function update(){
    if(watch&&!watch.u.hp)release()
    for(const [i,u] of allies.entries()){
      const button=buttons[i],info=allyState(g,u)
      const label=describe(u,info)
      if(button.dataset.label===label)continue
      button.dataset.label=label
      button.setAttribute('aria-label',label+' · Hold to view')
      button.dataset.state=info.state
      button.style.setProperty('--health',info.health+'%')
      button.querySelector('b').textContent=info.state==='dead'?info.seconds:''
      button.querySelector('span').textContent=label
    }
  }
  update()
  return {update,follow,release}
}
