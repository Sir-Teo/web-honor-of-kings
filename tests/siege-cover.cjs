const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const {unitParts}=await import('./assets/unit-bars.js')
        const proto=CanvasRenderingContext2D.prototype,{fillText,drawImage}=proto
        const frames=[['baseBar',unitParts.bl_base_enemy_empty],['towerBar',unitParts.bl_organ_enemy_empty]]
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img.src?.endsWith('/unit-bars.png')&&args.length===8){
            const [,,,,left,top,w,h]=args
            for(const [key,rect] of frames)if(rect.every((n,i)=>n===args[i]))
              window[key]={left,top,right:left+w,bottom:top+h,x:left+w/2,y:top+h/2}
          }
          return drawImage.call(this,img,...args)
        }
        proto.fillText=function(text,x,y,...rest){
          if(this.canvas.id==='overlay'&&String(text).startsWith('Final hit'))window.hint={x,y,text,half:this.measureText(text).width/2+5}
          return fillText.call(this,text,x,y,...rest)
        }
        Match.prototype.tick=function(dt){
          if(window.live)return tick.call(this,dt)
          if(window.g)return
          const g=window.g=this,b=window.base=g.bases[1]
          g.bot=()=>{}
          g.wave=Infinity
          g.time=301
          g.settings.autoAttack=false
          for(const h of g.heroes)Object.assign(h,{x:50,y:50})
          const tower=window.tower=g.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===1)
          for(const d of g.defenses)if(d.kind==='tower'&&d.team===1&&d!==tower)d.hp=0
          tower.next=310
          Object.assign(g.player,{x:b.x-5,y:b.y+5})
          Object.assign(b,{hp:40,next:310,repairAt:310})
        }
      })
      await press('.confirm button')
      const ready=p.locator('#attackTower.finalHit[aria-description="Final hit ready"]')
      await ready.waitFor()
      assert.ok(await p.evaluate(()=>g.auxiliaryTarget('tower')===base))
      await p.waitForFunction(()=>!!window.hint)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      assert.equal(await p.evaluate(()=>hint.text),width<400?'Final hit · 40 HP':'Final hit ready · 40 HP')
      assert.ok(await p.evaluate(()=>hint.x>=hint.half&&hint.x<=innerWidth-hint.half&&hint.y>=11&&hint.y<=innerHeight-11))
      await p.waitForFunction(()=>window.baseBar&&window.towerBar&&document.querySelector('#buffs [data-effect]'))
      // Allow the DOM effects row to resize and the canvas to reflow.
      await p.waitForFunction(()=>['#score','#allies','#buffs','#directSignals'].every(selector=>{
        const r=document.querySelector(selector)?.getBoundingClientRect()
        return !r||!r.width||!r.height||r.left>=baseBar.right||r.right<=baseBar.left||
          r.top>=baseBar.bottom||r.bottom<=baseBar.top
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/overlap-'+(webgl?'3d-':'')+width+'.png'})
      if(!touch){
        const {x,y}=await p.evaluate(()=>towerBar)
        await p.mouse.move(x,y)
        await p.waitForFunction(()=>g.input.hover===tower)
        await ready.waitFor({state:'hidden'})
        await p.evaluate(()=>window.hint=null)
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        assert.equal(await p.evaluate(()=>hint),null)
        assert.ok(await p.evaluate(()=>g.auxiliaryTarget('tower')===tower))
        await p.mouse.move(400,440)
        await ready.waitFor()
        await p.waitForFunction(()=>!!window.hint)
      }
      // Keep both the button and the label on the same attack deadline.
      for(const mode of ['cooldown','stun','protected','settings','too healthy','outside']){
        await p.evaluate(mode=>{
          g.time+=1/30
          if(mode==='cooldown')g.player.next=g.time+.5
          if(mode==='stun')g.player.stun=g.time+1
          if(mode==='protected')base.invulnerable=g.time+.5
          if(mode==='settings')g.settings.lastHitHints=false
          if(mode==='too healthy')base.hp=140
          if(mode==='outside')g.player.x=base.x-12
          window.hint=null
        },mode)
        await ready.waitFor({state:'hidden'})
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        assert.equal(await p.evaluate(()=>hint),null,mode)
        if(mode==='stun')assert.equal(await p.locator('#attackTower').getAttribute('aria-description'),'Stunned')
        if(mode==='protected'||mode==='too healthy')
          assert.ok(await p.evaluate(()=>g.auxiliaryTarget('tower')===tower))
        await p.evaluate(()=>{
          g.time+=1/30
          g.player.next=g.player.stun=base.invulnerable=0
          g.settings.lastHitHints=true
          g.player.x=base.x-5
          base.hp=40
        })
        await ready.waitFor()
        await p.waitForFunction(()=>!!window.hint)
      }
      await p.evaluate(()=>window.live=true)
      if(touch)await press('#attackTower')
      else await p.keyboard.press('c')
      await p.waitForFunction(()=>g.winner===0)
      assert.equal(await p.evaluate(()=>base.hp),0)
      assert.ok(await p.evaluate(()=>tower.hp===tower.max))
      assert.deepEqual(errors,[])
      console.log(width,height,'crystal finish past a nearer tower, stun, cooldown, protection, settings, range and winning attack passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
