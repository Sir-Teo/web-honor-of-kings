const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const page=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      page.setDefaultTimeout(18000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const {tickSpirits}=await import('./vision-spirit.js')
        const g=new Match(heroes[0]),s=g.spirits[2],enemy=g.heroes[6],ally=g.heroes[2]
        beginRecording(g)
        const at=t=>{g.time=t;tickSpirits(g);captureFrame(g)}
        s.tower.hp=0
        at(600)
        Object.assign(enemy,s.trigger)
        at(602)
        Object.assign(enemy,enemy.spawn)
        for(let i=1;i<=155;i++)at(602+i/30)
        Object.assign(ally,s.path.at(-1))
        at(609)
        at(609.8)
        at(610.5)
        at(615)
        g.winner=0
        recordMatch(g)
      })
      await page.waitForTimeout(250)
      await page.reload()
      await page.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js'),add=Scene.prototype.add
        Scene.prototype.add=function(child,...args){
          if(child.name==='PVPMonster_Visioncupbig_Blue')window.sprite=child
          return add.call(this,child,...args)
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        proto.drawImage=function(img,...args){
          if(this.canvas.parentElement?.classList.contains('trackStage')&&img.src?.match(/map-(spirit|watch)-red/))
            window.mark=img.src.split('map-').pop()
          return draw.call(this,img,...args)
        }
        proto.fillText=function(text,...args){
          if(this.canvas.dataset.layer==='overlay'&&text==='Driving away')window.hold=true
          return fill.call(this,text,...args)
        }
      })
      await page.tap('#history')
      await page.tap('.matchRow')
      await page.tap('[data-panel="5"]')
      const jump=page.locator('.trackTools select:last-child'),slider=page.locator('.trackTools input')
      await jump.locator('option').nth(1).waitFor({state:'attached'})
      assert.match(await jump.textContent(),/woke Farm Vision Spirit/)
      assert.match(await jump.textContent(),/drove away Farm Vision Spirit/)
      const seek=t=>slider.evaluate((s,t)=>{
        window.mark=null
        window.hold=false
        s.value=t
        s.dispatchEvent(new Event('input'))
        return mark
      },t)
      assert.equal(await seek(601),'watch-red.png')
      assert.equal(await seek(604),'spirit-red.png')
      assert.equal(await seek(609.8),'spirit-red.png')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/spirit-map'+Number(flat)+'.jpg'})
      assert.equal(await seek(611),null)
      await jump.selectOption('0')
      assert.equal(+await slider.inputValue(),602)
      await page.tap('.trackView')
      await page.waitForSelector('.trackView[aria-pressed=true]')
      await page.waitForFunction(()=>window.sprite?.visible&&sprite.last==='Run')
      const back=page.locator('.trackReturn')
      assert.match(await back.locator('img').getAttribute('src'),/map-spirit-red/)
      await seek(605)
      assert.ok(await back.isVisible())
      await jump.selectOption('1')
      await page.waitForFunction(()=>window.hold&&sprite.last==='Idle3')
      assert.equal(+await slider.inputValue(),609)
      await seek(609.8)
      assert.ok(await page.evaluate(()=>hold))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/spirit-replay'+Number(flat)+'.jpg'})
      await seek(614.5)
      assert.equal(await page.evaluate(()=>sprite.visible),false)
      await seek(610.6)
      assert.equal(await page.evaluate(()=>sprite.visible?sprite.last:null),flat?null:'Dead')
      await seek(609.5)
      await back.tap()
      assert.ok(await back.isHidden())
      await seek(599)
      assert.equal(await page.evaluate(()=>sprite.visible),false)
      assert.deepEqual(errors,[])
      console.log(flat?'Canvas':'WebGL','spirit timeline, tracking camera, dispel, exit and rewind OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
