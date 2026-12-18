const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="smite"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.time=30
            this.bot=()=>{}
            this.wave=Infinity
            window.pack=this.camps.find(c=>c.buff==='boar').wild.pack
            Object.assign(this.player,pack[0].spawn)
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.pack?.every(c=>c.hp>0))
      if(hasTouch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>!pack[0].hp&&pack[1].aggro===game.player)
      assert.ok(await p.evaluate(()=>game.player.gold>=340&&pack[0].defeat.visible))
      await p.evaluate(()=>{
        for(const u of pack.slice(1))game.hurt(game.player,u,u.hp)
        game.time=pack[0].deadUntil
      })
      await p.waitForFunction(()=>pack.every(c=>c.hp>0&&!c.defeat))
      assert.deepEqual(errors,[])
      console.log(width,height,'boar pack Smite, shared aggression, defeat and respawn OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
