const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

function cases(quality){
  const low=quality==='eco',edge=['edge','trail'],staff=[low?'staff-low':'staff']
  const axe=low?['axe-blade','axe-edge']:['axe-blade','axe-edge','axe-halo','axe-shadow']
  const blade=low?['shadow-blade']:['shadow-base','shadow-blade','shadow-glow']
  return [
    ['Arthur',166,'arthur',[10,10],[['arthur'],['arthur']],1],
    ['Gao Changgong',153,'gao',[9,9,9],[blade,blade,low?['shadow-ray']:['shadow-flare','shadow-ray','shadow-trail']],low?2:5],
    ['Dian Wei',129,'dian',[9,9,9],[axe,axe,axe],axe.length],
    ['Wukong',167,'wukong',[8,10,8],[staff,staff,low?['thrust-low']:['rays','thrust']],low?2:4],
    ['Wuyan',117,'hammer',[8,9,19,9],[['hammer'],[low?'hammer-low':'hammer'],low?['ring','ring','shock','shock']:['ring','ring','shock'],[low?'hammer-low':'hammer']],low?4:3],
    ['Lu Bu',123,'halberd',[9,10,9,9],[edge,edge,low?['core','point']:['core','point','shadow'],['heavy-edge','heavy-trail']],low?8:9]
  ]
}

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      for(const [hero,id,group,frames,layers,files] of cases(quality)){
        const touch=width<1000
        const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
        const errors=[],maps=new Set()
        p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
        p.on('response',r=>{
          if(r.status()>=400)errors.push(r.url())
          if(r.url().includes(id===123?'assets/halberd-attack-':'assets/swing-'))maps.add(r.url().split('/').pop())
        })
        p.setDefaultTimeout(9000)
        const press=s=>touch?p.tap(s):p.click(s)
        const snap=async label=>{
          if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'lu-'+width+'-'+label+'.jpg'})
        }
        await p.addInitScript(({quality,flat})=>{
          localStorage.setItem('hok.preferences',JSON.stringify({quality}))
          if(flat){
            const proto=HTMLCanvasElement.prototype,get=proto.getContext
            proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
          }
          window.strips=scene=>{
            const labels=[]
            scene.traverseVisible(o=>{
              if(o.name?.startsWith('LuBu_'))labels.push(o.name.slice(5))
              if(o.name?.startsWith('swing-'))labels.push(o.name.slice(6))
            })
            return labels.sort()
          }
        },{quality,flat})
        await p.route('**/client.js',async route=>{
          const response=await route.fetch()
          // Begin on the tested hero so the initial Arthur preview cannot
          // race selection and add a second weapon's texture to the count.
          const body=(await response.text()).replace('if(setup)pick=setup.pick',
            `if(setup)pick=setup.pick;else pick=heroes.find(h=>h.id===${id})`)
            .replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
            .replace('renderer.render(scene,camera)',`
              renderer.render(scene,camera)
              if(model.showSkill&&pick.id===${id})window.state={index:attacking?attackIndex:null,t,
                flat:!renderer.isWebGLRenderer,names:strips(model)}`)
          await route.fulfill({response,body})
        })
        await p.route('**/field.js',async route=>{
          const response=await route.fetch()
          const body=(await response.text()).replace('radar.draw(ctx,left,top',`
            if(fx.${group})window.fieldState={time:game.time,names:strips(skillScene),flat:!!flat}
            radar.draw(ctx,left,top`)
          await route.fulfill({response,body})
        })
        await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
        await press('#play')
        await press('.roster button:has-text("'+hero+'")')
        await p.waitForFunction(()=>window.state)
        assert.equal(await p.evaluate(()=>state.flat),flat)
        assert.equal(maps.size,files,hero+' '+quality+' '+[...maps])
        for(const [i,frame] of frames.entries()){
          await p.evaluate(()=>window.sample=.07)
          if(touch)await press('.stage canvas')
          else await p.keyboard.press('Space')
          await p.waitForFunction(i=>state.index===i,i)
          assert.deepEqual(await p.evaluate(()=>state.names),[])
          await p.evaluate(f=>window.sample=f/30,frame)
          await p.waitForFunction(()=>Math.abs(state.t-sample)<.0001)
          assert.deepEqual(await p.evaluate(()=>state.names),layers[i])
          await snap(id+'-menu'+i)
          await p.evaluate(()=>window.sample=1.15)
          await p.waitForFunction(()=>state.t>1.1&&!state.names.length)
        }
        await p.evaluate(async()=>{
          const {Match}=await import('./game.js')
          const advance=Match.prototype.tick
          Match.prototype.tick=function(){
            if(window.game)return
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            const u=this.player,v=this.heroes[5]
            Object.assign(u,{x:50,y:50,bonus:{crit:0}})
            Object.assign(v,{x:53,y:50,hp:20000,max:20000,shield:0})
            window.swing=(i,long=false)=>{
              this.time+=1.1
              u.bonus.crit=i===3?100:0
              if(u.hero.id===117&&i===2)u.hammer=this.time+2
              if(long){
                Object.assign(u,{rage:6,rageEnd:this.time+.01,range:5.3})
                v.x=u.x+5.3
              }
              this.attack(u,v)
              const hp=v.hp
              advance.call(this,this.shots[0].meleeAt-this.time+.001)
              // The hammer's second ring appears after the downward stroke.
              if(u.hero.id===117&&i===2)advance.call(this,.065)
              return [u.action,v.hp<hp]
            }
          }
        })
        await press('.confirm button')
        await p.waitForFunction(()=>window.game&&window.fieldState)
        assert.equal(await p.evaluate(()=>fieldState.flat),flat)
        for(let i=0;i<frames.length;i++){
          assert.deepEqual(await p.evaluate(i=>swing(i),i),['Atk'+(i+1),true])
          await p.waitForFunction(()=>fieldState.time===game.time)
          assert.deepEqual(await p.evaluate(()=>fieldState.names),layers[i])
          await snap(id+'-battle'+i)
        }
        if(id===129)for(let i=0;i<3;i++){
          assert.deepEqual(await p.evaluate(i=>swing(i,true),i),['Atk'+(i+1),true])
          await p.waitForFunction(()=>fieldState.time===game.time)
          assert.deepEqual(await p.evaluate(()=>fieldState.names),layers[i])
          assert.ok(await p.evaluate(()=>game.player.range===game.player.hero.range&&
            Math.abs(game.player.swingMotion.axeExtension-2.1)<1e-6))
          await snap(id+'-long'+i)
        }
        await p.emulateMedia({reducedMotion:'reduce'})
        await p.waitForFunction(()=>!fieldState.names.length)
        await p.emulateMedia({reducedMotion:'no-preference'})
        await p.waitForFunction(()=>fieldState.names.length)
        // A change in team sight must hide an already running attack
        // without advancing the combat clock or ending the pose.
        await p.evaluate(()=>{
          const concealed=game.concealed.bind(game)
          window.occluded=true
          game.concealed=(u,team)=>occluded&&u===game.player||concealed(u,team)
        })
        await p.waitForFunction(()=>!fieldState.names.length)
        await p.evaluate(()=>window.occluded=false)
        await p.waitForFunction(()=>fieldState.names.length)
        await p.evaluate(()=>game.player.stun=game.time+1)
        await p.waitForFunction(()=>!fieldState.names.length)
        assert.deepEqual(errors,[])
        console.log(hero,width,quality,flat?'Canvas':'WebGL',frames.length,'previews and attacks, visibility, stun and reduced motion passed')
        await p.close()
      }
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
