const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const canvas of [true,false]){
      const p=await browser.newPage({viewport:canvas?{width:740,height:320}:{width:1100,height:680},hasTouch:canvas})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          if(this.id==='world'&&name.startsWith('webgl'))return null
          return get.call(this,name,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',`
          window.result=(u)=>{
            const body=models.get(u)
            return {flat:!!flat,t:game.time,loaded:!!body,visible:!!body?.visible,
              shown:flat?flat.actors.drawn.has(u):body?.visible,
              action:body?.last,x:body?.position.x,hp:u.hp}
          }
          window.tickAt=game.time
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{riverPhase,riverTick}=await import('./river.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          game.sample=list=>list.at(-1)
          window.change=(t,near)=>{
            game.time=t
            riverPhase(game)
            for(const b of game.bosses)riverTick(game,b,0)
            const pos=game.pits[1]
            game.input.camera={...pos}
            Object.assign(game.player,near?{x:pos.x-4,y:pos.y}:game.player.spawn)
          }
          // The allied inner tower has vision over the near bear.
          window.bear=game.camps.find(c=>c.buff==='bear'&&c.side!==game.player.team)
          game.input.camera={...bear.spawn}
          game.time=27.2
        }
      })
      await p.click('.confirm button')
      await p.waitForFunction(()=>window.tickAt===27.2)
      const camp=()=>p.evaluate(()=>result(bear))
      assert.ok(!(await camp()).visible)
      if(canvas)assert.equal((await camp()).loaded,false)
      await p.evaluate(()=>{
        Object.assign(game.player,bear.spawn,{x:bear.spawn.x-4})
        game.time=27.8
      })
      await p.waitForFunction(()=>tickAt===27.8&&result(bear).shown)
      assert.equal((await camp()).action,'Born')
      assert.equal((await camp()).hp,0)
      await p.evaluate(()=>{
        game.time=30
        game.golem(bear,0)
      })
      await p.waitForFunction(()=>tickAt===30&&result(bear).shown)
      assert.equal((await camp()).action,'Idle')
      assert.ok((await camp()).hp)
      await p.evaluate(()=>change(1197,false))
      await p.waitForFunction(()=>window.tickAt===1197)
      const state=()=>p.evaluate(()=>result(game.storm))
      const hidden=await state()
      assert.equal(hidden.flat,canvas)
      assert.ok(!hidden.visible&&!hidden.hp)
      if(canvas)assert.equal(hidden.loaded,false)
      await p.evaluate(()=>change(1198.5,true))
      await p.waitForFunction(()=>tickAt===1198.5&&result(game.storm).shown)
      const arriving=await state()
      assert.equal(arriving.action,'Born')
      assert.ok(arriving.x>50&&!arriving.hp)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'arrival'+Number(canvas)+'.jpg'})
      await p.evaluate(()=>change(1200,true))
      await p.waitForFunction(()=>tickAt===1200)
      const active=await state()
      assert.ok(active.shown&&active.hp)
      assert.equal(active.x,arriving.x)
      assert.equal(active.action,'Idle')
      assert.deepEqual(errors,[])
      console.log(canvas?'Canvas':'WebGL','hidden camp and pit, first visible entrances and activation passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
