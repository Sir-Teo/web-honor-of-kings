const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(7)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:20000,max:20000})
          }
          if(this.player.leap&&this.time-this.player.leap.start>.22&&!this.input.attack)return
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(hasTouch)await press('.spell.s1')
      else{await p.mouse.move(900,360);await p.keyboard.press('e')}
      await p.waitForFunction(()=>game.player.leap&&game.time-game.player.leap.start>.22)
      assert.ok(await p.evaluate(()=>game.player.x>game.player.double.x&&game.heroes[5].hp<20000))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/vault'+width+'.jpg'})
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>!game.player.leap&&game.player.action==='Atk4_2')
      assert.deepEqual(errors,[])
      console.log(width,height,'Body double, vault and staff interrupt OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
