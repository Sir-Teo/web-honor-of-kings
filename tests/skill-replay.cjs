const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const {rush}=require('../web/assets/spears.json')

async function main(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:740,height:360}:{width:1280,height:720},
        hasTouch:flat,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.stack))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:original.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)',`
          poseActors(t,visible)
          window.frame={flat:!!flat,fx,skillScene,model:id=>models.get(game.heroes.find(u=>u.hero.id===id))}
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const {air,blade}=await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const lanes=['Jungle','Mid Lane','Clash Lane','Roaming','Farm Lane']
        const pool=[538,109,193,184,112,167,152,166,114,169].map((id,i)=>
          ({...heroes.find(h=>h.id===id),lane:lanes[i%5]}))
        const g=new Match(pool[0],{},null,pool)
        g.time=30
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        function place(id,x,y){
          return Object.assign(g.heroes.find(u=>u.hero.id===id),
            {x,y,ranks:[1,1,1],level:4,spawnedAt:0,guardUntil:0})
        }
        const ying=place(538,45,50),ice=place(152,53,50),monkey=place(167,51,46),sword=place(193,44,54)
        place(109,47,46)
        place(166,52,54)
        const east={x:1,y:0,distance:7},west={x:-1,y:0,distance:5}
        beginRecording(g)
        if(!g.cast(ice,2,west)||!g.cast(monkey,1,west)||!g.cast(sword,0,east)||!g.cast(ying,2,east))
          throw Error('Cannot stage fight')
        let air,blade
        for(let i=0;i<45;i++){
          g.tick(1/30)
          captureFrame(g)
          if(monkey.leap&&g.time-monkey.leap.start>.2&&!air)air=g.time
          if(sword.blade?.x!=null)blade=g.time
        }
        const track=structuredClone(finishRecording(g).field)
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,track,()=>{})
        return {air,blade}
      })
      assert.ok(air&&blade,JSON.stringify({air,blade}))
      await p.waitForFunction(()=>{
        stage.draw(30.1,0)
        return frame.fx.spear&&frame.fx.winter&&frame.fx.wukong&&frame.model(167)?.clips&&frame.model(193)?.blades
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const sample=t=>p.evaluate(({t,rush})=>{
        stage.draw(t,0)
        const m=frame.model(167),s=frame.model(193)
        return {
          clip:m.last,double:m.double.visible,
          vault:frame.skillScene.children.filter(c=>c.visible&&c.name.startsWith('Furious Advance ')&&c.isMesh)
            .map(({name,geometry:g})=>[name,...['position','uv','color'].map(key=>{
              const a=g.attributes[key]
              return Array.from(a.array.subarray(0,g.drawRange.count/6*4*a.itemSize))
            })]),
          skin:m.double.visible?[m.double.doubleMaterial.opacity,...m.double.doubleMaterial.doubleRim.toArray()]:null,
          blade:s.blades.find(b=>b.visible)?.position.toArray()||null,
          rush:frame.skillScene.children.filter(c=>c.visible&&c.name===rush)
            .map(c=>[...c.position.toArray(),...c.scale.toArray()]),
          hero:frame.model(538).position.toArray()
        }
      },{t,rush:rush.name})
      const strike=await sample(30.625)
      assert.ok(strike.rush.length&&strike.rush.flat().every(Number.isFinite))
      assert.ok(strike.hero[0]>50&&strike.hero[0]<52)
      const jump=await sample(air)
      assert.equal(jump.clip,'Spell2_2')
      assert.equal(jump.double,true)
      assert.ok(jump.vault.some(([name])=>name==='Furious Advance smoke'))
      const impact=await sample(air+.075)
      assert.ok(impact.vault.some(([name])=>name==='Furious Advance arc'))
      assert.ok(Math.abs(jump.skin[0]-.44)<.001&&jump.skin[1]>1.6&&jump.skin[2]>.8&&jump.skin[3]>.3)
      const flight=await sample(blade)
      assert.ok(flight.blade?.every(Number.isFinite))
      const start=await sample(30)
      assert.deepEqual(start.rush,[])
      assert.deepEqual(start.vault,[])
      assert.equal(start.double,false)
      assert.equal(start.blade,null)
      assert.deepEqual(await sample(30.625),strike)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'strike'+Number(flat)+'.jpg'})
      assert.deepEqual(await sample(air),jump)
      assert.deepEqual(await sample(air+.075),impact)
      assert.deepEqual(await sample(blade),flight)
      await p.evaluate(()=>stage.dispose())
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','dash, leap, double and blade restored after rewind')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
