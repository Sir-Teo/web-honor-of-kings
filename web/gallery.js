import {heroes,art,cardArt} from './heroes.js'
import {positions,laneSymbol} from './lanes.js'

const clean=text=>text.toLowerCase().replace(/[\s.\-]/g,'')
export function matchesHero(h,{query='',role='',lane='',favorites=false},saved){
  return (!lane||h.lane===lane)&&(!role||h.role===role)&&
    (!favorites||saved.includes(h.id))&&clean(h.name).includes(clean(query))
}

export function gallery(dialog,pick,saved,toggle,choose,search,lane=''){
  const lanes=['',...positions.map(([lane])=>lane)]
  const roles=[...new Set(heroes.map(h=>h.role))].sort()
  dialog.innerHTML=`<section class="gallery">
    <header><h2>Heroes</h2><output aria-live="polite"></output><button aria-label="Close">×</button></header>
    <nav aria-label="Lane">${lanes.map(l=>`<button>${l?'<img alt="">':''}${l||'All'}</button>`).join('')}</nav>
    <section class="filters">
      <input type="search" placeholder="Find hero" aria-label="Find hero" enterkeyhint="go" autocomplete="off">
      <select aria-label="Role"><option value="">All roles</option>${roles.map(r=>`<option>${r}</option>`).join('')}</select>
      <button aria-pressed="false" aria-label="Favorites only">Favorites</button>
    </section>
    <div>${heroes.map(h=>`<article>
      <button aria-pressed="${h===pick}" aria-label="${h.name}">
        <img src="${cardArt(h)||art(h)}" alt=""><b>${h.name}</b>
        <small style="background-image:url(assets/role-${h.role.toLowerCase()}.png)">${h.role}</small>
      </button>
      <input type="checkbox" class="heart" aria-label="Favorite ${h.name}" ${saved.includes(h.id)?'checked':''}>
    </article>`).join('')}</div>
    <p hidden>No heroes match. <button>Clear filters</button></p>
  </section>`
  const $=s=>dialog.querySelector(s)
  const field=$('[type=search]'),role=$('select'),favorites=$('.filters button'),grid=$('.gallery div')
  const tabs=[...dialog.querySelectorAll('nav button')],cards=[...grid.children]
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
    const next={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key]
    if(next==null)return
    e.preventDefault()
    tabs[next].focus()
    tabs[next].click()
  }
  field.oninput=role.onchange=()=>update()
  field.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault()
      cards.find(card=>!card.hidden)?.querySelector('button').click()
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
  if(search)field.focus()
}
