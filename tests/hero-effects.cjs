const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas,quality] of [[1280,720,false,'high'],[844,390,false,'standard'],
      [390,844,true,'standard'],[740,320,true,'eco']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(20000)
      await p.addInitScript(({canvas,quality})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
      },{canvas,quality})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    if(flat&&adaptive&&ending==null)adaptive.painted()',`
          window.rendered=t
          window.reducedMotion=reduced.matches
          window.rig=models.get(window.victim)
          window.layer=name=>scene.getObjectByName(name)
          window.drawn=name=>!!window.layer(name)?.visible
          if(flat&&adaptive&&ending==null)adaptive.painted()`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.click('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=42
          window.runner=this.player
          window.victim=this.heroes[5]
          Object.assign(runner,{x:48,y:50,moving:true,runDistance:0,face:{x:1,y:0}})
          Object.assign(victim,{x:51,y:50,hp:180,face:{x:-1,y:0}})
        }
      })
      await p.click('.confirm button')
      await p.waitForFunction(()=>window.rig?.clips?.Dead&&rig.visible&&layer('siwang_tongyong'))
      const low=quality==='eco'
      if(!low)await p.waitForFunction(()=>layer('FootDust')&&layer('glow_baodian'))
      assert.equal(await p.evaluate(()=>!!layer('FootWake')),canvas&&!low)
      const step=async t=>{
        await p.evaluate(t=>game.time=t,t)
        await p.waitForFunction(t=>rendered===t,t)
      }
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/hero-'+name+'-'+width+'.jpg',quality:94})
      }
      for(let i=1;i<=2;i++){
        await p.evaluate(i=>{runner.x=48+i*.36;runner.runDistance=i*.36;game.time=42+i*.1},i)
        await p.waitForFunction(()=>rendered===game.time)
      }
      assert.equal(await p.evaluate(()=>drawn('FootDust')),!low)
      await capture('steps')
      await step(43)
      assert.ok(await p.evaluate(()=>!drawn('FootDust')))
      await p.evaluate(()=>{runner.moving=false;game.hurt(runner,victim,1000)})
      await step(43.065)
      assert.ok(await p.evaluate(()=>!victim.hp&&drawn('siwang_tongyong')&&rig.visible))
      assert.equal(await p.evaluate(()=>drawn('glow_baodian')),!low)
      await p.waitForFunction(()=>drawn('ms_CPgt_mh_051'))
      await capture('defeat')
      await step(43.24)
      assert.ok(await p.evaluate(()=>drawn('siwang_tongyong')&&!drawn('glow_baodian')))
      await step(43.5)
      assert.ok(await p.evaluate(()=>!drawn('siwang_tongyong')))
      assert.ok(await p.evaluate(()=>drawn('ms_CPgt_mh_051')))
      await capture('ribbons')
      await step(44.2)
      assert.ok(await p.evaluate(()=>!drawn('ms_CPgt_mh_051')))
      const end=await p.evaluate(()=>43+(rig.clips.Dead.rows.length-1)/rig.clips.Dead.rate)
      await step(end+.2)
      assert.ok(await p.evaluate(()=>rig.visible&&rig.fadeOpacity>.4&&rig.fadeOpacity<.5))
      await step(end+.4)
      assert.ok(await p.evaluate(()=>!rig.visible))
      await step(43.1)
      assert.ok(await p.evaluate(()=>rig.visible&&rig.fadeOpacity===1&&drawn('siwang_tongyong')))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>reducedMotion&&!drawn('siwang_tongyong')&&!drawn('glow_baodian'))
      await step(end+.2)
      assert.ok(await p.evaluate(()=>rig.visible&&rig.fadeOpacity===1))
      assert.deepEqual(errors,[])
      console.log(width,height,quality,canvas?'Canvas':'WebGL','steps, defeat, fade, rewind and reduction passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
