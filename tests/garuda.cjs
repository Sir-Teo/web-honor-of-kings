const {pinwheel,scatter,formation,blades}=require('../web/assets/feathers.json')
const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchBrowser()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const low=width===740
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      await p.addInitScript(low=>localStorage.setItem('hok.preferences',JSON.stringify({quality:low?'eco':'standard'})),low)
      const assets=new Set()
      p.on('request',r=>{
        const match=r.url().match(/\/assets\/garuda-(arrow|trail|hit)\.png$/)
        if(match)assets.add(match[1])
      })
      const errors=[]
      p.on('pageerror',e=>errors.push(e.stack))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(pick.id===110&&skillSlot===2)now=skillStart+window.sample
          let t=(now-played)/1000
        `).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(pick.id===110&&skillSlot===2&&model.showSkill)window.wingPreview={
            count:model.getObjectByName('guangjian_01').geometry.drawRange.count/6,
            trail:!!model.getObjectByName('tuowei_03_02')?.visible,
            sample:window.sample,remaining:preview?followUps.length:-1,open:model.openWing.visible,t}
        `)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.actor=models.get(player);window.stage=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.addInitScript(()=>{
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(src,...args){
          if(src.src?.endsWith('/aim-line.png')&&args.length===8)window.fanStrip=this.canvas
          if(src===window.fanStrip&&(this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')){
            window.guideDraws=(window.guideDraws||0)+1
            window.guideSize=args
          }
          return draw.call(this,src,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Garuda")')
      await p.evaluate(()=>{window.sample=100})
      await press('.skills button[title="Wings of Judgment"]')
      for(const [sample,remaining,open] of [[100,2,false],[700,2,true],[3500,1,true],
        [4950,1,true],[5200,1,true],[5800,0,true],[6500,0,false],[6900,-1,false]]){
        await p.evaluate(ms=>{window.sample=ms},sample)
        await p.waitForFunction(ms=>window.wingPreview?.sample===ms,sample)
        const state=await p.evaluate(()=>wingPreview)
        assert.deepEqual([state.remaining,state.open],[remaining,open])
        assert.equal(state.count,({100:0,700:0,3500:14,4950:14,5200:14,5800:4,6500:0,6900:0})[sample])
        assert.equal(state.trail,!low&&sample>=3500&&sample<=5800)
        if(sample===3500&&!low){
          await p.emulateMedia({reducedMotion:'reduce'})
          await p.waitForFunction(()=>!wingPreview.trail&&wingPreview.count===14)
          await p.emulateMedia({reducedMotion:'no-preference'})
          await p.waitForFunction(()=>wingPreview.trail)
        }
        if(remaining===1)assert.ok(Math.abs(state.t-(sample/1000-.85))<1e-6)
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:38,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:63,y:38,hp:10000,max:10000})
          }
          if(window.pauseSim)return
          tick.call(this,dt*.55)
          if(window.waitBurst&&!this.player.volley&&this.fx.some(f=>f.scatter&&this.time-f.start>=.14))window.pauseSim=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      // Playwright exposes held and simultaneous touch input via Chromium.
      // WebKit exercises taps and keyboard holds on the same mobile layouts.
      const session=hasTouch&&browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
      const point=async(selector,id)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {x:x+width/2,y:y+height/2,id}
      }
      const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      const stick=hasTouch&&await point('#stick',1)
      const cast=async i=>{
        if(!session)return p.keyboard.press('qer'[i])
        const skill=await point('.spell.s'+i,2)
        await touch('touchStart',stick,skill)
        await touch('touchEnd',skill)
      }
      await p.waitForFunction(()=>window.actor?.last==='Idle')
      const skins=await p.evaluate(()=>{
        const texture=m=>m.material.heroLight?.map.image.src.split('/').pop()
        const cloth=actor.children.find(m=>m.fabric)
        const body=actor.children.find(m=>m.isSkinnedMesh&&m!==actor.openWing&&m!==actor.foldedWing&&!m.fabric)
        return [texture(body),texture(cloth),texture(actor.foldedWing),texture(actor.openWing),
          cloth.material.transparent,cloth.material.depthWrite,actor.foldedWing.visible]
      })
      assert.deepEqual(skins,low?[undefined,undefined,undefined,undefined,true,false,true]:
        ['110-light.png','110-light.png','110-wings-light.png','110-wings-light.png',true,false,true])
      if(session){
        stick.x+=20
        await touch('touchStart',stick)
      }else{
        await p.mouse.move(width*.75,height*.5)
        await p.keyboard.down('d')
      }
      await p.waitForFunction(()=>actor.last==='Idle_Run')
      await p.waitForFunction(()=>actor.last==='Run')
      if(session)await touch('touchEnd')
      else await p.keyboard.up('d')
      await p.waitForFunction(()=>actor.last==='Run_Stop')
      await p.waitForFunction(()=>actor.last==='Idle')
      if(session)await touch('touchStart',stick)
      else await p.keyboard.down('d')
      await p.waitForFunction(()=>actor.last==='Idle_Run')
      const ult=await point('.spell.s2',2)
      if(session){
        await touch('touchStart',stick,ult)
        await touch('touchMove',stick,{...ult,x:ult.x+40})
      }else await p.keyboard.down('r')
      await p.waitForFunction(()=>window.guideDraws>=2)
      const widths=await p.evaluate(()=>{
        const {width:w,height:h}=fanStrip,ctx=fanStrip.getContext('2d')
        return [.12,.5,.85].map(t=>{
          const data=ctx.getImageData(0,Math.floor(t*h),w,1).data
          let edge=0
          for(let x=0;x<w/2;x++)if(data[x*4+3]>data[edge*4+3])edge=x
          return (.5-edge/w)*guideSize[2]
        })
      })
      assert.ok(Math.abs(widths[0]-1.24)<.15&&Math.abs(widths[1]-1.99)<.15&&
        Math.abs(widths[2]-2.68)<.15,'volley rails '+widths)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gAim'+width+'.jpg'})
      if(session)await touch('touchEnd',ult)
      else await p.keyboard.up('r')
      await p.waitForFunction(()=>actor.last==='Spell3_2'&&actor.openWing.visible)
      await p.waitForSelector('#buffs span:has-text("arrows")')
      await p.waitForFunction(name=>stage.getObjectByName(name)?.visible,pinwheel.name)
      await p.waitForSelector(".spell.s2.extra")
      const timer=()=>p.locator('.spell.s2').evaluate(b=>parseFloat(b.style.getPropertyValue('--recast')))
      const first=await timer()
      assert.ok(first>0&&first<=100)
      await cast(0)
      await p.waitForFunction(()=>actor.last==='Spell1_Run'&&game.fx.some(f=>f.kind==='formation'))
      await p.waitForFunction(([ring,wing])=>stage.getObjectByName(ring)?.visible&&stage.getObjectByName(wing)?.visible&&
        game.time-game.fx.find(f=>f.kind==='formation').start>.28,[formation.meshes.crest.name,blades.name])
      assert.equal(await p.evaluate(name=>!!stage.getObjectByName(name)?.visible,formation.meshes.ground.name),!low)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/garuda'+width+'.jpg'})
      await cast(1)
      await p.waitForFunction(()=>actor.last==='Spell2_Run'&&game.player.shield>0)
      await p.waitForFunction(()=>stage.getObjectByName('anguang')?.visible)
      const button=await point('.spell.s2',2)
      if(session)await touch('touchStart',stick,button)
      else await p.keyboard.down('r')
      await p.waitForFunction(()=>game.input.preview&&game.input.shape.dread===5)
      assert.ok(await timer()<first)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gBurst'+width+'.jpg'})
      // Keep the lane clear so frame timing cannot turn this rendering
      // check into a point-blank interception.
      await p.evaluate(()=>{game.heroes[5].y=46;window.waitBurst=game.time})
      if(session)await touch('touchEnd',button)
      else await p.keyboard.up('r')
      await p.waitForFunction(()=>window.pauseSim&&actor.last==='Spell3_4_Run'&&!game.player.volley)
      await p.waitForFunction(([a,b])=>!stage.getObjectByName(a).visible&&stage.getObjectByName(b)?.visible,[pinwheel.name,scatter.name])
      await p.waitForSelector('.spell.s2.recharging')
      assert.ok(Number.isNaN(await timer()))
      const at=await p.evaluate(name=>{
        const {x,z}=stage.getObjectByName(name).position
        const f=game.fx.find(f=>f.scatter)
        return [x-f.p.x,z-f.p.y]
      },scatter.name)
      assert.deepEqual(at,[0,0])
      const stats=await p.evaluate(()=>{
        const meshes=stage.children.filter(m=>m.name==='guangjian_01')
        return [meshes.length,meshes[0].userData.particleBatch,meshes[0].geometry.drawRange.count/6]
      })
      assert.equal(stats[0],1)
      assert.ok(stats[1]&&stats[2]>15)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gScatter'+width+'.jpg'})
      await p.evaluate(()=>{window.waitBurst=0;window.pauseSim=false;game.player.shield=0})
      await p.waitForFunction(()=>!stage.getObjectByName('anguang').visible)
      if(session)await touch('touchEnd')
      else await p.keyboard.up('d')
      await p.waitForFunction(name=>!stage.getObjectByName(name).visible,scatter.name)
      assert.ok(await p.evaluate(()=>game.player.x>50))
      assert.deepEqual([...assets].sort(),low?['arrow','hit']:['arrow','hit','trail'])
      assert.deepEqual(errors,[])
      console.log(width,'moving barrage and recast OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
