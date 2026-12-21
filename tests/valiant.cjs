const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true],[844,390,'eco',true]]){
      const touch=width<1000,errors=[],files=new Set()
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(9500)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        files.add(r.url().split('/').at(-1))
        if(r.status()>=400)errors.push(r.url())
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=label=>process.env.BOW_CAPTURE&&p.screenshot({path:process.env.BOW_CAPTURE+'charge-'+width+'-'+label+'.jpg'})
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}
        }
        window.names=scene=>scene.children.filter(o=>o.visible&&
          /^(valiant-|swing-arthur|hit-contact-(sword|valiant))/.test(o.name)).map(o=>o.name).sort()
      },{quality,flat})
      for(const file of ['field','client'])await p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        const source=await response.text()
        const body=file==='client'?source
          .replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`renderer.render(scene,camera)
            if(model.showSkill)window.current={slot:skillSlot,index:attacking?attackIndex:null,t,sampleTime,fx:names(model)}`)
          :source.replace('    poseActors(t,visible)','    poseActors(t,visible);window.frame={flat:!!flat,skillScene,fx,reduced}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(width===740?'#heroes':'#play')
      await p.waitForFunction(()=>window.current)
      const charge=async()=>{
        if(touch)await press('.skills button[title="Valiant Charge"]')
        else await p.keyboard.press('q')
        await p.waitForSelector('.staffPrompt[data-form=charge]')
        assert.equal(await p.getAttribute('.stage','aria-label'),'Preview Valiant Charge attack')
      }
      const attack=async i=>{
        await p.evaluate(()=>window.sample=.36)
        if(touch)await press('.stage canvas')
        else await p.keyboard.press('Space')
        await p.waitForFunction(i=>current.index===i&&current.t===sample,i)
        assert.equal(await p.locator('.staffPrompt').count(),0)
        return p.evaluate(()=>current.fx)
      }
      const layer=quality==='eco'?'valiant-glow':'valiant-ring'
      const expected=['hit-contact-valiant','valiant-blade',layer]
      await charge()
      await capture('ready')
      assert.deepEqual(await attack(0),expected)
      await capture('strike')
      assert.ok(files.has(layer+'.png'))
      assert.ok(!files.has((quality==='eco'?'valiant-ring':'valiant-glow')+'.png'))
      const sample=async t=>{
        await p.evaluate(t=>window.sample=t,t)
        await p.waitForFunction(()=>current.t===sample)
        return p.evaluate(()=>current.fx)
      }
      assert.deepEqual(await sample(.179),[])
      assert.deepEqual(await sample(.21),['valiant-blade'])
      assert.deepEqual(await sample(.25),['valiant-blade',layer])
      assert.deepEqual(await sample(.3),expected)
      assert.ok(Math.abs(await p.evaluate(()=>current.sampleTime)-10/30)<1e-8)
      assert.deepEqual(await sample(.42),['hit-contact-valiant',layer])
      assert.deepEqual(await sample(.7),[])
      assert.deepEqual(await attack(1),['hit-contact-sword','swing-arthur'])
      if(width===1280){
        await charge()
        await p.waitForSelector('.staffPrompt',{state:'detached'})
        assert.deepEqual(await attack(0),['hit-contact-sword','swing-arthur'])
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame,finishRecording}=await import('./map-recording.js')
        const {replayStage}=await import('./replay-stage.js')
        const g=new Match(heroes[0],{},null,heroes)
        g.time=30;g.wave=Infinity;g.bot=g.defend=()=>{}
        Object.assign(g.player,{x:50,y:50,ranks:[1,1,1],level:4,spawnedAt:0})
        Object.assign(g.heroes[5],{x:56,y:50,spawnedAt:0,shield:0,hp:5000,max:5000})
        beginRecording(g)
        if(!g.cast(g.player,0))throw Error('Cast failed')
        for(let i=0;i<44;i++){
          if(i===10)g.attack(g.player,g.heroes[5])
          g.tick(1/30)
          captureFrame(g)
          window.hit??=g.fx.find(f=>f.contact==='valiant')?.start
        }
        if(!window.hit||Math.abs(hit-30-10/30-.3)>1e-6)throw Error('Unexpected charged hit at '+window.hit)
        const root=document.createElement('div')
        root.className='trackField'
        root.style.cssText='position:fixed;inset:0;z-index:10000;width:100%;height:100%'
        document.body.append(root)
        window.stage=await replayStage(root,g,structuredClone(finishRecording(g).field),()=>{})
      })
      await p.waitForFunction(()=>{
        stage.draw(hit,0)
        return frame.fx.arthur&&frame.fx.contacts
      })
      assert.equal(await p.evaluate(()=>frame.flat),flat)
      const seek=offset=>p.evaluate(offset=>{
        stage.draw(hit+offset,0)
        return names(frame.skillScene)
      },offset)
      assert.deepEqual(await seek(0),expected)
      await capture('replay')
      assert.deepEqual(await seek(.45),[])
      assert.deepEqual(await seek(-.18),[])
      assert.deepEqual(await seek(0),expected)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>frame.reduced.matches)
      assert.deepEqual(await seek(.01),['hit-contact-valiant'])
      await p.evaluate(()=>stage.dispose())
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,flat?'Canvas':'WebGL','Valiant Charge preview, consumption, replay and reduced motion passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
