const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(14000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.freezeAt??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(model.transformed){
            window.legacy=model.transformed.visible
            window.strikes=model.getObjectByName('Wish lightning')?.geometry.drawRange.count
            const link=model.getObjectByName('Legacy lightning')
            window.linkRow=link?.visible?(1-link.geometry.attributes.uv.getY(0))*8:null
            if(link?.visible){
              const point=model.position.clone()
              window.edge=0
              for(let j=0;j<4;j++){
                link.getVertexPosition(j,point).applyMatrix4(link.matrixWorld).project(camera)
                window.edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y))
              }
            }
            if(attacking&&clip===preview&&now>played+50)
              window.sample={index:attackIndex,legacy:window.legacy,rate:sampleTime*1000/(now-played)}
          }
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await press('#heroView')
      await p.waitForFunction(()=>window.legacy===false)
      for(const legacy of [false,true]){
        if(legacy)await press('.viewForm')
        await p.waitForFunction(form=>window.legacy===form,legacy)
        for(let index=0;index<8;index++){
          if(touch)await press('.stage')
          else await p.keyboard.press('Space')
          await p.waitForFunction(([i,form])=>window.sample?.index===i&&sample.legacy===form,[index,legacy])
          const actual=await p.evaluate(()=>sample.rate)
          const expected=legacy&&index!==7?1.5:1
          assert.ok(Math.abs(actual-expected)<1e-6,JSON.stringify({index,legacy,actual,expected}))
          if(index===7){
            const release=await p.evaluate(async form=>(await import('./devara.js')).thunderHands[+form][7][0]/30,legacy)
            for(const [age,count] of [[.015,0],[.13,1],[.28,legacy?3:2],[.41,legacy?5:2],[.7,0]]){
              await p.evaluate(t=>window.freezeAt=t,release+age)
              await p.waitForFunction(n=>window.strikes===6*n,count)
              if(process.env.CAPTURE&&age===.41)await p.screenshot({path:'.work/wish-view-'+width+'-'+legacy+'.jpg'})
            }
            await p.evaluate(()=>delete window.freezeAt)
          }
          if(legacy&&index===4){
            const at=await p.evaluate(async()=>(await import('./devara.js')).thunderHands[1][4][0]/30/1.5)
            for(const [age,row] of [[-.01,null],[.01,0],[.16,6],[.21,null]]){
              await p.evaluate(t=>window.freezeAt=t,at+age)
              await p.waitForFunction(n=>window.linkRow===n,row)
              if(row!=null)assert.ok(await p.evaluate(()=>edge>0&&edge<=1))
              if(process.env.CAPTURE&&age===.01)await p.screenshot({path:'.work/legacy-stage-'+width+'.jpg'})
            }
            await p.evaluate(()=>delete window.freezeAt)
          }
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'all sixteen attack playback rates passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
