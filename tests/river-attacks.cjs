const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[844,390,false],[390,844,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS false/i.test(m.text()))errors.push(m.text())})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-'+name+width+'.jpg'})
      }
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
          window.view={flat:!!flat,t:game.time,action:models.get(window.boss)?.last,ready:!!fx.tyrant,
            layers:skillScene.children.filter(m=>m.visible&&m.material?.map?.image?.src?.includes('/tyrant-'))
              .map(m=>[m.name,m.material.map.offset.toArray(),m.material.opacity,m.geometry.index.count]),
            height:models.get(game.player)?.position.y,reduced:reduced.matches,rims:[],hits:0}
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{riverTick}=await import('./river.js')
        const atlas=await (await fetch('./assets/bars.json')).json()
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        proto.fillText=function(text,...args){
          if(this.canvas.id==='overlay'&&/^(Near reset|Resetting)/.test(text))view.reset=text
          return fill.call(this,text,...args)
        }
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/bars.png')&&String(args.slice(0,4))===String(atlas.Battle_EnemyInGrass))
            view.alert=args.slice(4)
          if(image.src?.endsWith('/danger-rim.png'))view.rims.push(args[2])
          if(image.src?.endsWith('/danger-hit.png'))view.hits++
          return draw.call(this,image,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=600
          for(const b of this.bosses)riverTick(this,b,0)
          window.begin=(index,slam=false)=>{
            window.boss=game.bosses[index]
            game.time+=10
            game.input.camera={...boss.spawn}
            Object.assign(game.player,boss.spawn,{x:boss.x-(index?2.4:3),hp:20000,max:20000})
            // Isolate this cast for the animation checks. A ready basic
            // can otherwise win the ordinary weighted decision.
            Object.assign(boss,{aggro:game.player,next:game.time+.1,special:game.time+(slam?5:0),slam:game.time+(slam?0:11)})
            riverTick(game,boss,0)
            if(boss.impact?.start!==game.time)throw Error('Expected a new river cast')
          }
          window.advance=age=>{
            game.time=boss.spellAt+age
            riverTick(game,boss,0)
          }
          window.swing=(index,second)=>{
            window.boss=game.bosses[index]
            game.time=second?boss.next:game.time+10
            game.input.camera={...boss.spawn}
            Object.assign(game.player,boss.spawn,{x:boss.x-3,hp:20000,max:20000})
            Object.assign(boss,{aggro:game.player,special:game.time+5,slam:game.time+11})
            riverTick(game,boss,0)
            const {at}=boss.monsterStrike
            game.time=at
            if(second)game.player.y+=2
            riverTick(game,boss,0)
            return game.player.hp<game.player.max
          }
          begin(0)
          advance(10/30)
        }
      })
      await press('.confirm button')
      const frame=async action=>{
        await p.waitForFunction(action=>window.view&&window.game&&view.t===game.time&&view.action===action&&view.rims.length,action)
        return p.evaluate(()=>view)
      }
      const sweep=await frame('Spell1')
      assert.equal(sweep.flat,canvas)
      assert.ok(Math.abs(sweep.rims[0]/sweep.rims[1]-2)<.001)
      await capture('sweep')
      await p.evaluate(()=>advance(.72))
      assert.equal((await frame('Spell1')).hits,1)
      await p.waitForSelector('#buffs [data-effect=pitSunder]')
      const info=p.locator('#effectInfo')
      const effect='#buffs [data-effect=pitSunder]'
      let end,reading
      if(!touch){
        await p.keyboard.press('F3')
        end=()=>p.keyboard.press('Escape')
      }else if(browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const {x,y,width,height}=await p.locator(effect).boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]})
        end=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        // WebKit taps release immediately. Read the tooltip on touch down.
        await p.evaluate(()=>document.addEventListener('pointerdown',()=>{
          const el=document.querySelector('#effectInfo')
          window.tip={text:el.innerText,box:el.getBoundingClientRect().toJSON()}
        },{once:true}))
        await p.tap(effect)
        reading=await p.evaluate(()=>tip)
      }
      if(!reading){
        await info.waitFor()
        reading={text:await info.innerText(),box:await info.boundingBox()}
        await capture('penalty')
        await end()
      }
      assert.match(reading.text,/Shadow Overlord/)
      assert.match(reading.text,/20%/)
      if(touch)assert.match(reading.text,/Lift to close/)
      const {box}=reading
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height)
      await info.waitFor({state:'hidden'})
      await p.evaluate(()=>{begin(1);advance(.25)})
      await p.waitForFunction(()=>view.ready)
      assert.equal((await frame('Spell2')).rims.length,2)
      await p.evaluate(()=>advance(1.15))
      const start=await frame('Spell2')
      assert.equal(start.hits,1)
      assert.deepEqual(start.layers.map(a=>a[0]).sort(),['p_Drak','p_glow'])
      await p.evaluate(()=>advance(1.3))
      const arcs=(await frame('Spell2')).layers.filter(a=>a[0]==='xiaolong_quanquan')
      assert.equal(arcs.length,2)
      assert.ok(arcs.every(a=>a[2]>0&&a[3]===312))
      assert.notDeepEqual(arcs[0][1],arcs[1][1])
      await capture('lightning')
      await p.evaluate(()=>advance(1.1+.7*16/30))
      const roar=await frame('Spell2')
      assert.equal(roar.hits,0)
      assert.ok(Math.abs(roar.rims[1]/roar.rims[0]-.7)<.001)
      await capture('roar')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>view.reduced)
      assert.equal((await frame('Spell2')).rims.length,1)
      await p.evaluate(()=>advance(49/30+.05))
      assert.equal((await frame('Spell2')).hits,1)
      assert.deepEqual(await p.evaluate(()=>view.layers),[])
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>!view.reduced)
      await p.evaluate(()=>{Object.assign(game.player,game.player.spawn);advance(1.8)})
      await p.waitForFunction(()=>view.t===game.time)
      assert.equal(await p.evaluate(()=>view.rims.length+view.hits),0)
      assert.deepEqual(await p.evaluate(()=>view.layers),[])
      await p.evaluate(()=>{begin(1,true);advance(1.59)})
      const slam=await frame('Spell1')
      assert.equal(slam.layers.filter(a=>a[0]==='xiaolong_quanquan').length,2)
      await capture('strike')
      await p.evaluate(()=>{begin(0,true);advance(.8)})
      const before=await frame('Spell2')
      await p.evaluate(()=>advance(1))
      await frame('Spell2')
      await p.evaluate(()=>advance(1.2))
      assert.ok((await frame('Spell2')).height>before.height)
      await capture('airborne')
      for(const [index,second,action] of [[0,false,'Atk1'],[0,true,'Atk3'],[1,false,'Atk1'],[1,true,'Atk2']]){
        const hit=await p.evaluate(args=>swing(...args),[index,second])
        assert.equal(hit,!(index&&second))
        await p.waitForFunction(action=>view.t===game.time&&view.action===action,action)
        assert.deepEqual(await p.evaluate(()=>view.rims),[])
        if(!index)continue
        const layers=await p.evaluate(()=>view.layers)
        assert.ok(layers.some(([name,,opacity,count])=>name==='xiaolong_zhuazi_01'&&opacity>0&&count===240))
        assert.ok(layers.some(([name])=>name==='Claw flash'))
        await capture('claw-'+action)
        // Scrub to the opening trail, then hide and reveal the pit.
        await p.evaluate(()=>game.time=boss.attackAt+.1)
        await p.waitForFunction(()=>view.t===game.time)
        const early=await p.evaluate(()=>view.layers)
        assert.equal(early.filter(([name])=>name==='xiaolong_zhuazi_01').length,2)
        await capture('trail-'+action)
        await p.evaluate(()=>{Object.assign(game.player,game.player.spawn);game.time+=.01})
        await p.waitForFunction(()=>view.t===game.time)
        assert.deepEqual(await p.evaluate(()=>view.layers),[])
        await p.evaluate(()=>{Object.assign(game.player,boss.spawn);game.time+=.01})
        await p.waitForFunction(()=>view.t===game.time&&view.layers.length===2)
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.waitForFunction(()=>view.reduced)
        assert.deepEqual(await p.evaluate(()=>view.layers),[])
        await p.emulateMedia({reducedMotion:'no-preference'})
        await p.waitForFunction(()=>!view.reduced)
        await p.evaluate(()=>game.time=boss.attackAt+1)
        await p.waitForFunction(()=>view.t===game.time)
        assert.deepEqual(await p.evaluate(()=>view.layers),[])
      }
      await p.evaluate(async()=>{
        const {riverTick,spawnRiverBoss}=await import('./river.js')
        const {pitMargin}=await import('./jungle.js')
        window.boss=game.bosses[1]
        spawnRiverBoss(boss,game.time)
        game.input.camera={...boss.spawn}
        Object.assign(game.player,boss.spawn,{x:boss.x-8})
        boss.aggro=game.player
        window.pullStep=()=>{
          game.time+=1/30
          riverTick(game,boss,1/30)
        }
        for(let i=0;i<90&&pitMargin(boss)>=.6;i++)pullStep()
        if(!boss.moving||boss.returning||pitMargin(boss)>=.6)throw Error('Missing bank warning')
      })
      await p.waitForFunction(()=>view.t===game.time&&view.action==='Run')
      await capture('pursuit')
      await p.evaluate(()=>{
        for(let i=0;i<30&&!boss.returning;i++)pullStep()
        pullStep()
        if(!boss.returning||!boss.moving)throw Error('Expected return')
      })
      await p.waitForFunction(()=>view.t===game.time&&view.action==='Run')
      await p.waitForFunction(()=>view.reset==='Resetting')
      await capture('reset')
      await p.evaluate(()=>{for(let i=0;i<90;i++)pullStep()})
      await p.waitForFunction(()=>view.t===game.time&&view.action==='Idle')
      await p.evaluate(async()=>{
        const {riverTick,spawnRiverBoss}=await import('./river.js')
        window.boss=game.bosses[0]
        game.time+=5
        spawnRiverBoss(boss,game.time)
        game.input.camera={...boss.spawn}
        Object.assign(game.player,boss.spawn,{x:boss.x-4})
        const ally=game.heroes[1]
        Object.assign(ally,boss.spawn,{x:boss.x+3,camp:boss})
        riverTick(game,boss,0)
        if(boss.aggro)throw Error('Destination pulled a passive boss')
        game.hurt(ally,boss,10)
        riverTick(game,boss,0)
        game.time+=.2
      })
      await p.waitForFunction(()=>view.t===game.time&&view.alert)
      const [x,y,w,h]=await p.evaluate(()=>view.alert)
      assert.ok(w===17&&w===h&&x>=0&&y>=0&&x+w<=width&&y+h<=height)
      await capture('alert')
      await p.evaluate(()=>game.time+=.3)
      await p.waitForFunction(()=>view.t===game.time)
      assert.ok(!await p.evaluate(()=>view.alert))
      await p.evaluate(async()=>{
        const {spawnRiverBoss}=await import('./river.js')
        game.time+=5
        spawnRiverBoss(boss,game.time)
        game.heroes[1].camp=null
        game.player.x=boss.x+boss.range-.5
        game.hurt(game.player,boss,10)
        pullStep()
      })
      await p.waitForFunction(()=>view.t===game.time&&view.reset?.startsWith('Near reset'))
      await capture('planted')
      await p.evaluate(()=>{
        game.player.x=boss.x+boss.range+.1
        pullStep()
        if(boss.aggro||boss.returning)throw Error('Expected an empty target scan')
        game.player.x=boss.x+3
        pullStep()
        if(boss.aggro!==game.player)throw Error('Missing second scan')
      })
      await p.waitForFunction(()=>view.t===game.time)
      assert.ok(!await p.evaluate(()=>view.reset))
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','river attacks, penalties, vision and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
