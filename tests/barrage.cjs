const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      await p.addInitScript(([x,y,w,h])=>{
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/bars.png')&&args[0]===x&&args[1]===y&&args[3]===h)
            window.channel={width:args[2]/w,t:window.g?.time}
          return draw.call(this,image,...args)
        }
      },require('../web/assets/bars.json').Battle_Img_Continuous_CastingBar)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Luban No.7")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g){
            if(window.armed&&this.input.attackPressed){
              window.armed=false
              advance(1)
            }
            return
          }
          window.g=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.settings.autoAttack=false
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(g,1/30)}
          window.fire=speed=>{
            const u=g.player,e=g.heroes[5]
            Object.assign(u,{x:40,y:50,barrage:true})
            Object.assign(e,{x:46,y:50,hp:12000,max:12000})
            u.bonus.speed=speed
            g.attack(u,e)
            window.motion=u.swingMotion
          }
          fire(0)
          advance(6)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.motion?.pulse===0)
      await p.waitForFunction(()=>window.channel?.t===g.time)
      const progress=await p.evaluate(()=>({actual:channel.width,
        expected:1-(g.time-motion.start)*1.1/(1.6*(motion.contact-motion.start))}))
      assert.ok(Math.abs(progress.actual-progress.expected)<1e-6,JSON.stringify(progress))
      const hp=await p.evaluate(()=>g.heroes[5].hp)
      assert.ok(hp<12000)
      let release
      if(!touch){
        await p.keyboard.down('w')
        release=()=>p.keyboard.up('w')
      }else{
        const box=await p.locator('#stick').boundingBox()
        const x=box.x+box.width/2,y=box.y+box.height/2
        if(process.env.WEBKIT==='1'){
          // Playwright WebKit exposes tap only. Inject a move between the
          // native down and up, while the real touch still has capture.
          await p.locator('#stick').evaluate(el=>{
            el.addEventListener('pointerdown',e=>{
              el.dispatchEvent(new PointerEvent('pointermove',{
                pointerType:'touch',pointerId:e.pointerId,buttons:1,bubbles:true,
                clientX:e.clientX,clientY:e.clientY-27
              }))
              advance(1)
            },{once:true})
          })
          await p.touchscreen.tap(x,y)
        }else{
          const cdp=await p.context().newCDPSession(p)
          const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
          await send('touchStart',[{x,y,id:1}])
          await send('touchMove',[{x,y:y-27,id:1}])
          release=()=>send('touchEnd',[])
        }
      }
      if(release){
        await p.waitForFunction(()=>g.input.move.y<-.5)
        await p.evaluate(()=>advance(1))
        await release()
      }
      await p.waitForFunction(()=>g.input.move.y===0)
      assert.ok(await p.evaluate(async()=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        return channel.t<g.time
      }))
      assert.deepEqual(await p.evaluate(()=>{
        advance(45)
        return [g.heroes[5].hp,motion.pulse,g.player.y<50,g.fx.some(f=>f.kind==='strafeLane')]
      }),[hp,0,true,false])
      await p.evaluate(()=>{
        fire(150)
        advance(17)
        window.armed=true
      })
      await p.waitForSelector('#attack.recharging')
      if(touch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>!window.armed)
      assert.ok(await p.evaluate(()=>!!g.input.bufferedAttack))
      assert.deepEqual(await p.evaluate(()=>{
        advance(2)
        return [motion.pulse,g.player.attackAt>=motion.contact]
      }),[2,true])
      assert.deepEqual(errors,[])
      console.log(width,height,'movement canceled the burst and a queued tap followed all three shots')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
