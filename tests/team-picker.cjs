const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[390,844],[320,568],[740,320]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      const teams=()=>p.locator('.teamPairs button img').evaluateAll(list=>list.map(img=>img.src))
      const allies=()=>p.locator('.ally img').evaluateAll(list=>list.map(img=>img.src))
      const original=await allies()
      if(touch)await press('.ally:nth-of-type(2)')
      else await p.keyboard.press('h')
      await p.waitForSelector('.teamPairs')
      await press('#shuffleTeams')
      await press('.teamPicker header button')
      assert.deepEqual(await allies(),original)
      await press('.ally:nth-of-type(2)')
      assert.equal(await p.locator('.teamPairs button:disabled').count(),1)
      const before=await teams()
      await press('.botChoices button:has-text("Swap sides")')
      const swapped=await teams()
      assert.equal(swapped.filter((src,i)=>src!==before[i]).length,2)
      await press('[data-side="1"][data-lane="Mid Lane"]')
      await press('.botChoices button:not([aria-pressed=true]):not(:has-text("Swap sides")) >> nth=0')
      const expected=await teams()
      assert.equal(new Set(expected).size,10)
      assert.equal(expected.filter((src,i)=>src!==swapped[i]).length,1)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/teams'+width+'.jpg'})
      assert.ok(await p.locator('.teamPicker').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      assert.ok(await p.locator('#applyTeams').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
      await press('#applyTeams')
      assert.deepEqual((await allies()).sort(),expected.filter((_,i)=>!(i%2)).sort())
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>0)
      const actual=await p.evaluate(()=>[0,1].map(t=>game.heroes.filter(u=>u.team===t).map(u=>u.hero.id).sort()))
      for(const side of [0,1])assert.deepEqual(actual[side],expected.filter((_,i)=>i%2===side).map(s=>Number(s.split('/').pop().split('.')[0])).sort())
      assert.deepEqual(errors,[])
      console.log(width,height,'Shuffle, cancel, swap, opponent pick and match lineup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
