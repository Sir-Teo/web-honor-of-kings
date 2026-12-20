const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    p.setDefaultTimeout(12000)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.click('#play')
    await p.click('.roster button:has-text("Arthur")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
      const {purchase,indexOf}=await import('./equipment.js')
      Match.prototype.tick=function(){
        if(window.g)return
        window.g=this
        this.time=68
        this.player.gold=2100
        const healer=this.heroes[5],tank=this.heroes[6],mage=this.heroes[7]
        healer.hero=heroes.find(h=>h.id===184)
        tank.gold=4000
        purchase(tank,indexOf(1333))
        mage.damageTo[this.player.hero.id]=[0,1532,0]
      }
    })
    await p.click('.confirm button')
    await p.waitForSelector('#score b',{timeout:25000})
    const before=await p.evaluate(()=>JSON.stringify(g.settings.builds))
    await p.keyboard.press('b')
    await p.keyboard.press('k')
    await p.waitForSelector('.battleShop[data-mode=key]')
    const row=id=>p.locator(`.goods [data-look]:has(img[src$="/items/${id}.png"])`)
    assert.match(await row(11210).innerText(),/Cai Yan/)
    assert.match(await row(1125).innerText(),/1,532 magic damage/)
    assert.match(await row(1126).innerText(),/1,200 HP/)
    await row(1125).click()
    await row(11210).click()
    assert.match(await p.innerText('.gearDetail'),/Mortal Punisher/)
    assert.equal(await p.evaluate(()=>g.player.gold),2100)
    await p.tap('.queueGear')
    assert.equal(await p.evaluate(()=>g.player.preorder),11210)
    await p.tap('.viewTree')
    await p.tap('#recipeBack')
    assert.equal(await row(11210).getAttribute('aria-pressed'),'true')
    for(const [width,height] of [[1280,720],[844,390],[740,320],[600,320],[390,844],[320,568],[568,320],[768,1024]]){
      await p.setViewportSize({width,height})
      await p.waitForTimeout(110)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'key-'+width+'.jpg'})
      const issues=await p.evaluate(()=>{
        const out=[]
        for(const el of document.querySelectorAll('.equipment,.equipment header,.equipment nav,.equipment footer,.goods,.goods button,.gearDetail,.recipeInfo,.inventory')){
          if(el.scrollWidth>el.clientWidth+2)out.push([el.className,el.scrollWidth,el.clientWidth])
        }
        for(const key of ['.queueGear','.takeGear','#keyGear','.goods','.gearDetail']){
          const r=document.querySelector(key).getBoundingClientRect()
          if(!r.width||r.x<0||r.bottom>innerHeight+1||r.right>innerWidth+1)out.push(key)
        }
        return out
      })
      assert.deepEqual(issues,[],width+' '+JSON.stringify(issues))
    }
    await p.setViewportSize({width:844,height:390})
    await p.tap('#resume')
    await p.waitForSelector('#quick.ordered')
    assert.match(await p.getAttribute('#quick','aria-label'),/Mortal Punisher/)
    await p.tap('#quick')
    await p.tap('#shop')
    await p.tap('#keyGear')
    assert.match(await row(11210).innerText(),/Owned/)
    await row(11210).tap()
    assert.equal(await p.innerText('.gearMsg'),'Equipped')
    assert.equal(await p.evaluate(()=>g.player.gold),20)
    assert.equal(await p.evaluate(()=>JSON.stringify(g.settings.builds)),before)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
