const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      page.setDefaultTimeout(8000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await page.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
        window.age=2.062
      },{quality,flat})
      await page.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(pick.id===105&&viewer.held()){
            armorAt=now-window.age*1000
            if(preview)played=now-7/30*1000
          }
          let t=(now-played)/1000`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(pick.id===105&&model.showSkill){
            const particles=model.children.filter(o=>o.visible&&/^LianPo_(ci|fire|lizi)$/.test(o.name))
            const vent=model.getObjectByName('Bone  artillery02')
            const jet=particles.find(o=>o.name==='LianPo_ci')
            const point=jet?.getWorldPosition(new T.Vector3())
            window.state={age:window.age,held:viewer.held(),count:particles.length,
              labels:particles.map(o=>o.name),clip:attacking?attackIndex:null,flat:!renderer.isWebGLRenderer,
              anchor:jet&&vent.worldToLocal(point.clone()).toArray(),world:point?.toArray(),projected:point?.project(camera).toArray()}
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?page.tap(s):page.click(s)
      const snap=async label=>{
        if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'po-'+width+'-'+label+'.jpg'})
      }
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(width===740?'#heroes':'#play')
      await press('.roster button:has-text("Lian Po")')
      await page.waitForFunction(()=>!!window.state)
      await press('#heroView')
      await press('.viewForm')
      await page.waitForFunction(()=>state.held&&state.anchor)
      const idle=await page.evaluate(()=>state)
      assert.equal(idle.flat,flat)
      assert.equal(idle.labels.includes('LianPo_fire'),quality!=='eco')
      assert.equal(idle.labels.includes('LianPo_lizi'),quality!=='eco')
      assert.ok(idle.anchor[0]<-.4&&idle.anchor[0]>-.9)
      assert.ok(Math.abs(idle.projected[1])<1)
      await snap('idle')
      await page.evaluate(()=>window.age=2.21)
      await page.waitForFunction(()=>state.age===2.21&&!state.labels.includes('LianPo_fire'))
      await page.evaluate(()=>window.age=2.062)
      await page.waitForFunction(()=>state.age===2.062&&state.anchor)
      assert.deepEqual(await page.evaluate(()=>state.labels),idle.labels)
      await press('.stage canvas')
      await page.waitForFunction(()=>state.clip===3&&state.anchor)
      const attack=await page.evaluate(()=>state)
      assert.ok(attack.anchor.every((a,i)=>Math.abs(a-idle.anchor[i])<1e-5))
      assert.ok(Math.hypot(...attack.world.map((v,i)=>v-idle.world[i]))>1)
      await snap('attack')
      await press('.viewForm')
      await page.waitForFunction(()=>!state.held&&!state.count)
      await page.emulateMedia({reducedMotion:'reduce'})
      await press('.viewForm')
      await page.waitForFunction(()=>state.held&&state.count===1)
      await snap('still')
      await press('[aria-label="Close-up"]')
      await snap('close')
      assert.deepEqual(errors,[])
      console.log(width,'gauntlet attachment, heavy punch, replay, reduced motion')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
