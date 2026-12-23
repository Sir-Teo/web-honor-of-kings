const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launchChrome()
  try{
    for(const [quality,width,height] of [['eco',740,320],['standard',390,844],['high',1280,720]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:quality!=='high'})
      const errors=[],images=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      p.on('response',r=>{
        if(!r.ok())errors.push(r.url())
        if(r.url().match(/[/](sprite|falcon)(-detail)?([.]json|-body[.]png)$/))images.push(r.url().split('/').pop())
      })
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),quality)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.models=models;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>quality==='high'?p.click(s):p.tap(s)
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        window.labels={}
        proto.fillText=function(text,x,y,...args){
          const name=String(text).split(' · ')[0]
          if(name==='Fire Falcon'||name==='Teleportation Sprite'){
            labels[name]={x,y,width:this.measureText(text).width}
          }
          return draw.call(this,text,x,y,...args)
        }
        Match.prototype.tick=function(){
          window.game=this
          this.time=70
          Object.assign(this.player,{x:50,y:50})
          Object.assign(this.falcon,{x:47,y:50,hp:2000})
          Object.assign(this.sprite,{x:53,y:50,hp:1900})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&[game.falcon,game.sprite].every(u=>window.models?.get(u)?.last),{},{timeout:12000})
      const counts=await p.evaluate(()=>[game.falcon,game.sprite].map(unit=>{
        let body=0,outline=0
        models.get(unit).traverseVisible(m=>{
          if(!m.isSkinnedMesh)return
          if(m.isOutline)outline+=m.geometry.index.count/3
          else body+=m.geometry.index.count/3
        })
        return {body,outline}
      }))
      const suffix=quality==='high'?'-detail':''
      console.log(quality,counts,images,errors)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/objectives-'+quality+'.jpg'})
      const [a,b]=await p.evaluate(()=>Object.values(labels))
      assert.ok(Math.abs(a.x-b.x)>=(a.width+b.width)/2||Math.abs(a.y-b.y)>=15)
      assert.deepEqual(counts.map(c=>c.body),suffix?[1051,802]:[800,480])
      assert.deepEqual(counts.map(c=>c.outline),quality==='eco'?[0,0]:[suffix?1051:800,0])
      assert.deepEqual(images.sort(),['falcon'+suffix+'.json','sprite'+suffix+'.json',
        'falcon'+suffix+'-body.png','sprite-body.png'].sort())
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
