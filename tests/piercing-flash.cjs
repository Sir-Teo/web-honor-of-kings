const launch=require('./launch-browser.cjs')
const check=require('./piercing-aim.cjs')

;(async()=>{
  const browser=await launch()
  try{
    for(const [width,height,oak] of [[1280,720,true],[1280,720,false],[320,568,false],[390,844,true],[568,320,true],[844,390,false]])
      await check(browser,width,height,oak,true,true)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
