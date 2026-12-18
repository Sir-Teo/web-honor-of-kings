const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
      })
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(18)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:40,y:50,ranks:[1,1,1],level:4})
            Object.assign(this.heroes[5],{x:48,y:50,hp:20000,max:20000})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      async function center(selector){
        const b=await p.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      async function aim(index,key){
        if(hasTouch){
          const origin=await center('.spell.s'+index)
          await touch('touchStart',[origin])
          await touch('touchMove',[{...origin,x:origin.x+36}])
        }else{
          await p.mouse.move(950,360)
          await p.keyboard.down(key)
        }
        await p.waitForFunction(()=>game.input.preview?.x>.99)
        if(hasTouch)await touch('touchEnd',[])
        else await p.keyboard.up(key)
      }
      assert.equal(await p.evaluate(()=>game.player.hero.id),118)
      await aim(0,'q')
      await p.waitForFunction(()=>game.heroes[5].bomb)
      if(process.env.SUN_CAPTURE)await p.screenshot({path:process.env.SUN_CAPTURE+width+'.jpg'})
      await aim(1,'e')
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Time Flux'))
      await p.evaluate(()=>{
        game.player.bonus.regen=0 // Isolate the rewind from passive Arcana healing.
        game.hurt(game.heroes[5],game.player,500,false,true)
      })
      await p.waitForFunction(()=>!game.player.flux)
      assert.equal(await p.evaluate(()=>game.player.max-game.player.hp),375)
      await p.waitForFunction(()=>!game.heroes[5].bomb)
      await aim(2,'r')
      await p.waitForFunction(()=>game.timeFields.length===1)
      assert.ok(await p.evaluate(()=>game.heroes[5].silence>game.time))
      const hp=await p.evaluate(()=>game.heroes[5].hp)
      await p.waitForFunction(()=>!game.timeFields.length)
      assert.ok(await p.evaluate(hp=>game.heroes[5].hp<hp,hp))
      assert.deepEqual(errors,[])
      console.log(width,height,'Time Bomb, Time Flux and Time Lapse OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
