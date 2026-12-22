import {secondsLeft} from './match-clock.js'
import {statusList} from './status-list.js'

// Form_Battle_Part_BuffSkill has eleven positions. When the row fills up,
// keep one for paging. The strip stays live while a finger or keyboard
// selection holds the current slots in place.
const slots=11
const title=e=>Array.isArray(e.label)?e.label.join(' · '):e.label
const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
const attr=(el,name,value)=>{if(el.getAttribute(name)!==value)el.setAttribute(name,value)}
export function statusStrip(root,g,signal){
  const bar=root.querySelector('#buffs'),panel=root.querySelector('#effectInfo')
  const icon=panel.querySelector('img'),name=panel.querySelector('strong')
  const label=panel.querySelector('b'),detail=panel.querySelector('p'),hint=panel.querySelector('small')
  let current=[],snapshot,mode,owner,index=0,page=0,compact=false
  const pinned=()=>snapshot||current
  let capacity=slots
  // Keep the pursuit instruction readable when other effects collapse
  // to icons. Reserve two icon slots for the wording on compact screens.
  function perPage(){
    const rows=pinned()
    const room=capacity>2&&rows[0]?.key==='approach'?capacity-1:capacity
    return rows.length>room?room-1:room
  }
  const pages=()=>Math.max(1,Math.ceil(pinned().length/perPage()))
  function describe(selected,live){
    if(panel.hidden)panel.hidden=false
    if(icon.hidden!==!selected)icon.hidden=!selected
    if(selected)attr(icon,'src',selected.icon)
    text(name,selected?.name||'Active effects')
    const time=live?.end>g.time&&!/\d(s|\.\ds)\b/.test(title(live))?' · '+secondsLeft(live.end,g.time)+'s':''
    text(label,selected?(live?title(live)+time:'Ended'):'No active effects')
    text(detail,selected?.detail||'Power-ups, shields and penalties will appear here during the match.')
    text(hint,mode==='keys'?'← → Browse · Esc Close':mode==='touch'?'Slide to inspect · Lift to close':'F3 · Browse with the keyboard')
    attr(panel,'data-effect',selected?.key||'')
    panel.style.top=bar.offsetTop+bar.offsetHeight+6+'px'
  }
  function cell(i,key){
    let el=bar.children[i]
    if(el?.dataset.effect===key)return el
    const entry=document.createElement('span')
    entry.dataset.effect=key
    entry.setAttribute('role','button')
    if(key!=='more')entry.innerHTML='<img alt=""><b></b>'
    if(el)el.replaceWith(entry)
    else bar.append(entry)
    return entry
  }
  function paint(){
    const rows=pinned()
    page=Math.min(page,pages()-1)
    const offset=page*perPage(),slice=rows.slice(offset,offset+perPage())
    const count=slice.length+(pages()>1?1:0)
    while(bar.children.length>count)bar.lastElementChild.remove()
    compact=rows.length>2||rows.length>1&&innerWidth<940
    bar.classList.toggle('compact',compact)
    let selection
    for(const [i,prev] of slice.entries()){
      const live=snapshot?current.find(e=>e.key===prev.key):prev
      const e=live||prev,selected=!!mode&&offset+i===index
      const el=cell(i,e.key),img=el.firstElementChild
      attr(img,'src',e.icon)
      attr(img,'alt',e.name.split(' · ').at(-1))
      attr(el,'class',[e.style,e.negative?'negative':'',selected?'reading':'',live?'':'ended'].filter(Boolean).join(' '))
      const lines=Array.isArray(e.label)?e.label:[e.label]
      while(el.childElementCount>lines.length+1)el.lastElementChild.remove()
      for(const [j,line] of lines.entries()){
        const b=el.children[j+1]||el.appendChild(document.createElement('b'))
        text(b,line)
      }
      const left=e.timer??(e.end>g.time?secondsLeft(e.end,g.time)+'s':'')
      attr(el,'data-timer',live?left:'–')
      attr(el,'aria-label',e.name+' · '+(live?title(e):'Ended'))
      if(selected)selection={e,live}
    }
    if(pages()>1){
      const more=cell(slice.length,'more')
      text(more,(page+1)+'/'+pages()+' ›')
      attr(more,'aria-label','Next effects page')
    }
    if(mode)describe(selection?.e,selection?.live)
    else if(!panel.hidden)panel.hidden=true
  }
  function close(){
    if(!mode)return
    const id=owner
    owner=mode=snapshot=null
    if(id!=null&&bar.hasPointerCapture(id))bar.releasePointerCapture(id)
    paint()
  }
  function select(key,kind){
    const pos=pinned().findIndex(e=>e.key===key)
    if(pos<0)return
    if(!snapshot)snapshot=current
    mode=kind
    index=pos
    paint()
  }
  const hit=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('#buffs [data-effect]')?.dataset.effect
  bar.onpointerdown=e=>{
    if(e.button!==0||owner!=null)return
    const key=e.target.closest('[data-effect]')?.dataset.effect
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
    select(key,e.pointerType==='mouse'?'mouse':'touch')
  }
  bar.onpointermove=e=>{
    if(owner===e.pointerId||owner==null&&e.pointerType==='mouse'&&!e.buttons&&mode!=='keys'){
      const key=hit(e)
      if(key&&(!mode||key!==pinned()[index]?.key))select(key,e.pointerType==='mouse'?'mouse':'touch')
    }
  }
  bar.onpointerleave=()=>{if(owner==null&&mode==='mouse')close()}
  bar.onlostpointercapture=bar.onpointercancel=bar.onpointerup=e=>{if(owner===e.pointerId)close()}
  function key(k,repeat){
    if(k==='f3'){
      if(repeat||owner!=null)return true
      if(mode==='keys')close()
      else{
        if(!snapshot){snapshot=current;index=page*perPage()}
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
        page=Math.floor(index/perPage())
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
    const width=entry.contentRect.width
    const size=parseFloat(getComputedStyle(bar).fontSize)
    const n=Math.max(2,Math.min(slots,Math.floor((width+4)/(size+4))))
    if(n===capacity)return
    capacity=n
    if(mode)page=Math.floor(index/perPage())
    paint()
  })
  observer.observe(bar)
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  return {update,close,key}
}
