import {onPanelClose} from './dialog.js'
import {art} from './heroes.js'
import {commonSkills} from './common.js'
import {laneSymbol} from './lane-info.js'
import {recent} from './history.js'
import {playerRecord} from './player-record.js'

export const chatButton=`<button class="selectChatOpen" aria-label="Team chat" title="Team chat (J)"
  aria-keyshortcuts="J" aria-haspopup="dialog"><img src="assets/select-chat-quick.png" alt=""><span>Chat</span><kbd>J</kbd></button>`

const spellIcon=key=>'assets/skills/common-'+key+'.png'
const spellText=key=>'I’ll use '+commonSkills[key].name+'.'
const laneText=lane=>'I’ll take '+lane+'.'

// Mobile keyboards can cover a fixed dialog without changing the layout
// viewport. Keep the composer and the active tab in the visible area.
function fitKeyboard(dialog,panel){
  const viewport=window.visualViewport
  if(!viewport)return
  function resize(){
    if(!panel.isConnected||!dialog.open)return
    const height=viewport.height
    panel.classList.toggle('aboveKeys',height<innerHeight-50)
    panel.classList.toggle('compactChat',height<220)
    dialog.style.setProperty('--chat-middle',viewport.offsetTop+height/2+'px')
    dialog.style.setProperty('--chat-room',Math.max(1,height-6)+'px')
  }
  resize()
  viewport.addEventListener('resize',resize)
  viewport.addEventListener('scroll',resize)
  onPanelClose(dialog,panel,()=>{
    viewport.removeEventListener('resize',resize)
    viewport.removeEventListener('scroll',resize)
  })
}

// Each menu owns its own conversation. Entries capture the lineup as it
// was when sent, including the original slot before any lane or hero swap.
export function selectionChat(root,dialog,state){
  const open=root.querySelector('.selectChatOpen')
  const bubble=document.createElement('output')
  bubble.className='selectionBubble'
  bubble.hidden=true
  root.append(bubble)
  const log=[]
  let timer,panel,tab,previous=new Map(),reports
  const active=()=>panel?.isConnected&&dialog.open
  function add({sender='You',text,icon}){
    const entry={sender,text,icon}
    log.push(entry)
    if(log.length>60)log.shift()
    if(sender!=='You'&&(!active()||tab!=='history'))open.classList.add('unread')
    return entry
  }
  function announce(message){
    clearTimeout(timer)
    const r=open.getBoundingClientRect()
    bubble.style.left=Math.max(8,r.left+r.width/2-36)+'px'
    bubble.style.top=r.bottom+7+'px'
    bubble.textContent=message
    bubble.hidden=false
    timer=setTimeout(()=>{bubble.hidden=true},3200)
  }
  function history(){
    const list=panel.querySelector('.selectionLog')
    list.replaceChildren()
    if(!log.length){
      const empty=document.createElement('li')
      empty.className='chatEmpty'
      empty.textContent='No messages yet'
      list.append(empty)
    }
    for(const {sender,text,icon,request} of log){
      const item=document.createElement('li')
      item.classList.toggle('mine',sender==='You')
      const who=document.createElement('small'),message=document.createElement('span')
      who.textContent=sender
      message.textContent=text
      if(icon){
        const image=new Image()
        image.alt=''
        image.src=icon
        item.append(image)
      }
      item.append(who,message)
      if(request){
        const help=document.createElement('button')
        help.className='chatHelp'
        help.textContent=request.label
        help.setAttribute('aria-label',request.text)
        help.onclick=()=>{
          dialog.close()
          request.apply()
        }
        item.append(help)
      }
      list.append(item)
    }
    if(tab==='history'){
      open.classList.remove('unread')
    }
  }
  function switchTab(which){
    tab=which
    for(const b of panel.querySelectorAll('[data-chat-tab]'))b.setAttribute('aria-pressed',b.dataset.chatTab===tab)
    const scroll=panel.querySelector('.selectionHistory')
    scroll.hidden=tab!=='history'
    if(!scroll.hidden)scroll.scrollTop=0
    panel.querySelector('.selectionQuick').hidden=tab!=='quick'
    if(tab==='history')history()
  }
  function quick({me,allies,actions=[],requests=[]}){
    const list=panel.querySelector('.selectionQuick')
    const focused=[...list.children].indexOf(document.activeElement)
    const buttons=[]
    function choice(text,icon,action){
      const button=document.createElement('button')
      const image=new Image()
      image.src=icon
      image.alt=''
      button.append(image,text)
      button.onclick=()=>{
        if(action){
          action()
          return
        }
        add({text,icon})
        dialog.close()
        announce(text)
      }
      buttons.push(button)
    }
    for(const {text,hero,apply} of [...actions,...requests.map(m=>m.action)])choice(text,art(hero),()=>{
      dialog.close()
      apply()
    })
    function share(text,icon,answer){
      choice(text,icon,()=>{
        add({text,icon})
        for(const ally of allies){
          const reply=answer(ally)
          if(reply)add({...reply,sender:ally.hero?.name||'Ally '+(ally.slot+1)})
        }
        switchTab('history')
        panel.querySelector('[data-chat-tab=history]').focus({preventScroll:true})
      })
    }
    share(laneText(me.lane),laneSymbol(me.lane,true),ally=>({text:laneText(ally.lane),icon:laneSymbol(ally.lane)}))
    if(me.hero){
      const icon=art(me.hero)
      choice((me.locked?'Playing ':'I want to play ')+me.hero.name+'.',icon)
      if(me.spell)share(spellText(me.spell),spellIcon(me.spell),ally=>ally.spell&&
        {text:spellText(ally.spell),icon:spellIcon(ally.spell)})
      const record=playerRecord(me.hero,reports??=recent())
      if(record.played)choice(`${me.hero.name} · ${record.wins} win${record.wins===1?'':'s'} in ${record.played} match${record.played===1?'':'es'}`,icon)
    }
    choice('Let’s work together!','assets/select-chat-quick.png')
    choice('Good luck, everyone!','assets/select-chat-quick.png')
    list.replaceChildren(...buttons)
    if(focused>=0)buttons[Math.min(focused,buttons.length-1)].focus({preventScroll:true})
  }
  function sync(){
    const data=state(),requests=data.requests||[]
    // A repeated offer after a cancellation is a new message. Only the
    // live entry can open the board's confirmation step.
    for(const entry of previous.values())delete entry.request
    const next=new Map()
    for(const msg of requests){
      const id=msg.sender+' '+msg.text
      const known=previous.get(id)
      const entry=known&&log.includes(known)?known:add(msg)
      entry.request=msg.action
      next.set(id,entry)
    }
    previous=next
    if(active()){
      quick(data)
      clock(data.clock)
      if(tab==='history')history()
    }
  }
  function clock(text){
    if(active())panel.querySelector('.selectionTime').textContent=text
  }
  open.onclick=()=>{
    if(dialog.open)return
    bubble.hidden=true
    dialog.innerHTML=`<section class="selectionChat" aria-label="Team chat">
      <div class="chatBar"><strong>Team chat</strong><small>5v5 · AI</small><b class="selectionTime"></b>
        <button aria-label="Close chat">×</button></div>
      <div class="chatTabs" role="group" aria-label="Messages">
        <button data-chat-tab="quick"><img src="assets/select-chat-quick.png" alt="">Quick chat</button>
        <button data-chat-tab="history"><img src="assets/select-chat-history.png" alt="">History</button>
      </div>
      <div class="selectionQuick"></div>
      <div class="selectionHistory"><ol class="selectionLog" aria-live="polite"></ol></div>
      <form><input type="text" placeholder="Message your team" maxlength="100" aria-label="Team message" autocomplete="off" enterkeyhint="send">
        <button type="submit" disabled aria-label="Send"><img src="assets/select-chat-send.png" alt=""></button>
      </form>
    </section>`
    panel=dialog.firstElementChild
    const input=panel.querySelector('input'),send=panel.querySelector('[type=submit]')
    panel.querySelector('.chatBar button').onclick=()=>dialog.close()
    for(const b of panel.querySelectorAll('[data-chat-tab]'))b.onclick=()=>switchTab(b.dataset.chatTab)
    input.oninput=()=>send.disabled=!input.value.trim()
    panel.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const text=input.value.trim()
      if(!text)return
      const {hero}=state().me
      add({text,icon:hero&&art(hero)})
      input.value=''
      send.disabled=true
      switchTab('history')
      input.focus()
    }
    panel.onkeydown=e=>{
      if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return
      if(e.key==='Escape'){e.preventDefault();dialog.close();return}
      if(e.target===input)return
      if(e.key.toLowerCase()==='j'){e.preventDefault();if(!e.repeat)dialog.close();return}
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        switchTab(tab==='quick'?'history':'quick')
        panel.querySelector('[data-chat-tab='+tab+']').focus()
      }else if(tab==='quick'&&['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault()
        const buttons=[...panel.querySelectorAll('.selectionQuick button')]
        const i=buttons.indexOf(e.target)
        buttons[e.key==='ArrowDown'?(i+1)%buttons.length:i<=0?buttons.length-1:i-1].focus()
      }
    }
    dialog.showModal()
    fitKeyboard(dialog,panel)
    switchTab(open.classList.contains('unread')?'history':'quick')
    sync()
    panel.querySelector('[data-chat-tab='+tab+']').focus({preventScroll:true})
  }
  return {sync,clock,add}
}
