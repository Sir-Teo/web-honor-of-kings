// Level 5 values. Keep the order stable because saved pages store counts by index.
export const colors=['Red','Blue','Green']
export const arcana=[
  ['Fate',{speed:1,health:33.7,armor:2.3}],
  ['Red Moon',{speed:1.6,crit:.5}],
  ['Unparalleled',{crit:.7,critDamage:3.6}],
  ['Calamity',{crit:1.6}],
  ['Omen',{magic:4.2,speed:.6}],
  ['Nightmare',{magic:4.2,magicPierce:2.4}],
  ['Saint',{magic:5.3}],
  ['Inheritance',{attack:3.2}],
  ['Mutation',{attack:2,physicalPierce:3.6}],
  ['Conflict',{attack:2.5,drain:.5}],
  ['Hunt',{speed:1,swift:1}],
  ['Beast Scar',{crit:.5,health:60}],
  ['Reincarnation',{magic:2.4,vamp:1}],
  ['Avarice',{vamp:1.6}],
  ['Meditation',{health:60,regen:7}],
  ['Harmony',{health:40,regen:5,swift:.5}],
  ['Longevity',{health:90}],
  ['Stealth',{attack:1.6,swift:1}],
  ['Reaver',{drain:1.6}],
  ['Prosperity',{drain:1,armor:5}],
  ["Mind's Eye",{speed:.6,magicPierce:6.4}],
  ['Compassion',{cdr:1}],
  ['Tribute',{magic:2.2,cdr:.7}],
  ['Cognizance',{resist:14}],
  ['Reverence',{vamp:.7,armor:7}],
  ['Void',{health:45,cdr:.5}],
  ['Eagle Eye',{attack:.9,physicalPierce:6.4}],
  ['Reverberation',{armor:3.5,resist:3.5,cdr:.7}],
  ['Fortify',{armor:7,resist:7}],
  ['Bulwark',{armor:14}]
]
const labels={attack:'Physical attack',magic:'Magic attack',physicalPierce:'Physical pierce',magicPierce:'Magic pierce',health:'Max HP',regen:'HP per 5s',armor:'Physical defense',resist:'Magic defense',speed:'Attack speed',swift:'Move speed',crit:'Crit rate',critDamage:'Crit damage',drain:'Lifesteal',vamp:'Magic lifesteal',cdr:'Cooldown reduction'}
export const summary=stats=>Object.entries(stats).map(([k,v])=>[labels[k],'+'+v+(['crit','critDamage','drain','vamp','speed','swift','cdr'].includes(k)?'%':'')])
export const presets={
  Physical:{8:10,10:10,26:10},Magic:{5:10,10:10,20:10},Speed:{1:10,18:10,26:10},
  Critical:{2:10,10:10,26:10},Tank:{0:10,15:10,25:10},Support:{0:10,15:10,21:10},
  'Crit Hunt':{3:10,10:10,26:10},'Hunt Mix':{3:10,10:7,18:3,26:10},
  Tribute:{6:10,10:10,22:10},'Moon Mage':{1:1,5:9,10:10,20:10},
  'Halberd':{1:2,7:8,10:1,17:9,25:10},'Stealth':{8:10,17:10,26:10},
  'Crit Stealth':{3:10,17:10,26:10},'Crit Reaver':{2:10,10:3,18:7,26:10},
  'Tank Hunt':{0:10,10:10,25:10},'Saint Harmony':{6:10,15:10,22:10},
  'Twin Stance':{0:5,1:5,10:10,20:10}
}
export function recommendedPage(h){
  if(h.id===167)return 'Crit Reaver'
  if(h.id===129)return 'Crit Stealth'
  if(h.id===193)return 'Crit Hunt'
  if(h.id===109)return 'Tribute'
  if(h.id===110)return 'Moon Mage'
  if(h.id===166||h.id===118)return 'Tank'
  if(h.id===114)return 'Tank Hunt'
  if(h.id===184)return 'Saint Harmony'
  if(h.id===123)return 'Halberd'
  if([117,538,153].includes(h.id))return 'Stealth'
  if(h.id===537)return 'Twin Stance'
  if(h.role==='Mage')return 'Magic'
  if(h.id===169||h.id===112)return 'Crit Hunt'
  if(h.id===174)return 'Hunt Mix'
  if(h.role==='Marksman')return 'Speed'
  if(h.role==='Tank'||h.role==='Support')return h.role
  return 'Physical'
}
export const preset=name=>arcana.map((_,i)=>presets[name][i]??0)
export const presetName=page=>Object.keys(presets).find(name=>preset(name).every((n,i)=>n===page[i]))
export const count=(page,c)=>page.slice(c*10,c*10+10).reduce((a,b)=>a+b,0)
export function pageFor(hero,pages){
  const page=pages?.[hero.id]
  if(Array.isArray(page)&&page.length===30&&Array.from(page).every(n=>Number.isInteger(n)&&n>=0&&n<=10)&&
    colors.every((_,i)=>count(page,i)===10))return page.slice()
  return preset(recommendedPage(hero))
}
export function bonuses(page){
  const result={}
  page.forEach((n,i)=>{
    if(n)for(const [k,v] of Object.entries(arcana[i][1]))result[k]=Math.round(((result[k]||0)+n*v)*10)/10
  })
  return result
}
