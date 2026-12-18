// Slots store catalogue indices. The first six keep existing saved preferences valid.
// Recipes use item IDs so new items can be added without renumbering components.
const catalog=[
  [1411,'Boots of Speed',250,{move:30}],
  [1111,'Iron Sword',250,{attack:20}],
  [1311,'Ruby',300,{health:300}],
  [1112,'Dagger',290,{speed:10}],
  [1114,'Vampiric Scythe',290,{drain:8}],
  [1124,'Meteor',760,{attack:35,cdr:7.5},[1111,1218]],
  [1113,'Boxing Gloves',300,{crit:8}],
  [1115,'Swift Spear',760,{attack:35,swift:7.5},[1111]],
  [1121,'Storm Sword',850,{attack:75},[1111,1111]],
  [1122,'Sun Crown',760,{attack:35,health:450},[1111,1311]],
  [1123,'Twinblades of Destruction',760,{speed:15,swift:7.5},[1112,11110]],
  [1131,'Star Breaker',2080,{attack:90,health:700,swift:7.5,pierce:30},[1115,1122]],
  [1132,'Bloodweeper',2020,{attack:80,drain:25,health:500},[1114,1121,1311]],
  [1211,'Spell Tome',275,{magic:35}],
  [1212,'Sapphire',275,{mana:400}],
  [1214,"Saint's Codex",800,{magic:60,cdr:7.5},[1211,1218]],
  [1217,'Arcane Page',300,{vamp:8}],
  [1218,'Origin Crystal',300,{cdr:5}],
  [1221,'Large Rod',820,{magic:120},[1211,1211]],
  [1222,'Vampire Book',800,{magic:60,vamp:12},[1211,1217]],
  [1224,'Magic Stone',800,{magic:60,swift:7.5},[1211]],
  [1226,'Holy Grail',2020,{magic:150,cdr:15,health:500},[1214,1211,1311]],
  [1231,'Void Staff',2040,{magic:210,health:500,cdr:5,penetration:40},[1221,1311,1218]],
  [1232,"Savant's Wrath",2140,{magic:210,amplify:30},[1221,1221]],
  [1312,'Cloth Armor',275,{armor:100}],
  [1313,'Anti-Magic Cloak',275,{resist:100}],
  [1321,"Giant's Belt",850,{health:900},[1311,1311]],
  [1323,'Cloak of Spirit',800,{resist:150,health:450},[1313,1311]],
  [1324,'Snow Shield',750,{armor:150,cdr:7.5},[1312,1218]],
  [1325,'Guardian Armor',800,{armor:150,health:450},[1312,1311]],
  [1421,'Shadow Boots',700,{move:50,armor:120,resist:50},[1411]],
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
  [1533,'Rapacious Bite',2160,{attack:90,cdr:7.5,swift:5},[1523,1124,1111]]
]

function jungleGear(id){
  const tier=Math.floor(id/10)%10,branch=id%10
  const stat=['','magic','health','attack'][branch]
  const amount=[0,6,30,3][branch]
  return {tier,stat,amount,limit:tier===1?0:tier===2?15:25,magic:tier===1||branch===1}
}
function jungleNote(gear){
  const {tier,amount,stat,limit}=gear
  const reward=limit?' · +'+amount+' '+labels[stat]+(tier===3?' and 0.2% cooldown reduction':'')+' per nearby monster kill, up to '+limit+'.':''
  return 'Requires Smite · −25% monster damage taken · '+(tier===1?'+20% monster XP':'+30% monster XP and +20% gold')+' · Hunter burns monsters'+(limit?' and heroes':'')+' for 2s'+reward+
    (tier<3?' · Before 4:00, only last hits earn minion rewards at 50%.':'')+' · −25% minion damage before 10:00.'
}
const labels={move:'Move speed',attack:'Attack',health:'HP',speed:'Attack speed',drain:'Lifesteal',crit:'Crit',swift:'Movement',pierce:'Armor pierce',magic:'Magic attack',mana:'Mana',vamp:'Magic lifesteal',cdr:'Cooldown reduction',armor:'Armor',resist:'Magic defense',penetration:'Magic pierce',amplify:'Magic power'}
const flat=['move','attack','health','mana','magic','armor','resist']
export const items=catalog.map(([id,name,price,stats,recipe=[]])=>{
  const note=Object.entries(stats).map(([key,value])=>labels[key]+' +'+value+(flat.includes(key)?'':'%')).join(' · ')
  const passive=id===1136?' · Storm Strike grants 20% attack speed and 5% movement speed for 3.5s on a critical hit.':''
  const jungle=Math.floor(id/100)===15?jungleGear(id):null
  const category=jungle?'Jungle':id===11110?'Physical':['Physical','Magic','Defense','Boots'][Math.floor(id/100)-11]
  return {name,price,jungle,note:[note+passive,jungle&&jungleNote(jungle)].filter(Boolean).join(' · '),stats,id,category,recipe,icon:'assets/items/'+id+'.png'}
})
export const indexOf=id=>items.findIndex(item=>item.id===id)

export function quote(u,i){
  const item=items[i]
  if(!item)return null
  const keep=u.bag.slice(),used=[]
  let cost=item.price
  function consume(id){
    const index=indexOf(id),slot=keep.indexOf(index)
    if(slot<0){items[index].recipe.forEach(consume);return}
    used.push(index);keep.splice(slot,1);cost-=items[index].price
  }
  item.recipe.forEach(consume)
  const allowed=(!item.jungle||u.common==='smite'&&!keep.some(k=>items[k].jungle))&&keep.length<6&&!(item.stats.move&&keep.some(k=>items[k].stats.move))
  return {cost,keep,used,allowed,affordable:allowed&&u.gold>=cost}
}

function equip(u,bag){
  const total={}
  for(const i of bag)for(const [k,v] of Object.entries(items[i].stats)){
    total[k]=['pierce','penetration','amplify'].includes(k)?Math.max(total[k]||0,v):(total[k]||0)+v
  }
  u.jungle=bag.map(i=>items[i].jungle).find(Boolean)
  const gear=u.jungle
  u.hunts=Math.min(u.hunts||0,gear?.limit||0)
  if(u.hunts){
    total[gear.stat]=(total[gear.stat]||0)+gear.amount*u.hunts
    if(gear.tier===3)total.cdr=(total.cdr||0)+.2*u.hunts
  }
  const {attack=0,magic=0,amplify=0,move=0,swift=0,speed=0,health=0,mana=0,cdr=0,drain=0,vamp=0}=total
  const max=u.hero.hp+(u.level-1)*230+health+(u.armorHealth||0)
  const maxMana=u.hero.mana?Math.round(u.hero.mana*(1+(u.level-1)/14))+mana:0
  if(u.hp)u.hp=Math.min(max,u.hp+Math.max(0,max-u.max))
  u.mana=Math.min(maxMana,u.mana+Math.max(0,maxMana-u.maxMana))
  u.ripper=bag.some(i=>items[i].id===1136)
  if(!u.ripper)u.stormStrike=0
  u.bag=bag;u.max=max;u.maxMana=maxMana;u.bonus=total
  u.atk=u.hero.atk+(u.level-1)*14+attack
  u.magic=magic*(1+amplify/100)
  u.speed=((u.hero.range>5?6.9:7.5)+move/50)*(1+swift/100)
  u.interval=.76/(1+speed/100)
  u.haste=1-Math.min(40,cdr)/100
  u.drain=drain/100;u.vamp=vamp/100
}

export function rewardHunt(u){
  if(!u.jungle||u.hunts>=u.jungle.limit)return
  u.hunts++
  equip(u,u.bag)
}

export function purchase(u,i){
  const deal=quote(u,i)
  if(!deal?.affordable)return false
  u.gold-=deal.cost
  equip(u,[...deal.keep,i])
  return true
}
export const resale=i=>Math.floor(items[i].price*.6)
export function sell(u,slot){
  if(!Number.isInteger(slot)||slot<0||slot>=u.bag.length)return false
  u.gold+=resale(u.bag[slot])
  equip(u,u.bag.filter((_,i)=>i!==slot))
  return true
}

const plans={
  Jungle:[1511,1523,1411,1533,1425,1132,1136,1131,1325],
  Support:[1211,1411,1214,1226,1325,1231,1232,1222],
  Mage:[1211,1411,1214,1423,1226,1221,1231,1232,1222,1325],
  Tank:[1311,1411,1325,1422,1323,1321,1324,1122],
  Marksman:[1111,1411,1121,1425,1132,1123,1113,1136,1131,1124,1113],
  Fighter:[1111,1411,1122,1421,1131,1124,1132,1325,1323],
  Assassin:[1111,1411,1124,1425,1121,1132,1131,1113,1325]
}
export function autoBuy(u){
  const plan=plans[u.common==='smite'?'Jungle':u.hero.id===537?'Mage':u.hero.role]
  u.buildStep??=0
  if(u.buildStep<plan.length&&purchase(u,indexOf(plan[u.buildStep])))u.buildStep++
}

// Final slots only. Quick buy walks recipes using the player's current inventory.
const defaults={
  Jungle:[1533,1425,1132,1136,1131,1325],
  Support:[1423,1226,1325,1231,1232,1222],
  Mage:[1423,1226,1231,1232,1222,1325],
  Tank:[1422,1325,1323,1321,1324,1122],
  Marksman:[1425,1132,1136,1131,1124,1113],
  Fighter:[1421,1131,1124,1132,1325,1323],
  Assassin:[1425,1124,1132,1131,1113,1325]
}
export function buildFor(hero,builds,common){
  const ids=builds?.[hero.id]
  if(Array.isArray(ids)&&ids.length===6&&ids.every(id=>indexOf(id)>=0)
    &&ids.filter(id=>items[indexOf(id)].stats.move).length<=1
    &&ids.filter(id=>items[indexOf(id)].jungle).length<=1){
    if(common&&common!=='smite')return ids.map(id=>items[indexOf(id)].jungle?defaults[hero.role][1]:id)
    return ids.slice()
  }
  const jungle=common?common==='smite':hero.lane==='Jungle'
  if(jungle&&['Mage','Support'].includes(hero.role))return [1531,...defaults.Mage.slice(0,5)]
  if(jungle&&hero.role==='Tank')return [1532,...defaults.Tank.slice(0,5)]
  return defaults[jungle?'Jungle':hero.id===537?'Mage':hero.role].slice()
}

export function recommend(u,ids){
  const held=u.bag.slice()
  for(const id of ids){
    const i=indexOf(id),slot=held.indexOf(i)
    if(slot>=0){held.splice(slot,1);continue}
    const deal=quote(u,i)
    if(!deal.allowed)continue
    if(deal.affordable)return {i,cost:deal.cost}
    // Allocate each held ingredient once, even across repeated sub-recipes.
    const spare=u.bag.slice()
    function missing(id){
      const i=indexOf(id),slot=spare.indexOf(i)
      if(slot>=0){spare.splice(slot,1);return}
      const parts=items[i].recipe.map(missing)
      const offer=quote(u,i)
      if(offer.affordable)return {i,cost:offer.cost}
      return parts.find(Boolean)
    }
    for(const part of items[i].recipe){
      const offer=missing(part)
      if(offer)return offer
    }
    return null
  }
  return null
}
