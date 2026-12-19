const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const screens=[[320,568],[568,320],[640,360],[812,375],[430,932],[768,1024],[1024,768],
  [912,820],[1180,820],[1366,768],[1440,900],[1920,1080],[2560,1080]]
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({reducedMotion:'reduce'})
    p.setDefaultTimeout(9000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.clock.install()
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    // Supply a fixed shuffle so the first enemy ban always takes Arthur.
    await p.evaluate(async()=>{
      const {BanPick}=await import('./ban-pick.js'),{heroes}=await import('./heroes.js')
      const reset=BanPick.prototype.resetPositions
      BanPick.prototype.resetPositions=function(){this.pools=[heroes,heroes];reset.call(this)}
    })
    const start=async seat=>{
      await p.keyboard.press('d')
      await p.keyboard.press(String(seat))
      await p.keyboard.press('Enter')
      await p.click('[data-hero="169"]')
      await p.click('#bpConfirm')
    }
    await start(5)
    await p.click('[data-filter="Jungle"]')
    await p.clock.fastForward(1000)
    assert.equal(await p.getAttribute('[data-filter=Jungle]','aria-pressed'),'true')
    await p.click('#bpConfirm')
    assert.equal(await p.innerText('.bpBar small'),'Arthur was banned')
    assert.equal(await p.getAttribute('[data-filter=""]','aria-pressed'),'true')
    await p.keyboard.press('ArrowUp')
    assert.equal(await p.innerText('#bpChoice b'),'Devara')
    await p.keyboard.press('Escape')
    await start(1)
    await p.click('[data-hero="153"]')
    await p.click('#bpConfirm')
    await p.click('#bpConfirm')
    await p.waitForSelector('#bpStage[aria-busy=false] canvas')
    assert.ok(await p.isVisible('#bpKeys'))
    await p.keyboard.press('2')
    assert.ok(await p.isVisible('#bpCancel'))
    await p.keyboard.press('Escape')
    assert.ok(!await p.isVisible('#bpCancel'))
    await p.keyboard.press('3')
    await p.keyboard.press('Enter')
    assert.equal(await p.getAttribute('[data-side="0"] [data-seat="2"]','data-pick'),'153')
    await p.keyboard.press('3')
    await p.keyboard.press('Enter')
    await p.waitForSelector('#bpStage[data-hero="153"][aria-busy=false]')
    await p.click('.bpSkills [aria-label="Shadow"]')
    await p.waitForSelector('.skillPreview')
    await p.click('[aria-label="Close skills"]')
    await p.evaluate(()=>document.fonts.ready)
    for(const phase of ['ready','intent','filtered']){
      if(phase==='intent'){
        await p.keyboard.press('Escape')
        await p.click('#banPick')
        await p.click('[data-hero="153"]')
      }
      if(phase==='filtered')await p.click('[data-filter="Jungle"]')
      for(const [width,height] of screens){
        await p.setViewportSize({width,height})
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
        const confirm=await p.locator('#bpConfirm').boundingBox()
        assert.ok(confirm.y+confirm.height<=height&&confirm.y>height*.75)
        const overflow=await p.evaluate(()=>{
          const targets=document.querySelectorAll('.bpBar,.bpBans,.bpSlot,.bpArena,.bpFooter,#bpReady,#bpGrid,.bpSkills,.bpOptions,#bpGear,#bpChoice,.bpCenter nav,#bpKeys')
          return [...targets].filter(b=>b.offsetWidth&&(
            b.scrollWidth>b.clientWidth+1||!b.matches('#bpReady,#bpGrid')&&b.scrollHeight>b.clientHeight+1
          )).map(b=>[b.id||b.className,b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight])
        })
        if(overflow.length)errors.push([width,height,phase,...overflow])
        if(process.env.CAPTURE)await p.screenshot({path:'.work/resize-'+phase+width+'.jpg'})
      }
    }
    assert.deepEqual(errors,[])
    console.log('Lane filter, lost pick, keyboard navigation, Shadow and '+screens.length+' window sizes passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
