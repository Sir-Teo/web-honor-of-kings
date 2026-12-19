const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      if(width===320)await p.emulateMedia({reducedMotion:'reduce'})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.scene3=scene;renderer.render(scene,camera)')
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
          this.hurt(a,tower,2200)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.scene3&&meshes('hero').length===2&&meshes('guard').length&&meshes('wall').length)
      await p.evaluate(()=>g.time+=.5)
      await p.waitForFunction(()=>meshes('hero')[0].material.map.offset.y===.32)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shields-'+width+'.jpg'})
      await p.evaluate(()=>{
        a.x+=1
        b.revealed=0;b.hiddenUntil=40
        g.hurt(a,tower,2200)
      })
      await p.waitForFunction(()=>meshes('hero').length===1&&meshes('hero')[0].position.x===a.x&&
        !meshes('guard').length&&!meshes('wall').length)
      await p.evaluate(()=>{
        a.rescue=300;a.rescueUntil=g.time+4;a.rescuer=a
      })
      await p.waitForFunction(()=>meshes('hero').length&&meshes('rescue').length)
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
      assert.deepEqual(errors,[])
      console.log(width,height,'Shield stacking, movement, stealth and tower breaks OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
