const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity;this.defend=()=>{}
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.evaluate(()=>{
        const p=game.player,e=game.heroes[5]
        game.hurt(e,p,500,true,false,false,e.hero.skills[0][0])
        game.hurt(e,p,340,false,true)
        game.hurt(game.defenses.find(u=>u.kind==='tower'&&u.team===1),p,1e6)
        p.deadUntil=game.time+30
      })
      await p.waitForSelector('#deathRecap')
      if(hasTouch)await press('#deathRecap')
      else await p.keyboard.press('k')
      await p.waitForSelector('dialog[open] .liveRecap')
      assert.match(await p.textContent('.recapHit'),/Final hit\s*Tower/)
      assert.equal(await p.locator('.recapHit').count(),3)
      assert.doesNotMatch(await p.textContent('.liveRecap'),/−0.0s/)
      const shares=await p.textContent('.damageKey')
      assert.equal(shares.match(/\d+/g).reduce((a,b)=>a+Number(b),0),100)
      assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth))
      if(process.env.RECAP_CAPTURE)await p.screenshot({path:process.env.RECAP_CAPTURE+width+'.jpg'})
      const start=await p.evaluate(()=>game.time)
      await p.waitForFunction(t=>game.time>t+.1,start)
      if(hasTouch)await press('.liveRecap button')
      else await p.keyboard.press('Escape')
      await p.waitForSelector('dialog[open]',{state:'detached'})
      await press('#deathRecap')
      await p.evaluate(()=>game.player.deadUntil=game.time+.1)
      await p.waitForSelector('dialog[open]',{state:'detached'})
      await p.waitForSelector('#deathRecap',{state:'hidden'})
      await press('#score')
      await press('[data-panel="3"]')
      await press('.combat-log summary')
      await p.waitForSelector('.combat-log .recapHit')
      assert.ok(await p.evaluate(()=>document.querySelector('.results').scrollWidth<=innerWidth))
      assert.deepEqual(errors,[])
      console.log(width,height,'Live recap, respawn, combat log OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
