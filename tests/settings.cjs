const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[740,320],[390,844]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const link=name=>'[aria-controls=options'+name+']'
      const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')))
      const verify=async name=>{
        const current=await p.locator('.settingsIndex [aria-current]').innerText()
        assert.equal(current,name)
        assert.ok(await p.locator('#options'+name).evaluate(group=>{
          const scroll=group.parentNode
          return Math.abs(group.getBoundingClientRect().top-scroll.getBoundingClientRect().top)<2&&
            scroll.scrollWidth<=scroll.clientWidth+1
        }),name+' must scroll into view without horizontal overflow')
      }
      const tabInto=async(name,field)=>{
        await p.focus(link(name))
        await p.keyboard.press('Tab')
        assert.equal(await p.evaluate(()=>document.activeElement.name),field)
        await verify(name)
        await p.keyboard.press('Shift+Tab')
        assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-controls')),'options'+name)
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const before=await saved()
      await press('#settings')
      for(const name of ['Battle','Layout','Skills','Keys','Audio','Attack']){
        await press(link(name))
        await verify(name)
      }
      assert.ok(await p.locator('.attackModes img').evaluateAll(images=>images.length===2&&images.every(i=>i.naturalWidth===476)))
      await press('[data-mode=basic]')
      assert.equal(await p.isChecked('[name=advanced]'),false)
      assert.equal(await p.getAttribute('[data-mode=basic]','aria-pressed'),'true')
      if(!hasTouch){
        await p.focus(link('Attack'))
        await p.keyboard.press('ArrowDown')
        await verify('Layout')
        await p.keyboard.press('End')
        await verify('Audio')
        await tabInto('Audio','sound')
        await p.focus('form.settings > [type=button]')
        await p.keyboard.press('Tab')
        assert.equal(await p.locator('form.settings > .gold:focus').count(),1)
      }else await press(link('Audio'))
      await p.fill('[name=voiceVolume]','14')
      await p.fill('[name=announcerVolume]','33')
      await press('form.settings > [type=button]')
      await p.waitForSelector('form.settings',{state:'detached'})
      assert.deepEqual(await saved(),before)
      await press('#settings')
      await p.waitForSelector('dialog[open] form.settings')
      assert.equal(await p.inputValue('[name=voiceVolume]'),'100')
      assert.equal(await p.inputValue('[name=announcerVolume]'),'100')
      await press(link('Skills'))
      const minimap=p.locator('[name=minimapAim]')
      assert.equal(await minimap.getAttribute('aria-valuetext'),'New Version')
      await minimap.press('End')
      assert.equal(await minimap.getAttribute('aria-valuetext'),'Old Version')
      assert.ok(await minimap.evaluate(el=>[...el.nextElementSibling.children].every(l=>l.scrollWidth<=l.clientWidth+1)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/minimap-setting-'+width+'.jpg'})
      assert.equal(await p.isChecked('[name=aimInset]'),true)
      await press('[name=aimInset]')
      await press(link('Audio'))
      await p.fill('[name=effectsVolume]','20')
      await p.fill('[name=interfaceVolume]','40')
      await p.fill('[name=voiceVolume]','60')
      await p.fill('[name=announcerVolume]','80')
      await press('.settings .gold')
      assert.equal((await saved()).effectsVolume,20)
      await p.reload()
      await press('#settings')
      assert.equal(await p.isChecked('[name=aimInset]'),false)
      assert.equal(await minimap.getAttribute('aria-valuetext'),'Old Version')
      const gains=await p.evaluate(async()=>{
        const {sound,stopSounds}=await import('./audio.js')
        stopSounds()
        const values=[]
        const connect=AudioBufferSourceNode.prototype.connect
        AudioBufferSourceNode.prototype.connect=function(gain){
          values.push(gain.gain.value)
          return connect.call(this,gain)
        }
        try{
          for(const key of ['tower-hit','select','voice-105-q','announcer-charge'])await sound(key,.5)
        }finally{AudioBufferSourceNode.prototype.connect=connect}
        return values.map(n=>Math.round(n*100))
      })
      assert.deepEqual(gains,[10,20,30,40])
      await press('form.settings > [type=button]')
      await press('#play')
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press(link('Skills'))
      if(!hasTouch)await tabInto('Skills','auto')
      assert.equal(await p.isChecked('[name=aimInset]'),false)
      await press('[name=aimInset]')
      assert.equal((await saved()).aimInset,true)
      assert.equal(await minimap.getAttribute('aria-valuetext'),'Old Version')
      await minimap.press('Home')
      assert.equal((await saved()).minimapAim,'stable')
      await press(link('Attack'))
      await verify('Attack')
      await press('[data-mode=basic]')
      assert.equal((await saved()).advanced,false)
      await press(link('Audio'))
      await verify('Audio')
      await p.fill('[name=effectsVolume]','0')
      assert.equal((await saved()).effectsVolume,0)
      assert.equal(await p.evaluate(async()=>!!await (await import('./audio.js')).sound('tower-attack')),false)
      await p.fill('[name=announcerVolume]','0')
      assert.equal((await saved()).announcerVolume,0)
      assert.equal(await p.evaluate(async()=>!!await (await import('./audio.js')).sound('announcer-victory')),false)
      await press('#resume')
      assert.equal(await p.locator('.aux').count(),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'Sections, attack diagrams, cancellation, saved gains and live changes passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
