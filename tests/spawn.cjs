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
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.fieldScene=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {spiral,pillar}=await fetch('assets/spawn.json').then(r=>r.json())
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.time=10/30
          window.step=()=>tick.call(game,1/30)
          window.layers=(name,all=false)=>window.fieldScene?.children.filter(m=>m.name===name&&(all||m.visible))||[]
          window.columns=()=>layers(pillar.name)
          window.ribbons=all=>layers(spiral.name,all)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.columns?.().length===5)
      assert.equal(await p.evaluate(()=>ribbons().length),10)
      const offsets=await p.evaluate(()=>ribbons().slice(0,2).map(m=>m.material.map.offset.x))
      assert.deepEqual(offsets,require('../web/assets/spawn.json').clip.frames[10])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/spawn'+width+'.jpg'})
      await p.evaluate(()=>game.time=2)
      await p.waitForFunction(()=>!columns().length&&!ribbons().length)
      await p.evaluate(()=>{
        const u=game.player
        game.hurt(game.heroes[5],u,100000,false,true)
        game.time=u.deadUntil
        step()
        game.time+=.45
      })
      await p.waitForFunction(()=>columns().length===1&&ribbons().length===2)
      assert.ok(await p.evaluate(()=>game.player.hp===game.player.max&&game.player.spawnedAt===game.time-.45))
      assert.equal(await p.evaluate(()=>layers('Recall arrival').length),0)
      assert.equal(await p.evaluate(()=>ribbons(true).length),10)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/reborn'+width+'.jpg'})
      await p.waitForSelector("#buffs .bow")
      assert.match(await p.innerText('#buffs'),/Base Guard \+46%/)
      const wind=require('../web/assets/buff-spells.json').trail.name
      await p.evaluate(()=>{game.input.move.x=1;step();game.input.move.x=0})
      await p.waitForFunction(name=>layers(name).length===2,wind)
      await p.evaluate(()=>{
        const ally=game.heroes[1]
        ally.hp=0;ally.deadUntil=game.time
        step();game.time+=.2
      })
      await p.waitForFunction(()=>columns().length===2)
      assert.equal(await p.evaluate(()=>new Set(ribbons().map(m=>m.material.map.offset.x)).size),4)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>columns().length===2&&!ribbons().length)
      await p.evaluate(()=>{game.time+=2;game.input.camera=game.heroes[5].spawn;game.heroes[5].spawnedAt=game.time})
      await p.waitForFunction(()=>!columns().length)
      await p.evaluate(()=>game.scout(game.player,game.heroes[5].spawn,5,2))
      await p.waitForFunction(()=>columns().length===1)
      assert.deepEqual(errors,[])
      console.log(width,height,'spawn layers, timing, respawn, fog and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
