import{a as m,b as h,c as d,d as f,e as u,f as b}from"./chunk-SQVHJK3R.js";import"./chunk-ZRJ2TY44.js";import"./chunk-XWPCUNKG.js";import"./chunk-XQTKC7WK.js";import{a as e,b as i}from"./chunk-OB5E2KYX.js";import"./chunk-ZECUKTBA.js";import"./chunk-4KRSTY43.js";import"./chunk-LAUKVLPJ.js";import{c,e as r}from"./chunk-NQBAEO6D.js";import"./chunk-MVIWG4XX.js";import"./chunk-F2JQVGPY.js";import"./chunk-ZXNLWLXI.js";import"./chunk-C4QDCUGT.js";import"./chunk-7E4J7FD3.js";import"./chunk-MSZAUQBY.js";import"./chunk-MNBGAQZU.js";import"./chunk-7ZQYYNXK.js";function L(n,s,p){n.innerHTML=`<form method="dialog" class="settings">
    <h2>Settings</h2>
    ${d(`
    <label>Graphics<select name="quality">
      <option value="eco">Low</option><option value="standard">Standard</option><option value="high">High</option>
    </select></label>
    <label>Dynamic shadows<input type="checkbox" name="shadows"></label>
    <label>5v5 match confirmation<input type="checkbox" name="matchConfirm"></label>
    <small class="chaseHelp">Confirm within 30 seconds before Hero Selection or Draft.</small>
    `,s)}
    <button type="button">Cancel</button> <button class="gold">Save</button>
  </form>`;let o=n.querySelector("form"),y=f(o,e),g=b(o,e,s),v=m(o,e),S=h(o,e,s),{quality:a,shadows:t}=o.elements,l=t.checked;t.onchange=()=>{l=t.checked},a.onchange=()=>{t.disabled=a.value==="eco",t.checked=!t.disabled&&l},a.onchange(),o.onsubmit=()=>{for(let w of y)u(w,e);S(),g(),v(),e.shadows=l,p.sync(),r(e),c(),i()},o.querySelector(":scope > [type=button]").onclick=()=>n.close(),n.showModal()}export{L as lobbySettings};
