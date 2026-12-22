import {onPanelClose} from './dialog.js'
import {heroes,art,cardArt} from './heroes.js'
import {recent,sessionOnly,heroTotals} from './history.js'
import {emblem} from './proficiency.js'
import {positions,laneSymbol} from './lane-info.js'
import {lineupStage} from './lineup.js'
import {loadActor,motion} from './models.js'

export function heroBust(hero,painting=cardArt(hero)){
  return `<figure class="heroBust${painting?' painted':''}" data-bust="${hero.id}" aria-hidden="true"><img src="${painting||art(hero)}" alt=""></figure>`
}

// Both menus show the same fixed Idle frame. Park only detached canvases,
// one per unpainted hero (at most 13 × 240 × 320 pixels). The live preview
// and the match loading screen have their own cameras and rendering modes.
const portraits=new Map()

// Keep the BustCircle fallback until a frame of the actual hero is ready.
// One software stage serves every card without competing with the live
// hero preview for WebGL contexts. Only request nearby, unfiltered cards.
export function poseCards(grid,cards){
  const pending=new Set(),ids=new Map()
  let stage,loading=0,closed=false
  const active=()=>!closed&&grid.isConnected
  async function pose(card){
    const id=ids.get(card)
    try{
      const [body,Idle]=await Promise.all([loadActor(id,'standard',false),motion(id,'Idle')])
      if(!active())return
      body.scale.multiplyScalar(1.25)
      body.clips={Idle}
      stage??=lineupStage(null)
      stage.show(card.querySelector('.heroBust'),body,id)
    }catch{
      // An interrupted request leaves the portrait and selection usable.
    }finally{
      loading--
      if(active())requestAnimationFrame(pump)
    }
  }
  function pump(){
    if(!active())return
    for(const card of pending){
      const id=ids.get(card),saved=portraits.get(id)
      if(!saved&&loading>=2)continue
      pending.delete(card)
      if(card.hidden||grid.hidden)continue
      observer.unobserve(card)
      if(saved){
        portraits.delete(id)
        const figure=card.querySelector('.heroBust')
        figure.append(saved)
        figure.classList.add('posed')
        continue
      }
      loading++
      pose(card)
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting)pending.add(target)
      else pending.delete(target)
    }
    pump()
  },{root:grid,rootMargin:'64px 0px'})
  cards.forEach(card=>{
    const figure=card.querySelector('.heroBust:not(.painted)')
    if(!figure)return
    ids.set(card,Number(figure.dataset.bust))
    observer.observe(card)
  })
  return ()=>{
    closed=true
    observer.disconnect()
    pending.clear()
    stage?.dispose()
    for(const [card,id] of ids){
      const canvas=card.querySelector('.heroBust.posed canvas')
      if(!canvas)continue
      canvas.remove()
      portraits.set(id,canvas)
    }
  }
}

const clean=text=>text.toLowerCase().replace(/[\s.\-]/g,'')
export function matchesHero(h,{query='',role='',lane='',favorites=false},saved){
  return (!lane||h.lane===lane)&&(!role||h.role===role)&&
    (!favorites||saved.includes(h.id))&&clean(h.name).includes(clean(query))
}

// History is newest first. Preserve that order even when matches share
// the same timestamp. Only the player's pick counts towards these stats.
export function galleryStats(reports,totals){
  const rows=heroes.map(({id},index)=>({index,points:totals[id]||0,games:0,wins:0,last:Infinity}))
  const byHero=new Map(heroes.map(({id},i)=>[id,rows[i]]))
  reports.forEach(({player,winner},i)=>{
    const row=byHero.get(player.hero.id)
    if(!row.games)row.last=i
    row.games++
    if(winner===0)row.wins++
  })
  return rows
}

export function sortedHeroes(rows,mode){
  const rate=row=>row.games?row.wins/row.games:-1
  const compare={
    name:(a,b)=>heroes[a.index].name.localeCompare(heroes[b.index].name,'en'),
    points:(a,b)=>b.points-a.points,
    recent:(a,b)=>a.last-b.last,
    games:(a,b)=>b.games-a.games||a.last-b.last,
    wins:(a,b)=>rate(b)-rate(a)||b.games-a.games||a.last-b.last
  }[mode]
  return compare?[...rows].sort(compare):rows
}

const playedDate=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'})
function cardStat(mode,{points,games,wins,last},reports){
  if(mode==='points')return [points+' pts',points+' proficiency points']
  if(!games)return ['—','No recent matches']
  if(mode==='recent'){
    const date=playedDate.format(reports[last].finished)
    return [date,'Last played '+date]
  }
  const count=games+(games===1?' game':' games')
  if(mode==='games')return [count,count]
  const percent=Math.round(100*wins/games)+'%'
  return [percent+' · '+wins+'/'+games,percent+' win rate in '+count]
}

export function gallery(dialog,pick,saved,toggle,choose,search,lane='',totals=heroTotals()){
  const reports=recent(),rows=galleryStats(reports,totals)
  const lanes=['',...positions.map(([lane])=>lane)]
  const roles=[...new Set(heroes.map(h=>h.role))].sort()
  dialog.innerHTML=`<section class="gallery">
    <header><button aria-label="Close" title="Back"></button><h2>Heroes</h2><output aria-live="polite"></output>
      <select aria-label="Sort heroes">
        <option value="default">Roster order</option><option value="name">Name A–Z</option>
        <option value="points">Proficiency</option><option value="recent">Last played</option>
        <option value="games">Most played</option><option value="wins">Win rate</option>
      </select></header>
    <nav aria-label="Lane">${lanes.map(l=>`<button>${l?'<img alt="">':''}${l||'All'}</button>`).join('')}</nav>
    <section class="filters">
      <input type="search" placeholder="Find hero" aria-label="Find hero" enterkeyhint="go" autocomplete="off">
      <select aria-label="Role"><option value="">All roles</option>${roles.map(r=>`<option>${r}</option>`).join('')}</select>
      <button aria-pressed="false" aria-label="Favorites only">Favorites</button>
    </section>
    <aside aria-live="polite" hidden></aside>
    <div>${heroes.map(h=>`<article>
      <button aria-pressed="${h===pick}" aria-label="${h.name}">
        ${heroBust(h)}
        ${totals[h.id]?emblem(totals[h.id]):''}<span hidden></span><b>${h.name}</b>
        <small style="background-image:url(assets/role-${h.role.toLowerCase()}.png)">${h.role}</small>
      </button>
      <input type="checkbox" class="heart" aria-label="Favorite ${h.name}" ${saved.includes(h.id)?'checked':''}>
    </article>`).join('')}</div>
    <p hidden>No heroes match. <button>Clear filters</button></p>
  </section>`
  const $=s=>dialog.querySelector(s)
  const field=$('[type=search]'),role=$('.filters select'),favorites=$('.filters button'),grid=$('.gallery div')
  const tabs=[...dialog.querySelectorAll('nav button')],cards=[...grid.children]
  const sort=$('header select'),note=$('aside')
  sort.onchange=()=>{
    const mode=sort.value,history=['games','wins','recent'].includes(mode)
    note.hidden=!history&&mode!=='points'
    const location=sessionOnly()?'this tab':'this browser'
    const count=reports.length+(reports.length===1?' match':' matches')
    const period=reports.length?'Last '+count:'No matches yet'
    note.textContent=note.hidden?'':(history?period:'Cumulative proficiency')+' on '+location
    for(const row of sortedHeroes(rows,mode)){
      const card=cards[row.index],stat=card.querySelector('span')
      const [value,label]=note.hidden?['','']:cardStat(mode,row,reports)
      stat.hidden=note.hidden
      stat.textContent=value
      card.querySelector('button').setAttribute('aria-label',heroes[row.index].name+(label?' · '+label:''))
      grid.append(card)
    }
    grid.scrollTop=0
  }
  let onlySaved=false
  function update(reset=true){
    const filters={lane,role:role.value,query:field.value,favorites:onlySaved}
    let count=0
    cards.forEach((card,i)=>{
      card.hidden=!matchesHero(heroes[i],filters,saved)
      if(!card.hidden)count++
    })
    tabs.forEach((b,i)=>{
      const selected=lanes[i]===lane
      if(b.getAttribute('aria-pressed')===String(selected))return
      b.setAttribute('aria-pressed',selected)
      if(i)b.firstElementChild.src=laneSymbol(lanes[i],selected)
    })
    favorites.setAttribute('aria-pressed',onlySaved)
    $('output').textContent=count+' / '+heroes.length
    $('p').hidden=count>0
    grid.hidden=!count
    if(reset)grid.scrollTop=0
  }
  tabs.forEach((b,i)=>b.onclick=()=>{lane=lanes[i];update()})
  $('nav').onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    const i=tabs.indexOf(e.target)
    if(i<0)return
    const prev=(i+tabs.length-1)%tabs.length,after=(i+1)%tabs.length
    const next={ArrowLeft:prev,ArrowRight:after,ArrowUp:prev,ArrowDown:after,Home:0,End:tabs.length-1}[e.key]
    if(next==null)return
    e.preventDefault()
    tabs[next].focus()
    tabs[next].click()
  }
  grid.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.key.startsWith('Arrow'))return
    const buttons=[...grid.querySelectorAll('article:not([hidden]) button')]
    const i=buttons.indexOf(e.target)
    if(i<0)return
    const row=buttons.findIndex(b=>b.parentElement.offsetTop!==buttons[0].parentElement.offsetTop)
    const columns=row<0?buttons.length:row
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key]
    e.preventDefault()
    buttons[i+step]?.focus()
  }
  field.oninput=role.onchange=()=>update()
  field.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault()
      grid.querySelector('article:not([hidden]) button')?.click()
    }
  }
  favorites.onclick=()=>{onlySaved=!onlySaved;update()}
  $('p button').onclick=()=>{field.value=role.value=lane='';onlySaved=false;update()}
  cards.forEach((card,i)=>{
    card.querySelector('button').onclick=()=>{dialog.close();choose(i)}
    card.querySelector('input').onchange=()=>{
      toggle(heroes[i])
      update(false)
      if(card.hidden)favorites.focus()
    }
  })
  $('header button').onclick=()=>dialog.close()
  update()
  dialog.showModal()
  onPanelClose(dialog,grid,poseCards(grid,cards))
  if(search)field.focus()
}
