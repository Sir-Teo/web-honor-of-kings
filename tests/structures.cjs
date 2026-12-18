const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            const d=this.defenses.find(x=>x.team&&x.tier===3&&x.lane===1)
            Object.assign(this.player,{x:d.x-6,y:d.y+6,hp:50000,max:50000})
            d.hp=d.max*.5
            this.bases[1].hp-=5000
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>game.defenses.some(d=>d.focus===game.player)&&game.shots.some(s=>s.v===game.player))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/siege'+width+'.jpg'})
      await press('#score')
      await press('[data-panel="2"]')
      const table=p.locator('.structure-report')
      await table.scrollIntoViewIfNeeded()
      assert.match(await table.innerText(),/50% \/ 100% \/ 100%/)
      assert.match(await table.innerText(),/\+55 HP\/s/)
      assert.ok(await table.evaluate(e=>e.getBoundingClientRect().right<=innerWidth&&e.scrollWidth<=e.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/defenses'+width+'.jpg'})
      await press('#resume')
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Defenses passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
