const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[844,390,false],[390,844,true],[740,320,true],[390,320,true],[320,260,true]]){
      const hasTouch=width<1280
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/tower-protection.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('stamp.render(obj,camera)',
          'window.stamps=(window.stamps||0)+1;stamp.render(obj,camera)').replace('pulses.finish()',`pulses.finish()
          window.check={used,flat,root,ray,t,reduced,aura,camera,resolution,quality,stamp:stamp?.domElement,
            pulses:root.children.filter(m=>m.isMesh&&m.visible).length}`)
        await route.fulfill({response,body})
      })
      if(flat)await p.route('**/canvas-stage.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('project(mesh,null,points,frame,',`
          if(mesh.parent?.name==='TowerProtection_Buff_RuoHua'){
            domElement.builds??=[0,0,0]
            domElement.builds[mesh.parent.children.indexOf(mesh)]++
          }
          project(mesh,null,points,frame,`).replace('output.putImageData(frame.image,0,0)',`
          if(scene.name==='TowerProtection_Buff_RuoHua')domElement.pixels=frame.image.data.slice()
          $&`)
        await route.fulfill({response,body})
      })
      if(flat)await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
          '$&;window.drawn=flat.actors.drawn;renderScale=window.testScale??1')
        await route.fulfill({response,body})
      })
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=90
          const d=window.tower=this.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
          Object.assign(this.player,{x:d.x-4,y:d.y+3})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.check?.used===1&&check.pulses===1)
      assert.equal(await p.evaluate(()=>check.flat),flat)
      assert.deepEqual(await p.evaluate(()=>check.root.children[0].children.map(m=>m.geometry.attributes.position.count)),[4,84,246])
      const phase=async t=>{
        await p.evaluate(t=>game.time=t,t)
        await p.waitForFunction(t=>check.t===t,t)
      }
      const compareAura=async()=>{
        const result=await p.evaluate(async()=>{
          const {canvasStage}=await import('./canvas-stage.js')
          const {quality,stamp,resolution,aura,camera}=check
          const stage=canvasStage(quality)
          stage.setSize(72,72,false,resolution)
          stage.render(aura,camera)
          // Compare before the browser premultiplies alpha on canvas upload.
          const reference=stage.domElement.pixels,actual=stamp.pixels
          stage.dispose()
          return actual.length===reference.length&&actual.every((v,i)=>v===reference[i])
        })
        assert.ok(result,'Cached glow differs from painting all three layers')
      }
      await phase(90.6)
      assert.equal(await p.evaluate(()=>check.pulses),0)
      const offset=await p.evaluate(()=>check.ray.offset.x)
      if(flat)assert.ok(await p.evaluate(()=>{
        const {width,height}=check.stamp
        return check.stamp.getContext('2d').getImageData(0,0,width,height).data.some((x,i)=>i%4===3&&x>20)
      }))
      if(flat)assert.equal(await p.evaluate(async()=>{
        const before=stamps
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        return stamps-before
      }),0,'A held aura should reuse its canvas')
      if(flat){
        await compareAura()
        const [ground,halo,rays]=await p.evaluate(()=>check.stamp.builds)
        assert.deepEqual([ground,halo],[1,1])
        assert.ok(rays>=2,'Animate the rays across the cached glow')
        const full=await p.evaluate(()=>check.stamp.width)
        for(const scale of [2/3,1]){
          const before=await p.evaluate(scale=>{window.testScale=scale;return stamps},scale)
          await p.waitForFunction(width=>check.stamp.width===width,Math.round(full*scale))
          assert.equal((await p.evaluate(()=>stamps))-before,1,'Resize must repaint a held aura once')
          await compareAura()
        }
      }
      const before=await p.locator('#buffs').boundingBox()
      await p.evaluate(()=>Object.assign(game.heroes[1],{x:tower.x+1,y:tower.y+5}))
      await p.waitForFunction(()=>check.used===2&&check.pulses===1)
      await phase(90.7)
      await p.waitForFunction(()=>document.querySelector('.towerPenalty')?.textContent.includes('28.75%'))
      if(width<480&&width>height){
        // A second attacker adds decimal places. The full percentage
        // must fit without pushing the row into the health bars.
        assert.deepEqual(await p.locator('#buffs').boundingBox(),before)
        assert.ok(await p.locator('.towerPenalty b').evaluate(el=>
          el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
      }
      if(flat)await p.waitForFunction(()=>[tower,game.player,game.heroes[1]].every(u=>drawn.has(u)))
      assert.ok(await p.evaluate(()=>check.ray.offset.x)>offset)
      if(!flat)assert.deepEqual(await p.evaluate(()=>check.root.children.filter(m=>m.isGroup&&m.visible)
        .map(m=>[m.position.x,m.position.z])),await p.evaluate(()=>game.heroes.slice(0,2).map(u=>[u.x,u.y])))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dive'+width+'.jpg',quality:93})
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>check.reduced&&!check.pulses&&check.ray.offset.x===0)
      assert.equal(await p.evaluate(()=>check.used),2)
      if(flat){
        await compareAura()
        const [base,halo,rays]=await p.evaluate(()=>check.stamp.builds)
        assert.deepEqual([base,halo],[3,3],'Rebuild the ground and halo only on resize')
        assert.ok(rays>halo)
      }
      await p.evaluate(()=>tower.hp=0)
      await p.waitForFunction(()=>check.used===0&&!document.querySelector('.towerPenalty'))
      if(!flat)assert.ok(await p.evaluate(()=>check.root.children.every(m=>!m.visible)))
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','aura, flare, extra attacker, reduced motion and destruction passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
