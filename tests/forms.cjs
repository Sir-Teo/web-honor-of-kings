const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [name,width,height,hasTouch] of [['Angela',1280,720,false],['Garuda',1280,720,false],['Devara',844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.locator('.roster button').filter({hasText:name}).click()
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:20000,max:20000})
            window.game=this
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(name==='Angela'){
        await p.mouse.move(960,360)
        await p.keyboard.press('r')
        await p.mouse.move(640,140)
        await p.waitForSelector('.s2.extra')
        assert.ok(await p.evaluate(()=>game.player.face.y<-.75))
        await p.keyboard.press('r')
        await p.waitForFunction(()=>game.player.beam===0)
        assert.ok(await p.evaluate(()=>game.player.cd[2]>game.time))
      }else if(name==='Garuda'){
        await p.mouse.move(960,360)
        await p.keyboard.press('r')
        await p.waitForSelector('.s2.extra')
        await p.keyboard.press('e')
        await p.keyboard.press('r')
        await p.waitForFunction(()=>!game.player.volley&&game.heroes[5].dread>game.time)
        assert.ok(await p.evaluate(()=>game.player.cd[2]>game.time))
      }else{
        await press('.spell.s2')
        await p.waitForSelector('.legacyUntil')
        for(const i of [0,1])assert.equal(await p.getAttribute(`.s${i} img`,'src'),`assets/skills/537-${i}-legacy.png`)
        await press('.spell.s0')
        const box=await p.locator('#attack').boundingBox()
        const session=await p.context().newCDPSession(p)
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2,id:1}]})
        await p.waitForSelector('.spell.s0.extra')
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await press('.spell.s0')
        assert.equal(await p.evaluate(()=>game.player.resolve),0)
      }
      assert.deepEqual(errors,[])
      console.log(name,'ultimate and recast OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
