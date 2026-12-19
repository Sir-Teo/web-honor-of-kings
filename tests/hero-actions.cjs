const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,touch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(7000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const open=()=>touch?press('#heroActions'):p.keyboard.press('v')
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'renderer.render(scene,camera);window.playing=opening&&entrance.manual?entrance.action:attacking?attackClips(pick.id)[attackIndex]:null;window.selected=pick.id')
        await route.fulfill({response,body})
      })
      if(width===390)await p.emulateMedia({reducedMotion:'reduce'})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(width===390?'#heroes':'#play')
      const roster=touch?['Angela','Hou Yi','Lian Po','Lu Bu','Wuyan','Wukong','Luban No.7','Devara','Ying']:['Lian Po','Wuyan','Lu Bu','Angela','Wukong','Hou Yi','Kaizer','Devara','Luban No.7','Sun Bin','Dian Wei','Wang Zhaojun','Gao Changgong','Consort Yu','Cai Yan','Ying']
      for(const name of roster){
        await press('.roster button:has-text("'+name+'")')
        await p.waitForSelector('#heroActions:visible')
        await open()
        await p.waitForSelector('.actionPicker')
        const entries=await p.locator('[data-action]').evaluateAll(bs=>bs.map(b=>b.dataset.action))
        assert.ok(await p.evaluate(()=>document.querySelector('.actionPicker').scrollWidth<=document.querySelector('dialog[open]').clientWidth+1))
        if(process.env.CAPTURE&&name==='Lu Bu')await p.screenshot({path:'.work/actions'+width+'.jpg'})
        for(const action of entries.filter(key=>!['Attack','Idle'].includes(key))){
          if(!await p.isVisible('.actionPicker'))await open()
          if(touch)await press('[data-action="'+action+'"]')
          else await p.keyboard.press(String(entries.indexOf(action)+1))
          await p.waitForFunction(a=>window.playing===a,action)
          if(process.env.CAPTURE&&action.startsWith('Skip')){
            await p.waitForTimeout(740)
            await p.screenshot({path:'.work/'+name.replaceAll(' ','')+action+width+'.jpg'})
          }
          if(process.env.CAPTURE&&['Spell3a','Spell4','Atk5','Atk4_2','Atk3'].includes(action)){
            await p.waitForTimeout(350)
            await p.screenshot({path:'.work/action-'+action+width+'.jpg'})
          }
        }
        if(name==='Lian Po'&&!touch){
          await open()
          await p.keyboard.press('0')
          await p.waitForFunction(()=>!window.playing&&!document.querySelector('dialog[open]'))
          assert.equal(await p.locator('dialog[open]').count(),0)
        }
        await press('.skills button:first-child')
        await p.waitForFunction(()=>!window.playing)
      }
      await open()
      await press('[data-action="Hi"]')
      await p.waitForFunction(()=>window.playing==='Hi')
      await p.waitForFunction(()=>!window.playing)
      assert.deepEqual(errors,[])
      console.log(width,height,roster.length,'heroes, action playback and interruptions OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
