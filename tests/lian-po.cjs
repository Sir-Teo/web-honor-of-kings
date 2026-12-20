const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[844,390,true],[1280,720,false],[390,844,true]]){
      const p=await browser.newPage({hasTouch,viewport:{width,height}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.actor=models.get(player);window.clock=game.time;window.meshes=scene.children.filter(m=>m.visible).map(m=>m.name);renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.locator('.roster button').nth(3)[hasTouch?'tap':'click']()
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],cd:[8,0,0]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:9000,max:9000})
          }
          if(window.freeze)return
          tick.call(this,dt)
          if(window.stage==='pull'&&this.player.magma?.end-this.time<.55||
             this.fx.some(f=>f.slam&&f.slam===window.stage&&this.time-f.start>(f.slam==='finish'?.18:.09)))window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const stage=name=>p.evaluate(name=>{window.stage=name;window.freeze=false},name)
      const verify=async(name,...meshes)=>{
        await p.waitForFunction(()=>window.freeze&&window.clock===g.time)
        const visible=await p.evaluate(()=>window.meshes)
        for(const mesh of meshes)assert.ok(visible.includes(mesh),name+' missing '+mesh)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/lian-'+name+width+'.jpg'})
      }
      await stage('pull')
      await cast(1)
      await verify('pull','zeze_van_Plane001b','xuanzeyuanhuan_van_01')
      await p.waitForFunction(()=>g.player.magma&&g.player.cd[0]===0&&actor.last==="Spell2_Suit")
      await stage('magma')
      await verify('magma','dimian_CPxs_rmx_003','zeze_van_Plane001','baodian')
      await stage('finish')
      if(!hasTouch)await p.mouse.move(720,360)
      await cast(2)
      await p.waitForFunction(()=>g.player.tremor&&meshes.includes('xuan_van_03_2'))
      await p.waitForFunction(()=>g.player.tremor?.stage===1)
      const start=await p.evaluate(()=>g.player.y)
      const client=await p.context().newCDPSession(p)
      if(hasTouch){
        const {x,y,width,height}=await p.locator('#stick').boundingBox()
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+.8*height}]})
      }else await p.keyboard.down('s')
      await p.waitForFunction(start=>g.player.y>start+.5&&g.player.tremor?.stage===2,start)
      if(hasTouch)await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('s')
      await p.waitForFunction(()=>g.heroes[5].launchedUntil>g.time&&!g.player.tremor)
      await verify('finish','dimian_CPxs_rmx_003','zeze_van_Plane001','fangpian_van_01')
      assert.ok(!await p.evaluate(()=>meshes.includes('xuan_van_03_2')))
      await stage('ram')
      await p.waitForFunction(()=>g.player.busy<g.time)
      await cast(0)
      await verify('ram','nengliangzhao_van_02','fangpian_van_01')
      assert.deepEqual(errors,[])
      console.log(hasTouch?'Touch':'Keyboard','Magma reset, Tremor steering and launch OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
