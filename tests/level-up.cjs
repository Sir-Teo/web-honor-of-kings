const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high'],[320,568,'eco'],[740,320,'high',true]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await p.selectOption('[name=quality]',quality)
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async flat=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,clear=proto.clearRect,fill=proto.fillText
        const {Battle_Hero_LevelUp:rect}=await fetch('assets/bars.json').then(r=>r.json())
        const context=HTMLCanvasElement.prototype.getContext
        if(flat)HTMLCanvasElement.prototype.getContext=function(type,...rest){
          return this.id==='world'&&type.startsWith('webgl')?null:context.call(this,type,...rest)
        }
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay'){
            window.particles=[]
            window.banners=[]
            window.labels=0
            window.arrows=0
          }
          return clear.apply(this,args)
        }
        proto.fillText=function(text,...args){
          if(this.canvas.id==='overlay'&&text==='Level up!')labels++
          return fill.call(this,text,...args)
        }
        proto.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image.src?.endsWith('/upgrade-arrow.png'))arrows++
          if(this.canvas.id==='overlay'&&image.src?.endsWith('/bars.png')&&rect.every((v,i)=>v===args[i])){
            const {a,d,f}=this.getTransform()
            banners.push([a,d])
            window.bannerY=f
          }
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&image.dataset?.particle)
            particles.push([image.dataset.particle,this.globalAlpha,...args])
          return draw.call(this,image,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.settings.skillLabels=true
          this.time=10
          window.step=()=>tick.call(this,1/30)
          Object.assign(this.player,{x:50,y:50,xp:140})
          step()
          this.time+=.1
        }
      },flat)
      await press('.confirm button')
      const count=quality==='eco'?1:2
      await p.waitForFunction(count=>window.particles?.length===count,count)
      const [beam]=await p.evaluate(()=>particles)
      assert.equal(beam[0],'guangshu')
      assert.ok(beam[1]>.6&&beam[1]<.65&&beam[5]>beam[4]*3)
      assert.equal(await p.evaluate(()=>game.player.level),2)
      assert.equal(await p.evaluate(()=>labels),1)
      const [[x,y]]=await p.evaluate(()=>banners)
      assert.ok(x>0&&y>0&&x<1&&y<1)
      const unobstructed=()=>p.evaluate(()=>{
        const {top,bottom}=document.querySelector('#status').getBoundingClientRect()
        return bottom<=bannerY-16.5*banners[0][1]||top>=bannerY+16.5*banners[0][1]
      })
      assert.ok(await unobstructed(),'notice clear of the level banner')
      await p.evaluate(()=>game.time+=.4)
      await p.waitForFunction(()=>banners[0]?.[0]===1)
      assert.equal(await p.evaluate(()=>arrows),1)
      assert.ok(await unobstructed(),'notice clear of the full-size banner')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/level-up-'+width+'.jpg'})
      await p.evaluate(()=>{
        game.time-=.4
        const ally=game.heroes[1],enemy=game.heroes[5]
        Object.assign(ally,{x:48,y:51,levelAt:game.time-.42})
        Object.assign(enemy,{x:54,y:50,hiddenUntil:game.time+2,levelAt:game.time-.23})
      })
      await p.waitForFunction(n=>particles.length===n,2*count)
      assert.equal(await p.evaluate(()=>new Set(particles.filter(a=>a[0]==='guangshu').map(a=>a[1])).size),2)
      await p.evaluate(()=>game.heroes[5].hiddenUntil=0)
      await p.waitForFunction(n=>particles.length===n,3*count)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!particles.length)
      assert.equal(await p.evaluate(()=>labels),2)
      assert.equal(await p.evaluate(()=>arrows),0)
      assert.deepEqual(await p.evaluate(()=>banners),[[1,1],[1,1]])
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(n=>particles.length===n,3*count)
      await p.evaluate(()=>game.time+=1.31)
      await p.waitForFunction(n=>particles.length===n,count-1)
      await p.evaluate(()=>game.time+=.3)
      await p.waitForFunction(()=>!particles.length)
      assert.equal(await p.evaluate(()=>labels),2)
      await p.evaluate(()=>game.time=game.player.levelAt+2.91)
      await p.waitForFunction(()=>!labels&&banners.length===1&&banners[0][1]<.4)
      await p.evaluate(()=>game.time=game.player.levelAt+3)
      await p.waitForFunction(()=>!banners.length)
      // The level itself and the initial rank should not play a skill cue.
      assert.equal(await p.locator('.skillUpgrade').count(),0)
      const i=await p.evaluate(()=>game.suggestedSkill(game.player))
      if(hasTouch)await press('.upgrade.s'+i)
      else await p.keyboard.press(String(i+1))
      const button='.spell.s'+i
      await p.waitForSelector(button+' i[data-rank="1"]',{state:'attached'})
      const label=await p.locator(button+' .skillLabel').elementHandle()
      await p.evaluate(()=>game.time+=.65)
      const arrow=p.locator(button+' .skillUpgrade')
      await arrow.waitFor()
      assert.ok(await arrow.evaluate(canvas=>{
        const b=canvas.parentElement,r=b.getBoundingClientRect()
        const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
        return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&
          b.lastElementChild.matches('i')&&data.some((v,i)=>i%4===3&&v>200)
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/upgrade-'+width+'.jpg'})
      // Refresh the HUD while the arrow sits between the cooldown and rank layers.
      await p.evaluate(()=>new Promise(resolve=>{
        game.time+=.4
        requestAnimationFrame(()=>resolve())
      }))
      await p.evaluate(()=>game.time+=.3)
      await arrow.waitFor({state:'detached'})
      assert.ok(await label.evaluate(el=>el.isConnected))
      assert.equal(await p.locator(button+' .skillLabel').count(),1)
      await p.evaluate(()=>{
        game.settings.auto=true
        game.player.xp=250
        step()
        game.time=game.player.autoAt
        step()
      })
      await p.waitForFunction(()=>document.querySelector('.spell i[data-rank="2"]'))
      await p.evaluate(()=>game.time+=.57)
      await p.waitForSelector('.spell:has(i[data-rank="2"]) .skillUpgrade')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForSelector('.skillUpgrade',{state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,height,quality,flat?'Canvas':'WebGL','level, independent timing, concealment and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
