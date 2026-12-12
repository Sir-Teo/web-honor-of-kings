import {installRiverRooms} from './scripts/river-room.mjs';
import {defineConfig} from 'vite';
import {relocateAssetLiterals} from './scripts/pages-assets-transform.mjs';

export default defineConfig(({mode})=>{
  const raw=process.env.SITE_BASE_PATH??(mode==='pages'?'/web-honor-of-kings/':'/');
  if(!raw.startsWith('/')||raw.startsWith('//')||raw.includes('..')||/[?#\\]/.test(raw))throw new Error('Invalid SITE_BASE_PATH');
  const base=raw.endsWith('/')?raw:raw+'/';
  return{base,plugins:[{name:'river-room',configureServer:installRiverRooms,configurePreviewServer:installRiverRooms},{name:'native-asset-deployment-urls',enforce:'pre',transform(code,id){
    if(base==='/'||!id.split('?')[0].includes('/src/')||!id.split('?')[0].endsWith('.ts'))return;
    const relocated=relocateAssetLiterals(code,base);return relocated===code?undefined:{code:relocated,map:null};
  }}]};
});
