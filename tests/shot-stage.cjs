const ribbons=require('../web/assets/lightning.json').map(m=>m.name)
const launchBrowser=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const names={
  106:'zhongxin01',109:'ms_CPgt_wlt_124',110:'110_jialouluo_spell01_yu4_Mid',
  112:'chongjibo_van_01',118:'ms_CPgt_zy_010',142:'yanqiu_van_01',152:'fangpian_van_03',
  169:'jian_dr_02',174:'Ray_a_0022',184:'plane_ryan_008'
}
async function run(){
  const browser=await launchBrowser()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(7000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`
            renderer.render(scene,camera)
            window.cells=()=>model.children.filter(m=>m.name==='Ray_a_0022'&&m.visible).map(m=>{
              const {offset,repeat}=m.material.map
              return [offset.x,offset.y,repeat.x,repeat.y]
            })
            window.edge=name=>{
              const point=model.position.clone()
              let edge=0
              for(const m of model.children.filter(m=>m.name===name&&m.visible)){
                for(let j=0;j<m.geometry.attributes.position.count;j++){
                  m.getVertexPosition(j,point).applyMatrix4(m.matrixWorld).project(camera)
                  edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y))
                }
              }
              return edge
            }
            if(model.showSkill)window.state={id:pick.id,index:attacking?attackIndex:null,t,
              names:model.children.filter(m=>m.isMesh&&!m.isSkinnedMesh&&m.visible).map(m=>m.name)}
          `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await p.waitForFunction(()=>window.state?.id===537)
      const hands=await p.evaluate(async()=>(await import('./devara.js')).thunderHands[0])
      for(const [i,[frame]] of hands.entries()){
        if(i===4){
          const box=await p.locator('.stage canvas').boundingBox()
          await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
          await p.mouse.down()
          await p.mouse.move(box.x+box.width/2-100,box.y+box.height/2)
          await p.mouse.up()
        }
        const release=frame/30
        await p.evaluate(t=>window.sample=t,release-.01)
        if(hasTouch)await press('.stage canvas')
        else await p.keyboard.press('Space')
        for(const age of [-.01,.06,.36]){
          await p.evaluate(t=>window.sample=t,release+age)
          await p.waitForFunction(([i,t])=>state.index===i&&Math.abs(state.t-t)<1e-5,[i,release+age])
          const bounds=await p.evaluate(names=>state.names.filter(n=>names.includes(n)).map(edge),ribbons)
          assert.equal(bounds.length,i>=4&&age===.06?1:0)
          assert.ok(bounds.every(b=>b>0&&b<=1),JSON.stringify({i,width,bounds}))
          if(process.env.CAPTURE&&age===.06&&i>=4)await p.screenshot({path:'.work/bolt-stage'+width+'-'+i+'.jpg'})
        }
      }
      const heroes=await p.evaluate(async()=>{
        const {heroes,attackClips}=await import('./heroes.js')
        const {launches}=await import('./ranged.js')
        return heroes.filter(h=>launches[h.id]).map(h=>[h.name,h.id,attackClips(h.id).map((_,i)=>launches[h.id][i]?.[0]??6)])
      })
      assert.equal(heroes.length,10)
      let total=0
      for(const [hero,id,frames] of heroes){
        await press('.roster button:has-text("'+hero+'")')
        await p.waitForFunction(id=>window.state?.id===id,id)
        for(const [index,frame] of frames.entries()){
          const release=frame/30,mesh=names[id]
          const check=async(age,count)=>{
            await p.evaluate(t=>window.sample=t,release+age)
            await p.waitForFunction(([i,t])=>state.index===i&&Math.abs(state.t-t)<1e-5,[index,release+age])
            const [visible,bound]=await p.evaluate(name=>[state.names,edge(name)],mesh)
            if(id===112&&index===2){
              assert.equal(visible.includes('ms_CPmj_lzq_006'),age<1.72)
              assert.equal(visible.includes('ms_CPmj_lzq_007'),[0,.6,37/30].some(t=>age>=t&&age<t+.12))
            }
            if(id===106&&count){
              assert.equal(visible.filter(n=>n==='zhongxin02').length,age===.19||age===.35?2:1)
              assert.ok(!visible.includes('meteor'))
              count=Math.min(3,1+Math.floor(age*25))
            }
            assert.ok(bound<=1,JSON.stringify({hero,index,age,width,bound}))
            assert.equal(visible.filter(n=>n===mesh).length,count,JSON.stringify({hero,index,age,visible}))
          }
          await p.evaluate(t=>window.sample=t,release-.01)
          if(hasTouch)await press('.stage canvas')
          else await p.keyboard.press('Space')
          await check(-.01,0)
          const double=id===174&&index===3,burst=id===112&&index===2
          if(double){await check(.131,1);await check(.133,2)}
          const icicles=id===152&&index===2
          if(icicles){
            await check(.099,1)
            await check(.101,2)
            await check(.201,3)
          }
          await check(.19,id===169&&index===1?3:double||burst||icicles?2:1)
          if(process.env.CAPTURE&&index===frames.length-1)await p.screenshot({path:'.work/shot-'+width+'-'+id+'.jpg'})
          if(double){
            assert.deepEqual(await p.evaluate(()=>cells()),[[0,.5,.5,.25],[0,.75,.5,.25]])
          }
          if(burst){
            await check(.46,2)
            await check(.64,2)
            await check(37/30+.04,2)
            if(process.env.CAPTURE)await p.screenshot({path:'.work/burst-'+width+'.jpg'})
          }
          if(index===frames.length-1){
            const box=await p.locator('.stage canvas').boundingBox()
            const x=box.x+box.width/2,y=box.y+box.height/2
            await p.mouse.move(x,y)
            await p.mouse.down()
            await p.mouse.move(x-90,y)
            await p.mouse.up()
            await check(.35,id===169?3:double||burst?2:1)
          }
          if(burst){
            await check(1.55,2)
            await check(1.7,1)
            await check(1.86,0)
          }
          // Cai Yan's projectile disappears at +380 ms. The last pose
          // holds through the hit flash until +600 ms.
          if(double)await check(.59,1)
          await check(double?.593:icicles?.661:burst?1.725:id===184&&index===3?.39:.59,0)
          total++
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,height,total,'ranged attack releases and cleanup passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
