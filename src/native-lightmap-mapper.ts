/** Pure source-data helpers. No renderer/material binding is enabled here.
 * Native HIGH foliage shader 4aa0b50cd831e118 samples UV1*ST.xy+ST.zw and
 * computes albedo + (lightmap*2-1). Runtime color-space adaptation and the
 * artist reference-loader association must be proved before application. */
export const NATIVE_HIGH_FOLIAGE_SHADER = '4aa0b50cd831e118';
export interface NativeLightmapEntry {
  objectName: string;
  lightmapST: {x:number;y:number;z:number;w:number};
  textureIdentity: string;
}

/** Match source instance names exactly. An ambiguous entry is never usable. */
export function matchNativeFoliageLightmap(shaderFileKey:string, instanceName:string, entries: readonly NativeLightmapEntry[]):NativeLightmapEntry|undefined {
  if(shaderFileKey!==NATIVE_HIGH_FOLIAGE_SHADER)return undefined;
  const matches=entries.filter(entry=>entry.objectName===instanceName);
  if(matches.length>1)throw new Error(`Ambiguous native lightmap instance ${instanceName}`);
  return matches[0];
}

/** Parse actual OBJ face position indices to remap original Unity vertex-order
 * UV1 into OBJLoader's non-indexed triangle-corner order. Every flattened
 * position is compared at Float32 precision to the loaded geometry. */
export function nativeUv1ForObjGroup(obj:string, groupName:string, vertexCount:number, uv1:ArrayLike<number>, loadedPositions:ArrayLike<number>):Float32Array {
  if(!Number.isSafeInteger(vertexCount)||vertexCount<=0||uv1.length!==vertexCount*2)throw new Error('Invalid native UV1 extent');
  const vertices:number[][]=[];const groups=new Map<string,number[]>();let group='';
  for(const raw of obj.split(/\r?\n/)){
    const line=raw.trim();if(!line||line.startsWith('#'))continue;
    const parts=line.split(/\s+/),kind=parts.shift();
    if(kind==='v'){
      if(parts.length!==3)throw new Error('Expected three-component native OBJ position');
      const v=parts.map(Number);if(!v.every(Number.isFinite))throw new Error('Non-finite native OBJ position');vertices.push(v);
    }else if(kind==='g'||kind==='o'){
      group=parts.join(' ');if(!group)throw new Error('Unnamed native OBJ group');
    }else if(kind==='f'){
      if(parts.length!==3)throw new Error('Native UV1 mapper requires exported triangle faces');
      if(!group)throw new Error('Native OBJ face has no group');
      const corners=groups.get(group)??[];
      for(const corner of parts){
        const component=corner.split('/')[0];if(!/^[1-9]\d*$/.test(component))throw new Error('Native OBJ requires positive absolute vertex indices');
        const index=Number(component)-1;if(!Number.isSafeInteger(index)||index>=vertices.length)throw new Error('Native OBJ position index out of range');corners.push(index);
      }
      groups.set(group,corners);
    }else if(['l','p'].includes(kind??''))throw new Error('Non-triangle native OBJ geometry');
  }
  if(vertices.length!==vertexCount)throw new Error('Native OBJ/source vertex count mismatch');
  const indices=groups.get(groupName);if(!indices)throw new Error(`Missing native OBJ group ${groupName}`);
  if(loadedPositions.length!==indices.length*3)throw new Error('OBJLoader/native corner count mismatch');
  const output=new Float32Array(indices.length*2);
  for(let corner=0;corner<indices.length;corner++){
    const index=indices[corner];
    for(let axis=0;axis<3;axis++)if(Math.fround(vertices[index][axis])!==loadedPositions[corner*3+axis])throw new Error(`OBJLoader/native position mismatch at corner ${corner}`);
    for(let axis=0;axis<2;axis++){
      const value=uv1[index*2+axis];if(!Number.isFinite(value))throw new Error('Non-finite native UV1');output[corner*2+axis]=value;
    }
  }
  return output;
}

export function nativeLightmapUv(uv:readonly[number,number], st:NativeLightmapEntry['lightmapST']):[number,number]{
  return[uv[0]*st.x+st.z,uv[1]*st.y+st.w];
}
/** Captured fragment arithmetic only: no clamp, transfer or fog added. */
export function nativeFoliageAdditiveRgb(albedo:readonly[number,number,number], correction:readonly[number,number,number]):[number,number,number]{
  return[albedo[0]+correction[0]*2-1,albedo[1]+correction[1]*2-1,albedo[2]+correction[2]*2-1];
}
