import {BufferGeometry,BufferAttribute} from './lib/three.module.min.js'

// HKS1 keeps the APK's three quantizers. Expand each attribute directly
// into its final buffer so the packed response can be freed after loading.
export function structureGeometry(buffer){
  const header=new DataView(buffer)
  if(buffer.byteLength<32||header.getUint32(0)!==0x484b5331)throw Error('Invalid structure header')
  const count=header.getUint16(4,true),indices=header.getUint16(6,true)
  if(!count||!indices||indices%3||buffer.byteLength!==32+17*count+2*indices)
    throw Error('Invalid structure size')
  const [p,dp,u,du,c,dc]=new Float32Array(buffer,8,6)
  const xyz=new Uint16Array(buffer,32,3*count),uv=new Uint16Array(buffer,32+6*count,2*count)
  const delta=new Uint16Array(buffer,32+10*count,indices)
  const axes=new Int8Array(buffer,32+10*count+2*indices,3*count)
  const colors=new Uint8Array(buffer,32+13*count+2*indices,4*count)
  const positions=new Float32Array(xyz.length),coords=new Float32Array(uv.length)
  const index=new Uint16Array(indices),normals=new Int8Array(axes.length)
  const light=new Int16Array(colors.length)
  for(let i=0,vertex=0;i<indices;i++){
    vertex=(vertex+delta[i])&65535
    if(vertex>=count)throw Error('Invalid structure index')
    index[i]=vertex
  }
  for(let i=0;i<positions.length;i++)positions[i]=p+dp*xyz[i]
  for(let i=0;i<coords.length;i++)coords[i]=u+du*uv[i]
  for(let i=0;i<count;i++){
    normals[3*i]=axes[i]
    normals[3*i+1]=axes[i+count]
    normals[3*i+2]=axes[i+2*count]
    // Signed RGB correction from the GLES vertex shader. The fourth
    // value is a browser addition, confined to the floating core pieces.
    for(let j=4*i;j<4*i+3;j++)light[j]=Math.round(32767*(2*(c+dc*colors[j])-1))
    if(colors[4*i+3]){
      const up=normals[3*i+1]/127
      light[4*i+3]=Math.round(32767*(.32+.22*up+.46*Math.max(0,up)**4))
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(positions,3))
  g.setAttribute('uv',new BufferAttribute(coords,2))
  g.setAttribute('normal',new BufferAttribute(normals,3,true))
  g.setAttribute('structureLight',new BufferAttribute(light,4,true))
  g.setIndex(new BufferAttribute(index,1))
  return g
}

const tint=[[.045,.47,1.16],[1.32,.095,.035]]
const dark=[0,0,0]

// bindHurt has already isolated the WebGL material for this instance.
// Canvas reads the same tint from the mesh, never from its shared material.
export function bindStructure(body,team,webGL){
  const mesh=body.isMesh?body:body.children[0]
  const lit=tint[team]
  const uniform=body.coreLight=mesh.coreLight={value:lit,lit,dark}
  if(!webGL)return
  const material=mesh.material,compile=material.onBeforeCompile
  const key=material.customProgramCacheKey()+'-structure'
  material.customProgramCacheKey=()=>key
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer)
    shader.uniforms.coreLight=uniform
    shader.vertexShader=`
      attribute vec4 structureLight;
      uniform vec3 coreLight;
      varying vec3 vStructureLight;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vStructureLight=structureLight.rgb+structureLight.a*coreLight;
    `)
    shader.fragmentShader='varying vec3 vStructureLight;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb=max(vec3(0.0),diffuseColor.rgb+vStructureLight);
    `)
  }
}
