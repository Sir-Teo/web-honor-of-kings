const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,false]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      await p.addInitScript(flat=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke
        proto.stroke=function(...args){
          if(this.strokeStyle==='#e3fcff'&&this.lineWidth===2.5)window.boltArc=true
          if(this.getLineDash().join()==='6,4'&&this.strokeStyle.includes('165, 235, 255'))window.rangeAt=performance.now()
          return stroke.apply(this,args)
        }
      },flat)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async stage=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/awakening-'+stage+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('#practice')
      await press('.practicePicker .gold')
      async function guide(){
        await p.waitForSelector('#training')
        assert.ok(await p.evaluate(()=>{
          const root=document.querySelector('main.battle')
          root.scrollLeft=100
          root.scrollTop=70
          return ['#world','#battleControls'].every(key=>{
            const r=document.querySelector(key).getBoundingClientRect()
            return r.left===0&&r.top===0&&r.width===innerWidth&&r.height===innerHeight
          })
        }),'Battle controls must stay fixed during focus and scrolling')
        await press('#training')
        await press('[data-river]')
        await press('[data-stage="1"]')
        assert.ok(await p.isHidden('[data-awakening]'))
        await press('[data-stage="2"]')
        await p.waitForSelector('[data-awakening]')
        assert.ok(await p.locator('dialog[open]').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1))
      }
      await guide()
      assert.match(await p.innerText('.campInfo'),/Try a [\d,]+ HP shield and lightning for 90s/)
      await capture('guide')
      await press('[data-awakening]')
      await p.waitForSelector('#buffs .stormUntil')
      await p.waitForFunction(()=>window.boltArc)
      assert.match(await p.getAttribute('#buffs .stormUntil','aria-label'),/Storm .*Bolt in/)
      const finger=touch&&await sendTouch(p)
      if(touch){
        const {x,y,width:w,height:h}=await p.locator('#buffs .stormUntil').boundingBox()
        await finger('touchStart',{id:1,x:x+w/2,y:y+h/2})
      }else await p.hover('#buffs .stormUntil')
      await p.waitForFunction(()=>!!window.rangeAt)
      assert.match(await p.textContent('#effectInfo'),/Shield \d+ HP.*Lightning.*2% of max HP.*20%/)
      await capture('info')
      const box=await p.locator('#effectInfo').evaluate(el=>{
        const r=el.getBoundingClientRect()
        return {inside:r.width>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,rect:r.toJSON(),width:innerWidth,height:innerHeight}
      })
      assert.ok(box.inside,JSON.stringify(box))
      if(touch)await finger('touchEnd')
      else await p.mouse.move(500,310)
      await p.waitForSelector('#effectInfo',{state:'hidden'})
      await p.evaluate(()=>{window.rangeAt=0})
      await p.waitForTimeout(200)
      assert.equal(await p.evaluate(()=>window.rangeAt),0)
      await press('#score')
      await press('[data-panel="2"]')
      const report=p.locator('.awakening-report')
      assert.equal(await report.locator('tbody tr').count(),1)
      assert.match((await report.textContent()).replace(/\s+/g," "),/Storm Awakening · 01:.*You.*\d+ HP/)
      assert.ok(await report.evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth))
      await capture('report')
      await press('#resume')
      await guide()
      assert.ok(await p.isDisabled('[data-awakening]'))
      assert.match(await p.textContent('.campInfo'),/already active/)
      await press('[data-fight]')
      await p.waitForSelector('dialog[open]',{state:'hidden'})
      await p.waitForTimeout(550)
      await capture('dragon')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Tempest drill, cooldown, allied status, repeat guard and fight OK')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
