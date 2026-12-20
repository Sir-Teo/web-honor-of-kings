import {equipment} from './shop.js'
import {browsePopular} from './loadout-ui.js'
import {botUpgrade,buildFor,earlyItem,indexOf,items} from './equipment.js'
import {heroes,skillIcon,art,draftPool,matchTeams,replaceBot,swapBotLanes} from './heroes.js'
import {selectedSpell,commonSkills,recommended} from './common.js'
import {bindSpellChoice} from './spellbook.js'
import {editOrder} from './skill-order-ui.js'
import {botOrder,botPreview} from './skill-order.js'
import {editArcana} from './arcana-ui.js'
import {pageFor,presetName} from './arcana.js'
import {positions,laneSymbol,swapPlayerLane,confirmLaneSwap,bindLaneSwap} from './lanes.js'
import {spellFor} from './loadouts.js'

// Native dialog focus restoration happens during close(). Its later close
// event must not steal focus after the player has moved to the next editor.
function childDialog(opener){
  opener.focus({preventScroll:true})
  const editor=document.createElement('dialog')
  document.body.append(editor)
  editor.onclose=()=>editor.remove()
  return editor
}

function gearPlan(panel,hero,spell,loadouts){
  const {arcana:pages,builds,orders}=loadouts
  const plan=buildFor(hero,builds,spell).map(id=>items[indexOf(id)])
  const total=plan.reduce((sum,item)=>sum+item.price,0)
  panel.innerHTML=`<section class="botPlan">
      <button id="botBuild" aria-haspopup="dialog" aria-label="Edit ${hero.name} equipment · ${total} gold">
        <b>${hero.name}</b><span>${builds[hero.id]?'Edit custom':'Edit gear'} · ${total} gold</span>
      </button>
      <button id="botArcana" aria-haspopup="dialog"></button>
      <button id="botOrder" aria-haspopup="dialog"></button></section>
    <ol>${plan.map(item=>`<li><button><img alt="" src="${item.icon}"><span>${item.name}<small>${item.price}</small></span></button></li>`).join('')}</ol>`
  panel.querySelector('#botBuild').onclick=()=>{
    const editor=document.createElement('dialog')
    document.body.append(editor)
    const draft={builds:{...builds}}
    editor.onclose=()=>editor.remove()
    equipment(editor,draft,{hero,common:spell,prepare:true,onSave:()=>{},onClose:()=>{
      if(draft.builds[hero.id])builds[hero.id]=draft.builds[hero.id]
      else delete builds[hero.id]
      editor.close()
      gearPlan(panel,hero,spell,loadouts)
      panel.querySelector('#botBuild').focus({preventScroll:true})
    }})
    editor.querySelector('.slots button').focus()
  }
  const orderButton=panel.querySelector('#botOrder')
  function opener(){
    const first=botOrder(hero,loadouts)[0]
    orderButton.innerHTML=skillIcon(hero,first)+'Skills'
    orderButton.title=hero.name+' · Skill order · Opens with '+hero.skills[first][0]
    orderButton.setAttribute('aria-label',orderButton.title)
  }
  opener()
  orderButton.onclick=()=>{
    const editor=childDialog(orderButton)
    editOrder(editor,hero,botPreview(hero,loadouts),order=>{
      orders[hero.id]=order
      opener()
    })
  }
  const runes=panel.querySelector('#botArcana')
  function label(){
    const name=presetName(pageFor(hero,pages))||'Custom'
    runes.innerHTML='Arcana<span>'+name+'</span>'
    runes.setAttribute('aria-label','Edit '+hero.name+' Arcana · '+name)
  }
  label()
  runes.onclick=()=>{
    const editor=childDialog(runes)
    editArcana(editor,hero,pages,label)
  }
  const buttons=[...panel.querySelectorAll('li button')]
  buttons.forEach((button,i)=>button.onclick=()=>{
    const item=plan[i],upgrade=!builds[hero.id]&&botUpgrade(hero,spell,item)
    const early=earlyItem(item.id)
    const parts=item.recipe.map(id=>items[indexOf(id)])
    const balance=item.price-parts.reduce((sum,part)=>sum+part.price,0)
    const height=panel.offsetHeight
    panel.innerHTML=`<section class="botItem" style="height:${height}px">
      <header><button>‹ Gear</button><b>${item.name}</b></header>
      <article tabindex="0">
        <img src="${item.icon}" alt=""><strong>${item.price} gold</strong>
        <p>${item.note}</p>
        ${early!==item.id?`<p>Before 20:00 · Build ${items[indexOf(early)].name} first</p>`:item.id===1349?'<p>Available from 20:00</p>':''}
        ${parts.length?`<strong>Recipe · ${balance} gold to combine</strong>
          ${parts.map(part=>`<section><img src="${part.icon}" alt="">${part.name}<small>${part.price}</small></section>`).join('')}`:''}
        ${upgrade?`<strong>Bot upgrade from 20:00</strong>
          <section><img src="${upgrade.icon}" alt="">${upgrade.name}<small>+${upgrade.price-item.price}</small></section>
          <p>${upgrade.note}</p>`:''}
      </article></section>`
    const back=panel.querySelector('button')
    back.onclick=()=>{
      gearPlan(panel,hero,spell,loadouts)
      panel.querySelectorAll('li button')[i].focus({preventScroll:true})
    }
    back.focus({preventScroll:true})
  })
}

export function teamPicker(dialog,pick,pool,slot,apply,botSpells,settings,botLoadouts){
  // Editors replace a single entry on save. Keep edits local until Confirm teams.
  const spells={...botSpells}
  const loadouts={arcana:{...botLoadouts?.arcana},builds:{...botLoadouts?.builds},orders:{...botLoadouts?.orders}}
  let team=slot===pick?1:0,lane=slot.lane,browse=lane
  dialog.innerHTML=`<section class="teamPicker">
    <header><h2>Team setup</h2>
      <select id="swapLanes" aria-label="Swap lanes"></select>
      <button aria-label="Cancel team changes">×</button>
      <button id="swapWithMe" aria-haspopup="dialog" aria-keyshortcuts="S"><img alt="" src="assets/select-swap.png"><span>Swap with me</span></button></header>
    <div class="teamBody">
      <section class="teamPairs">
        <b>Allies</b><img alt="versus" src="assets/versus.png"><b>Enemies</b>
      </section>
      <section class="botChoices">
        <section class="botHeading"><h3></h3><span class="spellChoice"><button><img alt=""></button><select aria-label="Bot common skill" id="botSpell"></select></span></section>
        <nav id="botLanes" aria-label="Browse heroes by draft lane">
          <span></span>
          ${positions.map(([name])=>`<label title="Browse ${name}"><input type="radio" name="botLane" aria-label="Browse ${name}" value="${name}"><img alt=""></label>`).join('')}
        </nav>
        <div id="botHeroes"></div>
        <section id="botGear" aria-live="polite" hidden></section>
      </section>
    </div>
    <footer><button id="shuffleTeams">Shuffle<span> bots</span></button>
      <button id="gearToggle" aria-controls="botGear" aria-expanded="false">Gear</button>
      <button id="botPopular" aria-haspopup="dialog">Popular</button>
      <button id="applyTeams" class="gold">Confirm<span> teams</span></button></footer>
  </section>`
  const $=s=>dialog.querySelector(s)
  const updateSpell=bindSpellChoice($('.teamPicker'),$('#botSpell'))
  const pairs=$('.teamPairs')
  const offer=$('#swapWithMe')
  bindLaneSwap(dialog,offer)
  for(const [name] of positions){
    for(const side of [0,1]){
      if(side)pairs.insertAdjacentHTML('beforeend',`<img class="laneSymbol" alt="${name}" title="${name}">`)
      const button=document.createElement('button')
      button.dataset.side=side
      button.dataset.lane=name
      button.onclick=()=>{team=side;lane=browse=name;refresh()}
      pairs.append(button)
    }
  }
  const filters=$('#botLanes')
  filters.onchange=e=>{browse=e.target.value;refresh()}
  const gear=$('#botGear'),toggle=$('#gearToggle')
  function showGear(show){
    gear.hidden=!show
    filters.hidden=$('#botHeroes').hidden=!gear.hidden
    toggle.setAttribute('aria-expanded',String(!gear.hidden))
    toggle.textContent=gear.hidden?'Gear':'Heroes'
    refresh()
  }
  toggle.onclick=()=>showGear(gear.hidden)
  function refresh(){
    const teams=matchTeams(pick,pool)
    const hero=(side,name)=>teams[side].find(h=>h.lane===name)
    for(const icon of pairs.querySelectorAll('.laneSymbol')){
      const src=laneSymbol(icon.alt,icon.alt===lane)
      if(icon.getAttribute('src')!==src)icon.src=src
    }
    for(const button of pairs.querySelectorAll('button')){
      const side=Number(button.dataset.side),name=button.dataset.lane
      const h=hero(side,name)
      const spell=h===pick?spellFor(h,settings):selectedSpell(h,spells)
      button.style.setProperty('--spell','url(assets/skills/common-'+spell+'.png)')
      button.title=h.name+' · '+commonSkills[spell].name
      button.disabled=h===pick
      button.setAttribute('aria-label',(side?'Enemy ':'Ally ')+name+' · '+button.title)
      button.setAttribute('aria-pressed',side===team&&lane===name)
      button.innerHTML=`<i><img src="${art(h)}" alt=""></i><span>${h.name}${h===pick?'<small>You</small>':''}</span>`
    }
    $('.botChoices h3').textContent=(team?'Enemy':'Ally')+' · '+lane
    const selectedHero=hero(team,lane),select=$('#botSpell')
    offer.hidden=!!team
    if(!team){
      offer.title='Swap lanes with '+selectedHero.name+' (S)'
      offer.setAttribute('aria-label',offer.title)
      offer.onclick=()=>confirmLaneSwap(offer,swapPlayerLane(pick,pool,lane),settings,spells,next=>{
        pick=next.player
        pool=next.pool
        lane=browse=next.ally.lane
        refresh()
        pairs.querySelector('[aria-pressed=true]').focus({preventScroll:true})
      })
    }
    const popular=$('#botPopular')
    popular.setAttribute('aria-label','Popular loadouts for '+selectedHero.name)
    popular.onclick=()=>{
      const child=childDialog(popular)
      browsePopular(child,selectedHero,setup=>{
        Object.assign(loadouts.builds,setup.builds)
        Object.assign(loadouts.arcana,setup.arcana)
        Object.assign(spells,setup.spells)
        showGear(true)
      })
    }
    const swap=$('#swapLanes')
    swap.setAttribute('aria-label','Swap lanes with '+selectedHero.name)
    const prompt=new Option('Swap lanes','')
    prompt.disabled=true
    swap.replaceChildren(prompt,...positions.flatMap(([name])=>{
      const other=hero(team,name)
      return other===pick||other===selectedHero?[]:[new Option(name+' · '+other.name,name)]
    }))
    swap.value=''
    swap.onchange=()=>{
      if(!swap.value)return
      const to=swap.value
      pool=swapBotLanes(pick,pool,team,lane,to)
      lane=browse=to
      refresh()
    }
    select.replaceChildren(...Object.entries(commonSkills).map(([key,skill])=>
      new Option(skill.name+(key===recommended(selectedHero)?' ★':''),key)))
    const key=selectedSpell(selectedHero,spells)
    select.value=key
    select.title=commonSkills[key].description
    updateSpell()
    select.onchange=()=>{
      spells[selectedHero.id]=select.value
      refresh()
    }
    if(!gear.hidden)return gearPlan(gear,selectedHero,key,loadouts)
    filters.querySelector('span').textContent=browse
    for(const input of filters.querySelectorAll('input')){
      input.checked=input.value===browse
      input.nextElementSibling.src=laneSymbol(input.value,input.checked)
    }
    const choices=$('#botHeroes')
    choices.replaceChildren()
    const candidates=new Map(pool.filter(h=>h.lane===browse&&h.id!==pick.id).map(h=>[h.id,h]))
    for(const {id} of heroes){
      const h=candidates.get(id)
      if(!h)continue
      const button=document.createElement('button')
      button.dataset.bot=h.id
      const selected=h===hero(team,lane)
      button.setAttribute('aria-pressed',selected)
      const other=h===hero(1-team,browse),same=h===hero(team,browse)
      const label=selected?'Selected':other?'Swap sides':same?'Swap lanes':h.role
      if(!selected){
        const action=other||same?'Trade '+selectedHero.name+' for ':'Replace '+selectedHero.name+' with '
        button.title=action+h.name+' · '+lane
      }
      button.innerHTML=`<img src="${art(h)}" alt=""><span>${h.name}<small>${label}</small></span>`
      button.onclick=()=>{
        pool=replaceBot(pick,pool,team,lane,h.id)
        browse=lane
        refresh()
        $('[data-bot="'+h.id+'"]').focus({preventScroll:true})
      }
      choices.append(button)
    }
  }
  $('.teamPicker header button').onclick=()=>dialog.close()
  $('#shuffleTeams').onclick=()=>{pool=draftPool();browse=lane;refresh()}
  $('#applyTeams').onclick=()=>{dialog.close();apply(pool,spells,loadouts,pick)}
  refresh()
  dialog.showModal()
  $('.teamPairs [aria-pressed=true]').focus({preventScroll:true})
}
