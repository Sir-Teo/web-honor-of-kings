import {heroes,art} from './heroes.js'
import {positions,laneSymbol} from './lane-info.js'
import {lanePreferences,toggleLane,firstPick} from './prepick.js'

const short=name=>name.replace(' Lane','')
export function laneSummary(saved){
  const plan=lanePreferences(saved)
  if(plan.fill)return 'Fill any lane'
  if(!plan.order.length)return 'Lane Pre-pick'
  return plan.order.map(lane=>`<img src="${laneSymbol(lane,true)}" alt="">${short(lane)}`).join(' <i>›</i> ')
}

export function pickLanes(dialog,current,settings,apply){
  const plan=lanePreferences(settings.prepick)
  dialog.innerHTML=`<section class="prepick" aria-labelledby="prepickTitle">
    <header><h2 id="prepickTitle">Lane Pre-pick</h2>
      <button class="dismiss" aria-label="Cancel lane preferences">×</button></header>
    <div class="prepBody">
      <div class="laneMap" aria-hidden="true">${positions.map(([lane,,x,y],i)=>
        `<button tabindex="-1" data-map="${i}" style="left:${x}%;top:${y}%"><img alt=""><span>${lane}</span></button>`).join('')}
      </div>
      <div class="prepChoices">
        <div class="prepHead"><b>Pick two lanes</b><b>Starting hero</b></div>
        ${positions.map(([lane,key],i)=>`<div class="prepRow">
          <button data-lane="${key}" aria-keyshortcuts="${i+1}"><img src="assets/lane-${key}-0.png" alt="">${lane}<strong></strong></button>
          <div class="starters" role="group" aria-label="${lane} starting hero">
            ${heroes.filter(h=>h.lane===lane).map(h=>`<button data-starter="${h.id}" title="${h.name}" aria-label="${h.name}"><img src="${art(h)}" alt=""></button>`).join('')}
          </div>
        </div>`).join('')}
      </div>
    </div>
    <div class="prepStatus" role="status"></div>
    <footer>
      <button id="heroLane">Hero lane</button>
      <button id="fillLanes" aria-keyshortcuts="F" title="Fill the open lane (F)">Fill</button>
      <button id="swapPriority" aria-keyshortcuts="S" title="Swap first choice and backup (S)">Swap</button>
      <button id="saveLanes" class="gold">Confirm</button>
    </footer>
  </section>`
  const section=dialog.querySelector('.prepick')
  const $=s=>section.querySelector(s)
  const rows=[...section.querySelectorAll('[data-lane]')]
  const status=$('.prepStatus')
  function refresh(){
    const {order,fill}=plan
    const [main,backup]=order
    const starter=lane=>firstPick(plan,lane,current,settings.favorites)
    for(const [i,row] of rows.entries()){
      const [lane,key]=positions[i],rank=order.indexOf(lane)+1
      const pin=$('[data-map="'+i+'"]')
      pin.querySelector('img').src='assets/branch-'+key+(rank||fill?'':'-blue')+'.png'
      for(const el of [row,pin])el.setAttribute('aria-pressed',!!rank||fill)
      row.querySelector('img').src='assets/lane-'+key+'-'+rank+'.png'
      row.querySelector('strong').textContent=rank||''
      row.title=lane+' ('+(i+1)+')'
      row.setAttribute('aria-label',lane+(rank===1?' · First choice':rank===2?' · Backup':''))
      const hero=starter(lane)
      for(const el of row.nextElementSibling.children)el.setAttribute('aria-pressed',+el.dataset.starter===hero.id)
    }
    $('#fillLanes').setAttribute('aria-pressed',fill)
    $('#heroLane').setAttribute('aria-pressed',!fill&&!main)
    $('#swapPriority').disabled=!backup
    $('#saveLanes').disabled=!!main&&!backup
    status.textContent=fill?'Fill the open lane after your teammates choose.':
      !main?'Your lane follows your hero. Select two lanes to set a preference.':
      !backup?short(main)+' · '+starter(main).name+' first. Choose a backup lane.':
      '1. '+short(main)+' · '+starter(main).name+'     2. '+short(backup)+' · '+starter(backup).name
  }
  for(const [i,row] of rows.entries()){
    const lane=positions[i][0]
    row.onclick=$('[data-map="'+i+'"]').onclick=()=>{toggleLane(plan,lane);refresh()}
    for(const el of row.nextElementSibling.children)el.onclick=()=>{
      plan.starters[lane]=+el.dataset.starter
      if(!plan.fill&&plan.order.length<2&&!plan.order.includes(lane))toggleLane(plan,lane)
      refresh()
      if(!plan.order.includes(lane))status.textContent=lane+' · '+el.title+' selected for this lane.'
    }
  }
  $('.dismiss').onclick=()=>dialog.close()
  $('#heroLane').onclick=()=>{plan.fill=false;plan.order=[];refresh()}
  $('#fillLanes').onclick=()=>{plan.fill=true;plan.order=[];refresh()}
  $('#swapPriority').onclick=()=>{plan.order.reverse();refresh()}
  $('#saveLanes').onclick=()=>{apply(plan);dialog.close()}
  section.onkeydown=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
    const key=e.key.toLowerCase()
    const button=key==='f'?$('#fillLanes'):key==='s'?$('#swapPriority'):rows[Number(key)-1]
    if(button){e.preventDefault();button.click()}
  }
  refresh()
  dialog.showModal()
  rows.find(row=>row.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true})
}
