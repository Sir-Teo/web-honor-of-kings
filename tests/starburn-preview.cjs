const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const {burn}=require('../web/assets/spears.json')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,canvas] of [[1280,720,false,false],[360,740,true,false],[844,390,true,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      page.setDefaultTimeout(9000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      if(canvas)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(skillSlot===2)now=skillStart+window.ms
          let t=(now-played)/1000`)
          .replace('(performance.now()-skillStart)/1000','(window.recastAge??window.ms)/1000')
          .replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(skillSlot===2&&model.showSkill){
            const names=model.children.filter(m=>m.visible&&m.material?.opacity>0).map(m=>m.name)
            const flames=model.children.filter(m=>m.name==='fire-pulse'&&m.visible).map(m=>m.position.z)
            window.state={names,flames,spin:!!recast?.spin,view:viewer.active(),ms:now-skillStart,
              frame:preview?sampleTime*preview.rate:null,rows:preview?.rows.length}
          }`)
        await route.fulfill({response,body})
      })
      const press=selector=>touch?page.tap(selector):page.click(selector)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Ying")')
      const cast=view=>touch?press((view?'.viewSkills':'.skills')+' button:nth-child(3)'):page.keyboard.press('r')
      const sample=async(ms,view=false,spin=false)=>{
        await page.evaluate(ms=>window.ms=ms,ms)
        await page.waitForFunction(({ms,view,spin})=>window.state?.view===view&&state.spin===spin&&
          Math.abs(ms-state.ms)<.001,{ms,view,spin})
        return page.evaluate(()=>state)
      }
      const capture=async name=>{
        if(process.env.CAPTURE)await page.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+name+'-'+width+'.jpg'})
      }
      await page.evaluate(()=>window.ms=400)
      await cast(false)
      const first=await sample(400)
      assert.equal(first.rows,69)
      assert.ok(Math.abs(first.frame-12)<1e-6)
      assert.equal(first.names.filter(n=>n.startsWith('Knife_van_01')).length,3)
      await capture('flurry')
      const returning=await sample(800)
      assert.ok(Math.abs(returning.frame-24)<1e-6)
      const sweep=await sample(1075)
      assert.equal(sweep.rows,68)
      assert.ok(Math.abs(sweep.frame-33)<1e-6)
      assert.ok(!sweep.names.includes(burn.name))
      assert.equal(sweep.flames.length,12)
      assert.ok(sweep.flames.every(z=>z>0))
      await capture('sweep')
      assert.equal((await sample(3650)).flames.length,12)
      assert.equal((await sample(3900)).flames.length,0)
      await press('#heroView')
      await page.evaluate(()=>{window.recastAge=4200;window.ms=250})
      await cast(true)
      await page.waitForFunction(()=>state.view&&state.rows===69&&Math.abs(state.ms-250)<.001)
      await page.evaluate(()=>delete window.recastAge)
      await cast(true)
      const spin=await sample(225,true,true)
      assert.equal(spin.rows,46)
      assert.ok(Math.abs(spin.frame-22)<1e-6)
      assert.ok(spin.names.includes(burn.name))
      assert.equal(spin.flames.length,12)
      assert.ok(Math.min(...spin.flames)<-1&&Math.max(...spin.flames)>1)
      assert.ok(!spin.names.includes('xd_va_01b'))
      await capture('spin')
      assert.equal((await sample(3001,true,true)).flames.length,0)
      assert.deepEqual(errors,[])
      console.log(width,height,'Starburn menu and Roaring Sun branches passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
