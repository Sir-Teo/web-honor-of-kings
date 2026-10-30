/** Runtime URL projection only. Source manifests and shader bytes stay intact. */
export function normalizeDeploymentBase(base:string){
  if(!base.startsWith('/')||base.startsWith('//')||base.includes('..')||/[?#\\]/.test(base))throw new Error('A root-relative deployment base is required');
  return base.endsWith('/')?base:base+'/';
}

export function deploymentAssetUrl(value:string,base:string,origin:string){
  const prefix=normalizeDeploymentBase(base);if(prefix==='/')return value;
  if(/^\/(?:assets|reference)\//.test(value))return prefix+value.slice(1);
  if(/^https?:\/\//.test(value)){
    const url=new URL(value);
    if(url.origin===origin&&/^\/(?:assets|reference)\//.test(url.pathname)){
      url.pathname=prefix+url.pathname.slice(1);return url.href;
    }
  }
  return value;
}

/** Markup is projected at DOM insertion, separate from shader/source strings. */
export function relocateDeploymentMarkup(markup:string,base:string){
  const prefix=normalizeDeploymentBase(base);if(prefix==='/')return markup;
  return markup.replace(/(\b(?:src|href|poster)\s*=\s*["']|url\(\s*["']?)\/(assets|reference)\//gi,
    (_match,before:string,directory:string)=>before+prefix+directory+'/');
}

/** JSON has already been parsed; relocate URL fields without changing fetched bytes. */
export function relocateDeploymentReferences<T>(value:T,base:string,origin:string):T{
  if(typeof value==='string')return deploymentAssetUrl(value,base,origin) as T;
  if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=relocateDeploymentReferences(value[i],base,origin);}
  else if(value&&typeof value==='object'){
    const record=value as Record<string,unknown>;
    for(const key of Object.keys(record))record[key]=relocateDeploymentReferences(record[key],base,origin);
  }
  return value;
}
