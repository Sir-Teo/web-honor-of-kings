// The battle prefab has up to three effect labels per skill. Its text
// nodes contain placeholders, so these describe the actual match effects.
const heroTags={
  166:[['Speed','Dash','Silence'],['Area damage'],['Leap','Launch','Damage']],
  142:[['Pierce','Damage'],['Stun','Slow'],['Beam','Shield','Control immunity']],
  169:[['Enhanced attack'],['Vision','Slow'],['Global','Stun']],
  105:[['Dash','Launch'],['Shield','Slow','Pull'],['Slow','Launch']],
  538:[['Launch','Damage'],['Charge','Dash','Slow'],['Launch','Recast','Burn']],
  174:[['Charge','Pierce'],['Speed','Physical immunity'],['Leap','Stun']],
  167:[['Speed','Block','Shield'],['Dash','Vault','Decoy'],['Launch','Mark']],
  106:[['Pierce','Return'],['Launch','Damage'],['Speed','Area damage']],
  109:[['Pierce','Damage'],['Stun','Damage'],['Multi-hit']],
  152:[['Vision','Damage'],['Freeze','Damage'],['Shield','Area damage']],
  123:[['Sweep','Enchant'],['Slow','Shield','Heal'],['Leap','Launch','Defense']],
  112:[['Slow','Vision'],['Global','Knockback'],['Vision','Slow']],
  114:[['Shield','Speed','Launch'],['Stun','Damage'],['Slow','Area damage']],
  117:[['Dash','Slow'],['Area damage'],['Shield','Speed','Damage']],
  153:[['Area damage'],['Slow','Stun','Heal'],['Dash','Damage'],['Stealth','Speed']],
  129:[['Speed','Enhanced attack'],['Slow','Heal','Attack speed'],['Leap','True damage']],
  184:[['Heal','Speed'],['Stun','Bounce'],['Heal','Defense']],
  118:[['Slow','Delay'],['Speed','Recovery'],['Silence','Slow']],
  193:[['Slow','Heal','Speed'],['Launch','Dash'],['Defense','Burn','Speed']],
  110:[['Slow','Multi-hit'],['Shield','Speed'],['Barrage','Recast']],
  537:[['Dash','Shield'],['Knockback','Damage'],['Flight','Control immunity','Shield']]
}

const spellTags={
  flash:['Blink'],smite:['True damage','Stun'],heal:['Heal','Speed'],execute:['True damage'],
  sprint:['Speed','Clear slows'],stun:['Stun','Slow'],frenzy:['Lifesteal','Resistance'],
  intimidate:['Damage reduction'],disrupt:['Structures','Silence','Protection'],
  cleanse:['Cleanse','Control immunity'],teleport:['Channel','Teleport']
}

export function skillTags(p,i){
  if(i==='passive')return []
  if(i==='recall')return ['Channel','Return']
  if(i==='recovery')return p.maxMana?['Heal','Mana']:['Heal']
  if(i===3)return spellTags[p.common]
  return heroTags[p.hero.id][i==='shadow'?3:i]
}

export function tagMarkup(p,i,form){
  const tags=form?.tags??skillTags(p,i)
  return tags.length?'<div class="skillTags">'+tags.map(t=>'<em>'+t+'</em>').join('')+'</div>':''
}
