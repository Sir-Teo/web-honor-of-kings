import {showPlayerRecord} from './player-record.js'
import {BanPick} from './ban-pick.js'
import {banDisplay,boardHeading,boardIntro} from './ban-display.js'
import {banPickStage} from './ban-pick-stage.js'
import {heroes,art,matchTeams,skillIcon} from './heroes.js'
import {matchesHero,heroBust,poseCards} from './gallery.js'
import {heroTotals,recent} from './history.js'
import {wantedHeroes,frequentHeroes} from './wanted.js'
import {editPreferences,wantedBar,banBar} from './wanted-ui.js'
import {emblem} from './proficiency.js'
import {animateSwap,laneSymbol,positions,assigned} from './lanes.js'
import {commonSkills,selectedSpell} from './common.js'
import {chatButton,selectionChat} from './select-chat.js'
import {spellFor} from './loadouts.js'
import {chooseLoadoutSpell,editLoadouts,loadoutLabel} from './loadout-ui.js'
import {editArcana} from './arcana-ui.js'
import {showAttributes} from './attributes-ui.js'
import {showSkillPreview} from './skill-preview-ui.js'
import {passiveIcon} from './passives.js'
import {sound,stopSounds} from './audio.js'
import {speaker} from './voices.js'

const blue='blue',red='red'
const icon=(name,alt='')=>`<img alt="${alt}" src="assets/bp-${name}.png">`
const laneIcon=(name,active=false)=>`<img class="bpLane" alt="" src="${laneSymbol(name,active)}">`
const portrait=h=>`<img class="bpPortrait" src="${art(h)}" alt="">`
const label=lane=>lane.replace(' Lane','')

function tradePanel(pair,kind,spell){
  const lane=kind==='lanes'
  const cell=(h,me)=>`<div class="bpRecipient">
      <small>${me?'You':'Ally'}</small>
      ${lane?`<span class="bpBranch">${laneIcon(h.lane,me)}</span>`:portrait(h)}
      <b>${h.name}</b><span>${h.lane}</span>
    </div>`
  return `<div class="bpTradeMode" role="group" aria-label="What to swap">
      <button data-trade="heroes" aria-keyshortcuts="H" aria-pressed="${!lane}">Heroes</button>
      <button data-trade="lanes" aria-keyshortcuts="L" aria-pressed="${lane}">Lanes</button>
    </div>
    <div class="bpTradePair" aria-live="polite">
      ${cell(pair[0],true)}${icon('swap-'+kind)}${cell(pair[1],false)}
    </div>
    <div class="bpTradeSpell">Your skills · <img alt="" src="assets/skills/common-${spell}.png">${commonSkills[spell].name}</div>`
}

function teamPanel(side){
  return `<aside data-side="${side}" aria-label="${side?'Opponents':'Your team'}">
    <div class="bpBans"></div>
    ${Array.from({length:5},(_,i)=>`<button class="bpSlot" data-seat="${i}"></button>`).join('')}
  </aside>`
}

function banBubble(hero,seat,me){
  return `<span class="bpBubble">
    <span class="bpBubbleText"><b>${hero.name}</b>
      <span>${me?'Cancel':'Help ban'} <kbd>${seat+1}</kbd></span>
    </span>
    <span class="bpBubbleFace">${portrait(hero)}${icon('ban-red')}</span>
  </span>`
}

export function banPick(root,dialog,setup,settings,save,back,play){
  const frequent=frequentHeroes(recent())
  let manual=wantedHeroes(settings.wanted)
  const draft=new BanPick({...setup,wanted:manual.length?manual:frequent,
    banPresets:wantedHeroes(settings.banPresets),autoBan:settings.autoBan})
  if(manual.length&&!setup.fixedLane)draft.plan(manual[0])
  const all=s=>[...root.querySelectorAll(s)],$=s=>root.querySelector(s)
  const events=new AbortController(),{signal}=events
  root.className='banPick'
  root.innerHTML=`<header class="bpBar">
    <span class="selectionLeft"><button id="bpExit" aria-keyshortcuts="Escape">‹ Lobby</button>${chatButton}</span>
    <div aria-live="polite"><h1></h1><small></small></div>
    <button id="bpSide" aria-keyshortcuts="F" title="Change first pick (F)"></button>
    <span id="bpTurn" hidden></span></header>
    <div class="bpArena">
      ${teamPanel(0)}
      <section class="bpCenter">
        <nav aria-label="Filter heroes">
          <button data-filter="">All</button>
          ${positions.map(([name])=>`<button data-filter="${name}" aria-label="${name}">${laneIcon(name)}<span>${label(name)}</span></button>`).join('')}
          <button id="bpFind" aria-keyshortcuts="/" title="Find a hero (/)">Find</button>
          <select id="bpLane" aria-label="Lane" hidden>
            <option value="">All lanes</option>
            ${positions.map(([name])=>`<option value="${name}">${label(name)}</option>`).join('')}
          </select>
          <input id="bpQuery" type="search" aria-label="Find a hero" placeholder="Find a hero" enterkeyhint="go" autocomplete="off" spellcheck="false" hidden>
          <button id="bpSaved" title="Favorites only" aria-label="Favorites only" aria-pressed="false"><img src="assets/favorite.png" alt=""></button>
          <button id="bpClose" aria-label="Close search" hidden>×</button>
        </nav>
        <div id="bpGrid">${heroes.map(h=>`<button data-hero="${h.id}" title="${h.name} · ${h.lane}">
          ${heroBust(h)}${laneIcon(h.lane)}<span>${h.name}</span><i></i></button>`).join('')}</div>
        <div id="bpEmpty" hidden><p role="status"></p><button>Show all heroes</button></div>
        <section id="bpReady" hidden>
          <div id="bpStage" role="button" tabindex="0" aria-keyshortcuts="Space Enter ArrowLeft ArrowRight" title="Tap or press Space to attack · Drag or use the arrow keys to rotate">
            <span aria-hidden="true"><kbd>Space</kbd></span>
          </div>
          <div id="bpBuild"></div>
        </section>
      </section>
      ${teamPanel(1)}
    </div>
    <footer class="bpFooter"><div id="bpChoice"></div>
      <div id="bpWanted" class="bpShortcuts" role="group" aria-label="Hero preferences" hidden></div>
      <div id="bpBanList" class="bpShortcuts" role="group" aria-label="Ban presets" hidden></div>
      <div id="bpKeys" aria-hidden="true"></div>
      <button id="bpCancel" hidden>Cancel</button><button class="gold" id="bpConfirm" aria-keyshortcuts="Enter"></button>
    </footer>`
  const grid=$('#bpGrid'),ready=$('#bpReady'),confirm=$('#bpConfirm'),timer=$('#bpTurn')
  const cards=all('[data-hero]'),sides=all('[data-side]'),filters=all('[data-filter]')
  const disposeCards=poseCards(grid,cards)
  const query=$('#bpQuery'),laneMenu=$('#bpLane'),saved=$('#bpSaved'),empty=$('#bpEmpty')
  const favorites=settings.favorites,totals=heroTotals()
  const showWanted=wantedBar($('#bpWanted'),()=>{
    if(draft.phase!=='intent')return
    editPreferences(dialog,{saved:manual,frequent,totals},list=>{
      manual=list
      settings.wanted=list.map(h=>h.id)
      save()
      draft.wanted=manual.length?manual:frequent
      const preferred=draft.fixedLane?draft.wanted.find(h=>h.lane===draft.lane):draft.wanted[0]
      chooseWanted(preferred||draft.preferred)
    })
  },chooseWanted,()=>{
    if(draft.phase!=='intent')return
    editPreferences(dialog,{ban:true,saved:draft.banPresets,autoBan:draft.autoBan,totals},(list,enabled)=>{
      settings.banPresets=list.map(h=>h.id)
      draft.banPresets=list
      draft.autoBan=settings.autoBan=enabled
      save()
      confirm.focus({preventScroll:true})
    })
  })
  const showBans=banBar($('#bpBanList'),chooseWanted)
  function chooseWanted(hero){
    filter=''
    onlySaved=false
    selectHero(hero)
    const card=cards[heroes.indexOf(hero)]
    card.focus({preventScroll:true})
    card.scrollIntoView({block:'nearest'})
  }
  let selected=draft.preferred,filter='',displaced='',trading=null,deadline=0,timeout,pausedAt,starting=false,preview
  let onlySaved=false
  let helping=null
  const color=side=>draft.first===side?blue:red
  let tradeKind='heroes'
  let dismissBans
  const chat=selectionChat(root,dialog,()=>{
    const ban=draft.phase==='ban',hero=draft.player||(ban?draft.preferred:selected)
    const me={hero,lane:draft.lane,spell:hero&&spellFor(assigned(hero,draft.lane),settings),locked:!!draft.player}
    const allies=draft.lanes[0].map((lane,slot)=>{
      const hero=draft.picks[0][slot]
      return {lane,slot,hero,spell:hero&&selectedSpell(hero)}
    }).filter(a=>a.slot!==draft.seat)
    const actions=[],requests=[]
    const help=$('#bpHelp')
    if(help&&selected)actions.push({hero:selected,text:help.getAttribute('aria-label'),apply:()=>help.click()})
    else if(ban&&draft.suggestedBan)actions.push({hero:draft.suggestedBan,
      text:'Cancel ban request · '+draft.suggestedBan.name,apply:()=>suggest(null)})
    if(!dismissBans)for(const [slot,h] of ban?draft.banRequests:draft.helpRequests(selected)){
      const verb=ban?'ban':'pick'
      const action={hero:h,label:'Help '+verb,text:'Help '+verb+' · '+h.name+' · Ally '+(slot+1),apply:()=>{
        if(helping!==slot)selectSeat(slot)
        confirm.focus({preventScroll:true})
      }}
      requests.push({sender:'Ally '+(slot+1),text:'Please '+verb+' '+h.name+'.',icon:art(h),action})
    }
    return {me,allies,requests,actions,clock:draft.seconds&&!timer.hidden?timer.textContent+'s':''}
  })
  function leave(cancelWarming=false){
    dismissBans?.()
    dismissBans=null
    clearTimeout(timeout)
    events.abort()
    disposeCards()
    preview?.dispose(cancelWarming)
    stopSounds()
  }
  $('#bpExit').onclick=()=>{leave(true);back()}
  $('#bpSide').onclick=()=>{draft.plan(selected,draft.seat,1-draft.first);render()}
  $('#bpCancel').onclick=()=>{trading=null;render()}
  function search(open){
    // WebKit can keep delivering keystrokes to the hidden search field
    // until the next layout after an automatic pick.
    if(!open){
      query.blur()
      laneMenu.blur()
    }
    if(open&&helping!=null){
      helping=null
      render()
    }
    for(const button of filters)button.hidden=open
    $('#bpFind').hidden=open
    query.hidden=laneMenu.hidden=$('#bpClose').hidden=!open
    if(open){
      query.focus({preventScroll:true})
      renderFooter()
    }
    else query.value=''
  }
  function filterGrid(){
    renderGrid()
    renderFooter()
    grid.scrollTop=0
  }
  for(const button of filters)button.onclick=()=>{
    filter=button.dataset.filter
    filterGrid()
  }
  $('#bpFind').onclick=()=>search(true)
  function closeSearch(){
    search(false)
    filterGrid()
    $('#bpFind').focus({preventScroll:true})
  }
  $('#bpClose').onclick=closeSearch
  query.oninput=filterGrid
  laneMenu.onchange=()=>{filter=laneMenu.value;filterGrid()}
  saved.onclick=()=>{onlySaved=!onlySaved;filterGrid()}
  empty.querySelector('button').onclick=()=>{
    filter=''
    onlySaved=false
    closeSearch()
  }
  function selectSeat(i){
    if(i===draft.seat&&draft.requested&&draft.phase==='intent')return toggleHelp()
    if(draft.phase==='intent')draft.plan(selected,i)
    else if(draft.phase==='pick'||draft.phase==='ban'){
      if(draft.waiting)return toggleHelp()
      if(draft.phase==='ban'&&i===draft.seat&&draft.suggestedBan)return suggest(null)
      const offers=draft.mine?draft.helpRequests(selected):draft.banRequests
      if(!offers.has(i))return
      if(!query.hidden)search(false)
      helping=helping===i?null:i
      confirm.focus({preventScroll:true})
    }
    else if(draft.phase==='ready'){
      if(trading==null)tradeKind='heroes'
      trading=i===draft.seat||i===trading?null:i
    }
    render()
  }
  function suggest(hero){
    if(!draft.suggestBan(hero))return
    chat.add({text:hero?'Please ban '+hero.name+'.':'Ban request canceled.',icon:hero&&art(hero)})
    helping=null
    if(hero)selected=null
    render()
    if(!confirm.disabled)confirm.focus({preventScroll:true})
    else (hero?sides[0].querySelector('.me'):$('#bpFind')).focus({preventScroll:true})
  }
  function toggleHelp(){
    if(!draft.canRequest||!selected||dismissBans)return
    if(draft.requested)draft.requested=null
    else if(!draft.requestHelp(selected))return
    chat.add({text:draft.requested?'Please pick '+selected.name+' for me.':'Pick request canceled.',icon:art(selected)})
    render()
    confirm.focus({preventScroll:true})
  }
  for(const b of sides[0].querySelectorAll('[data-seat]'))b.onclick=()=>selectSeat(+b.dataset.seat)
  function renderSide(el,team){
    const c=color(team),intent=draft.phase==='intent',done=draft.phase==='ready'
    const requests=!team&&draft.helpRequests(selected)
    const ban=!team&&draft.phase==='ban',bans=ban&&draft.banRequests
    el.dataset.color=c
    el.querySelector('.bpBans').innerHTML=`<b>${team?'Enemy':'Allies'}</b>`+
      Array.from({length:3},(_,i)=>{
        const h=draft.bans[team][i]
        return `<span title="${h?h.name+' banned':'Ban '+(i+1)}">${h?portrait(h):''}${icon('ban-'+c,h?h.name+' banned':'')}</span>`
      }).join('')
    el.querySelectorAll('[data-seat]').forEach((b,i)=>{
      const me=!team&&i===draft.seat,lane=draft.lanes[team][i],pick=draft.picks[team][i]
      const active=draft.team===team&&i===draft.picks[team].length
      const offer=requests&&requests.get(i)
      const request=ban&&(me?draft.suggestedBan:bans.get(i))
      const asking=me&&draft.requested&&draft.phase!=='ban'
      const hero=pick||offer||(me?(selected&&draft.phase==='pick'?selected:draft.preferred):null)
      const shown=pick||hero&&draft.remaining.includes(hero)
      const canTrade=!team&&done&&!me
      b.disabled=!!team||!(intent||canTrade||offer||asking||request)
      b.classList.toggle('me',me)
      b.classList.toggle('current',active)
      b.classList.toggle('trading',!team&&i===trading)
      b.classList.toggle('helping',!team&&i===helping)
      b.classList.toggle('asking',!!asking)
      b.classList.toggle('offering',!!offer)
      b.classList.toggle('banRequest',!!request)
      b.dataset.pick=pick?.id??''
      if(request){
        b.title=(me?'Cancel your ban request':'Review ban request from ally '+(i+1))+' · '+request.name
        b.setAttribute('aria-label',b.title)
        b.innerHTML=banBubble(request,i,me)
        return
      }
      const action=offer?'Help pick for ally '+(i+1):asking?'Cancel help request':
        intent&&!team?'Choose position '+(i+1):canTrade?'Swap with '+pick.name:me?'You':team?'Enemy':'Ally'
      b.title=[action,lane,shown?hero.name:'',active?'Choosing':''].filter(Boolean).join(' · ')
      b.setAttribute('aria-label',b.title)
      const help=offer||asking?`<span class="bpHelpStrip">${icon('help-pick')}<span>${offer?'Help pick':'Cancel'}</span></span>`:''
      b.innerHTML=`<span class="bpSlotClip"><span class="bpSlotContent"><span class="bpSeatFace">
          ${shown?portrait(hero):icon('empty')}
          ${laneIcon(lane,me)}${help}
        </span><div><b>${me?'You':shown?hero.name:active?'Choosing…':'Pick '+(i+1)}</b>
        <small>${me&&shown?hero.name:lane}</small></div>
        <i>${canTrade?icon('swap-heroes'):pick?icon('lock-'+c):i+1}</i></span></span>`
    })
  }
  function renderGrid(){
    const criteria={lane:filter,query:query.value,favorites:onlySaved}
    grid.classList.toggle('filtered',!!filter||onlySaved||!!query.value.trim())
    laneMenu.value=filter
    saved.setAttribute('aria-pressed',onlySaved)
    saved.firstChild.src=onlySaved?'assets/favorite-on.png':'assets/favorite.png'
    for(const b of filters)b.setAttribute('aria-pressed',b.dataset.filter===filter)
    grid.querySelector('.bpBio')?.remove()
    const results=[]
    cards.forEach((b,i)=>{
      const h=heroes[i],ban=draft.bans.findIndex(side=>side.includes(h))
      const team=draft.picks.findIndex(side=>side.some(u=>u.id===h.id))
      const protectedPick=draft.phase==='ban'&&h===draft.preferred
      b.hidden=!matchesHero(h,criteria,favorites)
      b.disabled=ban!==-1||team!==-1||protectedPick||!!draft.player
      b.classList.toggle('taken',ban!==-1||team!==-1)
      b.classList.toggle('recommend',draft.phase==='pick'&&h.lane===draft.lane&&!b.disabled)
      b.setAttribute('aria-pressed',selected===h)
      const status=ban!==-1?'Banned':team!==-1?'Picked':protectedPick?'Your preference':''
      if(!b.hidden)results.push({b,h,status})
      b.setAttribute('aria-label',[h.name,h.lane,status].filter(Boolean).join(' · '))
      b.querySelector('i').innerHTML=ban!==-1?icon('ban-'+color(ban)):team!==-1?icon('lock-'+color(team)):protectedPick?icon('ready'):''
    })
    const count=results.length
    grid.style.setProperty('--matches',Math.max(1,count))
    empty.hidden=count>0
    grid.hidden=!empty.hidden
    if(!empty.hidden)empty.firstChild.textContent=onlySaved&&!favorites.length?
      'Save favorites with the heart in Heroes.':'No matching heroes'
    grid.classList.toggle('single',count===1)
    if(count===1){
      const {b,h,status}=results[0],points=totals[h.id]
      const skills=h.skills.map((_,i)=>skillIcon(h,i)).join('')+(h.id===153?skillIcon(h,3):'')
      b.insertAdjacentHTML('beforeend',`<div class="bpBio">
        <b>${h.name}</b><small>${h.role} · ${h.lane}</small>
        <div>${passiveIcon(h)}${skills}</div>
        <strong>${status||(points?emblem(points)+points+' pts':h===selected?'Selected':'')}</strong>
      </div>`)
    }
  }
  function selectHero(h){
    const searching=!query.hidden
    if(searching)search(false)
    if(draft.phase==='intent')draft.plan(h)
    if(draft.phase==='pick'&&draft.requested!==h)draft.requested=null
    helping=null
    displaced=''
    selected=h
    render()
    if(searching)cards[heroes.indexOf(h)].scrollIntoView({block:'nearest'})
  }
  cards.forEach((b,i)=>b.onclick=()=>selectHero(heroes[i]))
  function renderReady(){
    const h=draft.player,pair=draft.tradePreview(trading,tradeKind)
    const focus=pair?pair[0]:h,spell=spellFor(focus,settings)
    const skills=focus.skills.map(([name])=>name)
    if(focus.id===153)skills.push('Shadow')
    preview??=banPickStage($('#bpStage'),settings)
    preview.warm(draft.picks.flat().map(h=>h.id))
    preview.show(focus)
    $('#bpBuild').innerHTML=`${pair?tradePanel(pair,tradeKind,spell):`<section class="bpHero">
        ${portrait(focus)}
        <div><small>Your hero</small>
          <h2><button class="recordOpen" aria-haspopup="dialog" aria-keyshortcuts="I" title="Your record (I)" aria-label="Your record with ${focus.name}">${focus.name}</button></h2><span>${focus.role} · ${draft.lane}</span></div>
      </section>`}
      <div class="bpSkills">
        ${skills.map((name,i)=>`<button title="${name}" aria-label="${name}">${skillIcon(focus,i)}</button>`).join('')}
        <button aria-label="Passive">${passiveIcon(focus)}</button>
      </div>
      ${pair?'':
        `<button id="bpGear" aria-keyshortcuts="B">${loadoutLabel(h,settings)}</button>
        <div class="bpOptions">
          <button id="bpSpell" aria-keyshortcuts="G"><img alt="" src="assets/skills/common-${spell}.png">${commonSkills[spell].name}</button>
          <button id="bpArcana" aria-keyshortcuts="A"><img alt="" src="assets/arcana-slot.png">Arcana</button>
          <button id="bpMatch" aria-keyshortcuts="S"><img alt="" src="assets/stats.png">Matchup</button>
        </div>`}`
    all('.bpSkills button').forEach((b,i)=>{
      b.onclick=()=>showSkillPreview(dialog,focus,i,settings,save)
    })
    if(pair){
      animateSwap($('.bpTradePair'),settings)
      for(const b of all('[data-trade]'))b.onclick=()=>{
        if(tradeKind!==b.dataset.trade){
          tradeKind=b.dataset.trade
          renderReady()
          renderFooter()
        }
        confirm.focus({preventScroll:true})
      }
      return
    }
    $('.recordOpen').onclick=()=>showPlayerRecord(dialog,h,settings)
    $('#bpGear').onclick=()=>editLoadouts(dialog,h,settings,()=>{save();renderReady()})
    $('#bpSpell').onclick=()=>chooseLoadoutSpell(dialog,h,settings,()=>{save();renderReady()})
    $('#bpArcana').onclick=()=>editArcana(dialog,h,settings.arcana,save)
    $('#bpMatch').onclick=()=>showAttributes(dialog,h,settings,{
      teams:matchTeams(h,draft.lineup().pool),playerSpell:spell,botSpells:{},botLoadouts:{}
    })
  }
  function render(){
    const {phase,team,mine,waiting,lane}=draft
    const done=phase==='ready',intent=phase==='intent',ban=phase==='ban'
    root.dataset.phase=phase
    root.dataset.turn=waiting?'bot':mine?'player':phase
    const turn=team==null?null:draft.picks[team].length+1
    const action=intent?'Show your hero':ban?'Ban a hero':done?'Final preparations':
      mine?'Your pick':team?'Enemy picking':'Ally picking'
    $('.bpBar h1').textContent=action
    $('.bpBar small').textContent=intent?'Choose a hero and an allied slot':
      ban?'Three bans per team':done?(trading==null?'Choose an ally to swap heroes or lanes':'After the swap'):
      mine?displaced||'Choose for '+lane:'Pick '+turn+' · '+draft.lanes[team][turn-1]
    if(ban&&helping!=null){
      $('.bpBar h1').textContent='Help ban?'
      $('.bpBar small').textContent='Ally '+(helping+1)+' · '+draft.banRequests.get(helping).name
    }else if(ban&&draft.suggestedBan){
      $('.bpBar small').textContent='Ban requested · '+draft.suggestedBan.name
    }else if(helping!=null){
      $('.bpBar h1').textContent='Help pick?'
      $('.bpBar small').textContent='You pick '+['1st','2nd','3rd','4th','5th'][helping]+' · '+lane
    }else if(draft.requested&&!ban){
      $('.bpBar small').textContent='Help requested · '+draft.requested.name
    }
    $('#bpSide').hidden=!intent
    $('#bpSide').textContent=draft.first?'Pick second ⇄':'Pick first ⇄'
    timer.hidden=intent
    if(!draft.seconds)timer.innerHTML=done?icon('ready','Ready'):icon('vs','VS')
    sides.forEach(renderSide)
    grid.hidden=$('.bpCenter nav').hidden=done
    if(done)empty.hidden=true
    ready.hidden=!done
    if(done)renderReady()
    else renderGrid()
    renderFooter()
    chat.sync()
  }
  function firstMatch(){
    return cards.find(b=>!b.hidden&&!b.disabled)
  }
  function renderFooter(){
    const {phase,waiting,mine,lane}=draft
    const done=phase==='ready',intent=phase==='intent',ban=phase==='ban'
    const searching=!query.hidden&&!draft.player
    const offer=helping!=null&&(ban?draft.banRequests:draft.helpRequests(selected)).get(helping)
    const h=offer||(searching?heroes[cards.indexOf(firstMatch())]:draft.player||selected)
    const fallback=ban&&(selected||draft.timeoutBan)
    const note=offer&&ban?'On timeout · '+(fallback?.name||'Auto ban'):
      offer?'Ally '+(helping+1)+' · '+h.lane:searching?(h?h.lane:'No available match'):done?settings.difficulty+' AI · 5v5':
      ban?(!h&&draft.timeoutBan?'On timeout · '+draft.timeoutBan.name:'Banned for both teams'):
      intent?'Pick '+(draft.seat+1)+' · '+lane:draft.player?'Locked in · '+lane:displaced&&!h?displaced:
      h&&h.lane!==lane?'Off lane · '+lane:lane
    const ask=(draft.canRequest||ban&&!offer)&&h&&!searching&&!dismissBans
    const cancel=ban?draft.suggestedBan===h:!!draft.requested
    const verb=cancel?'Cancel':ban&&draft.suggestedBan?'Replace':'Ask'
    const suffix=cancel||verb==='Replace'?' request':ban?' to ban':' for pick'
    const title=verb+suffix
    $('#bpChoice').innerHTML=`${h?portrait(h):icon(ban?'ban-'+color(0):'empty')}
      <div><b>${h?.name||'Select a hero'}</b><small>${note}</small></div>
      ${ask?`<button id="bpHelp" aria-keyshortcuts="H" aria-pressed="${cancel}"
        aria-label="${title} · ${h.name}" title="${title} · ${h.name} (H)">
        ${icon(ban?'ban-red':'help-pick')}<span>${verb}<span>${suffix}</span></span><kbd>H</kbd>
      </button>`:''}`
    if(ask)$('#bpHelp').onclick=ban?()=>suggest(cancel?null:h):toggleHelp
    renderShortcuts(searching)
    showWanted(draft,selected,!query.hidden||!!dismissBans)
    showBans(draft,selected,!query.hidden)
    $('#bpCancel').hidden=trading==null
    confirm.disabled=(ban||searching)&&!h
    confirm.classList.toggle('bpHelpBan',!!(ban&&offer))
    confirm.textContent=offer?(ban?'Help ban':'Help pick'):searching?'Select':intent?'Show pick':ban?'Ban':mine?'Lock in':waiting?draft.player?'Finish picks':'Skip to pick':
      trading==null?'Start battle':'Swap '+tradeKind
  }
  function renderShortcuts(searching){
    const {phase,waiting}=draft
    const shortcuts=!query.hidden?[...(searching?[['Enter','Select']]:[]),['Esc','Close search']]:phase==='ready'?(trading==null?
      [['1–5','Swap'],['B','Gear'],['G','Spell'],['A','Arcana'],['S','Matchup']]:
      [['1–5','Ally'],['H','Heroes'],['L','Lanes'],['Esc','Cancel'],['Enter','Swap']]):
      [...(draft.player?[]:[['← ↑ ↓ →','Hero']]),...(phase==='intent'?[['1–5','Slot'],['F','First pick']]:[]),
        ...(draft.mine&&draft.helpRequests(selected).size?[['1–5','Help pick']]:[]),
        ...(phase==='ban'?[['1–5','Help ban']]:[]),
        ['Enter',waiting?'Skip':'Confirm']]
    $('#bpKeys').innerHTML=shortcuts.map(([key,action])=>`<span><kbd>${key}</kbd> ${action}</span>`).join('')
  }

  // Only time the player's bans and picks. A hidden tab neither drafts
  // for the player nor silently advances the opposing side.
  function displayClock(){
    clearTimeout(timeout)
    if(pausedAt!=null||starting||signal.aborted||!deadline)return
    const left=deadline-performance.now()
    if(left<=0){step(true);return}
    if(draft.seconds){
      const seconds=Math.ceil(left/1000)
      timer.textContent=seconds
      chat.clock(seconds+'s')
      timer.classList.toggle('urgent',seconds<=5)
    }
    timeout=setTimeout(displayClock,Math.min(left,250))
  }
  function resumePicks(){
    if(!dismissBans)return
    dismissBans()
    dismissBans=null
    sides[0].inert=false
    next()
    boardHeading(root)
  }
  function next(reveal=false){
    clearTimeout(timeout)
    deadline=0
    timer.classList.remove('urgent')
    render()
    if(reveal){
      dismissBans=banDisplay($('.bpArena'),draft.bans,draft.first,resumePicks)
      if(dismissBans){
        sides[0].inert=true
        $('#bpWanted').hidden=true
        $('#bpHelp')?.remove()
        $('.bpBar h1').textContent='Banned heroes'
        $('.bpBar small').textContent='Unavailable to both teams'
        timer.hidden=true
        chat.sync()
        if(draft.mine)confirm.textContent='Continue'
        $('#bpKeys').innerHTML='<span><kbd>Enter</kbd> '+confirm.textContent+'</span>'
        return
      }
    }
    const now=pausedAt??performance.now()
    deadline=draft.waiting?now+950:draft.seconds?now+draft.seconds*1000:0
    if(!draft.seconds)chat.clock('')
    displayClock()
    if(draft.mine||draft.phase==='ready'){
      if(draft.mine)cards[heroes.indexOf(selected)]?.scrollIntoView({block:'nearest'})
      else ready.scrollTop=0
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      pausedAt=performance.now()
      resumePicks()
      clearTimeout(timeout)
    }else if(pausedAt!=null){
      if(deadline)deadline+=performance.now()-pausedAt
      pausedAt=null
      displayClock()
    }
  },{signal})
  function step(automatic=false){
    if(starting||signal.aborted)return
    const previous=draft.phase,wasMine=draft.mine
    const locked=draft.picks[0].length
    if(draft.phase==='intent'){
      draft.start()
      selected=null
    }else if(draft.phase==='ban'){
      const approved=helping!=null&&!automatic?draft.helpBan(helping):
        draft.ban(selected??(automatic?draft.timeoutBan:null))
      if(!approved)return
      chat.add({sender:'Allies',text:'Banned '+draft.bans[0].map(h=>h.name).join(', ')+'.'})
      helping=null
      selected=draft.remaining.includes(draft.preferred)?draft.preferred:null
      if(!selected)displaced=draft.preferred.name+' was banned'
    }else if(draft.waiting){
      draft.advance(!automatic)
      if(draft.player&&selected){
        speaker(draft.player.id,settings)('select')
        selected=null
        search(false)
        filter=''
        onlySaved=false
      }else if(selected&&!draft.remaining.includes(selected)){
        displaced=selected.name+' was picked'
        selected=null
      }
      if(automatic)sound('select',.3)
    }else if(draft.mine){
      if(helping!=null&&!automatic){
        if(!draft.helpAlly(helping,selected))return
        sound('select',.3)
        displaced=''
      }else{
        if(!draft.pick(selected))return
        speaker(draft.player.id,settings)('select')
        selected=null
      }
      helping=null
    }else if(trading!=null){
      draft.exchange(trading,tradeKind)
      chat.add({text:'Swapped '+tradeKind+' with Ally '+(trading+1)+'. Playing '+draft.player.name+' · '+draft.lane,
        icon:art(draft.player)})
      trading=null
    }else{
      starting=true
      confirm.disabled=true
      confirm.textContent='Loading…'
      $('#bpExit').disabled=true
      // The lineup is final. Nothing opened now could still change it.
      root.inert=true
      play(draft.lineup(),leave).catch(error=>{
        console.error(error)
        starting=root.inert=false
        $('#bpExit').disabled=confirm.disabled=false
        confirm.textContent='Retry'
      })
      return
    }
    for(let i=locked;i<draft.picks[0].length;i++){
      const h=draft.picks[0][i]
      chat.add({sender:i===draft.seat?'You':'Ally '+(i+1),text:'Locked in '+h.name+' · '+h.lane,icon:art(h)})
    }
    if(draft.mine&&!selected)selected=draft.suggestion()
    if(draft.phase!==previous||wasMine||draft.mine&&query.hidden&&cards[heroes.indexOf(selected)]?.hidden){
      search(false)
      onlySaved=false
      filter=''
      grid.scrollTop=0
    }
    next(previous==='ban')
    if(previous!==draft.phase)boardHeading(root)
  }
  confirm.onclick=()=>{
    if(dismissBans){
      resumePicks()
      if(draft.mine)return
    }
    if(!query.hidden&&!draft.player)firstMatch()?.click()
    else step()
  }
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||dialog.open||starting||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    const key=e.key.toLowerCase()
    const click=b=>{e.preventDefault();if(!e.repeat)b?.click()}
    if(dismissBans){
      if(key==='enter'&&e.target!==$('#bpExit'))return click(confirm)
      if(key==='/'||key==='h'||key.startsWith('arrow'))resumePicks()
      else if(key!=='escape')return
    }
    if(key==='escape'&&!query.hidden)return click($('#bpClose'))
    if(e.target===query){
      if(key==='enter'||key==='arrowdown'){
        const match=firstMatch()
        click(match)
        match?.focus({preventScroll:true})
      }
      return
    }
    if(e.target===laneMenu)return
    if(key==='j')return click($('.selectChatOpen'))
    if(key==='/'&&draft.phase!=='ready')return click($('#bpFind'))
    if(key==='escape'&&helping!=null){e.preventDefault();selectSeat(helping);return}
    if(key==='escape')return click(trading==null?$('#bpExit'):$('#bpCancel'))
    if(key==='h'&&$('#bpHelp'))return click($('#bpHelp'))
    const bar=$('.bpShortcuts:not([hidden])')
    if(bar){
      if(key==='p'&&draft.phase==='intent')return click($('#bpEditWanted'))
      if(key==='b'&&draft.phase==='intent')return click($('#bpEditBans'))
      const shortcut='qwe'.indexOf(key)
      if(shortcut!==-1){
        const b=bar.querySelectorAll('.wantShortcut,.banShortcut')[shortcut]
        if(!b.hidden)return click(b)
      }
    }
    if(draft.phase==='intent'&&key==='f')return click($('#bpSide'))
    if(!draft.waiting&&/^[1-5]$/.test(key)){
      click(sides[0].querySelectorAll('button')[+key-1])
      confirm.focus({preventScroll:true})
      return
    }
    if(draft.phase==='ready'){
      if(trading!=null&&(key==='h'||key==='l'))return click($(key==='h'?'[data-trade=heroes]':'[data-trade=lanes]'))
      if(key===' '&&(e.target===document.body||e.target===confirm))return click($('#bpStage'))
      if(key==='i'&&trading==null)return click($('.recordOpen'))
      const id={b:'bpGear',g:'bpSpell',a:'bpArcana',s:'bpMatch'}[key]
      if(id)return click($('#'+id))
    }
    if(key==='enter'&&(e.target===document.body||grid.contains(e.target)||e.target===confirm))return click(confirm)
    if(!key.startsWith('arrow')||draft.player)return
    e.preventDefault()
    const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const visible=cards.filter(b=>!b.hidden)
    const from=visible.indexOf(cards[heroes.indexOf(selected)])
    const direction=key==='arrowleft'||key==='arrowup'?-1:1
    let target
    // Keep the same column when possible, then try its nearest open neighbor.
    if(from>=0&&(key==='arrowup'||key==='arrowdown')){
      const rows=Math.ceil(visible.length/cols),column=from%cols
      for(let n=1;n<rows&&!target;n++){
        const offset=((Math.floor(from/cols)+direction*n+rows)%rows)*cols
        for(let i=0;i<cols;i++){
          const b=visible[offset+i]
          if(!b||b.disabled)continue
          if(!target||Math.abs(i-column)<Math.abs(visible.indexOf(target)%cols-column))target=b
        }
      }
    }
    let i=from<0&&direction<0?0:from
    for(let n=0;n<visible.length&&!target;n++){
      i=(i+direction+visible.length)%visible.length
      if(!visible[i].disabled)target=visible[i]
    }
    if(!target)return
    selectHero(heroes[cards.indexOf(target)])
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'nearest'})
  },{signal})
  next()
  boardIntro(root)
  boardHeading(root)
}
