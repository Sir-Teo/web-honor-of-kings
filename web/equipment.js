import {roamingActions} from './assets/roaming-actions.js'
import {matchSecond} from './match-clock.js'
import {firstBuild} from './popular-loadouts.js'
import {movementScale} from './movement.js'
import {actives} from './item-skills.js'
import {bootNotes,bootScale} from './boots.js'
import {magicItems,magicNotes,magicEffects,equipMagic} from './magic-items.js'
import {weapons,weaponNotes,weaponEffects,equipWeapons} from './weapons.js'
import {defenseItems,defenseNotes,defenseEffects,equipDefense} from './defense-items.js'
import {attributes} from './progression.js'
import {attackInterval} from './attack-limits.js'
// Slots store catalogue indices. The first six keep existing saved preferences valid.
// Recipes use item IDs so new items can be added without renumbering components.
const catalog=[
  [1411,'Boots of Speed',250,{move:30}],
  [1111,'Iron Sword',275,{attack:20}],
  [1311,'Ruby',300,{health:300}],
  [1112,'Dagger',300,{speed:10}],
  [1114,'Vampiric Scythe',300,{drain:8}],
  [1124,'Meteor',760,{attack:35,cdr:7.5},[1111,1218]],
  [1113,'Boxing Gloves',300,{crit:8}],
  [1115,'Swift Spear',760,{attack:35,swift:7.5},[1111]],
  [1121,'Storm Sword',850,{attack:75},[1111,1111]],
  [1122,'Sunglow Striker',760,{attack:35,health:450},[1111,1311]],
  [1123,'Twinblades of Destruction',760,{speed:15,swift:7.5},[1112,11110]],
  [1131,'Star Breaker',2080,{attack:90,health:700,swift:7.5,pierce:30},[1115,1122]],
  [1132,'Bloodweeper',2000,{attack:80,drain:25,health:500},[1158,1122]],
  [1211,'Spell Tome',275,{magic:35}],
  [1212,'Sapphire',275,{mana:400}],
  [1214,"Saint's Codex",800,{magic:60,cdr:7.5},[1211,1218]],
  [1217,'Arcane Page',300,{vamp:8}],
  [1218,'Origin Crystal',300,{cdr:5}],
  [1221,'Large Rod',820,{magic:120},[1211,1211]],
  [1222,'Vampire Book',800,{magic:60,vamp:12},[1211,1217]],
  [1224,'Magic Stone',800,{magic:60,swift:7.5},[1211]],
  [1226,'Holy Grail',2020,{magic:150,cdr:15,health:500},[1214,1211,1311]],
  [1231,'Void Staff',2040,{magic:210,health:500,cdr:5,penetration:45},[1221,1311,1218]],
  [1232,"Savant's Wrath",2140,{magic:210,amplify:30},[1221,1221]],
  [1312,'Cloth Armor',275,{armor:100}],
  [1313,'Anti-Magic Cloak',275,{resist:100}],
  [1321,"Giant's Belt",850,{health:900},[1311,1311]],
  [1323,'Cloak of Spirit',800,{resist:150,health:450},[1313,1311]],
  [1324,'Snow Shield',750,{armor:150,cdr:7.5},[1312,1218]],
  [1325,'Guardian Armor',800,{armor:150,health:450},[1312,1311]],
  [1421,'Shadow Boots',700,{move:50,armor:100,resist:50},[1411]],
  [1422,'Resistance Boots',700,{move:50,armor:50,resist:100},[1411]],
  [1423,'Calm Boots',700,{move:50,cdr:15},[1411]],
  [1424,'Arcane Boots',700,{move:50,mana:400},[1411]],
  [1425,'Boots of Dexterity',700,{move:50,speed:20},[1411]],
  [11110,'Plume of Enchantment',300,{swift:5}],
  [1116,'Thunderclap Brand',820,{attack:35,crit:12},[1111,1113]],
  [1136,'Shadow Ripper',2040,{attack:45,speed:35,crit:20,swift:7.5},[1116,1123]],
  [1511,'Hunting Knife',250,{}],
  [1521,'Guerrilla Machete',700,{magic:40},[1511]],
  [1522,'Patrol Axe',700,{health:400},[1511]],
  [1523,'Relentless Blade',700,{attack:25},[1511]],
  [1531,'Runeblade',2160,{magic:130,cdr:10,swift:5},[1521,1214,1211]],
  [1532,"Giant's Grip",2160,{health:1200,cdr:5,swift:5},[1522,1321,1218]],
  [1533,'Rapacious Bite',2160,{attack:90,cdr:7.5,swift:5},[1523,1124,1111]],
  [1701,'Knowledge Gem',300,{swift:5}],
  [1711,'Crimson Shadow',850,{health:500,swift:5},[1701,1311]],
  [1714,'Guardian',850,{health:500,swift:5},[1701,1311]],
  ...[['Crimson Shadow',1711,[1721,1747,1723,1737]],['Guardian',1714,[1724,1725,1753,1754]]].flatMap(
    ([name,base,ids])=>ids.map((id,i)=>[id,name+' · '+['Redemption','Starspring','Howl','Radiance'][i],
      2080,{health:1200,swift:7.5},[base,1321],i+1])),
  ...defenseItems,...weapons,...magicItems,
  // Append new equipment to preserve saved inventory and shop indices.
  [1349,'Pearl of Origin',800,{armor:150,resist:150}],
  [1239,'Splendor',2080,{vamp:12,magic:170,cdr:7.5},[1222,1214]],
  [1242,'Enigma · Moon Goddess',3340,{vamp:12,magic:170,cdr:7.5},[1239,1349]],
  [1426,'Boots of Deftness',700,{move:70,health:300},[1411]],
  [1243,'Nebulon Wood',840,{magic:60,health:450},[1211,1311]],
  [1227,'Ardent Dominion',2040,{magic:150,vamp:12,swift:7.5},[1222,1224]],
  [1236,'Staves of Sorcery',2080,{magic:180,mana:300,health:600,swift:7.5},[1243,1224,1212]],
  [1728,'Golden Blade',2070,{speed:20,magic:150,swift:7.5},[1224,1221,1112]],
  [11311,'Pure Sky',2140,{attack:80,cdr:10,armor:150},[1124,1324]],
  [1157,'Immovable · Sky Dome',3280,{attack:80,cdr:10,armor:150},[11311,1349]],
  [1141,'Sunchaser',2100,{attack:40,speed:20,crit:15,swift:7.5},[1123,1116,1111]],
  [1156,'Haste · Sunpool',3320,{attack:40,speed:20,crit:15,swift:7.5},[1141,1349]],
  [1328,'Blood Rage',2180,{attack:75,health:900},[1122,1321]],
  [1350,'Ravage · Phantom',3350,{attack:75,health:900},[1328,1349]],
  [1341,'Frigid Charge',2030,{armor:150,cdr:7.5,health:900},[1324,1321]],
  [1351,'Amble · Winter',3190,{armor:150,cdr:7.5,health:900},[1341,1349]],
  [1129,'Swiftstrike Lance',800,{attack:35,speed:15},[1111,1112]],
  [1154,'Cloud Piercer',800,{speed:15,crit:12},[1112,1113]],
  [1158,'Bloodsoul',800,{attack:35,drain:12},[1111,1114]],
  [11211,'Ironbrand',850,{speed:15,health:450},[1112,1311]],
  [1317,'Cuirass of Swiftness',800,{health:450,cdr:7.5},[1311,1218]],
  [13211,'Mirror of Radiance',800,{health:450,swift:7.5},[1311,11110]],
  [13212,'Stone of All Creation',800,{armor:150,resist:150},[1312,1313]],
  [1345,'Nettle Gauntlet',750,{attack:35,armor:150},[1111,1312]],
  [1128,'Deepfrost Siege',2040,{attack:70,speed:25,health:750},[1129,11211,1111]],
  [1159,'Tempest',2080,{attack:50,speed:30,health:600},[1129,11211,1111]],
  [1161,'Shadow Dart',2040,{attack:40,speed:20,crit:20,health:650},[1154,1122]],
  [1327,'Spikemail',2020,{attack:45,armor:300,health:700},[1345,1325,1311]],
  [13310,"Frostscar's Embrace",2060,{attack:60,cdr:10,armor:300},[1345,1324,1111]],
  [1353,'Dawnlight',2040,{cdr:10,armor:210,health:900},[1317,1325,1218]],
  [1534,"Dragon's Rage",2040,{armor:160,resist:80,health:1350},[13212,1321,1311]],
]

const supportRange=roamingActions.radius/1000
const acts=[
  null,
  {name:'Rescue',cd:60,text:`Shield yourself and allies within ${supportRange} units for 4s. The shield stays when they leave.`},
  {name:'Starburst',cd:5,text:'Link to the weakest nearby ally. Heal both and restore mana for 5s. Stores 2 uses, 50s per charge.'},
  {name:'Rally',cd:90,text:`Speed up for ${roamingActions.rally/1000}s. Allies within ${supportRange} units can join mid-cast. Hero combat cuts the boost to 20%.`},
  {name:'Mirror Domain',cd:75,text:`Reveal and slow enemy heroes within ${roamingActions.mirror.radius/1000} units. Each of 4 sweeps deals 3% of current HP as magic damage. Recover 75% of cooldown on a miss.`}
]
export const retrieveInterval=10
export const roamCap=tier=>tier===3?600:tier===2?450:0
function roamGear(id,recipe,active){
  const tier=active?3:id===1701?1:2
  const aura=tier===1?'':(active?recipe[0]:id)===1711?'Agility':'Guardian'
  const top=tier===3
  const defense=top?65:36,regen=top?.006:.004,speed=top?20:12,mana=top?15:10
  const bonus=aura==='Agility'?{speed,mana}:aura?{defense,regen}:null
  const effect=aura==='Agility'?
    `+${speed}% attack speed, ${speed*.75}% cooldown reduction and ${mana} mana per 5s.`:
    `+${defense}–${defense*2} physical and magic defense by level and ${regen*100}% max HP per 5s.`
  const amount=top?6:5
  const note=(aura?`${aura} aura · ${effect} Allies within ${supportRange} units receive half. `:'')+
    'Guerrilla · Every 3s gain '+amount+' XP and grant '+amount+' gold to the lowest-wealth hero on your team, including you.'+
    ' Earn 25%–50% of minion and monster gold and XP separately, reaching 50% at 20:00.'
  const coins=aura?' Collect dropped minion gold up to a team total of ' +roamCap(tier)+'.'+
    (tier===3?' Bring one dropped coin to you every '+retrieveInterval+'s.':''):''
  const skill=acts[active]
  const dew=' Share 60% of Healing Dew with a nearby ally when either of you picks it up.'
  return {id,tier,aura,bonus,income:amount,skill,note:note+coins+dew+(skill?' '+skill.name+' · '+skill.cd+'s · '+skill.text:'')}
}

function jungleGear(id){
  const tier=Math.floor(id/10)%10,branch=id%10
  const stat=['','magic','health','attack'][branch]
  const amount=[0,6,30,3][branch]
  return {tier,stat,amount,limit:tier===1?0:tier===2?15:25,magic:tier===1||branch===1}
}
function jungleNote(gear){
  const {tier,amount,stat,limit}=gear
  const reward=limit?' · +'+amount+' '+labels[stat]+(tier===3?' and 0.2% cooldown reduction':'')+' per nearby monster kill, up to '+limit+'.':''
  return 'Requires Smite · Grants Smite Aura against heroes · −25% monster damage taken · '+(tier===1?'+20% monster XP':'+30% monster XP and +20% gold')+' on your share, including nearby allied kills · Hunter burns monsters'+(limit?' and heroes':'')+' for 2s'+reward+
    (tier<3?' · Before 4:00, only solo minion last hits pay 50% gold and XP.':'')+' · −25% minion damage before 10:00.'
}
const labels={move:'Move speed',attack:'Attack',health:'HP',speed:'Attack speed',drain:'Lifesteal',crit:'Crit',swift:'Movement',pierce:'Armor pierce',magic:'Magic attack',mana:'Mana',vamp:'Magic lifesteal',cdr:'Cooldown reduction',armor:'Armor',resist:'Magic defense',penetration:'Magic pierce',amplify:'Magic power'}
const flat=['move','attack','health','mana','magic','armor','resist']
// Component IDs can have four or five digits. Some later items were
// assigned a different prefix from the tab where they are sold.
const tabs={11:'Physical',12:'Magic',13:'Defense',14:'Boots',15:'Jungle',17:'Roam'}
const specialTabs={1534:'Defense',1727:'Magic',1728:'Magic'}
// Match tooltips omit purchase stats and show only the relevant ability
// when an item has both an active and a passive.
export const itemEffectNotes={
  ...bootNotes,...magicNotes,...weaponNotes,...defenseNotes,
  ...magicEffects,...weaponEffects,...defenseEffects
}
export const items=catalog.map(([id,name,price,stats,recipe=[],active])=>{
  const note=Object.entries(stats).map(([key,value])=>labels[key]+' +'+value+(flat.includes(key)?'':'%')).join(' · ')
  const category=specialTabs[id]||tabs[String(id).slice(0,2)]
  const jungle=category==='Jungle'?jungleGear(id):null
  const roam=category==='Roam'?roamGear(id,recipe,active):null
  return {name,price,jungle,roam,note:[note,bootNotes[id],weaponNotes[id],magicNotes[id],defenseNotes[id],jungle&&jungleNote(jungle),roam?.note].filter(Boolean).join(' · '),stats,id,category,recipe,icon:'assets/items/'+id+'.png'}
})
// Preserve shared gold fractions and the original item prices in reports.
// Individual displays still show only the whole coins held by each hero.
export const exactWealth=u=>u.value??(u.gold+u.bag.reduce((sum,i)=>sum+items[i].price,0))
export const wealth=u=>Math.floor(exactWealth(u))
// Recipes and saved builds use IDs. Bags and quotes use catalog indices.
const itemIndex=new Map(items.map((item,i)=>[item.id,i]))
export const indexOf=id=>itemIndex.get(id)??-1

function waitForSwap(ready,time){
  const remaining=Math.max(0,(ready||0)-(time||0))
  const whole=Math.round(remaining)
  return Math.abs(remaining-whole)<1e-8?whole:remaining
}

export function quote(u,i){
  const item=items[i]
  if(!item)return null
  const keep=u.bag.slice(),used=[]
  let cost=item.price
  function consume(id){
    const index=indexOf(id),slot=keep.indexOf(index)
    const part=items[index]
    if(slot>=0){
      used.push(index);keep.splice(slot,1);cost-=part.price
      return {index,owned:true,parts:[],credit:part.price}
    }
    const parts=part.recipe.map(consume)
    return {index,owned:false,parts,credit:parts.reduce((sum,p)=>sum+p.credit,0)}
  }
  const owned=u.ownedRoam
  const sameBranch=item.roam?.skill&&owned?.skill&&owned.aura===item.roam.aura&&owned.id!==item.id
  const switchBoots=bootNotes[item.id]&&u.boots&&item.id!==u.boots
  const ready=switchBoots?u.bootReady:u.swapReady
  const exchange=switchBoots?u.boots:sameBranch?owned.id:null
  // Gear reports, inventory and the shop all ceil this same countdown.
  const swapWait=exchange?waitForSwap(ready,u.roamClock):0
  const swap=!!exchange&&!swapWait
  const parts=(swap?[exchange]:item.recipe).map(consume)
  const needsPearl=item.id===1349||item.recipe.includes(1349)&&!used.includes(indexOf(1349))
  const locked=needsPearl&&matchSecond(u.roamClock||0)<1200
  const compatible=!locked&&(!(item.jungle||item.roam)||!keep.some(k=>items[k].roam||items[k].jungle))&&
    (!item.jungle||u.common==='smite')&&!(item.stats.move&&keep.some(k=>items[k].stats.move))
  const needsSlot=compatible&&keep.length>=6,allowed=compatible&&!needsSlot
  return {cost,keep,used,parts,swap,swapWait,locked,needsSlot,allowed,affordable:allowed&&u.gold>=cost}
}

// Keep purchased equipment separate from its effects. The match owns the
// income clock so a second buyer or a transfer cannot create another pulse.
const roamGroups=new WeakMap()
export function bindRoamGear(g){
  for(const [team,side] of g.roaming.entries()){
    const members=g.heroes.filter(h=>h.team===team)
    const group={side,members,holders:new Set(),owner:null}
    roamGroups.set(side,group)
    for(const h of members)roamGroups.set(h,group)
  }
}
// The practice hero is a new unit. Hand over its place in the team group so
// later roaming gear works and the former hero stops collecting income.
export function replaceRoamer(old,u){
  const group=roamGroups.get(old)
  if(!group)return
  if(old.ownedRoam)equip(old,[])
  roamGroups.delete(old)
  roamGroups.set(u,group)
  group.members[group.members.indexOf(old)]=u
}
// A sale removes the wearer from holders, but the gold they picked up
// still counts. Keep one source of truth in each hero's actual receipts.
export function teamPickups(h){
  const group=roamGroups.get(h)
  if(!group)return h.collected||0
  let total=0
  for(const member of group.members)total+=member.collected||0
  return total
}
function lowestHolder(group,buyer,projected){
  // Keep the existing owner on a tie, then use purchase order.
  let owner=null,lowest=Infinity
  for(const h of group.holders){
    const amount=wealth(h===buyer?projected:h)
    if(amount<lowest||amount===lowest&&h===group.owner){
      lowest=amount
      owner=h
    }
  }
  if(buyer&&!group.holders.has(buyer)&&wealth(projected)<lowest)return buyer
  return owner
}
function elect(group,changing){
  const previous=group.owner,owner=lowestHolder(group)
  if(owner===previous)return owner
  group.owner=owner
  for(const h of [previous,owner]){
    if(!h||h===changing)continue
    // Switching an aura on and off must never heal a wounded wearer.
    const fraction=h.hp/h.max
    applyGear(h,h.bag)
    h.hp=h.max*fraction
  }
  return owner
}
export function roamOwner(side){
  const group=roamGroups.get(side)
  return group.holders.size>1?elect(group):group.owner
}
// An ally's payout can change a prospective purchase before the buyer
// owns any roaming gear. Only the lowest competing total matters.
export function roamingGap(u){
  const group=roamGroups.get(u)
  if(!group?.holders.size)return Infinity
  let least=Infinity
  for(const h of group.holders)if(h!==u)least=Math.min(least,wealth(h))
  return least-wealth(u)
}
function equip(u,bag,settle){
  const held=bag.map(i=>items[i].roam).find(Boolean)
  const group=roamGroups.get(u)
  // Existing wearers can change priority when their bag loses value.
  // Settle ordinary HP gains and sale credit under the previous owner,
  // then transfer both wearers at their resulting health percentages.
  const stays=group&&held&&u.ownedRoam
  if(group&&(held||u.ownedRoam)){
    u.bag=bag
    if(held){
      if(!group.holders.size)group.side.incomeAt=(u.roamClock||0)+3
      group.holders.add(u)
    }else group.holders.delete(u)
    if(!stays)elect(group,u)
  }
  u.ownedRoam=held
  if(group&&(held||group.side.retrieveAt!=null)){
    // A swap or a change in the lowest-wealth holder keeps the team's clock.
    if(held?.tier===3)group.side.retrieveAt??=(u.roamClock||0)+retrieveInterval
    else if(![...group.holders].some(h=>h.ownedRoam?.tier===3))group.side.retrieveAt=undefined
  }
  applyGear(u,bag)
  settle?.()
  if(stays)elect(group)
}

export function gearHealth(u,base,health=u.bonus?.health||0){
  return Math.round((base.hp+Math.round(health))*(u.defenseItems?.has(1332)?1.04:1))+(u.armorHealth||0)
}

function applyGear(u,bag,priority){
  const total={...u.arcanaStats}
  const group=roamGroups.get(u)
  const active=priority??(!group||group.owner===u)
  const roam=active?u.ownedRoam:undefined
  u.roam=roam
  u.inactiveRoam=roam?undefined:u.ownedRoam?.id
  for(const i of bag){
    if(items[i].roam&&!roam)continue
    for(const [k,v] of Object.entries(items[i].stats))
      total[k]=['pierce','penetration','amplify'].includes(k)?Math.max(total[k]||0,v):(total[k]||0)+v
  }
  if(roam?.aura){
    const top=roam.tier===3,scale=1+(u.level-1)/14
    const mage=['Mage','Support'].includes(u.hero.role)||u.hero.id===537
    const key=mage?'magic':'attack'
    total.health+=Math.round((top?400:200)*scale)
    total[key]=(total[key]||0)+Math.round((top?25:15)*scale)*(mage?2:1)
  }
  u.jungle=bag.map(i=>items[i].jungle).find(Boolean)
  const gear=u.jungle
  u.hunts=Math.min(u.hunts||0,gear?.limit||0)
  if(u.hunts){
    total[gear.stat]=(total[gear.stat]||0)+gear.amount*u.hunts
    if(gear.tier===3)total.cdr=(total.cdr||0)+.2*u.hunts
  }
  if(u.dread)total.attack=u.arcanaStats?.attack||0
  const ids=bag.map(i=>items[i].id)
  u.boots=ids.find(id=>bootNotes[id])
  if(u.boots===1424)total.magicPierce=(total.magicPierce||0)+60*bootScale(u)
  equipMagic(u,ids,total)
  const {attack=0,magic=0,amplify=0,move=0,swift=0,speed=0,health=0,mana=0,cdr=0,drain=0,vamp=0}=total
  const base=attributes(u.hero,u.level)
  equipWeapons(u,ids,total,base)
  if(!ids.includes(u.activeItem))u.activeItem=ids.findLast(id=>actives[id])
  equipDefense(u,ids,total)
  if(u.arcana)u.baseDefense={armor:base.armor,resist:base.resist}
  u.baseSpeed=base.speed
  const max=gearHealth(u,base,health)
  const maxMana=u.hero.mana?base.mana+mana:0
  if(u.hp)u.hp=Math.min(max,u.hp+Math.max(0,max-u.max))
  u.mana=Math.min(maxMana,u.mana+Math.max(0,maxMana-u.maxMana))
  u.ripper=bag.some(i=>items[i].id===1136)
  if(!u.ripper)u.stormStrike=0
  u.bag=bag;u.max=max;u.maxMana=maxMana;u.bonus=total
  u.atk=base.atk+attack
  u.magic=magic*(1+amplify/100)
  u.speed=((base.move+move)/movementScale)*(1+swift/100)
  u.interval=attackInterval(u.hero.id,1+(base.speed+speed)/100)
  u.haste=1-Math.min(40,cdr)/100
  u.drain=drain/100;u.vamp=vamp/100
}

// Recalculate the prospective loadout without touching live effects, receipts
// or team ownership. A sale can put the buyer ahead of a roaming teammate.
export function gearProjection(u,bag,gold){
  const {hero,level,ranks,arcanaStats,armorHealth,hunts,activeItem}=u
  const next={hero,level,ranks,arcanaStats,armorHealth,hunts,activeItem,bag,gold,mana:0,maxMana:0}
  next.ownedRoam=bag.map(i=>items[i].roam).find(Boolean)
  const group=roamGroups.get(u)
  // Rank previews copy the hero, so current gear must also respect the
  // inactive aura recorded on the wearer outside the live team registry.
  const priority=bag===u.bag?!u.inactiveRoam:!group||!next.ownedRoam||lowestHolder(group,u,next)===u
  applyGear(next,bag,priority)
  return next
}

export function rewardHunt(u){
  if(!u.jungle||u.hunts>=u.jungle.limit)return
  u.hunts++
  equip(u,u.bag)
}

// A preorder is local to this match and always requests one additional copy.
export function preorder(u,id){
  if(id!=null&&!quote(u,indexOf(id))?.allowed)return false
  u.autoOrder=null
  u.preorder=id
  return true
}

// Save the actual transaction. Repricing a recipe later would lose partial
// component credit, exchanges and the positions of duplicate items.
function logGear(u,action,item,gold,used=[]){
  u.autoOrder=null
  u.buildLog?.push({at:matchSecond(u.roamClock||0),action,item,gold,used,bag:u.bag.slice()})
}

export function purchase(u,i){
  const deal=quote(u,i)
  if(!deal?.affordable)return false
  if(bootNotes[items[i].id])u.bootReady=(u.roamClock||0)+300
  else if(deal.swap)u.swapReady=(u.roamClock||0)+300
  u.gold-=deal.cost
  const slot=deal.swap?u.bag.indexOf(deal.used[0]):deal.keep.length
  deal.keep.splice(slot,0,i)
  const before={hp:u.hp,mana:u.mana},kept=u.kept?.life===u.life?u.kept:null
  for(const [key,top] of [['hp','max'],['mana','maxMana']])if(kept&&u[key]>=u[top])kept[key]=0
  equip(u,deal.keep,()=>{
    if(kept)for(const key of ['hp','mana']){
      const paid=Math.min(kept[key],Math.max(0,u[key]-before[key]))
      kept[key]-=paid;u[key]-=paid
    }
  })
  logGear(u,deal.swap?'swap':deal.used.length?'upgrade':'buy',i,-deal.cost||0,deal.used)
  if(u.preorder&&(u.preorder===items[i].id||!quote(u,indexOf(u.preorder)).allowed))u.preorder=null
  u.onPurchase?.(items[i].id)
  return true
}
export const resale=i=>Math.floor(items[i].price*.6)
export function sell(u,slot){
  if(!Number.isInteger(slot)||slot<0||slot>=u.bag.length)return false
  const item=u.bag[slot]
  u.gold+=resale(item)
  const {hp,max,mana,maxMana}=u
  equip(u,u.bag.filter((_,i)=>i!==slot),()=>{
    // A purchase grants its full health at once. Remember what a sale let the
    // hero keep, or selling and buying back the same item would be a heal.
    if(!hp)return
    const kept=u.kept?.life===u.life?u.kept:{hp:0,mana:0}
    u.kept={life:u.life,hp:kept.hp+max-u.max-hp+u.hp,mana:kept.mana+maxMana-u.maxMana-mana+u.mana}
  })
  logGear(u,'sell',item,resale(item))
  return true
}

// Only a lack of space can be resolved here. With six items still in
// keep, none is a component or exchange partner. Removing one cannot
// raise the cost or introduce a conflict. Recheck before either operation.
export function replaceGear(u,i,slot,bag){
  if(!bag||!sameItems(u.bag,bag)||!Number.isInteger(slot)||slot<0||slot>=bag.length||bag[slot]===i)return false
  const deal=quote(u,i)
  if(!deal?.needsSlot||!(u.gold+resale(bag[slot])>=deal.cost))return false
  sell(u,slot)
  return purchase(u,i)
}

export function spentSanctuary(u){
  const bag=u.bag.slice(),slot=bag.indexOf(indexOf(1337))
  if(slot<0)return
  bag[slot]=indexOf(1349)
  equip(u,bag)
  logGear(u,'convert',bag[slot],0,[indexOf(1337)])
}

export function refreshGear(u){equip(u,u.bag)}
// Final slots only. Quick buy walks recipes using the player's current inventory.
const lanePlans=Object.fromEntries([169,112,174,142,106,109,152,110,166,123,117,537].map(id=>[id,firstBuild(id)]))
// Both Popular Kaizer pages require Smite. Keep the lane opening separate
// so a Flash build can finish boots and Meteor before its first major item.
lanePlans[193]=[1422,1137,1327,1134,11311,1125]
const junglePlans=Object.fromEntries([538,167,153,129,193].map(id=>['Jungle'+id,firstBuild(id)]))
const roamPlans=Object.fromEntries([105,114,184,118].map(id=>['Roam'+id,firstBuild(id)]))
function rolePlan(hero,common){
  const magic=hero.id===537||hero.role==='Mage'||hero.role==='Support'
  const jungle=common?common==='smite':hero.lane==='Jungle'
  if(jungle&&junglePlans['Jungle'+hero.id])return 'Jungle'+hero.id
  if(jungle)return magic?'JungleMagic':hero.role==='Tank'?'JungleTank':'Jungle'
  if(hero.lane==='Roaming'){
    if(roamPlans['Roam'+hero.id])return 'Roam'+hero.id
    if(hero.role==='Tank')return 'RoamTank'
    if(magic)return 'RoamSupport'
    return hero.role==='Marksman'?'RoamMarksman':'RoamPhysical'
  }
  if(lanePlans[hero.id])return hero.id
  return hero.id===537?'Mage':hero.role
}
const defaults={
  ...lanePlans,...junglePlans,...roamPlans,
  RoamTank:[1724,1422,1333,1335,1341,1347],
  RoamSupport:[1747,1423,1226,1325,1231,1232],
  RoamPhysical:[1723,1422,1131,1132,1327,1335],
  RoamMarksman:[1723,1425,1133,1136,1155,1132],
  JungleMagic:[1531,1423,1226,1233,1232,1231],
  JungleTank:[1532,1422,1331,1335,1333,1336],
  Jungle:[1533,1425,1132,1136,1131,1325],
  Support:[1423,1226,1325,1231,1232,1222],
  Mage:[1423,1226,1233,1232,1231,1240],
  Tank:[1422,1331,1335,1333,1336,1332],
  Marksman:[1425,1133,1136,1126,1155,1141],
  Fighter:[1421,1131,11311,1132,1325,1323],
  Assassin:[1425,1137,1133,1134,1138,1127]
}
// Keep the six final slots in the same order as the Popular page. Derive
// the starter and tier two from the actual role item, including off-role picks.
const openers={
  Support:[1211,1411,1214],Mage:[1211,1411,1214],
  Tank:[1311,1411,1325],Marksman:[1111,1411,1121],Fighter:[1111,1411,1122],Assassin:[1111,1411,1124]
}
const lateUpgrades={RoamTank:1351,Roam105:1351,Roam114:1350,Jungle129:1157,152:1242,Marksman:1156,169:1156,174:1156,537:1156,117:1157,123:1157,193:1157,Fighter:1157}
const roleOrders={}
const plans=Object.fromEntries(Object.entries(defaults).map(([role,ids])=>{
  const gear=items[indexOf(ids[0])]
  let plan
  if(gear.jungle||gear.roam){
    const second=gear.recipe[0],starter=items[indexOf(second)].recipe[0]
    // Keep tier two's camp income through boots and two core items. The
    // third tier uses the same component credit after those purchases.
    const [final,boots,firstCore,secondCore,...rest]=ids
    const order=gear.jungle?[boots,firstCore,secondCore,final,...rest]:ids
    plan=[starter,second,1411,...order]
    roleOrders[role]=plan
  }else plan=[...(openers[role]??[]),...ids]
  return [role,[...plan,...(lateUpgrades[role]?[lateUpgrades[role]]:[])].map(indexOf)]
}))

export function botUpgrade(hero,common,item){
  const id=lateUpgrades[rolePlan(hero,common)]
  const upgrade=id&&items[indexOf(id)]
  return upgrade?.recipe.includes(item.id)?upgrade:null
}

// Before Pearl of Origin unlocks, buy the recipe's usable base item.
// A converted Sage's Sanctuary can supply the pearl early.
export function earlyItem(id){
  const item=items[indexOf(id)]
  return item.recipe.includes(1349)?item.recipe.find(part=>part!==1349):id
}

export function autoBuy(u){
  if(u.botBuild){
    const next=nextBuildItem(u,u.botBuild)
    if(next?.offer)purchase(u,next.offer.i)
    return
  }
  const plan=plans[rolePlan(u.hero,u.common)]
  u.buildStep??=0
  const i=plan[u.buildStep]
  if(i==null)return
  const deal=quote(u,i)
  if(!deal.allowed)return
  const [offer]=purchaseChoices(u,{i,deal},1)
  if(offer&&purchase(u,offer.i)&&offer.i===i){
    u.buildStep++
    // Dian Wei and Kaizer already own Spikemail when Pure Sky arrives.
    // Use the active the bot will upgrade, leaving player choices alone.
    if(actives[items[i].id]&&botUpgrade(u.hero,u.common,items[i]))u.activeItem=items[i].id
  }
}

export function validBuild(ids){
  if(!Array.isArray(ids)||ids.length!==6)return false
  let boots=0,roles=0
  for(const id of ids){
    const item=items[indexOf(id)]
    if(!item)return false
    if(item.stats.move&&++boots>1)return false
    if((item.jungle||item.roam)&&++roles>1)return false
  }
  return true
}

export function buildFor(hero,builds,common){
  const ids=builds?.[hero.id]
  if(validBuild(ids)){
    const plan=ids.slice()
    if(common&&common!=='smite'){
      const slot=ids.findIndex(id=>items[indexOf(id)].jungle)
      if(slot<0)return plan
      // Each role has five non-boot defaults. If all five are already
      // planned alongside jungle gear, the boots slot is necessarily free.
      const choices=[...defaults[rolePlan(hero,common)],...defaults[hero.role]]
      plan[slot]=choices.find(id=>{
        const {jungle,roam,stats}=items[indexOf(id)]
        return !ids.includes(id)&&!jungle&&!roam&&!stats.move
      })??choices.find(id=>items[indexOf(id)].stats.move)
    }
    return plan
  }
  return defaults[rolePlan(hero,common)].slice()
}

// Walk the quoted recipe in build order. Show the most complete affordable
// item on each branch, with just one button for repeated components.
function purchaseChoices(u,{i,deal},limit){
  if(deal.affordable)return [{i,cost:deal.cost}]
  const choices=[]
  function missing(parts){
    for(const {index,owned,parts:children} of parts){
      if(owned||choices.some(o=>o.i===index))continue
      const offer=quote(u,index)
      if(offer.affordable)choices.push({i:index,cost:offer.cost})
      else missing(children)
      if(choices.length===limit)return
    }
  }
  missing(deal.parts)
  return choices
}

export function quickStatus(u,ids,limit=2){
  const status={offers:[],blocked:null,target:null}
  if(u.preorder){
    const i=indexOf(u.preorder),deal=quote(u,i)
    if(deal?.allowed){
      status.target=i
      status.offers=purchaseChoices(u,{i,deal},limit)
      return status
    }
  }
  const next=buildTarget(u,ids,status)
  if(next){
    status.target=next.i
    status.offers=purchaseChoices(u,next,limit)
    if(status.offers.length)status.blocked=null
  }
  return status
}

export function quickOffers(u,ids,limit=2){
  return quickStatus(u,ids,limit).offers
}

export function recommend(u,ids){
  return quickOffers(u,ids,1)[0]??null
}

// The battle HUD and auto-buy use the same two offers across many ticks.
// Only the availability of an exchange or a Pearl depends on match time.
const liveOffers=new WeakMap()
function sameItems(a,b){
  if(a.length!==b.length)return false
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false
  return true
}
export function liveQuickStatus(u,ids){
  const prev=liveOffers.get(u),gold=Math.floor(u.gold),time=u.roamClock||0
  const pearl=matchSecond(time)>=1200,exhausted=u.revives>=2
  const bootsReady=!waitForSwap(u.bootReady,time),roamReady=!waitForSwap(u.swapReady,time)
  if(prev&&prev.gold===gold&&prev.preorder===u.preorder&&prev.common===u.common&&prev.hero===u.hero&&
    prev.pearl===pearl&&prev.exhausted===exhausted&&prev.bootsReady===bootsReady&&prev.roamReady===roamReady&&
    sameItems(prev.bag,u.bag)&&sameItems(prev.ids,ids))return prev.status
  const status=quickStatus(u,ids)
  liveOffers.set(u,{gold,preorder:u.preorder,common:u.common,hero:u.hero,pearl,exhausted,bootsReady,roamReady,
    bag:u.bag.slice(),ids:ids.slice(),status})
  return status
}

// A countdown belongs to the particular offer the player saw. Check the
// live recipe and price again before spending, including repeated items.
export function advancePurchase(u,ids,time){
  const offer=liveQuickStatus(u,ids).offers[0]
  if(!offer){u.autoOrder=null;return}
  const pending=u.autoOrder
  if(pending?.i!==offer.i||pending.cost!==offer.cost||!sameItems(ids,pending.ids)){
    u.autoOrder={...offer,ids:ids.slice(),at:time+5}
    return
  }
  if(time+1e-8>=pending.at&&purchase(u,offer.i))return items[offer.i]
}

// Preview the saved plan independently of a temporary preorder.
export function nextBuildItem(u,ids){
  const next=buildTarget(u,ids)
  if(next)next.offer=purchaseChoices(u,next,1)[0]??null
  return next
}

// Reserve exact copies first. A spare Pearl upgrade satisfies one base
// slot, but cannot also stand in for a second copy or the Pearl itself.
export function plannedGear(u,ids,stage=false){
  const held=u.bag.slice()
  function claim(i){
    const slot=held.indexOf(i)
    if(slot<0)return false
    held.splice(slot,1)
    return true
  }
  const plan=ids.map(id=>{
    const i=indexOf(id)
    return {i,item:items[i],owned:claim(i),exhausted:id===1337&&u.revives>=2}
  })
  for(const i of held){
    const item=items[i]
    if(!item.recipe.includes(1349))continue
    const base=earlyItem(item.id)
    const slot=plan.find(p=>!p.owned&&p.item.id===base)
    if(slot)slot.owned=true
  }
  // The strip still shows the chosen final item. Until a Pearl is
  // available, Quick Buy can finish its usable base and then move on.
  if(stage&&matchSecond(u.roamClock||0)<1200&&!u.bag.includes(indexOf(1349))){
    for(const slot of plan){
      if(slot.owned||!slot.item.recipe.includes(1349))continue
      slot.i=indexOf(earlyItem(slot.item.id))
      slot.item=items[slot.i]
      slot.owned=claim(slot.i)
    }
  }
  return plan
}

// A manual preorder has already taken precedence. Custom six-item plans
// use their chosen sequence. Only the recommended plans stage role upgrades.
function buildTarget(u,ids,status){
  if(ids.length===6&&u.hero){
    const role=rolePlan(u.hero,u.common)
    if(roleOrders[role]&&ids.every((id,i)=>id===defaults[role][i]))ids=roleOrders[role]
  }
  for(const {i,owned,exhausted} of plannedGear(u,ids,true)){
    if(owned||exhausted)continue
    const deal=quote(u,i)
    // Image_EquipRcmdLock indicates an affordable recommendation that
    // cannot fit. Check other restrictions before suggesting a free slot.
    if(status&&status.blocked==null&&deal.needsSlot&&u.gold>=deal.cost)status.blocked=i
    if(deal.swap||!deal.allowed)continue
    return {i,deal}
  }
  return null
}
