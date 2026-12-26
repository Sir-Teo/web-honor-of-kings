// Keep keys scoped to this scoreboard. Signals, nested hero reports and
// the lead chart each handle their own arrow keys.
export function reportKeys(root){
  const all=selector=>[...root.querySelectorAll(selector)]
  const tabs=all('[data-panel]')
  const current=()=>root.querySelector('nav [aria-pressed=true]')
  const metric=()=>root.querySelector('[data-stat][aria-pressed=true]')
  const sort=()=>root.querySelector('[aria-sort] button')
  const firstPlayer=()=>root.querySelector('.board [data-player],.rankings tbody button')
  root.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
    const {key,target}=e
    if(key.toLowerCase()==='f'&&target.matches('[data-panel="5"]')){
      const toggle=root.querySelector('.trackView')
      if(toggle&&!e.repeat){e.preventDefault();toggle.click()}
      return
    }
    if(target.matches('input,select'))return
    if(key===' '&&target.matches('[data-panel="5"]')){
      e.preventDefault()
      const play=root.querySelector('.trackPlay')
      if(!e.repeat&&play){play.focus();play.click()}
      else if(!e.repeat)target.click()
      return
    }
    if(key.toLowerCase()==='t'){
      const button=root.querySelector('.combatTabs>button[aria-pressed=false],[data-lead][aria-pressed=false]')
      if(button&&!e.repeat){
        e.preventDefault()
        if(!target.matches('.leadPlot'))button.focus()
        button.click()
      }
      return
    }
    if(['h','v','p'].includes(key.toLowerCase())){
      const button=root.querySelector(({h:'.toggleHighlights',v:'.reportMvp',p:'.proficiencyGain'})[key.toLowerCase()])
      if(button&&!e.repeat){e.preventDefault();button.click()}
      return
    }
    function move(to,activate=false){
      if(!to)return
      e.preventDefault()
      to.focus()
      if(activate)to.click()
    }
    if(/^[1-6]$/.test(key)){
      if(!e.repeat)move(tabs[Number(key)-1],true)
      return
    }
    const dx=key==='ArrowLeft'?-1:key==='ArrowRight'?1:0
    const dy=key==='ArrowUp'?-1:key==='ArrowDown'?1:0
    if(!dx&&!dy)return
    function across(buttons,activate){
      move(buttons[(buttons.indexOf(target)+dx+buttons.length)%buttons.length],activate)
    }
    if(tabs.includes(target)){
      if(dx)across(tabs,true)
      if(dy<0)move(root.querySelector('.reportMvp'))
      if(dy>0)move(metric()||sort()||firstPlayer()||root.querySelector('.trackPlay,.combatTabs>button[aria-pressed=true]')||root.querySelector('.report button:enabled'))
    }else if(target.matches('.combatTabs>button')){
      if(dx)across(all('.combatTabs>button'),true)
      if(dy)move(dy<0?current():root.querySelector('.fightTools:not([hidden]) select,.defeats:not([hidden]) :is([data-fight],summary)')||root.querySelector('footer .gold'))
    }else if(target.matches('[data-fight]')&&dy){
      const times=all('[data-fight]')
      move(times[times.indexOf(target)+dy]||(dy<0?root.querySelector('.combatTabs>button'):root.querySelector('footer .gold')))
    }else if(target.matches('.toggleHighlights')){
      if(dx)across(all('.toggleHighlights'),false)
      if(dy)move(dy<0?current():target.closest('.board').querySelector('[data-player]'))
    }else if(target.matches('.reportMvp,.proficiencyGain')){
      if(dx)move(root.querySelector(target.matches('.reportMvp')?'.proficiencyGain':'.reportMvp'))
      if(dy>0)move(current())
    }else if(target.matches('[data-boss-guide],.river-report [data-rally],.pit-actions [data-walk]')){
      const card=target.closest('[data-pit]')
      const guide=card.querySelector('[data-boss-guide]')
      const buttons=[...card.querySelectorAll('button:enabled')]
      if(dx){
        const row=all('[data-pit]').filter(el=>!!el.querySelector('[data-boss-guide]')===!!guide&&el.querySelector('button:enabled'))
        const other=row.find(el=>el!==card)
        const action=target.hasAttribute('data-walk')?'[data-walk]':target===guide?'[data-boss-guide]':'[data-rally]'
        if(other)move(other.querySelector(action+':enabled')||other.querySelector('button:enabled'))
      }else{
        const trial=dy>0&&target===guide&&root.querySelector('#'+guide.getAttribute('aria-controls')+':not([hidden]) [data-drill]')
        move(trial||buttons[buttons.indexOf(target)+dy]||(dy<0?current():root.querySelector('#resume')))
      }
    }else if(target.matches('[data-drill]')){
      const section=target.closest('[data-guide]')
      const guide=root.querySelector('[aria-controls="'+section.id+'"]')
      const buttons=[...section.querySelectorAll('button')]
      if(dx)across(buttons,false)
      else move(buttons[buttons.indexOf(target)+dy]||(dy<0?guide:guide.parentElement.querySelector('[data-rally]:enabled')||root.querySelector('#resume')))
    }else if(target.matches('[data-lead]')){
      if(dx)across(all('[data-lead]'),true)
      else move(dy<0?metric():root.querySelector('.leadPlot'))
    }else if(target.matches('[data-stat],[data-sort]')){
      const stats=target.hasAttribute('data-stat')
      if(dx)across(all(stats?'[data-stat]':'[data-sort]'),stats)
      else move(dy<0?current():firstPlayer()||root.querySelector('[role=slider]'))
    }else if(target.matches('.board [data-player],.rankings tbody button')){
      const board=target.closest('.board')
      const rows=board?[...board.querySelectorAll('[data-player]')]:all('.rankings tbody button')
      const index=rows.indexOf(target)
      if(dx&&board){
        const other=all('.board').find(b=>b!==board)
        move(other?.querySelectorAll('[data-player]')[index])
      }else if(dy){
        if(index===0&&dy<0)move(metric()||sort()||current())
        else move(rows[index+dy]||root.querySelector('footer .gold'))
      }
    }else if(target.matches('footer button')){
      if(dx)across(all('footer button:not([hidden]):enabled'),false)
      if(dy<0)move(current())
    }
  })
}
