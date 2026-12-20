const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[740,320,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(9500)
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),{sendSignal}=await import('./signals.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=60
          window.send=type=>{
            game.time+=10
            if(!sendSignal(game,type,{x:44,y:51}))throw Error(type)
            game.time+=.69
          }
          window.report=()=>{
            game.time=game.call.at+1.5
            if(!sendSignal(game,'missing',{x:72,y:32}))throw Error('report')
            game.time+=.7
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        const textures=new WeakMap()
        window.layers=[]
        proto.drawImage=function(img,...args){
          const url=img.src||textures.get(img)||''
          if(url.includes('/ping-wave-'))textures.set(this.canvas,url)
          if(this.canvas.id==='mini'){
            if(img instanceof HTMLCanvasElement&&!url)window.layers=[]
            const match=url.match(/\/(signal|ping-wave)-([a-z]+)\.png$/)
            if(match){
              const [x,y,w,h]=args.slice(-4)
              layers.push({type:match[1],key:match[2],x:Math.round((x+w/2)/2.4),y:Math.round((y+h/2)/2.4),w,alpha:this.globalAlpha})
            }
          }
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game)
      if(touch){
        await press('#expandMap')
        await page.waitForFunction(()=>document.querySelector('#mini').width===480)
      }
      const capture=async name=>{
        if(touch){
          const same=await page.evaluate(async()=>{
            await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
            const pixels=selector=>document.querySelector(selector).getContext('2d').getImageData(190,224,40,40).data
            const a=pixels('#mini'),b=pixels('#signalMap canvas')
            return a.every((v,i)=>Math.abs(v-b[i])<3)
          })
          assert.ok(same,'expanded map shows the current '+name+' icon')
        }
        if(process.env.CAPTURE)await page.locator(touch?'#signalMap canvas':'#mini').screenshot({
          path:(process.env.BOW_CAPTURE||'.work/pulse-')+width+'-'+name+'.png'})
      }
      const wait=(key,count)=>page.waitForFunction(([key,count])=>
        layers.some(l=>l.key===key)&&layers.filter(l=>l.type==='ping-wave').length===count,[key,count])
      for(const name of ['coming','retreat','gather','caution','attack']){
        await page.evaluate(name=>send(name),name)
        await wait(name,name==='caution'?1:2)
        const list=await page.evaluate(()=>layers)
        assert.ok(list.every(l=>l.x===44&&l.y===51&&l.alpha>0))
        assert.ok(list.some(l=>l.type==='ping-wave'&&l.w>30))
        await capture(name)
      }
      await page.evaluate(()=>report())
      await wait('missing',4)
      const result=await page.evaluate(()=>layers.filter(l=>l.type==='signal').map(l=>[l.key,l.x,l.y]))
      assert.deepEqual(result,[['attack',44,51],['missing',72,32]])
      await capture('overlap')
      await page.emulateMedia({reducedMotion:'reduce'})
      await wait('missing',0)
      assert.deepEqual(await page.evaluate(()=>layers.map(l=>[l.key,l.alpha,l.w])),[['attack',1,30],['missing',1,30]])
      await page.evaluate(()=>game.time+=8)
      await page.waitForFunction(()=>!layers.length)
      assert.deepEqual(errors,[])
      console.log(width,'signals, independent reports, motion preference and expiry passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
