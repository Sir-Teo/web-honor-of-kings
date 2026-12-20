const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    p.setDefaultTimeout(4000)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.evaluate(async()=>{
      const {loadingScreen}=await import('./loading.js'),{loading}=await import('./match-ui.js')
      const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
      const {preset}=await import('./arcana.js')
      const main=document.querySelector('main')
      main.className='battle'
      const h=heroes.find(h=>h.id===153),page=preset('Tank')
      page[0]=6
      page[1]=4
      window.mount=(mirror=false)=>{
        window.controller?.abort()
        const g=new Match(h,{arcana:{153:page}},null,heroes,{153:'sprint'},undefined,
          {arcana:{153:preset('Support')}},mirror?h:undefined)
        g.player.common='intimidate'
        main.innerHTML=loading(g)
        window.controller=new AbortController()
        loadingScreen(main.firstElementChild,g,{quality:'eco'},controller.signal)
      }
      mount()
    })
    const cards=p.locator('.inspectHero'),hint=p.locator('#heroHint')
    assert.equal(await cards.count(),10)
    for(const [width,height] of [[1280,720],[320,568],[568,320],[844,390],[768,1024],[800,450]]){
      await p.setViewportSize({width,height})
      for(const i of width===1280?[0,1,2,3,4,5,6,7,8,9]:[0,9]){
        const card=cards.nth(i)
        if(width===1280)await card.click()
        else await card.tap()
        assert.equal(await card.getAttribute('aria-expanded'),'true')
        const [hero,spell]=await card.evaluate(b=>['b','em'].map(s=>b.parentElement.querySelector(s).textContent))
        assert.equal(await hint.locator('.hintIcons b').textContent(),hero)
        assert.ok((await hint.innerText()).includes('Spell · '+spell+' · '))
        if(!i){
          assert.match(await hint.textContent(),/Fate ×6 · Red Moon ×4/)
          assert.equal(await hint.locator('button').count(),6)
          assert.match(await hint.textContent(),/Max HP \+1052\.2/)
          if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'inspect-'+width+'.jpg'})
        }
        assert.ok(await hint.evaluate(el=>{
          const box=el.getBoundingClientRect(),card=document.querySelector('.inspectHero[aria-expanded=true]').getBoundingClientRect()
          return box.top>=0&&box.bottom<=innerHeight&&box.left>=0&&box.right<=innerWidth+1&&
            (card.bottom<=box.top||card.top>=box.bottom)&&el.scrollWidth<=el.clientWidth+1&&
            [...el.querySelectorAll('button')].every(b=>b.offsetHeight>=28&&b.offsetWidth>=28)
        }),hero+' '+width)
        await p.keyboard.press('Escape')
        assert.ok(await card.evaluate(el=>document.activeElement===el))
      }
    }
    await p.evaluate(()=>mount(true))
    assert.equal(await cards.count(),2)
    await cards.last().focus()
    await p.keyboard.press('Enter')
    assert.match(await hint.textContent(),/Sprint · 90s/)
    assert.match(await hint.textContent(),/Compassion ×10/)
    await p.keyboard.press('ArrowRight')
    assert.match(await hint.innerText(),/Skill 1 ·/)
    assert.match(await hint.innerText(),/Rank 2 · 4\.32s · 30 MP/)
    await p.keyboard.press('ArrowRight')
    assert.match(await hint.innerText(),/Rank 1 · 7\.2s · 60 MP/)
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('ArrowLeft')
    assert.match(await hint.innerText(),/Passive ·/)
    await p.keyboard.press('Escape')
    await cards.first().tap()
    assert.match(await hint.textContent(),/Intimidate · 90s/)
    assert.match(await hint.textContent(),/Red Moon ×4/)
    await cards.last().focus()
    assert.ok(await hint.isHidden())
    await p.keyboard.press('Enter')
    assert.ok(await hint.isVisible())
    await p.evaluate(()=>controller.abort())
    assert.ok(await hint.isHidden())
    assert.equal(await p.locator('.inspectHero:disabled').count(),2)
    assert.deepEqual(errors,[])
    console.log('Both teams, mixed Arcana, practice mirrors, skills, keyboard, touch and abort OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
