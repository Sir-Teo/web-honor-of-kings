const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.actor=models.get(player);window.shown=n=>scene.getObjectByName(n)?.visible;renderer.render(scene,camera)')
          .replace('drawSweep(ctx,screen,s,aspect,sweepAim,drawAim)','{window.previewReach=sweepAim.plan?.path?.left;drawSweep(ctx,screen,s,aspect,sweepAim,drawAim)}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Gao")')
      if(hasTouch)await press('.skills button[title="Shadow"]')
      else await p.keyboard.press('t')
      assert.equal(await p.innerText('#description b'),'Shadow')
      if(!hasTouch){
        await p.keyboard.press('p')
        assert.match(await p.innerText('#description small'),/Passive/)
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/aim-range.png')&&this.canvas!==document.querySelector('#overlay'))
            this.canvas.rangeGuide=true
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')){
            if(image.rangeGuide)window.guide=args
            if(image.src?.endsWith('/bars.png')){
              if(args[0]===250&&args[1]===274)window.gaugeWidth=args[6]-2
              if(args[0]===134&&args[1]===32)window.chargeWidth=args[6]
              if(args[0]===688&&args[1]===490&&args[7]===4)window.segments=[args[6]]
            }
          }
          return draw.call(this,image,...args)
        }
        window.segments=[]
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:53.4,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(!window.hold&&this.player.detected&&this.time-this.player.detected>=1.5)window.freeze=true
          if(window.hold==='dagger'&&this.daggers[0]?.x>51)window.freeze=true
          if(window.hold==='impact'&&this.time+3-this.heroes[5].dagger?.until>.14)window.freeze=true
          if(window.hold==='split'&&this.player.double&&this.time-this.player.double.start>.1)window.freeze=true
          if(window.hold==='strike'&&this.player.strike&&this.player.x>53)window.freeze=true
          if(window.hold==='landing'&&this.fx.some(f=>f.gao==='strike'&&this.time-f.start>.16))window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const {x,y,width:w,height:h}=await p.locator('#shadow').boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2}]})
        await p.waitForSelector('#skillTip')
        assert.match(await p.textContent('#skillTip'),/Shadow.*Rank 2 · 24s cooldown · Ready.*Lift to close/s)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await p.waitForSelector('#skillTip',{state:'hidden'})
        assert.ok(await p.evaluate(()=>!game.player.shadowReady))
      }else{
        await p.hover('#shadow')
        await p.waitForSelector('#skillTip')
        assert.match(await p.textContent('#skillTip'),/Shadow.*Rank 2 · 24s cooldown · Ready.*Press T to hide/s)
        await p.mouse.move(width*.6,height*.5)
      }
      if(hasTouch)await press('#shadow')
      else await p.keyboard.press('t')
      await p.waitForFunction(()=>window.actor?.fadeOpacity===.36&&document.querySelector('#buffs').textContent.includes('Revealed in'))
      await p.waitForFunction(()=>window.freeze&&window.guide&&segments.length&&window.gaugeWidth)
      assert.match(await p.textContent('#buffs'),/Move speed/)
      const {guide,segments}=await p.evaluate(()=>({guide,segments}))
      assert.ok(guide[2]>0&&guide[2]>guide[3])
      const [bar,charge]=await p.evaluate(()=>[gaugeWidth,window.chargeWidth])
      assert.ok(charge>0&&charge<=bar)
      assert.equal(await p.getAttribute('#buffs .danger','data-timer'),'1.5s')
      assert.ok(segments[0]/bar>.4&&segments[0]/bar<=.51)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gao-shadow-'+width+'.jpg'})
      await p.evaluate(()=>game.player.revealed=game.time+1)
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Visible to enemies'))
      await p.evaluate(()=>game.player.revealed=0)
      const resume=hold=>p.evaluate(hold=>{window.hold=hold;window.freeze=false},hold)
      await resume('dagger')
      await cast(1)
      await p.waitForFunction(()=>window.freeze&&shown('bishou_lanlingwang_wjf_01'))
      await p.evaluate(()=>{window.guide=null;window.segments=[]})
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      assert.deepEqual(await p.evaluate(()=>[guide,segments,game.player.hiddenUntil]),[null,[],0])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gao'+width+'dagger.jpg'})
      await resume('impact')
      await p.waitForFunction(()=>window.freeze&&game.heroes[5].dagger)
      await p.waitForFunction(()=>shown('cjb_wjf_01')&&!shown('bishou_lanlingwang_wjf_01')&&!shown('trail_wjf_003'))
      await resume('split')
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&shown('lanlinwang_van_01')&&!actor.double)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gao'+width+'.jpg'})
      await p.evaluate(()=>game.player.x=52)
      await resume('strike')
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const rect=await p.locator('.spell.s2').boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        for(const [type,dx] of [['touchStart',0],['touchMove',42]]){
          await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y}]})
        }
        await p.waitForFunction(()=>window.previewReach===3.875)
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await p.keyboard.down('r')
        await p.waitForFunction(()=>window.previewReach===3.875)
        await p.keyboard.up('r')
      }
      await p.waitForFunction(()=>window.freeze&&shown('ms_CPgt_wlt_104'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gao'+width+'strike.jpg'})
      await resume('landing')
      await p.waitForFunction(()=>window.freeze&&shown('daoguang_wjf_lanlingwang_03')&&shown('LanLingWang_CPmj_QX_pmq_05'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/gao'+width+'landing.jpg'})
      assert.ok(await p.evaluate(()=>Math.abs(game.player.x-55.875)<.001))
      await resume(null)
      await p.waitForFunction(()=>!shown('ms_CPgt_wlt_104')&&!shown('daoguang_wjf_lanlingwang_03')&&!shown('LanLingWang_CPmj_QX_pmq_05'))
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Gao shadow combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
