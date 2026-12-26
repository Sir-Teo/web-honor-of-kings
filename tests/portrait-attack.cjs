const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,flat] of [[1280,720,false,false],[740,320,true,false],[320,568,true,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.setDefaultTimeout(9000)
      page.on('pageerror',e=>errors.push(e.message))
      const tap=selector=>hasTouch?page.tap(selector):page.click(selector)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#play')
      await tap('.roster button:has-text("Daji")')
      await page.evaluate(async flat=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick,context=HTMLCanvasElement.prototype.getContext
        if(flat)HTMLCanvasElement.prototype.getContext=function(type,...rest){
          return this.id==='world'&&type.startsWith('webgl')?null:context.call(this,type,...rest)
        }
        const proto=CanvasRenderingContext2D.prototype
        const draw=proto.drawImage,clear=proto.clearRect
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.line=null
          return clear.apply(this,args)
        }
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img.src?.endsWith('/portrait-link.png')){
            const {a,b,e,f}=this.getTransform(),k=Math.hypot(a,b)
            const end=args[0]+args[2]
            window.line={x:e/k,y:f/k,tx:(e+a*end)/k,ty:(f+b*end)/k,width:args[3]}
          }
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=20
          this.wave=Infinity
          this.bot=this.defend=()=>{}
          this.settings.autoAttack=false
          this.settings.targetInfo=true
          this.settings.target='near'
          window.hero=Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
          window.foe=Object.assign(this.heroes[5],{x:52,y:50,revealed:100})
          window.other=Object.assign(this.heroes[6],{x:49,y:50,revealed:100})
          window.advance=(n=1)=>{while(n--)tick.call(g,1/30)}
        }
      },flat)
      await tap('.confirm button')
      const first='#portraits button:first-child',second='#portraits button:nth-child(2)'
      const center=async selector=>{
        const b=await page.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2}
      }
      const linked=async selector=>{
        await page.waitForFunction(selector=>{
          const r=document.querySelector(selector).getBoundingClientRect()
          return window.line&&line.width>1&&Math.hypot(line.x-r.x-r.width/2,line.y-r.y-r.height/2)<.5
        },selector)
      }
      await page.waitForSelector(second)
      const c=hasTouch&&process.env.WEBKIT!=='1'&&await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
      const toolbar=async expanded=>{
        await page.setViewportSize({width,height:height+(expanded?52:0)})
        await page.evaluate(async expanded=>{
          document.documentElement.style.setProperty('--safe-insets',expanded?'8px 16px 12px 0':'')
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
        },expanded)
      }
      if(c||!hasTouch){
        const pos=await center(first)
        if(c){
          await touch('touchStart',pos)
          await touch('touchMove',{x:width/2,y:height/2})
          await touch('touchEnd')
        }else{
          await page.mouse.move(pos.x,pos.y)
          await page.mouse.down()
          await page.mouse.move(width/2,height/2)
          await page.mouse.up()
        }
        assert.ok(await page.evaluate(()=>!g.input.lock&&!g.input.bufferedAttack))
      }
      if(c){
        const start={...await center('#stick'),id:1}
        const right={...start,x:start.x+42}
        const target={...await center(first),id:2}
        await touch('touchStart',start)
        await touch('touchMove',right)
        await touch('touchStart',right,target)
        await touch('touchMove',right,{...target,x:target.x-52})
        await touch('touchMove',right,target)
        await touch('touchEnd',target)
        assert.ok(await page.evaluate(()=>g.input.move.x>.9&&!g.input.lock&&!g.input.bufferedAttack),
          'dragging off a portrait and back must not order an attack')
        await touch('touchStart',right,target)
        await page.evaluate(()=>{foe.x=85})
        await page.waitForSelector(first,{state:'hidden'})
        await page.evaluate(()=>{foe.x=52})
        await page.waitForSelector(first)
        await touch('touchEnd',target)
        assert.ok(await page.evaluate(()=>g.input.move.x>.9&&!g.input.lock&&!g.input.bufferedAttack),
          'a returning portrait needs a fresh tap')
        await touch('touchStart',right,target)
        await page.evaluate(()=>{foe.life++})
        await touch('touchEnd',target)
        assert.ok(await page.evaluate(()=>g.input.move.x>.9&&!g.input.lock&&!g.input.bufferedAttack),
          'a tap cannot follow an enemy into a new life')
        await touch('touchStart',right,target)
        await toolbar(true)
        await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
        await page.waitForSelector('.pauseMenu')
        assert.equal(await page.locator('#portraits').evaluate(el=>el.style.translate),'')
        await toolbar(false)
        const resume={...await center('#resume'),id:3}
        await touch('touchStart',right,target,resume)
        await touch('touchEnd',resume)
        await page.waitForSelector('dialog[open]',{state:'hidden'})
        await touch('touchEnd')
        assert.ok(await page.evaluate(()=>!g.input.move.x&&!g.input.lock&&!g.input.bufferedAttack))
        // A primary touch has a later compatibility click. Commit on the
        // lift so a slow browser cannot move the 150 ms attack window.
        await page.evaluate(()=>window.addEventListener('pointerup',()=>{
          window.onLift=g.input.lock?.target===foe&&g.input.bufferedAttack?.target===foe
        },{once:true}))
      }
      await tap(first)
      if(c)assert.equal(await page.evaluate(()=>window.onLift),true)
      await linked(first)
      assert.ok(await page.evaluate(()=>{
        advance(3)
        return g.lockedHero()===foe&&hero.lastStrike?.target===foe
      }))
      // Freeze combat for ten draws. Portraits, the current strike and the
      // status panel should all share the field's one visibility pass.
      const counts=await page.evaluate(async()=>{
        // The replay recorder samples both teams on simulation steps,
        // even with a frozen Match.tick. Count only the live display.
        const {finishRecording}=await import('./recording-session.js')
        finishRecording(g)
        const frames=async n=>{while(n--)await new Promise(requestAnimationFrame)}
        await frames(3)
        const concealed=g.concealed
        let checks=0
        g.concealed=function(u,team){
          if(u.hero&&u.team===1&&team===0)checks++
          return concealed.call(this,u,team)
        }
        await frames(10)
        g.concealed=concealed
        return checks
      })
      assert.equal(counts,50)
      const stopX=await page.evaluate(()=>line.tx)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/portrait-attack-'+width+'.jpg'})
      if(c||!hasTouch){
        const spell=await center('.spell.s1'),to=await center(second)
        if(c){
          await touch('touchStart',spell)
          await touch('touchMove',to)
          await linked(second)
          await toolbar(true)
          assert.deepEqual(await center(second),to,'the portrait chosen for a cast moved')
          // Crossing open ground between two portraits must not make
          // the entire group jump back to its new position.
          await touch('touchMove',{x:width/2,y:height/2})
          await page.waitForSelector(second+'.chosen',{state:'hidden'})
          assert.deepEqual(await center(second),to,'the row moved during retargeting')
          await touch('touchMove',{x:to.x-2,y:to.y})
        }else{
          await page.mouse.move(spell.x,spell.y)
          await page.keyboard.down('e')
          await page.mouse.move(to.x,to.y)
        }
        await linked(second)
        assert.ok(await page.evaluate(()=>g.lockedHero()===foe&&g.input.castTarget===other))
        if(process.env.CAPTURE)await page.screenshot({path:'.work/portrait-drag-'+width+'.jpg'})
        if(c){
          await touch('touchCancel')
          assert.equal(await page.locator('#portraits').evaluate(el=>el.style.translate),'')
          await toolbar(false)
        }
        else{
          await page.keyboard.press('Escape')
          await page.keyboard.up('e')
        }
        await linked(first)
        assert.ok(await page.evaluate(()=>!hero.cd[1]&&!g.input.bufferedAttack))
      }
      await tap(first)
      await page.waitForFunction(()=>!line&&!g.input.lock)
      await page.evaluate(()=>advance(60))
      if(c){
        const stick={...await center('#stick'),id:1}
        const right={...stick,x:stick.x+42}
        const point=await center(second),target={...point,id:2}
        await touch('touchStart',stick)
        await touch('touchMove',right)
        await touch('touchStart',right,target)
        await toolbar(true)
        assert.deepEqual(await center(second),point,'a portrait moved under the attacking finger')
        const slight={...target,x:target.x+3}
        await touch('touchMove',right,slight)
        await touch('touchEnd',slight)
        assert.ok(await page.evaluate(()=>g.input.move.x>.9&&g.lockedHero()===other))
        assert.notDeepEqual(await center(second),point)
        await linked(second)
        await touch('touchEnd')
        await toolbar(false)
      }else await tap(second)
      await linked(second)
      assert.ok(await page.evaluate(x=>line.tx<x,stopX))
      assert.ok(await page.evaluate(()=>{advance();return hero.lastStrike?.target===other}))
      await page.evaluate(()=>{foe.x=85})
      await page.waitForSelector(first,{state:'hidden'})
      await linked(second)
      await page.evaluate(()=>{other.revealed=0;other.hiddenUntil=100})
      await page.waitForFunction(()=>!line&&!g.input.lock)
      await page.evaluate(()=>{foe.x=52;advance(60)})
      await tap(first)
      assert.ok(await page.evaluate(()=>{
        const before=hero.attackAt
        foe.life++
        advance(8)
        return !g.input.lock&&hero.attackAt===before
      }))
      await page.waitForFunction(()=>!line)
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','portrait tap, target line, release, slot changes, concealment and new life passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
