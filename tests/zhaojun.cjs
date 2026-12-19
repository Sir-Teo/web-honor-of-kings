const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(10)')
      await p.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          if(objects.some(m=>m.name==='Bingzhui_CPxs_kx_001'||m.name==='fangpian_van_03'))window.stage=this
          return add.apply(this,objects)
        }
        window.countIce=name=>stage.children.filter(m=>m.name===name&&m.visible).length
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,hits:2,level:4,ranks:[2,1,1]})
            window.target=this.heroes[5]
            Object.assign(target,{x:55,y:50,hp:20000,max:20000})
            window.step=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          }
          if(!window.freezeTime)tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForSelector('#attack.empowered')
      if(hasTouch)await press('.spell.s2')
      else{
        await p.mouse.move(770,360)
        await p.keyboard.press('r')
      }
      await p.waitForFunction(()=>game.fx.some(f=>f.kind==='winter')&&game.heroes[5].frostEnd>game.time)
      await p.evaluate(()=>{
        window.freezeTime=true
        const storm=game.fx.find(f=>f.kind==='winter')
        while((game.time-storm.start)%.5<.36||(game.time-storm.start)%.5>.41)step(1)
      })
      const snap=async tag=>{
        if(process.env.ICE_CAPTURE)await p.screenshot({path:process.env.ICE_CAPTURE+width+tag+'.jpg'})
      }
      await p.waitForFunction(()=>window.stage&&countIce('Bingzhui_CPxs_kx_001')===1)
      await snap('storm')
      await p.evaluate(()=>{
        game.player.busy=0
        game.attack(game.player,target)
        step(2)
      })
      await p.waitForFunction(()=>countIce('fangpian_van_03')===3)
      await snap('attack')
      assert.equal(await p.evaluate(()=>game.player.hits),3)
      await p.evaluate(()=>{
        step(158)
        game.cast(game.player,1,{x:1,y:0,distance:5})
        step(28)
      })
      await p.waitForFunction(()=>target.frozen>game.time&&countIce('Bingzhui_CPxs_kx_001')===5)
      assert.equal(await p.evaluate(()=>countIce('fangpian_van_03')),0)
      await snap('prison')
      await p.evaluate(()=>{target.common='cleanse';game.useCommon(target)})
      await p.waitForFunction(()=>countIce('Bingzhui_CPxs_kx_001')===0)
      await p.evaluate(()=>window.freezeTime=false)
      await p.waitForFunction(()=>!document.querySelector('#attack').classList.contains('empowered'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Winter Is Here and icicles OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
