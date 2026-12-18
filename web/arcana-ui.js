import {arcana,colors,bonuses,count,pageFor,preset,presets,recommendedPage,summary} from './arcana.js'
import {art} from './heroes.js'

export function editArcana(dialog,hero,pages,save){
  let page=pageFor(hero,pages),color=0
  const recommended=recommendedPage(hero)
  dialog.innerHTML=`<section class="arcEditor">
    <header><img src="${art(hero)}" alt=""><h2>Arcana <small>${hero.name}</small></h2>
      <select aria-label="Arcana preset"><option disabled value="">Custom</option>${Object.keys(presets).map(name=>`<option value="${name}">${name}${name===recommended?' ★':''}</option>`).join('')}</select>
      <button aria-label="Cancel">×</button></header>
    <nav>${colors.map((name,i)=>`<button data-color="${i}">${name} <span></span></button>`).join('')}</nav>
    <div class="arcRows"></div>
    <aside><h3>Level 5 bonuses</h3><dl aria-live="polite"></dl></aside>
    <footer><button data-reset>Recommended</button><output></output><button class="gold" data-save>Save</button></footer>
  </section>`
  const $=s=>dialog.querySelector(s),rows=$('.arcRows'),select=$('select')
  const tabs=[...dialog.querySelectorAll('nav button')]
  function update(){
    select.value=Object.keys(presets).find(name=>preset(name).every((n,i)=>n===page[i]))||''
    const total=page.reduce((a,b)=>a+b,0)
    tabs.forEach((b,i)=>{
      b.setAttribute('aria-pressed',i===color)
      b.querySelector('span').textContent=count(page,i)+'/10'
    })
    for(const row of rows.children){
      const i=+row.dataset.index,n=page[i]
      row.querySelector('b').textContent=n
      row.querySelector('[data-minus]').disabled=!n
      row.querySelector('[data-plus]').disabled=count(page,color)>=10
      row.querySelector('[data-fill]').disabled=n===10
      row.classList.toggle('equipped',n>0)
    }
    $('dl').innerHTML=summary(bonuses(page)).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')
    $('output').textContent=total===30?'Lv. 150':total+' / 30'
    $('[data-save]').disabled=total!==30
  }
  function show(c){
    color=c
    rows.dataset.color=c
    rows.innerHTML=arcana.slice(c*10,c*10+10).map(([name,stats],j)=>`<article data-index="${c*10+j}">
      <div><strong>${name}</strong><small>${summary(stats).map(pair=>pair.join(' ')).join(' · ')}</small></div>
      <button data-minus aria-label="Remove one ${name}">−</button><b></b>
      <button data-plus aria-label="Add one ${name}">+</button>
      <button data-fill aria-label="Use ten ${name}" title="Replace all ${colors[c]} slots with ${name}">×10</button>
    </article>`).join('')
    rows.scrollTop=0
    update()
  }
  rows.onclick=e=>{
    const button=e.target.closest('button')
    if(!button||button.disabled)return
    const i=+button.closest('article').dataset.index
    if(button.hasAttribute('data-fill')){
      page.fill(0,color*10,color*10+10)
      page[i]=10
    }else page[i]+=button.hasAttribute('data-plus')?1:-1
    update()
  }
  tabs.forEach((b,i)=>b.onclick=()=>show(i))
  select.onchange=()=>{page=preset(select.value);update()}
  $('[data-reset]').onclick=()=>{page=preset(recommended);show(0)}
  $('header button').onclick=()=>dialog.close()
  $('[data-save]').onclick=()=>{
    pages[hero.id]=page.slice()
    save()
    dialog.close()
  }
  show(0)
  dialog.showModal()
}
