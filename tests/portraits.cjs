const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(9)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
            this.heroes.slice(5).forEach((e,i)=>Object.assign(e,{x:52+i,y:50,revealed:100}))
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      const buttons='#portraits button'
      const first=buttons+':first-child',last=buttons+':last-child'
      await p.waitForSelector(last)
      assert.equal(await p.locator(buttons+':visible').count(),5)
      const center=async s=>{
        const {x,y,width,height}=await p.locator(s).boundingBox()
        return {x:x+width/2,y:y+height/2}
      }
      for(const b of await p.locator(buttons).all()){
        assert.ok(await b.evaluate(b=>{
          const {x,y,width,height}=b.getBoundingClientRect()
          return x>=0&&y>=0&&x+width<=innerWidth&&y+height<=innerHeight&&document.elementFromPoint(x+width/2,y+height/2)===b
        }))
      }
      if(hasTouch)await press(first)
      else{
        await p.keyboard.press('l')
        await p.keyboard.press('l')
        await p.waitForFunction(()=>g.lockedHero()===g.heroes[6])
        await press(first)
      }
      await p.waitForFunction(()=>g.lockedHero()===g.heroes[5])
      const start=await center('.spell.s1'),end=await center(last)
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
        const joy={...await center('#stick'),id:1}
        const tap={...await center(first),id:2}
        await touch('touchStart',joy)
        await touch('touchStart',joy,tap)
        await touch('touchEnd',tap)
        await touch('touchEnd')
        assert.equal(await p.evaluate(()=>g.lockedHero()),null)
        await press(first)
        await touch('touchStart',start)
        await p.waitForFunction(()=>g.input.autoAim&&g.input.castTarget===g.heroes[5])
        await touch('touchMove',{x:start.x-30,y:start.y})
        await p.waitForSelector('#cancelCast:visible')
        await touch('touchMove',await center('#cancelCast'))
        await p.waitForSelector('#cancelCast.active')
        await touch('touchEnd')
        assert.equal(await p.evaluate(()=>g.player.cd[1]),0)
        await touch('touchStart',start)
        await touch('touchMove',end)
        await p.waitForSelector(last+'.chosen')
        assert.ok(await p.evaluate(()=>g.input.castTarget===g.heroes[9]))
        await touch('touchEnd')
      }else{
        await p.mouse.move(start.x,start.y)
        await p.keyboard.down('e')
        await p.mouse.move(end.x,end.y,{steps:3})
        await p.waitForSelector(last+'.chosen')
        assert.ok(await p.evaluate(()=>g.input.castTarget===g.heroes[9]))
        await p.keyboard.up('e')
      }
      await p.waitForFunction(()=>g.heroes[9].stun>g.time)
      assert.ok(await p.evaluate(()=>g.lockedHero()===g.heroes[5]&&g.heroes[5].stun===0))
      if(hasTouch)await press(first)
      else await p.keyboard.press('x')
      assert.ok(await p.evaluate(()=>g.lockedHero()===null))
      await press(last)
      await p.evaluate(()=>Object.assign(g.heroes[9],{revealed:0,hiddenUntil:100}))
      await p.waitForSelector(last,{state:'hidden'})
      assert.ok(await p.evaluate(()=>!g.input.lock))
      assert.deepEqual(errors,[])
      console.log(width,height,'portrait visibility, lock, aimed cast and release OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
