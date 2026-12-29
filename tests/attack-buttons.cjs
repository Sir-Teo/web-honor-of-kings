const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const near=(a,b)=>assert.ok(Math.abs(a-b)<.003,`${a} vs ${b}`)

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[844,390,true],[390,844,true],[1280,720,false]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>touch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        window.presses=[]
        window.data=await import('./assets/attack-buttons.js')
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.wave=Infinity
            this.bot=this.defend=()=>{}
            this.settings.autoAttack=false
          }
          if(this.input.attackPressed)presses.push(this.input.attackMode)
          tick.call(this,dt)
        }
        // Sample the short burst even when the browser renders a long first frame.
        const animate=Element.prototype.animate
        Element.prototype.animate=function(...args){
          const pulse=animate.apply(this,args)
          if(this.matches('#combat button>em')){
            pulse.pause()
            pulse.currentTime=60
            this.pulse=pulse
          }
          return pulse
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>.15)
      const cdp=touch&&process.env.WEBKIT!=='1'&&await p.context().newCDPSession(p)
      const finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const modes=[]
      for(const [selector,mode,key,dx,dy] of [
        ['#attack','basic','Space',.58,0],['#lastHit','minion','z',-.34,.56],['#attackTower','tower','c',.35,-.60]
      ]){
        const info=await p.evaluate(async({selector,mode,dx,dy,touch})=>{
          const {combatRegions}=await import('./attack-buttons.js')
          const el=document.querySelector(selector)
          const {width:w,x,y}=el.getBoundingClientRect()
          const buttons={basic:document.querySelector('#attack'),tower:document.querySelector('#attackTower'),minion:document.querySelector('#lastHit')}
          const regionAt=combatRegions(buttons,document.querySelectorAll('.spell'))
          const point={x:x+w*(.5+dx),y:y+w*(.5+dy),id:1}
          return {point,region:regionAt(point.x,point.y)?.id,hit:touch&&document.elementFromPoint(point.x,point.y)?.id,
            far:regionAt(innerWidth/2,innerHeight/2)?.id,art:data.attackButtons[mode]}
        },{selector,mode,dx,dy,touch})
        const {art,point}=info
        if(touch){
          assert.equal(info.hit,'overlay',JSON.stringify(info))
          assert.equal(info.region,selector.slice(1))
          assert.ok(!info.far)
          if(cdp)await finger('touchStart',point)
          else await p.touchscreen.tap(point.x,point.y)
        }else await p.keyboard.down(key)
        modes.push(mode)
        await p.waitForFunction(n=>presses.length>=n,modes.length)
        assert.deepEqual(await p.evaluate(()=>presses),modes)
        if(!touch||cdp)await p.waitForSelector(selector+'.held')
        const sample=await p.locator(selector).evaluate(el=>{
          const em=el.querySelector('em'),style=getComputedStyle(em),pulse=em.pulse
          return {width:new DOMMatrix(style.transform).a,opacity:Number(style.opacity),tint:style.backgroundColor,
            mask:style.maskImage,duration:pulse.effect.getTiming().duration,events:em.getAnimations().length}
        })
        near(sample.width,art.width[0]+(art.width[1]-art.width[0])*.2)
        near(sample.opacity,.8/(1-.197055))
        assert.ok(sample.mask.includes(art.mask))
        assert.equal(sample.duration,300)
        assert.equal(sample.events,1)
        if(!touch||cdp){
          await p.waitForFunction(({selector,art})=>{
            const el=document.querySelector(selector+' b')
            return Math.abs(parseFloat(getComputedStyle(el).filter.slice(11))-art.pressed/255)<.002
          },{selector,art})
          if(process.env.CAPTURE&&mode==='basic')await p.screenshot({path:'.work/press-'+width+'.jpg'})
          if(touch)await finger('touchEnd')
          else await p.keyboard.up(key)
        }
        await p.waitForFunction(()=>!game.input.attack&&!game.input.camera)
      }
      if(touch){
        // The tower and ultimate regions overlap. Both contacts hit bare
        // ground, one on each side of the boundary. The two browser engines
        // may snap them to different DOM elements before dispatch.
        const points=await p.evaluate(()=>{
          const center=id=>{
            const b=document.querySelector(id).getBoundingClientRect()
            return {x:b.x+b.width/2,y:b.y+b.height/2}
          }
          const tower=center('#attackTower'),skill=center('.spell.s2')
          window.chosen=[]
          for(const id of ['#attackTower','.spell.s2']){
            const el=document.querySelector(id)
            const take=el.setPointerCapture.bind(el)
            el.setPointerCapture=pointer=>{chosen.push(id);take(pointer)}
          }
          const dx=skill.x-tower.x,dy=skill.y-tower.y
          return [.38,.46].map(r=>{
            const x=tower.x+dx*r-dy*.18,y=tower.y+dy*r+dx*.18
            return {x,y,hit:document.elementFromPoint(x,y).id}
          })
        })
        for(const point of points){
          assert.equal(point.hit,'overlay',JSON.stringify(point))
          await p.touchscreen.tap(point.x,point.y)
        }
        assert.deepEqual(await p.evaluate(()=>chosen),['#attackTower','.spell.s2'])
        modes.push('tower')
        await p.waitForFunction(n=>presses.length===n&&!game.input.attack&&!game.input.aiming,modes.length)
        assert.deepEqual(await p.evaluate(()=>presses),modes)
        // The second point is also within Tower's active radius.
        // While skill two owns the wheel, the ultimate cannot take it.
        if(cdp){
          await p.evaluate(()=>game.player.ranks[1]=1)
          const box=await p.locator('.spell.s1').boundingBox()
          const start={id:1,x:box.x+box.width/2,y:box.y+box.height/2}
          const aim={...start,x:start.x-30},edge={id:2,x:points[1].x,y:points[1].y}
          await finger('touchStart',start)
          await finger('touchMove',aim)
          await p.waitForSelector('#skillWheel:visible')
          await finger('touchStart',aim,edge)
          assert.deepEqual(await p.evaluate(()=>chosen),['#attackTower','.spell.s2','#attackTower'])
          await p.waitForFunction(()=>game.input.aiming&&game.input.attackMode==='tower')
          if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-pad-'+width+'.png'})
          await finger('touchEnd',edge)
          await p.waitForFunction(()=>!game.input.attack&&game.input.aiming)
          await finger('touchCancel')
          await p.waitForFunction(()=>!game.input.aiming)
          modes.push('tower')
          assert.deepEqual(await p.evaluate(()=>presses),modes)
        }
      }
      if(cdp){
        await p.evaluate(()=>game.settings.preciseAttack='precise')
        const b=await p.locator('#attack').boundingBox()
        const point={x:b.x+b.width*1.08,y:b.y+b.height/2,id:1}
        await finger('touchStart',point)
        await finger('touchMove',{...point,x:point.x-b.width/2})
        await p.waitForSelector('#attack.selecting')
        await p.waitForSelector('#skillWheel:visible')
        await finger('touchCancel')
        await p.waitForFunction(()=>!game.input.precision&&!game.input.attack&&!document.querySelector('#attack.selecting'))
        assert.deepEqual(await p.evaluate(()=>presses),modes)
      }
      if(!touch){
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
        // Changing the preference must stop existing bursts too, even
        // with a pulse suspended between frames of its animation.
        await p.waitForFunction(()=>[...document.querySelectorAll('#combat button>em')].every(
          em=>em.pulse?.playState==='idle'
        ))
        await p.keyboard.press('Space')
        await p.waitForFunction(()=>presses.length===4)
        assert.deepEqual(await p.locator('#attack em').evaluate(el=>
          [getComputedStyle(el).display,el.pulse.playState,el.getAnimations().filter(a=>a.playState!=='idle').length]
        ),['none','idle',0])
        await p.evaluate(()=>game.player.charge=game.time+10)
        await p.waitForSelector('#attack[aria-label="Attack · Valiant Charge"]')
        await p.keyboard.down('Shift')
        await p.keyboard.down('Space')
        await p.waitForSelector('#attack.held[aria-label="Attack heroes only · Valiant Charge"]')
        await p.keyboard.up('Shift')
        await p.keyboard.up('Space')
        await p.waitForSelector('#attack:not(.held)[aria-label="Attack · Valiant Charge"]')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'attack input, tint, release and burst tracks passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
