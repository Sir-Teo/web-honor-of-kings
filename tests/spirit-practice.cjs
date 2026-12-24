const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,false]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:flat?'reduce':'no-preference'})
      page.setDefaultTimeout(13000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await page.addInitScript(flat=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img.src?.match(/map-(watch-blue|spirit-red)/)){
            const {x,y}=this.getTransform().transformPoint({x:args[0]+args[2]/2,y:args[1]+args[3]/2})
            const box=this.canvas.getBoundingClientRect()
            window[img.src.includes('watch-blue')?'blue':'red']=[box.left+x*box.width/this.canvas.width,box.top+y*box.height/this.canvas.height]
          }
          if(this.canvas.id==='mini'&&img.src?.includes('map-spirit-blue'))window.running=true
          return draw.call(this,img,...args)
        }
        proto.fillText=function(text,...args){
          if(this.canvas.id==='overlay'&&text==='Driving away')window.contact=true
          return fill.call(this,text,...args)
        }
      },flat)
      const press=s=>touch?page.tap(s):page.click(s)
      const capture=async key=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/drill-'+key+width+'.jpg'})
      }
      const command=async key=>{
        await page.waitForFunction(k=>window[k],key)
        await capture(key)
        const hit=await page.evaluate(k=>window[k],key)
        assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,hit),'overlay',key+' '+width+' '+hit)
        if(touch)await page.touchscreen.tap(...hit)
        else await page.mouse.click(...hit,{button:'right'})
      }
      const fits=()=>page.locator('dialog[open]').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('#practice')
      await press('.practicePicker .gold')
      await press('#training')
      await capture('panel')
      if(touch)await press('[data-spirits]')
      else await page.keyboard.press('v')
      await page.waitForSelector('.spiritPractice')
      await press('.spiritPractice [data-lane="2"]')
      await capture('guide')
      assert.ok(await fits(),'guide '+width)
      await press('.spiritPractice [data-back]')
      await press('[data-spirits]')
      if(flat)await press('.spiritPractice [data-lane="2"]')
      await press('[data-try-spirit]')
      await command('blue')
      await page.waitForFunction(()=>window.running)
      await press('#training')
      await press('[data-spirits]')
      await press('.spiritPractice [data-side="1"]')
      await capture('guide-red')
      assert.ok(await fits(),'dispel '+width)
      await press('[data-try-spirit]')
      await command('red')
      await page.waitForFunction(()=>window.contact)
      await capture('contact')
      await page.waitForFunction(()=>document.querySelector('#status')?.parentElement.textContent.includes('driven away')||
        document.querySelector('main.battle').textContent.includes('driven away'))
      await capture('gold')
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','Vision Spirit drill wake, travel, brush contact and 1 gold OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
