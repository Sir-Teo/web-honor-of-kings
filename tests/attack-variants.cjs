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
      // Put all eight rigs in view together. The live draft only allows two clash laners.
      const patch=async(url,from,to)=>p.route(url,async route=>{
        const response=await route.fetch()
        await route.fulfill({response,body:(await response.text()).replace(from,to)})
      })
      await patch('**/game.js','matchTeams(pick,pool)',
        '[[105,117,123,193,166],[118,152,174,184,142]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
      await patch('**/field.js','renderer.render(scene,camera)',
        'window.clips=game.heroes.map(u=>models.get(u)?.last);renderer.render(scene,camera)')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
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
            if([1,2,3,5,8].includes(i))u.bonus.crit=100
          })
          h[0].ranks[0]=0
          h[6].hits=2
          h[7].nextBolt=15
          this.attack(h[0],h[9])
          window.again=()=>{
            this.time+=1
            this.attack(h[0],h[9])
            this.time+=.1
          }
          again()
          for(const i of [1,2,3,5,6,7,8])this.attack(h[i],h[i<5?9:4])
          this.time+=.1
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.clips?.[0]==='Atk2')
      const clips=await p.evaluate(()=>clips)
      assert.equal(clips[6],'Atk3')
      for(const i of [1,2,3,5,7,8])assert.equal(clips[i],'Atk4','slot '+i)
      await p.evaluate(()=>{
        const h=game.heroes
        h[3].armorUntil=20
        again()
        game.attack(h[3],h[9])
      })
      await p.waitForFunction(()=>clips[0]==='Atk3'&&clips[3]==='Atk4_Suit')
      await p.evaluate(()=>{
        const u=game.player
        u.ranks[0]=1;u.ramHits=2;u.bonus.crit=100
        again()
      })
      await p.waitForFunction(()=>clips[0]==='Atk_Suit')
      assert.deepEqual(errors,[])
      console.log(width,height,'All eleven attack variants rendered')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
