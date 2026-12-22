const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(8000)
      // Fix the two enemy slots, leaving the normal match and renderer intact.
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('  return pool\n}',`
          const order=[142,169,105,538,174,153,167,106,114]
          return order.map(id=>{
            const h=heroes.find(h=>h.id===id)
            return id===167?{...h,lane:'Clash Lane'}:h
          }).concat(pool.filter(h=>!order.includes(h.id)))
        }`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          window.bodyFor=u=>models.get(u)
          window.slash=()=>scene.children.some(m=>m.visible&&m.name==='daoguang_wjf_lanlingwang_01')
          renderer.render(scene,camera)`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {advanceSweep}=await import('./dash-sweep.js')
        const {splitSelect}=await import('./gao-motion.js')
        const {splitContact}=await import('./double-motion.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=1
          this.input.camera={x:50,y:50}
          Object.assign(this.player,{x:50,y:50})
          for(const [id,slot] of [[153,0],[167,1]]){
            const u=this.heroes.find(h=>h.hero.id===id)
            if(u.team!==1)throw Error('Expected enemy '+id)
            Object.assign(u,{x:47,y:50,ranks:[1,1,1]})
            if(!this.cast(u,slot,{x:1,y:0}))throw Error('Failed cast '+id)
            if(id===153){
              this.bot=this.defend=()=>{}
              this.wave=Infinity
              tick.call(this,splitSelect)
            }
            if(id===167){
              // At Gao's contact frame, Wukong has crossed the gap
              // after his approach delay. Stop with both doubles visible.
              this.time+=splitContact
              advanceSweep(this,u)
            }
            if(!u.double)throw Error('Missing double '+id)
            u.x=70
          }
          window.casters=this.heroes.filter(h=>h.double)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.bodyFor&&window.casters?.length===2)
      const check=async(caster,double)=>p.waitForFunction(([caster,double])=>
        casters.every(h=>bodyFor(h)?.visible===caster&&bodyFor(h).double.visible===double)&&slash()===double,
        [caster,double])
      await check(false,true)
      await p.waitForFunction(()=>{
        const model=bodyFor(casters.find(h=>h.hero.id===153))
        const {tracks,rows}=model.clips.Atk5
        let i=0
        return tracks.every(([key,prop])=>{
          const value=model.double.bones[key][prop]
          const expected=value.clone().fromArray(rows[7],i)
          i+=value.toArray().length
          return prop==='quaternion'?value.angleTo(expected.normalize())<.001:value.distanceTo(expected)<.001
        })
      })
      await p.evaluate(()=>{
        Object.assign(game.player,{x:10,y:90})
        for(const h of casters)Object.assign(h,{x:50,revealed:2})
      })
      await check(true,false)
      await p.evaluate(()=>game.scout(game.player,{x:50,y:50},3,.2))
      await check(true,true)
      await p.evaluate(()=>game.time+=.21)
      await check(true,false)
      await p.evaluate(()=>{
        Object.assign(game.player,{x:50,y:50})
        game.time=Math.max(...casters.map(u=>u.double.start))+.5
        for(const h of casters)Object.assign(h,{x:70,revealed:0})
      })
      await check(false,false)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Wukong, Gao and Split slash follow team sight')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
