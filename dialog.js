// close is queued. A second screen can already be using the same dialog
// when the previous event arrives. Only release the panel that left.
export function onPanelClose(dialog,panel,release,signal){
  function closed(){
    if(dialog.open&&dialog.contains(panel))return
    dialog.removeEventListener('close',closed)
    release()
  }
  dialog.addEventListener('close',closed,{signal})
}
