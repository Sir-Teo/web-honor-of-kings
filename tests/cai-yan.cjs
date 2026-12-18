const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true],[320,568,true]]){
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
      await press('.roster button:nth-child(17)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:40,y:50,ranks:[1,1,1],level:4})
            Object.assign(this.heroes[1],{x:44,y:55,hp:300,max:4000})
            // Exercise a shielded second bounce even when the shuffled draft lacks Wang Zhaojun.
            Object.assign(this.heroes[6],{x:49,y:54,hp:20000,max:20000,shield:500,shieldUntil:30})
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
      assert.equal(await p.evaluate(()=>game.player.hero.id),184)
      await aim(0,'q')
      await p.waitForFunction(()=>game.player.healing>0)
      await aim(2,'r')
      await p.waitForFunction(()=>game.heroes[1].wardEnd>game.time)
      await aim(1,'e')
      await p.waitForFunction(()=>game.heroes[5].stun>game.time)
      if(process.env.CAI_CAPTURE)await p.screenshot({path:process.env.CAI_CAPTURE+width+'.jpg'})
      await p.waitForFunction(()=>game.heroes[6].shield<500&&game.heroes[6].stun>0&&!game.notes.length)
      assert.match(await p.textContent('#buffs'),/Tune/)
      await press('#score')
      await press('[data-panel="1"]')
      await press('.metric-tabs button:text-is("Ally healing")')
      const healing=await p.evaluate(()=>game.player.healing)
      assert.ok(healing>200)
      assert.equal(await p.locator('.you meter').evaluate(m=>m.value),healing)
      assert.deepEqual(errors,[])
      console.log(width,height,'Healing Hymn, Earworm, Tune of Tranquility and ally healing OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
