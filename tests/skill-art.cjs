const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[320,568,true],[390,844,true],[740,320,true],[1280,720,false]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.waitForSelector('.roster')
      await p.evaluate(()=>document.fonts.ready)
      const rows=await p.evaluate(async()=>{
        const results=[]
        // At the smallest phone scale the rank rim partly covers the outer edge.
        // Measure the visible center so a transparent effect can't pass by decoding alone.
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=44
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        function coverage(img){
          ctx.clearRect(0,0,44,44)
          ctx.drawImage(img,0,0,44,44)
          const pixels=ctx.getImageData(0,0,44,44).data
          let alpha=0,n=0
          for(let i=0;i<44*44;i++){
            if((i%44-21.5)**2+(Math.floor(i/44)-21.5)**2>16**2)continue
            alpha+=pixels[4*i+3]
            n++
          }
          return alpha/(255*n)
        }
        for(const choice of document.querySelectorAll('.roster button')){
          choice.click()
          const icons=[...document.querySelectorAll('.skills img')]
          await Promise.all(icons.map(i=>i.decode()))
          const name=document.querySelector('.bio h1')
          const range=document.createRange()
          range.selectNodeContents(name)
          const bounds=range.getBoundingClientRect()
          const first=icons[0].getBoundingClientRect()
          const last=icons.at(-1).getBoundingClientRect()
          const overlap=first.left<bounds.right&&first.top<bounds.bottom&&first.bottom>bounds.top
          results.push([name.textContent,icons.length,overlap,last.right>innerWidth,icons.map(coverage)])
        }
        return results
      })
      for(const [name,count,overlap,outside,coverage] of rows){
        coverage.forEach((a,i)=>assert.ok(a>.25,name+' skill '+i+' center coverage '+a))
        assert.equal(count,name==='Gao Changgong'?5:4,name)
        assert.ok(!overlap&&!outside,width+' '+name+' skill layout')
      }
      if(process.env.CAPTURE){
        await p.click('.roster button:has-text("Gao")')
        await p.evaluate(()=>Promise.all([...document.querySelectorAll(".skills img")].map(i=>i.decode())))
        await p.screenshot({path:'.work/art-check'+width+'.jpg'})
      }
      assert.deepEqual(errors,[])
      console.log(width,height,rows.length,'heroes with skill art')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
