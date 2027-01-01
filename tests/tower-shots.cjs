const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat,missing] of [
      [1280,720,'high'],[390,844,'eco'],[844,390,'standard',true],[740,320,'standard',false,true]
    ]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'no-preference'})
      const errors=[],requests=[]
      p.setDefaultTimeout(18000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('request',r=>requests.push(r.url().split('/').at(-1)))
      if(missing)await p.route('**/tower-shot.json',r=>r.abort())
      await p.route('**/field.js',async r=>{
        const response=await r.fetch()
        const body=(await response.text()).replace('const skillScene=renderer?scene:new T.Scene()',
          'const skillScene=window.effects=renderer?scene:new T.Scene()')
        await r.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>width<1000?p.tap(s):p.click(s)
      await press('#settings')
      await p.selectOption('[name=quality]',quality)
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async flat=>{
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(type,...args){
            return this.id==='world'&&type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const context=CanvasRenderingContext2D.prototype,draw=context.drawImage
        context.drawImage=function(image,...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&image.src?.endsWith('/defense-red.png'))window.fallback=true
          return draw.call(this,image,...args)
        }
        window.nodes=()=>effects.children.filter(m=>m.name.startsWith('jianta_')&&m.visible)
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.time=10
          window.tower=this.defenses.find(u=>u.team===(flat?0:1)&&u.tier===3&&u.lane===1)
          const target=flat?this.heroes[5]:this.player
          if(flat)Object.assign(this.player,{x:tower.x+3,y:tower.y+2})
          Object.assign(target,{x:tower.x+(flat?7:-7),y:tower.y+(flat?-5:5)})
          Object.assign(tower,{focus:target,focusAt:9,chain:2})
          this.attack(tower,target)
          window.advanceTower=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          advanceTower(2)
        }
      },!!flat)
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!missing){
        await p.waitForFunction(key=>nodes().length===1&&nodes()[0].name===key,flat?'jianta_xvli_B_01':'jianta_xvli_A_01')
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'tower-charge'+width+'.jpg'})
      }
      await p.evaluate(()=>advanceTower(14))
      if(missing)await p.waitForFunction(()=>window.fallback)
      else{
        const prefix=flat?'jianta_fly_B_0':'jianta_fly_A_0'
        const name=prefix+'2'
        await p.waitForFunction(key=>nodes().some(m=>m.name===key),name)
        const mesh=await p.evaluate(()=>nodes().map(m=>({
          name:m.name,valid:m.geometry.attributes.position.array.every(Number.isFinite)&&m.position.toArray().every(Number.isFinite)
        })))
        assert.ok(mesh.every(m=>m.valid))
        assert.equal(mesh.some(m=>m.name.endsWith('_trail')),quality!=='eco')
        assert.equal(requests.includes('tower-shot-trail.png'),quality!=='eco')
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+'tower-flight'+width+'.jpg'})
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.waitForFunction(key=>nodes().length===1&&nodes()[0].name===key,name)
        for(const [count,stage] of [[1,1],[2,1],[4,2],[5,3],[6,3]]){
          await p.evaluate(n=>{
            game.shots=[]
            Object.assign(tower,{chain:n-1,busy:0,next:0})
            game.attack(tower,tower.focus)
            advanceTower(16)
          },count)
          await p.waitForFunction(key=>nodes().length===1&&nodes()[0].name===key,prefix+stage)
        }
        for(const kind of ['base','fountain']){
          const variant=kind==='base'?(flat?'L_01':'L_02'):(flat?'S_01':'M_02')
          const key='jianta_fly_'+variant
          await p.evaluate(async kind=>{
            const {defendFountain}=await import('./fountain.js')
            const {fountains}=await import('./assets/terrain/fountain.js')
            const v=tower.focus,team=tower.team,d=game.bases[team]
            game.shots=[]
            if(kind==='base'){
              Object.assign(v,{x:d.x+(team?-7:7),y:d.y})
              game.attack(d,v)
            }else{
              Object.assign(v,fountains[team])
              defendFountain(game,game.springs[team])
            }
            if(team===0)Object.assign(game.player,{x:v.x+2,y:v.y})
            advanceTower(8)
          },kind)
          await p.waitForFunction(key=>nodes().length===1&&nodes()[0].name===key,key)
          await p.emulateMedia({reducedMotion:'no-preference'})
          if(quality!=='eco')await p.waitForFunction(key=>nodes().some(m=>m.name===key+'_trail'),key)
          assert.ok(await p.evaluate(()=>nodes().every(m=>m.geometry.attributes.position.array.every(Number.isFinite))))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/'+kind+'-bolt'+width+'.jpg'})
          await p.emulateMedia({reducedMotion:'reduce'})
          await p.waitForFunction(key=>nodes().length===1&&nodes()[0].name===key,key)
        }
        await p.emulateMedia({reducedMotion:'no-preference'})
        await p.evaluate(()=>{game.shots=[]})
        await p.waitForFunction(()=>nodes().length===0)
      }
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,flat?'Canvas':'WebGL',missing?'fallback':'trails and charge')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
