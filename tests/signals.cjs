const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome({canvas:!!process.env.CANVAS})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        // Both the Canvas and WebGL paths update the pose before drawing.
        const body=(await response.text()).replace('    poseActors(t,visible)\n',
          '    poseActors(t,visible);window.actor=models.get(player);if(actor?.last==="FollowMe")window.sawGesture=true\n')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+(width===320||width===1280?'Ying':'Wuyan')+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity;this.defend=()=>{}
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>window.actor?.clips.FollowMe)
      if(hasTouch)await press('#expandMap')
      else await p.keyboard.press('m')
      await p.waitForSelector('#signalMap canvas')
      if(process.env.SIGNAL_CAPTURE)await p.screenshot({path:process.env.SIGNAL_CAPTURE+width+'.jpg'})
      const board=await p.locator('#signalMap canvas').boundingBox()
      for(const btn of await p.locator('#signalMap button').all()){
        const r=await btn.boundingBox()
        assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1)
      }
      if(!hasTouch){
        const base=await p.evaluate(()=>({x:game.bases[1].x,y:game.bases[1].y}))
        await p.mouse.move(board.x+board.width*base.x/100,board.y+board.height*base.y/100)
        await p.waitForFunction(()=>document.querySelector('#signalMap small').textContent==='Protected · crystal')
        await p.mouse.move(board.x+board.width*.43,board.y+board.height*.43)
        await p.waitForSelector('#signalMap [data-preview=brush]')
        assert.equal(await p.evaluate(()=>!!game.call),false)
      }
      await press('[data-call="gather"]')
      await press('#signalMap canvas')
      await p.waitForSelector('#signalMap',{state:'hidden'})
      const call=await p.evaluate(()=>({...game.call,responders:null}))
      assert.equal(call.type,'gather')
      await p.waitForFunction(()=>window.sawGesture)
      if(!hasTouch){
        await p.keyboard.down('w')
        await p.waitForFunction(()=>actor.last!=='FollowMe'&&game.player.moving)
        await p.keyboard.up('w')
      }
      assert.ok(Math.abs(call.x-50)<1&&Math.abs(call.y-50)<1)
      await p.waitForFunction(()=>game.time>game.call.ready)
      if(!hasTouch){
        const mini=await p.locator('#mini').boundingBox()
        await p.mouse.move(mini.width*.3,mini.height*.7)
        await p.keyboard.press('j')
        const {x,y,type}=await p.evaluate(()=>game.call)
        assert.equal(type,'attack')
        assert.ok(Math.abs(x-30)<1&&Math.abs(y-70)<1)
        await p.mouse.down()
        await p.waitForFunction(()=>game.input.camera?.x>28)
        await p.mouse.up()
        await p.waitForFunction(()=>!game.input.camera&&game.time>game.call.ready)
        await p.mouse.move(width*.6,height*.5)
        await p.keyboard.press('o')
        assert.ok(await p.evaluate(()=>game.call.type==='caution'&&game.call.x>game.player.x))
        await p.keyboard.press('m')
        await p.keyboard.press('Escape')
        assert.equal(await p.isVisible('#signalMap'),false)
        assert.equal(await p.isVisible('dialog'),false)
      }else{
        await press('#expandMap')
        const btn=await p.locator('[data-call="retreat"]').boundingBox()
        const cdp=await p.context().newCDPSession(p)
        for(const [type,touchPoints] of [['touchStart',[{x:btn.x+12,y:btn.y+12}]],
          ['touchMove',[{x:board.x+.75*board.width,y:board.y+.3*board.height}]],['touchEnd',[]]]){
          await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        }
        await p.waitForSelector('#signalMap',{state:'hidden'})
        const {x,y,type}=await p.evaluate(()=>game.call)
        assert.equal(type,'retreat')
        assert.ok(Math.abs(x-75)<1&&Math.abs(y-30)<1)
        await p.waitForFunction(()=>game.time>game.call.ready)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const center=async(sel,id)=>{
          const r=await p.locator(sel).boundingBox()
          return {id,x:r.x+r.width/2,y:r.y+r.height/2}
        }
        const plus=await center('#expandMap',2),stick=await center('#stick',1)
        stick.x+=22
        await touch('touchStart',stick)
        await touch('touchStart',stick,plus)
        await p.waitForSelector('#quickSignals')
        const attack=await center('[data-quick="attack"]',2)
        await touch('touchMove',stick,attack)
        await p.waitForSelector('[data-quick="attack"].over')
        if(process.env.SIGNAL_CAPTURE)await p.screenshot({path:process.env.SIGNAL_CAPTURE+'quick'+width+'.jpg'})
        await touch('touchEnd',attack)
        await p.waitForFunction(()=>game.call.type==='attack'&&game.input.move.x>.9)
        assert.equal(await p.isVisible('#signalMap'),false)
        await touch('touchEnd')
        await p.waitForFunction(()=>game.time>game.call.ready&&!game.input.move.x)
        const mini=await p.locator('#mini').boundingBox()
        await touch('touchStart',plus)
        const tower=await p.evaluate(()=>{
          const {x,y}=game.defenses.find(d=>d.team===0&&d.lane===1&&d.tier===3)
          return {x,y}
        })
        await touch('touchMove',{id:2,x:mini.width*tower.x/100,y:mini.height*tower.y/100})
        await p.waitForFunction(label=>document.querySelector('#quickSignals small').textContent===label,'Defend Mid Lane outer tower')
        await touch('touchMove',{id:2,x:mini.width*.43,y:mini.height*.43})
        await p.waitForSelector('#quickSignals [data-preview=brush]')
        if(process.env.SIGNAL_CAPTURE)await p.screenshot({path:process.env.SIGNAL_CAPTURE+'preview'+width+'.jpg'})
        await touch('touchMove',{id:2,x:mini.width*.5,y:mini.height*.5})
        await p.waitForFunction(label=>document.querySelector('#quickSignals small').textContent===label,'Caution')
        await touch('touchEnd')
        await p.waitForFunction(()=>game.call.type==='caution'&&Math.abs(game.call.x-50)<1)
        assert.equal(await p.isVisible('#signalMap'),false)
        await touch('touchStart',plus)
        await p.waitForSelector('#quickSignals')
        await touch('touchCancel')
        await p.waitForSelector('#quickSignals',{state:'hidden'})
        assert.equal(await p.isVisible('#signalMap'),false)
      }
      await p.waitForFunction(()=>game.time>game.call.ready)
      await p.evaluate(()=>{
        const [me,a,b,,,e]=game.heroes
        Object.assign(me,{x:50,y:52})
        Object.assign(a,{x:45,y:50})
        Object.assign(b,{x:46,y:52})
        Object.assign(e,{x:54,y:50})
      })
      const mark=async(x,y)=>{
        if(hasTouch)await press('#expandMap')
        else await p.keyboard.press('m')
        await p.waitForSelector('#signalMap canvas')
        const px=board.x+board.width*x/100,py=board.y+board.height*y/100
        if(hasTouch)await p.touchscreen.tap(px,py)
        else await p.mouse.click(px,py)
        await p.waitForSelector('#signalMap',{state:'hidden'})
      }
      await mark(43,43)
      await p.waitForSelector('#allies [data-icon=brush]')
      assert.equal(await p.evaluate(()=>game.message),'Check the brush')
      if(process.env.SIGNAL_CAPTURE)await p.screenshot({path:process.env.SIGNAL_CAPTURE+'brush'+width+'.jpg'})
      await p.waitForFunction(()=>game.time>game.call.ready)
      await mark(54,50)
      await p.waitForFunction(()=>document.querySelectorAll('#allies [data-signal=attack]').length===2)
      assert.ok(await p.evaluate(()=>game.call.heroTarget===game.heroes[5]))
      assert.match(await p.getAttribute('#allies [data-signal]:first-child','aria-label'),/Assigned to Attack/)
      await p.evaluate(()=>game.heroes[5].x=56)
      await p.waitForFunction(()=>game.call.x===56)
      if(process.env.SIGNAL_CAPTURE)await p.screenshot({path:process.env.SIGNAL_CAPTURE+'hero'+width+'.jpg'})
      await p.evaluate(()=>game.heroes[5].hiddenUntil=game.time+5)
      await p.waitForFunction(()=>!document.querySelector('#allies [data-signal]')&&game.time>game.call.ready)
      await mark(45,50)
      await p.waitForFunction(()=>document.querySelector('#allies [data-signal=gather]'))
      assert.ok(await p.evaluate(()=>game.call.heroTarget===game.heroes[1]))
      assert.equal(await p.getAttribute('#allies button:first-child','data-signal'),null)
      await p.evaluate(()=>game.heroes[1].hp=game.heroes[1].max*.2)
      await p.waitForSelector('#allies [data-icon=wounded]')
      await p.evaluate(()=>game.heroes[1].hp=game.heroes[1].max)
      await p.waitForSelector('#allies [data-icon=gather]')
      await p.waitForFunction(()=>game.time>game.call.ready)
      await p.evaluate(()=>{
        const m=game.add(1,'minion',{x:51,y:46},5000,0,2)
        Object.assign(m,{skin:'warrior1',lane:1})
      })
      await mark(51,46)
      assert.equal(await p.evaluate(()=>game.call.label),'Clear Mid Lane wave')
      await p.waitForFunction(()=>game.time>game.call.ready)
      await press('#score')
      await press('[data-panel="2"]')
      const clear='.clear-report [aria-label="Clear Mid Lane wave"]'
      if(hasTouch)await press(clear)
      else{
        await p.focus(clear)
        await p.keyboard.press('Enter')
      }
      await p.waitForSelector('.clear-report',{state:'hidden'})
      assert.ok(await p.evaluate(()=>game.call.waveTarget.skin==='warrior1'&&game.call.ready>game.time))
      assert.deepEqual(errors,[])
      console.log(width,height,'Signal controls OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
