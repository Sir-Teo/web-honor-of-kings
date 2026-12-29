const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const gesture=require('./skill-gesture.cjs')
async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of webgl?[[740,320]]:[[740,320],[320,568]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({
        preciseAttack:'fan',precisionCast:'lift',precisionBuffer:8,skillBuffer:5,holdSkillInfo:false,autoAttack:false,wheelOrigin:'fixed'
      })))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#solo')
      await p.tap('.roster button:has-text("Hou Yi")')
      await p.tap('#practice')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const [u,v]=g.heroes
          Object.assign(u,{x:46,y:50})
          Object.assign(v,{x:51,y:50,hp:10000,max:10000})
          g.lockTarget(v)
        }
      })
      await p.tap('.practicePicker .gold')
      await p.waitForFunction(()=>window.g)
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      const pad=p.locator('#skillWheel')
      const screen=async kind=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/aim-buffer-'+(webgl?'3d-':'')+kind+'-'+width+'.png'})
      }
      const geometry=async(size,offset=0)=>{
        const bounds=await pad.locator('.aimBuffer').evaluate(el=>{
          const tap=getComputedStyle(el,'::before'),press=getComputedStyle(el,'::after')
          return [parseFloat(tap.width),press.content==='none'?0:parseFloat(press.marginLeft),tap.visibility]
        })
        assert.ok(Math.abs(bounds[0]-size)<.05)
        assert.ok(Math.abs(bounds[1]-offset)<.1)
        assert.equal(bounds[2],'visible')
      }
      const attack=await gesture(p,p.locator('#attack'),true)
      await attack.down()
      await attack.move(-36,-9)
      await p.waitForSelector('#skillWheel')
      await p.waitForFunction(()=>document.querySelector('#attack').dataset.precisionHint==='Release to clear lock')
      const diameter=await p.locator('#attack').evaluate(el=>el.clientWidth*2*8/60)
      await geometry(diameter)
      await screen('attack')
      await attack.move(0,0)
      await p.waitForSelector('#skillWheel.tapAim')
      await p.waitForFunction(()=>document.querySelector('#attack').dataset.precisionHint==='Keep lock')
      assert.match(await p.innerText('#status span'),/Keep lock/)
      assert.match(await p.getAttribute('#attack','aria-description'),/Keep lock/)
      await screen('retap')
      await attack.up()
      assert.ok(await p.evaluate(()=>g.lockedTarget()===g.heroes[1]))
      const cdp=await p.context().newCDPSession(p)
      const cast=await p.locator('.spell.s1').boundingBox()
      const cx=cast.x+cast.width/2,cy=cast.y+cast.height/2
      const send=(type,offset)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:offset==null?[]:[{id:1,x:cx+offset,y:cy}]})
      await send('touchStart',cast.width*.4)
      await send('touchMove',-39)
      await p.waitForSelector('#skillWheel.offsetTap')
      await geometry(20,cast.width*.4)
      await p.waitForFunction(()=>g.input.preview?.x<0)
      await screen('skill')
      await send('touchMove',cast.width*.4)
      await p.waitForSelector('#skillWheel.tapAim')
      await p.waitForFunction(()=>g.input.autoAim&&g.input.preview?.x>0)
      await screen('snap')
      await send('touchEnd')
      await p.waitForSelector('#skillWheel',{state:'hidden'})
      assert.ok(await p.evaluate(()=>g.player.afterglow.center.x===g.heroes[1].x&&g.lockedTarget()===g.heroes[1]))
      console.log(width,height,webgl?'WebGL':'Canvas','precision lock retained and skill retargeted at original touch')
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
