const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true]]){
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
      await press('.roster button:nth-child(12)')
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
      await p.evaluate(()=>{game.heroes[5].x=73})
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
      await aim(1,'e')
      await p.waitForFunction(()=>game.rockets.length===1)
      await p.waitForSelector('#attack.empowered')
      assert.match(await p.textContent('#buffs'),/Suppressive Fire/)
      await p.waitForFunction(()=>game.heroes[5].hp<20000&&!game.rockets.length)
      await p.evaluate(()=>{game.heroes[5].x=48})
      await press('#attack')
      await p.waitForFunction(()=>game.player.action==='Atk3')
      await p.waitForFunction(()=>!document.querySelector('#attack.empowered'))
      await aim(2,'r')
      await p.waitForFunction(()=>game.airships.length===1)
      await p.waitForFunction(()=>game.heroes[5].bombSlow>game.time)
      assert.ok(await p.evaluate(()=>game.scouts.some(a=>a.x>44&&a.range===7)))
      assert.deepEqual(errors,[])
      console.log(width,height,'Shark Cannon, Suppressive Fire and Air Support OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
