const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,canvas] of [[1280,720,'high',false],[740,320,'eco',false],[360,780,'standard',true],[640,320,'standard',true]]){
      const reduced=width===640,hasTouch=width<1000,low=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?"reduce":"no-preference"})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12500)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const capture=async key=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'song-'+key+width+'.jpg'})
      }
      await p.addInitScript(({quality,canvas})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(canvas){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
      },{quality,canvas})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('model.hymnAge=(now-model.hymnAt)/1000','model.hymnAge=window.sample??(now-model.hymnAt)/1000')
          .replace('renderer.render(scene,camera)','renderer.render(scene,camera);window.previewState={model,camera,t,sampleTime,progress,casting:!!preview}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Cai Yan")')
      await p.waitForFunction(()=>window.previewState?.model?.showSkill)
      const trail='caiwenji_attack01_spell02 trail',opening='xuanzeyuanhuan_van_06'
      const ward=low?'yuanxuanze_van_01':'other_bo_06'
      const active=name=>p.evaluate(name=>!!previewState.model.children.find(m=>m.name===name&&m.visible),name)
      await p.evaluate(()=>window.sample=.1)
      await press('.skills .passive')
      await p.waitForFunction(()=>previewState.model.children.filter(o=>o.visible&&o.name==='caiwenji_buff_01').length===3)
      await capture('passive')
      await p.evaluate(()=>window.sample=2)
      await p.waitForFunction(()=>previewState.t===2)
      assert.equal(await active('caiwenji_buff_01'),false)
      await p.evaluate(()=>{previewState.model.hymnAt=null;window.sample=.45})
      await press('.skills button:nth-child(1)')
      await p.waitForFunction(()=>previewState.model.getObjectByName('xuanzeyuanhuan_van_01')?.visible)
      assert.equal(await active(opening),!reduced)
      await p.evaluate(()=>window.sample=1.25)
      await p.waitForFunction(()=>previewState.t===1.25)
      assert.equal(await active(opening),false)
      assert.equal(await active('yuanhuan_ryan_0017'),!low)
      assert.ok(await p.evaluate(()=>Math.abs(previewState.sampleTime-(150/30)*1.25/3)<.001))
      await capture('hymn')
      await p.evaluate(()=>window.sample=3.01)
      await p.waitForFunction(()=>!previewState.casting)
      assert.equal(await active('xuanzeyuanhuan_van_01'),false)
      await p.evaluate(()=>window.sample=5/30)
      await press('.skills button:nth-child(2)')
      await p.waitForFunction(()=>previewState.casting&&previewState.t===5/30)
      assert.ok(!await active('caiwenji_attack01_spell02'))
      await p.evaluate(()=>window.sample=6/30)
      await p.waitForFunction(()=>previewState.model.getObjectByName('caiwenji_attack01_spell02')?.visible)
      const gap=await p.evaluate(()=>{
        const model=previewState.model,head=model.getObjectByName('caiwenji_attack01_spell02')
        const palm=side=>model.worldToLocal(model.getObjectByName('Bip001 '+side+' Hand').getWorldPosition(head.position.clone()))
        return palm('L').lerp(palm('R'),.5).distanceTo(head.position)
      })
      assert.ok(gap<.001,'Cai Yan preview release gap '+gap)
      await capture('release')
      await p.evaluate(()=>window.sample=.71)
      await p.waitForFunction(()=>previewState.t===.71)
      assert.equal(await active(trail),!low&&!reduced)
      assert.equal(await active('Yuanhuan_DF_01'),!low)
      await capture('chain')
      await p.evaluate(()=>window.sample=1.9)
      await p.waitForFunction(()=>previewState.t===1.9)
      assert.equal(await active('caiwenji_attack01_spell02'),false)
      assert.equal(await active('caiwenji_hurt01_spell02'),true)
      await p.evaluate(()=>window.sample=2.7)
      await p.waitForFunction(()=>previewState.t===2.7)
      assert.equal(await active('Yuanhuan_DF_01'),false)
      await p.evaluate(()=>window.sample=1.15)
      await press('.skills button:nth-child(3)')
      await p.waitForFunction(k=>previewState.model.getObjectByName(k)?.visible,ward)
      await capture('tune')
      await p.evaluate(async()=>{
        window.sample=undefined
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          if(objects.some(o=>o.name==='caiwenji_attack01_spell02')){
            window.stage=this
            window.shown=name=>stage.children.find(o=>o.name===name&&o.visible)
          }
          return add.apply(this,objects)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.time=30;g.wave=Infinity
          g.bot=g.defend=()=>{}
          window.me=Object.assign(g.player,{x:45,y:50,ranks:[2,1,1],level:6,magic:100})
          window.a=Object.assign(g.heroes[1],{x:47,y:53,hp:200,max:5000})
          window.b=Object.assign(g.heroes[2],{x:42,y:52,hp:1100,max:5000})
          Object.assign(g.heroes[5],{x:52,y:50,revealed:50,hp:8000,max:8000})
          Object.assign(g.heroes[6],{x:52,y:55,revealed:50,hp:8000,max:8000})
          window.step=dt=>tick.call(g,dt)
          g.cast(me,0);g.cast(me,2);g.cast(me,1,{x:1,y:0})
          step(.2)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.shown?.('caiwenji_attack01_spell02'))
      const origin=await p.evaluate(()=>shown('caiwenji_attack01_spell02').position.toArray())
      assert.ok(Math.hypot(origin[0]-46.33529,origin[1]-2.25508,origin[2]-49.99273)<.001,origin.join(','))
      await p.evaluate(()=>{step(.05);step(.1)})
      await p.waitForFunction(n=>shown(n)?.position.x===a.x,ward)
      assert.equal(await p.evaluate(k=>!!shown(k),trail),!low&&!reduced)
      await p.evaluate(()=>{step(.12);step(.11)})
      await p.waitForFunction(()=>shown('caiwenji_hurt01_spell02'))
      assert.equal(await p.evaluate(()=>!!shown('Yuanhuan_DF_01')),false)
      await p.evaluate(()=>step(.05))
      if(!low)await p.waitForFunction(()=>shown('Yuanhuan_DF_01'))
      assert.equal(await p.evaluate(()=>!!shown('Yuanhuan_DF_01')),!low)
      await capture('impact')
      await p.evaluate(()=>{a.x+=15;step(.3);step(.16);step(.11)})
      await p.waitForFunction(n=>shown(n)?.position.x===b.x,ward)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      assert.match(stats,/3 × 92 HP/)
      assert.match(stats,/7 × 135 HP/)
      assert.ok(stats.includes(await p.evaluate(()=>b.hero.name+' · +230 both defenses')),stats)
      await capture('stats')
      await press('#resume')
      await p.evaluate(()=>{for(let i=0;i<60;i++)step(.1)})
      await p.waitForFunction(k=>!shown(k)&&!shown('caiwenji_attack01_spell02')&&!shown('Yuanhuan_DF_01'),trail)
      await p.evaluate(()=>{g.hurt(g.heroes[5],me,900,false,true);step(.1)})
      await p.waitForFunction(()=>stage.children.filter(o=>o.visible&&o.name==='caiwenji_buff_01').length===3)
      const points=()=>p.evaluate(()=>stage.children.filter(o=>o.visible&&o.name==='caiwenji_buff_01')
        .map(o=>[...o.position.toArray(),o.material.opacity,o.scale.x]))
      const lit=await points()
      assert.ok(lit.flat().every(Number.isFinite))
      await p.evaluate(()=>step(.1))
      await p.waitForFunction(()=>document.querySelector('[data-effect=hymn]'))
      assert.equal(JSON.stringify(lit)===JSON.stringify(await points()),reduced)
      await p.evaluate(()=>{for(let i=0;i<19;i++)step(.1)})
      await p.waitForFunction(()=>!shown('caiwenji_buff_01'))
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,canvas?'Canvas':'WebGL','hymn, bounces, protection transfer and stats passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
