import {voteMotion as clip} from './assets/vote-motion.js'
import {pending,rally,respond,voteDuration} from './surrender.js'

const colors=Object.entries(clip.colors).map(([name,c])=>'--vote-'+name+':'+c).join(';')
export const votePanel=`<section id="vote" hidden style="${colors}" aria-label="Surrender vote">
  <div class="voteFrame"></div>
  <span role="status"><b></b><small class="proposer"></small><small></small></span>
  <div class="ballots" aria-hidden="true">${'<i></i>'.repeat(5)}</div>
  <progress max="${voteDuration}" aria-label="Time to vote"></progress>
  <div class="voteChoices" hidden>
    <div class="voteSlide">
      <button data-vote="yes" aria-keyshortcuts="Shift+Y" title="Agree to surrender (Shift+Y)">Yes</button>
      <button data-vote="no" aria-keyshortcuts="Shift+N" title="Keep playing (Shift+N)">No</button>
      <button data-vote="auto" hidden>Decline all this match</button>
    </div>
    <button data-vote="more" aria-label="More voting options" aria-expanded="false"></button>
    <button data-vote="rally" aria-label="Encourage your team" aria-keyshortcuts="Shift+P"
      title="Encourage your team (Shift+P)" aria-pressed="false"></button>
  </div>
</section>`

export function bindVote(node,g,reduced,signal){
  const slots=node.querySelectorAll('.ballots i')
  const choices=node.querySelector('.voteChoices')
  const bar=node.querySelector('progress')
  const title=node.querySelector('b'),proposer=node.querySelector('.proposer'),label=node.querySelector('small:last-child')
  const buttons=Object.fromEntries([...choices.querySelectorAll('button')].map(b=>[b.dataset.vote,b]))
  const {yes,no,auto,more,rally:cheer}=buttons
  let shown,expanded=false,asking=false
  const motion=()=>!reduced.matches&&g.settings.quality!=='eco'&&!!node.animate
  function play(el,frames,count){
    for(const a of el.getAnimations())a.cancel()
    if(motion())return el.animate(frames,(count-1)*1000/clip.rate)
  }
  function toggle(open,animate){
    expanded=open
    choices.classList.toggle('expanded',open)
    more.setAttribute('aria-expanded',open)
    more.setAttribute('aria-label',open?'Back to Yes or No':'More voting options')
    yes.hidden=no.hidden=open
    auto.hidden=!open
    if(!animate||!motion())return
    const tracks=open?clip.open:clip.close
    for(const name of open?['auto','more']:['yes','no','more']){
      const x=tracks[name]
      const transform=x.map(v=>{
        const t=(v-x.at(-1))/(x[0]-x.at(-1))
        const shift=name==='more'?(open?1:-1)*t*(choices.clientWidth-more.offsetWidth-cheer.offsetWidth):
          (open?1:-1)*t*(name==='auto'?100:200)
        return 'translateX('+shift+(name==='more'?'px':'%')+')'
      })
      play(buttons[name],{transform},x.length)
    }
  }
  function collapse(before,previous,row){
    // The two layouts have different anchors on narrow screens. Interpolate
    // between measured bounds and keep the text at its native pixel size.
    const after=node.getBoundingClientRect()
    const {width,height,actions,scale,title:fade,result}=clip.shrink
    const remaining=(track,i)=>(track[i]-track.at(-1))/(track[0]-track.at(-1))
    const dx=before.left-after.left+(before.width-after.width)/2,dy=before.top-after.top
    const x=width.map((_,i)=>remaining(width,i)),y=height.map((_,i)=>remaining(height,i))
    const sx=x.map(t=>1+t*(before.width/after.width-1))
    const sy=y.map(t=>1+t*(before.height/after.height-1))
    play(node,{transform:x.map((t,i)=>`translate(${dx*t}px,${dy*y[i]}px)`)},width.length)
    play(node.querySelector('.voteFrame'),{transform:sx.map((s,i)=>`scale(${s},${sy[i]})`)},width.length)
    for(const el of [bar,slots[0].parentElement])play(el,{transform:sx.map(s=>`scaleX(${s})`)},width.length)
    play(title.parentElement,{opacity:result},result.length)
    previous.removeAttribute('role')
    previous.setAttribute('aria-hidden','true')
    previous.className='votePrevious'
    node.append(previous)
    play(previous,{opacity:fade},fade.length).finished.then(()=>previous.remove(),()=>previous.remove())
    choices.inert=true
    choices.style.width=row.width+'px'
    choices.style.top=row.top-before.top+'px'
    choices.hidden=false
    const clean=()=>{
      choices.hidden=!asking
      choices.inert=false
      choices.style.width=choices.style.top=''
    }
    play(choices,{opacity:actions,transform:scale.map(s=>`translateX(-50%) scale(${s})`)},actions.length).finished.then(clean,clean)
  }
  function update(){
    const v=g.vote
    node.toggleAttribute('hidden',!v)
    if(!v){shown=null;asking=false;return}
    const fresh=v!==shown
    if(fresh){
      shown=v
      toggle(false,false)
      cheer.setAttribute('aria-pressed','false')
      cheer.disabled=false
    }
    const failed=v.failedAt!=null,question=pending(g)
    const before=asking&&!question&&!fresh&&motion()&&node.getBoundingClientRect()
    const previous=before&&title.parentElement.cloneNode(true)
    const row=before&&choices.getBoundingClientRect()
    const approvals=v.ballots.filter(Boolean).length
    const text=failed?'Vote failed':question?'Surrender?':v.declined?'Declined':'Surrender'
    const name=question?' '+v.initiator:''
    const count=failed?'':' · '+approvals+'/4'
    if(proposer.textContent!==name)proposer.textContent=name
    if(title.textContent!==text)title.textContent=text
    if(label.textContent!==count)label.textContent=count
    if(question!==asking||fresh){
      asking=question
      node.classList.toggle('question',question)
      choices.hidden=!question
      if(before?.width)collapse(before,previous,row)
    }
    if(v.rallied&&!cheer.disabled){
      cheer.setAttribute('aria-pressed','true')
      cheer.disabled=true
    }
    slots.forEach((slot,i)=>{
      const choice=v.ballots[i],mark=choice==null?'':choice?'✓':'×'
      if(slot.textContent!==mark)slot.textContent=mark
      slot.classList.toggle('yes',choice===true)
    })
    bar.value=failed?0:Math.max(0,voteDuration-g.time+v.start)
  }
  function choose(name){
    if(!pending(g)||shown!==g.vote)return
    if(name==='more')toggle(!expanded,true)
    else if(name==='rally')rally(g)
    else respond(g,name==='yes',name==='auto')
    update()
  }
  for(const [name,b] of Object.entries(buttons))b.onclick=()=>choose(name)
  function key(k,repeat){
    if(!pending(g)||shown!==g.vote||!['y','n','p'].includes(k))return false
    if(!repeat)choose(k==='p'?'rally':k==='y'?'yes':'no')
    return true
  }
  reduced.addEventListener('change',()=>{
    if(reduced.matches)for(const a of node.getAnimations({subtree:true}))a.cancel()
  },{signal})
  return {update,key}
}
