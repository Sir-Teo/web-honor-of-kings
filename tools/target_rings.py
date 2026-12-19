"""Read the APK normal and precision targeting prefabs."""
from struct import pack, unpack_from
from export import source, sources, out, rig, json, texture2ddecoder, Image
from effect_mesh import effect_mesh

# Each pair is the normal then precise prefab, material and texture record.
pairs = {
    'Character': ('45aee0e2b7825c24 87c7d99b3569effb 29438f62db9d4934',
                  '1b3ceb526935de66 b74a3fba05534b8e d9dcff8e2b8b9f28'),
    'Minion': ('f7b0ca8c4546ef83 5455626346b12087 e15b414f9398338a',
               '9118175ba304cb0a e3fe3914d1c43723 da182cb148a69afc'),
    'Orchin': ('cb09a5aeb9578bbc 09e7ee707b590aee e15b414f9398338a',
               'f693a433e41b6f1e 819c0fda33f59a57 da182cb148a69afc'),
    'Buff': ('86c2904dd4cf824c 2c472b2bfe2d6e66 27d9231c95e9df96',
             'b9f3350d4bdf3820 52ca1cc980157221 23bf23ac916a57f9'),
    'Boss': ('02d9d01850704f04 dd15e46aaf51301c 92fa8592409e1698',
             'c01ef146d2f9d160 93d23611e1f37c9b b7dfe9c885a8c25a'),
    'Tower': ('6e858b68bc087f79 1229e93a804bbbfc 2418866cb65ac0b5',
              '8f0bb2fd3d1c9137 f558506c8732f052 feb98e9dacd84ee0'),
    'ShuiJing': ('33e84b99814eba10 4630c0191486ab77 b53db96ac7c61964',
                 'fe719ddcacafe4ac 15cf30e467db027c 0d4de00f3f0d2d5b')
}


def export_target_rings():
    styles = {}
    for name, variants in pairs.items():
        styles[name] = {}
        for mode, prefix, keys in zip(('normal','precise'),('PuTong','JingZhun'),variants):
            prefab, material, image = keys.split()
            path = 'target/'+name+'/'+mode
            mesh = effect_mesh(path,prefab,'eccaed183e1f4795',material,image)
            nodes,_ = rig(source(path+'/prefab',prefab))
            assert any(n['name']==f'5V5_VFX_{prefix}SuoDi_{name}_01_low' for n in nodes.values())
            scale = next(n['scale'] for n in nodes.values() if n['name']=='glow')
            mat = source(path+'/Material',material)
            def read(prop,fmt):
                start = mat.index(pack('<I',len(prop))+prop)+4+len(prop)
                return unpack_from(fmt,mat,(start+3)&~3)
            styles[name][mode] = dict(scale=scale,tint=read(b'_TintColor','<4f'),
                                      multiplier=read(b'_TintColorMultiplier','<f')[0])
    (out/'target-rings.json').write_text(json.dumps(dict(mesh=mesh,styles=styles),indent=2)+'\n')
    # Two visually matched 256x256 ETC2 masks shared across target sizes.
    for mode,key in [('normal','87ccaf3e75cda771'),('precise','deed19514c90a7d8')]:
        file='target-'+mode+'.png'
        pixels=texture2ddecoder.decode_etc2a8(source(file,key),256,256)
        Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'
