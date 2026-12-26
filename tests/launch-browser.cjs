const {chromium,webkit}=require('playwright')

function launchChrome({canvas=false,swiftshader=false}={}){
  const args=[canvas?'--disable-webgl':'--enable-unsafe-swiftshader']
  if(swiftshader)args.push('--use-angle=swiftshader')
  const executablePath=process.env.CHROME_EXECUTABLE_PATH
  return chromium.launch(executablePath?{executablePath,args}:{channel:'chrome',args})
}

module.exports=()=>process.env.WEBKIT==='1'
  ?webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE_PATH})
  :launchChrome()

// Keep Chrome-specific checks independent of the optional WebKit run.
module.exports.launchChrome=launchChrome
