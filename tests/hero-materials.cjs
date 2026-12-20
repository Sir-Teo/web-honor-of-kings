const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const result=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadActor,fadeBody,animate,motion,setArmor}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {outline}=await import('./assets/hero-outline.js')
      const renderer=new T.WebGLRenderer({alpha:true})
      renderer.setSize(384,384)
      const camera=new T.OrthographicCamera(-1.8,1.8,3,-.6,.1,30)
      camera.position.z=10
      const scene=new T.Scene()
      function coverage(){
        renderer.render(scene,camera)
        const gl=renderer.getContext(),pixels=new Uint8Array(384*384*4)
        gl.readPixels(0,0,384,384,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        let count=0
        for(let i=0;i<pixels.length;i+=4)if(pixels[i]||pixels[i+1]||pixels[i+2]||pixels[i+3])count++
        return count
      }
      let skins=0
      const samples=[]
      for(const [id,quality,webgl,preview] of [
        ...outline.heroes.map(id=>[id,'standard',true,false]),
        [142,'high',true,true],[166,'eco',true,false],[166,'standard',false,true],
        [110,'standard',true,false],[167,'standard',true,false],[537,'standard',true,false]
      ]){
        const body=await loadActor(id,quality,webgl,preview)
        lightBody(body,quality)
        const lines=[]
        body.traverse(m=>{
          if(!m.isOutline)return
          if(m.parent===body.suit||m.skeleton!==m.parent.skeleton||m.geometry!==m.parent.geometry||m.castShadow)
            throw Error('unexpected outline on '+id)
          lines.push(m)
        })
        if(!preview)skins+=lines.length
        const expected=webgl&&quality!=='eco'&&outline.heroes.includes(id)?[105,184].includes(id)?2:1:0
        if(lines.length!==expected)throw Error('outline count on '+id+' '+lines.length)
        if(id!==142&&id!==153)continue
        fadeBody(body,.5)
        if(lines.some(m=>m.visible))throw Error('visible while fading')
        fadeBody(body,1)
        scene.add(body)
        animate(body,await motion(id,'Idle'),.32)
        const full=coverage()
        if(!preview){
          camera.userData.lineup=true
          const card=coverage()
          camera.userData.lineup=false
          if(card>=full||coverage()!==full)throw Error('Lineup outline did not switch back on '+id)
        }
        for(const m of lines)m.visible=false
        const bare=coverage()
        samples.push(full-bare)
        scene.remove(body)
      }
      const kaizer=await loadActor(193,'standard',true)
      lightBody(kaizer,'standard')
      animate(kaizer,await motion(193,'Idle_Suit'),.35)
      scene.add(kaizer)
      // Isolate the plates and read both color and shadow coverage.
      kaizer.normal.visible=false
      const ages=[0,.17,.4,7.83,8,undefined]
      const phases=()=>ages.map(age=>{
        setArmor(kaizer,true,age)
        return coverage()
      })
      const plates=phases()
      scene.overrideMaterial=kaizer.suit.customDepthMaterial
      const depth=phases()
      scene.overrideMaterial=null
      setArmor(kaizer,false)
      if(coverage())throw Error('expired suit visible')
      for(const [quality,webgl] of [['eco',true],['high',false]]){
        const body=await loadActor(193,quality,webgl,true)
        lightBody(body,quality)
        setArmor(body,true,0)
        if(body.armorMask||body.suit.dissolve||!body.suit.visible)throw Error('unexpected fallback')
      }
      renderer.dispose()
      return {skins,samples,plates,depth}
    })
    assert.deepEqual(errors,[])
    assert.equal(result.skins,20)
    assert.ok(result.samples.every(v=>v>50),JSON.stringify(result))
    assert.ok(result.samples[0]>result.samples[2])
    for(const [empty,start,full,end,expired,held] of [result.plates,result.depth]){
      assert.equal(empty,0)
      assert.equal(expired,0)
      assert.equal(full,held)
      assert.ok(start>0&&start<full&&end>0&&end<full,JSON.stringify(result))
    }
    console.log(result)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
