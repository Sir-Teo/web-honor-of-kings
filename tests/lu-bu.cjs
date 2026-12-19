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
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(11)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:55,y:50,hp:20000,max:20000})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const rect=await p.locator('.spell.s0').boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        for(const [type,dx] of [['touchStart',0],['touchMove',48]]){
          await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y}]})
        }
        await p.waitForFunction(()=>game.input.preview&&game.input.shape?.kind==='sector')
        if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+'sector.jpg'})
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await p.mouse.move(770,360)
        await p.keyboard.down('q')
        await p.waitForFunction(()=>game.input.preview&&game.input.shape?.kind==='sector')
        await p.keyboard.up('q')
      }
      await p.waitForFunction(()=>game.player.enchant>game.time)
      if(hasTouch)await press('.spell.s2')
      else await p.keyboard.press('r')
      await p.waitForFunction(()=>game.player.halberd&&game.time-game.player.halberdStart>.8)
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'flight.jpg'})
      await p.waitForFunction(()=>game.player.arena&&game.heroes[5].launchedUntil>game.time)
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'arena.jpg'})
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Defenses +150'))
      await p.waitForFunction(()=>actor.last==='Spell3_2')
      if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'sweep.jpg'})
      await p.waitForFunction(()=>actor.last==='Idle')
      await p.evaluate(()=>{game.player.x=game.player.arena.center.x-8})
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Outside ring'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Lu Bu sector, leap and launch OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
