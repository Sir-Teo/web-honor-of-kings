const {observeBars}=require('./bar-anchors.cjs')
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      p.setDefaultTimeout(20000)
      const errors=[]
      p.on('pageerror',error=>errors.push(error.message))
      // A controlled frame clock keeps the short disappearance reproducible.
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.wave=Infinity;g.bot=g.defend=()=>{}
            g.until=0
            g.settings.autoAttack=false
            Object.assign(g.player,{x:50,y:50,ranks:[1,1,1]})
            window.enemy=Object.assign(g.heroes[5],{x:${touch?35:56},y:50,revealed:100})
            window.advance=n=>frame(last+n*1000/30)
          }`)
        await route.fulfill({response,body})
      })
      if(!touch)await observeBars(p)
      const step=(n=1)=>p.evaluate(n=>advance(n),n)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      if(touch)await press('.roster button:has-text("Daji")')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await step(3)
      const button=p.locator('.spell.s1')
      if(touch){
        const cdp=await p.context().newCDPSession(p)
        const rect=await button.boundingBox()
        const point={x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:1}
        const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await send('touchStart',point)
        await send('touchMove',{...point,x:point.x-114})
        await step()
        assert.ok(await p.evaluate(()=>game.input.castTarget===enemy))
        await send('touchEnd')
      }else{
        const b=await p.evaluate(()=>bars.get(enemy))
        await p.mouse.click(b.x,b.y,{button:'right'})
        await p.mouse.move(640,360)
      }
      await step(3)
      assert.ok(await p.evaluate(()=>game.input.order?.target===enemy))
      if(touch)assert.ok(await button.evaluate(el=>el.hasAttribute('data-queued')))
      const start=await p.evaluate(()=>{
        game.player.stun=game.time+.35
        Object.assign(enemy,{revealed:0,hiddenUntil:game.time+.17})
        return {x:game.player.x,mana:game.player.mana}
      })
      await step(3)
      assert.ok(await p.evaluate(()=>!game.canFocus(enemy)&&!game.input.order&&!game.player.route))
      assert.ok(await p.isHidden('#targetInfo'))
      if(touch){
        assert.ok(!await button.evaluate(el=>el.hasAttribute('data-queued')))
        assert.equal(await p.locator('#buffs [data-effect=approach]').count(),0)
      }
      const label=p.locator('#status.pursuitEnded span')
      assert.equal(await label.textContent(),touch?'Target lost · Cast canceled':'Target lost · Chase stopped')
      assert.ok(await label.evaluate(el=>{
        const rect=el.getBoundingClientRect()
        return rect.left>=0&&rect.right<=innerWidth&&rect.height>0
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/pursuit-'+width+'.png'})
      // Sight returns before the stun expires. Nothing should restart.
      await p.evaluate(()=>enemy.revealed=100)
      for(let i=0;i<6;i++)await step(3)
      assert.ok(await p.evaluate(({x,mana})=>game.canFocus(enemy)&&game.player.stun<game.time&&
        !game.input.order&&game.player.x===x&&game.player.mana===mana&&!game.player.cd[1],start))
      for(let i=0;i<8;i++)await step(3)
      assert.equal(await label.count(),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'pursuit, sight loss, cue, recovery and expiry passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
