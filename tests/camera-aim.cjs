// Check the first rendered frame, including a reversal before the next
// simulation tick. Use two real browser contacts for movement and aim.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,canvas] of [[844,390,false],[390,844,true],[740,320,true],[320,568,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(14000)
      if(canvas)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('placeUnitBars(otherBars,sorted,occupied,barControls,w,h)',
          '$&;window.structureBars=otherBars.filter(b=>b.style?.guard&&b.bounds).map(b=>b.bounds)')
        await route.fulfill({response,body})
      })
      await page.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            document.addEventListener('pointermove',e=>{
              if(e.target.closest('.spell.s2'))window.skillX=e.clientX
            },true)
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.followSkills=true
            Object.assign(p,{x:50,y:50,level:4,ranks:[2,1,1]})
            window.advance=n=>frame(last+n*1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.tap('.roster button:has-text("Hou Yi")')
      await page.tap('.confirm button')
      await page.waitForFunction(()=>!!window.advance)
      const client=await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(selector,id)=>{
        const box=await page.locator(selector).boundingBox()
        return {x:box.x+box.width/2,y:box.y+box.height/2,id}
      }
      const step=n=>page.evaluate(n=>{
        advance(n)
        const {input,player:p,audioView}=game
        return {x:audioView.x-p.x,aim:input.preview?.x,cancel:input.cancel,move:input.move.y,
          time:game.time,heroY:p.y,attacking:input.attack,cast:p.cd[2]}
      },n)
      await step(2)
      const home=await center('#stick',1),arrow=await center('.spell.s2',2)
      const up={...home,y:home.y-48}
      const left={...arrow,x:arrow.x-85},right={...arrow,x:Math.min(width-4,arrow.x+85)}
      await touch('touchStart',home)
      await touch('touchStart',home,arrow)
      // Chrome can coalesce CDP moves. Wait for the contact to reach
      // the button before advancing the controlled battle clock.
      const move=async point=>{
        await touch('touchMove',up,point)
        await page.waitForFunction(x=>Math.abs(window.skillX-x)<1,point.x)
      }
      await move(left)
      const first=await step(1)
      assert.ok(first.move<-.99&&first.aim<-.99&&!first.cancel,JSON.stringify(first))
      assert.ok(first.x<-.1,'first preview '+JSON.stringify(first))
      await move(right)
      const turned=await step(.5)
      assert.equal(turned.time,first.time)
      assert.ok(turned.aim>.99&&!turned.cancel,JSON.stringify(turned))
      assert.ok(turned.x>first.x,'reversal '+JSON.stringify(turned))
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
      const follow=await step(5)
      assert.ok(follow.heroY<50&&follow.move<-.99&&follow.x>1)
      if(process.env.CAPTURE)await page.screenshot({path:'.work/cam-aim-'+width+'.jpg'})
      const conflicts=await page.evaluate(()=>{
        const box=document.querySelector('#status').getBoundingClientRect()
        const hits=el=>{
          const b=el.getBoundingClientRect()
          return b.width&&b.height&&b.right>box.left&&box.right>b.left&&b.top<box.bottom&&box.top<b.bottom
        }
        const elements='#cancelCast,#aimInset,#score,#allies button,#pause,#quick,#shop,#common,#recall,#recovery,.spell,#directSignals button'
        const overlaps=[...document.querySelectorAll(elements)].filter(hits).map(el=>el.id||el.className)
        const cancel=document.querySelector('#cancelCast').getBoundingClientRect()
        for(const b of window.structureBars){
          if(b.right>cancel.left&&cancel.right>b.left&&b.top<cancel.bottom&&cancel.top<b.bottom)
            overlaps.push({bar:b,cancel:cancel.toJSON()})
        }
        return overlaps
      })
      assert.deepEqual(conflicts,[],width+' aim overlays')
      await touch('touchCancel')
      await step(6)
      const restored=await step(6)
      assert.ok(!restored.aim&&!restored.attacking&&!restored.move&&!restored.cast)
      assert.ok(Math.abs(restored.x)<.1)
      assert.deepEqual(errors,[])
      console.log(width,height,'moving aim, first-frame pan, reversal and cancellation passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
