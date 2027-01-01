import {secondsLeft} from './match-clock.js'
import {statusList} from './status-list.js'
import {holdControl,releaseControl} from './touch-layout.js'
import {earlierMoves} from './pointer-samples.js'

// Form_Battle_Part_BuffSkill has eleven positions. When the row fills up,
// keep one for paging. The strip stays live while a finger or keyboard
// selection holds the current slots in place.
const slots=11,pageHoldMs=350
const sameLabel=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
// The inspector and accessible name already include the effect's source.
// Keep the name on the standalone tile, and retain distinct action cues.
function title(e){
  const label=Array.isArray(e.label)?e.label.join(' · '):e.label
  const prefix=e.name.split(' · ').at(-1)+' · '
  return label.startsWith(prefix)?label.slice(prefix.length):label
}
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const attr=(el,name,value)=>{if(el.getAttribute(name)!==value)el.setAttribute(name,value)}

// Page membership comes from statusList. Within this page, put each
// surviving icon back into its physical slot when that slot still fits.
// A new pursuit opens page one in priority order. When it ends, account
// for its extra slot so icons to its right can stay put.
export function keepEffectSlots(previous,slice,capacity,oldSpan=1,newSpan=1){
  const pursuit=slice[0]?.key==='approach',wasPursuing=previous[0]?.key==='approach'
  if(pursuit&&!wasPursuing)return
  // The first icon starts at zero regardless of its caption width.
  // When a caption contracts, fill its freed slots with new effects.
  const shift=(wasPursuing&&capacity>2?2:oldSpan)-(pursuit&&capacity>2?2:newSpan)
  for(let i=pursuit?1:0;i<slice.length;i++){
    if(i>0&&i<=shift)continue
    const key=previous[i?i-shift:0]?.key
    if(!key||slice[i].key===key)continue
    const j=slice.findIndex(e=>e.key===key)
    if(j<0)continue
    const displaced=slice[i]
    slice[i]=slice[j]
    slice[j]=displaced
  }
}

export function statusStrip(root,g,signal){
  const bar=root.querySelector('#buffs'),panel=root.querySelector('#effectInfo')
  const icon=panel.querySelector('img'),name=panel.querySelector('strong')
  const label=panel.querySelector('b'),detail=panel.querySelector('p'),hint=panel.querySelector('small')
  let current=[],snapshot,mode,owner,index=0,page=0,compact=false,leadSpan=1
  const pinned=()=>snapshot||current
  let capacity=slots,visible,visiblePage,visibleCapacity
  // The approach instruction spans two icon slots on the first page.
  // Count the extra slot once, so later pages can fill the entire row.
  const extra=()=>capacity>2&&pinned()[0]?.key==='approach'?1:0
  const limit=()=>pinned().length+extra()>capacity?capacity-1:capacity
  const pages=()=>Math.max(1,Math.ceil((pinned().length+extra())/limit()))
  const start=n=>n?n*limit()-extra():0
  const pageOf=i=>Math.floor((i+extra())/limit())
  function pin(){
    if(snapshot)return
    // Pin the order the player can see. The original list still defines
    // the other pages and the order after a layout change.
    snapshot=current.slice()
    if(visible)snapshot.splice(start(page),visible.length,...visible)
  }
  function describe(selected,live){
    if(panel.hidden)panel.hidden=false
    if(icon.hidden!==!selected)icon.hidden=!selected
    if(selected)attr(icon,'src',selected.icon)
    text(name,selected?.name||'Active effects')
    const summary=live?title(live):''
    const time=live?.end>g.time&&!/\d(s|\.\ds)\b/.test(summary)?' · '+secondsLeft(live.end,g.time)+'s':''
    text(label,selected?(live?summary+time:'Ended'):'No active effects')
    text(detail,selected?.detail||'Power-ups, shields and penalties will appear here during the match.')
    const touchHelp=pages()>1?'Slide to inspect · Hold › for more · Lift to close':'Slide to inspect · Lift to close'
    text(hint,mode==='keys'?'← → Browse · Esc Close':mode==='touch'?touchHelp:'F3 · Browse with the keyboard')
    attr(panel,'data-effect',selected?.key||'')
    if(mode!=='touch')panel.style.top=bar.offsetTop+bar.offsetHeight+6+'px'
  }
  function cell(i,key,visible){
    let el=bar.children[i]
    // Drop expired predecessors and keep the images of surviving icons.
    while(el){
      const previous=el.dataset.effect
      if(previous===key)return el
      if(previous==='more'||visible.some(effect=>effect.key===previous))break
      el.remove()
      el=bar.children[i]
    }
    // A shrinking row may need to move the last icon into a gap.
    for(let next=el?.nextElementSibling;next;next=next.nextElementSibling){
      if(next.dataset.effect===key)return bar.insertBefore(next,el)
    }
    const entry=document.createElement('span')
    entry.dataset.effect=key
    entry.setAttribute('role','button')
    if(key==='more')entry.setAttribute('aria-label','Next effects page')
    else entry.innerHTML='<img alt=""><i aria-hidden="true"></i><b></b>'
    bar.insertBefore(entry,el||null)
    return entry
  }
  const painted=new WeakMap()
  let cells=[]
  function paint(){
    const rows=pinned()
    const total=pages()
    page=Math.min(page,total-1)
    const offset=start(page),slice=rows.slice(offset,start(page+1))
    const count=slice.length+(total>1?1:0)
    if(mode!=='touch'){
      const tablet=innerWidth>=940
      compact=rows.length>2||rows.length>1&&!tablet
      const mobile=!root.classList.contains('desktop')
      // On wide touch screens each full caption takes four slots.
      // A growing stack can borrow the first caption's trailing slots
      // one by one without moving the other icons or reducing capacity.
      const span=mobile&&tablet&&capacity>=8&&slice[0]?.key!=='approach'
        ?Math.max(1,Math.min(4,capacity-rows.length+1)):1
      if(!snapshot&&mobile&&visible&&visiblePage===page&&visibleCapacity===capacity)
        keepEffectSlots(visible,slice,capacity,leadSpan,span)
      if(leadSpan!==span){
        leadSpan=span
        bar.dataset.lead=span
      }
    }
    const sameSlots=visible&&visible.length===slice.length&&cells.length===count&&
      slice.every((e,i)=>visible[i].key===e.key)
    visible=slice
    visiblePage=page
    visibleCapacity=capacity
    bar.classList.toggle('compact',compact)
    // In a two-slot row the pursuit uses its skill icon, leaving a
    // full target for the pager. The panel still shows the instruction.
    bar.classList.toggle('singleSlot',capacity===2)
    let selection
    for(const [i,prev] of slice.entries()){
      const live=snapshot?current.find(e=>e.key===prev.key):prev
      const e=live||prev,selected=!!mode&&offset+i===index
      if(selected)selection={e,live}
      const el=sameSlots?cells[i]:cell(i,e.key,slice)
      const caption=!compact||leadSpan>1&&i===0
      // Most cooldowns change once a second. A charge can refresh this
      // strip every tick, but only the changed tiles need DOM work.
      const timer=live?e.timer??(e.end>g.time?secondsLeft(e.end,g.time)+'s':''):'–'
      const last=painted.get(el)
      if(last&&last.timer===timer&&last.caption===caption&&last.selected===selected&&last.active===!!live&&
         last.effect.icon===e.icon&&last.effect.name===e.name&&last.effect.style===e.style&&
         last.effect.negative===e.negative&&sameLabel(last.effect.label,e.label))continue
      painted.set(el,{timer,caption,selected,active:!!live,effect:e})
      const img=el.firstElementChild
      attr(img,'src',e.icon)
      attr(img,'alt',e.name.split(' · ').at(-1))
      attr(el,'class',[e.style,caption?'caption':'',e.negative?'negative':'',selected?'reading':'',live?'':'ended'].filter(Boolean).join(' '))
      const lines=Array.isArray(e.label)?e.label:[e.label]
      while(el.childElementCount>lines.length+2)el.lastElementChild.remove()
      for(const [j,line] of lines.entries()){
        const b=el.children[j+2]||el.appendChild(document.createElement('b'))
        text(b,line)
      }
      attr(el,'data-timer',timer)
      attr(el,'aria-label',e.name+' · '+(live?title(e):'Ended'))
    }
    if(total>1){
      const more=sameSlots?cells[slice.length]:cell(slice.length,'more',slice)
      text(more,(page+1)+'/'+total+' ›')
    }
    if(!sameSlots){
      while(bar.children.length>count)bar.lastElementChild.remove()
      cells=Array.from(bar.children)
    }
    g.input.inspectStorm=selection?.live?.key==='stormUntil'
    g.input.inspectAura=selection?.live?.key==='roamAura'||selection?.live?.key==='sharedAura'
    if(mode)describe(selection?.e,selection?.live)
    else if(!panel.hidden)panel.hidden=true
  }
  // Let a moving thumb cross the pager without immediately losing
  // the effect being read. One dwell turns one page. Slide back to
  // an icon before another turn, even if the finger jitters on the edge.
  let turn
  function cancelTurn(){
    if(!turn)return
    clearTimeout(turn.timer)
    bar.classList.remove('paging')
    turn=null
  }
  function nextPage(){
    if(!turn||turn.done)return
    turn.done=true
    bar.classList.remove('paging')
    page=(page+1)%pages()
    index=start(page)
    paint()
  }
  function trackPager(key,at){
    if(key!=='more'){
      if(key||!turn?.done)cancelTurn()
      return
    }
    if(turn)return
    bar.style.setProperty('--page-hold',pageHoldMs+'ms')
    bar.classList.add('paging')
    const deadline=at+pageHoldMs
    turn={at:deadline,timer:setTimeout(nextPage,Math.max(0,deadline-performance.now()))}
  }
  function close(){
    if(!mode)return
    cancelTurn()
    const id=owner
    if(mode==='touch'){
      if(!compact||leadSpan>1)for(const cell of bar.children){
        cell.style.removeProperty('width')
        cell.style.removeProperty('height')
      }
      releaseControl(bar)
      bar.style.removeProperty('--effect-size')
      panel.style.removeProperty('position')
      panel.style.removeProperty('left')
    }
    owner=mode=snapshot=null
    if(id!=null&&bar.hasPointerCapture(id))bar.releasePointerCapture(id)
    paint()
  }
  function select(key,kind){
    const pos=visible.findIndex(e=>e.key===key)
    if(pos<0)return
    pin()
    mode=kind
    index=start(page)+pos
    paint()
  }
  function hit(e){
    const target=document.elementFromPoint(e.clientX,e.clientY)
    const cell=target?.closest('#buffs [data-effect]')
    if(!cell)return
    if(target.localName==='i'){
      const gap=target.getBoundingClientRect()
      if(e.clientX<gap.left+gap.width/2)return cell.previousElementSibling.dataset.effect
    }
    return cell.dataset.effect
  }
  bar.onpointerdown=e=>{
    if(e.button!==0||owner!=null)return
    // Chrome can snap the original press to a neighboring icon. Use
    // the same physical hit test for the press and the following slide.
    const target=e.target.closest('[data-effect]')?.dataset.effect
    const key=e.pointerType==='touch'?hit(e)??target:target
    if(!key)return
    e.preventDefault()
    if(key==='more'){
      close()
      page=(page+1)%pages()
      paint()
      return
    }
    owner=e.pointerId
    bar.setPointerCapture(owner)
    if(e.pointerType!=='mouse'){
      // Keep both the page and its physical slots under a sliding thumb.
      // A taller viewport can grow the icons enough to move the selected
      // effect to another page. Live timers only need to update the text.
      const box=bar.getBoundingClientRect(),size=getComputedStyle(bar).fontSize
      const bounds=bar.parentElement.getBoundingClientRect()
      // A full caption can lose a digit mid-gesture. Measure both
      // targets before writing styles so neither moves under the thumb.
      if(!compact||leadSpan>1){
        const sizes=Array.from(bar.children,cell=>cell.getBoundingClientRect())
        sizes.forEach(({width,height},i)=>Object.assign(bar.children[i].style,
          {width:width+'px',height:height+'px'}))
      }
      holdControl(bar,box)
      bar.style.setProperty('--effect-size',size)
      panel.style.position='fixed'
      panel.style.left=bounds.left+bounds.width/2+'px'
      panel.style.top=box.bottom+6+'px'
    }
    select(key,e.pointerType==='mouse'?'mouse':'touch')
  }
  function inspectPage(e){
    // Complete a hold before looking up the next icon. A delayed frame
    // can deliver the entire trip to the pager and back in one move.
    if(turn&&!turn.done&&e.timeStamp>=turn.at)nextPage()
    const key=hit(e)
    if(mode==='touch')trackPager(key,e.timeStamp)
    return key
  }
  bar.onpointermove=e=>{
    if(owner===e.pointerId||owner==null&&e.pointerType==='mouse'&&!e.buttons&&mode!=='keys'){
      if(mode==='touch'&&pages()>1)earlierMoves(e,inspectPage)
      const key=inspectPage(e)
      if(key&&key!=='more'&&(!mode||key!==pinned()[index]?.key))select(key,e.pointerType==='mouse'?'mouse':'touch')
    }
  }
  bar.onpointerleave=()=>{if(owner==null&&mode==='mouse')close()}
  bar.onlostpointercapture=bar.onpointercancel=bar.onpointerup=e=>{
    if(owner!==e.pointerId)return
    if(e.type==='pointerup'&&turn&&e.timeStamp>=turn.at&&hit(e)==='more')nextPage()
    close()
  }
  function key(k,repeat){
    if(k==='f3'){
      if(repeat||owner!=null)return true
      if(mode==='keys')close()
      else{
        if(!snapshot){pin();index=start(page)}
        mode='keys'
        paint()
      }
      return true
    }
    if(mode!=='keys')return false
    if(k==='escape'){close();return true}
    if(k==='arrowleft'||k==='arrowright'){
      const size=snapshot.length
      if(size){
        index=(index+size+(k==='arrowright'?1:-1))%size
        page=pageOf(index)
        paint()
      }
      return true
    }
    return false
  }
  function update(context){
    const previous=current[0]?.key
    current=statusList(g,context)
    if(!snapshot&&current[0]?.key==='approach'&&previous!=='approach')page=0
    // If F3 was opened on an empty row, pin the first effects as they arrive.
    if(snapshot?.length===0&&current.length)snapshot=current
    if(!snapshot&&!current.length&&!bar.childElementCount)return
    paint()
  }
  // The available width changes with rotation, teammates, and the score
  // shortcuts. Limit the icon strip to one row above the kill banner.
  const observer=new ResizeObserver(([entry])=>{
    if(mode==='touch')return
    const width=entry.contentRect.width
    const size=parseFloat(getComputedStyle(bar).fontSize)
    const n=Math.max(2,Math.min(slots,Math.floor((width+4)/(size+4))))
    if(n===capacity)return
    capacity=n
    if(mode)page=pageOf(index)
    paint()
  })
  observer.observe(bar)
  signal.addEventListener('abort',()=>{cancelTurn();observer.disconnect()},{once:true})
  return {update,close,key}
}
