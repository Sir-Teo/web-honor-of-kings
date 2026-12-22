// A loading portrait is independent of the hero's battle model, head
// icon, skill art and stats. Only known APK images can be selected.
const paintings={
  105:[[3010501,'Nether Soul']],
  106:[[3010604,'Colorful Unicorn']],
  142:[[3014205,'Manga Crossover'],[3014208,"Kuromi’s Heart"]],
  169:[[3016903,'Gold Sagittarius']]
}
const memory=new Map()
const key=id=>'hok.card.'+id
const valid=(id,card)=>paintings[id]?.some(([n])=>n===card)
export const hasCards=id=>Object.hasOwn(paintings,id)
export const alternateCards=id=>paintings[id]||[]
export const paintingUrl=n=>'./assets/card-'+n+'.png'

export function chosenCard(id){
  if(!hasCards(id))return 0
  if(memory.has(id))return memory.get(id)
  try{
    const card=Number(localStorage.getItem(key(id)))
    if(valid(id,card))return card
  }catch{}
  return 0
}

export function setCard(id,card){
  if(!hasCards(id)||card!==0&&!valid(id,card))return false
  memory.set(id,card)
  try{
    if(card)localStorage.setItem(key(id),String(card))
    else localStorage.removeItem(key(id))
  }catch{}
  return true
}
