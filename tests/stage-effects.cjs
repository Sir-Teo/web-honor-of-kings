const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      p.setDefaultTimeout(8000)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          let t=window.sample??(now-played)/1000
          if(pick.id===114&&skillSlot===0&&followUps?.length){
            preview=followUps.at(-1);followUps=[]
          }`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(model.showSkill){
            const visible=model.children.filter(m=>m.isMesh&&!m.isSkinnedMesh&&m.visible).map(m=>m.name)
            window.stageState={id:pick.id,slot:preview?skillSlot:null,visible}
            window.bounds=()=>{
              const point=model.position.clone(),xs=[],ys=[]
              model.traverse(m=>{
                if(!m.visible||!m.isSkinnedMesh)return
                for(let i=0;i<m.geometry.attributes.position.count;i++){
                  m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld).project(camera)
                  xs.push(point.x);ys.push(point.y)
                }
              })
              return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]
            }
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      for(const [name,id,frames] of [
        ['Consort Yu',174,[[1.28,'ms_jian_zhuli_001'],[.68,'Circle_a_0006'],[.55,'ms_qiliu_zhuli_001']]],
        ['Daji',109,[[.68,'ms_CPgt_wlt_130'],[.72,'ms_CPgt_wlt_124'],[.57,'ms_CPgt_wlt_124']]],
        ['Liu Shan',114,[[.88,'ms_CPgt_zy_243'],[.63,'ms_CPgt_zy_232'],[1.26,'ms_CPgt_zy_246']]]
      ]){
        await press('.roster button:has-text("'+name+'")')
        await p.waitForFunction(id=>window.stageState?.id===id&&!stageState.visible.length,id)
        for(const [i,[t,mesh]] of frames.entries()){
          await p.evaluate(t=>window.sample=t,t)
          if(hasTouch)await press('.skills button:nth-child('+(i+1)+')')
          else await p.keyboard.press('qer'[i])
          await p.waitForFunction(([i,mesh])=>stageState.slot===i&&stageState.visible.includes(mesh),[i,mesh])
          if(process.env.CAPTURE)await p.screenshot({path:'.work/stage-'+[width,id,i].join('-')+'.jpg'})
          const bounds=await p.evaluate(()=>window.bounds())
          assert.ok(bounds.every(x=>Math.abs(x)<=1),JSON.stringify({width,id,i,bounds}))
        }
        await press('.skills .passive')
        await p.waitForFunction(()=>stageState.slot==null&&!stageState.visible.length)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'All nine skill effects, framing and passive reset passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
