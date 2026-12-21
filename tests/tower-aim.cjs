const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[390,844,false],[844,390,true]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(14000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      if(!flat)await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async flat=>{
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(type,...rest){
            return this.id==='world'&&type.startsWith('webgl')?null:get.call(this,type,...rest)
          }
        }
        const atlas=await fetch('assets/bars.json').then(r=>r.json())
        const proto=CanvasRenderingContext2D.prototype,{drawImage,clearRect}=proto
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.view={time:window.game?.time}
          return clearRect.apply(this,args)
        }
        proto.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'){
            const marker=!flat&&!view.phase&&window.world?.children.find(m=>m.visible&&m.name.startsWith('Defense '))
            if(marker){
              view.phase=marker.name==='Defense acquire'?'defense-acquire':'lock'
              view.size=marker.scale.x
              view.alpha=marker.material.opacity
              view.angle=marker.rotation.z
              view.depth=marker.material.depthTest&&marker.position.y<.2
            }
            if(image.dataset?.particle==='defense-acquire'||image.src?.endsWith('/defense-lock.png')){
              view.phase=image.dataset?.particle||'lock'
              view.size=args[2]
              view.alpha=this.globalAlpha
              view.angle=this.getTransform().b
            }
            if(view.phase&&image.dataset?.actor==='battle'&&args[4]<innerWidth/2&&args[4]+args[6]>innerWidth/2){
              view.underActor=true
            }
            if(image.src?.endsWith('/bars.png')&&atlas.Battle_Hatred.every((v,i)=>args[i]===v))view.icon=args[6]
          }
          return drawImage.call(this,image,...args)
        }
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.tower=this.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
          Object.assign(this.player,{x:tower.x-6,y:tower.y+6})
          this.time=1
          this.defend(tower)
          this.time=1.1
        }
      },flat)
      await press('.confirm button')
      await p.waitForFunction(()=>window.view?.phase==='defense-acquire'&&view.icon)
      if(flat)await p.waitForFunction(()=>view.underActor)
      const first=await p.evaluate(()=>view)
      assert.ok(first.alpha>.95)
      assert.equal(first.angle,0)
      if(!flat)assert.equal(first.depth,true)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-aim-'+width+'.jpg'})
      await p.keyboard.press('F3')
      const tip=p.locator('#effectInfo')
      await tip.waitFor({state:'visible'})
      assert.match(await tip.innerText(),/targeting you\. Next ×1\.6 \(816 before reductions\)/)
      const box=await tip.boundingBox()
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-tip-'+width+'.jpg'})
      await p.evaluate(()=>{tower.stun=2})
      await p.waitForFunction(()=>document.querySelector('#effectInfo').innerText.includes('disabled'))
      await p.evaluate(()=>{tower.stun=0})
      await p.waitForFunction(()=>document.querySelector('#effectInfo').innerText.includes('Next ×1.6'))
      await p.keyboard.press('Escape')
      await tip.waitFor({state:'hidden'})
      await p.evaluate(()=>{game.time=2})
      await p.waitForFunction(()=>view.time===2&&view.phase==='lock'&&view.icon>10)
      const held=await p.evaluate(()=>view)
      assert.ok(held.size<first.size*.6&&held.alpha>.95)
      assert.equal(held.angle,0)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(size=>view.size>size,held.size)
      const still=await p.evaluate(()=>view.size)
      await p.evaluate(()=>{game.time=2.4})
      await p.waitForFunction(()=>view.time===2.4)
      assert.equal(await p.evaluate(()=>view.size),still)
      await p.evaluate(()=>{game.player.x=tower.x-tower.range-2;game.time=2.5})
      await p.waitForFunction(()=>view.time===2.5&&!view.phase&&view.icon)
      await p.evaluate(()=>{game.shots.length=0;game.time=2.6})
      await p.waitForFunction(()=>view.time===2.6&&!view.icon&&!view.phase)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,flat?'Canvas':'WebGL','reticle, reduced motion and projectile warning passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
