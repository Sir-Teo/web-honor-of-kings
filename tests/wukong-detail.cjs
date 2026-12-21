const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [quality,width,height] of [['standard',1280,720],['eco',740,320],['eco',390,844],['high',960,640]]){
      const touch=width<800,canvas=width===390
      const reduced=width===740
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:reduced?'reduce':'no-preference'})
      p.setDefaultTimeout(18000)
      const errors=[],loads=new Set()
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        loads.add(r.url().split('/').at(-1))
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.addInitScript(({quality,canvas})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality,sound:false}))
        if(!canvas)return
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      },{quality,canvas})
      for(const [file,before,after] of [
        ['client','model=body;idle=clip','window.preview=body;model=body;idle=clip'],
        ['field','    poseActors(t,visible)\n','    poseActors(t,visible);window.actor=models.get(player);window.webGL=!!renderer\n']
      ])await p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        let body=(await response.text()).replace(before,after)
        if(file==='client')body=body.replace('let t=(now-played)/1000',`
          if(pick.id===167&&skillSlot===1&&window.age!=null)now=skillStart+window.age
          let t=(now-played)/1000`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wukong")')
      await p.waitForFunction(()=>window.preview?.getObjectByName('Furious Advance double'))
      const expected=quality==='eco'?797:2978
      const meshes=stage=>p.evaluate(stage=>{
        const model=stage?preview:actor,copy=stage?model.getObjectByName('Furious Advance double'):model.double
        const part=b=>b.children.find(c=>c.isSkinnedMesh)
        return [part(model).geometry.index.count/3,part(copy).geometry.index.count/3,
          part(model).material.map===part(copy).material.map,
          model.getObjectByName('Bip001 Prop1')!==copy.getObjectByName('Bip001 Prop1')]
      },stage)
      assert.deepEqual(await meshes(true),[expected,expected,true,true])
      if(process.env.CAPTURE)await p.locator('.stage').screenshot({path:'.work/wu-detail-menu'+width+'.jpg'})
      await p.evaluate(()=>window.age=120)
      if(touch)await press('.skills button[title="Furious Advance"]')
      else await p.keyboard.press('e')
      await p.waitForFunction(()=>preview.getObjectByName('Furious Advance smoke')?.visible)
      assert.ok(await p.evaluate(()=>!preview.getObjectByName('Furious Advance double').visible))
      const capture=async phase=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+phase+width+'.jpg'})
      }
      await capture('approach')
      await p.evaluate(()=>window.age=390)
      await p.waitForFunction(()=>preview.getObjectByName('Furious Advance double').visible)
      assert.ok(await p.evaluate(()=>preview.getObjectByName('Furious Advance smoke').visible))
      await capture('vault')
      await p.evaluate(()=>window.age=520)
      await p.waitForFunction(()=>preview.getObjectByName('Furious Advance flash')?.visible)
      const counts=await p.evaluate(()=>['arc','dust','flash'].map(key=>{
        const m=preview.getObjectByName('Furious Advance '+key)
        return m.visible?m.geometry.drawRange.count/6:0
      }))
      assert.deepEqual(counts,reduced?[0,0,1]:[1,5,1])
      await capture('impact')
      await p.evaluate(()=>window.age=750)
      await p.waitForFunction(()=>!preview.getObjectByName('Furious Advance double').visible&&
        !preview.getObjectByName('Furious Advance smoke').visible&&!preview.getObjectByName('Furious Advance flash').visible)
      await p.evaluate(()=>window.age=null)
      const execute=canvas||quality==='high'
      await p.evaluate(async execute=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.g){
            window.g=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:20000,max:20000})
            if(execute){
              window.victim=this.add(1,'minion',{x:53,y:50},10000,0,1)
              Object.assign(victim,{hp:1400,skin:'warrior1'})
            }
          }
          if(this.player.leap&&this.time-this.player.leap.start>.22)return
          tick.call(this,dt)
        }
      },execute)
      await press('.confirm button')
      await p.waitForFunction(()=>window.actor?.staff&&window.g?.time>0)
      if(canvas)assert.equal(await p.evaluate(()=>window.webGL),false)
      assert.deepEqual(await meshes(false),[expected,expected,true,true])
      if(touch)await press('.spell.s1')
      else{await p.mouse.move(width*.7,height/2);await p.keyboard.press('e')}
      await p.waitForFunction(()=>actor.double.visible&&actor.last==='Spell2_2'&&g.time-g.player.leap.start>.22)
      assert.ok(await p.evaluate(()=>g.player.x>g.player.double.x))
      const type=execute?'DoubleExecute':'DoubleStrike'
      assert.ok(await p.evaluate(type=>actor.double.last===type&&actor.double.baseClip===actor.clips[type],type))
      assert.ok(await p.evaluate(()=>Math.abs(actor.double.doubleMaterial.opacity-.44)<.001))
      if(execute)assert.ok(await p.evaluate(()=>!victim.hp&&g.heroes[5].hp===20000))
      else assert.ok(await p.evaluate(()=>g.heroes[5].hp<20000))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wu-detail-battle'+width+'.jpg'})
      assert.equal(loads.has('167-low.json'),quality==='eco')
      assert.equal(loads.has('167.json'),quality!=='eco')
      assert.ok(loads.has('167-body.png'))
      assert.deepEqual(errors,[])
      console.log(width,quality,expected,'triangles per body in selection, battle and double')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
