const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high'],[390,844,'eco'],[844,390,'standard',true]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(10000)
      const errors=[],loaded=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('request',r=>{if(r.url().includes('tower-hit-'))loaded.push(r.url().split('/').at(-1))})
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await p.selectOption('[name=quality]',quality)
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async flat=>{
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(type,...rest){
            return this.id==='world'&&type.startsWith('webgl')?null:get.call(this,type,...rest)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,{drawImage,clearRect}=proto
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.hits=[]
          return clearRect.apply(this,args)
        }
        proto.drawImage=function(image,...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&image.dataset?.particle?.startsWith('tower-hit-'))
            hits.push([image.dataset.particle,this.globalAlpha,image.getContext('2d')
              .getImageData(0,0,image.width,image.height).data.some((v,i)=>i%4===3&&v)])
          return drawImage.call(this,image,...args)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          const tower=this.defenses.find(d=>d.team===1&&d.kind==='tower'&&d.lane===1)
          Object.assign(this.player,{x:tower.x-4,y:tower.y+3})
          this.attack(tower,this.player)
          for(let i=0;i<20&&!this.fx.some(f=>f.tower);i++)tick.call(this,1/30)
          window.impact=this.fx.find(f=>f.tower)
          this.time=impact.start+.057
        }
      },flat)
      await press('.confirm button')
      const count=quality==='eco'?1:2
      await p.waitForFunction(n=>window.hits?.length===n,count)
      const hits=await p.evaluate(()=>window.hits)
      assert.ok(hits.every(([key,a,pixels])=>pixels&&a>0))
      assert.equal(hits[0][0],'tower-hit-glow')
      assert.equal(loaded.includes('tower-hit-lightning.png'),count===2)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-hit'+width+'.jpg'})
      if(count===2){
        await p.evaluate(()=>game.time=impact.start+.12)
        await p.waitForFunction(()=>hits.length===3)
      }
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!hits.length)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>hits.length)
      await p.evaluate(()=>Object.assign(impact.p,{x:50,y:50}))
      await p.waitForFunction(()=>!hits.length)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,flat?'Canvas':'WebGL','tower impact, visibility and motion settings passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
