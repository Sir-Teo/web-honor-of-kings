const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
      },{quality,flat})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`
            renderer.render(scene,camera)
            if(model.showSkill){
              const hits=model.children.filter(o=>o.visible&&o.name.startsWith('hit-'))
              window.view={id:pick.id,index:attacking?attackIndex:null,t,flat:!renderer.isWebGLRenderer,
                hits:hits.map(o=>{
                  const pos=o.getWorldPosition(model.position.clone()).project(camera)
                  return [o.name,pos.x,pos.y,o.material.opacity]
                })}
            }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(touch?'#heroes':'#play')
      const heroes=await p.evaluate(async quality=>{
        const {heroes}=await import('./heroes.js')
        const {contactLayers}=await import('./contact.js')
        const {strikes}=await import('./assets/strike-origins.js')
        const {launches}=await import('./ranged.js')
        const layers=contactLayers(quality)
        return heroes.filter(h=>layers[h.id]).map(({name,id})=>({
          id,name,first:'hit-'+layers[id][0].map,
          times:strikes[id]?.map(([frame])=>frame/30)||
            launches[id].map(([frame],i)=>frame/30+(id===184&&i===3?.38:.46))
        }))
      },quality)
      assert.equal(heroes.length,13)
      let tested=0
      for(const {id,name,times,first} of heroes){
        await press('.roster button:has-text("'+name+'")')
        await p.waitForFunction(id=>window.view?.id===id,id)
        for(const [index,t] of times.entries()){
          const start=t+(id===105?.1:0)
          const before=start-.01
          await p.evaluate(t=>window.sample=t,before)
          if(touch)await press('.stage canvas')
          else await p.keyboard.press('Space')
          await p.waitForFunction(([i,t])=>view.index===i&&Math.abs(view.t-t)<1e-6,[index,before])
          assert.deepEqual(await p.evaluate(()=>view.hits),[],name+' before impact')
          const sample=start+(id===174&&index===3?.141:id===152&&index===2?.22:.045)
          await p.evaluate(t=>window.sample=t,sample)
          await p.waitForFunction(t=>Math.abs(view.t-t)<1e-6,sample)
          const view=await p.evaluate(()=>window.view)
          const info=JSON.stringify({width,name,index,view})
          assert.equal(view.flat,flat,info)
          const hits=view.hits.filter(([n])=>n===first)
          assert.ok(hits.length>0,info)
          if(id===174&&index===3)assert.equal(hits.length,2,info)
          if(id===152&&index===2)assert.equal(new Set(hits.map(([,x,y])=>x.toFixed(3)+','+y.toFixed(3))).size,3,info)
          for(const [,x,y,alpha] of hits)assert.ok(alpha>0&&Math.abs(x)<1&&Math.abs(y)<1,info)
          if(process.env.BOW_CAPTURE&&index===0)
            await p.screenshot({path:process.env.BOW_CAPTURE+'preview-'+id+'-'+width+'.jpg'})
          await p.evaluate(()=>window.sample=4)
          await p.waitForFunction(()=>view.index===null&&!view.hits.length)
          tested++
        }
      }
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,flat?'Canvas':'WebGL',tested,'strike and projectile hits across 13 heroes, placement and cleanup passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
