import {skillIcon} from './heroes.js'
import {passiveIcon,passives} from './passives.js'
import {levelSkills} from './skill-preview.js'
import {commonSkills,selectedSpell} from './common.js'
import {spellFor} from './loadouts.js'
import {shadowInfo} from './gao.js'

function describe(h,slot,settings,level,spell){
  if(slot==='passive'){
    const [name,text]=passives[h.id]
    return {icon:passiveIcon(h),name,text,info:'Passive'}
  }
  if(slot==='common'){
    const {name,description:text,cd}=commonSkills[spell]
    return {icon:`<img src="assets/skills/common-${spell}.png" alt="">`,name,text,info:cd+'s cooldown'}
  }
  const i=Number(slot),row=levelSkills(h,settings,level)[i]
  if(!row)return {name:'No fourth skill'}
  const [name,,text]=i===3?['Shadow',0,shadowInfo]:h.skills[i]
  const cost=h.cost[i]? ' · '+h.cost[i]+' MP':''
  const info=row.rank?`Rank ${row.rank} · ${+row.cooldown.toFixed(2)}s${cost}`:'Unlocks at Lv. '+row.unlock
  return {icon:skillIcon(h,i),name,text,info,effect:row.details.join(' · '),locked:!row.rank}
}

export function matchupSkills(panel,hero,settings,draft){
  const list=panel.querySelector('.skillPair'),nav=panel.querySelector('nav')
  let slot='0'
  const buttons=[...nav.children]
  let rival,level
  function draw(){
    const fourth=hero.id===153||rival?.id===153
    if(slot==='3'&&!fourth)slot='2'
    for(const b of buttons){
      b.hidden=b.value==='3'&&!fourth
      b.setAttribute('aria-pressed',String(slot===b.value))
    }
    list.innerHTML=[hero,rival].filter(Boolean).map((h,i)=>{
      const bot=i&&draft
      const spell=bot?selectedSpell(h,draft.botSpells):draft?draft.playerSpell:spellFor(h,settings)
      const {icon,name,text,info,effect,locked}=describe(h,slot,bot?{}:settings,level,spell)
      const side=!i?'You':bot&&draft.teams[1].includes(h)?'Enemy':'Ally'
      return `<article class="${locked?'locked':''}">
        <strong>${draft?side+' · ':''}${h.name}</strong>
        <div>${icon||''}<b>${name}</b></div>
        <em>${info||''}</em>${effect?`<b>${effect}</b>`:''}
        <p>${text||''}</p>
      </article>`
    }).join('')
    panel.scrollTop=0
  }
  nav.onclick=e=>{
    const b=e.target.closest('button')
    if(b){slot=b.value;draw()}
  }
  nav.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    const choices=buttons.filter(b=>!b.hidden)
    const index=choices.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)
    const b=choices[(index+choices.length)%choices.length]
    b.click();b.focus()
  }
  return (other,lv)=>{rival=other;level=lv;draw()}
}
