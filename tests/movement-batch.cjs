// Feed timestamped browser inputs between draws. Compare the actual distance
// travelled and turn timing with the same 30 Hz match on a smooth display.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      if(touch&&browser.browserType().name()!=='chromium')continue
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(18000)
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=g.settings.autoBuy=false
            Object.assign(g.player,{x:48,y:50,runDistance:0})
            for(const type of ['keydown','keyup','pointerdown','pointermove','pointerup']){
              window.addEventListener(type,e=>{
                if(window.at!=null)Object.defineProperty(e,'timeStamp',{value:last+window.at*1000/30})
              },true)
            }
            const tick=g.tick.bind(g)
            let path=''
            g.tick=dt=>{
              const {x,y}=g.input.move
              path+=x>.9?'R':y<-.9?'U':x||y?'?':'.'
              tick(dt)
            }
            window.advance=steps=>{
              path=''
              const before=g.player.runDistance,speed=g.walkSpeed(g.player)
              frame(last+steps*1000/30)
              return {path,walked:(g.player.runDistance-before)*30/speed}
            }
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Angela")')
      await press('.confirm button')
      await p.waitForFunction(()=>window.advance!=null)
      const session=touch&&await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
      let held,center
      async function move(at,key){
        await p.evaluate(t=>window.at=t,at)
        if(touch){
          if(!held){
            const b=await p.locator('#stick').boundingBox()
            center={x:b.x+b.width/2,y:b.y+b.height/2}
            await send('touchStart',center)
          }
          if(key)await send('touchMove',{x:center.x+(key==='d'?32:0),y:center.y-(key==='w'?32:0)})
          else await send('touchEnd')
          await p.waitForFunction(k=>k==='d'?game.input.move.x>.9:k==='w'?game.input.move.y<-.9:
            !game.input.move.x&&!game.input.move.y,key||'')
        }else{
          if(held)await p.keyboard.up(held)
          if(key)await p.keyboard.down(key)
        }
        held=key
      }
      async function check(ticks,expected){
        const {path,walked}=await p.evaluate(n=>advance(n),ticks)
        console.log(width,expected,path,walked.toFixed(2),'steps moved')
        assert.equal(path,expected)
        assert.ok(Math.abs(walked-expected.replaceAll('.','').length)<1e-5)
      }
      await move(1.5,'d')
      await move(5.5)
      await check(8,'.RRRR...')
      await move(.5,'d')
      await move(3.5,'w')
      await check(8,'RRRUUUUU')
      await move(2.5)
      await check(4,'UU..')
      await move(.1,'d')
      await move(.2)
      await check(1,'R')
      await check(1,'.')
      await move(6.5,'d')
      await move(10.5)
      await check(12,'......RR')
      await check(0,'RR..')
      if(touch){
        await move(.5,'d')
        await send('touchCancel')
        await check(4,'....')
      }else{
        await p.evaluate(()=>window.at=.5)
        await p.mouse.move(740,360)
        await p.mouse.down({button:'right'})
        await p.mouse.move(820,360)
        await p.evaluate(()=>window.at=3.5)
        await p.mouse.move(640,210)
        await p.evaluate(()=>window.at=6.5)
        await p.mouse.up({button:'right'})
        await check(8,'RRRUUU..')
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
