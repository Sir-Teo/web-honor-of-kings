const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000,errors=[]
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:flat?'reduce':'no-preference'})
      p.setDefaultTimeout(7000)
      p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
        window.elapsed=4.25
      },{quality,flat})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(pick.id===167&&skillSlot!=null){
            played+=now-window.elapsed*1000-skillStart
            skillStart=now-window.elapsed*1000
          }
          let t=(now-played)/1000`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(model.showSkill){
            let count=0
            model.traverseVisible(o=>{if(o.name==='liu_van_01')count++})
            window.state={id:pick.id,slot:skillSlot,primed:powered,count,active:!!preview,
              clip:opening&&entrance.manual?entrance.action:attacking?attackClips(pick.id)[attackIndex]:null}
          }`)
        await route.fulfill({response,body})
      })
      await p.route('**/entrance.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('frame(now,aspect){','frame(now,aspect){window.playRate=rate')
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const cast=async(i,viewer=false)=>{
        if(!touch&&i===1)await p.keyboard.press('e')
        else await press((viewer?'.viewSkills':'.skills')+' button:nth-child('+(i+1)+')')
        await p.waitForFunction(i=>state.slot===i&&state.primed&&state.count===2&&!state.active,i)
        assert.ok(await p.isVisible('.staffPrompt'))
        assert.ok(await p.locator('.staffPrompt img').evaluate(img=>{
          const {x,y,width,height}=img.getBoundingClientRect()
          return document.elementFromPoint(x+width/2,y+height/2)?.closest('.stage')!=null
        }),'Strike must land on the stage, clear of the skill description')
        assert.equal(await p.getAttribute('.stage','aria-label'),'Preview empowered staff attack')
      }
      const snap=async label=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'charged-'+width+'-'+label+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(width===740?'#heroes':'#play')
      await press('.roster button:has-text("Wukong")')
      await p.waitForFunction(()=>window.state?.id===167)
      for(let i=0;i<3;i++){
        if(i===2)await press('#heroView')
        await cast(i,i===2)
        if(i!==1)await snap(i)
        if(!touch)await p.keyboard.press('Space')
        else if(i===0){
          const {x,y,width:w,height:h}=await p.locator('.staffPrompt img').boundingBox()
          await p.touchscreen.tap(x+w/2,y+h/2)
        }else await press('.stage canvas')
        await p.waitForFunction(()=>state.clip==='Atk4_2'&&!state.primed&&!state.count)
        assert.equal(await p.evaluate(()=>playRate),2.4)
        assert.equal(await p.locator('.staffPrompt').count(),0)
        await p.waitForFunction(()=>!state.clip)
      }
      await p.keyboard.press('Escape')
      await cast(1)
      await p.evaluate(()=>window.elapsed=5)
      await p.waitForFunction(()=>!state.primed&&!state.count)
      assert.equal(await p.getAttribute('.stage','aria-label'),'Preview basic attack')
      await press('.stage canvas')
      await p.waitForFunction(()=>state.clip==='Atk1')
      await p.evaluate(()=>window.elapsed=4)
      await cast(0)
      await press('.skills .passive')
      await p.waitForFunction(()=>!state.primed&&!state.count)
      await press('#heroActions')
      await press('[data-action="Atk4_2"]')
      await p.waitForFunction(()=>state.clip==='Atk4_2')
      assert.equal(await p.evaluate(()=>playRate),1)
      await cast(2)
      await press('.roster button:has-text("Wuyan")')
      await p.waitForFunction(()=>state.id===117&&!state.primed)
      assert.equal(await p.locator('.staffPrompt').count(),0)
      assert.deepEqual(errors,[])
      console.log(width,'all skills, follow-ups, expiry, passive, manual action, hero change')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
