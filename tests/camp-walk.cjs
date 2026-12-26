const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:18000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      const press=selector=>touch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#lanePick')
      await press('[data-position="jungle"]')
      await press('#applyLane')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {firstCamp}=await import('./jungle.js')
        const {purchase,indexOf}=await import('./equipment.js')
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          g.wave=Infinity;g.bot=g.defend=()=>{}
          window.camp=firstCamp(g,g.player)
          window.step=(n=1)=>{while(n-->0)tick.call(g,1/30)}
          step()
          purchase(g.player,indexOf(1511))
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.camp)
      const walk=p.locator('#openingWalk'),hint=p.locator('#openingHint')
      const follow=()=>touch?walk.tap():p.keyboard.press('End')
      await (touch?walk:hint).waitFor()
      await follow()
      await p.waitForFunction(()=>!!g.input.order)
      await p.evaluate(()=>{
        step(899)
        if(g.player.common!=='smite'||!g.lockTarget(camp))throw Error('Opening target')
        Object.assign(g.input,{attack:true,attackMode:'basic',attackPressed:true})
        while(camp.hp>1400&&g.time<75)step()
        Object.assign(g.input,{attack:false,attackMode:null})
      })
      assert.ok(await p.evaluate(()=>camp.hp>0&&camp.hp<=1400&&!g.input.order))
      await press('#common')
      await p.waitForFunction(()=>!camp.hp)
      const offered=touch?walk:hint
      await offered.waitFor()
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      const label=await offered.innerText()
      assert.match(label,/Lizard/)
      assert.match(label,/~[1-9]\d*s/)
      assert.ok(await p.evaluate(()=>!g.input.order&&!g.input.lock))
      assert.ok(await offered.evaluate(b=>{
        const r=b.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
          b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1
      }))
      if(touch)assert.ok(await offered.evaluate(el=>{
        const r=el.getBoundingClientRect(),shop=document.querySelector('#shop').getBoundingClientRect()
        return r.left>=shop.right&&Math.abs(r.top-shop.top)<1&&
          [...document.querySelectorAll('#quick,#quickAlt,#buffs,#mini,#combat button,#stick')].every(c=>{
            const b=c.getBoundingClientRect()
            return !b.width||!b.height||b.right<=r.left||b.left>=r.right||b.bottom<=r.top||b.top>=r.bottom
          })
      }),'camp shortcut fits beside the shop')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/next-camp-'+(webgl?'3d-':'')+width+'.png'})
      if(touch){
        const send=await sendTouch(p),box=await walk.boundingBox()
        await send('touchStart',{x:box.x+20,y:box.y+20,id:1})
        await p.evaluate(()=>{g.order({x:50,y:50});window.newRoute=g.input.order})
        await send('touchEnd')
        assert.ok(await p.evaluate(()=>newRoute&&newRoute===g.input.order))
        await p.tap('#routeStop')
        await walk.waitFor()
      }
      await follow()
      await p.waitForFunction(()=>!!g.input.order)
      await offered.waitFor({state:'hidden'})
      assert.ok(await p.evaluate(()=>{
        const order=g.input.order
        if(order.attackMove||!order.avoid||order.target)return false
        while(g.input.order&&g.time<100)step()
        const c=g.camps.find(m=>m.buff==='lizard'&&!m.side)
        const d=Math.hypot(g.player.x-c.x,g.player.y-c.y)
        return !g.input.order&&!c.aggro&&c.hp===c.max&&d>2&&d<g.attackReach()&&g.attackTarget()===c
      }))
      assert.deepEqual(errors,[])
      console.log(width,height,'Smite clear, Lizard suggestion and safe arrival passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
