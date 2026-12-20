const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [role,width,height,flat] of [
      ['clash',1280,720,false],['mid',740,320,false],['farm',844,390,false],
      ['jungle',390,844,true],['roam',740,320,true],['clash',844,390,true]
    ]){
      const touch=width<1000,page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(key,...args){
          if(key.startsWith('webgl'))return null
          return get.call(this,key,...args)
        }
      })
      const press=s=>touch?page.tap(s):page.click(s)
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('    if(opening)opening.update(reduced.matches,ending)',
          '    opening.update(reduced.matches,ending);window.layer=opening.group;window.flat=!renderer;window.motion=reduced.matches;window.frame=game.time;window.project=screen')
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#lanePick')
      await press('[data-position="'+role+'"]')
      await press('#applyLane')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          game.time=4.25
          window.state=()=>layer.children.filter(m=>m.visible).map(m=>[m.name,...m.position.toArray(),m.rotation.z,m.material.opacity])
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game&&window.frame===game.time&&window.layer?.visible)
      const canvas=await page.evaluate(()=>flat)
      if(flat)assert.ok(canvas)
      const a=await page.evaluate(()=>state())
      assert.ok(a.some(([name])=>name==='Opening '+role))
      assert.equal(a.filter(([name])=>name===(role==='clash'?'Signal_JianTou02':'fangpian_van_01')).length,role==='clash'?4:8)
      const mode=canvas?'canvas':'gl'
      if(canvas){
        // Read a real screenshot. Reading the game canvas directly can
        // force WebKit to flush pending copies, hiding a blend regression.
        const pixels=await page.screenshot()
        const peak=await page.evaluate(async data=>{
          const image=new Image()
          image.src='data:image/png;base64,'+data
          await image.decode()
          const pos=layer.children[1].position
          const [x,y]=project({x:pos.x,y:pos.z},pos.y)
          const ctx=document.createElement('canvas').getContext('2d')
          ctx.drawImage(image,x-5,y-5,10,10,0,0,10,10)
          return Math.max(...ctx.getImageData(0,0,10,10).data.filter((_,i)=>i%4===0))
        },pixels.toString('base64'))
        assert.ok(peak>135,role+' emblem disappeared under its ring, peak red '+peak)
      }
      if(process.env.CAPTURE)await page.screenshot({path:(process.env.BOW_CAPTURE||'.work/lane-')+width+'-'+role+'-'+mode+'.jpg'})
      const step=async t=>{
        await page.evaluate(t=>game.time=t,t)
        await page.waitForFunction(()=>frame===game.time)
        return page.evaluate(()=>state())
      }
      assert.notDeepEqual(await step(4.5),a)
      await page.keyboard.press('End')
      await page.waitForFunction(()=>game.input.order&&layer.visible)
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.waitForFunction(()=>motion)
      const still=await step(5)
      assert.deepEqual(await step(6),still)
      await page.evaluate(()=>game.player.lastFight=game.time)
      await page.waitForFunction(()=>!layer.visible)
      assert.deepEqual(errors,[])
      console.log(width,role,mode,'role badge, moving arrows, auto route, reduced motion and combat dismissal passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
