import * as THREE from 'three';

// A floating brass astrolabe with a luminous core and articulated vanes.
// Local meshes own their resources and are released when sight is lost.
export function createOriel(){
  const root=new THREE.Group();
  const gold=new THREE.MeshStandardMaterial({color:0xe6a445,metalness:.46,roughness:.34,emissive:0x452506});
  const enamel=new THREE.MeshStandardMaterial({color:0x078e99,metalness:.28,emissive:0x023f49});
  const glow=new THREE.MeshBasicMaterial({color:0x97fff0});
  function mesh(parent:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material){
    const part=new THREE.Mesh(geometry,material);parent.add(part);return part;
  }
  const body=new THREE.Group();root.add(body);
  const ring=mesh(body,new THREE.TorusGeometry(.66,.045,8,32),gold);
  ring.rotation.x=.45;ring.position.y=.18;
  mesh(body,new THREE.IcosahedronGeometry(.42,1),enamel);
  mesh(body,new THREE.OctahedronGeometry(.47),gold).scale.set(.53,1.8,.53);
  for(const sign of [-1,1]){
    const lens=mesh(body,new THREE.SphereGeometry(.22,12,9),glow);
    lens.position.z=sign*.32;
    const wing=new THREE.Group();body.add(wing);wing.position.x=.25*sign;
    for(let i=0;i<4;i++){
      const vane=mesh(wing,new THREE.OctahedronGeometry(1),i%2?enamel:gold);
      vane.scale.set(.16,.7-i*.07,.09);vane.rotation.z=-sign*(.77+i*.45);
      vane.position.set(sign*(.54-i*.06),.48-i*.28,.03*i);
    }
  }
  root.userData.oriel=true;
  return root;
}

export function animateOriel(actor:THREE.Group,time:number,moving:boolean){
  const body=actor.children[0];
  body.position.y=1.15+.095*Math.sin(time*3);
  body.rotation.x=moving?.28:0;
  body.children[1].rotation.y=time;
  body.children[4].rotation.z=Math.sin(time*5)*.22;
  body.children[6].rotation.z=-body.children[4].rotation.z;
}
