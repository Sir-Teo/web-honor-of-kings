const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,file,practice] of [[1280,720,'terrain/scene.bin'],[1280,720,'warrior0.json'],[320,568,'166-dead.json'],[740,320,'ballista1-body.png'],[844,390,'base0.bin'],[844,390,'tyrant-toubu.png',true]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      // Data Saver leaves the first map request to the match itself.
      await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      if(practice){
        await press('#solo')
        await press('#practice')
        await p.selectOption('.practiceOptions select','sprint')
        await press('.opponents [value="142"]')
      }else{
        await press('#play')
        await press('#commonPick')
        await press('[data-common=sprint]')
      }
      let requests=0
      await p.route('**/'+file,route=>++requests===1?route.fulfill({status:503,body:'Unavailable'}):route.continue())
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const cue=Match.prototype.cue
        window.entries=[]
        Match.prototype.cue=function(u,key){
          if(key==='born')entries.push([u===this.player,this.time])
          return cue.call(this,u,key)
        }
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press(practice?'.practicePicker .gold':'.confirm button')
      const retry='.loading footer button'
      await p.waitForSelector(retry)
      const roster=await p.locator('.lineup article').evaluateAll(cards=>cards.map(c=>Number(c.dataset.hero)))
      assert.equal(roster.length,practice?2:10)
      await p.waitForTimeout(350)
      assert.match(await p.textContent('.loading p'),/could not load/)
      assert.ok(await p.locator(retry).evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
      assert.deepEqual(await p.evaluate(()=>entries),[])
      if(touch)await press(retry)
      else await p.keyboard.press('Enter')
      await p.waitForSelector('#score b')
      assert.deepEqual(await p.evaluate(()=>entries),[[true,0]])
      assert.equal(requests,2)
      assert.deepEqual(await p.evaluate(()=>game.heroes.map(u=>u.hero.id)),roster)
      assert.equal(await p.evaluate(()=>game.player.common),'sprint')
      assert.deepEqual(errors,[])
      console.log(width,height,file,'Transient error, retry and team preservation OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
