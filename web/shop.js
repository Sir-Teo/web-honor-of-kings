import {bindItemClock} from './item-cooldown.js'
import {chooseReplacement} from './shop-replace.js'
import {changeSummary} from './gear-change.js'
import {bindShopStatus} from './shop-status.js'
import {wingPassive} from './movement.js'
import {onPanelClose} from './dialog.js'
import {matchSecond} from './match-clock.js'
import {plannedGear,shopPresets} from './shop-presets.js'
import {layoutFor,layoutPicker} from './shop-modes.js'
import {browseRows,shopRows,componentTree,tier,catalogOrder,upgradesByPart} from './shop-layout.js'
import {gearReport} from './gear-report.js'
import {shareStatus} from './team-messages.js'
import {keyEquipment,keyRows} from './key-equipment.js'
import {shopSlot,matchBuild,editMatchBuild} from './loadouts.js'
import {actives,selectActive} from './item-skills.js'
import {heroes,art} from "./heroes.js"
import {sanctuaryStatus} from './sanctuary.js'
import {buildFor,items,indexOf,quote,resale,sell,purchase,preorder,liveQuickStatus,roamingGap} from './equipment.js'

const categories=['All','Physical','Magic','Defense','Boots','Roam','Jungle']
const icon=item=>`<img src="${item.icon}" alt="">`
// Keep the catalog usable through brief connection drops. Let the browser
// cache each image without delaying the field on a slow or missing icon.
export function warmShop(){
  for(const item of items){
    const image=new Image()
    image.fetchPriority='low'
    image.src=item.icon
  }
}

export function equipment(dialog,settings,{player,time=0,game,liveClock,beforeCommand,routeControls,hero=player?.hero,onSave,onClose,prepare=false,common=player?.common,initialRecipe}){
  const inactive=item=>item?.roam&&player?.inactiveRoam===item.id
  function note(item){
    if(inactive(item)){
      const owner=game?.heroes.find(h=>h.team===player.team&&h.roam)
      return (owner?.hero.name||'An ally')+' has priority. Only the holder with the least total gold gets roaming bonuses. '+item.note
    }
    return item.id===1337&&player?sanctuaryStatus(player,time)+' · '+item.note:item.note
  }
  let focus=-1,scroll=0,origin=-1,preview=-1,showPlan=false,planSlot
  let category='All',selected=-1,editing=prepare,slot=0
  let grade='',target=-1,part=-1,occurrence=0
  dialog.innerHTML=`<section class="equipment">
    <header>${player?`<div class="shopMode">
      <button id="shopLayout" aria-keyshortcuts="T" title="Choose shop layout (T)" aria-controls="shopLayouts" aria-expanded="false"></button>
      <div id="shopLayouts" role="group" aria-label="Shop layout" hidden></div></div>`:''}
      <h2>Equipment</h2><strong></strong>
      ${player?`<button id="swapShop" aria-label="Categories on the right"></button>
        <button id="planPreview" aria-label="Preview active build" aria-controls="gearPlan" title="Preview active build"></button>
        <button id="shopPresets"></button>`:''}
      <button id="${player?'resume':'done'}" class="gold">${liveClock?'Close<time aria-label="Match time"></time>':player?'Resume':'Done'}</button></header>
    <section id="gearPlan" aria-label="Active build" hidden></section>
    <nav>${categories.map(c=>`<button>${c}</button>`+
      (c==='All'&&game&&!game.practice?'<button id="keyGear" title="Key items for this match (K)" aria-keyshortcuts="K">Key</button>':'')).join('')}</nav>
    <div class="build" hidden>
      <img alt=""><select aria-label="Hero build">${(player||prepare?[hero]:heroes).map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}</select>
      <div class="slots"></div><button id="resetBuild">Reset</button>
    </div>
    <div class="shopCatalog">
      <div class="shopTiers" role="group" aria-label="Item tier">
        <button data-tier="low">Basic</button><button data-tier="mid">Advanced</button><button data-tier="high">Final</button>
      </div>
      <section class="goods"></section>
      <section class="shopTree" aria-label="Component tree"></section>
    </div>
    <aside class="gearDetail" aria-label="Item details" aria-live="polite"></aside>
    <footer></footer></section>`
  const $=s=>dialog.querySelector(s)
  const list=$('.goods'),footer=$('footer'),panel=$('.equipment'),detail=$('.gearDetail')
  $('header .gold').onclick=onClose
  const clock=$('header time')
  const status=clock&&bindShopStatus(game,$('header strong'),routeControls)
  let balance,bag,state,bonus,wing,roamGap,updateBlocked,updatePresets,updateReport,replacement
  // Catalog prices change with gear and exchange deadlines. Between
  // those changes income only matters at an affordable price crossing.
  const costs=[],prices=[],slotClocks=[]
  let previewClock
  function offer(i){
    const deal=quote(player,i)
    costs[i]=deal.allowed?deal.cost:Infinity
    return deal
  }
  // Auto-buy can consume a recipe or replace the selected slot between
  // draws. Cancel that click if the visible inventory or terms changed.
  function currentDeal(e){
    if(!clock)return true
    if(beforeCommand&&!beforeCommand(e))return false
    return refresh()!==false
  }
  if(clock){
    // A primary touch can click a newly rendered button at the old
    // coordinates. Keyboard and verified secondary taps use detail 0.
    let pressed
    panel.addEventListener('pointerdown',e=>{
      if(e.isPrimary&&!e.button)pressed=e.target.closest('button:enabled')
    },true)
    panel.addEventListener('pointercancel',e=>{if(e.isPrimary)pressed=null},true)
    panel.addEventListener('click',e=>{
      const button=e.target.closest('button')
      const stale=e.detail&&pressed!==button
      if(e.detail)pressed=null
      if(!button)return
      const transaction=button.matches('[data-buy],.takeGear,.queueGear,#buyPart,#preorder,#sell,#bindItem')
      if(!dialog.open||stale||transaction&&!currentDeal(e)){
        e.preventDefault()
        e.stopPropagation()
      }
    },true)
  }
  const presets=$('#shopPresets')
  const planButton=$('#planPreview'),strip=$('#gearPlan')
  const tree=$('.shopTree'),tiers=[...panel.querySelectorAll('[data-tier]')]
  function markNode(node){
    tree.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
    node.setAttribute('aria-pressed','true')
  }
  if(presets){
    layoutPicker(panel,settings,()=>{
      if(category==='Key')category='All'
      grade=''
      preview=target>=0?target:preview
      target=part=-1
      render()
      list.querySelector('.viewing')?.scrollIntoView({block:'nearest'})
      onSave()
    })
    for(const button of tiers)button.onclick=()=>{
      grade=grade===button.dataset.tier?'':button.dataset.tier
      target=part=preview=selected=-1
      list.scrollTop=0
      render()
    }
    tree.onclick=e=>{
      const node=e.target.closest('[data-node]')
      if(!node)return
      part=+node.dataset.node
      occurrence=[...tree.querySelectorAll('button')].indexOf(node)
      if(selected<0){
        markNode(node)
        previewItem(part)
        return
      }
      selected=-1
      render()
      tree.querySelectorAll('button')[occurrence]?.focus({preventScroll:true})
    }
    planButton.onclick=()=>{
      showPlan=!showPlan
      updatePlan(matchBuild(player,settings))
    }
    strip.onclick=e=>{
      const button=e.target.closest('[data-plan]')
      if(button)inspect(Number(button.dataset.plan),button.dataset.slot)
    }
    const flip=$('#swapShop')
    const position=()=>{
      const right=!!settings.shopTabsRight
      panel.classList.toggle('tabsRight',right)
      flip.setAttribute('aria-pressed',right)
      flip.textContent=right?'Tabs right':'Tabs left'
      flip.title=right?'Move categories to the left':'Move categories to the right'
    }
    position()
    flip.onclick=()=>{settings.shopTabsRight=!settings.shopTabsRight;position();onSave()}
    // Rotation changes the number of columns. Keep the inspected item
    // in view without resetting the catalog on each purchase or scroll.
    let width
    const resize=new ResizeObserver(([entry])=>{
      if(!list.isConnected||!dialog.open){resize.disconnect();return}
      if(editing||focus>=0||entry.contentRect.width===width)return
      if(width!=null)list.querySelector('.viewing')?.scrollIntoView({block:'nearest'})
      width=entry.contentRect.width
    })
    resize.observe(list)
    onPanelClose(dialog,list,()=>{resize.disconnect();replacement?.close()})
    presets.title='P · Quick Buy presets'
    presets.setAttribute('aria-keyshortcuts','P')
    presets.onclick=()=>{
      updatePresets=shopPresets(player,settings,()=>{
        slot=0
        render()
        presets.focus()
      },status)
    }
  }
  function updatePlan(plan){
    if(!player)return
    const open=showPlan&&!editing&&focus<0
    strip.hidden=!open
    planButton.setAttribute('aria-expanded',open)
    if(!open)return
    strip.innerHTML=`<span>Build ${shopSlot(player,settings)+1}</span>`+plannedGear(player,plan).map(({item,i,owned,exhausted},n)=>{
      const name=item.name+(owned?' (owned)':'')+(exhausted?' · No revives left':'')
      return `<button data-plan="${i}" data-slot="${n}" aria-label="Slot ${n+1} recipe · ${name}" title="${name}" class="${owned?'held':''}">${icon(item)}</button>`
    }).join('')
  }
  const tabs=[...dialog.querySelectorAll('nav button')]
  tabs.forEach(b=>b.onclick=()=>{
    category=b.textContent
    grade=''
    focus=selected=preview=target=part=-1
    list.scrollTop=0
    render()
  })
  const picker=$('.build select')
  picker.disabled=prepare
  picker.value=hero.id
  picker.onchange=()=>{hero=heroes.find(h=>h.id===Number(picker.value));slot=0;render()}
  $('#resetBuild').onclick=()=>{
    if(player)editMatchBuild(player,settings,null)
    else delete settings.builds[hero.id]
    onSave();slot=0;render()
  }
  function inspect(i,fromPlan){
    if(focus<0){scroll=list.scrollTop;origin=i;planSlot=fromPlan}
    if(player.bag[selected]!==i)selected=-1
    focus=preview=i
    render()
    list.scrollTop=0
    $('#recipeBack').focus({preventScroll:true})
  }
  function catalog(){
    preview=origin
    focus=-1;render()
    if(scroll!=null)list.scrollTop=scroll
    else list.querySelector('.viewing')?.scrollIntoView({block:'nearest'})
    const back=planSlot!=null?strip.querySelector(`[data-slot="${planSlot}"]`):
      list.querySelector(`[data-recipe="${origin}"]`)||list.querySelector(`[data-look="${origin}"]`)
    back?.focus({preventScroll:true})
  }
  const canReplace=(i,deal)=>deal.needsSlot&&player.bag.some(k=>k!==i)
  function refreshBuy(el,i){
    const deal=quote(player,i)
    el.disabled=!deal.affordable&&!canReplace(i,deal)
  }
  function buyButton(el,i,deal,done){
    const replace=canReplace(i,deal)
    el.disabled=!replace&&!deal.affordable
    if(replace){
      el.textContent='Replace…'
      el.setAttribute('aria-haspopup','dialog')
      el.onclick=()=>{
        if(replacement?.open)return
        replacement=chooseReplacement(player,i,currentDeal,done,status,game)
      }
    }else{
      el.textContent=deal.swap?'Switch':'Buy · '+deal.cost
      el.onclick=()=>{if(purchase(player,i))done()}
    }
  }
  function description(item,deal){
    const queued=player.preorder===item.id
    const reason=inactive(item)?'Your item activates when you have less gold than the other holders.':deal.allowed?'':deal.locked?'Requires Pearl of Origin or 20:00':item.jungle&&player.common!=='smite'?'Requires Smite':
      deal.swapWait?'Switch in '+Math.ceil(deal.swapWait)+'s':deal.needsSlot?(canReplace(indexOf(item.id),deal)?'Inventory full · Choose Replace to review a sale.':'Inventory full'):
      item.stats.move?(player.bag.includes(indexOf(item.id))?'Only one pair of boots per hero.':'Sell your current boots first'):
      'Only one jungle or roaming item per hero.'
    const compare=deal.allowed&&(deal.used.length||item.roam)
    return `<div><i class="gearClock">${icon(item)}</i><span>${item.name}<b>${deal.cost} gold</b></span></div>
        ${compare?`<section class="gearDelta">${changeSummary(player,indexOf(item.id),deal)}</section>`:''}
        <p${item.id===1337?' data-revive':''}>${note(item)}</p>
        ${deal.swap?`<p>Replaces ${items[deal.used[0]].name} for free · 300s cooldown</p>`:
          deal.used.length?`<p>Component credit · ${item.price-deal.cost} gold</p>`:''}
        <p${deal.swapWait?' data-switch="'+indexOf(item.id)+'"':''}>${reason||(queued?'Preordered for Quick Buy.':'Preorder to prioritize this item in Quick Buy.')}</p>`
  }
  function attachReport(info,i){
    previewClock=bindItemClock(game,info.querySelector('.gearClock'),items[i])
    if(!game)return
    const owned=player.bag[selected]===i||category==='Key'&&player.bag.includes(i)
    const report=gearReport(game,i,owned)
    if(!report)return
    const send=document.createElement('button')
    send.className='gearMsg'
    send.setAttribute('aria-keyshortcuts','Y')
    updateReport=(current=gearReport(game,i,owned))=>{
      if(!current)return
      send.disabled=game.shareReady>time
      send.textContent=send.disabled?'Chat cooling down':current.state
      send.setAttribute('aria-label','Tell team · '+current.text)
      send.title='Tell team (Y) · '+current.text
    }
    updateReport(report)
    send.onclick=()=>{
      if(shareStatus(game,gearReport(game,i,owned)))onClose()
    }
    info.querySelector('div').after(send)
  }
  function previewItem(i){
    if(!items[i])return
    preview=i
    const item=items[i],deal=quote(player,i)
    const owned=player.bag.includes(i)
    const queued=player.preorder===item.id
    const active=list.querySelector('.viewing')
    active?.classList.remove('viewing')
    if(active)(active.querySelector('[data-look]')||active).setAttribute('aria-pressed','false')
    const detailed=panel.dataset.mode==='detailed'
    const label=list.querySelector(`[data-look="${detailed?target:i}"]`)
    if(label)(label.closest('article')||label).classList.add('viewing')
    label?.setAttribute('aria-pressed','true')
    detail.innerHTML=`<div class="recipeInfo">${description(item,deal)}
        ${owned?`<p class="gearOwned">Owned · Sell for ${resale(i)} gold</p>`:''}</div>
      <button class="viewTree">Recipe</button>
      <button class="queueGear" ${!queued&&!deal.allowed?'disabled':''}>${queued?'Cancel order':player.preorder?'Replace order':'Preorder'}</button>
      <button class="takeGear"></button>`
    const view=detail.querySelector('.viewTree')
    if(detailed&&i!==target){
      const branch=tree.querySelector('[aria-pressed=true]')
      if(branch&&!branch.classList.contains('held')&&+branch.dataset.price>deal.cost){
        const note=document.createElement('p')
        note.textContent='Buying this part uses '+(branch.dataset.price-deal.cost)+' gold of credit shown on another branch.'
        detail.querySelector('.recipeInfo>div').after(note)
      }
      view.textContent='Show tree'
      view.onclick=()=>{
        target=i
        part=-1
        render()
        tree.scrollTop=0
        tree.querySelector('button').focus({preventScroll:true})
      }
    }else view.onclick=()=>inspect(i)
    attachReport(detail.querySelector('.recipeInfo'),i)
    detail.querySelector('.queueGear').onclick=()=>{preorder(player,queued?null:item.id);render()}
    buyButton(detail.querySelector('.takeGear'),i,deal,()=>bought(i))
  }
  function bought(i){
    selected=-1
    preview=i
    part=-1
    render()
  }
  function recipe(){
    const item=items[focus],deal=quote(player,focus)
    const queued=player.preorder===item.id
    const branch=({index,owned,credit,parts})=>{
      const part=items[index]
      return `<div class="branch"><button data-part="${index}" class="${owned?'held':''}">${icon(part)}
        <span>${part.name}<small>${owned?'Owned':(part.price-credit)+' gold'}</small></span></button>
        ${parts.length?`<div class="parts">${parts.map(branch).join('')}</div>`:''}</div>`
    }
    const upgrades=upgradesByPart[focus]
    list.innerHTML=`<section class="recipeInfo">${description(item,deal)}</section>
      <section class="recipeTree">
        ${deal.parts.length?`<h3>${deal.swap?'Free switch':'Build from'}</h3><div class="parts">${deal.parts.map(branch).join('')}</div>`:''}
        ${upgrades.length?`<h3>Builds into</h3><div class="upgrades">${upgrades.map(i=>`<button data-part="${i}">${icon(items[i])}${items[i].name}</button>`).join('')}</div>`:''}
        ${!deal.parts.length&&!upgrades.length?'<p>Standalone item</p>':''}
      </section>`
    attachReport(list.querySelector('.recipeInfo'),focus)
    list.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>inspect(Number(b.dataset.part)))
    footer.innerHTML=`<div class="recipeActions"><button id="recipeBack">Back</button>
      <button id="preorder" ${!queued&&!deal.allowed?'disabled':''}>${queued?'Cancel order':player.preorder?'Replace order':'Preorder'}</button>
      <button id="buyPart" class="gold"></button></div>`
    $('#recipeBack').onclick=catalog
    $('#preorder').onclick=()=>{
      preorder(player,queued?null:item.id)
      catalog()
    }
    buyButton($('#buyPart'),focus,deal,()=>{selected=-1;catalog()})
  }
  // Refresh prices and ownership only when a deal can change. Ordinary
  // income should never replace a button between pointerdown and pointerup.
  function dealState(){
    const waiting=until=>until>time+1e-8
    return [player.preorder,player.activeItem,player.inactiveRoam,
      matchSecond(time)>=1200,waiting(player.bootReady),waiting(player.swapReady)].join('/')
  }
  function refresh(){
    const previous=time
    time=game.time
    const second=matchSecond(time)!==matchSecond(previous)
    status.refresh()
    if(second)clock.textContent=liveClock(time)
    const gearChanged=bag!==player.bag.join(',')
    if(gearChanged||state!==dealState()){
      replacement?.update()
      // A completed branch can collapse, moving a different item into
      // the same tree position. Return to the root with its new price.
      if(gearChanged)selected=part=-1
      render()
      return false
    }
    for(const update of slotClocks)update()
    previewClock?.()
    replacement?.refreshClocks()
    // A level or hunt can change the result without changing the price.
    // Keep the current focus and the held purchase button intact.
    const gap=player.ownedRoam||items[preview]?.roam?roamingGap(player):Infinity
    const statsChanged=bonus!==player.bonus||wing!==wingPassive(player)||roamGap!==gap
    if(statsChanged){
      roamGap=gap
      bonus=player.bonus
      wing=wingPassive(player)
      const delta=$('.gearDelta')
      if(delta){
        const html=changeSummary(player,preview,quote(player,preview))
        if(delta.innerHTML!==html)delta.innerHTML=html
      }
    }
    if(statsChanged||balance!==Math.floor(player.gold))replacement?.update()
    if(balance!==Math.floor(player.gold)){
      const previousGold=balance
      balance=Math.floor(player.gold)
      $('header strong').textContent=balance+' gold'
      updateBlocked?.(liveQuickStatus(player,matchBuild(player,settings)).blocked)
      if(!editing){
        if(focus>=0)refreshBuy($('#buyPart'),focus)
        else{
          for(const {button,cost,buy} of prices){
            const saving=balance<cost
            if(saving===(previousGold<cost))continue
            if(buy)button.disabled=saving
            else button.classList.toggle('saving',saving)
          }
          const take=$('.takeGear')
          if(take)refreshBuy(take,preview)
        }
      }
      updatePresets?.()
      updateReport?.()
    }else if(previous<game.shareReady&&time>=game.shareReady)updateReport?.()
    if(player.bootReady>time||player.swapReady>time){
      for(const el of panel.querySelectorAll('[data-switch]')){
        const label='Switch in '+Math.ceil(quote(player,+el.dataset.switch).swapWait)+'s'
        if(el.textContent!==label){el.textContent=label;updateReport?.()}
      }
    }
    if(player.reviveReady>previous){
      for(const el of panel.querySelectorAll('[data-revive]')){
        const label=note(items[indexOf(1337)])
        if(el.textContent!==label)el.textContent=label
      }
    }
  }
  function render(){
    slotClocks.length=prices.length=0
    previewClock=null
    updateReport=updateBlocked=null
    if(clock){
      time=game.time
      status.refresh()
      clock.textContent=liveClock(time)
      balance=Math.floor(player.gold)
      bag=player.bag.join(',')
      bonus=player.bonus
      wing=wingPassive(player)
      state=dealState()
      updatePresets?.()
    }
    const plan=player?matchBuild(player,settings):buildFor(hero,settings.builds,common)
    updatePlan(plan)
    if(presets)presets.textContent='Presets · '+(shopSlot(player,settings)+1)
    $('.build').hidden=!editing
    if(editing){
      $('.build img').src=art(hero)
      $('.slots').innerHTML=plan.map((id,n)=>{
        const item=items[indexOf(id)]
        return `<button aria-label="Slot ${n+1} · ${item.name}" aria-pressed="${slot===n}">${icon(item)}</button>`
      }).join('')
      dialog.querySelectorAll('.slots button').forEach((b,n)=>b.onclick=()=>{slot=n;render()})
    }
    const buying=player&&!editing
    const advice=buying&&category==='Key'&&focus<0?keyEquipment(game):null
    const mode=advice?'key':buying&&focus<0?layoutFor(settings):'classic'
    if($('#keyGear'))$('#keyGear').hidden=!buying
    panel.dataset.mode=mode
    panel.classList.toggle('battleShop',!!buying)
    panel.classList.toggle('showTree',focus>=0)
    if(!buying||focus>=0)detail.replaceChildren()
    $('header strong').textContent=player?Math.floor(player.gold)+' gold':''
    tabs.forEach(b=>b.setAttribute('aria-pressed',b.textContent===category))
    list.classList.toggle('recipe',focus>=0)
    if(focus>=0)return recipe()
    const checkSlots=buying&&!advice&&player.bag.length===6
    const blocked=checkSlots?liveQuickStatus(player,plan).blocked:null
    let order=advice?advice.map(row=>row.i):catalogOrder(category,buying?blocked??settings.order:-1)
    if(mode==='detailed'){
      for(const button of tiers){
        button.disabled=!order.some(i=>tier(items[i])===button.dataset.tier)
        button.setAttribute('aria-pressed',grade===button.dataset.tier)
      }
      if(grade)order=order.filter(i=>tier(items[i])===grade)
    }
    list.innerHTML=advice?keyRows(player,advice):mode!=='classic'?shopRows(player,order,mode,offer):order.map(i=>{
      const item=items[i],deal=buying?offer(i):null
      const price=buying?deal.cost:item.price
      const unavailable=(prepare||player&&editing)&&item.jungle&&common!=='smite'
      const recipe=item.recipe.map(id=>items[indexOf(id)].name).join(' + ')
      const attrs=editing?`data-gear="${item.id}" aria-pressed="${item.id===plan[slot]}"`:
        buying?`data-buy="${i}" aria-label="${deal.swap?'Switch to':'Buy'} ${item.name} · ${price} gold" ${deal.affordable?'':'disabled'}`:
        `data-order="${i}" aria-pressed="${settings.order===i}"`
      const card=`<button ${attrs} ${unavailable?'disabled':''} class="${!editing&&settings.order===i?'preferred':''}">
        ${icon(item)}<span><span class="gearName">${item.name}</span><b>${price} gold</b><small${item.id===1337?' data-revive':''}>${unavailable?'Requires Smite':note(item)}</small>
        ${recipe?`<small>Build from ${recipe}</small>`:''}
        ${deal?.locked?'<small>Unlocks at 20:00 · Pearl of Origin</small>':deal?.swapWait?'<small data-switch="'+i+'">Switch in '+Math.ceil(deal.swapWait)+'s</small>':deal?.swap?'<small>Free switch · 300s cooldown</small>':deal?.used.length?`<small>Credit · ${item.price-price} gold</small>`:''}</span>
      </button>`
      if(!buying)return card
      const queued=player.preorder===item.id
      return `<article class="${player.bag.includes(i)?'owned':''} ${actives[item.id]?'activeGear':''}">
        ${card}<button class="gearLook" data-look="${i}" aria-pressed="false" aria-label="Inspect · ${item.name}">${item.name}</button>
        <button data-recipe="${i}" aria-label="Recipe · ${item.name}" class="${queued?'ordered':''}"><span>${queued?'Preordered':'Recipe'}</span></button></article>`
    }).join('')
    if(clock&&buying&&!advice){
      const buy=mode==='classic',field=buy?'buy':'look'
      for(const button of list.querySelectorAll('[data-'+field+']')){
        const cost=costs[button.dataset[field]]
        if(cost>0&&Number.isFinite(cost))prices.push({button,cost,buy})
      }
    }
    if(buying){
      const current=player.bag[selected]??(order.includes(preview)?preview:order[0])
      if(mode==='detailed'){
        if(target<0||selected>=0)target=current
        tree.innerHTML=componentTree(player,target,part>=0?occurrence:0)
        // A free switch replaces the entire recipe without a bag change.
        // The old occurrence can disappear or point at the exchange item.
        if(part>=0&&!tree.querySelector(`[aria-pressed=true][data-node="${part}"]`)){
          part=-1
          markNode(tree.querySelector('button'))
          tree.scrollTop=0
        }
        previewItem(part>=0?part:target)
      }else previewItem(current)
    }
    list.onkeydown=mode==='classic'?null:e=>browseRows(e,list)
    list.onclick=e=>{
      const button=e.target.closest('button')
      if(!button||button.disabled||focus>=0)return
      const {recipe,look,buy:offer,gear,order}=button.dataset
      if(recipe!=null)return inspect(Number(recipe))
      if(look!=null){
        preview=Number(look)
        if(mode==='key'&&player.bag.includes(preview)){
          selected=player.bag.indexOf(preview)
        }else if(mode==='detailed'){
          target=preview
          part=-1
          tree.scrollTop=0
          selected=-1
        }else if(selected<0)return previewItem(preview)
        else selected=-1
        render()
        list.querySelector(`[data-look="${look}"]`).focus({preventScroll:true})
        return
      }
      const i=editing?indexOf(Number(gear)):Number(offer??order)
      if(!items[i])return
      if(editing){
        const group=items[i].category
        if(['Boots','Roam','Jungle'].includes(group)){
          const prior=plan.findIndex(id=>group==='Boots'?items[indexOf(id)].stats.move:items[indexOf(id)].jungle||items[indexOf(id)].roam)
          if(prior>=0)plan[prior]=plan[slot]
        }
        plan[slot]=items[i].id
        if(player)editMatchBuild(player,settings,plan)
        else settings.builds[hero.id]=plan
        onSave()
      }else if(player){
        if(purchase(player,i))bought(i)
        return
      }else{settings.order=settings.order===i?-1:i;onSave()}
      render()
    }
    const toggle=document.createElement('button')
    toggle.id='editBuild'
    toggle.textContent=editing?'Back': 'Edit build'
    toggle.onclick=()=>{editing=!editing;category='All';grade='';target=part=-1;list.scrollTop=0;render()}
    if(editing){
      footer.innerHTML=`<p>Slot ${slot+1} · ${items[indexOf(plan[slot])].name}</p>${player?'Edits save to loadout '+(shopSlot(player,settings)+1)+'.':'Choose an item to replace this slot.'}`
      if(!prepare)footer.prepend(toggle)
      return
    }
    if(!player){
      footer.innerHTML='<p>'+(items[settings.order]?'Preferred item · '+items[settings.order].name:'Choose an item to highlight in the battle shop.')+'</p>'
      if(!prepare)footer.prepend(toggle)
      return
    }
    const item=items[player.bag[selected]]
    footer.innerHTML=`<p>${player.bag.length}/6 · ${item?(inactive(item)?'Inactive · ':'')+item.name:player.bag.map(i=>items[i].name).join(' · ')||'Inventory'}</p>
    <div class="inventory">${Array.from({length:6},(_,slot)=>{
      const entry=items[player.bag[slot]]
      return entry?`<button data-frame="${tier(entry)}" ${inactive(entry)?'class="roamInactive"':''} aria-label="${entry.name}${inactive(entry)?' · Inactive':''}" aria-pressed="${selected===slot}"><i class="gearClock">${icon(entry)}</i></button>`:'<span></span>'
    }).join('')}${item?`<button id="sell">Sell +${resale(player.bag[selected])}</button>`:''}</div>`
    if(!item){
      footer.prepend(toggle)
      let summary=footer.querySelector('p')
      if(player.preorder){
        const i=indexOf(player.preorder),order=document.createElement('button')
        order.id='currentOrder'
        order.textContent='Preordered · '+items[i].name
        order.onclick=()=>inspect(i)
        summary.replaceWith(order)
        summary=order
      }
      if(checkSlots){
        // Passive income can expose a blocked item or fund an upgrade
        // that fits. Keep the catalog, held buttons and scroll in place.
        summary.classList.add('fullBag')
        let shown=null,notice=summary
        updateBlocked=i=>{
          if(i===shown)return
          shown=i
          const next=i==null?summary:document.createElement('button')
          if(i!=null){
            next.id='blockedOrder'
            next.textContent='Inventory full · '+items[i].name
            next.onclick=()=>inspect(i)
          }
          notice.replaceWith(next)
          notice=next
        }
        updateBlocked(blocked)
      }
    }
    footer.querySelectorAll('.inventory [aria-label]').forEach((b,slot)=>{
      const update=bindItemClock(game,b.querySelector('.gearClock'),items[player.bag[slot]])
      if(update)slotClocks.push(update)
      b.onclick=()=>{
        target=part=-1
        selected=slot===selected?-1:slot;render()
      }
    })
    if(item){
      const view=document.createElement('button')
      view.id='viewOwned'
      view.textContent='Recipe'
      view.onclick=()=>inspect(player.bag[selected])
      footer.prepend(view)
      if(actives[item.id]){
        const bind=document.createElement('button')
        bind.id='bindItem'
        bind.disabled=player.activeItem===item.id
        bind.textContent=bind.disabled?'Equipped':'Equip'
        bind.title='Assign '+actives[item.id].name+' to the active item button'
        bind.onclick=()=>{selectActive(player,item.id);render()}
        footer.prepend(bind)
      }
      $('#sell').onclick=()=>{sell(player,selected);selected=-1;render()}
    }
  }
  if(player&&!editing&&Number.isInteger(initialRecipe)&&items[initialRecipe]){
    // A recipe opened from the field has no prior catalog scroll position.
    inspect(initialRecipe)
    scroll=null
  }else render()
  if(!dialog.open)dialog.showModal()
  if(focus>=0)$('#recipeBack').focus({preventScroll:true})
  if(clock){
    refresh.stopRoute=status.stop
    return refresh
  }
}
