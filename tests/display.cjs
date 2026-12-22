const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(13000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.addInitScript(()=>{
        window.locks=[]
        Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{
          async request(type){
            const lock=new EventTarget()
            lock.type=type
            lock.release=async()=>{lock.released=true;lock.dispatchEvent(new Event('release'))}
            locks.push(lock)
            return lock
          }
        }})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      const full='.fullToggle',awake='[name=keepAwake]'
      assert.ok(!await p.isChecked(awake))
      await press(full)
      await p.waitForFunction(()=>document.fullscreenElement===document.documentElement)
      await p.waitForSelector('.fullToggle:enabled')
      assert.ok(await p.isChecked(full))
      await press(awake)
      await press('form.settings .gold')
      await press('#play')
      assert.equal(await p.evaluate(()=>locks.length),0)
      await press('.confirm button')
      await p.waitForFunction(()=>locks[0]?.type==='screen')
      await press('#pause')
      await p.waitForFunction(()=>locks[0].released)
      await press('.pauseMenu nav button:nth-child(3)')
      assert.ok(await p.isChecked(full))
      assert.ok(await p.isChecked(awake))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/display'+width+'.jpg'})
      if(hasTouch)await press(full)
      else await p.evaluate(()=>document.exitFullscreen())
      await p.waitForFunction(()=>!document.fullscreenElement&&!document.querySelector('.fullToggle').checked)
      await press('#resume')
      await p.waitForFunction(()=>locks.length===2)
      await press('#score')
      await p.waitForSelector('dialog[open] .boards')
      assert.ok(await p.evaluate(()=>locks.length===2&&!locks[1].released),'The 5v5 report keeps play live')
      await press('#resume')
      assert.ok(await p.evaluate(()=>locks.length===2&&!locks[1].released),'Closing the report preserves the current lock')
      await press('#pause')
      await p.waitForFunction(()=>locks[1].released)
      await press('#resume')
      await p.waitForFunction(()=>locks.length===3)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press(awake)
      await press('#resume')
      await p.waitForTimeout(200)
      assert.ok(await p.evaluate(()=>locks.length===3&&locks.every(lock=>lock.released)))
      await press('#pause')
      await press('#leave')
      await press('.back')
      await press('#settings')
      assert.ok(!await p.isChecked(awake))
      assert.ok(!await p.isChecked(full))
      await press(awake)
      await press('form.settings .gold')
      await p.evaluate(()=>{
        Object.defineProperty(navigator,'wakeLock',{configurable:true,value:undefined})
        document.documentElement.requestFullscreen=async()=>{throw Error('declined')}
      })
      await press('#settings')
      await p.waitForSelector('form.settings')
      assert.equal(await p.locator(awake).count(),0)
      await press(full)
      await p.waitForFunction(()=>document.querySelector('.fullStatus').textContent.includes('declined'))
      assert.ok(!await p.isChecked(full))
      assert.ok(await p.isEnabled(full))
      await press('form.settings .gold')
      await p.evaluate(()=>{
        Object.defineProperty(document,'fullscreenEnabled',{value:false})
        Object.defineProperty(navigator,'wakeLock',{value:{request(){}}})
      })
      await press('#settings')
      await p.waitForSelector('form.settings')
      assert.equal(await p.locator(full).count(),0)
      assert.ok(await p.isChecked(awake),'Keep the saved setting across unsupported sessions')
      assert.deepEqual(errors,[])
      console.log(width,height,'Fullscreen, wake lock lifecycle and settings OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
