const launch=require('./launch-browser.cjs')
const record=require('./recorded-touch.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const touch of [false,true]){
      const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:touch,isMobile:touch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>touch?p.tap(selector):p.click(selector)
      const hero=touch?'Wuyan':'Ying',greeting=touch?'SayHi':'Hi'
      if(process.env.CANVAS)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(key,...args){
          if(key.startsWith('webgl'))return null
          return get.call(this,key,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    poseActors(t,visible)\n',
          '    poseActors(t,visible);window.actor=models.get(player);window.frameTime=t;window.isGL=!!renderer\n')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.time=1
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[1,1,1]})
          for(const [i,u] of this.heroes.slice(5).entries())Object.assign(u,{x:52+i,y:50,revealed:1000})
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#portraits button:nth-child(5):visible',{timeout:30000})
      await p.waitForFunction(key=>window.actor?.clips[key],greeting,{timeout:30000})
      if(process.env.CANVAS)assert.equal(await p.evaluate(()=>window.isGL),false)
      const checkGreeting=async()=>{
        await p.waitForFunction(name=>actor.last===name,greeting)
        const skeleton=()=>p.evaluate(()=>actor.clips.Idle.tracks.flatMap(([key,prop])=>actor.bones[key][prop].toArray()))
        const first=await skeleton()
        await p.evaluate(()=>g.time+=.7)
        await p.waitForFunction(()=>frameTime===g.time)
        const wave=await skeleton()
        assert.ok(wave.every(Number.isFinite)&&wave.some((v,i)=>Math.abs(v-first[i])>.1))
        assert.equal(await p.evaluate(()=>g.player.busy),0)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/greeting-'+hero+(process.env.CANVAS?'-canvas':'')+'.jpg'})
        await p.evaluate(()=>{g.player.moving=true;g.time+=.05})
        await p.waitForFunction(name=>frameTime===g.time&&actor.last!==name,greeting)
        await p.evaluate(()=>{g.player.moving=false;g.time+=.05})
        await p.waitForFunction(()=>frameTime===g.time&&actor.last==='Idle')
      }
      const ready=async()=>{
        await p.evaluate(()=>g.time+=1.1)
        await p.waitForFunction(()=>!document.querySelector('#directSignals').classList.contains('cooling'))
      }
      if(!touch){
        await p.mouse.move(648,352)
        assert.ok(await p.isHidden('#directSignals'))
        for(const [key,type] of [['j','attack'],['u','retreat'],['i','gather'],['o','caution']]){
          await p.keyboard.press(key)
          assert.equal(await p.evaluate(()=>g.call?.type),type)
          await ready()
        }
        for(const [key,type] of [['Shift+j','missing'],['Shift+u','coming']]){
          await p.keyboard.press(key)
          assert.deepEqual(await p.evaluate(()=>[g.signalReport?.type,g.call.type]),[type,'caution'])
          if(type==='coming')await checkGreeting()
          await ready()
        }
        await p.keyboard.press('m')
        await p.keyboard.press('Shift+j')
        assert.equal(await p.getAttribute('[data-call=missing]','aria-pressed'),'true')
        await p.click('#signalMap canvas')
        assert.equal(await p.evaluate(()=>g.signalReport.type),'missing')
      }else{
        const command=type=>'[data-ping="'+type+'"]'
        for(const [width,height] of [[1024,768],[844,390],[740,320],[568,320],[430,932],[390,844],[320,568]]){
          await p.setViewportSize({width,height})
          await p.waitForSelector('#directSignals button')
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
          assert.equal(await p.locator('[data-ping]:visible').count(),3)
          const blocked=await p.evaluate(()=>{
            const list=document.querySelectorAll('[data-ping],#portraits button,#pause,#score,.spell,#attack,#attackTower')
            return [...list].filter(b=>{
              const r=b.getBoundingClientRect()
              return r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||
                !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
            }).map(b=>b.outerHTML.slice(0,83))
          })
          assert.deepEqual(blocked,[],width+'×'+height+' '+blocked)
          if(process.env.CAPTURE)await p.screenshot({path:'.work/ping-buttons-'+width+'.jpg'})
          await press('#expandMap')
          assert.equal(await p.locator('#signalMap [data-call]:visible').count(),6)
          assert.ok(await p.locator('#signalMap').evaluate(el=>{
            const rect=el.getBoundingClientRect()
            return [...el.querySelectorAll('canvas,button,small')].every(b=>{
              const r=b.getBoundingClientRect()
              return r.left>=rect.left-1&&r.right<=rect.right+1&&r.top>=rect.top-1&&r.bottom<=rect.bottom+1
            })
          }),width+' map controls')
          if(process.env.CAPTURE)await p.screenshot({path:'.work/signal-selection-'+width+'.jpg'})
          await press('[data-call=coming]')
          await press('#signalMap canvas')
          assert.ok(await p.evaluate(()=>g.signalReport.type==='coming'&&Math.abs(g.signalReport.x-50)<1))
          if(width===844)await checkGreeting()
          await ready()
        }
        for(const id of ['portal','summon','vote']){
          assert.ok(await p.evaluate(id=>{
            const temporary=document.getElementById(id),direct=document.querySelector('#directSignals')
            temporary.hidden=false
            const reserved=!direct.offsetWidth&&document.querySelector('#expandMap').offsetWidth>0
            temporary.hidden=true
            return reserved&&direct.offsetWidth>0
          },id),id)
        }
        await p.evaluate(()=>{
          g.settings.touchLayouts={portrait:{all:{skill0:{x:.94,y:.25}}}}
          window.dispatchEvent(new Event('resize'))
        })
        assert.ok(!await p.isVisible(command('gather')))
        assert.ok(await p.isVisible(command('attack')))
        assert.ok(await p.locator('.spell.s0.positioned').evaluate(button=>{
          const r=button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }))
        await p.evaluate(()=>{
          g.settings.touchLayouts={}
          window.dispatchEvent(new Event('resize'))
        })
        for(const type of ['attack','retreat','gather']){
          await press(command(type))
          assert.deepEqual(await p.evaluate(()=>[g.call?.type,g.call?.local,g.call?.x,g.call?.y]),[type,true,50,50])
          assert.ok(!await p.isVisible('#signalMap'))
          await p.waitForSelector('#directSignals.cooling')
          assert.ok(await p.locator(command(type)).evaluate(b=>
            getComputedStyle(b,'::after').backgroundImage.includes('ping-cd.png')))
          await press(command(type==='attack'?'retreat':'attack'))
          assert.equal(await p.evaluate(()=>g.call.type),type)
          await ready()
        }
        // Chrome's touch dispatcher can drive two independent contacts.
        if(!process.env.WEBKIT){
          const client=await p.context().newCDPSession(p)
          const gesture=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
          const center=async(s,id)=>{
            const r=await p.locator(s).boundingBox()
            return {id,x:r.x+r.width/2,y:r.y+r.height/2}
          }
          for(const [width,height] of [[320,568],[740,320],[844,390]]){
            await p.setViewportSize({width,height})
            await p.waitForSelector('#directSignals button')
            const stick=await center('#stick',1),call=await center(command('retreat'),2)
            stick.x+=22
            const start=async()=>{
              await gesture('touchStart',stick)
              await gesture('touchStart',stick,call)
              await gesture('touchMove',stick,{...call,x:call.x-25})
              await p.waitForSelector('#pingTarget')
            }
            await start()
            const board=await p.locator('#pingTarget canvas').boundingBox()
            assert.ok(board.x>=0&&board.y>=0&&board.x+board.width<=width&&board.y+board.height<=height)
            const aim={id:2,x:board.x+board.width*.28,y:board.y+board.height*.72}
            await gesture('touchMove',stick,aim)
            await p.waitForSelector('#pingTarget i:visible')
            assert.ok(await p.locator(command('retreat')).evaluate(b=>
              getComputedStyle(b).backgroundImage.includes('ping-drag.png')))
            if(process.env.CAPTURE)await p.screenshot({path:'.work/ping-aim-'+width+'.jpg'})
            // Changing browser chrome must not move the marker under a
            // stationary finger or send a call to a different location.
            await p.setViewportSize({width,height:height+48})
            await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
            assert.deepEqual(await p.locator('#pingTarget canvas').boundingBox(),board)
            await gesture('touchEnd',aim)
            await p.waitForSelector('#pingTarget',{state:'hidden'})
            assert.ok(await p.evaluate(()=>g.call.type==='retreat'&&!g.call.local&&Math.abs(g.call.x-28)<1&&
              Math.abs(g.call.y-72)<1&&g.input.move.x>.9))
            await gesture('touchEnd')
            await p.setViewportSize({width,height})
            await ready()
            const before=await p.evaluate(()=>g.call.at)
            await start()
            await gesture('touchCancel')
            await p.waitForSelector('#pingTarget',{state:'hidden'})
            await start()
            await gesture('touchEnd',call)
            await gesture('touchEnd')
            assert.equal(await p.evaluate(()=>g.call.at),before)
            assert.ok(!await p.isVisible('#pingTarget'))
            // Ignore a drag out to the map and back even if the browser
            // only dispatches the final move. Keep steering throughout.
            await gesture('touchStart',stick)
            for(const origin of [call,await center('#expandMap',2)]){
              const back={...origin,x:origin.x+3}
              await record(p,70,[[35,aim]])
              await gesture('touchStart',stick,origin)
              await gesture('touchMove',stick,back)
              await gesture('touchEnd',back)
              assert.equal(await p.evaluate(()=>g.call.at),before,'a canceled drag sent a signal')
              assert.ok(!await p.isVisible('#signalMap'),'a canceled drag opened the map')
              assert.ok(await p.evaluate(()=>g.input.move.x>.9))
            }
            // A delayed hold and lift on + must not become a short tap.
            const plus=await center('#expandMap',2)
            await record(p,220)
            await gesture('touchStart',stick,plus)
            await gesture('touchEnd',plus)
            assert.ok(!await p.isVisible('#signalMap'))
            assert.ok(!await p.isVisible('#quickSignals'))
            assert.ok(await p.evaluate(()=>g.input.move.x>.9))
            await gesture('touchEnd')
            const swipe=async dy=>{
              await gesture('touchStart',call)
              await gesture('touchMove',{...call,y:call.y+dy})
              await p.waitForSelector('#directSignals small:visible')
              await gesture('touchEnd')
            }
            await swipe(-36)
            assert.equal(await p.getAttribute('#directSignals','data-page'),'1')
            assert.equal(await p.evaluate(()=>g.call.at),before)
            if(process.env.CAPTURE)await p.screenshot({path:'.work/signal-reports-'+width+'.jpg'})
            await p.tap(command('missing'))
            assert.ok(await p.evaluate(()=>g.signalReport.type==='missing'&&g.signalReport.local))
            await ready()
            await start()
            await gesture('touchMove',stick,aim)
            await gesture('touchEnd',aim)
            assert.ok(await p.evaluate(()=>g.signalReport.type==='coming'&&Math.abs(g.signalReport.x-28)<1&&
              Math.abs(g.signalReport.y-72)<1&&g.input.move.x>.9))
            await gesture('touchEnd')
            assert.equal(await p.evaluate(()=>g.call.at),before)
            await ready()
            await swipe(36)
            assert.equal(await p.getAttribute('#directSignals','data-page'),'0')
          }
        }
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
    console.log('Direct team signals, cooldown, responsive targeting and desktop shortcuts passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
