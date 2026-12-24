import {syncFullscreen} from './display.js'
import {sound,unlock,stopSounds,configureAudio} from './audio.js'
import {settings} from './settings.js'

configureAudio(settings)
export const root=document.querySelector('main'),dialog=document.querySelector('dialog')

// Release controls, images and callbacks that otherwise retain the last
// match until another screen happens to replace the dialog contents.
dialog.addEventListener('close',()=>{
  if(!dialog.open)dialog.replaceChildren()
})
// Recaps appear in both the live dialog and saved combat reports.
dialog.addEventListener('toggle',({target})=>{
  if(target.open&&target.matches('.recap .sources details,.recapProtection')){
    target.scrollIntoView({block:'nearest'})
  }
},true)

for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,unlock,true)
document.addEventListener('fullscreenchange',syncFullscreen)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSounds()})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.closest('#combat,.roster,.skills,.viewSkills,.viewActions,.confirm'))return
  if(b.id==='play')sound('start')
  else sound('button')
},true)
