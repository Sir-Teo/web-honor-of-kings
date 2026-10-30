import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Vector3} from 'three';
const result=await build({stdin:{contents:"export * from './src/native-ground-metric'; export * from './src/native-layout';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {nativeBridgeYaw,sourceToSimulation,OBJ_GROUND_EXTENT:bounds,SIMULATION_WORLD:world}=await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`);

test('actor forward follows reflected source displacement through the anisotropic position bridge',()=>{
  const origin={x:-13,z:8},a=sourceToSimulation(origin);
  for(const target of [{x:17,z:24},{x:-29,z:-11},{x:30,z:-19},{x:-30,z:29},{x:17,z:8},{x:-13,z:-19}]){
    const b=sourceToSimulation(target),heading=Math.atan2(b.y-a.y,b.x-a.x);
    const yaw=nativeBridgeYaw(heading,world.width,world.height,bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ);
    const forward=new Vector3(0,0,1).applyAxisAngle(new Vector3(0,1,0),yaw);
    const displacement=new Vector3(-(target.x-origin.x),0,target.z-origin.z).normalize();
    assert.ok(forward.distanceTo(displacement)<1e-12,JSON.stringify(target));
  }
});
