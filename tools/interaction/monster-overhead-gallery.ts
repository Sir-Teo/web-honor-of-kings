import {NativeMonsterOverheadRenderer} from '../../src/native-monster-overhead';
import type {NativeMonsterOverheadMeshProfileKey} from '../../src/native-monster-overhead-planner';
const renderer=new NativeMonsterOverheadRenderer(),canvas=document.querySelector<HTMLCanvasElement>('#gallery')!,ctx=canvas.getContext('2d')!;
const fill=document.querySelector<HTMLInputElement>('#fill')!,status=document.querySelector<HTMLPreElement>('#status')!;
await renderer.load();
function draw(){
 canvas.width=innerWidth;canvas.height=680;ctx.clearRect(0,0,canvas.width,canvas.height);
 const labels:[NativeMonsterOverheadMeshProfileKey,string][]=[['7','Small monster · HUD7'],['8','Big monster · HUD8'],['4:soulGrow','Boss · SoulGrow source branch'],['4','Boss · PVE source alternative']];
 const receipts=labels.map(([key,label],i)=>{const y=80+i*155;ctx.fillStyle='#c1cfc9';ctx.font='15px system-ui';ctx.fillText(label,28,y-24);return renderer.draw(ctx,key,{x:canvas.width/2,y},1080,Number(fill.value));});
 document.querySelector('#value')!.textContent=`${Math.round(Number(fill.value)*100)}%`;
 canvas.dataset.sourceProfiles=JSON.stringify(receipts);status.textContent='Ready · all four source profiles\n'+JSON.stringify(receipts,null,2);
}
fill.addEventListener('input',draw);addEventListener('resize',draw);draw();
