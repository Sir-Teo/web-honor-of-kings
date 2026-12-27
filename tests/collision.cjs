const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      assert.equal(await p.isChecked('[name=collisionWarning]'),false)
      await press('[name=collisionWarning]')
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async()=>{
        // This wall test needs Valiant Charge as Arthur's opening skill.
        const {settings}=await import('./settings.js')
        const {defaultOrder}=await import('./skill-order.js')
        settings.orders[166]=defaultOrder
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&img.src?.endsWith('/map-danger.png'))window.warned=true
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity;this.until=0
            Object.assign(this.player,{x:44,y:41})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      let release
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const rect=await p.locator('.spell.s0').boundingBox()
        const point={id:1,x:rect.x+rect.width/2,y:rect.y+rect.height/2}
        await touch('touchStart',point)
        await touch('touchMove',{...point,x:point.x+45})
        release=()=>touch('touchEnd')
      }else{
        await p.mouse.move(820,360)
        await p.keyboard.down('q')
        release=()=>p.keyboard.up('q')
      }
      await p.waitForFunction(()=>window.warned&&game.input.collision?.x>47.99)
      const before=await p.evaluate(()=>game.input.dashPath.end)
      assert.ok(Math.hypot(before.x-47.374,before.y-41.687)<.03,JSON.stringify(before))
      const feedback='Short landing · '+Math.round(100*Math.hypot(before.x-44,before.y-41))+'/405'
      assert.ok((await p.innerText(hasTouch?'#status span':'#castHint')).includes(feedback))
      assert.ok((await p.getAttribute('.spell.s0','aria-description')).includes(feedback))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/collision'+width+'.jpg'})
      await release()
      await p.waitForFunction(()=>!game.input.collision&&!game.player.chargeDash&&game.player.cd[0]>0)
      assert.doesNotMatch(await p.getAttribute('.spell.s0','aria-description')||'',/Short landing/)
      const after=await p.evaluate(()=>({x:game.player.x,y:game.player.y}))
      assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<.01)
      assert.deepEqual(errors,[])
      console.log(width,height,'Warning sprite and cast landing OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
