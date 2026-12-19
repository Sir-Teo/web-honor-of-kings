const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{restore}=await import('./kits.js')
        const {drawImage}=CanvasRenderingContext2D.prototype
        window.drawn=0
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img instanceof HTMLCanvasElement&&img.width===512&&args.length===8)window.drawn++
          return drawImage.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(this.time)return
          window.game=this
          const p=this.player,v=this.heroes[5]
          this.time=10
          Object.assign(p,{x:50,y:50,hp:p.max-321})
          Object.assign(v,{x:56,y:50})
          this.hurt(p,v,456,false,false,false,'Basic attack',true)
          this.hurt(p,v,123,true)
          this.hurt(p,v,233,false,true)
          restore(this,p,321)
          this.effect('gold',p,p,'',1.2,1,'+72g')
          this.time+=.21
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.drawn>0)
      const count=()=>p.evaluate(async()=>{
        const frame=()=>new Promise(r=>requestAnimationFrame(r))
        await frame()
        window.drawn=0
        await frame()
        return window.drawn
      })
      const all=await count()
      assert.ok(all>=17,all)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/combat'+width+'.jpg'})
      await p.evaluate(()=>game.settings.numbers=false)
      assert.equal(await count(),4)
      await p.evaluate(()=>{
        game.settings.numbers=true
        game.fx=[]
        const tower=game.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===3)
        Object.assign(game.player,{x:tower.x-5,y:tower.y+3,immune:20})
        tower.shield=110
        game.hurt(game.player,tower,1000)
        game.hurt(tower,game.player,400)
        game.time+=.2
      })
      assert.equal(await count(),12)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/plate'+width+'.jpg'})
      assert.deepEqual(errors,[])
      console.log(width,'combat labels and gold-only mode OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
