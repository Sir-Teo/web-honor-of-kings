const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sounds=require('../web/assets/audio/sources.json')
async function run(){
  const browser=await launch()
  const cpu=process.env.CANVAS==='1'
  const prefix=cpu?'cpu-':''
  try{
    for(const [width,height,team,reduced,missing] of [[1280,720,1],[844,390,0],[390,844,1],[320,568,0,true],[740,320,0,false,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Shader Error'))errors.push(m.text())})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      if(cpu)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      const press=sel=>touch?p.tap(sel):p.click(sel)
      let failed=false,delayed
      if(missing){
        await p.route('**/crystal0-dead.json',route=>{
          failed=true
          return route.abort()
        })
        // Leave the other team's clip in flight through both loading and results.
        await p.route('**/crystal1-dead.json',route=>{delayed=route})
      }
      for(const key of ['battle','field'])await p.route('**/'+key+'.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('const age=(now-endingAt)/1000','const age=window.phase??0')
          // Record the initial state synchronously, before the next pose
          // can hide an incorrectly visible late-loaded rubble template.
          .replaceAll('body.add(ruin)','window.initialRubble??={}; window.initialRubble[ruin.name]=ruin.visible; body.add(ruin)')
          .replace('renderer.render(scene,shot)','renderer.render(scene,shot);window.shot=shot')
          .replace('    poseActors(t,visible)',`    poseActors(t,visible)
            window.models=models;window.crystal=props['crystal'+(1-game.winner)]
            window.rendered=ending;window.blast=scene.getObjectByName('jidibaozha')`)
          .replace('ctx.drawImage(layer,0,0,w,h)',`
            ctx.drawImage(layer,0,0,w,h)
            if(group===endingScene&&!light&&window.lastSample!==window.rendered){
              const {width,height}=layer
              const pixels=layer.getContext('2d').getImageData(0,0,width,height).data
              let opaque=0
              for(let i=3;i<pixels.length;i+=4)if(pixels[i]>240)opaque++
              window.solid=opaque/(width*height)
              window.lastSample=window.rendered
            }`)
        await route.fulfill({response,body})
      })
      await p.addInitScript(()=>{
        const proto=AudioBufferSourceNode.prototype,play=proto.start
        window.cues=[]
        proto.start=function(...args){
          if(args[1]>=4.05)window.breakOffset=args[1]
          cues.push([Math.round(this.buffer.duration*24000),args[0]-this.context.currentTime,args[1]])
          return play.apply(this,args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const quality=touch?reduced?'eco':'standard':'high'
      await press('#settings')
      await p.selectOption('[name=quality]',quality)
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          window.game=this
          this.bot=this.defend=()=>{}
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.models&&window.game?.time>.1)
      await p.evaluate(team=>{
        window.attacker=game.heroes.find(u=>u.team!==team)
        window.tower=game.defenses.find(d=>d.team===team&&d.lane===1&&d.tier===3)
        game.input.camera={x:tower.x,y:tower.y}
      },team)
      // Canvas streams the standing model and its rubble independently.
      await p.waitForFunction(()=>models.get(tower)?.visible&&models.get(tower).children.length===2)
      assert.equal(await p.evaluate(team=>window.initialRubble['ruin'+team],team),false)
      assert.deepEqual(await p.evaluate(()=>models.get(tower).children.map(m=>{
        const image=m.material.map.image
        return [m.visible,new URL(image.src).pathname,image.naturalWidth]
      })),[[true,'/assets/tower'+team+'.png',256],quality==='high'?[false,'/assets/ruin-hd.png',512]:[false,'/assets/ruin.png',256]])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+prefix+'tower'+width+'.jpg'})
      await p.evaluate(()=>game.hurt(attacker,tower,1e6))
      await p.waitForFunction(()=>!models.get(tower).children[0].visible&&models.get(tower).children[1].visible)
      assert.deepEqual(await p.evaluate(()=>{
        const ruin=models.get(tower).children[1]
        return [ruin.geometry.attributes.structureLight.count,ruin.coreLight.value]
      }),[team?805:881,[0,0,0]])
      assert.equal(await p.evaluate(()=>game.canFocus(tower)),false)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+prefix+'ruin'+width+'.jpg'})
      await p.evaluate(team=>{
        for(const d of game.defenses.filter(d=>d.team===team&&d.lane===1).reverse())game.hurt(attacker,d,1e6)
        game.hurt(attacker,game.bases[team],1e6)
      },team)
      if(!reduced&&!missing){
        await p.waitForSelector('#skipEnding')
        await p.waitForFunction(()=>window.breakOffset>=4.05&&window.breakOffset<6.7)
        const at=await p.evaluate(()=>game.time)
        assert.equal(await p.evaluate(()=>crystal.name),'crystal'+team)
        assert.deepEqual(await p.evaluate(()=>{
          const mesh=crystal.children.find(m=>m.isSkinnedMesh)
          return [mesh.geometry.attributes.structureLight.count,mesh.coreLight.value]
        }),[team?3927:5935,[0,0,0]])
        if(cpu)assert.ok(await p.isVisible('#overlay'))
        else assert.deepEqual(await p.evaluate(()=>[shot.isPerspectiveCamera,shot.fov,shot.aspect]),[true,45,width/height])
        let whole
        for(const phase of [.72,1.02,1.32,1.5,2.32]){
          await p.evaluate(t=>window.phase=t,phase)
          await p.waitForFunction(t=>rendered===t&&crystal.visible,phase)
          const snapshot=await p.evaluate(()=>{
            const parts=blast.children.filter(m=>m.visible)
            const active=name=>parts.find(m=>m.name===name)
            const texture=name=>active(name)?.material.map.image.src.split('/').pop()
            return {
              visible:blast.visible,position:blast.position.toArray(),x:crystal.position.x,z:crystal.position.z,
              pieces:parts.filter(m=>m.name==='Suipian_a_0002').length,
              ring:texture('raylang_plane_x3'),beam:texture('huozhu_van_02b'),
              size:active('raylang_jidi_m28')?.scale.x,
              color:active('raylang_jidi_m28')?.material.color.toArray(),
              flash:!!active('glow_CPdr_lqy_004')
            }
          })
          assert.ok(snapshot.visible)
          assert.deepEqual(snapshot.position,[snapshot.x,0,snapshot.z])
          assert.equal(snapshot.beam,phase<1.15?'crystal-beam'+team+'.png':undefined)
          assert.equal(snapshot.flash,phase<1.55)
          assert.equal(snapshot.pieces,phase<.95?0:4)
          assert.equal(snapshot.ring,phase<.95?undefined:'crystal-ring'+team+'.png')
          if(cpu){
            const solid=await p.evaluate(()=>window.solid)
            if(phase===.72){
              assert.ok(solid>.025,'The crystal should fill part of the frame')
              whole=solid
            }
            if(phase===1.32)assert.ok(solid<whole*.25,'Sunken crystal should be below the floor')
          }
          if(phase===1.32){
            assert.ok(snapshot.size>137&&snapshot.size<143)
            const [r,,b]=snapshot.color
            assert.ok(team?r>b:b>r)
          }
          if(phase<=1.32)assert.equal(await p.isVisible('#endBanner'),false)
          else{
            await p.waitForSelector('#endBanner:not([hidden])')
            const images=p.locator('#endBanner img')
            assert.deepEqual(await images.evaluateAll(list=>list.map(img=>img.naturalWidth)),[512,512,256])
            const title=images.last()
            assert.equal(await title.getAttribute('alt'),team?'Victory':'Defeat')
            const opacity=await title.evaluate(img=>Number(img.style.opacity))
            if(phase===1.5)assert.ok(opacity>0&&opacity<1)
            else assert.equal(opacity,1)
            const box=await title.boundingBox()
            assert.ok(Math.abs(box.x+box.width/2-width/2)<.02*width)
            assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
          }
          if(process.env.CAPTURE)await p.screenshot({path:'.work/'+prefix+'end'+width+'-'+phase+'.jpg'})
        }
        assert.equal(await p.evaluate(()=>game.time),at)
        if(width===390)await p.evaluate(()=>window.phase=2.66)
        else if(touch)await press('#skipEnding')
        else await p.keyboard.press('Escape')
      }
      await p.waitForSelector('#lobby')
      assert.equal(await p.locator('#endBanner').count(),0)
      assert.equal(await p.locator('#skipEnding').count(),0)
      const line=sounds[team?'announcer-victory':'announcer-defeat'].samples
      const effect=sounds[team?'battle-call-victory':'battle-call-defeat'].samples
      const hit=sounds[team?'battle-call-victory-hit':'battle-call-defeat-hit'].samples
      await p.waitForFunction(expected=>expected.every(n=>cues.some(c=>Math.abs(c[0]-n)<3)),[line,effect,hit])
      assert.equal(await p.evaluate(n=>cues.filter(c=>Math.abs(c[0]-n)<3).length,hit),1)
      const spoken=await p.evaluate(n=>cues.filter(c=>Math.abs(c[0]-n)<3),line)
      assert.equal(spoken.length,1)
      if(!team&&!reduced&&!missing)assert.ok(spoken[0][1]>.15&&spoken[0][1]<=.301)
      if(missing){
        assert.ok(failed&&delayed)
        await delayed.abort()
      }
      if(reduced||missing)assert.equal(await p.evaluate(()=>window.breakOffset),undefined)
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.history.v1')).length),1)
      assert.deepEqual(errors,[])
      console.log(width,height,'Tower ruin, crystal and results OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
