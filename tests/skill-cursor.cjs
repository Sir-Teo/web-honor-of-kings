const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[844,390],[568,320],[320,568]]){
      const touch=browser.browserType().name()==='chromium'
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.setDefaultTimeout(7500)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const choose=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await choose('#play')
      await choose('.roster button:has-text("Wang Zhaojun")')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.casts=[]
          this.time=20
          Object.assign(this.settings,{portraits:true,holdSkillInfo:true,cancelDelay:0,edgeCancel:false})
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
          this.heroes.slice(5).forEach((h,i)=>Object.assign(h,{x:52+i,y:46+2*i,revealed:100}))
          this.cast=(hero,slot,aim)=>casts.push({slot,aim})
        }
        // Simulate a coalesced final move without changing the real
        // release coordinates, pointer capture, or browser hit testing.
        window.addEventListener('pointermove',e=>{if(window.skipMove)e.stopImmediatePropagation()},true)
      })
      await choose('.confirm button')
      await page.waitForFunction(()=>window.game&&document.querySelector('#score b'))
      const cdp=touch&&await page.context().newCDPSession(page)
      const finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const skill=page.locator('.spell.s0')
      const box=await skill.boundingBox()
      const center=b=>({x:b.x+b.width/2,y:b.y+b.height/2,id:1})
      const start=center(box)
      if(touch)await skill.evaluate(button=>{
        button.addEventListener('pointerdown',e=>window.castId=e.pointerId,{once:true})
      })
      const down=async()=>{
        if(touch)await finger('touchStart',start)
        else{await page.mouse.move(start.x,start.y);await page.mouse.down()}
      }
      const move=point=>touch?finger('touchMove',point):page.mouse.move(point.x,point.y)
      const up=()=>touch?finger('touchEnd'):page.mouse.up()
      const skip=value=>page.evaluate(v=>window.skipMove=v,value)
      const scale=number=>page.waitForFunction(value=>{
        const img=document.querySelector('.spell.s0 img')
        return Math.abs(parseFloat(getComputedStyle(img).scale)-value)<.001
      },number)
      const cancel=page.locator('#cancelCast')
      const count=()=>page.evaluate(()=>casts.length)
      await down()
      await move({...start,x:start.x-24})
      await scale(.85)
      assert.deepEqual(await skill.boundingBox(),box)
      const rect=await cancel.boundingBox()
      assert.ok(rect&&rect.x>width/2&&rect.y>0&&rect.y+rect.height<height/2)
      const collisions=await page.evaluate(()=>{
        const a=document.querySelector('#cancelCast').getBoundingClientRect()
        const check=(rect,el)=>{
          const r=el.getBoundingClientRect()
          if(r.width&&r.height&&rect.x<r.right&&rect.right>r.x&&rect.y<r.bottom&&rect.bottom>r.y)
            overlaps.push(el.outerHTML.slice(0,100))
        }
        const overlaps=[]
        const targets=[...document.querySelectorAll('#portraits button')]
        const slots=targets.map(b=>b.getBoundingClientRect())
        for(const el of document.querySelectorAll('#directSignals button,#score,#pause,#portraits button,#buffs [data-effect]'))check(a,el)
        for(const panel of document.querySelectorAll('#summon,#portal')){
          panel.hidden=false
          const c=document.querySelector('#cancelCast').getBoundingClientRect()
          check(c,panel)
          if(!document.querySelector('.desktop')){
            if(a.x!==c.x||a.y!==c.y)overlaps.push('Cancel moved for '+panel.id)
            targets.forEach((b,i)=>{
              const r=b.getBoundingClientRect()
              if(r.x!==slots[i].x||r.y!==slots[i].y||r.width!==slots[i].width)overlaps.push('Target moved for '+panel.id)
            })
          }
          for(const button of document.querySelectorAll('#portraits button')){
            const r=button.getBoundingClientRect()
            check(r,panel)
            if(Math.hypot(r.left+r.width/2-c.left-c.width/2,r.top+r.height/2-c.top-c.height/2)<(c.width+r.width)/2)
              overlaps.push('Cancel covers a portrait beside '+panel.id)
          }
          panel.hidden=true
        }
        return overlaps
      })
      assert.deepEqual(collisions,[])
      if(touch){
        // A burst of moves should reuse the circle already on screen.
        // Free aiming stays outside all five measured portrait circles.
        const reads=await skill.evaluate(button=>{
          const cancel=document.querySelector('#cancelCast'),summon=document.querySelector('#summon')
          const measure=cancel.getBoundingClientRect.bind(cancel)
          let count=0,hits=0
          const hit=document.elementFromPoint.bind(document)
          document.elementFromPoint=(x,y)=>{hits++;return hit(x,y)}
          cancel.getBoundingClientRect=()=>{count++;return measure()}
          const drag=x=>button.dispatchEvent(new PointerEvent('pointermove',{
            pointerId:castId,pointerType:'touch',clientX:x,clientY:innerHeight*.6
          }))
          const samples=[]
          for(let i=0;i<30;i++)drag(innerWidth*.45+i)
          samples.push(count)
          for(const hidden of [false,true]){
            summon.hidden=hidden
            drag(innerWidth*.4)
            drag(innerWidth*.42)
            samples.push(count)
          }
          delete cancel.getBoundingClientRect
          delete document.elementFromPoint
          return {samples,hits}
        })
        assert.deepEqual(reads,{samples:[0,0,0],hits:0})
        const wheel=await page.locator('#skillWheel').boundingBox()
        const thumb=await page.locator('#skillWheel img').boundingBox()
        assert.ok(Math.abs(thumb.width-wheel.width*71/210)<.1)
        assert.ok(await page.locator('#skillWheel img').evaluate(img=>img.src.endsWith('cast-thumb.png')&&img.naturalWidth===99))
      }
      await move(center(rect))
      await page.waitForSelector('#cancelCast.active')
      assert.deepEqual(await cancel.boundingBox(),rect)
      await up()
      await scale(1)
      assert.equal(await count(),0)
      // Enter Cancel on release alone. Then leave Cancel on release alone.
      await down()
      await skip(true)
      await move(center(rect))
      await up()
      assert.equal(await count(),0)
      await skip(false)
      await down()
      await move(center(rect))
      await page.waitForSelector('#cancelCast.active')
      await skip(true)
      await move({...start,x:start.x-34})
      await up()
      await skip(false)
      assert.equal(await count(),1)
      assert.ok(await page.evaluate(()=>casts[0].slot===0&&casts[0].aim.x<-.999))
      await page.emulateMedia({reducedMotion:'reduce'})
      await down()
      await move({...start,x:start.x-21})
      await page.waitForSelector('#cancelCast:visible')
      await scale(1)
      await move(center(rect))
      await up()
      assert.equal(await count(),1)
      if(touch){
        await page.evaluate(()=>game.settings.edgeCancel=true)
        await down()
        // A portrait outside the wheel wins over edge cancel. Move
        // into open space to cancel without releasing the finger.
        const target=page.locator('#portraits button:first-child')
        await move(center(await target.boundingBox()))
        await page.waitForSelector('#portraits button:first-child.chosen')
        assert.ok(!await page.locator('#skillWheel.edge.active').count())
        await move({...start,x:start.x-70,y:start.y-115})
        await page.waitForSelector('#skillWheel.edge.active')
        assert.match(await page.locator('#skillWheel').evaluate(e=>getComputedStyle(e,'::before').backgroundImage),/cast-edge-active/)
        await finger('touchCancel')
        assert.equal(await count(),1)
        assert.ok(await cancel.isHidden())
      }
      assert.deepEqual(errors,[])
      console.log(width,'skill scale, stationary cancel, final drag, reduced motion OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
