const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,canvas,delayed] of [[1280,720,false],[360,780,true],[740,320,true],[844,390,true,true,true],[390,844,true,true]]){
      const low=width===740,reduced=width===390
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?'reduce':'no-preference'})
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),
        low?'eco':width===1280?'high':'standard')
      if(canvas)await p.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.drawImage
        window.drawn=new Set()
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(image.src?.includes('assets/kaizer-'))this.canvas.effect=image.src
          if(this.canvas.id==='overlay'&&image.effect)window.drawn.add(image.effect.split('/').pop())
          return draw.call(this,image,...args)
        }
        const original=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          if(this.id==='world'&&type.startsWith('webgl'))return null
          return original.call(this,type,...args)
        }
      })
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(pick.id===193&&skillSlot!=null&&window.comboTime!=null)now=skillStart+window.comboTime
          let t=(now-played)/1000`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          window.sampled={model,camera,preview,skillSlot,ms:now-skillStart,live:window.comboTime==null}
          if(model.dashRoot)window.combo={
            suit:model.suit.visible,frames:preview?.rows.length,y:model.dashRoot.position.y,
            parts:model.children.filter(m=>m.isMesh&&m.visible).map(m=>m.name)
          }`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',`
          window.actor=models.get(player)
          window.effectScene=skillScene
          window.ready=!!fx.kaizer
          window.drawTime=game.time
          window.parts=skillScene.children.filter(m=>m.visible).map(m=>m.name)
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Kaizer")')
      const icons=async selector=>{
        for(const name of ['blade','arc','burst'])
          await p.waitForFunction(src=>document.querySelector(src)?.naturalWidth===128,selector+' img[src$="kaizer-'+name+'.png"]')
      }
      await icons('.skills')
      // Compare every animated channel against the unretimed APK frame.
      async function contact(slot,ms,frame){
        await p.evaluate(ms=>window.comboTime=ms,ms)
        await p.waitForFunction(([slot,ms])=>window.sampled?.preview&&sampled.skillSlot===slot&&
          Math.abs(sampled.ms-ms)<.001,[slot,ms])
        assert.ok(await p.evaluate(frame=>{
          const {model,preview}=sampled
          let offset=0
          return preview.tracks.every(([key,property])=>{
            const value=model.bones[key][property],target=value.clone().fromArray(preview.rows[frame],offset)
            offset+=property==='quaternion'?4:3
            return property==='quaternion'?value.angleTo(target.normalize())<.001:value.distanceTo(target)<.001
          })
        },frame),'Kaizer '+ms+' ms should display frame '+frame)
      }
      const preview=async suit=>{
        await p.evaluate(()=>window.comboTime=100)
        if(hasTouch)await press('.skills button[title="Vortex Brand"]')
        else await p.keyboard.press('q')
        await contact(0,100,suit?3:5)
        await p.evaluate(()=>window.comboTime=200)
        if(hasTouch)await press('.skills button[title="Blade Tempest"]')
        else await p.keyboard.press('e')
        await contact(1,200,suit?4:5)
        await contact(1,500,suit?18:13)
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'launch'+Number(suit)+'-'+width+'.jpg'})
        await p.evaluate(()=>window.comboTime=760)
        await p.waitForFunction(suit=>window.combo?.frames===(suit?51:37)&&combo.suit===suit,suit)
        assert.ok(await p.evaluate(()=>combo.y>.85&&combo.y<1&&!combo.parts.includes('Mokai_a_0001')))
        await p.evaluate(()=>window.comboTime=900)
        await p.waitForFunction(suit=>combo.parts.includes(suit?'daoguang_df_01':'daoguang_van_13'),suit)
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'combo'+Number(suit)+'-'+width+'.jpg'})
        await p.evaluate(()=>window.comboTime=925)
        await p.waitForFunction(()=>combo.parts.includes('Plane_a_0002')&&Math.round(sampled.ms)===925)
        await p.evaluate(()=>{window.comboTime=null})
      }
      await preview(false)
      await p.evaluate(()=>window.comboTime=340)
      await press('.skills button[title="Invincible Warrior"]')
      await p.waitForFunction(()=>sampled.skillSlot===2&&combo.parts.includes('yuanhuan_cpmj_3g_007'))
      assert.ok(!await p.evaluate(()=>combo.suit||combo.parts.includes('other_bo_50_1')))
      await p.evaluate(()=>window.comboTime=1110)
      await p.waitForFunction(()=>combo.suit&&combo.parts.includes('yuanhuan_cpmj_3g_006'))
      assert.equal(await p.evaluate(()=>combo.parts.includes('other_bo_50_1')),!low&&!reduced)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'warrior-'+width+'.jpg'})
      await p.evaluate(()=>window.comboTime=1320)
      await p.waitForFunction(()=>Math.round(sampled.ms)===1320)
      const bounds=await p.evaluate(()=>{
        const {model,camera}=sampled,x=[],y=[],v=model.position.clone()
        const ring=model.children.find(m=>m.visible&&m.name==='yuanhuan_cpmj_3g_006')
        const points=ring.geometry.attributes.position
        for(let i=0;i<points.count;i++){
          v.fromBufferAttribute(points,i).applyMatrix4(ring.matrixWorld).project(camera)
          x.push(v.x);y.push(v.y)
        }
        return [Math.max(...x.map(Math.abs)),Math.max(...y.map(Math.abs)),Math.max(...y)-Math.min(...y)]
      })
      assert.ok(bounds[0]<=1&&bounds[1]<=1&&bounds[2]>.1,'shock wave bounds '+bounds)
      await p.evaluate(()=>window.comboTime=null)
      await p.waitForFunction(()=>sampled.live&&sampled.ms>=1000&&combo.suit)
      await preview(true)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:55,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          const stage=window.stage
          if(stage==='charging'&&this.player.summoning-this.time>.1&&this.player.summoning-this.time<.68)window.freeze=true
          if(stage&&this.fx.some(f=>f.kaizer===stage&&this.time-f.start>=.09))window.freeze=true
          if(window.capture&&this.player.blade?.x>52)window.freeze=true
          if(stage==='empty'&&this.fx.some(f=>f.kind==='bladeSweep'&&this.time-f.start>=.05))window.freeze=true
        }
      })
      let pending
      if(delayed)await p.route('**/assets/kaizer.json',route=>{pending=route})
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await icons('.spell')
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      const stage=name=>p.evaluate(name=>{window.stage=name;window.freeze=false},name)
      const verify=async(name,...meshes)=>{
        await p.waitForFunction(()=>window.freeze&&window.drawTime===game.time)
        const parts=await p.evaluate(()=>window.parts)
        for(const mesh of meshes)assert.ok(parts.includes(mesh),name+' missing '+mesh)
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'kaizer-'+name+width+'.jpg'})
      }
      if(delayed){
        await stage('slash')
        await cast(1)
        await p.waitForFunction(()=>window.freeze&&drawn.has('kaizer-arc.png'))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/kaizer-canvas.jpg'})
        await stage(null)
        await p.waitForFunction(()=>game.time>game.player.busy)
        await stage('transform')
        await cast(2)
        await p.waitForFunction(()=>window.freeze&&drawn.has('kaizer-burst.png'))
        await pending.continue()
        await p.waitForFunction(()=>window.ready&&parts.includes('yuanhuan_cpmj_3g_009'))
        assert.deepEqual(errors,[])
        await p.close()
        console.log('Kaizer Canvas fallback passed',width,height)
        continue
      }
      await p.waitForFunction(()=>window.ready&&window.actor)
      await stage('charging')
      await cast(2)
      await verify('charging','yuanhuan_cpmj_3g_007','yuanhuan_cpmj_3g_009')
      assert.equal(await p.evaluate(()=>parts.some(n=>['yuanhuan_cpmj_3g_006','other_bo_50_1'].includes(n))),false)
      await stage('transform')
      await verify('transform','yuanhuan_cpmj_3g_009','yuanhuan_cpmj_3g_006')
      assert.equal(await p.evaluate(()=>parts.includes('other_bo_50_1')),!low&&!reduced)
      assert.equal(await p.evaluate(()=>parts.includes('Plane_a_0002')),!reduced)
      await stage(null)
      await p.waitForFunction(()=>window.actor?.suit.visible)
      assert.ok(await p.evaluate(()=>actor.normal.visible))
      await p.evaluate(()=>window.capture=true)
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&actor.blades[1].visible)
      assert.ok(await p.evaluate(()=>actor.blades[1].parent===effectScene&&actor.blades[1].geometry.index.count>2))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/kaizer'+width+'.jpg'})
      await p.evaluate(()=>window.capture=window.freeze=false)
      await p.waitForFunction(()=>game.player.brand>game.time&&!actor.blades[1].visible)
      await stage('slash')
      await cast(1)
      await verify('slash','Mokai_a_0001','Plane_a_0002')
      assert.ok(await p.evaluate(()=>Math.abs(game.player.x-52.5)<1e-6))
      await stage('launch')
      await verify('launch','Mokai_a_0001','Plane_a_0002')
      assert.ok(await p.evaluate(()=>Math.abs(game.player.x-54)<1e-6))
      // Beyond both the armor burn and the second slash, inside the
      // empowered attack's forward edge. It must share the sword hit.
      await p.evaluate(()=>{
        if(!game.lockTarget(game.heroes[5]))throw Error('Primary target unavailable')
        // The random lineup can put Wang Zhaojun here. Keep the dummy in
        // combat so her passive cannot restore a shield before the strike.
        Object.assign(game.heroes[6],{x:58.25,y:51,hp:30000,max:30000,shield:0,combatUntil:game.time+5})
      })
      await stage(null)
      await p.waitForSelector('#attack.empowered')
      await p.waitForFunction(()=>game.heroes[5].launchedUntil>game.time&&game.time>=game.player.busy)
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>actor.last==='Spell2_1_Suit'&&!game.player.tempestDash)
      assert.ok(await p.evaluate(()=>game.heroes[6].hp<30000&&Math.abs(game.player.x-54)<1e-6))
      await p.waitForFunction(()=>game.time>game.player.next&&game.time>=game.player.busy)
      await p.evaluate(()=>{
        game.lockHero(null)
        Object.assign(game.heroes[6],{x:80,y:80})
        Object.assign(game.player,{x:50,y:50})
        Object.assign(game.heroes[5],{x:70,y:50})
        game.player.cd[1]=0
        window.stage='empty'
        if(!game.cast(game.player,1,{x:1,y:0}))throw Error('Blade Tempest unavailable')
      })
      await p.waitForFunction(()=>game.player.empowered>game.time&&game.time>=game.player.busy)
      const landing=await p.evaluate(async()=>{
        const {tempestGuide}=await import('./kaizer.js')
        return tempestGuide(game).landing
      })
      assert.ok(landing.x>55&&landing.x<57.6)
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'guide'+width+'.jpg'})
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>window.freeze&&drawTime===game.time&&!game.player.tempestDash)
      assert.ok(await p.evaluate(p=>game.player.x===p.x&&game.player.y===p.y&&!game.player.empowered&&
        !game.shots.some(s=>s.u===game.player)&&!document.querySelector('#attack.empowered'),landing))
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'dash'+width+'.jpg'})
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Kaizer armored combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
