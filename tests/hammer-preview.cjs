const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const {dash,shock}=require('../web/assets/wuyan.json')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,canvas] of [[1280,720,false,false],[390,844,true,false],[844,390,true,true],[360,740,true,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      page.setDefaultTimeout(8000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      if(canvas)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      // Drive the actual preview queue with a deterministic elapsed time.
      await page.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(preview&&skillSlot===0)now=skillStart+window.ms
          let t=(now-played)/1000`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(preview&&skillSlot===0&&model.showSkill)
            window.shown={model,clip:preview,ms:now-skillStart,camera,viewer:viewer.active()}`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wuyan")')
      for(const viewer of [false,true]){
        if(viewer)await press('#heroView')
        await page.evaluate(()=>{window.ms=200;window.shown=null})
        if(touch)await press((viewer?'.viewSkills':'.skills')+' button:first-child')
        else await page.keyboard.press('q')
        for(const frame of [6,0,13,14,18,28,39]){
          const flying=frame===6,ms=flying?200:300+(frame<=14?462*frame/14:462+200*(frame-14)/26)
          await page.evaluate(ms=>window.ms=ms,ms)
          await page.waitForFunction(({ms,viewer,flying})=>window.shown?.viewer===viewer&&
            Math.abs(shown.ms-ms)<.001&&(!flying||shown.clip.rows.length===18),{ms,viewer,flying})
          const state=await page.evaluate(({frame,dash,shock})=>{
            const {model,clip,camera}=shown
            let offset=0
            const exact=clip.tracks.every(([key,prop])=>{
              const v=model.bones[key][prop],expected=v.clone().fromArray(clip.rows[frame],offset)
              offset+=prop==='quaternion'?4:3
              return prop==='quaternion'?v.angleTo(expected.normalize())<.001:v.distanceTo(expected)<.001
            })
            const visible=name=>model.children.some(m=>m.name===name&&m.visible&&m.material.opacity>.01)
            let x=0,y=0
            const point=model.position.clone()
            model.traverseVisible(m=>{
              if(!m.isSkinnedMesh)return
              for(let i=0;i<m.geometry.attributes.position.count;i++){
                m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld).project(camera)
                x=Math.max(x,Math.abs(point.x));y=Math.max(y,Math.abs(point.y))
              }
            })
            return {rows:clip.rows.length,exact,dash:visible(dash),shock:visible(shock),x,y}
          },{frame,dash:dash.name,shock:shock.name})
          console.log(width,viewer,frame,JSON.stringify(state))
          assert.equal(state.rows,flying?18:41)
          assert.ok(state.exact)
          assert.equal(state.dash,flying)
          assert.equal(state.shock,frame>=14)
          assert.ok(state.x>0&&state.x<1&&state.y>0&&state.y<1)
          if(process.env.CAPTURE&&[6,14,18].includes(frame))
            await page.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+(viewer?'view':'draft')+frame+'-'+width+'.jpg'})
        }
      }
      assert.deepEqual(errors,[])
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
