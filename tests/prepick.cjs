const assert=require('node:assert/strict')
const {chromium}=require('playwright')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>touch?p.tap(selector):p.click(selector)
      const open=()=>touch?press('#prepick'):p.keyboard.press('l')
      const select=(key,button)=>touch?press(button):p.keyboard.press(key)
      const plan=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).prepick)
      async function fit(){
        const clipped=await p.evaluate(()=>{
          const d=document.querySelector('dialog')
          const {top,left,right,bottom}=d.getBoundingClientRect()
          const outside=[...d.querySelectorAll('button')].some(b=>{
            const r=b.getBoundingClientRect()
            return r.width&&(r.top<top-1||r.left<left-1||r.right>right+1||r.bottom>bottom+1)
          })
          return outside||d.scrollHeight>d.clientHeight+1||d.scrollWidth>d.clientWidth+1
        })
        assert.equal(clipped,false)
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await open()
      await p.waitForFunction(()=>document.querySelectorAll('.starters button').length===21&&[...document.querySelectorAll('.prepick img')].every(i=>i.naturalWidth))
      await fit()
      await select('2',width>640?'[data-map="1"]':'[data-lane=jungle]')
      assert.ok(await p.isDisabled('#saveLanes'))
      await press('[data-starter="167"]')
      await select('1','[data-lane=clash]')
      await press('[data-starter="123"]')
      assert.match(await p.textContent('.prepStatus'),/1. Jungle · Wukong.*2. Clash · Lu Bu/)
      await select('s','#swapPriority')
      await fit()
      await p.waitForFunction(()=>[...document.querySelectorAll('.prepRow>button img')].every(i=>i.complete&&i.naturalWidth===264))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/prepick'+width+'.jpg'})
      await press('#saveLanes')
      const saved={order:['Clash Lane','Jungle'],fill:false,starters:{Jungle:167,'Clash Lane':123}}
      assert.deepEqual(await plan(),saved)
      await p.reload()
      assert.match(await p.textContent('#prepick'),/Clash.*Jungle/)
      await open()
      await press('[data-starter="129"]')
      await select('f','#fillLanes')
      await select('Escape','.prepick .dismiss')
      assert.deepEqual(await plan(),saved)
      // The library has no assigned lane and an explicit library pick wins.
      await press('#heroes')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      assert.match(await p.textContent('#lanePick'),/Mid Lane/)
      await press('.back')
      // Keep the roster in its original order. The first bot then takes Clash.
      await p.evaluate(()=>{window.rand=Math.random;Math.random=()=>.99999})
      await press('#play')
      await p.evaluate(()=>{Math.random=window.rand})
      assert.equal(await p.textContent('.bio h1'),'Wukong')
      assert.match(await p.textContent('#lanePick.fixedLane'),/Jungle/)
      assert.equal(await p.locator('.roster .laneMatch').count(),4)
      assert.deepEqual((await p.locator('.roster button span').allTextContents()).slice(0,4),['Ying','Wukong','Gao Changgong','Dian Wei'])
      if(!touch){
        await p.keyboard.press('ArrowRight')
        assert.equal(await p.textContent('.bio h1'),'Gao Changgong')
        await p.keyboard.press('f')
        assert.equal(await p.textContent('.roster .saved span'),'Gao Changgong')
        await p.keyboard.press('ArrowLeft')
      }
      assert.match(await p.textContent('#commonPick'),/Smite/)
      await press('.browse')
      assert.equal(await p.textContent('.gallery nav [aria-pressed=true]'),'Jungle')
      await press('.gallery button[aria-label="Ying"]')
      assert.equal(await p.textContent('.bio h1'),'Ying')
      await press('.roster button:has-text("Wukong")')
      if(width===320||width===1280){
        await p.evaluate(async()=>{
          const {Match}=await import('./game.js'),tick=Match.prototype.tick
          Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
        })
        await press('.confirm button')
        await p.waitForFunction(()=>window.game?.time>0)
        const state=await p.evaluate(()=>[game.player.hero.id,game.player.hero.lane,game.player.common,new Set(game.heroes.map(h=>h.hero.id)).size])
        assert.deepEqual(state,[167,'Jungle','smite',10])
      }else{
        await press('.back')
        await open()
        await press('#fillLanes')
        await press('#saveLanes')
        assert.equal((await plan()).fill,true)
        await press('#play')
        await p.waitForSelector('#lanePick.fixedLane')
        await press('.back')
        await open()
        await press('#heroLane')
        await press('#saveLanes')
        await press('#play')
        assert.equal(await p.locator('.laneMatch').count(),0)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Lane order, starting heroes, persistence, cancel and draft OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
