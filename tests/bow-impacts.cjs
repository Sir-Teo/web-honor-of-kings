const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,canvas] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const hasTouch=width<1000,low=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(10000)
      const errors=[],loads=[]
      p.on('pageerror',e=>errors.push(e.stack))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('bow-hit-'))loads.push(r.url().split('/').pop())
      })
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const capture=async key=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'hit-'+key+width+'.jpg'})
      }
      const check=async(name,n)=>{
        try{await p.waitForFunction(([name,n])=>window.shown?.(name).length===n,[name,n])}
        catch(error){
          console.error(name,n,errors[0],await p.evaluate(key=>[window.shown?.(key).length,
            game.time,game.fx.filter(f=>f.solar),stage.children.filter(o=>o.visible&&o.name.startsWith('HouYi')).map(o=>o.name)],name))
          throw error
        }
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await p.selectOption('[name=quality]',quality)
      await press('.settings .gold')
      await press('#play')
      await press('.roster button:nth-child(3)')
      await p.evaluate(async canvas=>{
        if(canvas){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(type,...args){
            return this.id==='world'&&type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          if(objects.some(o=>o.name==='Burning Sun Arrow')){
            window.stage=this
            window.shown=name=>stage.children.filter(o=>o.name===name&&o.visible)
          }
          return add.apply(this,objects)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          game.bot=game.defend=()=>{}
          game.wave=Infinity
          const hero=game.player,enemy=game.heroes[5]
          Object.assign(hero,{x:40,y:50,ranks:[1,1,1],level:4})
          Object.assign(enemy,{x:46,y:50,hp:20000,max:20000})
          window.shoot=kind=>{
            game.time+=1
            hero.next=hero.busy=0
            if(kind==='volley'){
              Object.assign(hero,{multi:game.time+4,chastise:3,chastiseUntil:game.time+3})
              for(const [i,y] of [[6,48],[7,52]])Object.assign(game.heroes[i],{x:45.5,y})
            }
            if(kind==='sun')game.cast(hero,2,{x:1,y:0})
            else game.attack(hero,enemy)
            for(let i=0;i<60&&(game.shots.some(s=>s.bow)||game.sunArrows.length);i++)tick.call(game,1/60)
            const impacts=game.fx.filter(f=>f.solar===kind)
            if(!impacts.length)throw Error('No '+kind+' contact')
            window.hit=impacts.at(-1)
            game.time=hit.start+.035
            return impacts.length
          }
          shoot('basic')
        }
      },canvas)
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const first=low?'HouYi_hit_flare':'HouYi_hit_star'
      await check(first,1)
      assert.equal(await p.evaluate(()=>game.settings.quality),quality)
      assert.equal(await p.evaluate(()=>!!document.querySelector('#world').getContext('2d')),canvas)
      assert.ok(loads.includes('bow-hit-'+(low?4:3)+'.json'))
      assert.equal(loads.includes('bow-hit-flare.png'),low)
      assert.equal(loads.includes('bow-hit-fragment.png'),!low)
      await capture('basic')
      assert.equal(await p.evaluate(()=>shoot('volley')),3)
      await check(low?first:'HouYi_hit_spark',low?3:9)
      if(!low)await check('HouYi_hit_flash',3)
      await capture('volley')
      assert.equal(await p.evaluate(()=>shoot('sun')),1)
      const ring='HouYi_hit_wave'
      await check(ring,1)
      await check(first,low?3:2)
      if(!low)await check('HouYi_hit_fragment',5)
      const wave=()=>p.evaluate(key=>shown(key)[0].scale.x,ring)
      const start=await wave()
      await p.evaluate(()=>game.time=hit.start+.13)
      await p.waitForFunction(([key,start])=>shown(key)[0].scale.x>start,[ring,start])
      await capture('sun')
      await p.emulateMedia({reducedMotion:'reduce'})
      await check(first,1)
      await check('HouYi_hit_fragment',0)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await check(first,low?3:2)
      await p.evaluate(()=>{window.contact=hit.p;hit.p={x:95,y:5}})
      await check(ring,0)
      await check(first,0)
      await p.evaluate(()=>hit.p=contact)
      await check(ring,1)
      assert.equal(await p.evaluate(key=>stage.children.filter(o=>o.name===key).length,ring),1)
      await p.evaluate(()=>game.time=hit.start+.51)
      await check(ring,0)
      await check(first,0)
      assert.deepEqual(errors,[])
      console.log(width,quality,canvas?'Canvas':'WebGL','basic, three Volley impacts, phoenix, reduced motion and cleanup passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
