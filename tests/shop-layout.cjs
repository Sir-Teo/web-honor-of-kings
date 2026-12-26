const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=process.env.CANVAS==='1'?await launch.launchChrome({canvas:true}):await launch()
  try{
    const p=await browser.newPage({hasTouch:true,viewport:{width:1280,height:720}})
    p.setDefaultTimeout(8000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    const shot=async name=>{
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'shop-'+name+'.jpg'})
    }
    const check=async(width,height)=>{
      await p.setViewportSize({width,height})
      await p.evaluate(()=>document.fonts.ready)
      await p.waitForTimeout(90)
      await shot(width+'-'+await p.getAttribute('.equipment','data-mode'))
      const failures=await p.evaluate(()=>{
        const out=[]
        for(const el of document.querySelectorAll('dialog[open],.equipment,.equipment header,.equipment nav,.equipment footer,.shopTree,.shopCatalog,.goods,.gearDetail,.shopTiers,.shopTiers button,.inventory,.gearBranch,.gearDetail button,.goods button')){
          if(!el.clientWidth)continue
          if(el.scrollWidth>el.clientWidth+2)out.push(el.className+' '+el.scrollWidth+'/'+el.clientWidth)
        }
        for(const selector of ['#shopLayout','#resume','.goods','.takeGear','.queueGear','.inventory']){
          const el=document.querySelector(selector),r=el.getBoundingClientRect()
          const minHeight=selector==='.goods'?50:18
          if(r.height<minHeight||r.y<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)out.push([selector,r.toJSON()])
        }
        return out
      })
      assert.deepEqual(failures,[],width+' '+JSON.stringify(failures))
    }
    const entry=id=>p.locator(`.goods [data-look]:has(img[src$="/${id}.png"])`)
    const part=id=>p.locator(`.shopTree [data-node]:has(img[src$="/${id}.png"])`)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(!window.g){window.g=this;this.player.gold=10000}
        tick.call(this,dt)
      }
    })
    await p.click('.confirm button')
    await p.waitForSelector('#score b',{timeout:20000})
    await p.keyboard.press('b')
    await p.waitForSelector('.battleShop')
    await p.keyboard.press('t')
    await p.waitForSelector('#shopLayouts')
    await p.waitForLoadState('networkidle')
    await shot('picker')
    await p.keyboard.press('Escape')
    assert.equal(await p.isVisible('#shopLayouts'),false)
    assert.ok(await p.isVisible('.equipment'))
    await p.keyboard.press('t')
    await p.keyboard.press('3')
    assert.equal(await p.getAttribute('.equipment','data-mode'),'detailed')
    await p.tap('.equipment nav button:has-text("Physical")')
    await p.tap('[data-tier="high"]')
    assert.equal(await entry(1111).count(),0)
    await entry(1132).tap()
    await p.tap('.queueGear')
    assert.equal(await p.evaluate(()=>g.player.preorder),1132)
    assert.equal(await part(1111).count(),2)
    await part(1111).first().tap()
    assert.equal(await p.locator('.shopTree [aria-pressed=true]').count(),1)
    assert.match(await p.innerText('.gearDetail'),/Iron Sword/)
    assert.equal(await p.locator('.inventory button').count(),0)
    await p.tap('.takeGear')
    assert.equal(await p.locator('.inventory button').count(),1)
    assert.match(await p.innerText('.gearDetail'),/Bloodweeper/)
    assert.match(await p.innerText('.takeGear'),/1725/)
    assert.equal(await p.locator('.gearBranch .held').count(),1)
    assert.match(await part(1122).innerText(),/760/)
    for(const [w,h] of [[1280,720],[844,390],[740,320],[600,320],[390,844],[320,568],[568,320],[768,1024]]){
      await check(w,h)
    }
    await p.setViewportSize({width:1280,height:720})
    await p.tap('#swapShop')
    await p.tap('#planPreview')
    for(const [w,h] of [[600,500],[360,320],[439,320],[568,340],[1024,768]])await check(w,h)
    await part(1122).tap()
    assert.match(await p.innerText('.takeGear'),/485/)
    assert.match(await p.innerText('.gearDetail'),/275 gold of credit shown on another branch/)
    await p.tap('.takeGear')
    assert.match(await p.innerText('.takeGear'),/1240/)
    await p.tap('.takeGear')
    assert.equal(await p.evaluate(()=>g.player.preorder),null)
    assert.equal(await p.getAttribute('.inventory button','aria-label'),'Bloodweeper')
    await p.tap('#shopLayout')
    await p.tap('#shopLayouts [data-layout=compact]')
    await p.waitForSelector('.equipment[data-mode=compact]')
    await check(1280,720)
    await check(390,844)
    await entry(1111).focus()
    await p.keyboard.press('ArrowRight')
    assert.equal(await entry(1112).evaluate(el=>el===document.activeElement),true)
    await p.keyboard.press('ArrowLeft')
    await p.keyboard.press('Enter')
    assert.match(await p.innerText('.gearDetail'),/Iron Sword/)
    await entry(1111).tap()
    assert.equal(await p.locator('.inventory button').count(),1)
    await p.tap('.takeGear')
    assert.equal(await p.locator('.inventory button').count(),2)
    await p.tap('.viewTree')
    await p.tap('#recipeBack')
    assert.match(await p.innerText('.gearDetail'),/Iron Sword/)
    await p.tap('#resume')
    await p.tap('#shop')
    assert.equal(await p.getAttribute('.equipment','data-mode'),'compact')
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).shopLayout),'compact')
    await p.tap('#shopLayout')
    await p.tap('#shopLayouts [data-layout=classic]')
    assert.ok(await p.isVisible('.goods [data-buy]'))
    await p.reload()
    assert.equal(await p.evaluate(async()=>(await import('./settings.js')).settings.shopLayout),'classic')
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
