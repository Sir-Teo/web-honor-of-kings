import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

/** Actual WebGL source-material draws; responsive desktop Chrome, not a phone
 * or a native display comparison. Read pixels in the same task as redraw. */
export async function checkSparkforgedVisual(browser,base,results,directory){
  for(const [width,height]of [[1024,768],[390,844]]){
    const url=new URL(base);url.search='inspectSparkforged';
    const page=await browser.page({url:url.href,width,height});
    try{
      await page.waitFor('source beam ready',()=>!!document.querySelector('canvas')?.dataset.sparkforged);
      const samples=[];
      for(let frame=0;frame<6;frame++){
        const pixels=await page.evaluate(frame=>{
          const select=document.querySelector('[aria-label="Beam atlas frame"]');select.value=String(frame);select.dispatchEvent(new Event('change'));
          const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl2'),bytes=new Uint8Array(canvas.width*canvas.height*4);
          gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
          let changed=0,hash=2166136261;
          for(let i=0;i<bytes.length;i+=4){if(bytes[i]!==bytes[0]||bytes[i+1]!==bytes[1]||bytes[i+2]!==bytes[2])changed++;for(let j=0;j<4;j++)hash=Math.imul(hash^bytes[i+j],16777619);}
          return{...JSON.parse(canvas.dataset.sparkforged),changed,hash:hash>>>0,error:gl.getError()};
        },frame);
        assert.equal(pixels.frame,frame);assert.equal(pixels.failed,false);assert.equal(pixels.alphaBits,0);
        assert.equal(pixels.error,0);assert.equal(pixels.drawCalls,1);assert.ok(pixels.changed>10,`frame${frame} must render source texture`);samples.push(pixels);
      }
      assert.equal(new Set(samples.map(p=>p.hash)).size,6,'Source atlas frames must produce distinct framebuffer pixels');
      for(let shape=0;shape<6;shape++){
        const state=await page.evaluate(shape=>{
          const select=document.querySelector('[aria-label="Beam shape"]');select.value=String(shape);select.dispatchEvent(new Event('change'));
          return JSON.parse(document.querySelector('canvas').dataset.sparkforged);
        },shape);
        assert.equal(state.shape,shape);assert.equal(state.failed,false);assert.equal(state.drawCalls,1);
      }
      const layout=await page.evaluate(()=>{
        const canvas=document.querySelector('canvas'),box=canvas.getBoundingClientRect();
        return{width:innerWidth,scroll:document.documentElement.scrollWidth,canvasExposed:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===canvas,
          controls:[...document.querySelectorAll('select,header a')].map(e=>{const r=e.getBoundingClientRect();return{width:r.width,height:r.height,exposed:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e};})};
      });
      assert.equal(layout.width,width);assert.equal(layout.scroll,width);assert.equal(layout.canvasExposed,true);
      assert.ok(layout.controls.every(r=>r.width>=44&&r.height>=44&&r.exposed));
      assert.deepEqual(page.errors,[]);
      assert.ok(page.requests.some(url=>url.includes('/assets/native/effects/sparkforged/')&&url.endsWith('.png')));
      assert.ok(!page.requests.some(url=>/\/src\/game\.ts|\.(?:mesh|bin)(?:\?|$)/.test(url)),'Inspector should not load match or mesh assets');
      await page.evaluate(()=>{
        for(const [label,value]of [['Beam shape','0'],['Beam atlas frame','0']]){const select=document.querySelector(`[aria-label="${label}"]`);select.value=value;select.dispatchEvent(new Event('change'));}
      });
      const capture=await page.call('Page.captureScreenshot',{format:'png'}),screenshot=resolve(directory,`sparkforged-visual-${width}.png`);
      await writeFile(screenshot,Buffer.from(capture.data,'base64'));
      results.push({case:'sparkforged-source-WebGL-frames-and-shapes',width,height,samples,shapes:6,layout,screenshot});
    }finally{await page.close();}
  }
}
