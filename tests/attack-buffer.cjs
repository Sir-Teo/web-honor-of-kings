const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        window.strikes=[]
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            this.settings.autoAttack=false
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[5],{x:52,y:50})
            this.add(1,'minion',{x:49,y:50},4000,10,2).skin='wizard1'
          }
          // Place the attack timer just outside the current tick regardless
          // of how long the browser spent rendering the previous frame.
          if(this.input.attackPressed)this.player.next=this.time+.17
          tick.call(this,dt)
          if(this.player.attackAt===this.time)strikes.push([this.input.focus.kind,this.input.attack])
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(hasTouch)await press('#lastHit')
      else await p.keyboard.press('z')
      await p.waitForFunction(()=>strikes.length===1)
      assert.deepEqual(await p.evaluate(()=>strikes),[['minion',false]])
      await p.waitForFunction(()=>game.player.busy<game.time)
      await p.evaluate(()=>game.lockHero(game.heroes[5]))
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>strikes.length===2)
      assert.deepEqual(await p.evaluate(()=>strikes[1]),['hero',false])
      await p.evaluate(()=>{
        game.player.next=game.time+2
        game.player.attackAt=game.time
      })
      await p.waitForFunction(()=>document.querySelector('#attack.recharging')&&
        parseFloat(document.querySelector('#attack').style.getPropertyValue('--progress'))>5)
      const ring=await p.locator('#attack').evaluate(el=>getComputedStyle(el,'::before').backgroundImage)
      assert.match(ring,/conic-gradient/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/swing'+width+'.jpg'})
      await p.evaluate(()=>game.player.next=game.time)
      await p.waitForFunction(()=>!document.querySelector('#attack.recharging'))
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Short attack taps passed',width,height)
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
