const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,reduced] of [[1280,720,false],[320,568,true],[740,320,false]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/coin-'+name+width+'.jpg'})
      }
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;window.clock=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(url)
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {indexOf,purchase}=await import('./equipment.js')
        const {waveReward}=await import('./farming.js')
        window.coins=()=>world.children.filter(x=>x.name==='JinBi_Mid'&&x.visible)
        window.matrix=()=>coins()[0].matrixWorld.toArray()
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.seen=new Set()
        proto.drawImage=function(img,...args){
          if(img.src?.includes('/compare-')&&args[2]===44)seen.add(img.src.split('/').pop())
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            const p=this.player
            Object.assign(p,{x:50,y:50,gold:10000})
            window.buyRoam=(id=1714)=>purchase(p,indexOf(id))
            window.creep=(x,y,lane)=>Object.assign(this.add(1,'minion',{x,y},120,0,1),{
              skin:'wizard1',lane,reward:waveReward('wizard',lane,10),stun:0
            })
            const farm=creep(54,49,2)
            creep(45,49,0)
            window.lastHit=()=>this.hurt(p,farm,1000)
            window.drop=()=>this.hurt(this.defenses[0],creep(55,53,2),1000)
          }
          if(this.time>=window.hold)return
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.clock>.1&&seen.size===2)
      assert.deepEqual(await p.evaluate(()=>[...seen].sort()),['compare-gold.png','compare-level.png'])
      await p.evaluate(()=>{lastHit();window.hold=game.time+.32})
      await p.waitForFunction(()=>clock>=hold)
      assert.equal(await p.evaluate(()=>coins().length),reduced?0:1)
      await capture('hit')
      await p.evaluate(()=>window.hold=Infinity)
      await p.waitForFunction(()=>clock>1.25&&!coins().length)
      assert.ok(await p.evaluate(()=>buyRoam()))
      await p.evaluate(()=>{drop();window.hold=game.time+.42})
      await p.waitForFunction(()=>clock>=hold&&coins().length===1)
      const born=await p.evaluate(()=>matrix())
      assert.ok(born.every(Number.isFinite))
      await capture('born')
      await p.evaluate(()=>window.hold+=1.55)
      await p.waitForFunction(()=>clock>=hold&&coins().length===1)
      const idle=await p.evaluate(()=>matrix())
      assert.equal(JSON.stringify(born)===JSON.stringify(idle),reduced)
      await capture('idle')
      await p.evaluate(()=>window.hold+=.33)
      await p.waitForFunction(()=>clock>=hold)
      const later=await p.evaluate(()=>matrix())
      assert.equal(JSON.stringify(idle)===JSON.stringify(later),reduced)
      await p.evaluate(()=>{Object.assign(game.player,{x:55,y:53});window.hold=Infinity})
      await p.waitForFunction(()=>game.player.collected===24&&!game.roaming[0].drops.length&&!coins().length)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.textContent('.pauseMenu'),/Roaming gold collected\s*24 \/ 450/)
      await press('#resume')
      await p.evaluate(()=>{
        game.player.collected=450
        Object.assign(game.player,{x:50,y:50})
        drop()
        window.hold=game.time+.3
      })
      await p.waitForFunction(()=>clock>=hold)
      assert.ok(await p.evaluate(()=>game.roaming[0].drops.length===1&&coins().length===0))
      assert.ok(await p.evaluate(()=>{
        if(!buyRoam(1724))return false
        const side=game.roaming[0]
        if(Math.abs(side.retrieveAt-game.time-10)>1e-6)return false
        // Run to the last second of the cooldown without waiting on rendering.
        window.hold=side.retrieveAt-.45
        while(game.time<hold)game.tick(1/30)
        return true
      }))
      const timer='#buffs [data-effect="retrieveCoin"]'
      await p.waitForSelector(timer)
      assert.equal(await p.getAttribute(timer,'data-timer'),'1s')
      await p.evaluate(()=>window.hold=game.roaming[0].retrieveAt+.32)
      await p.waitForFunction(()=>clock>=hold&&game.player.collected===474)
      assert.equal(await p.getAttribute(timer,'data-timer'),'10s')
      assert.equal(await p.evaluate(()=>game.roaming[0].drops.length),0)
      assert.equal(await p.evaluate(()=>coins().length),reduced?0:1)
      await capture('retrieve')
      await p.evaluate(()=>{
        window.hold=game.time+.6
        while(game.time<hold)game.tick(1/30)
        game.vanguards[0]=1
        game.spawnWave()
        const dragon=game.units.find(u=>u.vanguard&&u.lane===1)
        Object.assign(dragon,{x:56,y:50})
        // An ordinary earner keeps this death from also dropping a roaming pickup.
        Object.assign(game.heroes[1],{x:56,y:51})
        game.hurt(dragon,creep(57,50,2),1000)
        window.hold=game.time+.15
      })
      await p.waitForFunction(()=>clock>=hold&&game.fx.some(f=>f.fly))
      assert.equal(await p.evaluate(()=>coins().length),reduced?0:1)
      const startX=await p.evaluate(()=>coins()[0]?.matrixWorld.elements[12])
      await p.evaluate(()=>window.hold+=.5)
      await p.waitForFunction(()=>clock>=hold)
      if(!reduced)assert.ok(await p.evaluate(()=>matrix()[12])<startX-2)
      await capture('flight')
      const remote=await p.evaluate(()=>{
        const dragon=game.units.find(u=>u.vanguard&&u.lane===1)
        Object.assign(dragon,{x:74,y:50})
        const p=game.player,before=p.gold
        game.hurt(dragon,creep(75,50,2),1000)
        const fx=game.fx.findLast(f=>f.fly)
        window.hold=game.time+.35
        return [p.gold-before,fx.text,Math.floor(p.gold)-Math.floor(before),game.roaming[0].drops.length]
      })
      assert.ok(Math.abs(remote[0]-49/5)<1e-8)
      assert.equal(remote[1],'+'+remote[2]+'g')
      assert.equal(remote[3],0)
      await p.waitForFunction(()=>clock>=hold&&Number(document.querySelector('#shop b').textContent)===Math.floor(game.player.gold))
      assert.deepEqual(errors,[])
      console.log(width,height,'Side lane icons, last hit, roaming coin, pickup and cleanup OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
