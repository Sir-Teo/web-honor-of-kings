const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  const canvas=process.env.CANVAS==='1'
  try{
    for(const [width,height] of [[1280,720],[740,320],[360,780]]){
      const hasTouch=width!==1280
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      if(canvas)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          if(this.id==='world'&&type.startsWith('webgl'))return null
          return get.call(this,type,...args)
        }
      })
      const errors=[]
      page.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      const press=s=>hasTouch?page.tap(s):page.click(s)
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('ctx.drawImage(layer,left,top',
          'window.painted=game.time;ctx.drawImage(layer,left,top').replace('radar.draw(ctx,left,top',
          'window.actors=models;window.stage=skillScene;window.frameAt=game.time;window.laneReady=!!fx.lane;window.canvas=!!flat;radar.draw(ctx,left,top')
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.step=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=5;this.wave=Infinity;this.bot=this.defend=()=>{}
          Object.assign(this.player,{x:50,y:50})
          const add=(team,skin,x,y)=>Object.assign(this.add(team,'minion',{x,y},800,50,7),{skin:skin+team})
          window.pairs=['archer','ballista','cannon','wizard','siege'].map((skin,i)=>{
            const y=44+i*3
            return [add(i%2,skin,46.5,y),add(1-i%2,'warrior',53.5,y)]
          })
          window.meshes=name=>stage.children.filter(m=>m.name===name&&m.visible)
          window.counts=()=>['jian_van_01','ChangE_duen_key_001','chongjibo_van_01'].map(n=>meshes(n).length)
          window.bow=()=>{
            const model=actors.get(pairs[0][0])
            const g=model.children.find(m=>m.isSkinnedMesh).geometry
            return [model.last,(g.index.count-g.drawRange.count)/3]
          }
          window.fire=()=>{
            for(const [u,v] of pairs){
              this.attack(u,v)
              // Align different windups so all five fly in one test frame.
              const offset=u.windup.release-this.time-.1
              u.attackAt-=offset;u.next-=offset;u.windup.release-=offset
            }
          }
          fire()
        }
      })
      await press('.confirm button')
      const advance=async dt=>{
        await page.evaluate(d=>step.call(game,d),dt)
        await page.waitForFunction(()=>frameAt===game.time)
      }
      await page.waitForFunction(()=>window.frameAt===5&&window.laneReady&&pairs.every(([u])=>actors.has(u)))
      assert.equal(await page.evaluate(()=>window.canvas),canvas)
      assert.deepEqual(await page.evaluate(()=>counts()),[0,0,0])
      assert.deepEqual(await page.evaluate(()=>bow()),['Atk1',0])
      await advance(.18)
      assert.deepEqual(await page.evaluate(()=>counts()),[2,2,5])
      assert.deepEqual(await page.evaluate(()=>bow()),['Atk1',13])
      if(canvas)assert.equal(await page.evaluate(()=>window.painted),5.18)
      assert.ok(await page.evaluate(()=>{
        window.firstBolt=meshes('jian_van_01')[0]
        return Math.abs(firstBolt.position.x-48.14)<.02&&meshes('ChangE_duen_key_001').every((m,i)=>Math.abs(m.position.y-[1.602,1.862][i])<.01)
      }))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/laneshot'+(canvas?'canvas':'')+width+'.jpg'})
      await advance(.29)
      assert.deepEqual(await page.evaluate(()=>counts()),[2,1,4])
      assert.ok(await page.evaluate(()=>pairs[1][1].hp===pairs[1][1].max))
      await advance(.03)
      assert.deepEqual(await page.evaluate(()=>counts()),[1,0,2])
      assert.ok(await page.evaluate(()=>pairs[1][1].hp<pairs[1][1].max))
      await advance(.38)
      assert.deepEqual(await page.evaluate(()=>counts()),[0,0,0])
      assert.ok(await page.evaluate(()=>pairs.every(([,v])=>v.hp<v.max)))
      await advance(1)
      assert.deepEqual(await page.evaluate(()=>bow()),['Idle',0])
      await page.evaluate(()=>fire())
      await advance(.18)
      assert.deepEqual(await page.evaluate(()=>bow()),['Atk2',13])
      assert.deepEqual(await page.evaluate(()=>counts()),[2,2,5])
      assert.ok(await page.evaluate(()=>meshes('jian_van_01')[0]===firstBolt))
      await page.evaluate(()=>{
        for(const shot of game.shots)Object.assign(shot,{x:95,y:6})
        game.time+=.01
      })
      await page.waitForFunction(()=>frameAt===game.time)
      assert.deepEqual(await page.evaluate(()=>counts()),[0,0,0])
      // A Tempest Vanguard alternates a fireball with a protected
      // lightning attack. Observe the actual atlas draw on both renderers.
      await page.evaluate(()=>{
        for(const pair of pairs)for(const u of pair)Object.assign(u,{x:95,y:5})
        game.shots=[]
        game.vanguards[1]=1
        game.tempestWaves[1]=true
        game.spawnWave()
        window.dragon=Object.assign(game.units.find(u=>u.tempest),{x:45.5,y:50})
        window.badgeAt=null
        const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage
        ctx.drawImage=function(image,...args){
          if(image.src?.endsWith('/fire-pulse.png')&&args[2]===42)window.fireAt=game.time
          if(image.src?.endsWith('/status.png')&&args[0]===321&&args[1]===55)window.badgeAt=game.time
          return draw.call(this,image,...args)
        }
        game.attack(dragon,game.player)
      })
      await advance(.35)
      await page.waitForFunction(()=>window.fireAt===frameAt&&actors.get(dragon)?.visible)
      assert.ok(await page.evaluate(()=>game.shots.some(s=>s.u===dragon&&s.hitRadius===0&&s.flightDistance===4.5)))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vanguard-fire'+(canvas?'canvas':'')+width+'.jpg'})
      await advance(.85)
      await page.waitForFunction(()=>actors.get(dragon)?.visible)
      await page.waitForSelector('#buffs [data-effect="vanguardSlow"]')
      await page.evaluate(()=>game.attack(dragon,game.player))
      await advance(1.39)
      assert.ok(await page.evaluate(()=>badgeAt===frameAt&&dragon.windup?.laneType==='tempestHeavy'))
      const hp=await page.evaluate(()=>game.player.hp)
      await advance(.04)
      assert.ok(await page.evaluate(hp=>game.player.hp<hp&&game.fx.some(f=>f.kind==='bolt'&&f.duration===.7)&&
        !game.shots.some(s=>s.u===dragon)&&badgeAt===frameAt,hp))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vanguard-bolt'+(canvas?'canvas':'')+width+'.jpg'})
      await advance(.68)
      assert.ok(await page.evaluate(()=>badgeAt===frameAt&&dragon.indomitable>game.time&&
        !game.fx.some(f=>f.kind==='bolt')))
      await advance(1.08)
      assert.ok(await page.evaluate(()=>badgeAt===frameAt&&dragon.indomitable>game.time))
      await advance(.02)
      assert.ok(await page.evaluate(()=>badgeAt<frameAt&&dragon.indomitable<=game.time))
      assert.deepEqual(errors,[])
      console.log(width,'Windups, bolts, shell arcs, Tempest lightning, impacts and reuse OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
