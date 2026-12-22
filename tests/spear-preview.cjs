const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[740,320,false],[390,844,true],[320,568,false]]){
      const touch=width<1000,errors=[]
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:flat?'reduce':'no-preference'})
      p.setDefaultTimeout(6500)
      p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const proto=HTMLCanvasElement.prototype,get=proto.getContext
        proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
      })
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(pick.id===538&&model.showSkill){
            let meshes=[]
            model.traverseVisible(o=>{if(o.name?.startsWith('Knife_van'))meshes.push(o.name)})
            window.state={n:readyForm(now),meshes,clip:opening?.spear&&entrance.action,
              attacking:!!attacking,at:opening?.spear?.t}
            window.expire=()=>{will.willUntil=0}
          }`)
        await route.fulfill({response,body})
      })
      await p.route('**/entrance.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace(/frame\(now,aspect[^)]*\)\{/, '$&if(form&&window.sample!=null)now=start+window.sample*1000;')
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const snap=async label=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'willPreview-'+width+'-'+label+'.jpg'})
      }
      const cast=async(i,viewer=false)=>{
        if(touch)await press((viewer?'.viewSkills':'.skills')+' button:nth-child('+i+')')
        else await p.keyboard.press('qer'[i-1])
        await p.waitForFunction(i=>state.n===i,i)
        const name=['','Peacemaker','Devastation','Wildfire'][i]
        assert.equal(await p.getAttribute('.stage','aria-label'),'Preview '+name)
        assert.equal(await p.getAttribute('.staffPrompt img','src'),'assets/skills/538-attack'+i+'.png')
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(width===740?'#heroes':'#play')
      await press('.roster button:has-text("Ying")')
      await p.waitForFunction(()=>window.state)
      for(let n=1;n<=3;n++){
        if(n===3)await press('#heroView')
        for(let i=1;i<=n;i++)await cast(i,n===3)
        await snap('ready'+n)
        await p.evaluate(n=>window.sample=[0,.11,.44,1.06][n],n)
        if(!touch)await p.keyboard.press('Space')
        else{
          const {x,y,width:w,height:h}=await p.locator('.staffPrompt img').boundingBox()
          await p.touchscreen.tap(x+w/2,y+h/2)
        }
        const clip=['','Spell4_Idle','Spell5','Spell6'][n]
        await p.waitForFunction(clip=>state.clip===clip&&state.n===0,clip)
        assert.deepEqual(await p.evaluate(()=>state.meshes),[n===1?'Knife_van_01':'Knife_van_01b'])
        await snap(n)
        await p.evaluate(n=>window.sample=n===3?1.42:1.05,n)
        await p.waitForFunction(n=>state.at>(n===3?1.41:1.04),n)
        if(n>1)assert.deepEqual(await p.evaluate(()=>state.meshes),[])
        await p.evaluate(()=>window.sample=1.6)
        await p.waitForFunction(()=>!state.clip)
      }
      await p.keyboard.press('Escape')
      await cast(1)
      await p.evaluate(()=>expire())
      await p.waitForFunction(()=>!state.n)
      await press('.stage canvas')
      await p.waitForFunction(()=>state.attacking)
      await cast(1)
      await press('.skills .passive')
      await p.waitForFunction(()=>!state.n)
      await cast(1)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'stacking, activation, recovery, expiry and reset passed')
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
