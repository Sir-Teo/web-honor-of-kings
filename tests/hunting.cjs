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
      await press('.roster button:nth-child(7)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.time=30;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            window.monster=this.camps[0]
            Object.assign(this.player,{x:monster.x-4,y:monster.y,level:6})
            tick.call(this,dt)
            Object.assign(monster,{hp:1700,next:100})
            return
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quick')
      assert.match(await p.getAttribute('#quick','aria-label'),/Hunting Knife for 250/)
      if(hasTouch)await press('#quick')
      else await p.keyboard.press('v')
      await p.waitForFunction(()=>game.player.jungle?.tier===1)
      await p.evaluate(()=>game.player.gold=450)
      if(hasTouch)await press('#shop')
      else await p.keyboard.press('b')
      await press('.equipment nav button:last-child')
      assert.equal(await p.locator('.goods [data-buy]').count(),7)
      const blade=p.locator('.goods [data-buy]').filter({hasText:'Relentless Blade'}).first()
      assert.match(await blade.textContent(),/450 gold/)
      if(hasTouch)await blade.tap()
      else await blade.click()
      assert.equal(await p.evaluate(()=>game.player.jungle.tier),2)
      assert.ok(await p.evaluate(()=>document.querySelector('.equipment nav').scrollWidth<=document.querySelector('.equipment').clientWidth))
      await press('#resume')
      await p.waitForFunction(()=>document.querySelector('#common').textContent==='1750')
      assert.equal(await p.locator('#common').evaluate(b=>getComputedStyle(b).color),'rgb(255, 255, 255)')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/smite'+width+'.jpg'})
      if(hasTouch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>game.player.hunts===1&&!monster.hp)
      await p.waitForSelector('#common.cool')
      assert.match(await p.textContent('#buffs'),/Hunter 1\/15/)
      assert.deepEqual(errors,[])
      console.log(width,height,'Jungle quick buy, upgrade, Smite and Reward OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
