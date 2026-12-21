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
      await page.waitForFunction(()=>window.frameAt===5&&window.laneReady)
      assert.equal(await page.evaluate(()=>window.canvas),canvas)
      assert.deepEqual(await page.evaluate(()=>counts()),[0,0,0])
      assert.deepEqual(await page.evaluate(()=>bow()),['Atk1',0])
      await advance(.18)
      assert.deepEqual(await page.evaluate(()=>counts()),[2,2,5])
      assert.deepEqual(await page.evaluate(()=>bow()),['Atk1',13])
      if(canvas)assert.equal(await page.evaluate(()=>window.painted),5.18)
      assert.ok(await page.evaluate(()=>{
        window.firstBolt=meshes('jian_van_01')[0]
        return Math.abs(firstBolt.position.x-48.14)<.02&&meshes('ChangE_duen_key_001').every((m,i)=>Math.abs(m.position.y-[1.768,1.862][i])<.01)
      }))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/laneshot'+(canvas?'canvas':'')+width+'.jpg'})
      await advance(.3)
      assert.deepEqual(await page.evaluate(()=>counts()),[2,1,4])
      assert.ok(await page.evaluate(()=>pairs[1][1].hp===pairs[1][1].max))
      await advance(.02)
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
      assert.deepEqual(errors,[])
      console.log(width,'Windups, bolts, shell arcs, impacts and reuse OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
