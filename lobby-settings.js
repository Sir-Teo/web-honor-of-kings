import {settings,save} from './settings.js'
import {keyEditor} from './key-editor.js'
import {wheelSettings} from './wheel-settings.js'
import {matchFields,fillPreferences,readPreference,layoutSettings} from './preferences.js'
import {configureAudio,unlock} from './audio.js'

export function lobbySettings(dialog,pick,effects){
  dialog.innerHTML=`<form method="dialog" class="settings">
    <h2>Settings</h2>
    ${matchFields(`
    <label>Graphics<select name="quality">
      <option value="eco">Low</option><option value="standard">Standard</option><option value="high">High</option>
    </select></label>
    <label>Dynamic shadows<input type="checkbox" name="shadows"></label>
    <label>5v5 match confirmation<input type="checkbox" name="matchConfirm"></label>
    <small class="chaseHelp">Confirm within 30 seconds before Hero Selection or Draft.</small>
    `,pick)}
    <button class="gold">Save</button> <button type="button">Cancel</button>
  </form>`
  const form=dialog.querySelector('form')
  const fields=fillPreferences(form,settings)
  const saveLayout=layoutSettings(form,settings,pick)
  const saveKeys=keyEditor(form,settings)
  const saveWheel=wheelSettings(form,settings,pick)
  const {quality,shadows}=form.elements
  let preferred=shadows.checked
  shadows.onchange=()=>{preferred=shadows.checked}
  quality.onchange=()=>{
    shadows.disabled=quality.value==='eco'
    shadows.checked=!shadows.disabled&&preferred
  }
  quality.onchange()
  form.onsubmit=()=>{
    for(const el of fields)readPreference(el,settings)
    saveWheel()
    saveLayout()
    saveKeys()
    settings.shadows=preferred
    effects.sync()
    configureAudio(settings);unlock();save()
  }
  form.querySelector(':scope > [type=button]').onclick=()=>dialog.close()
  dialog.showModal()
}
