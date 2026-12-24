import{a as m,b as h,c as d,d as f,e as u,f as b}from"./chunk-D6PTWV7R.js";import"./chunk-ZRJ2TY44.js";import"./chunk-XWPCUNKG.js";import"./chunk-4KAP3PYT.js";import{C as e,D as i}from"./chunk-MBBX5UHW.js";import{c,e as r}from"./chunk-TS4YVYOU.js";import"./chunk-4KRSTY43.js";import"./chunk-BU3SV62E.js";import"./chunk-FCCSTCUX.js";import"./chunk-DCFNRXAV.js";import"./chunk-OWBVNQBM.js";function L(n,s,p){n.innerHTML=`<form method="dialog" class="settings">
    <h2>Settings</h2>
    ${d(`
    <label>Graphics<select name="quality">
      <option value="eco">Low</option><option value="standard">Standard</option><option value="high">High</option>
    </select></label>
    <label>Dynamic shadows<input type="checkbox" name="shadows"></label>
    <label>5v5 match confirmation<input type="checkbox" name="matchConfirm"></label>
    <small class="chaseHelp">Confirm within 30 seconds before Hero Selection or Draft.</small>
    `,s)}
    <button class="gold">Save</button> <button type="button">Cancel</button>
  </form>`;let o=n.querySelector("form"),y=f(o,e),g=b(o,e,s),v=m(o,e),S=h(o,e,s),{quality:a,shadows:t}=o.elements,l=t.checked;t.onchange=()=>{l=t.checked},a.onchange=()=>{t.disabled=a.value==="eco",t.checked=!t.disabled&&l},a.onchange(),o.onsubmit=()=>{for(let w of y)u(w,e);S(),g(),v(),e.shadows=l,p.sync(),r(e),c(),i()},o.querySelector(":scope > [type=button]").onclick=()=>n.close(),n.showModal()}export{L as lobbySettings};
