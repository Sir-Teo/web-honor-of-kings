export interface ReplayDifference{
  path:string;
  reason:'value'|'type'|'missing'|'extra'|'length'|'invalid-expected-json'|'invalid-actual-json'|'comparison-error';
  expected:string;
  actual:string;
}
function preview(value:unknown):string{
  if(Array.isArray(value))return`Array (${value.length} items)`;
  if(value&&typeof value==='object')return`Object (${Object.keys(value).length} keys)`;
  const text=JSON.stringify(value)??String(value);
  return text.length>120?text.slice(0,119)+'…':text;
}
const kind=(value:unknown)=>value===null?'null':Array.isArray(value)?'array':typeof value;
/** First difference in expected-key order; array extent precedes its elements.
 * Values are bounded previews, while comparison still uses complete values. */
export function replayFingerprintDifference(expected:string,actual:string):ReplayDifference|null{
  let a:unknown,b:unknown;
  try{a=JSON.parse(expected);}catch{return{path:'$',reason:'invalid-expected-json',expected:'invalid JSON',actual:'not compared'};}
  try{b=JSON.parse(actual);}catch{return{path:'$',reason:'invalid-actual-json',expected:'valid JSON',actual:'invalid JSON'};}
  const path:(string|number)[]=[];
  const displayPath=()=>'$'+path.map(key=>typeof key==='number'?`[${key}]`:/^[A-Za-z_$][\w$]*$/.test(key)?'.'+key:`[${JSON.stringify(key)}]`).join('');
  const difference=(reason:ReplayDifference['reason'],expected:string,actual:string):ReplayDifference=>({path:displayPath(),reason,expected,actual});
  function compare(a:unknown,b:unknown):ReplayDifference|null{
    if(a===b)return null;
    // Only an actual scene-unit array heading gets the measured engine tolerance.
    if(path.length===4&&path[0]==='scene'&&path[1]==='units'&&typeof path[2]==='number'&&path[3]==='heading'&&
      typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&
      Math.abs(a-b)<=4*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b)))return null;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))
      return difference(kind(a)===kind(b)?'value':'type',preview(a),preview(b));
    if(Array.isArray(a)&&Array.isArray(b)&&a.length!==b.length){path.push('length');return difference('length',String(a.length),String(b.length));}
    const expected=a as Record<string,unknown>,actual=b as Record<string,unknown>;
    for(const key of Object.keys(expected)){
      path.push(Array.isArray(a)?Number(key):key);
      if(!Object.hasOwn(actual,key))return difference('missing',preview(expected[key]),'<missing>');
      const found=compare(expected[key],actual[key]);if(found)return found;
      path.pop();
    }
    for(const key of Object.keys(actual))if(!Object.hasOwn(expected,key)){
      path.push(Array.isArray(b)?Number(key):key);return difference('extra','<missing>',preview(actual[key]));
    }
    return null;
  }
  try{return compare(a,b);}catch{return{path:displayPath(),reason:'comparison-error',expected:'comparable JSON state',actual:'comparison failed'};}
}
export const replayFingerprintsMatch=(expected:string,actual:string)=>replayFingerprintDifference(expected,actual)===null;
export const formatReplayDifference=(d:ReplayDifference)=>`${d.path}: expected ${d.expected}; actual ${d.actual} (${d.reason})`;
