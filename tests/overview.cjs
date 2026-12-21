const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true})
    p.setDefaultTimeout(9000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const open=()=>p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const capture=async name=>{
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+name+'.jpg'})
    }
    // Start a real idle request, then leave before the response. No
    // unmounted card should render or replace a later gallery's portraits.
    let release
    const ready=new Promise(r=>release=r)
    await p.route('**/167-idle.json',async route=>{
      await ready
      await route.continue()
    },{times:1})
    await open()
    await p.tap('#heroes')
    const pending=p.waitForRequest('**/167-idle.json')
    await p.tap('.browse')
    await p.evaluate(()=>window.oldGrid=document.querySelector('.gallery div'))
    await p.waitForSelector('.gallery [aria-label=Wukong] img')
    await pending
    const wukong='.gallery [aria-label=Wukong]'
    await p.tap('.gallery header button')
    await p.tap('.browse')
    release()
    await p.waitForSelector(wukong+' canvas')
    assert.equal(await p.evaluate(()=>oldGrid.querySelectorAll('[aria-label=Wukong] canvas').length),0)
    assert.equal(await p.locator('.gallery .painted').count(),8)
    assert.equal(await p.locator('.gallery .posed').count()<13,true,'skip offscreen rows')
    await capture('phone')
    // Visit each row without allowing a fixed sleep to hide a lost request.
    for(const card of await p.locator('.gallery .heroBust:not(.painted)').all()){
      await card.scrollIntoViewIfNeeded()
      await card.locator('canvas').waitFor()
    }
    assert.equal(await p.locator('.gallery .posed').count(),13)
    await p.evaluate(()=>{
      window.poses=new Map([...document.querySelectorAll('.gallery .posed canvas')].map(canvas=>
        [canvas.closest('button').querySelector('b').textContent,canvas]))
    })
    await p.evaluate(()=>document.querySelector('.gallery div').scrollTop=0)
    for(const [width,height] of [[320,568],[390,844],[480,320],[568,320],[740,320],[760,412],[768,1024],[1024,768],[1280,720],[1920,1080]]){
      await p.setViewportSize({width,height})
      await p.evaluate(()=>document.fonts.ready)
      const bad=await p.evaluate(()=>{
        const issues=[]
        const bounds=el=>el.getBoundingClientRect()
        const bar=[...document.querySelectorAll('.gallery header > *, .gallery .filters > *')].map(bounds).sort((a,b)=>a.left-b.left)
        for(const [i,a] of bar.entries())for(const b of bar.slice(i+1)){
          if(a.right>b.left+1&&a.bottom>b.top&&b.bottom>a.top)issues.push('overlapping controls')
        }
        for(const el of document.querySelectorAll('.gallery, .gallery nav, .gallery div, .gallery article button, .gallery small, .gallery article b')){
          if(el.scrollWidth>el.clientWidth+1)issues.push('overflow '+el.tagName)
        }
        for(const card of document.querySelectorAll('.gallery article')){
          const {width:w,height:h}=bounds(card)
          if(Math.abs(w*280/180-h)>1)issues.push('card shape')
          if(bounds(card.querySelector('b')).bottom>bounds(card.querySelector('small')).top+1)issues.push('role overlap')
        }
        if(bounds(document.querySelector('.gallery article small')).bottom>innerHeight)issues.push('first role below fold')
        return issues
      })
      assert.deepEqual(bad,[],String(width)+' '+bad)
      if(width===1280||width===568)await capture('overview'+width)
    }
    await p.locator('.gallery article button').first().focus()
    const cols=await p.locator('.gallery div').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('ArrowRight')
    assert.ok(await p.locator('.gallery article button').nth(cols+1).evaluate(el=>el===document.activeElement))
    await p.keyboard.press('Enter')
    assert.ok(await p.isHidden('.gallery'))
    await p.tap('.back')
    await p.tap('#banPick')
    await p.waitForFunction(()=>document.querySelectorAll('#bpGrid .posed canvas').length===13)
    assert.equal(await p.evaluate(()=>[...document.querySelectorAll('#bpGrid .posed canvas')].every(canvas=>
      poses.get(canvas.closest('button').title.split(' · ')[0])===canvas)),true,'draft reuses each matching gallery pose')
    await p.setViewportSize({width:1280,height:720})
    await p.waitForFunction(()=>!document.querySelector('.bpArena').getAnimations().length)
    await capture('draft')
    await p.tap('#bpFind')
    await p.fill('#bpQuery','Wukong')
    await p.waitForSelector('#bpGrid.single button:visible canvas')
    const portrait=p.locator('#bpGrid.single button:visible .heroBust')
    assert.ok(await portrait.evaluate(el=>+getComputedStyle(el).zIndex>+getComputedStyle(el.parentElement,'::before').zIndex))
    await capture('single')
    await p.tap('#bpGrid.single button:visible')
    assert.equal(await p.textContent('#bpChoice b'),'Wukong')
    await p.tap('#bpExit')
    await p.setViewportSize({width:320,height:568})
    await p.tap('#heroes')
    await p.tap('.browse')
    await p.waitForSelector(wukong+' canvas')
    assert.ok(await p.locator(wukong+' canvas').evaluate(el=>el===poses.get('Wukong')))
    assert.ok(await p.locator('.gallery .posed').count()<13,'cached cards still respect the viewport')
    assert.deepEqual(errors,[])
    console.log('Hero cards, lazy poses, reopening, layouts, keyboard navigation and draft search passed')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
