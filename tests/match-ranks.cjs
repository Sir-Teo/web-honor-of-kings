const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;this.bot=()=>{};tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(()=>{
        Object.assign(game.heroes[5],{gold:12345,damage:234567.8})
        Object.assign(game.heroes[3],{kills:11,deaths:2,assists:4})
        game.heroes[2].level=15
      })
      await press('#score')
      const panel='[data-panel="4"]'
      await press(panel)
      const first=()=>p.getAttribute('.rankings tbody tr','data-player')
      assert.equal(await first(),'5')
      assert.equal(await p.locator('.rankings tbody tr').count(),10)
      assert.equal(await p.locator('.rankings .you').count(),1)
      await p.evaluate(()=>Promise.all([...document.querySelectorAll('img[src*="compare-"]')].map(el=>el.decode())))
      for(const [key,index] of [['level','2'],['kda','3'],['damage','5']]){
        const button='[data-sort="'+key+'"]'
        if(hasTouch)await press(button)
        else await p.press(button,'Enter')
        assert.equal(await first(),index)
        const clipped=await p.evaluate(()=>[...document.querySelectorAll('.results nav,.report,.rankings th button,.rankings td')].filter(el=>
          el.scrollWidth>el.clientWidth+1).map(el=>el.textContent.trim().slice(0,20)))
        assert.deepEqual(clipped,[],width+' '+key+' clipped '+clipped)
      }
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ranks'+width+'.jpg'})
      await press('[data-sort="damage"]')
      assert.equal(await p.getAttribute('.rankings tbody tr:last-child','data-player'),'5')
      const name=await p.evaluate(()=>game.heroes[5].hero.name)
      await press('.rankings tbody tr:last-child button')
      assert.equal(await p.innerText('.heroReport header b'),name)
      await press('[aria-label="Close hero report"]')
      assert.equal(await p.getAttribute('.rankings thead th:last-child','aria-sort'),'ascending')
      await press('#scoreSignals')
      assert.equal(await p.getAttribute(panel,'aria-pressed'),'false')
      await press(panel)
      assert.equal(await p.getAttribute('#scoreSignals','aria-pressed'),'false')
      await press('#resume')
      await p.evaluate(()=>{
        for(const d of game.defenses.filter(d=>d.team&&d.lane===1).reverse())game.hurt(game.player,d,1e6)
        game.hurt(game.player,game.bases[1],1e6)
      })
      await p.waitForSelector('#lobby')
      await press(panel)
      const table=await p.innerText('.rankings')
      await press('#lobby')
      await p.reload()
      await press('#history')
      await press('.matchRow')
      await press(panel)
      assert.equal(await p.innerText('.rankings'),table)
      assert.deepEqual(errors,[])
      console.log(width,'Live sorting, inspection, signals, results and saved rankings OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
