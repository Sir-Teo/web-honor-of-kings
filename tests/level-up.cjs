const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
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
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,clear=proto.clearRect
        const context=HTMLCanvasElement.prototype.getContext
        if(flat)HTMLCanvasElement.prototype.getContext=function(type,...rest){
          return this.id==='world'&&type.startsWith('webgl')?null:context.call(this,type,...rest)
        }
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.particles=[]
          return clear.apply(this,args)
        }
        proto.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image.dataset?.particle)
            particles.push([image.dataset.particle,this.globalAlpha,...args])
          return draw.call(this,image,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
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
      if(process.env.CAPTURE)await p.screenshot({path:'.work/level-up-'+width+'.jpg'})
      await p.evaluate(()=>{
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
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(n=>particles.length===n,3*count)
      await p.evaluate(()=>game.time+=1.31)
      await p.waitForFunction(n=>particles.length===n,count-1)
      await p.evaluate(()=>game.time+=.3)
      await p.waitForFunction(()=>!particles.length)
      assert.deepEqual(errors,[])
      console.log(width,height,quality,flat?'Canvas':'WebGL','level, independent timing, concealment and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
