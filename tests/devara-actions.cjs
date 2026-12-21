const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844]]){
      const touch=width<800
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(width===390)await p.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:original.call(this,type,...args)
        }
      })
      const patch=(name,before,after)=>p.route('**/'+name+'.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace(before,after)
        await route.fulfill({response,body})
      })
      await patch('client','renderer.render(scene,camera)',
        'renderer.render(scene,camera);window.manualPose=opening&&entrance.manual?entrance.action:null')
      await patch('field','    poseActors(t,visible)\n',
        '    poseActors(t,visible);window.actor=models.get(player);window.stamp=t;window.webgl=!!renderer\n')
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await p.waitForSelector('#heroActions:visible')
      for(const [key,name] of [['3','Spell1_Rest'],['4','Spell3_1']]){
        if(touch){
          await press('#heroActions')
          await press('[data-action="'+name+'"]')
        }else{
          await p.keyboard.press('v')
          await p.keyboard.press(key)
        }
        await p.waitForFunction(n=>window.manualPose===n,name)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/preview-'+name+width+'.jpg'})
        await p.waitForFunction(()=>manualPose===null)
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(!window.g)window.g=this
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.actor?.last==='Idle')
      if(width===390)assert.equal(await p.evaluate(()=>webgl),false)
      const sample=async t=>{
        await p.evaluate(t=>g.time=t,t)
        await p.waitForFunction(t=>stamp===t,t)
        return p.evaluate(()=>[actor.last,actor.since])
      }
      assert.equal((await sample(9.75))[0],'Idle')
      assert.equal((await sample(9.76))[0],'Rest')
      assert.equal((await sample(17.45))[0],'Rest')
      const [name,since]=await sample(17.51)
      assert.equal(name,'Idle')
      assert.ok(Math.abs(since-17.253)<.01,since)
      assert.deepEqual(errors,[])
      console.log(width,'Devara actions, auto rest and idle return passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
