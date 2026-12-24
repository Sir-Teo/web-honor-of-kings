const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,rocket,canvas] of [[1280,720,false,false],[740,320,true,false],
      [390,844,false,true],[320,568,true,true],[800,450,true,true]]){
      const touch=width<800&&!process.env.WEBKIT
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:width===740?2:1})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>touch?p.tap(s):p.click(s)
      const name=rocket?'Luban No.7':'Hou Yi',key=rocket?'e':'r',slot=rocket?1:2
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/aim-inset.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(layer,camera)',`
          renderer.render(layer,camera)
          const p=layer.position.clone().set(view.target.x,3.7,view.target.y).project(camera)
          const [x,y]=screen(view.target,3.7)
          window.aimShot={angle:camera.fov,aspect:camera.aspect,
            error:Math.hypot(x-(1+p.x)*w/2,y-(1-p.y)*h/2),
            corners:[0,1,2,3].map(i=>{
              const v=layer.position.clone().fromBufferAttribute(layer.geometry.attributes.position,i)
              v.applyMatrix4(layer.matrixWorld).project(camera)
              return [Math.round(v.x*1000),Math.round(v.y*1000)]
            })}
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+name+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=60
          Object.assign(this.player,{x:40,y:50,level:4,ranks:[1,1,1]})
          window.far=this.heroes[5]
          Object.assign(far,{x:76,y:50,hp:1400,max:2000})
          this.scouts=[{x:76,y:50,range:8,team:0,until:70}]
        }
        const {drawImage,stroke}=CanvasRenderingContext2D.prototype
        CanvasRenderingContext2D.prototype.stroke=function(...args){
          if(this.canvas.id==='aimInset'&&this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')
            window.crossing=true
          return stroke.apply(this,args)
        }
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='aimInset'||this.canvas.dataset.layer==='aimGuide'){
            if(img.id==='world')window.glFrame=true
            if(img.dataset?.actor==='battle')window.actorFrame=true
            if(img.src?.includes('map-aim-')&&!img.src.endsWith('circle.png'))
              window.hit=img.src.endsWith('red.png')
          }
          return drawImage.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const cdp=touch&&await p.context().newCDPSession(p)
      const finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(touch){
        const b=await p.locator('.spell.s'+slot).boundingBox()
        const point={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
        await finger('touchStart',point)
        await finger('touchMove',{...point,x:point.x+35})
      }else{
        await p.mouse.move(width*.75,height/2)
        await p.keyboard.down(key)
        if(width<height){
          const b=await p.locator('#mini').boundingBox()
          await p.mouse.move(b.x+.76*b.width,b.y+.5*b.height)
        }
      }
      const shown=()=>p.waitForFunction(()=>!aimInset.hidden&&window.hit===true&&(window.glFrame||window.actorFrame))
      const hidden=()=>p.waitForFunction(()=>aimInset.hidden)
      await shown().catch(async error=>{
        console.log(await p.evaluate(()=>[window.hit,window.actorFrame,game.input.preview,aimInset.hidden]),errors)
        throw error
      })
      const capture=async stage=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/inset-'+stage+width+'.jpg'})
      }
      const caption=p.locator('#status span')
      assert.match(await caption.textContent(),/^Hit in .* HP/)
      await capture('hit')
      const collisions=await p.evaluate(()=>{
        const a=aimInset.getBoundingClientRect()
        const overlap=b=>b.width&&b.height&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
        return [...document.querySelectorAll('#cancelCast,#score,#mini,#pause,#allies button,#quick,#portraits button,.spell,#status span')]
          .filter(b=>overlap(b.getBoundingClientRect())).map(b=>b.id||b.className)
      })
      assert.deepEqual(collisions,[])
      assert.equal(await p.evaluate(()=>getComputedStyle(aimInset).pointerEvents),'none')
      if(canvas)assert.ok(await p.evaluate(()=>window.actorFrame&&!window.glFrame))
      await p.evaluate(()=>far.y=53.5)
      await p.waitForFunction(()=>!aimInset.hidden&&window.hit===false)
      assert.doesNotMatch(await caption.textContent(),/Hit in/)
      await capture('lead')
      if(!canvas){
        const shot=await p.evaluate(()=>aimShot)
        assert.equal(shot.angle,30)
        assert.equal(shot.aspect,350/210)
        assert.ok(shot.error<1e-6)
        assert.deepEqual(shot.corners.slice(0,2),[[-1000,1000],[1000,1000]])
        assert.ok(shot.corners.slice(2).every(([x,y])=>Math.abs(x)>1000&&y===-1000))
      }
      // Walk into the shot from outside its width. A motion estimate
      // should bring the blast and countdown back without a new drag.
      await p.evaluate(rocket=>{
        game.settings.leadAim=true
        far.x=74
        far.observed={x:far.x,y:far.y,life:far.life,at:game.time,dx:0,dy:-1,speed:rocket?3:1.6}
      },rocket)
      await p.waitForFunction(()=>window.crossing&&window.hit)
      assert.match(await caption.textContent(),/^Hit in /)
      await capture('crossing')
      await p.evaluate(()=>far.hiddenUntil=75)
      await hidden()
      await p.evaluate(()=>{far.y=50;far.hiddenUntil=0;far.observed=null;game.scouts=[]})
      await p.waitForTimeout(120)
      await hidden()
      await p.evaluate(()=>far.revealed=75)
      await shown()
      await p.evaluate(()=>game.settings.aimInset=false)
      await hidden()
      assert.match(await caption.textContent(),/^Hit in /)
      await p.evaluate(()=>game.settings.aimInset=true)
      await shown()
      if(touch)await finger('touchCancel')
      else await p.keyboard.press('Escape')
      await hidden()
      assert.ok(await p.evaluate(i=>!game.input.preview&&!game.input.lock&&!game.player.cd[i],slot))
      assert.deepEqual(errors,[])
      console.log(name,width,touch?'touch':'keyboard',await p.evaluate(()=>window.glFrame?'WebGL':'Canvas'),'interception, lead, fog and cancel passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
