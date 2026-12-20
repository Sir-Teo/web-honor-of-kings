// Capture actual practice matches once. The menu can replay them without
// downloading models or starting a second battle renderer on a phone.
const {chromium}=require('playwright')
const {writeFile,mkdir}=require('node:fs/promises')
const {resolve}=require('node:path')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const root=resolve(__dirname,'../web')
const scratch=resolve(__dirname,'../.work/spell-frames')
const dest=resolve(root,'assets/demos')

async function run(){
  await mkdir(scratch,{recursive:true})
  await mkdir(dest,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:840,height:480},deviceScaleFactor:1})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',async route=>{
      const {pathname}=new URL(route.request().url())
      if(pathname==='/')return route.fulfill({contentType:'text/html',body:`<!doctype html>
        <link rel="stylesheet" href="ui.css"><main></main>`})
      if(!/^\/(?:[\w-]+\/)*[\w.-]+$/.test(pathname)||pathname.includes('..'))return route.abort()
      return route.fulfill({path:resolve(root,pathname.slice(1))})
    })
    await page.goto('http://localhost/')
    const keys=await page.evaluate(async()=>{
      const {field}=await import('./field.js')
      const {Match}=await import('./game.js')
      const {heroes}=await import('./heroes.js')
      const {commonSkills}=await import('./common.js')
      const {awakenCamp}=await import('./jungle.js')
      await document.fonts.load('16px HoK')
      await document.fonts.load('bold 16px HoK')
      window.record=async key=>{
        const root=document.querySelector('main')
        root.innerHTML='<canvas id="world"></canvas><canvas id="overlay"></canvas><canvas id="mini" width="240" height="240"></canvas><canvas id="aimInset" width="240" height="135"></canvas>'
        const scene=root.querySelector('#world'),overlay=root.querySelector('#overlay')
        const settings={quality:'high',numbers:true,autoAttack:false,edgeAlerts:false,heroNames:'off',auto:false,shadows:true}
        const g=new Match(heroes[0],settings,null,heroes,{},'Standard',{},heroes.find(h=>h.id===109))
        const [u,v]=g.heroes
        g.time=key==='heal'?5.2:4
        Object.assign(u,{common:key,x:47,y:52,face:{x:1,y:0}})
        Object.assign(v,{x:51,y:51,face:{x:-1,y:0}})
        const camera=g.input.camera={x:49.5,y:50}
        const aim={x:1,y:0}
        const single=['flash','teleport','disrupt','sprint','smite']
        if(single.includes(key))Object.assign(v,{x:82,y:17})
        if(key==='smite'){
          const camp=g.camps.find(c=>c.buff==='azure')
          awakenCamp(camp,0)
          Object.assign(u,{x:camp.x-3.5,y:camp.y+1})
          Object.assign(camera,{x:camp.x-1.7,y:camp.y-1.3})
          aim.smiteUnit=camp
        }
        if(key==='heal'){
          v.team=0
          u.lastFight=v.lastFight=g.time
          v.hp*=.45
          u.hp*=.45
        }
        if(key==='execute')v.hp=Math.round(v.max*.11)
        if(key==='cleanse')u.stun=g.time+2
        if(key==='sprint')Object.assign(u,{x:41,y:59})
        if(key==='teleport'||key==='disrupt'){
          const team=key==='teleport'?0:1
          const tower=g.defenses.find(d=>d.team===team&&d.lane===1&&d.tier===3)
          Object.assign(u,{x:tower.x+(team?-6.7:6.7),y:tower.y+1.3,face:{x:team?1:-1,y:0}})
          Object.assign(camera,{x:tower.x+(team?-3.2:3.2),y:tower.y-1})
          aim.destination=tower
        }
        if(key==='frenzy'||key==='intimidate')Object.assign(v,{x:50,y:52})
        const view=await field(root,g)
        if(!scene.getContext('webgl2'))throw Error('WebGL required to record')
        view.zoomBy(-500)
        const canvas=document.createElement('canvas')
        canvas.width=420;canvas.height=240
        const ctx=canvas.getContext('2d')
        const frames=[],duration=key==='teleport'?3.4:key==='sprint'?1.7:2.6
        const scale=['disrupt','teleport','sprint'].includes(key)?1.5:1.72
        function draw(){
          view.positionCamera(1/30,null,null,1/30)
          view.render()
        }
        draw()
        await new Promise(r=>setTimeout(r,200))
        for(let step=0;step<Math.round(duration*30);step++){
          if(step===18){
            if(!g.useCommon(u,aim))throw Error('Cannot cast '+key)
            if(key==='sprint')g.input.move={x:Math.SQRT1_2,y:-Math.SQRT1_2}
            if(key==='frenzy'||key==='intimidate')g.input.attack=true
          }
          if(key==='intimidate'&&step===25)g.attack(v,u)
          if(key==='cleanse'&&step===20)g.input.move={x:.7,y:-.7}
          if(key==='cleanse'&&step===34)g.input.move={x:0,y:0}
          view.captureStep()
          g.tick(1/30)
          if(step%2)continue
          if(key==='sprint')Object.assign(camera,{x:u.x+1.3,y:u.y-1.6})
          draw()
          for(const layer of [scene,overlay])ctx.drawImage(layer,210*(1-scale),120*(1-scale),420*scale,240*scale)
          frames.push(canvas.toDataURL('image/png').split(',')[1])
        }
        if(!u.commonReady||view.contextLost())throw Error('Bad recording '+key)
        view.dispose()
        scene.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext()
        return frames
      }
      return Object.keys(commonSkills)
    })
    for(const key of keys){
      if(process.argv.length>2&&!process.argv.slice(2).includes(key))continue
      const frames=await page.evaluate(key=>record(key),key)
      assert.deepEqual(errors,[])
      for(const [i,data] of frames.entries())await writeFile(resolve(scratch,key+'-'+i+'.png'),Buffer.from(data,'base64'))
      // Preserve the 30 Hz match clock when encoding every other frame.
      execFileSync(process.env.PYTHON||'.work/env/bin/python',['-c',`
from PIL import Image
from pathlib import Path
import sys
src,out,key,count=sys.argv[1:]
frames=[Image.open(Path(src)/(key+'-'+str(i)+'.png')).convert('RGB') for i in range(int(count))]
times=[round(i*1000/15) for i in range(len(frames)+1)]
frames[0].save(Path(out)/(key+'.webp'),save_all=True,append_images=frames[1:],
    duration=[b-a for a,b in zip(times,times[1:])],quality=78,method=4,loop=0)
if key!='heal':
    frame={'teleport':27,'flash':10,'smite':11,'execute':12,'stun':12,'cleanse':11}.get(key,16)
    frames[frame].save(Path(out)/(key+'-still.webp'),quality=88)
`,scratch,dest,key,String(frames.length)])
      console.log(key,frames.length,'frames')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
