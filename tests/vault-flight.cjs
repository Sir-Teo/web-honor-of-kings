const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const [width,height]=webgl?[844,390]:[740,320]
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
      reducedMotion:webgl?'no-preference':'reduce'})
    p.setDefaultTimeout(webgl?55000:18000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/game.js',async route=>{
      const response=await route.fetch()
      const teams=[[174,110,112,166,118],[167,152,153,105,142]]
      const body=(await response.text()).replace('matchTeams(pick,pool)',
        JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
      await route.fulfill({response,body})
    })
    await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({leadAim:false,holdSkillInfo:false,autoAttack:false})))
    // Capture the final projected bounds after the camera and HUD settle.
    await p.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('placeUnitBars(otherBars,occupied,w,h)',
        '$&;window.bars=otherBars')
      await route.fulfill({response,body})
    })
    await require('./flight-fixture.js').serveFlightFixture(p)
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Consort Yu")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js'),tick=Match.prototype.tick
      const {lateFlight}=await import('./flight-fixture.js')
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.time=20
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        const u=g.player,v=window.rider=g.heroes[5]
        Object.assign(u,{x:44,y:50,level:4,ranks:[1,1,1]})
        u.bonus.speed=200
        window.step=n=>{while(n-->0)tick.call(g,1/30)}
        window.place=(d,wait=0,immune=false)=>{
          Object.assign(v,{x:u.x+d,y:u.y,hp:5000,max:5000,revealed:40,recall:g.time+5,indomitable:immune?30:0})
          u.shotReady=g.time+wait/30
          lateFlight(v,g.time,9)
        }
        place(6.5)
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.rider&&document.querySelector('#score time'))
    async function towerBounds(extra){
      const {bounds,obstacles}=await p.evaluate(async extra=>{
        // Allow the renderer to measure an inserted or removed alert.
        for(let i=0;i<2;i++)await new Promise(requestAnimationFrame)
        const bar=window.bars.find(b=>b.bounds&&b.u.team===1&&b.u.kind==='tower'&&
          b.baseY>0&&b.baseY<innerHeight/2&&b.x>innerWidth/2&&b.x<innerWidth)
        const controls=['#score',extra].filter(Boolean).map(id=>document.querySelector(id).getBoundingClientRect().toJSON())
        return {bounds:bar.bounds,obstacles:[bar.core,...controls]}
      },extra)
      assert.ok(bounds.top>=0&&bounds.right<=width&&bounds.bottom<=height&&bounds.left>=0)
      for(const box of obstacles){
        assert.ok(box.right>box.left)
        assert.ok(bounds.right<=box.left||bounds.left>=box.right||bounds.top>=box.bottom||bounds.bottom<=box.top)
      }
      return bounds
    }
    const idle=await towerBounds()
    for(const on of [true,false]){
      await p.evaluate(on=>{
        game.defenses.find(d=>!d.team&&d.tier===3).underAttackUntil=on?game.time+3:0
        game.time+=.1
      },on)
      await p.waitForFunction(on=>!!document.querySelector('#announcement .teamAlert')===on,on)
      const bounds=await towerBounds(on?'#announcement':null)
      if(!on)assert.deepEqual(bounds,idle)
    }
    const spell=p.locator('.spell.s2'),caption=p.locator('#status>span')
    const tap=await require('./skill-gesture.cjs')(p,spell,true)
    await tap.down()
    await tap.move(35,0)
    for(const [name,d,wait,immune,expected] of [
      ['lock',6.5,0,false,'Lock breaks before contact'],
      ['queue',6.5,6,false,'Out of range at release'],
      ['clear',3,0,true,'No bolts before landing'],
      ['catch',3,0,false,'6 bolts · ']
    ]){
      await p.evaluate(([d,w,i])=>place(d,w,i),[d,wait,immune])
      await p.waitForFunction(text=>document.querySelector('.spell.s2')?.getAttribute('aria-description')?.includes(text),expected)
      console.log(name,await caption.innerText())
      if(process.env.CAPTURE)await p.screenshot({path:'.work/vault-flight-'+name+'-'+width+'.jpg'})
    }
    const drag=await towerBounds('#cancelCast')
    if(width===740)assert.deepEqual(drag,idle)
    const hp=Number((await caption.innerText()).match(/(\d+) HP/)[1])
    await tap.up()
    await p.evaluate(()=>step(60))
    assert.equal(await p.evaluate(()=>Math.ceil(rider.hp)),hp)
    console.log('remaining',hp)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
