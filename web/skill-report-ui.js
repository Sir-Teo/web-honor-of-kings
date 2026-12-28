import {skillReport,shareSkill} from './skill-report.js'
import {sendSignal,signalCooling} from './signals.js'
import {signalAim} from './signal-aim.js'
import {recentCast,reportCast,reportIcon} from './score-signals.js'
import {recentScout,reportScout} from './scout-reports.js'
import {art} from './heroes.js'
import {battleChat} from './battle-chat.js'

export const chatIcon='assets/ping-chat.png'

// Button_Chat in the battle form. Keep pointer capture on the reporting
// control, including when a second finger is already moving the stick.
export function skillReports(root,g,view,signal,allowed,bindCommand,beforeAction,buttonIcon){
  if(g.practice)return
  const controls=root.querySelector('#battleControls')
  controls.insertAdjacentHTML('beforeend',`
    <button id="castReport" hidden aria-keyshortcuts="Shift+Enter">
      <img alt=""><img alt=""><span><strong>Ping</strong><b></b><small>Shift + Enter</small></span><i></i>
    </button>
    <button id="shareSkill" aria-label="Team chat and skill status" aria-keyshortcuts="Enter" aria-pressed="false"
      title="Tap for team chat or drag to a skill, shop, score or target · Enter then ↑ for objectives, skill, B, Tab or number"></button>
    <div id="shareLayer" hidden>
      <div class="shareHint" role="status"></div>
      <div class="shareLine" hidden></div>
    </div>`)
  const button=controls.querySelector('#shareSkill'),layer=controls.querySelector('#shareLayer')
  button.append(buttonIcon(chatIcon))
  const hint=layer.querySelector('.shareHint'),line=layer.querySelector('.shareLine')
  const cast=controls.querySelector('#castReport')
  let shown
  function shareCast(observed,e){
    if(cast.hidden||cast.style.visibility!=='visible'||!layer.hidden||!beforeAction(e)||!available())return
    if(observed?.scouting?reportScout(g,observed):reportCast(g,observed))updateCast()
  }
  // Like a skill upgrade or quick purchase, resolve the exact offer at
  // first contact, even when a second enemy casts before the lift.
  bindCommand(cast,(e,observed)=>shareCast(observed,e),()=>shown)
  function updateCast(){
    const next=layer.hidden&&allowed()?recentCast(g)??recentScout(g):null
    if(!next){
      if(!cast.hidden)cast.hidden=true
      shown=null
      return
    }
    if(shown!==next&&!(shown&&cast.matches(':active'))){
      shown=next
      const {target,icon,label}=shown
      const description='Report '+(shown.text??target.hero.name+' used '+label)
      cast.title=description+' · Shift + Enter'
      cast.setAttribute('aria-label',description)
      cast.classList.toggle('scouting',!!shown.scouting)
      cast.children[0].src=art(target.hero)
      cast.children[1].src=shown.scouting?'assets/signal-'+icon+'.png':reportIcon(icon)
      cast.querySelector('b').textContent=' '+(icon===1242?'Enigma':icon===1227?'Ardent':label)
      if(cast.hidden){
        cast.style.visibility='hidden'
        view.invalidateHud()
      }
      cast.hidden=false
    }
    cast.style.setProperty('--time',Math.max(0,(shown.until-g.time)/(shown.until-shown.at)))
  }
  const targets=new Map()
  for(const [key,selector] of Object.entries({q:'.spell.s0',e:'.spell.s1',r:'.spell.s2',g:'#common',h:'#recovery',t:'#shadow',n:'#moon',y:'#roam',tab:'#score',b:'#shop'})){
    const source=controls.querySelector(selector)
    if(!source)continue
    const mark=document.createElement('button')
    mark.dataset.share=key
    layer.append(mark)
    targets.set(key,{source,mark})
    mark.onpointerdown=e=>start(e,key)
    mark.onclick=e=>{if(!e.detail&&beforeAction(e))send(key)}
  }
  let press,aim,until,reportedControl
  const chat=battleChat(layer,g,close,()=>{until=g.time+5},bindCommand,e=>beforeAction(e)&&available())
  function showChat(){
    const blocks=[...targets.values()].filter(t=>!t.mark.hidden).map(t=>t.rect)
    for(const el of root.querySelectorAll('#shareSkill,#stick,#mini,#pause,.positioned:not(.upgrade),.desktop #portraits button')){
      const rect=el.getBoundingClientRect()
      if(rect.width)blocks.push(rect)
    }
    chat.show(blocks)
  }
  function close(){
    chat.hide()
    press=null
    aim=null
    layer.hidden=line.hidden=true
    button.setAttribute('aria-pressed','false')
  }
  function available(){
    return g.player.hp>0&&g.winner===null&&!(g.shareReady>g.time)&&allowed()
  }
  function changedGear(key,report){
    if(key==='b')return press&&press.gear!==report?.image
    // Auto-buy or a change of roaming owner can replace a live button.
    // Never send a different item's status from the original touch target.
    if(key==='n'||key==='y')return targets.get(key).image!==report?.image
    return false
  }
  function send(key){
    if(available()&&!changedGear(key,skillReport(g,key)))shareSkill(g,key)
    close()
  }
  function preview(){
    const report=aim&&skillReport(g,aim)
    if(press?.moved)press.location=aim?null:location(press.lastX,press.lastY)
    const changed=changedGear(aim,report)
    hint.classList.toggle('changed',!!(changed||press?.location?.expired))
    const text=changed?'Build changed · Release to cancel':report?report.name+' · '+report.state:press?.location?.label||
      (press?.moved?'Release here to cancel':root.classList.contains('desktop')?'Skill key · B for gear · Tab for team gold':'Choose a skill, shop or score')
    if(hint.textContent!==text)hint.textContent=text
  }
  function open(drag=false){
    if(!available())return
    until=g.time+5
    layer.hidden=false
    updateCast()
    button.setAttribute('aria-pressed','true')
    // Align transparent hit targets with the actual ability controls, even
    // on custom layouts. A tap here cannot reach a cast or upgrade handler.
    for(const [key,target] of targets){
      const {source,mark}=target,r=source.getBoundingClientRect()
      const report=skillReport(g,key)
      target.image=report?.image
      target.x=r.left+r.width/2
      target.y=r.top+r.height/2
      target.rect=r
      mark.hidden=!r.width||!report
      mark.classList.remove('selected')
      if(mark.hidden)continue
      mark.setAttribute('aria-label','Share '+report.name)
      Object.assign(mark.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
    }
    preview()
    if(!drag)showChat()
  }
  function location(x,y){
    const el=document.elementFromPoint(x,y)
    const field=el?.id==='overlay'
    const type=field?'field':'auto'
    const old=press.location
    // Compare screen contacts. A moving camera or target can change the
    // projected world point while the player holds their finger still.
    const held=old&&Math.hypot(old.x-x,old.y-y)<2
    const cancel=()=>held?{x:old.x,y:old.y,expired:true,label:'Target changed · Slide to aim again'}:null
    if(held&&old.expired)return old
    if(!field&&el?.id!=='mini'||held&&old.type!==type)return cancel()
    let point
    if(field){
      const enemy=view.pickEnemy(x,y)
      point=enemy||view.groundPoint(x,y)
    }else{
      const r=el.getBoundingClientRect()
      point={x:100*(x-r.left)/r.width,y:100*(y-r.top)/r.height}
    }
    if(point.x<0||point.x>100||point.y<0||point.y>100)return cancel()
    const mark=held?old:{x,y,type,aim:signalAim(g,type,point)}
    const call=mark.aim.read(point)
    if(!call)return cancel()
    const empty=field&&call.type==='caution'&&!call.brushWarning
    mark.point=empty?null:point
    mark.label=empty?null:signalCooling(g)?'Signal cooling down':call.label
    return mark
  }
  function ready(e){
    return allowed()&&beforeAction(e)&&available()
  }
  function start(e,key){
    if(e.button!==0||press||!ready(e))return
    e.preventDefault()
    const armed=!layer.hidden
    if(!armed)open(true)
    else chat.hide()
    const r=button.getBoundingClientRect()
    press={id:e.pointerId,armed,key,x:e.clientX,y:e.clientY,cx:r.left+r.width/2,cy:r.top+r.height/2}
    e.currentTarget.setPointerCapture(e.pointerId)
    track(e)
  }
  function track(e){
    if(press?.id!==e.pointerId)return
    const x=e.clientX,y=e.clientY
    if(Math.hypot(x-press.x,y-press.y)>8)press.moved=true
    let next=press.key
    if(press.moved){
      let best=Infinity
      next=null
      for(const [key,target] of targets){
        if(target.mark.hidden)continue
        const d=Math.hypot(x-target.x,y-target.y),r=target.rect
        const hit=key==='tab'||key==='b'?x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom:d<=r.width/2+4
        if(hit&&d<best){best=d;next=key}
      }
      press.lastX=x
      press.lastY=y
      const dx=x-press.cx,dy=y-press.cy
      line.hidden=false
      Object.assign(line.style,{left:press.cx+'px',top:press.cy+'px',width:Math.hypot(dx,dy)+'px',
        transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
    }
    if(aim!==next){
      targets.get(aim)?.mark.classList.remove('selected')
      aim=next
      if(aim==='b')press.gear=skillReport(g,'b')?.image
      targets.get(aim)?.mark.classList.add('selected')
    }
    preview()
  }
  button.onpointerdown=e=>start(e)
  function toggle(e){
    if(!layer.hidden)close()
    else if(ready(e))open()
    else return false
    return true
  }
  button.onclick=e=>{if(!e.detail)toggle(e)}
  for(const el of [button,layer]){
    el.onpointermove=track
    el.onlostpointercapture=el.onpointercancel=e=>{if(press?.id===e.pointerId)close()}
  }
  // A switch from mouse to touch moves the dock. WebKit can then
  // deliver the release over a different control despite pointer capture.
  root.addEventListener('pointerup',e=>{
    if(press?.id!==e.pointerId)return
    if(!button.contains(e.target)&&!layer.contains(e.target))e.stopPropagation()
    if(!beforeAction(e)||!available())return close()
    track(e)
    reportedControl=targets.get(aim)?.source
    if(aim)send(aim)
    else if(press.location?.expired){
      g.notice('Target changed · Signal canceled')
      close()
    }else if(press.location?.point){
      const {type,point}=press.location
      if(available()&&sendSignal(g,type,point))g.shareReady=g.time+1
      close()
    }else if(press.armed||press.moved)close()
    else{
      press=null
      showChat()
    }
  },{signal,capture:true})
  // Chromium can hit-test the touch click after pointerup has hidden the
  // marker, exposing the cast button. Discard only that compatibility click.
  root.addEventListener('click',e=>{
    if(!e.detail||!reportedControl?.contains(e.target))return
    reportedControl=null
    e.preventDefault()
    e.stopImmediatePropagation()
  },{signal,capture:true})
  root.addEventListener('pointerdown',e=>{
    reportedControl=null
    if(layer.hidden||layer.contains(e.target)||button.contains(e.target)||e.target.closest('#stick'))return
    close()
  },{signal,capture:true})
  function key(k,e){
    const {repeat,shiftKey}=e
    if(k==='enter'&&shiftKey&&layer.hidden){
      if(!repeat)shareCast(shown,e)
      return true
    }
    if(k==='enter')return repeat?!layer.hidden||available():toggle(e)
    if(layer.hidden)return false
    if(k==='escape'){close();return true}
    if(!press&&chat.key(k,e))return true
    if(!targets.has(k))return false
    if(!repeat&&!press&&beforeAction(e))send(k)
    return true
  }
  // Do not steal taps from a custom skill, stick or attack target. The
  // keyboard shortcut stays available if the player occupies this slot.
  function fit(){
    const r=button.getBoundingClientRect()
    const covered=!root.classList.contains('desktop')&&r.width&&
      [...controls.querySelectorAll('.positioned:not(.upgrade)')].some(el=>{
        const b=el.getBoundingClientRect()
        return b.width&&Math.hypot(b.left+b.width/2-r.left-r.width/2,b.top+b.height/2-r.top-r.height/2)<(b.width+r.width)/2
      })
    button.style.visibility=covered?'hidden':''
  }
  const size=new ResizeObserver(fit)
  size.observe(button)
  signal.addEventListener('abort',()=>size.disconnect(),{once:true})
  function refreshSkill(slot){
    if(layer.hidden)return
    const key='qer'[slot],report=skillReport(g,key)
    if(report)targets.get(key).mark.setAttribute('aria-label','Share '+report.name)
  }
  function update(){
    updateCast()
    button.classList.toggle('cooling',g.shareReady>g.time)
    if(layer.hidden)return
    if(!available()||!button.getClientRects().length||!press&&g.time>=until)close()
    else{preview();chat.update()}
  }
  return {close,key,update,fit,refreshSkill,get open(){return !layer.hidden}}
}
