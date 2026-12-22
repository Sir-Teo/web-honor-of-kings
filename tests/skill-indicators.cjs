const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[740,320,false],[390,844,true],[844,390,true]]){
      const touch=width<1000&&!process.env.WEBKIT
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error'&&/shader/i.test(m.text()))errors.push(m.text())})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      await p.addInitScript(canvas=>{
        localStorage.setItem('hok.preferences',JSON.stringify({holdSkillInfo:false}))
        if(!canvas)return
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,clear=proto.clearRect
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.layers=[]
          return clear.apply(this,args)
        }
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img instanceof HTMLCanvasElement&&
             img.width===384&&img.height===384&&this.globalCompositeOperation==='lighter'){
            const last=layers.at(-1)
            if(last?.image===img&&last.size===args[2])last.alpha+=this.globalAlpha
            else layers.push({size:args[2],alpha:this.globalAlpha,image:img})
          }
          return draw.call(this,img,...args)
        }
      },canvas)
      if(!canvas)await require('./watch-actor.cjs')(p)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('.roster button:has-text("Arthur")')
      await press('#practice')
      await press('.opponents button[value="142"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=30
          window.poses=()=>window.world?.isScene?world.children.filter(m=>m.visible&&m.name.startsWith('Skill indicator '))
            .map(m=>({size:m.scale.x,alpha:m.material.opacity,name:m.name})):window.layers
        }
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game&&window.poses()?.length===0)
      const startMana=await p.evaluate(()=>game.player.mana)
      const cdp=touch&&await p.context().newCDPSession(p)
      async function hold(i){
        if(!touch){await p.keyboard.down('qer'[i]);return}
        const b=await p.locator('.spell.s'+i).boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
      }
      async function cancel(i){
        if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
        else{await p.keyboard.press('Escape');await p.keyboard.up('qer'[i])}
        await p.waitForFunction(()=>!game.input.preview&&poses().length===0)
      }
      const capture=async suffix=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+suffix+width+'.jpg'})
      }
      await hold(0)
      await p.waitForFunction(()=>game.input.preview&&poses().length===1)
      await p.evaluate(()=>game.time++)
      await p.waitForFunction(n=>poses().length===n&&poses().some(m=>Math.abs(m.size-3.232)<.01),canvas?3:2)
      await capture('charge')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>poses().length===1&&Math.abs(poses()[0].size-6.464)<.01)
      await cancel(0)
      await hold(1)
      // Whirling Strike has a 3.5-unit radius with the APK filled-ring scale.
      await p.waitForFunction(()=>poses().length===1&&Math.abs(poses()[0].size-7.07)<.01)
      await capture('whirl')
      await cancel(1)
      await hold(2)
      await p.waitForFunction(()=>game.input.castTarget&&poses().length===1)
      await p.evaluate(()=>game.heroes[1].hiddenUntil=50)
      await p.waitForFunction(()=>{
        if(!game.input.castError||poses().length!==1)return false
        if(window.world?.isScene)return poses()[0].name==='Skill indicator error'
        if(Math.abs(poses()[0].alpha-1.4)>.001)return false
        const img=poses()[0].image,pixels=img.getContext('2d').getImageData(0,0,img.width,img.height).data
        for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>128)return pixels[i]>pixels[i+2]
        return false
      })
      await capture('lost')
      await p.evaluate(()=>game.heroes[1].hiddenUntil=0)
      await p.waitForFunction(()=>!game.input.castError&&game.input.castTarget&&poses().length===1)
      await cancel(2)
      assert.deepEqual(await p.evaluate(()=>[game.player.cd,game.player.mana]),[[0,0,0],startMana])
      assert.deepEqual(errors,[])
      console.log(width,canvas?'Canvas':'WebGL',touch?'touch':'keyboard','pulse, reduced motion, area, target loss and cancel passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
