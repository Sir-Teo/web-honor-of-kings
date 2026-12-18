import {attributes} from './progression.js'
import {pageFor,bonuses,summary} from './arcana.js'
import {art} from './heroes.js'

const display=n=>String(+n.toFixed(2))
export function showAttributes(dialog,hero,pages){
  const {attack=0,health=0,armor=0,resist=0,speed=0,swift=0,...other}=bonuses(pageFor(hero,pages))
  dialog.innerHTML=`<section class="attributes">
    <header><img src="${art(hero)}" alt=""><div><h2>${hero.name}</h2><small>${hero.role} · ${hero.lane}</small></div>
      <button aria-label="Close attributes">×</button></header>
    <div class="levelPicker">
      <output for="heroLevel"></output>
      <button aria-label="Previous level">−</button>
      <input type="range" min="1" max="15" value="1" id="heroLevel" aria-label="Hero level" autofocus>
      <button aria-label="Next level">+</button>
      <button class="maxLevel">Max</button>
    </div>
    <div class="attributeScroll">
      <table><thead><tr><th>Attribute</th><th>Base</th><th>Arcana</th><th>Total</th></tr></thead><tbody></tbody></table>
      <small>Before equipment and temporary effects</small>
    </div>
  </section>`
  const $=s=>dialog.querySelector(s),slider=$('input')
  const [prev,next,max]=dialog.querySelectorAll('.levelPicker button')
  function update(){
    const level=slider.valueAsNumber
    const base=attributes(hero,level)
    $('output').textContent='Lv. '+level
    prev.disabled=level===1;max.disabled=next.disabled=level===15
    const row=(name,value,bonus=0,suffix='')=>`<tr><th scope="row">${name}</th>
      <td>${display(value)+suffix}</td><td>${bonus?'+'+display(bonus)+suffix:'—'}</td>
      <td>${display(value+bonus)+suffix}</td></tr>`
    $('tbody').innerHTML=[
      row('Max HP',base.hp,Math.round(health)),
      base.mana?row('Max mana',base.mana):'',
      row('Physical attack',base.atk,attack),
      row('Physical defense',base.armor,armor),
      row('Magic defense',base.resist,resist),
      row('Move speed',base.move,base.move*swift/100),
      row('Attack speed bonus',base.speed,speed,'%'),
      ...summary(other).map(([label,value])=>row(label,0,parseFloat(value),value.endsWith('%')?'%':''))
    ].join('')
  }
  slider.oninput=update
  prev.onclick=()=>{slider.stepDown();update()}
  next.onclick=()=>{slider.stepUp();update()}
  max.onclick=()=>{slider.value=15;update()}
  $('header button').onclick=()=>dialog.close()
  update()
  dialog.showModal()
}
