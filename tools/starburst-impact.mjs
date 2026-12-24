// Run the regular Watch simulation with Starspring in both Roaming builds.
// Read the actual partner grants, excluding the owner's heal and passive ticks.
import {heroes} from '../web/heroes.js'
import {watchGame} from '../web/watch-game.js'
import {recommended} from '../web/common.js'
import {buildFor} from '../web/equipment.js'
import {linkCount,linkEnd} from '../web/starburst.js'
import {tickRate} from '../web/match-clock.js'

const builds=Object.fromEntries(heroes.filter(h=>h.lane==='Roaming').map(h=>{
  const item=h.id===114||h.id===118?1725:1747
  return [h.id,[item,...buildFor(h).slice(1)]]
}))
const totals=()=>({casts:0,complete:0,broken:0,death:0,unfinished:0,observed:0,allySurvived:0,casterSurvived:0,pulses:0,hp:0,mana:0})
const all=totals(),critical=totals()
let seconds=0
for(const offset of process.argv.includes('--all')?heroes.keys():[0,5,11,17,3,1]){
  const pool=heroes.slice(offset).concat(heroes.slice(0,offset)),pick=pool[0]
  const g=watchGame({pick,pool,common:recommended(pick),settings:{leadAim:true,arcana:{},builds},botLoadouts:{builds}})
  const bot=g.heroBot.bind(g),active=new Set()
  g.heroBot=(u,dt)=>{
    const before=u.link
    bot(u,dt)
    if(!u.link||before===u.link)return
    const h=u.link.ally
    active.add({u,life:u.life,link:u.link,end:linkEnd(u.link),at:g.time,low:h.hp<h.max*.35,hp:0,mana:0})
  }
  while(g.winner===null&&g.time<1200){
    g.tick(1/tickRate)
    for(const row of active){
      const {u,link}=row,h=link.ally
      if(!row.result){
        const pulse=h.starPulse
        if(pulse?.at===g.time&&pulse.life===link.life){
          row.hp+=pulse.hp
          row.mana+=pulse.mana
        }
        if(!link.left)row.result='complete'
        else if(!u.hp||!h.hp||h.life!==link.life||u.life!==row.life)row.result='death'
        else if(u.link!==link)row.result='broken'
      }
      // Follow both heroes for the same five seconds even when a broken
      // link would otherwise hide a later death from the comparison.
      if(g.time<row.end&&g.winner===null&&g.time<1200)continue
      const result=row.result??'unfinished'
      for(const total of row.low?[all,critical]:[all]){
        total.casts++
        total[result]++
        if(g.time>=row.end){
          total.observed++
          if(h.hp&&h.life===link.life)total.allySurvived++
          if(u.hp&&u.life===row.life)total.casterSurvived++
        }
        total.pulses+=linkCount-link.left
        total.hp+=row.hp
        total.mana+=row.mana
      }
      active.delete(row)
      if(process.argv.includes('--details'))console.log(offset,row.at.toFixed(2),u.hero.name,'→',h.hero.name,
        result,linkCount-link.left,'pulses',Math.round(row.hp),'HP',Math.round(row.mana),'MP')
    }
  }
  seconds+=g.time
}
for(const [label,t] of Object.entries({all,critical})){
  console.log(label,{...t,hp:Math.round(t.hp),mana:Math.round(t.mana),
    hpPerMinute:Math.round(t.hp*60/seconds),hpPerCast:Math.round(t.hp/t.casts)||0})
}
