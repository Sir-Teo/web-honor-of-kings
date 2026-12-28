const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
async function check(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:width===740?'reduce':'no-preference'})
  const errors=[],files=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{const f=r.url().split('/').at(-1);if(/^(warrior|archer|wizard)\d/.test(f))files.push(f)})
  let release
  const stalled=new Promise(done=>release=done)
  try{
    await p.route(/\/(warrior0-dead|archer1-atk1|wizard0-stun)\.json$/,async r=>{
      await stalled
      await r.continue()
    })
    await p.route('**/assets/wizard1-hit.json',r=>files.filter(f=>f==='wizard1-hit.json').length===1?r.abort():r.continue())
    await p.route('**/field.js',async r=>{
      const response=await r.fetch()
      const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`$&
        window.scene={game,models,pools,t,loading,drawn:flat.actors.drawn}
        if(window.wave&&!window.firstFrame)window.firstFrame=window.wave.map(u=>flat.actors.drawn.has(u)?models.get(u)?.last:null)`)
      await r.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.frozen)return
        window.frozen=true
        this.time=1
        this.input.camera={x:50,y:50}
        Object.assign(this.player,{x:49,y:51})
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.scene?.t===1&&scene.drawn.has(scene.game.player))
    assert.equal(files.length,0)
    await p.evaluate(()=>scene.game.time=2)
    await p.waitForFunction(()=>Object.keys(scene.pools).length===6)
    // Neither color needs attacks or reactions before first sight.
    assert.equal(files.length,24)
    assert.ok(files.every(f=>/^(warrior|archer|wizard)[01](?:-body\.png|(?:-idle|-run)?\.json)$/.test(f)))
    await p.evaluate(()=>{
      const g=scene.game
      g.time=g.wave;g.spawnWave()
      // Deploy the real opening formation and bring both teams inside
      // the phone camera before it paints a single frame of the wave.
      window.wave=g.units.filter(u=>u.skin)
      for(const team of [0,1]){
        wave.filter(u=>u.team===team).forEach((m,i)=>Object.assign(m,{
          x:50+(team?1:-1)*(2+Math.floor(i/3)*2),y:47+(i%3)*2,
          moving:true,revealed:20,face:{x:team?-1:1,y:0},runDistance:1.5
        }))
      }
    })
    await p.waitForFunction(()=>!!window.firstFrame)
    const initial=await p.evaluate(()=>firstFrame)
    console.log('first draw',width,initial.filter(Boolean).length,'/',initial.length)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/canvas-wave-'+width+'.png'})
    assert.deepEqual(initial,Array(20).fill('Run'))
    await p.waitForFunction(()=>['wizard0','wizard1'].every(s=>scene.models.get(wave.find(u=>u.skin===s)).clips.Hit))
    const warrior=await p.evaluateHandle(()=>scene.models.get(wave.find(u=>u.skin==='warrior0')))
    const archer=await p.evaluateHandle(()=>{
      const a=wave.find(u=>u.skin==='archer1'),m=scene.models.get(a)
      Object.assign(a,{moving:false,attackAt:10,next:11,swing:0})
      const [w,other]=wave.filter(u=>u.skin==='wizard0')
      w.stun=11
      // A different soldier takes a hit before its stun track arrives.
      Object.assign(other,{recoilAt:10,recoilPower:1})
      const soldier=wave.find(u=>u.skin==='warrior0')
      soldier.hp=0
      soldier.defeat={at:10,visible:true}
      scene.game.time=10.1
      return m
    })
    await p.waitForFunction(()=>scene.t===10.1)
    assert.deepEqual(await p.evaluate(m=>[m.last,scene.models.get(wave.find(u=>u.skin==='wizard0')).last,scene.models.has(wave.find(u=>!u.hp))],archer),['Idle','Idle',false])
    await p.evaluate(()=>{
      const u=wave.find(u=>!u.hp)
      u.hp=u.max
      u.moving=true
      scene.game.time=10.2
    })
    await p.waitForFunction(()=>scene.t===10.2)
    assert.ok(await p.evaluate(m=>scene.models.get(wave.find(u=>u.skin==='warrior0'))===m&&m.last==='Run',warrior))
    release()
    await p.waitForFunction(()=>scene.models.get(wave.find(u=>u.skin==='wizard0')).last==='Stun'&&scene.models.get(wave.find(u=>u.skin==='archer1')).last==='Atk1')
    assert.ok(await p.evaluate(m=>scene.models.get(wave.find(u=>u.skin==='archer1'))===m,archer))
    assert.equal(files.filter(f=>f==='wizard1-hit.json').length,2)
    assert.equal(new Set(files).size,files.length-1)
    assert.deepEqual(errors,[])
    console.log('delayed tracks, pool reuse, retry and promotion OK')
  }finally{release();await p.close()}
}
;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{for(const size of [[740,320],[390,844]])await check(browser,...size)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
