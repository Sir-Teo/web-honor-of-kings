const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844]]){
      const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.setDefaultTimeout(10000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
        const ctx=CanvasRenderingContext2D.prototype,draw=ctx.drawImage,clear=ctx.clearRect
        ctx.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.layers=[]
          return clear.apply(this,args)
        }
        ctx.drawImage=function(image,...args){
          if(this.canvas.id==='overlay'&&image instanceof HTMLCanvasElement&&
              image.width===512&&image.height===512&&this.globalCompositeOperation==='lighter'){
            const m=this.getTransform()
            layers.push({image,size:args[2],x:m.a,y:m.b})
          }
          return draw.call(this,image,...args)
        }
      })
      const press=selector=>touch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('.roster button:has-text("Hou Yi")')
      await press('#practice')
      await press('.opponents button[value="166"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=60
          this.player.face={x:0,y:-1}
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game&&window.layers?.length===0)
      const attack=await p.locator('#attack').boundingBox()
      const cdp=touch&&!process.env.WEBKIT&&await p.context().newCDPSession(p)
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:attack.x+attack.width/2,y:attack.y+attack.height/2,id:1}]})
      else if(touch){
        await p.mouse.move(attack.x+attack.width/2,attack.y+attack.height/2)
        await p.mouse.down()
      }else await p.keyboard.down('Space')
      await p.waitForFunction(()=>layers.length===2&&layers[1].x>0&&Math.abs(layers[1].y)<.001)
      if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'reach'+width+'.jpg'})
      const opacity=await p.evaluate(()=>{
        window.masks=layers.map(l=>l.image)
        return masks.map(canvas=>{
          const pixels=canvas.getContext('2d').getImageData(0,0,512,512).data
          let top=0,bottom=0
          for(let j=3;j<pixels.length;j+=4){
            if(j<pixels.length/2)top+=pixels[j]
            else bottom+=pixels[j]
          }
          return {top,bottom}
        })
      })
      assert.ok(opacity.every(({top,bottom},i)=>top>10000&&(i===0?bottom>top*.9:bottom<top*.08)),
        'full ring and highlighted forward arc '+JSON.stringify(opacity))
      await p.evaluate(()=>{game.player.face={x:1,y:0};game.player.daybreakUntil=70})
      await p.waitForFunction(()=>layers.length===2&&Math.abs(layers[1].x)<.001&&layers[1].y>0&&
        layers.every(l=>Math.abs(l.size/2.02-game.player.range-1.25)<.001))
      assert.ok(await p.evaluate(()=>layers.every((l,i)=>masks[i]===l.image)))
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else if(touch)await p.mouse.up()
      else await p.keyboard.up('Space')
      await p.waitForFunction(()=>layers.length===0)
      assert.deepEqual(errors,[])
      console.log(width,'Canvas attack range, rotation, bonus and release OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
