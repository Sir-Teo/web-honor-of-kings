const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="execute"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.time=30
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            window.enemy=this.heroes.find(u=>u.team!==this.player.team&&u.hero.id!==152)
            Object.assign(this.player,{x:50,y:50})
            Object.assign(enemy,{x:53,y:50,hp:100,shield:1000,shieldUntil:100})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#common')
      await p.waitForFunction(()=>window.enemy&&game.time>30.2)
      assert.equal(await p.locator('#common.empowered').count(),0)
      await p.evaluate(()=>enemy.shield=0)
      await p.waitForSelector('#common.empowered')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/execute'+width+'.jpg'})
      if(hasTouch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>!enemy.hp&&game.player.commonDuration===6)
      await p.waitForSelector('#common.cool:not(.empowered)')
      assert.deepEqual(errors,[])
      console.log(width,height,'Execute indicator, cast and cooldown refund OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
