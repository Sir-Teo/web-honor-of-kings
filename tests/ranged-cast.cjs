const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.actors=models;window.drawTime=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const pool=heroes.slice()',`
          const priority=[184,152,112,153,166]
          return priority.map(id=>heroes.find(h=>h.id===id)).concat(heroes.filter(h=>!priority.includes(h.id)))
          const pool=heroes.slice()`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Cai Yan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {animate}=await import('./models.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.wave=Infinity;this.time=10;this.until=0;this.defend=()=>{}
          const team=this.heroes.slice(0,4)
          for(const [i,u] of team.entries())Object.assign(u,{x:44+i*4,y:50,ranks:[1,1,1],level:4})
          this.input.camera={x:50,y:49}
          this.bot=(u,dt)=>{if(u===team[2]&&this.time<10.8)this.walk(u,{x:0,y:-1},dt)}
          window.steps=n=>{for(let i=0;i<n;i++)tick.call(this,.025)}
          window.casts=()=>team.slice(1).map((u,i)=>this.cast(u,i===0?2:1,{x:1,y:0,distance:4}))
          window.poses=()=>team.map(u=>actors.get(u).last)
          window.matchesAt=(i,action,elapsed)=>{
            const m=actors.get(team[i]),clip=m.clips[action]
            const bones={}
            for(const [key,prop] of clip.tracks){
              bones[key]??={}
              bones[key][prop]=m.bones[key][prop].clone()
            }
            animate({bones},clip,elapsed,false,true)
            return m.visible&&m.last===action&&clip.tracks.every(([key,prop])=>
              bones[key][prop].toArray().every((x,j)=>Math.abs(x-m.bones[key][prop].toArray()[j])<1e-5))
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&window.actors&&game.time===drawTime)
      const step=async n=>{
        await p.evaluate(n=>steps(n),n)
        await p.waitForFunction(()=>game.time===drawTime)
      }
      const cast=async i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await cast(2)
      assert.deepEqual(await p.evaluate(()=>casts()),[true,true,true])
      // Check the first step after the 200 ms cannon launch, before
      // the last 160 ms of its 400 ms recovery blend into the run.
      await step(9)
      assert.ok(await p.evaluate(()=>game.heroes[2].y<50&&Math.abs(actors.get(game.heroes[2]).rotation.y-Math.PI/2)<.001))
      await step(23)
      assert.deepEqual(await p.evaluate(()=>poses()),['Spell3','Spell3','Idle','Spell2'])
      assert.ok(await p.evaluate(()=>matchesAt(1,'Spell3',.8)))
      await step(68)
      assert.ok(await p.evaluate(()=>matchesAt(0,'Spell3',150/60)&&poses()[1]==='Idle'&&
        game.fx.some(f=>f.kind==='winter'&&f.pulse===3)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/cast-mid'+width+'.jpg'})
      await step(101)
      assert.deepEqual(await p.evaluate(()=>poses().slice(0,2)),['Idle','Idle'])
      await cast(0)
      await step(60)
      assert.ok(await p.evaluate(()=>matchesAt(0,'Spell1',150/60)))
      await cast(1)
      await step(4)
      assert.ok(await p.evaluate(()=>matchesAt(0,'Spell2',.1)))
      assert.deepEqual(errors,[])
      console.log(width,'Casting direction, storm and song bones, fade and interruption OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
