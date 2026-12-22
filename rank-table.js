export function rankTable(title,ranks,current,available=false){
  const rows=ranks.map(({rank,level,cooldown,details})=>`
    <tr ${rank===current?'aria-current="true"':''}>
      <th scope="row">${rank}${rank===current?' · Now':available&&rank===current+1?' · Next':''}</th>
      <td>${level}</td><td>${+cooldown.toFixed(2)}s</td><td>${details.join(' · ')}</td>
    </tr>`).join('')
  return `<table aria-label="${title} ranks">
      <thead><tr><th>Rank</th><th>Min Lv.</th><th>Cooldown</th><th>Effect</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`
}
