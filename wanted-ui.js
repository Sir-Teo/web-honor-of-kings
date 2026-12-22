import {heroes,art} from './heroes.js'
import {positions,laneSymbol} from './lanes.js'
import {emblem} from './proficiency.js'
import {replaceWanted} from './wanted.js'

const slots=[0,1,2]
const face=h=>h?art(h):'assets/wanted-empty.png'
const short=lane=>lane.replace(' Lane','')

// The three portrait slots in Form_ChooseHeroMostUsed also act as
// shortcuts on the preselection board and during a live pick.
export function wantedBar(node,edit,choose,editBans){
  node.innerHTML=`<button id="bpEditWanted" aria-haspopup="dialog" aria-keyshortcuts="P"
    title="Edit heroes you want to play (P)">Want to play <span>›</span></button>
    ${slots.map(i=>`<button class="wantShortcut" aria-keyshortcuts="${'QWE'[i]}">
      <img alt=""><kbd>${'QWE'[i]}</kbd></button>`).join('')}
    <button id="bpEditBans" aria-haspopup="dialog" aria-keyshortcuts="B"
      title="Edit ban presets (B)"><img src="assets/ban-preset-edit.png" alt="">Ban presets</button>`
  const open=node.firstElementChild,buttons=[...node.querySelectorAll('.wantShortcut')]
  open.onclick=edit
  const bans=node.querySelector('#bpEditBans')
  bans.onclick=editBans
  return (draft,selected,searching)=>{
    const editing=draft.phase==='intent'
    node.hidden=searching||!editing&&(draft.phase!=='pick'||!!draft.player)
    if(node.hidden)return
    open.hidden=!editing
    bans.hidden=!editing
    for(const [i,b] of buttons.entries()){
      const hero=draft.wanted[i]
      b.hidden=!hero&&!editing
      b.disabled=!!hero&&!draft.remaining.includes(hero)
      const reason=b.disabled?(draft.bans.some(side=>side.includes(hero))?' · Banned':' · Picked'):''
      const label=hero?hero.name+reason:'Add hero'
      b.setAttribute('aria-label',label)
      b.title=label+' ('+'QWE'[i]+')'
      b.setAttribute('aria-pressed',!!hero&&hero===selected)
      b.firstElementChild.src=face(hero)
      b.onclick=hero?()=>choose(hero):edit
    }
    if(!editing&&!draft.wanted.length)node.hidden=true
  }
}

export function banBar(node,choose){
  node.innerHTML=`<span>Ban presets</span>${slots.map(i=>`<button class="banShortcut" aria-keyshortcuts="${'QWE'[i]}">
    <img alt=""><kbd>${'QWE'[i]}</kbd></button>`).join('')}`
  const buttons=[...node.querySelectorAll('button')]
  return (draft,selected,searching)=>{
    node.hidden=searching||draft.phase!=='ban'||!draft.banPresets.length
    if(node.hidden)return
    const fallback=!selected&&draft.timeoutBan
    for(const [i,b] of buttons.entries()){
      const h=draft.banPresets[i],locked=h===draft.preferred
      b.disabled=!h||locked
      b.classList.toggle('protected',locked)
      b.classList.toggle('automatic',h!=null&&fallback===h)
      const label=h?h.name+(locked?' · Your pick':fallback===h?' · On timeout':''):'Empty'
      b.setAttribute('aria-label',label)
      b.title=label+' ('+'QWE'[i]+')'
      b.setAttribute('aria-pressed',!!h&&h===selected)
      b.firstElementChild.src=h?art(h):'assets/ban-preset-unknown.png'
      b.onclick=h?()=>choose(h):null
    }
  }
}

export function editPreferences(dialog,{saved,frequent,totals,ban=false,autoBan=false},apply){
  let automatic=!ban&&!saved.length,list=automatic?frequent:saved
  let slot=list.length%3
  const lanes=['',...positions.map(([lane])=>lane)]
  dialog.innerHTML=`<section class="wantPicker${ban?' banPicker':''}" aria-labelledby="wantTitle">
    <header><h2 id="wantTitle">${ban?'Ban presets':'Want to play'}</h2><button aria-label="Cancel hero preferences">×<img alt="" src="assets/wanted-close.png"></button></header>
    <div class="wantHead">
      <div><output aria-live="polite"></output>
        ${ban?`<label><input type="checkbox" id="banTimeout" ${autoBan?'checked':''}>Use first available on timeout</label>`:''}</div>
      <div class="wantSlots">${slots.map(i=>`<div>
        <button class="wantSlot" aria-keyshortcuts="${i+1}"><img alt=""></button>
        <button class="wantRemove">×<img alt="" src="assets/wanted-remove.png"></button></div>`).join('')}</div>
    </div>
    <nav aria-label="Lane">${lanes.map(lane=>`<button aria-label="${lane||'All'}">
      ${lane?`<img alt="">`:''}<span>${short(lane)||'All'}</span></button>`).join('')}</nav>
    <div class="wantGrid">${heroes.map(h=>`<button data-want="${h.id}" aria-label="${h.name}">
      <img src="${art(h)}" alt="">${totals[h.id]?emblem(totals[h.id]):''}
      <span>${h.name}</span><strong></strong></button>`).join('')}</div>
    <footer>${ban?'<button id="banCancel">Cancel</button>':'<button id="wantAuto">Most played</button>'}
      <button id="wantSave" class="gold" aria-keyshortcuts="Control+Enter" title="Confirm (Ctrl + Enter)">Confirm</button></footer>
  </section>`
  const panel=dialog.firstElementChild
  const all=s=>[...panel.querySelectorAll(s)]
  const tabs=all('nav button'),cards=all('[data-want]'),grid=panel.querySelector('.wantGrid')
  const heads=all('.wantSlot'),remove=all('.wantRemove'),auto=panel.querySelector('#wantAuto')
  const save=panel.querySelector('#wantSave')
  // Keep a readable close control while the APK sprites are downloading.
  for(const img of all('header img,.wantRemove img')){
    const ready=()=>img.parentElement.classList.add('loaded')
    if(img.naturalWidth)ready()
    else img.onload=ready
  }
  function draw(){
    for(const i of slots){
      const h=list[i],b=heads[i]
      b.firstElementChild.src=face(h)
      b.setAttribute('aria-pressed',slot===i)
      b.setAttribute('aria-label','Slot '+(i+1)+' · '+(h?.name||'Empty'))
      b.title=b.getAttribute('aria-label')
      b.disabled=i>list.length
      remove[i].hidden=!h
      remove[i].setAttribute('aria-label','Remove '+(h?.name||''))
    }
    cards.forEach((b,i)=>{
      const n=list.indexOf(heroes[i])
      b.setAttribute('aria-pressed',n!==-1)
      b.lastElementChild.textContent=n===-1?'':n+1
    })
    const h=list[slot]
    panel.querySelector('output').textContent=!list.length?(ban?'Choose up to 3 bans in order.':'Pick up to 3 heroes in order of preference.'):
      h?'Choose a hero to replace '+h.name+' or swap slots.':
      'Choose hero '+(slot+1)+' of 3. Tap a portrait above to edit it.'
    auto?.setAttribute('aria-pressed',automatic)
    save.disabled=!ban&&!automatic&&!list.length
  }
  function filter(lane){
    tabs.forEach((b,i)=>{
      b.setAttribute('aria-pressed',lane===lanes[i])
      if(i)b.firstElementChild.src=laneSymbol(lanes[i],lane===lanes[i])
    })
    cards.forEach((b,i)=>b.hidden=!!lane&&heroes[i].lane!==lane)
    grid.scrollTop=0
  }
  tabs.forEach((b,i)=>b.onclick=()=>filter(lanes[i]))
  heads.forEach((b,i)=>b.onclick=()=>{slot=i;draw()})
  remove.forEach((b,i)=>b.onclick=()=>{
    list=list.filter((_,n)=>n!==i)
    automatic=false
    slot=Math.min(i,list.length)
    draw()
    heads[slot].focus({preventScroll:true})
  })
  cards.forEach((b,i)=>b.onclick=()=>{
    list=replaceWanted(list,slot,heroes[i])
    automatic=false
    slot=list.length<3?list.length:(slot+1)%3
    draw()
  })
  if(ban)panel.querySelector('#banCancel').onclick=()=>dialog.close()
  else auto.onclick=()=>{
    automatic=true
    list=frequent
    slot=list.length%3
    draw()
  }
  panel.querySelector('header button').onclick=()=>dialog.close()
  save.onclick=()=>{
    dialog.close()
    apply(automatic?[]:list,ban&&list.length>0&&panel.querySelector('#banTimeout').checked)
  }
  // WebKit can put focus back on the dialog after a lane tab is tapped.
  function shortcut(e){
    if(!panel.isConnected)return
    if(e.ctrlKey&&e.key==='Enter'){
      e.preventDefault()
      if(!e.repeat)save.click()
      return
    }
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const key=e.key.toLowerCase()
    if(/^[123]$/.test(key)){
      e.preventDefault()
      heads[+key-1].click()
    }else if(key==='delete'||key==='backspace'){
      e.preventDefault()
      if(!e.repeat&&list[slot])remove[slot].click()
    }else if(key.startsWith('arrow')){
      const visible=cards.filter(b=>!b.hidden)
      const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const index=visible.indexOf(e.target)
      const vertical=key==='arrowup'||key==='arrowdown'
      const step=key==='arrowup'||key==='arrowleft'?-1:1
      const rows=Math.ceil(visible.length/cols)
      const row=(Math.floor(index/cols)+rows+step)%rows
      const next=index<0?0:vertical?Math.min(row*cols+index%cols,visible.length-1):
        (index+visible.length+step)%visible.length
      e.preventDefault()
      visible[next]?.focus()
    }
  }
  draw()
  filter('')
  const events=new AbortController()
  dialog.addEventListener('keydown',shortcut,{signal:events.signal})
  dialog.addEventListener('close',()=>{
    // An earlier close event can arrive after the picker has reopened.
    if(!dialog.open||!panel.isConnected)events.abort()
  },{signal:events.signal})
  dialog.showModal()
  save.focus({preventScroll:true})
}
