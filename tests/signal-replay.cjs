const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(flat=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        window.calls=[]
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          const type=img.src?.match(/signal-(\w+)\.png$/)?.[1]
          if(type&&this.canvas.closest('.trackStage')&&!this.canvas.hidden)
            calls.push([type,this.canvas.dataset.layer||'map',...args])
          return draw.call(this,img,...args)
        }
      },flat)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.signal(','window.actor=models.get(player);radar.signal(')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const {sendSignal,trackCall}=await import('./signals.js')
        const g=new Match(heroes.find(h=>h.id===117))
        Object.assign(g.player,{x:45,y:55})
        beginRecording(g)
        for(let i=1;i<=300;i++){
          g.time=i/30
          if(i===30)sendSignal(g,'protect',g.player)
          if(i===60)sendSignal(g,'missing',{x:41,y:54})
          if(i===90)g.player.hp=g.player.max*.2
          if(i>=90&&i<120)g.player.x+=.1
          if(i===252){
            g.spawnWave()
            const wave=g.units.find(m=>m.kind==='minion'&&m.lane===0&&m.team===1)
            Object.assign(wave,{x:59,y:55})
            Object.assign(g.heroes[1],{x:60,y:55})
            if(!sendSignal(g,'holdWave',wave))throw Error('Missing wave request')
          }
          if(i===282)g.player.x=51
          trackCall(g)
          captureFrame(g)
        }
        g.winner=0
        recordMatch(g)
      })
      await p.waitForTimeout(240)
      await p.reload()
      await p.tap('#history')
      await p.tap('.matchRow')
      await p.tap('[data-panel="5"]')
      const slider=p.locator('.trackTools input'),jump=p.locator('.trackTools select:last-child')
      const seek=t=>slider.evaluate((el,t)=>{
        window.calls=[]
        el.value=t
        el.dispatchEvent(new Event('input'))
        return calls
      },t)
      const labels=async t=>(await seek(t)).map(([type,layer])=>type+'-'+layer)
      await jump.locator('option').nth(2).waitFor({state:'attached'})
      assert.match(await jump.innerText(),/Team · Protect/)
      await jump.selectOption({index:2})
      assert.equal(+await slider.inputValue(),2)
      assert.equal(await p.locator('.trackPlay').innerText(),'Play')
      assert.match(await jump.innerText(),/Wait for me · Clash Lane/)
      assert.deepEqual(await labels(9),['coming-map'])
      assert.deepEqual(await labels(9.5),[])
      const marked=await seek(3.25)
      assert.deepEqual(marked.map(([type])=>type),['wounded','missing'])
      assert.ok(marked[0][2]>(await seek(3))[0][2])
      assert.deepEqual(await labels(8),[])
      assert.deepEqual(await labels(5),['wounded-map'])
      assert.deepEqual(await labels(.9),[])
      assert.deepEqual(await seek(3.25),marked)
      const shot=name=>process.env.BOW_CAPTURE&&p.screenshot({path:process.env.BOW_CAPTURE+name+Number(flat)+'.jpg'})
      await shot('signals-map')
      await p.tap('.trackView')
      await p.waitForSelector('.trackView[aria-pressed=true]')
      await p.waitForFunction(reduced=>window.actor&&(reduced||actor.clips.FollowMe)&&calls.some(c=>c[1]==='overlay'),flat)
      const both=await seek(3.25)
      assert.deepEqual(both.map(c=>c.slice(0,2)),[['wounded','overlay'],['missing','overlay']])
      await shot('signals-field')
      assert.deepEqual(await labels(9),['coming-overlay'])
      assert.deepEqual(await labels(9.5),[])
      assert.deepEqual(await labels(8),[])
      assert.deepEqual(await labels(1.5),['gather-overlay'])
      assert.equal(await p.evaluate(()=>actor.last),flat?'Idle':'FollowMe')
      assert.deepEqual(await seek(3.25),both)
      await p.tap('.trackView')
      assert.deepEqual(await seek(3.25),marked)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
