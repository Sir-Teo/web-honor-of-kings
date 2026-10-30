import {DefaultLoadingManager} from 'three';
import {deploymentAssetUrl,normalizeDeploymentBase,relocateDeploymentReferences,relocateDeploymentMarkup} from './deployment-urls';

const base=normalizeDeploymentBase(import.meta.env.BASE_URL);
if(base!=='/'){
  const origin=location.origin,resolve=(url:string)=>deploymentAssetUrl(url,base,origin);
  DefaultLoadingManager.setURLModifier(resolve);
  const html=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  if(html?.set)Object.defineProperty(Element.prototype,'innerHTML',{...html,set(value:string){html.set!.call(this,relocateDeploymentMarkup(value,base));}});
  const nativeFetch=globalThis.fetch.bind(globalThis);
  globalThis.fetch=async(input,init)=>{
    const original=input instanceof Request?input.url:input.toString(),url=resolve(original);
    const request=input instanceof Request&&url!==original?new Request(new URL(url,origin),input):input instanceof Request?input:url;
    const response=await nativeFetch(request,init);
    const absolute=new URL(url,location.href);
    if(absolute.origin===origin&&(absolute.pathname.startsWith(base+'assets/')||absolute.pathname.startsWith(base+'reference/'))){
      const decorate=(result:Response):Response=>{
        const json=result.json.bind(result),clone=result.clone.bind(result);
        Object.defineProperty(result,'json',{value:async()=>relocateDeploymentReferences(await json(),base,origin)});
        Object.defineProperty(result,'clone',{value:()=>decorate(clone())});return result;
      };
      return decorate(response);
    }
    return response;
  };
}
await import('./main');
