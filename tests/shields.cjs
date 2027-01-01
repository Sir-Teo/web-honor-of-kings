const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,flat] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true,true],[844,390,true,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route(flat?'**/shield-effects.js':'**/field.js',async route=>{
        const response=await route.fetch()
        const source=await response.text()
        const body=flat?source.replace('update(hidden,visible,reduced)',`
          update(hidden,visible,reduced)
          window.scene3=layers
          window.paints=0`).replace('stamp.render(mesh,camera)','stamp.render(mesh,camera);window.paints++'):
          source.replace('renderer.render(scene,camera)','window.scene3=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {models}=await (await fetch('assets/shields.json')).json()
        window.meshes=key=>scene3.children.filter(m=>m.name===models[key].mesh.name&&m.visible)
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=20
          window.tower=this.defenses.find(u=>u.team&&u.tier===3&&u.lane===1)
          this.spawnWave()
          Object.assign(this.units.find(u=>!u.team&&u.kind==='minion'),{x:tower.x-1,y:tower.y+3})
          window.a=this.player
          window.b=this.heroes[5]
          Object.assign(a,{x:tower.x-4,y:tower.y+2,shield:400,shieldUntil:30})
          Object.assign(b,{x:tower.x+4,y:tower.y+2,shield:600,shieldUntil:30,revealed:40})
          this.hurt(a,tower,tower.max/3)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.scene3&&meshes('hero').length===2&&meshes('guard').length&&meshes('wall').length)
      await p.evaluate(()=>g.time+=.5)
      await p.waitForFunction(()=>meshes('hero')[0].material.map.offset.y===.32)
      if(flat)assert.equal(await p.evaluate(()=>paints),4)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shields-'+width+'.jpg'})
      await p.evaluate(()=>{
        a.x+=1
        b.revealed=0;b.hiddenUntil=40
        g.hurt(a,tower,tower.max/3)
      })
      await p.waitForFunction(()=>meshes('hero').length===1&&meshes('hero')[0].position.x===a.x&&
        !meshes('guard').length&&!meshes('wall').length)
      await p.evaluate(()=>{
        a.rescue=300;a.rescueUntil=g.time+4;a.rescuer=a
      })
      await p.waitForFunction(()=>meshes('hero').length&&meshes('rescue').length)
      if(flat)assert.equal(await p.evaluate(()=>paints),2)
      await p.evaluate(()=>g.hurt(b,a,300,false,true))
      await p.waitForFunction(()=>!meshes('rescue').length&&meshes('hero').length)
      assert.equal(await p.evaluate(()=>a.shield),400)
      await p.evaluate(()=>g.hurt(b,a,400,false,true))
      await p.waitForFunction(()=>!meshes('hero').length)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        const {refreshVeil}=await import('./defense-items.js')
        a.gold=3000
        purchase(a,indexOf(1335))
        refreshVeil(a,g.time)
      })
      await p.waitForFunction(()=>meshes('hero')[0]?.material.color.getHex()===0xcba4ff)
      await p.evaluate(()=>g.hurt(b,a,1800,true))
      await p.waitForFunction(()=>!meshes('hero').length)
      if(flat)assert.equal(await p.evaluate(()=>paints),0)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        a.gold=5000
        purchase(a,indexOf(1353))
        b.hiddenUntil=0;b.revealed=40
        Object.assign(b,{x:a.x+3,y:a.y,shield:0})
        g.hurt(a,b,100,false,true)
        g.time+=.3
        window.light=name=>scene3.children.filter(m=>m.name===name&&m.visible)
      })
      await p.waitForFunction(()=>light('Firstlight').length===2)
      const moving=await p.evaluate(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
      assert.equal(await p.evaluate(()=>light('ms_CPmj_WF_dxl_066').length),moving?2:0)
      assert.equal(await p.evaluate(()=>meshes('hero').length),0)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dawn-'+width+'.jpg'})
      await p.evaluate(()=>{a.x+=1;g.time=a.lightUntil-1})
      await p.waitForFunction(()=>!light('ms_CPmj_WF_dxl_066').length&&light('Firstlight').every(m=>m.position.x===a.x))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dawn-hold-'+width+'.jpg'})
      await p.evaluate(()=>g.hurt(b,a,a.lightShield+1,false,true))
      await p.waitForFunction(()=>!light('Firstlight').length)
      assert.deepEqual(errors,[])
      console.log(width,height,'Shield stacking, movement, stealth and tower breaks OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
