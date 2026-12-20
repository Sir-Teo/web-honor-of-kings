const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  const canvas=process.env.CANVAS==='1'
  try{
    for(const [width,height,hasTouch,quality] of [[1280,720,false,'high'],[360,780,true,'standard'],[740,320,true,'eco']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality)
      if(canvas){
        await p.addInitScript(()=>{
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        })
        await p.route('**/canvas-actors.js',async route=>{
          const response=await route.fetch()
          const body=(await response.text()).replace('f.ready=pose(body,f)',`
            f.ready=pose(body,f)
            if(body===window.actor)window.renders=(window.renders||0)+1
          `).replace('if(!f.ready)return false',`
            if(!f.ready)return false
            if(body===window.actor&&window.takeSample){
              window.pixels=f.image.data.slice()
              window.takeSample=false
            }
          `)
          await route.fulfill({response,body})
        })
      }
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`
          window.actors=models
          window.actor=models.get(player)
          window.drawn=game.time
          flat.actors.paint(ctx,models,screen,s,t)
        `).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          window.actors=models
          window.actor=models.get(player)
          window.drawn=game.time
          if(window.takeSample){
            const gl=renderer.getContext(),x=gl.drawingBufferWidth/2,y=gl.drawingBufferHeight/2
            const rgba=new Uint8Array(96*96*4)
            gl.readPixels(x-48,y-24,96,96,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
            window.pixels=rgba
            window.takeSample=false
          }
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wuyan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.cleanse=(await import('./kits.js')).clearControl
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=36
          window.hero=this.player
          Object.assign(hero,{x:50,y:50,face:{x:0,y:1},busy:37,action:'Spell2'})
          window.troop=this.add(1,'minion',{x:54,y:50},1000,50,2)
          troop.skin='warrior1'
          window.camp=this.camps[0]
          Object.assign(camp,{x:46,y:50,hp:1000,deadUntil:0})
          window.pose=()=>Object.values(actor.bones).flatMap(b=>[...b.position.toArray(),...b.quaternion.toArray()])
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.actor?.last==='Spell2'&&actors.get(troop)?.last&&actors.get(camp)?.last)
      const sample=async()=>{
        await p.evaluate(()=>window.takeSample=true)
        await p.waitForFunction(()=>!takeSample)
        return p.evaluate(()=>Array.from(pixels))
      }
      const diff=(a,b)=>b.filter((n,i)=>Math.abs(a[i]-n)>8).length
      await p.evaluate(()=>{
        window.cat=game.camps.find(c=>c.buff==='cheetah')
        Object.assign(cat,{x:50,y:54,hp:1200,deadUntil:0})
        game.hurt(game.heroes[1],troop,35,false,true)
        game.hurt(game.heroes[1],cat,35,false,true)
        game.time+=.12
        window.reactions=()=>[troop,cat].map(u=>Object.values(actors.get(u).bones).flatMap(b=>b.quaternion.toArray()))
      })
      await p.waitForFunction(()=>drawn===game.time&&[troop,cat].every(u=>actors.get(u)?.hitReady))
      const reactions=await p.evaluate(()=>window.reactions())
      if(process.env.CAPTURE)await p.screenshot({path:'.work/recoil'+width+'.jpg'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await sample()
      const still=await p.evaluate(()=>window.reactions())
      for(let i=0;i<2;i++)assert.notDeepEqual(still[i],reactions[i])
      await p.emulateMedia({reducedMotion:'no-preference'})
      const original=await sample()
      assert.deepEqual(await p.evaluate(()=>window.reactions()),reactions)
      const pose=await p.evaluate(()=>{
        window.soldier=actors.get(troop)
        for(const u of [hero,troop,camp])Object.assign(u,{petrifiedUntil:37,stun:37})
        return window.pose()
      })
      const stone=await sample()
      assert.ok(diff(original,stone)>100)
      assert.ok(await p.evaluate(()=>[hero,troop,camp].every(u=>actors.get(u).control.amount.value===.85)))
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'stone'+width+'.jpg'})
      const renders=await p.evaluate(()=>window.renders)
      await p.evaluate(()=>{game.time+=.4;hero.face={x:1,y:0}})
      await p.waitForFunction(()=>drawn===game.time)
      assert.deepEqual(await p.evaluate(()=>window.pose()),pose)
      if(canvas)assert.equal(await p.evaluate(()=>window.renders),renders)
      await p.evaluate(()=>{for(const u of [hero,troop,camp]){u.petrifiedUntil=0;u.frozen=38}})
      const ice=await sample()
      assert.ok(diff(ice,stone)>100)
      assert.deepEqual(await p.evaluate(()=>window.pose()),pose)
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'frozen'+width+'.jpg'})
      await p.evaluate(async()=>{
        const {recordHurt}=await import('./hurt.js')
        recordHurt(hero,game.time-.05)
      })
      const flash=await sample()
      assert.ok(diff(flash,ice)>20)
      assert.deepEqual(await p.evaluate(()=>window.pose()),pose)
      await p.evaluate(()=>cleanse(hero))
      const restored=await sample()
      assert.ok(diff(flash,restored)>100)
      await p.evaluate(()=>{
        cleanse(hero)
        hero.busy=game.time
        troop.hp=0
        game.units=game.units.filter(u=>u!==troop)
        game.time=36.6
      })
      await p.waitForFunction(()=>drawn===game.time&&actor.last==='Idle')
      assert.ok(await p.evaluate(()=>!actor.control.amount.value&&!soldier.control.amount.value&&actors.get(camp).control.amount.value===1))
      await p.evaluate(()=>game.time=38.1)
      await p.waitForFunction(()=>drawn===game.time&&!actors.get(camp).control.amount.value)
      assert.notDeepEqual(await p.evaluate(()=>window.pose()),pose)
      await p.evaluate(()=>{
        Object.assign(hero,{stun:40,silence:41})
        const draw=CanvasRenderingContext2D.prototype.drawImage
        window.symbols=[]
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image.width===256&&args[2]===83)
            symbols.push([game.time,args[0],this.getTransform().b])
          return draw.call(this,image,...args)
        }
      })
      await p.waitForFunction(()=>symbols.some(([,x])=>x===86))
      await p.evaluate(()=>game.time=38.225)
      await p.waitForFunction(()=>symbols.some(([t,x,b])=>t===game.time&&x===86&&b>.9))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/stunned'+width+'.jpg'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>game.time=38.375)
      await p.waitForFunction(()=>symbols.some(([t,x,b])=>t===game.time&&x===86&&b===0))
      await p.evaluate(()=>game.time=40)
      await p.waitForFunction(()=>symbols.some(([t,x,b])=>t===40&&x===1&&b===0))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/silenced'+width+'.jpg'})
      await p.evaluate(()=>{cleanse(hero);game.time=40.25})
      await p.waitForFunction(()=>drawn===game.time)
      assert.ok(await p.evaluate(()=>symbols.every(([t])=>t<game.time)))
      await p.evaluate(()=>{
        window.golems=[camp,game.camps.find(c=>c.buff==='crimson')]
        Object.assign(golems[1],{x:54,y:50,hp:1000,deadUntil:0})
        for(const u of golems)Object.assign(u,{stunStart:41,stun:42,launchDuration:.75,launchedUntil:41.75})
        game.time=41.375
      })
      await p.waitForFunction(()=>drawn===game.time&&golems.every(u=>actors.get(u)?.last==='Float'))
      assert.ok(await p.evaluate(()=>golems.every(u=>Math.abs(actors.get(u).position.y-2.28)<.001)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/float'+width+'.jpg'})
      await p.evaluate(()=>game.time=41.75)
      await p.waitForFunction(()=>drawn===game.time&&golems.every(u=>actors.get(u).last==='Stun'))
      assert.ok(await p.evaluate(()=>golems.every(u=>actors.get(u).position.y===.08)))
      await p.evaluate(()=>game.time=42)
      await p.waitForFunction(()=>drawn===game.time&&golems.every(u=>actors.get(u).last==='Idle'))
      assert.deepEqual(errors,[])
      console.log(width,height,quality,'stone, ice, stun, reduced motion, silence, airborne golems and release passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
