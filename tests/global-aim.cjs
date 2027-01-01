const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [name,slot,key,radius] of [['Devara',1,'e',2],['Hou Yi',2,'r',3.5],['Luban No.7',1,'e',2.5]]){
      for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[320,568,true]]){
        const p=await browser.newPage({viewport:{width,height},hasTouch})
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
        p.setDefaultTimeout(8000)
        const press=s=>hasTouch?p.tap(s):p.click(s)
        await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({targetInfo:true,target:'absolute'})))
        await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
        await press('#play')
        await press('.roster button:has-text("'+name+'")')
        await p.evaluate(async()=>{
          const {Match}=await import('./game.js')
          Match.prototype.tick=function(){
            if(window.game)return
            window.game=this
            this.time=60
            Object.assign(this.player,{x:40,y:50,ranks:[1,1,1],level:4})
            window.nearby=this.heroes[5]
            window.distant=this.heroes[6]
            Object.assign(nearby,{x:this.player.hero.id===537?46:48,y:50,revealed:90})
            Object.assign(distant,{x:76,y:50,revealed:90})
            // An easier kill off the shot line must never own its target panel.
            Object.assign(this.heroes[7],{x:40,y:44,hp:1,revealed:90})
          }
          const proto=CanvasRenderingContext2D.prototype
          const {drawImage,clearRect}=proto
          proto.clearRect=function(...args){
            if(this.canvas.id==='overlay'){
              window.mark=null;window.blast=null;window.pathLength=null
              window.guide=null;window.arc=[]
            }
            return clearRect.apply(this,args)
          }
          proto.drawImage=function(img,...args){
            if(this.canvas.id==='mini'&&img.src?.includes('/map-aim-')){
              if(img.src.endsWith('circle.png'))window.arc.push(args[2])
              else window.guide={red:img.src.endsWith('red.png'),end:args[4]+args[6]}
            }
            if(this.canvas.id==='mini'&&img.src?.endsWith('map-ring-yellow.png')&&args[6]===36)
              window.mark=Math.round((args[4]+18)/2.4)
            if(img.src?.endsWith('aim-zone.png'))window.blast=args[2]*248/512
            if(img.src?.endsWith('aim-line.png'))window.pathLength=args[3]
            return drawImage.call(this,img,...args)
          }
        })
        await press('.confirm button')
        await p.waitForSelector('#score b')
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        if(hasTouch){
          const b=await p.locator('.spell.s'+slot).boundingBox()
          const point={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
          // Dispatch the drag without waiting for a rendered frame.
          // Slow WebGL readback can otherwise turn it into a long press.
          await Promise.all([touch('touchStart',point),touch('touchMove',{...point,x:point.x+36})])
        }else{
          await p.mouse.move(950,360)
          await p.keyboard.down(key)
        }
        const local=name==='Devara'
        const panel=async key=>{
          await p.waitForFunction(key=>{
            const panel=document.querySelector('#targetInfo')
            return key?!panel.hidden&&panel.querySelector('.info-portrait img')?.alt===window[key].hero.name:panel.hidden
          },key)
        }
        // Enter the two-unit circle four units from the hero, then slow until 500 ms.
        const blastDistance=4+(.5-3.5/16)*2.5
        const check=()=>p.waitForFunction(([r,local,d])=>Math.abs(window.blast-r)<.001&&
          (local?window.mark===null&&Math.abs(window.pathLength-d)<.01&&!window.guide:
            window.mark===48&&window.guide?.red&&arc.length===4&&arc.every(n=>Math.abs(n-r*2.4)<.01)),[radius,local,blastDistance])
        await check()
        await panel('nearby')
        const forecast=p.locator('#status span')
        if(!local){
          assert.match(await forecast.innerText(),/^Hit in .*s · \d+ HP/)
          if(slot===2){
            // At 8 units the leading edge first contacts during the second band.
            assert.ok((await forecast.innerText()).endsWith(' · 1s stun'))
            for(const [x,duration] of [[44,.75],[51,1.5],[48,1]]){
              await p.evaluate(x=>{nearby.x=x},x)
              const suffix=' · '+duration+'s stun'
              await p.waitForFunction(s=>document.querySelector('#status span').textContent.endsWith(s),suffix)
              assert.ok((await p.locator('.spell.s2').getAttribute('aria-description')).includes(suffix))
            }
          }
          const direct=parseFloat((await forecast.textContent()).slice(7))
          const description=()=>p.locator('.spell.s'+slot).getAttribute('aria-description')
          assert.ok((await description()).includes(await p.evaluate(()=>nearby.hero.name+' · Hit in')))
          await p.evaluate(()=>{nearby.recall=game.time+4})
          await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes('Stops Recall'))
          assert.ok((await description()).includes('Stops Recall'))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/recall-stop-'+slot+'-'+width+'.jpg'})
          // A return before launch opens the rest of the line. The
          // nearer hero is still visible and the gesture never moves.
          await p.evaluate(()=>{nearby.recall=game.time+.1})
          await p.waitForFunction(()=>window.mark===76&&window.guide?.red&&guide.end>80&&guide.end<84)
          await panel('distant')
          const farther=parseFloat((await forecast.textContent()).slice(7))
          assert.ok(farther>direct)
          if(slot===2)assert.ok((await forecast.innerText()).endsWith(' · 3.5s stun'))
          assert.ok((await description()).includes(await p.evaluate(()=>distant.hero.name+' · Hit in')))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/recall-target-'+slot+'-'+width+'.jpg'})
          await p.evaluate(()=>Object.assign(distant,{revealed:0,hiddenUntil:99}))
          await p.waitForFunction(()=>window.mark===null&&window.blast===null&&window.guide?.red===false&&
            Math.abs(guide.end-144)<.01&&!arc.length)
          await panel(null)
          assert.match(await forecast.textContent(),/^Recall before impact/)
          assert.match(await description(),/Recall before impact/)
          if(process.env.CAPTURE)await p.screenshot({path:'.work/recall-clear-'+slot+'-'+width+'.jpg'})
          await p.evaluate(()=>{
            nearby.recall=0
            Object.assign(distant,{revealed:90,hiddenUntil:0})
          })
          await check()
          await panel('nearby')
          // The delay before firing and the total flight estimate share
          // one timeline. A held preview must update even on a frozen tick.
          const hint=p.locator(hasTouch?'#buffs [data-effect="castLock"]':'#castHint')
          await p.evaluate(()=>{game.player.silence=game.time+.4})
          await p.waitForFunction(d=>Math.abs(parseFloat(document.querySelector('#status span').textContent.slice(7))-d-.4)<.01,direct)
          assert.match(await hint.textContent(),/Release to queue · 0.4s/)
          if(hasTouch&&slot===1){
            assert.match(await forecast.textContent(),/\nRelease to queue · 0.4s$/)
            const box=await forecast.boundingBox()
            assert.ok(box.x>=0&&box.x+box.width<=width&&box.height>=24)
          }
          if(process.env.CAPTURE)await p.screenshot({path:'.work/held-global'+slot+'-'+width+'.jpg'})
          await p.evaluate(()=>{game.player.silence=0})
          await p.waitForFunction(d=>parseFloat(document.querySelector('#status span').textContent.slice(7))===d,direct)
        }
        if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(local?'judgment-aim':'global'+slot)+'-'+width+'.jpg'})
        await p.evaluate(()=>Object.assign(nearby,{revealed:0,hiddenUntil:99}))
        if(local)await p.waitForFunction(()=>window.mark===null&&Math.abs(window.pathLength-6.9)<.01&&window.blast===2)
        else{
          await p.waitForFunction(()=>window.mark===76&&window.guide?.red&&guide.end>80&&guide.end<84)
          await panel('distant')
          await p.evaluate(()=>{distant.hp=1})
          await p.waitForFunction(()=>document.querySelector('#status span').textContent.endsWith(' · KO'))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/distant'+slot+'-'+width+'.jpg'})
          await p.evaluate(()=>{distant.shroud=99})
          await p.waitForFunction(()=>document.querySelector('#status span').textContent.endsWith(' · Shroud'))
          assert.equal(await p.evaluate(()=>distant.shroud),99)
          await p.evaluate(()=>Object.assign(distant,{revealed:0,hiddenUntil:99}))
          await p.waitForFunction(()=>window.mark===null&&window.blast===null&&window.guide?.red===false&&
            Math.abs(guide.end-144)<.01&&!arc.length)
        }
        await panel(null)
        assert.doesNotMatch(await forecast.textContent(),/Hit in/)
        await p.evaluate(()=>nearby.revealed=90)
        await check()
        await panel('nearby')
        if(hasTouch)await touch('touchCancel')
        else await p.keyboard.press('Escape')
        await p.waitForFunction(()=>!game.input.preview&&window.blast===null&&!window.guide&&!arc.length)
        assert.equal(await p.evaluate(i=>game.player.cd[i],slot),0)
        assert.deepEqual(errors,[])
        console.log(name,width,'visible interceptor, splash, fog and cancellation OK')
        await p.close()
      }
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
