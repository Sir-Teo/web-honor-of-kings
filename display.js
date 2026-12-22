// Fullscreen belongs to the document. Never restore it from a saved
// preference, since the browser requires a new user gesture for entry.
export function syncFullscreen(){
  const toggle=document.querySelector('.settings .fullToggle')
  if(toggle)toggle.checked=!!document.fullscreenElement
}

export function displayControls(panel){
  const toggle=panel.querySelector('.fullToggle')
  if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen){
    toggle.closest('label').remove()
  }else{
    toggle.checked=!!document.fullscreenElement
    const message=panel.querySelector('.fullStatus')
    toggle.onchange=async()=>{
      toggle.disabled=true
      message.textContent='Applies immediately to this tab'
      try{
        if(toggle.checked)await document.documentElement.requestFullscreen({navigationUI:'hide'})
        else await document.exitFullscreen()
      }catch{
        message.textContent='The browser declined the display change.'
      }finally{
        toggle.disabled=false
        syncFullscreen()
      }
    }
  }
  if(!navigator.wakeLock?.request)panel.querySelector('[name=keepAwake]').closest('label').remove()
}

// A pause or match exit may arrive while a request is still pending.
// Release that late grant without disturbing a newer match or resume.
export function matchWakeLock(provider){
  let generation=0,held=null
  async function release(lock){
    try{await lock.release()}catch{}
  }
  function stop(){
    generation++
    if(held)release(held)
    held=null
  }
  async function start(){
    if(!provider||held)return
    const id=++generation
    try{
      const lock=await provider.request('screen')
      if(id!==generation)return release(lock)
      held=lock
      lock.addEventListener('release',()=>{if(held===lock)held=null},{once:true})
    }catch{
      // Power saving or browser policy may decline the request. Try again
      // only on the next explicit resume, never in the render loop.
    }
  }
  return {start,stop}
}
