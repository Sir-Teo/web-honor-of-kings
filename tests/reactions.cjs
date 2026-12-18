const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [name,width,height,hasTouch] of [['Arthur',960,540,false],['Kaizer',844,390,true],['Devara',390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.actor=models.get(player);window.game=game;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.locator('.roster button').filter({hasText:name}).click()
      await p.click('.confirm button')
      await p.waitForFunction(()=>window.actor)
      await p.evaluate(()=>{
        game.bot=()=>{}
        const u=game.player
        Object.assign(u,{x:50,y:50,stun:game.time+8,legacyUntil:u.hero.id===537?game.time+8:0,
          armorUntil:u.hero.id===193?game.time+8:0})
      })
      const suffix=name==='Kaizer'?'_Suit':''
      await p.waitForFunction(a=>actor.last===a&&actor.visible,'Stun'+suffix)
      await p.evaluate(()=>{
        game.hurt(game.heroes[5],game.player,99999,false,true)
        const tick=game.tick.bind(game)
        game.tick=dt=>{if(game.time-game.player.defeat.at<1.25)tick(dt)}
        window.resumeTick=()=>{game.tick=tick}
      })
      await p.waitForFunction(a=>actor.last===a&&actor.visible&&game.time-game.player.defeat.at>=1.25,'Dead'+suffix)
      assert.equal(await p.evaluate(()=>!!actor.transformed?.visible),name==='Devara')
      assert.equal(await p.evaluate(()=>!!actor.suit?.visible),name==='Kaizer')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+name+'.jpg'})
      await p.evaluate(()=>{game.time=game.player.deadUntil-1;resumeTick()})
      await p.waitForFunction(()=>!actor.visible)
      await p.waitForFunction(()=>actor.visible&&actor.last==='Idle'&&game.player.hp>0)
      assert.deepEqual(errors,[])
      console.log(name,'stun, defeat, hide and respawn OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
