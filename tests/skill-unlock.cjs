const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function main(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,touch] of [[320,568,true],[740,320,true],[1280,720,false]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      page.setDefaultTimeout(18000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const tap=selector=>touch?page.tap(selector):page.click(selector)
      const send=await sendTouch(page)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await tap('#play')
      await tap('.roster button:has-text("Daji")')
      // Freeze simulation between awards while the real input and HUD run.
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{completeOrder}=await import('./skill-order.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this,u=window.u=g.player
          g.time=20
          g.wave=Infinity
          g.bot=g.defend=()=>{}
          Object.assign(g.settings,{holdSkillInfo:true,auto:false,autoAttack:false,autoBuy:false})
          Object.assign(u,{x:50,y:50,level:3,xp:219.75,ranks:[1,2,0],points:0,skillOrder:completeOrder([1,0,1,0,1,2])})
          const target=Object.assign(g.heroes[5],{x:35,y:50,revealed:100})
          window.pursuit=g.input.order={skill:1,target,life:target.life}
          window.award=xp=>{u.xp+=xp;tick.call(g,1/30)}
        }
      })
      await tap('.confirm button')
      const button='.spell.s2',hint='#status span'
      await page.waitForSelector(button+'.locked[data-learning="Learn at Lv. 4"]')
      assert.equal(await page.textContent(button+' span'),'Lv. 4')
      assert.match(await page.getAttribute(button,'aria-description'),/Learn at Lv. 4/)
      const {x,y,width:w,height:h}=await page.locator(button).boundingBox()
      const point={x:x+w/2,y:y+h/2,id:1}
      const down=async()=>{
        if(touch)return send('touchStart',point)
        await page.mouse.move(point.x,point.y)
        await page.mouse.down()
      }
      const up=()=>touch?send('touchEnd'):page.mouse.up()
      const pursuing=()=>page.evaluate(()=>g.input.order===pursuit&&!g.input.aiming&&!g.input.preview)
      if(touch)await tap(button)
      else await page.keyboard.press('r')
      await page.waitForFunction(()=>document.querySelector('#status span').textContent==='Learn at Lv. 4 · 181 XP left')
      assert.ok(await pursuing())
      await page.evaluate(()=>award(80))
      await page.waitForFunction(()=>document.querySelector('#status span').textContent.endsWith('101 XP left'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/skill-unlock-'+width+'.png'})
      if(touch)await down()
      else await page.hover(button)
      await page.waitForSelector('#skillTip')
      assert.match(await page.textContent('#skillTip'),/Learn at Lv. 4 · 101 XP left · Planned Lv. 6 .*Rank 1/s)
      assert.ok(await pursuing())
      if(process.env.CAPTURE)await page.screenshot({path:'.work/skill-plan-'+width+'.png'})
      if(touch)await up()
      else await page.mouse.move(0,0)
      await page.waitForSelector('#skillTip',{state:'hidden'})
      // Crossing the unlock threshold under the finger never spends or casts.
      await down()
      await page.evaluate(()=>award(101))
      await page.waitForSelector('.upgrade.s2')
      await up()
      assert.equal(await page.textContent(button+' i'),'Rank 0 of 3')
      assert.doesNotMatch(await page.textContent(hint),/XP left/)
      assert.match(await page.getAttribute(button,'aria-description'),/Available to learn/)
      assert.ok(await pursuing())
      await down()
      if(touch)await send('touchMove',{...point,x:point.x-32})
      else await page.mouse.move(point.x-32,point.y)
      assert.ok(await page.isHidden('#skillWheel'))
      await up()
      assert.ok(await page.evaluate(()=>u.points===1&&!u.ranks[2]))
      assert.ok(await pursuing())
      await tap(button)
      assert.deepEqual(await page.evaluate(()=>[u.points,u.ranks[2],u.cd[2]]),[0,1,0])
      assert.ok(await pursuing())
      await page.waitForSelector(button+':not([data-learning])')
      assert.equal(await page.getAttribute(button,'aria-description'),'Rank 1 of 3')
      // Use a separate reservation so an attack and a pursuit never coexist.
      await page.evaluate(()=>{
        g.input.order=null
        Object.assign(u,{level:2,points:0,ranks:[1,1,0]})
        const enemy=Object.assign(g.heroes[5],{x:48,y:50})
        g.reserveAttack(enemy,'basic',1/30)
        window.reservation=g.input.bufferedAttack
      })
      await page.waitForSelector(button+'.locked')
      await tap(button)
      assert.ok(await page.evaluate(()=>g.input.bufferedAttack===reservation))
      assert.deepEqual(errors,[])
      console.log(width,height,'unlock XP, delayed plan, pursuit, level-up and swipe cancellation passed')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
