const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320],[320,568]]){
      const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',msg=>{if(msg.text().includes('Shader Error'))errors.push(msg.text())})
      if(width===740)await p.route('**/golem-noise.png',route=>route.abort())
      p.setDefaultTimeout(9000)
      const press=s=>touch?p.tap(s):p.click(s)
      if(width===320)await p.route('**/azure-crystals.png',route=>route.abort())
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.stage=scene;window.frameAt=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body:body.replace('function ring(x,y,r,color,thick=1.5){',
          'function ring(x,y,r,color,thick=1.5){if(color==="#3298ff"||color==="#ff5827")(window.circles??=new Set()).add(color);')})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){window.game=this}
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.stage&&window.game)
      const frame=async t=>{
        await p.evaluate(t=>game.time=t,t)
        await p.waitForFunction(t=>frameAt===t,t)
        const meshes=await p.evaluate(()=>stage.children.filter(m=>m.visible&&/^MS_(blue|red)longbuff/.test(m.name))
          .map(m=>({name:m.name,x:m.position.x,z:m.position.z,q:m.quaternion.toArray(),
            scale:m.scale.toArray(),uv:m.material.map.offset.toArray(),mask:m.material.alphaMap?.offset.toArray()})))
        const bases=meshes.filter(m=>m.name.endsWith('001'))
        const layers=meshes.filter(m=>m.name.endsWith('002'))
        assert.equal(layers.length,width===740?0:bases.length)
        for(const layer of layers){
          const base=bases.find(m=>m.name.slice(0,-1)===layer.name.slice(0,-1)&&m.x===layer.x&&m.z===layer.z)
          assert.deepEqual(layer.q,base.q)
          assert.deepEqual(layer.scale,base.scale)
          base.scroll=[layer.uv,layer.mask]
        }
        return bases
      }
      await p.evaluate(()=>{
        Object.assign(game.player,{x:50,y:50,azure:140,crimson:140})
        Object.assign(game.heroes[5],{x:55,y:50,azure:140,revealed:0,hiddenUntil:100})
      })
      const first=await frame(70)
      if(width===320){
        assert.equal(first.length,0)
        assert.equal(await p.evaluate(()=>window.circles?.size),2)
        assert.deepEqual(errors,[])
        console.log(width,height,'Missing crystal texture keeps both fallback rings')
        await p.close()
        continue
      }
      const halos=()=>p.evaluate(()=>stage.children.filter(m=>m.visible&&m.name==='MS_longbuff_002_Plane001').length)
      assert.equal(await halos(),2)
      assert.equal(first.length,2)
      const next=await frame(75)
      for(const [i,mesh] of next.entries()){
        assert.notDeepEqual(mesh.q,first[i].q)
        if(width!==740)for(const j of [0,1])assert.notDeepEqual(mesh.scroll[j],first[i].scroll[j])
        assert.equal(mesh.x,50)
        assert.equal(mesh.z,50)
      }
      if(process.env.CAPTURE){
        await p.waitForFunction(()=>document.querySelector('#buffs .azure'))
        await p.screenshot({path:'.work/crystals'+width+'.jpg'})
      }
      await p.emulateMedia({reducedMotion:'reduce'})
      assert.deepEqual(await frame(77),await frame(89))
      await p.evaluate(()=>Object.assign(game.heroes[5],{hiddenUntil:0,revealed:135}))
      assert.equal((await frame(101)).length,3)
      await p.evaluate(()=>game.hurt(game.heroes[5],game.player,1e6))
      const transfer=await frame(105)
      assert.equal(transfer.length,2)
      assert.ok(transfer.every(m=>m.x===55))
      assert.deepEqual(await frame(172),[])
      assert.equal(await halos(),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'Crystal motion, concealment, transfer and expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
