const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844]]){
      const touch=width<800,reduce=width===390
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:reduce?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      await p.addInitScript(forceCanvas=>{
        if(forceCanvas){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image?.src?.includes('/assets/items/')){
            const [x,y,w,h]=args
            window.receipt={time:g.time,src:image.getAttribute('src'),alpha:this.globalAlpha,x,y,w,h}
          }
          return draw.call(this,image,...args)
        }
      },reduce)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.settings.autoBuy=true
          this.wave=Infinity;this.bot=this.defend=()=>{}
          this.player.gold=550
          this.player.preorder=1124
          window.steps=n=>{for(let j=0;j<n;j++)tick.call(this,1/30)}
          steps(1)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quickAlt.ordered')
      const view=()=>p.evaluate(()=>[g.audioView.x,g.audioView.y,document.querySelector('#purchaseArea').getBoundingClientRect().right])
      const original=await view()
      await p.evaluate(()=>steps(152))
      await p.waitForSelector('#quickAlt',{state:'hidden'})
      await p.waitForTimeout(120)
      assert.deepEqual(await view(),original)
      assert.equal(await p.evaluate(()=>g.player.autoPurchase.icon),'assets/items/1111.png')
      const sample=async n=>{
        await p.evaluate(n=>steps(n),n)
        await p.waitForFunction(()=>window.receipt?.time===g.time)
        const icon=await p.evaluate(()=>receipt)
        assert.equal(icon.src,'assets/items/1111.png')
        assert.ok(icon.x>=0&&icon.y>=0&&icon.x+icon.w<=width&&icon.y+icon.h<=height)
        return icon
      }
      const first=await sample(0),solid=await sample(10)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/shop-confirm-'+width+'.jpg'})
      assert.equal(solid.alpha,1)
      if(reduce)assert.ok(first.y===solid.y&&first.alpha===1)
      else assert.ok(first.y>solid.y&&Math.abs(first.alpha-.352)<.001)
      const late=await sample(15)
      assert.ok(reduce?late.alpha===1:late.alpha<.5)
      await p.evaluate(()=>steps(4))
      await p.waitForTimeout(120)
      assert.equal(await p.evaluate(()=>g.player.autoPurchase),null)
      assert.equal(await p.evaluate(()=>receipt.time),late.time)
      await p.evaluate(()=>{g.player.gold=0;steps(1)})
      await p.waitForSelector('#quick',{state:'hidden'})
      await p.waitForTimeout(120)
      assert.deepEqual(await view(),original)
      assert.deepEqual(errors,[])
      console.log(width,height,'Auto-buy confirmation, motion preference and camera stability passed')
      await p.close()
    }
  }finally{await browser.close()}
}

run().catch(e=>{console.error(e);process.exitCode=1})
