const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,rocket] of [[1280,720,false],[740,320,true],[320,568,false],[390,844,true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=selector=>touch?p.tap(selector):p.click(selector)
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/training-'+label+width+'.jpg'})
      }
      p.setDefaultTimeout(10000)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#solo')
      await press('.roster button:has-text("'+(rocket?'Luban No.7':'Hou Yi')+'")')
      await press('#practice')
      await press('.opponents [value="166"]')
      await press('.practicePicker .gold')
      await p.waitForSelector('#score b')
      const panel=async()=>{
        if(touch)await press('#training')
        else await p.keyboard.press('7')
        await p.waitForSelector('.practicePanel')
      }
      await panel()
      await press('#practiceTeleport')
      const map=p.locator('.practiceMap canvas')
      if(touch)await press('[name=trainee][value="1"]')
      else await p.keyboard.press('e')
      assert.ok(await p.isVisible('.targetVision input'))
      assert.ok(await p.isChecked('.targetVision input'))
      await capture('place')
      assert.ok(await p.evaluate(()=>{
        const d=document.querySelector('dialog')
        return d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1
      }))
      if(touch){
        const box=await map.boundingBox()
        await map.tap({position:{x:box.width*.8,y:box.height*.52}})
      }else{
        for(let i=0;i<3;i++)await p.keyboard.press('Shift+ArrowRight')
        for(let i=0;i<2;i++){
          await p.keyboard.press('ArrowRight')
          await p.keyboard.press('ArrowDown')
        }
        await p.keyboard.press('Enter')
      }
      await p.waitForSelector('.practiceMap',{state:'hidden'})
      const key=rocket?'e':'r',slot=rocket?1:2
      let release
      if(touch&&!process.env.WEBKIT){
        const cdp=await p.context().newCDPSession(p)
        const finger=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const b=await p.locator('.spell.s'+slot).boundingBox()
        const start={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
        await finger('touchStart',start)
        await finger('touchMove',{...start,x:start.x+29})
        release=()=>finger('touchEnd')
      }else{
        const box=await p.locator('#mini').boundingBox()
        await p.mouse.move(width*.65,height*.5)
        await p.keyboard.down(key)
        await p.mouse.move(box.x+box.width*.8,box.y+box.height*.52)
        release=()=>p.keyboard.up(key)
      }
      await p.waitForSelector('#aimInset')
      await capture('aim')
      await release()
      await p.waitForSelector('#aimInset',{state:'hidden'})
      await p.waitForFunction(()=>document.querySelector('#training small').textContent.includes('DPS'))
      await panel()
      await press('#damageToggle')
      assert.ok(Number((await p.textContent('#damageStats tbody tr:first-child td')).replaceAll(',',''))>0)
      await capture('result')
      assert.deepEqual(errors,[])
      console.log(width,'practice placement, scouted aim, live projectile and damage report passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
