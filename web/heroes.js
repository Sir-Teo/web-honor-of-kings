export const heroes=[
  {id:166,mana:0,cost:[0, 0, 0],name:'Arthur',role:'Fighter',lane:'Clash Lane',hp:4100,atk:190,range:3.2,
   skills:[['Valiant Charge',6,'Rush forward. Your next strike silences the target.'],['Whirling Strike',9,'Spin blades around you, striking nearby enemies for 4 seconds.'],['Might of Excalibur',24,'Leap and launch enemies near the impact.']]},
  {id:142,mana:640,cost:[40, 60, 90],name:'Angela',role:'Mage',lane:'Mid Lane',hp:3150,atk:142,range:9,
   skills:[['Scorching Barrage',5,'Launch five converging fireballs.'],['Chaos Cinders',9,'Hurl a fireball that stuns its first target and slows nearby enemies.'],['Blazing Brilliance',24,'Gain a shield and channel a searing beam for 2 seconds.']]},
  {id:169,mana:600,cost:[50, 40, 130],name:'Hou Yi',role:'Marksman',lane:'Farm Lane',hp:3280,atk:178,range:10,
   skills:[['Multi-Arrow',9,'Basic attacks strike up to three enemies for 5 seconds.'],['Afterglow',7,'Call down sunlight to damage and slow enemies.'],['Burning Sun Arrow',27,'Fire a long-range arrow that stuns the first hero it hits.']]},
  {id:105,mana:0,cost:[0, 0, 0],name:'Lian Po',role:'Tank',lane:'Roaming',hp:4650,atk:156,range:3.2,
   skills:[['Burst Ram',6,'Charge ahead and knock enemies into the air.'],['Magma Slam',10,'Gain a shield, then slam the ground. Hitting an enemy resets Burst Ram.'],['Tremor Smash',27,'Leap forward and strike three times. The final impact launches enemies.']]},
  {id:538,mana:580,cost:[40, 40, 80],name:'Ying',role:'Fighter',lane:'Jungle',hp:3650,atk:193,range:4,
   skills:[['Cloudsplitter',5,'Lift enemies with your spear and bring it down again.'],['Skies Awakening',7,'Dash through enemies and slow them.'],['Starburn',22,'Lunge forward and return, leaving a trail of fire.']]},
  {id:174,mana:600,cost:[40, 80, 100],name:'Consort Yu',role:'Marksman',lane:'Farm Lane',hp:3250,atk:181,range:10,
   skills:[['Oak Bolt',5,'Fire a piercing arrow down a line.'],['Protecting Winds',11,'Clear slows and gain speed and immunity to physical damage for 2 seconds.'],['Vaulting Shot',23,'Stun an enemy and vault backward as you fire twice.']]},
  {id:167,mana:560,cost:[65, 45, 100],name:'Wukong',role:'Assassin',lane:'Jungle',hp:3450,atk:185,range:3.2,
   skills:[['Protective Shroud',12,'Speed up and block the next skill to gain a shield. After any skill, attack to leap and strike.'],['Furious Advance',6,'Dash forward. Vault over an enemy in your path to gain speed.'],['Golden Cudgel',28,'Launch nearby enemies and mark them for three bonus hits.']]}
]
export function teamFor(pick){
  const roster=new Map([[pick.lane,pick]])
  for(const h of heroes)if(!roster.has(h.lane))roster.set(h.lane,h)
  return [...roster.values()]
}
export const art=h=>'./assets/'+h.id+'.png'
export const action=(h,i)=>h.id===167&&i===1?'Spell2_1':h.id===142&&i===2?'Spell3_1':h.id===105&&i===2?'Spell3_Suit':'Spell'+(i+1)
