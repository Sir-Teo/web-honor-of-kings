export const commonSkills={
  flash:{name:'Flash',cd:120,description:'Blink a short distance. Drag to aim, or tap to go forward.'},
  smite:{name:'Smite',cd:30,description:'Deal 1,500 true damage to a nearby monster or enemy minion and stun it for 1 second.'},
  heal:{name:'Heal',cd:120,description:'Restore 15% max health to yourself and nearby allied heroes. Gain 15% movement speed for 2 seconds.'},
  cleanse:{name:'Purify',cd:120,description:'Clear debuffs and gain crowd control immunity for 1.5 seconds. Can be used while stunned.'}
}
export const recommended=h=>h.lane==='Jungle'?'smite':h.lane==='Roaming'?'heal':'flash'
