const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const bar=require('../web/assets/bars.json').Battle_Img_DurationTimeBar

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      p.setDefaultTimeout(20000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(({flat,bar})=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.calls=[]
        proto.drawImage=function(image,...args){
          if(this.canvas.dataset.layer==='overlay'){
            if(image.src?.endsWith('/bars.png')&&bar.every((v,i)=>v===args[i]))calls.push(args[6])
          }else if(!this.canvas.hidden&&this.canvas.parentElement?.classList.contains('trackStage')){
            if(image.src?.endsWith('/map-exit-lit.png'))calls.push((args[0]+11)/3.6)
            if(image.src?.endsWith('/map-portal.png'))calls.push(this.globalAlpha)
          }
          return draw.call(this,image,...args)
        }
      },{flat,bar})
      await p.route('**/portal-effects.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('exits.finish()',`exits.finish()
          window.meshes=scene.children.filter(m=>m.visible&&[models.beam.name,models.exit.name].includes(m.name)).map(m=>m.name)`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const {beginPortal,portalTick}=await import('./portal.js')
        const g=new Match(heroes.find(h=>h.id===106)),p=g.player,ally=g.heroes[1]
        Object.assign(p,{common:'teleport',x:48,y:50})
        Object.assign(ally,g.sprite.spawn)
        const m=g.add(0,'minion',{x:50,y:50},900,100,2)
        Object.assign(m,{skin:'archer0',lane:1})
        beginRecording(g)
        for(let i=1;i<=240;i++){
          g.time=i/30
          if(i===30){
            g.portal.open=true
            portalTick(g)
            if(!beginPortal(g,ally,m))throw Error('Portal unavailable')
          }
          if(i===45&&!g.useCommon(p,{destination:m}))throw Error('Teleport unavailable')
          if(i===121||i===123)g.toggleRecall(p)
          if(i<=120)m.x=50+i/60
          portalTick(g)
          captureFrame(g)
        }
        g.winner=0
        recordMatch(g)
      })
      await p.waitForTimeout(250)
      await p.reload()
      await p.tap('#history')
      await p.tap('.matchRow')
      await p.tap('[data-panel="5"]')
      const jump=p.locator('.trackTools select:last-child'),slider=p.locator('.trackTools input')
      await jump.locator('option').nth(2).waitFor({state:'attached'})
      const labels=await jump.locator('option').allTextContents()
      assert.equal(labels.length,3)
      assert.match(labels[1],/Clash Lane portal · /)
      assert.match(labels[2],/Teleport · /)
      const seek=t=>slider.evaluate((slider,t)=>{
        window.calls=[]
        slider.value=t
        slider.dispatchEvent(new Event('input'))
        return calls.map(v=>Math.round(v*100)/100)
      },t)
      async function select(index,hero,t,label){
        await jump.selectOption({index})
        assert.equal(+await slider.inputValue(),t)
        assert.equal(await p.textContent('.trackPlay'),'Play')
        assert.ok((await p.textContent(`[data-track="${hero}"][aria-pressed=true] small`)).endsWith(label))
      }
      await select(2,0,1.5,'Teleport')
      assert.deepEqual(await seek(2.5),[1,51.25,51.25])
      assert.deepEqual(await seek(3.6),[1,51.8])
      await seek(4.05)
      assert.equal(await p.getAttribute('[data-track="0"]','data-channel'),'recall')
      assert.deepEqual(await seek(4.1),[.45])
      assert.equal(await p.locator('[data-channel]').count(),0)
      assert.deepEqual(await seek(.8),[])
      await select(1,1,1,'Portal')
      await seek(2.5)
      await p.tap('.trackView')
      await p.waitForSelector('.trackView[aria-pressed=true]')
      await p.waitForFunction(()=>window.meshes?.includes('ms_CPgt_yym_001'))
      assert.deepEqual(await seek(2.5),[32])
      await select(2,0,1.5,'Teleport')
      assert.deepEqual(await seek(2.5),[32])
      assert.equal(await p.locator('[data-channel]').count(),2)
      if(flat)assert.match(await p.locator('[data-track="1"]').evaluate(el=>getComputedStyle(el,'::after').backgroundImage),/map-portal/)
      assert.equal(await p.evaluate(()=>meshes.filter(name=>name==='raylang_yuanpan_001').length),2)
      if(process.env.BOW_CAPTURE)
        await p.screenshot({path:process.env.BOW_CAPTURE+'portal-replay'+Number(flat)+'.jpg'})
      assert.deepEqual(await seek(3.6),[])
      await seek(4.05)
      assert.equal(await p.getAttribute('[data-track="0"]','data-channel'),'recall')
      if(flat)assert.match(await p.locator('[data-track="0"]').evaluate(el=>getComputedStyle(el,'::after').backgroundImage),/map-recall/)
      assert.deepEqual(await seek(.8),[])
      assert.equal(await p.locator('[data-channel]').count(),0)
      assert.deepEqual(await p.evaluate(()=>meshes),[])
      assert.deepEqual(await seek(2),[48])
      await p.tap('.trackView')
      assert.deepEqual(await seek(2),[1,51,51])
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
