import {art} from './heroes.js'
import {commonSkills} from './common.js'

export function loading(g){
  const side=team=>`<div class="lineup">${g.heroes.filter(u=>u.team===team).map(u=>
    `<article class="${u===g.player?'you':''}">
      <img src="${art(u.hero)}" alt="">
      <div><b>${u.hero.name}</b><small>${u.hero.lane}</small></div>
      <span>${u===g.player?'You · ':''}${commonSkills[u.common].name}</span>
    </article>`).join('')}</div>`
  return `<section class="loading">
    <header><img src="assets/logo.png" alt="Honor of Kings"><b>Hero’s Gorge &nbsp; · &nbsp; 5v5</b><button>Back to heroes</button></header>
    ${side(0)}
    <div class="versus"><span>Blue team</span><img src="assets/versus.png" alt="versus"><span>Red team</span></div>
    ${side(1)}
    <footer><progress value="0" max="100" aria-label="Battlefield loading"></progress><p role="status">Loading battlefield…</p></footer>
  </section>`
}
