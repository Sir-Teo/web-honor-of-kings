const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
    const errors=[]
    page.setDefaultTimeout(20000)
    page.on('pageerror',e=>errors.push(e.message))
    const press=s=>page.click(s)
    const values=s=>page.locator(s).allTextContents()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {sampleEconomy}=await import('./economy.js')
      // Freeze the same close lead on opposite sides. The shared 84g
      // also straddles the Watch HUD's rounding threshold at 1,650.
      Match.prototype.tick=function(){
        if(window.game===this)return
        window.game=this
        this.time=472
        const side=this.botPlayer?1:0
        for(const u of this.heroes)if(u.team===side)u.gold+=16.8
        this.heroes[1].gold+=67
        this.heroes[6].gold+=67
        this.heroes[side?0:5].gold+=81
        sampleEconomy(this)
      }
    })
    await press('#watchDraft')
    await page.waitForFunction(()=>document.querySelector('.watchScore time')?.textContent==='07:52')
    assert.deepEqual(await values('.watchScore small'),['1,648','1,651'])
    assert.equal(await page.textContent('.watchClock em'),'Red +3')
    assert.equal(await page.getAttribute('.watchClock em','data-team'),'1')
    assert.match(await page.getAttribute('.watchScore','aria-description'),/^07:52\. .*Red 0 kills, 1,651 gold\. Gold lead Red \+3$/)
    await press('.watchPause')
    async function checkLayout(width,height,capture=false){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      assert.ok(await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const board=rect('.watchScore'),map=rect('[data-layer="mini"]'),exit=rect('.watchExit')
        const clock=rect('.watchClock'),time=rect('.watchClock time'),lead=rect('.watchClock em')
        return map.right<=board.left&&board.right<=exit.left&&clock.left>=board.left-1&&clock.right<=board.right+1&&
          time.left>=clock.left-1&&lead.left>=clock.left-1&&lead.right<=clock.right+1&&(time.bottom<=lead.top||time.right<=lead.left)
      }),width+'px Watch clock and scores must fit')
      if(capture&&process.env.CAPTURE)await page.screenshot({path:'.work/fair-play-watch-'+width+'.png'})
    }
    for(const [width,height] of [[1280,720],[740,320],[568,320],[320,568],[390,844]])await checkLayout(width,height,true)
    async function awardGold(award,expected,team){
      await page.evaluate(n=>{game.heroes[0].gold+=n},award)
      await press('.watchStep')
      await page.waitForFunction(label=>document.querySelector('.watchClock em').textContent===label,expected)
      assert.equal(await page.getAttribute('.watchClock em','data-team'),team)
      assert.ok((await page.getAttribute('.watchScore','aria-description')).startsWith('07:52.00. '))
    }
    await awardGold(3,'Even',null)
    await awardGold(26000,'Blue +26,000','0')
    await checkLayout(320,568)
    await checkLayout(568,320)
    await page.setViewportSize({width:1280,height:720})
    await awardGold(-26003,'Red +3','1')
    await press('.watchScore')
    assert.deepEqual(await values('.watchBoard h3 small'),['0 towers · 1,648 gold','0 towers · 1,651 gold'])
    assert.equal(await page.textContent('[data-observe="5"] span:nth-of-type(2) small'),'316 gold')
    await press('.watchBoard header button')
    await press('.watchExit')
    await press('.confirm button')
    await page.waitForFunction(()=>document.querySelector('#score time')?.textContent==='07:52')
    await page.keyboard.down('Tab')
    await page.waitForSelector('#liveScore')
    assert.deepEqual(await values('#liveScore header span:last-of-type b'),['1,651','1,648'])
    assert.equal(await page.textContent('#liveScore footer b'),'Blue +3')
    assert.equal(await page.getAttribute('#liveScore footer b','data-team'),'0')
    assert.equal(await page.textContent('.liveYou .liveStats span:last-of-type b'),'316')
    if(process.env.CAPTURE)await page.screenshot({path:'.work/fair-play-live.png'})
    for(const [award,expected] of [[3,'Even'],[4,'Red +4'],[-7,'Blue +3']]){
      await page.evaluate(n=>{game.heroes[5].gold+=n},award)
      await page.waitForFunction(label=>document.querySelector('#liveScore footer b').textContent===label,expected)
    }
    await page.keyboard.up('Tab')
    await press('#score')
    async function report(){
      assert.deepEqual(await values('.board header strong'),['1,651 gold','1,648 gold'])
      assert.match(await page.textContent('.board .you .identity'),/316 gold/)
      await press('[data-panel="1"]')
      await press('.metric-tabs button:text-is("Gold")')
      // The hero shows whole gold, but the share is 383.8 / 1,651.
      assert.equal(await page.textContent('[data-player="1"] .measure'),'383 23.2%')
      await press('.metric-tabs button:text-is("Lead")')
      assert.equal(await page.textContent('.leadSummary b'),'07:52 · Blue +3')
    }
    await report()
    await press('#resume')
    await page.evaluate(()=>{game.winner=0})
    await press('#lobby')
    await press('#history')
    await press('.matchRow')
    await report()
    assert.deepEqual(errors,[])
    console.log('Fractional team gold in Watch, live HUD, reports and history passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
