const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1000,600],[390,844]]){
      const touch=width<500,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.models=models;window.frameAt=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.models&&window.game)
      const check=async(time,expected,label)=>{
        await p.evaluate(time=>game.time=time,time)
        await p.waitForFunction(time=>frameAt===time,time)
        assert.equal(await p.evaluate(()=>models.get(monster).visible?models.get(monster).last:null),expected)
        if(label&&process.env.CAPTURE)await p.screenshot({path:'.work/monster-'+label+width+'.jpg'})
      }
      for(const [id,at,exit] of [['azure',30,'Dead'],['overlord',240,'Dead'],['tyrant',240,'Leave']]){
        await p.evaluate(id=>{
          window.monster=game.units.find(u=>u.buff===id)
          game.input.camera={...monster.spawn}
          Object.assign(game.player,monster.spawn,{x:monster.spawn.x-5})
        },id)
        await check(at-.65,id==='tyrant'?'Leave':'Born',id+'-arrival')
        assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
        await p.evaluate(async at=>{
          game.time=at
          if(monster.boss)(await import('./river.js')).riverTick(game,monster,0)
          else game.golem(monster,0)
        },at)
        await check(at+.1,'Idle',id+'-idle')
        if(id==='azure'){
          await p.evaluate(()=>game.attack(monster,game.player))
          await check(30.5,'Atk1')
          await p.evaluate(()=>game.time=32)
          await p.evaluate(()=>game.attack(monster,game.player))
          await check(32.3,'Atk2')
          await p.evaluate(()=>monster.stun=34)
          await check(33,'Stun')
        }
        await p.evaluate(at=>{game.time=at+5;game.hurt(game.player,monster,1e6)},at)
        await check(at+6,exit,id+'-exit')
        assert.equal(await p.evaluate(()=>game.canFocus(monster)),false)
        await check(at+12,null)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Golem and both river pits passed animation, targeting and removal checks')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
