// Keep changing mana costs next to cooldowns. A second line keeps the
// effect column readable on a phone. Fixed costs stay in the header.
export function rankTiming(row,showCost){
  const mana=showCost?`<small class="rankMana">${row.cost} MP</small>`:''
  return +row.cooldown.toFixed(2)+'s'+mana
}

export function rankTable(title,ranks,current,available=false){
  const before=available&&ranks.find(r=>r.rank===current)
  function effect(rank,details){
    if(!before||rank!==current+1)return details.join(' · ')
    return details.map((text,k)=>text===before.details[k]?text:'<strong>'+text+'</strong>').join(' · ')
  }
  const showCost=ranks.some(r=>r.cost!==ranks[0].cost)
  const rows=ranks.map(row=>{
    const {rank,level,details}=row
    return `<tr ${rank===current?'aria-current="true"':''}>
      <th scope="row">${rank}${rank===current?' · Now':available&&rank===current+1?' · Next':''}</th>
      <td>${level}</td><td>${rankTiming(row,showCost)}</td><td>${effect(rank,details)}</td>
    </tr>`
  }).join('')
  return `<table aria-label="${title} ranks">
      <thead><tr><th>Rank</th><th>Min Lv.</th><th>Cooldown</th><th>Effect</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`
}
