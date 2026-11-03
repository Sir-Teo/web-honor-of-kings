import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

/** Real Game→NativeBattlefield→source beam GPU check. Map/model/overhead asset
 * loading is omitted; the existing battlefield fallback actor-root provider is
 * exercised. Desktop Chrome with responsive viewports, not a phone benchmark. */
export async function checkSparkforgedLive(browser,base,results,directory){
  for(const[width,height]of[[1024,768],[844,390]])for(const owner of['player','opponent']){
    const page=await browser.page({url:base,width,height});
    try{
      await page.waitFor('landing',()=>!!document.querySelector('[data-action="start"]'));
      await page.evaluate(async(base,width,height,owner)=>{
        const {NativeBattlefield}=await import(new URL('src/native-battlefield.ts',base).href);
        const {SimulationSession}=await import(new URL('tools/interaction/simulation-session.ts',base).href);
        const {OBJ_GROUND_EXTENT:E}=await import(new URL('src/native-layout.ts',base).href);
        const session=new SimulationSession({scenario:'hero-duel',hero:'hou-yi',duelTarget:'hero',seed:42,rank:1,spinTarget:'hero'});
        session.command('duel-add-minions');session.command('duel-fund-equipment');session.command('duel-buy-equipment',{itemId:'1135',owner});session.advance(1);
        const field=new NativeBattlefield();field.terrainBounds.min.set(E.minX,0,E.minZ);field.terrainBounds.max.set(E.maxX,0,E.maxZ);field.ready=true;field.resize(width,height);
        Object.assign(field.canvas.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',zIndex:'9999'});document.body.append(field.canvas);
        const overlay=document.createElement('canvas');overlay.width=width;overlay.height=height;
        window.sparkLive={session,field,ownerId:owner==='player'?session.duel.player.id:session.duel.target.id,attackCommand:owner==='player'?'duel-attack':'duel-enemy-attack',ctx:overlay.getContext('2d'),samples:[],targets:new Set()};
        field.render(window.sparkLive.ctx,session.game.sceneState(),.016);
      },base,width,height,owner);
      await page.waitFor('lazy Sparkforged materials',()=>window.sparkLive.field.canvas.dataset.nativeSparkforgedVisual==='source-lod4-browser-providers'&&window.sparkLive.field.sparkforgedVisuals.impactReady);
      const samples=await page.evaluate(()=>{
        const {session,field,ctx,samples,targets,ownerId,attackCommand}=window.sparkLive;
        const sample=()=>{
          const meshes=[];field.sparkforgedVisuals.group.traverse(object=>{if(object.isMesh&&object.visible)meshes.push(object);});
          if(!meshes.length)return;
          const beamMeshes=meshes.filter(mesh=>mesh.geometry.getAttribute('position').count===4),impacts=meshes.filter(mesh=>mesh.geometry.getAttribute('position').count===12);
          const gl=field.canvas.getContext('webgl2'),bytes=new Uint8Array(field.canvas.width*field.canvas.height*4);
          gl.readPixels(0,0,field.canvas.width,field.canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
          let changed=0,hash=2166136261;
          for(let i=0;i<bytes.length;i+=4){if(bytes[i]!==bytes[0]||bytes[i+1]!==bytes[1]||bytes[i+2]!==bytes[2])changed++;for(let j=0;j<4;j++)hash=Math.imul(hash^bytes[i+j],16777619);}
          const beams=session.game.sceneState().sparkforgedBeams??[];for(const beam of beams)targets.add(beam.targetId);
          samples.push({beams:beams.map(beam=>({...beam})),meshes:meshes.length,beamMeshes:beamMeshes.length,impacts:impacts.length,
            impactState:field.sparkforgedVisuals.impact.inspect(),draws:field.renderer.info.render.calls,changed,hash:hash>>>0,error:gl.getError(),alphaBits:gl.getParameter(gl.ALPHA_BITS),
            tile:beamMeshes[0]?.material.uniforms._MainTex_ST.value.toArray(),positions:[...meshes[0].geometry.getAttribute('position').array]});
        };
        for(let attack=0;attack<3;attack++){
          session.command(attackCommand);
          for(let step=0;step<35;step++){
            session.advance(1);
            for(let frame=0;frame<4;frame++){field.render(ctx,session.game.sceneState(),.0165);sample();}
          }
        }
        return{samples,targets:[...targets],damage:session.game.equipmentSparkforgedState(ownerId).chain.damage,remaining:field.sparkforgedVisuals.activeCount,remainingImpacts:field.sparkforgedVisuals.impactCount};
      });
      assert.ok(samples.samples.length>=6,'must observe animated beam draws');
      assert.equal(samples.targets.length,3);assert.equal(samples.damage.delivered,3);assert.equal(samples.remaining,0);
      assert.equal(samples.remainingImpacts,0);assert.ok(samples.samples.some(sample=>sample.impacts>0));
      for(const sample of samples.samples){assert.equal(sample.alphaBits,0);assert.equal(sample.error,0);assert.equal(sample.draws,sample.meshes);assert.ok(sample.changed>10);assert.ok(sample.positions.every(Number.isFinite));}
      assert.ok(new Set(samples.samples.filter(sample=>sample.tile).map(sample=>sample.tile.join(','))).size>=4,'automatic source atlas must advance');
      assert.ok(new Set(samples.samples.map(sample=>sample.hash)).size>=4);
      const paused=await page.evaluate(()=>{
        const {session,field,ctx,attackCommand}=window.sparkLive;
        // Another real attack cycle; stop on the next visible source beam.
        for(let attack=0;attack<4;attack++){
          session.command(attackCommand);
          for(let step=0;step<35;step++){
            session.advance(1);for(let frame=0;frame<4;frame++)field.render(ctx,session.game.sceneState(),.0165);
            const mesh=field.sparkforgedVisuals.group.children.find(mesh=>mesh.isMesh&&mesh.visible);
            if(mesh){
              const before={tile:mesh.material.uniforms._MainTex_ST.value.toArray(),positions:[...mesh.geometry.getAttribute('position').array],impacts:field.sparkforgedVisuals.impact.inspect()};
              for(let i=0;i<30;i++)field.render(ctx,session.game.sceneState(),0);
              const after={tile:mesh.material.uniforms._MainTex_ST.value.toArray(),positions:[...mesh.geometry.getAttribute('position').array],impacts:field.sparkforgedVisuals.impact.inspect()};
              return{before,after};
            }
          }
        }
        throw new Error('No second active beam for pause check');
      });
      assert.deepEqual(paused.after,paused.before);
      const cpu=await page.evaluate(()=>{
        const {session,field,ctx}=window.sparkLive,state=session.game.sceneState(),target=state.units.find(unit=>unit.id===state.sparkforgedBeams[0].targetId),start=target.pos.x;
        const run=moving=>{
          const times=[];
          for(let i=0;i<360;i++){
            target.pos.x=start+(moving?(i%2)*.1:0);
            const t=performance.now();field.render(ctx,state,0);const elapsed=performance.now()-t;
            if(i>=60)times.push(elapsed);
          }
          times.sort((a,b)=>a-b);return{samples:times.length,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)],meanMs:times.reduce((a,b)=>a+b,0)/times.length};
        };
        const result={static:run(false),movingEndpoint:run(true),activeBeams:field.sparkforgedVisuals.activeCount,activeImpacts:field.sparkforgedVisuals.impactCount,scope:'Desktop performance.now around NativeBattlefield.render CPU submission with dt0, current camera, six diagnostic roots and source beam/impact. Same scene/viewport; map/models/overhead assets omitted. No GPU duration/phone measurement or prior-version speedup claim.'};
        target.pos.x=start;field.render(ctx,state,0);return result;
      });
      const screenshot=resolve(directory,`sparkforged-live-${width}-${owner}.png`),capture=await page.call('Page.captureScreenshot',{format:'png'});
      await writeFile(screenshot,Buffer.from(capture.data,'base64'));
      assert.deepEqual(page.errors,[]);
      const requests=page.requests.filter(url=>/\/assets\/native\/effects\/sparkforged(?:-impact)?\//.test(url));
      assert.equal(requests.filter(url=>url.endsWith('.png')).length,2);assert.equal(requests.filter(url=>url.endsWith('.glsl')).length,1);
      assert.ok(requests.some(url=>url.includes('/sparkforged-impact/')&&url.endsWith('.png')));
      await page.evaluate(()=>{window.sparkLive.field.dispose();delete window.sparkLive;});
      results.push({case:'Game-NativeBattlefield-source-beam-and-impact-WebGL',width,height,owner,...samples,paused:true,cpu,requests,screenshot,scope:'Map/model/overhead loading omitted; current fallback root providers and real Game attacks, actual source materials/ribbon/impact draws. Empty height overrides, fresh unit effect roots and fixed unrolled42camera are explicit browser policies.'});
    }finally{await page.close();}
  }
}
