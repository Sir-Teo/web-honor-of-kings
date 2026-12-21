const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      // Put the six rigs in view together. The live draft only allows two clash laners.
      const patch=async(url,from,to)=>p.route(url,async route=>{
        const response=await route.fetch()
        await route.fulfill({response,body:(await response.text()).replace(from,to)})
      })
      await patch('**/game.js','matchTeams(pick,pool)',
        '[[105,110,118,129,153],[123,152,174,184,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
      await patch('**/field.js','renderer.render(scene,camera)',
        'window.ready=game.heroes.slice(0,6).every((u,i)=>models.get(u)?.clips?.[["Run_rest","Run_Rest","Run_3","Run2","Rest","Rest"][i]]);window.clips=game.heroes.map(u=>models.get(u)?.last);renderer.render(scene,camera)')
      await patch('**/client.js','renderer.render(scene,camera)',
        "window.stagePose=preview?'preview':pose?.name;renderer.render(scene,camera)")
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      if(width!==740){
        const hero=hasTouch?'Gao Changgong':'Lu Bu'
        await press('.roster button:has-text("'+hero+'")')
        await p.waitForFunction(()=>window.stagePose==='Rest',null,{timeout:20000})
        await press('.skills button:first-child')
        await p.waitForFunction(()=>window.stagePose==='preview')
      }
      await press('.roster button:has-text("Lian Po")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10
          this.input.camera={x:50,y:50}
          const h=this.heroes
          h.forEach((u,i)=>{
            Object.assign(u,{x:i<5?48:52,y:44+3*(i%5),exposed:20,ranks:[1,1,1]})
            u.moving=i<5
            u.rush=u.fadeSpeed=15
          })
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.ready&&clips[3]==='Run2'&&clips[4]==='Run2')
      await p.evaluate(()=>{
        game.time=11
        game.heroes[4].moving=false
      })
      await p.waitForFunction(()=>clips[4]==='Idle')
      await p.evaluate(()=>{
        game.time=15.9
        game.heroes[0].runDistance=4.8*game.heroes[0].hero.move/100
      })
      await p.waitForFunction(()=>clips[0]==='Run_rest'&&clips[1]==='Run'&&clips[2]==='Run_1'&&clips[3]==='Run'&&clips[4]==='Rest'&&clips[5]==='Rest')
      // Allow Garuda's takeoff to finish before counting five full cycles.
      await p.evaluate(()=>game.time=17.85)
      await p.waitForFunction(()=>clips[1]==='Run_Rest')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/travel'+width+'.jpg'})
      await p.evaluate(()=>{
        game.time+=.05
        game.heroes[1].moving=false
        game.heroes[2].stun=game.time+.08
        game.heroes[4].busy=game.time+.08
        game.heroes[4].action='Atk1'
      })
      await p.waitForFunction(()=>clips[1]==='Run_Stop'&&clips[2]==='Stun'&&clips[4]==='Atk1')
      await p.evaluate(()=>game.time=18)
      await p.waitForFunction(()=>clips[2]==='Run')
      await p.evaluate(()=>game.time=23)
      await p.waitForFunction(()=>clips[2]==='Run_1')
      await p.evaluate(()=>game.time=29)
      await p.waitForFunction(()=>clips[2]==='Run_2')
      await p.evaluate(()=>game.time=38)
      await p.waitForFunction(()=>clips[2]==='Run_3')
      assert.deepEqual(errors,[])
      console.log(width,height,'Travel, rest, speed boosts and interruptions rendered')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
