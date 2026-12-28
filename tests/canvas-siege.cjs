const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[],files=[],held=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{const f=r.url().split('/').at(-1);if(/^(tower1|archer1|warrior0|169-atk|167-atk)/.test(f))files.push(f)})
  let release,showTower
  const towerFile=new Promise(done=>showTower=done)
  const gate=new Promise(done=>release=done)
  try{
    // Two delayed combat files should leave room for the first wave
    // even when the structure itself is waiting for a download.
    await p.route('**/assets/tower1.bin',async r=>{
      await towerFile
      await r.continue()
    })
    await p.route(/\/(169-atk2|167-atk4_2)\.json$/,async r=>{
      held.push(r.request().url().split('/').at(-1))
      await gate
      await r.continue()
    })
    await p.route('**/field.js',async r=>{
      const response=await r.fetch()
      const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`$&
        window.scene={models,arrivals,pickEnemy,enemyContact,drawn:flat.actors.drawn}
        window.icons=[]`).replace('placeUnitBars(otherBars,occupied,w,h)',`$&
        if(window.siege){
          const b=otherBars.find(b=>b.u===siege[1])
          const hero=sorted.find(b=>b.u===duel[1])
          const tower=otherBars.find(b=>b.u===siege[0])
          window.clearFill=b?.finish&&b.bounds.bottom<hero.bounds.top&&b.bounds.top>tower.core.bottom
          window.soldierBar=b&&{x:b.x,y:b.y+b.h/2}
        }`)
      await r.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    for(const sel of ['#solo','.roster button:has-text("Hou Yi")','#practice','.opponents [value="167"]'])await p.tap(sel)
    await p.evaluate(async()=>{
      const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
      proto.drawImage=function(img,...args){
        if(window.icons&&img.src?.endsWith('/notify-tower-red.png')){
          const [x,y,w,h]=args
          icons.push({x:x+w/2,y:y+h/2,w})
        }
        return draw.call(this,img,...args)
      }
      const {Match}=await import('./game.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(dt){
        if(window.playing)return tick.call(this,dt)
        if(window.duel)return
        this.time=60
        this.wave=Infinity
        this.settings.advanced=true
        this.settings.autoAttack=false
        this.bot=this.defend=()=>{}
        const hero=this.player,enemy=this.heroes[1]
        const tower=this.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
        Object.assign(hero,{x:25,y:75})
        Object.assign(enemy,{x:29,y:77,revealed:90})
        window.duel=[hero,enemy]
        window.deploy=()=>{
          this.time=61
          const {x,y}=tower
          Object.assign(hero,{x:x-5,y:y+1})
          Object.assign(enemy,{x:x-1,y:y+3})
          const soldier=Object.assign(this.add(1,'minion',{x:x-1,y:y+1},600,1,1),{hp:40,skin:'archer1',lane:2,speed:0,reward:{gold:49,xp:40}})
          const ally=Object.assign(this.add(0,'minion',{x:x-3,y:y-1},4000,1,1),{skin:'warrior0',lane:2,speed:0})
          tower.focus=ally
          this.input.camera={x:x-2,y:y+1}
          window.siege=[tower,soldier,ally]
        }
      }
    })
    await p.tap('.practicePicker .gold')
    await p.waitForFunction(()=>window.duel&&window.scene&&duel.every(u=>scene.drawn.has(u)))
    const rigs=await p.evaluateHandle(()=>duel.map(u=>scene.arrivals.get(u)))
    await p.evaluate(()=>deploy())
    await p.waitForFunction(()=>siege.slice(1).every(u=>scene.drawn.has(u))&&
      icons.some(i=>scene.pickEnemy(i.x,i.y)===siege[0]))
    const marker=await p.evaluate(()=>icons.find(i=>scene.pickEnemy(i.x,i.y)===siege[0]))
    assert.ok(marker.w>=22&&marker.w<=56,marker.w)
    const contact=()=>p.evaluate(({x,y})=>scene.enemyContact(x,y)?.target===siege[0],marker)
    assert.ok(await contact())
    assert.ok(await p.evaluate(()=>clearFill&&scene.pickEnemy(soldierBar.x,soldierBar.y)===siege[1]))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/siege-icon-'+width+'.png'})
    showTower()
    await p.waitForFunction(()=>siege.every(u=>scene.drawn.has(u)))
    assert.ok(await contact())
    assert.ok(await p.evaluate(()=>clearFill&&scene.pickEnemy(soldierBar.x,soldierBar.y)===siege[1]))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/siege-'+width+'.png'})
    assert.ok(await p.evaluate(bodies=>duel.every((u,i)=>bodies[i]&&scene.arrivals.get(u)===bodies[i])&&siege.every(u=>scene.drawn.has(u)),rigs))
    assert.equal(held.length,2)
    await p.evaluate(()=>{window.playing=true})
    await p.tap('#attackTower')
    await p.waitForFunction(()=>duel[0].lastStrike?.target===siege[0])
    await p.evaluate(()=>{window.playing=false})
    release()
    await p.waitForFunction(()=>duel.every(u=>scene.models.get(u)?.clips.Atk1))
    assert.ok(await p.evaluate(bodies=>duel.every((u,i)=>scene.models.get(u)===bodies[i]&&!scene.arrivals.has(u))&&siege.every(u=>scene.drawn.has(u)),rigs))
    for(const file of ['tower1.bin','archer1.json','warrior0.json',...held])
      assert.equal(files.filter(f=>f===file).length,1,file)
    assert.deepEqual(errors,[])
    console.log(width,height,'tower pick, wave and structure loading, delayed hero combat clips passed')
  }finally{showTower();release();await p.close()}
}
;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{for(const size of [[320,568],[740,320]])await check(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
