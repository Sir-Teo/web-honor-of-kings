// Only for the report's display tables. Keep buttons, scroll containers
// and contacts alive across clock ticks, even when a rank changes places.
function sameRow(node,next){
  if(node.nodeName!==next.nodeName)return false
  if(node.nodeType!==1)return true
  if(node.tagName==='TABLE')return node.className===next.className
  for(const name of ['data-player','data-defeat','data-ping','data-pit','data-rally','data-walk','data-guide','data-boss-guide']){
    if(node.getAttribute(name)!==next.getAttribute(name))return false
  }
  return true
}
function update(parent,source){
  let current=parent.firstChild
  for(const next of Array.from(source.childNodes)){
    if(!current){parent.append(next);continue}
    if(!sameRow(current,next)){
      let match=current.nextSibling
      while(match&&!sameRow(match,next))match=match.nextSibling
      if(!match){parent.insertBefore(next,current);continue}
      parent.insertBefore(match,current)
      current=match
    }
    // A death recap is immutable. An open breakdown, nested attacker
    // details and its damage filter belong to that particular defeat.
    if(current.nodeName!=='DETAILS'&&!current.isEqualNode(next)){
      if(next.nodeType===3)current.data=next.data
      else{
        // The user owns the expanded state of a pit guide.
        const local=name=>name==='aria-expanded'||name==='hidden'&&next.hasAttribute('data-guide')
        for(const name of current.getAttributeNames())
          if(!local(name)&&!next.hasAttribute(name))current.removeAttribute(name)
        for(const {name,value} of next.attributes)
          if(!local(name)&&current.getAttribute(name)!==value)current.setAttribute(name,value)
        update(current,next)
      }
    }
    current=current.nextSibling
  }
  while(current){
    const following=current.nextSibling
    current.remove()
    current=following
  }
}

// Parse only on a visible change. A template leaves images inert until a
// new row actually joins the report. Handlers are bound on the live nodes.
export function displayTable(host,markup,bind){
  let html=markup()
  host.innerHTML=html
  bind?.()
  return ()=>{
    const text=markup()
    if(html===text)return
    html=text
    const template=document.createElement('template')
    // A template won't supply the table context for bare rank rows.
    const rows=host.tagName==='TBODY'
    template.innerHTML=rows?'<table><tbody>'+text+'</tbody></table>':text
    const focus=document.activeElement
    update(host,rows?template.content.querySelector('tbody'):template.content)
    if(focus!==document.activeElement&&host.contains(focus))focus.focus({preventScroll:true})
    bind?.()
  }
}
