import {displayTable} from './report-update.js'
import {wealth} from './equipment.js'
import {art} from './heroes.js'

const columns=[
  ['gold','Gold','Gold held plus equipment value'],
  ['level','Level','Hero level'],
  ['kda','KDA','Kills plus assists divided by deaths, with a minimum divisor of one'],
  ['damage','Damage','Damage dealt to heroes']
]

// Use the displayed precision for ties. Never reorder the match roster,
// whose indices also identify heroes in signals and detailed reports.
export function rankedHeroes(heroes,key,ascending=false){
  const rows=heroes.map((u,index)=>({
    u,index,gold:wealth(u),level:u.level,damage:Math.floor(u.damage),
    kda:Number(((u.kills+u.assists)/Math.max(1,u.deaths)).toFixed(2))
  }))
  rows.sort((a,b)=>b[key]-a[key])
  let rank=1
  rows.forEach((row,i)=>{
    if(i&&row[key]!==rows[i-1][key])rank=i+1
    row.rank=rank
  })
  if(ascending)rows.sort((a,b)=>a[key]-b[key])
  return rows
}

export function matchRanks(report,g,inspect){
  report.innerHTML=`<table class="rankings" aria-label="Match rankings">
    <thead><tr><th scope="col">#</th><th scope="col">Hero</th>
      ${columns.map(([key,name,title])=>`<th scope="col"><button data-sort="${key}" title="${title}">
        <img src="assets/compare-${key}.png" alt="">${name}</button></th>`).join('')}
    </tr></thead><tbody></tbody>
  </table><p class="rankHelp"></p>`
  const buttons=[...report.querySelectorAll('[data-sort]')]
  const body=report.querySelector('tbody')
  let selected,ascending,refresh
  function show(key){
    ascending=key===selected&&!ascending
    selected=key
    report.scrollTop=0
    for(const button of buttons){
      const th=button.parentElement
      if(button.dataset.sort===key)th.setAttribute('aria-sort',ascending?'ascending':'descending')
      else th.removeAttribute('aria-sort')
    }
    report.querySelector('.rankHelp').textContent=columns.find(c=>c[0]===key)[2]
    refresh=displayTable(body,()=>rankedHeroes(g.heroes,key,ascending).map(row=>{
      const {u,rank,index}=row
      const side=u.team?'Red':'Blue'
      return `<tr data-player="${index}" class="${side.toLowerCase()}${u===g.player?' you':''}">
        <td>${rank}</td><th scope="row"><button aria-label="Inspect ${u.hero.name}, ${side} team">
          <img alt="" src="${art(u.hero)}"><span>${u.hero.name}<small>${u===g.player?'You · ':''}${side}</small></span>
        </button></th>
        ${columns.map(([id])=>`<td class="${id===key?'sortValue':''}">${id==='kda'?
          row.kda.toFixed(2)+'<small>'+u.kills+'/'+u.deaths+'/'+u.assists+'</small>':row[id].toLocaleString('en-US')}</td>`).join('')}
      </tr>`
    }).join(''),()=>{
      for(const row of body.rows)row.onclick=()=>inspect(g.heroes[row.dataset.player])
    })
  }
  for(const button of buttons)button.onclick=()=>show(button.dataset.sort)
  show('gold')
  return ()=>refresh()
}
