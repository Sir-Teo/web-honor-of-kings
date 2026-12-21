const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000,eco=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[],downloads=[]
      p.setDefaultTimeout(12000)
      p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('/assets/roam-'))downloads.push(r.url().split('/').pop())
      })
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
      },{quality,flat})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',`{
          skills.draw(hidden,visible,models,reduced.matches,aspect)
          window.parts=skillScene.children.filter(o=>o.visible&&/^(GuWuZhiDun|ms_CPmj_WF_mmy_091)/.test(o.name))
          window.names=parts.map(o=>o.name)
          window.ready=!!fx.roamAura
        }`)
        await route.fulfill({response,body})
      })
      const snap=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/roam-'+name+'-'+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {purchase,indexOf,sell}=await import('./equipment.js')
        const {roamTick}=await import('./roaming.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          window.hero=Object.assign(this.player,{x:50,y:50})
          window.ally=Object.assign(this.heroes[1],{x:53,y:50,gold:10000})
          window.friend=Object.assign(this.heroes[2],{x:50,y:60})
          window.buy=id=>{
            if(ally.bag.length)sell(ally,0)
            if(!purchase(ally,indexOf(id)))throw Error('purchase failed')
          }
          window.at=t=>{g.time=t;roamTick(g,0)}
          at(20)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.parts)
      assert.deepEqual(downloads,[])
      await p.evaluate(()=>{buy(1701);at(21)})
      await p.waitForFunction(()=>ready)
      assert.equal(await p.evaluate(()=>names.length),0)
      await p.evaluate(()=>{buy(1714);at(22);at(22.35)})
      await p.waitForFunction(()=>names.includes('GuWuZhiDun'))
      const badge=p.locator('#buffs [data-effect=sharedAura]')
      await badge.waitFor()
      assert.deepEqual(await p.evaluate(()=>[parts.length,hero.auraDefense,parts[0].position.y]),[1,18,1])
      await snap('guardian')
      await p.evaluate(()=>{at(23.3)})
      await p.waitForFunction(()=>!names.length)
      assert.ok(await badge.isVisible())
      await p.evaluate(()=>{ally.x=67;at(24)})
      await badge.waitFor({state:'hidden'})
      await p.evaluate(()=>{ally.x=53;buy(1711);at(25);at(25.5)})
      await badge.waitFor()
      assert.deepEqual(await p.evaluate(()=>[hero.auraSpeed,names.length]),[6,0])
      await p.evaluate(()=>{ally.x=67;at(51);ally.x=53;at(52);at(52.52)})
      await p.waitForFunction(()=>names.includes('ms_CPmj_WF_mmy_091'))
      await snap('agility')
      await p.evaluate(()=>{friend.y=53;at(52.55);at(52.73)})
      await p.waitForFunction(()=>parts.length===2)
      const offsets=await p.evaluate(()=>parts.map(m=>m.material.map.offset.x))
      assert.notEqual(offsets[0],offsets[1])
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>parts.length===2&&parts.every(m=>!m.material.alphaMap.offset.x))
      assert.equal(await p.evaluate(()=>new Set(parts.map(m=>m.material.map.offset.x)).size),1)
      await p.evaluate(()=>{at(54)})
      await p.waitForFunction(()=>!parts.length)
      await p.evaluate(()=>{
        const [carrier,receiver]=g.heroes.slice(5)
        Object.assign(carrier,{x:55,y:50,gold:5000})
        Object.assign(receiver,{x:52,y:50,hiddenUntil:58,revealed:0})
        window.receiver=receiver
        window.ally=carrier
        buy(1714)
        at(55)
        at(55.25)
      })
      await p.waitForFunction(()=>g.concealed(receiver,hero.team)&&receiver.sharedAura==='Guardian'&&!parts.length)
      await p.evaluate(()=>{receiver.hiddenUntil=0;at(55.3)})
      await p.waitForFunction(()=>names.includes('GuWuZhiDun'))
      await p.evaluate(()=>{receiver.hiddenUntil=58;at(55.4)})
      await p.waitForFunction(()=>!parts.length)
      assert.ok(downloads.includes('roam-aura.json'))
      assert.deepEqual(errors,[])
      console.log(width,height,quality,flat?'Canvas':'WebGL','shared auras OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
