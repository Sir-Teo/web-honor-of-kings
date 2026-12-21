const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchBrowser()
  try{
    for(const [width,height,hasTouch,name,ids] of [
      [1280,720,false,'Arthur',[166,142,169,105,167]],
      [740,320,true,'Lu Bu',[123,106,174,114,153]],
      [390,844,true,'Wuyan',[117,109,112,184,129]],
      [844,390,true,'Kaizer',[193,152,169,118,167]],
      [1366,768,false,'Devara',[537,110,174,105,153]]
    ]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('frames.prepare(remainder,smoothWalk())','frames.prepare(0,false)').replace('renderer.render(scene,camera)',
          'window.actors=models;window.drawTime=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const pool=heroes.slice()',`
          const priority=${JSON.stringify(ids)}
          return priority.map(id=>heroes.find(h=>h.id===id)).concat(heroes.filter(h=>!priority.includes(h.id)))
          const pool=heroes.slice()`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+name+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {runSeconds,groundRun}=await import('./locomotion.js')
        const {animate}=await import('./models.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.wave=Infinity;this.time=10;this.until=0
          this.defend=()=>{}
          const team=this.heroes.slice(0,5)
          window.models=()=>team.map(u=>actors.get(u))
          window.step=dt=>{
            this.input.move={x:0,y:-1}
            tick.call(this,dt)
          }
          this.bot=(u,dt)=>{if(team.includes(u))this.walk(u,{x:0,y:-1},dt)}
          this.input.camera={x:50,y:47}
          for(const [i,u] of team.entries()){
            Object.assign(u,{x:42+i*4,y:47})
            const v=this.add(1,'minion',{x:u.x+2,y:47},5000,0,0)
            v.skin='warrior1'
            this.attack(u,v)
          }
          const steps=new Map()
          window.checkBones=()=>team.map(u=>{
            const m=actors.get(u),clip=m.clips.Run
            const snapshot=()=>clip.tracks.flatMap(([k,prop])=>(m.base||m).bones[k][prop].toArray())
            const before=snapshot()
            animate(m,clip,groundRun(u,"Run")?runSeconds(u):game.time-steps.get(u))
            return snapshot().every((v,i)=>Math.abs(v-before[i])<1e-5)
          })
          const rotate=step
          window.turns=()=>models().map((m,i)=>({
            angle:m.rotation.y,age:game.time-steps.get(team[i])
          }))
          window.step=dt=>{
            rotate(dt)
            for(const u of team)if(u.swingMotion?.step!=null)steps.set(u,u.swingMotion.step)
          }
          step(.025)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.actors&&window.game&&drawTime===game.time)
      assert.deepEqual(await p.evaluate(()=>game.heroes.slice(0,5).map(u=>u.hero.id)),ids)
      assert.ok(await p.evaluate(()=>models().every(m=>m.visible&&Math.abs(m.rotation.y-Math.PI/2)<.001)))
      const turning=new Set()
      for(let i=1;i<=15;i++){
        await p.evaluate(()=>step(1/30))
        await p.waitForFunction(()=>drawTime===game.time)
        const turns=await p.evaluate(()=>window.turns())
        for(const [index,{age,angle}] of turns.entries()){
          if(age>.04&&age<.12){
            assert.ok(angle>1.6&&angle<3.14,ids[index]+' turn at '+age)
            turning.add(index)
          }
        }
        if(process.env.CAPTURE&&i%5===0)await p.screenshot({path:'.work/swing-'+width+'-'+i+'.jpg'})
      }
      assert.equal(turning.size,ids.length)
      assert.ok(await p.evaluate(()=>models().every(m=>Math.abs(m.rotation.y-Math.PI)<.001)))
      assert.deepEqual(await p.evaluate(()=>checkBones()),[true,true,true,true,true])
      await p.evaluate(()=>step(.15))
      await p.waitForFunction(()=>drawTime===game.time)
      assert.ok(await p.evaluate(()=>models().every(m=>m.last==='Run'&&m.since<game.time-.3)))
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Weapon facing, recovery turn and APK run bones OK')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
