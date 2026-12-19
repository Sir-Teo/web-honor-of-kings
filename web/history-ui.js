import {recent,sessionOnly,limit,draftFromReport} from './history.js'
import {mvp,scoreboard,time} from './match-ui.js'
import {art} from './heroes.js'
import {items} from './equipment.js'

const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const best=g=>mvp(g.heroes.filter(u=>!u.team))===g.player
function row(g,i){
  const p=g.player
  return `<button class="matchRow ${g.winner?'lost':'won'}" data-match="${i}">
    <img class="playedHero" src="${art(p.hero)}" alt="">
    <span class="outcome"><strong>${g.winner?'Defeat':'Victory'}</strong><small>${p.hero.name} · ${p.hero.lane}</small></span>
    <span class="performance">${p.kills} / ${p.deaths} / ${p.assists}
      <small>${g.score[0]} – ${g.score[1]} &nbsp; · &nbsp; ${time(g.time)}</small></span>
    <span class="historyGear">${p.bag.map(k=>`<img alt="${items[k].name}" src="${items[k].icon}">`).join('')}</span>
    <span class="historyAward">${best(g)?`<img src="assets/award-${g.winner?'defeat':'victory'}.png" alt="MVP">`:''}</span>
    <time>${date.format(g.finished)}</time>
    <span aria-hidden="true">›</span>
  </button>`
}

export function showHistory(dialog,reuse,copyGear){
  const matches=recent()
  const played=[...new Map(matches.map(g=>[g.player.hero.id,g.player.hero])).values()]
  let filter='',scroll=0
  function list(focus){
    dialog.innerHTML=`<section class="history">
      <header><h2>Match history</h2><button aria-label="Close history" autofocus>×</button></header>
      ${matches.length?`<div class="historySummary">
        <select aria-label="Filter by hero"><option value="">All heroes</option>
          ${played.map(h=>`<option value="${h.id}">${h.name}</option>`).join('')}
        </select><div></div></div>
        <div class="historyList"></div>`:
        '<div class="noMatches"><img src="assets/record.png" alt=""><h3>No matches yet</h3><p>Finish a 5v5 battle to review both teams and the combat log.</p></div>'}
      <footer>Hero’s Gorge · 5v5 vs AI <small>${sessionOnly()?'Storage unavailable · This tab only':'Last '+limit+' matches on this browser'}</small></footer>
    </section>`
    dialog.querySelector('header button').onclick=()=>dialog.close()
    if(!matches.length)return
    const select=dialog.querySelector('select'),body=dialog.querySelector('.historyList')
    select.value=filter
    function update(){
      const games=matches.filter(g=>!filter||g.player.hero.id===Number(filter))
      const wins=games.filter(g=>!g.winner).length
      dialog.querySelector('.historySummary div').innerHTML=[
        [games.length,'Played'],[wins,'Wins'],[Math.round(100*wins/games.length)+'%','Win rate'],[games.filter(best).length,'MVP']
      ].map(([value,label])=>`<span><b>${value}</b><small>${label}</small></span>`).join('')
      body.innerHTML=games.map(row).join('')
      body.scrollTop=scroll
      for(const b of body.children)b.onclick=()=>{
        const index=Number(b.dataset.match)
        scroll=body.scrollTop
        function cancel(e){e.preventDefault();back()}
        function back(){
          dialog.removeEventListener('cancel',cancel)
          list(index)
        }
        dialog.addEventListener('cancel',cancel)
        const setup=reuse&&draftFromReport(games[index])
        scoreboard(dialog,games[index],{back,copyGear,reuse:setup&&(()=>{
          dialog.removeEventListener('cancel',cancel)
          dialog.close()
          reuse(setup)
        })})
        dialog.querySelector('[data-panel="0"]').focus()
      }
    }
    select.onchange=()=>{filter=select.value;scroll=0;update()}
    update()
    if(focus!=null)body.children[focus].focus({preventScroll:true})
  }
  list()
  dialog.showModal()
}
