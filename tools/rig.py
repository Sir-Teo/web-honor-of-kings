from struct import unpack_from
import UnityPy

prefabs={
    'dew':'61acc714935aa5a9',
    'crystal0':'0d0bcfbabfef9265',
    'crystal1':'781040a0aa872e9e',
    'falcon':'9c03caff8e6ad74d',
    'sprite':'7a62612ca84cc019',
    'cheetah':'0a6ba5e0d8b6a0be',
    'cub':'731fb6eb4116e4ab',
    'lizard':'6fd62273dde3f26d',
    'hatchling':'7200639da011a6d3',
    'boar':'a9eca27e5b107367',
    'piglet':'c00ea31bd245888c',
    'bear':'5c5dc8a18e8dd58d',
    'firebeak':'63841e56518b912f',
    'spiketail':'b9c31d7d4bead269',
    110:'34bae14026aed44e',
    537:'fa9a1e11a8a5a171',
    'legacy':'f34034efc174f58b',
    'storm':'18bf2a628a8b57e9',
    193:'81a9ba44333eee45',
    118:'f1bf8637033463a9',
    184:'d7215f19e5bfcf06',
    129:'c52f057137604ccf',
    'overlord':'a55c92f4570e47cc',
    'tyrant':'68956d39ba325add',
    'vanguard':'528bc284c0adbd85',
    117:'339999c9012ee683',
    114:'8c071d559eef3d7a',
    112:'fa57c5c2a8c76707',
    153:'43c1e8e1b12b1e68',
    123:'6b4577ef591d7887',
    152:'a91f0e44dbdee86d',
    'warrior1':'6e21ababbc239dd2',
    'warrior0':'d74447a82546902d',
    'wizard1':'7e8206956c9321c8',
    'wizard0':'dd523d962fa07c6a',
    'archer0':'d7f19bb4e533fec8',
    'archer1':'613d3da493a0c301',
    'ballista0':'efb25fcf5d139344',
    'ballista1':'80b935929253f240',
    'cannon0':'135bb699e1af0e43',
    'cannon1':'5e06df79cce34be4',
    'super0':'fe8935236c4ff150',
    'super1':'2e116779fc865f97',
    'siege1':'336dd22c8124a806',
    'siege0':'53e30f51e17caf45',
    106:'c9b62650fb594ed3',
    109:'09d1c9567b15b793',
    'azure':'368dcb1d24170add',
    'crimson':'1bfbb07f2908c72d',
    167:"a79818fd1558dd54",166:'976f61e025cd22b2',169:'398fadbacb2a6733',105:'1bddefeda9c81615',142:'756dceec87734bfe',174:'dba9b5e769a152be',538:'b605f865641e47c5'}

def rig(blob):
    objects={o.path_id:o for o in UnityPy.load(blob).objects}
    nodes={}
    skins={}
    for key,obj in objects.items():
        if obj.type.name=='Transform':
            tr=obj.read()
            raw=objects[tr.m_GameObject.m_PathID].get_raw_data()
            offset=8+unpack_from('<I',raw)[0]*12
            length=unpack_from('<I',raw,offset)[0]
            name=raw[offset+4:offset+4+length].decode()
            nodes[str(key)]=dict(name=name,parent=str(tr.m_Father.m_PathID),
                position=[getattr(tr.m_LocalPosition,c) for c in "xyz"],rotation=[getattr(tr.m_LocalRotation,c) for c in "xyzw"],scale=[getattr(tr.m_LocalScale,c) for c in "xyz"])
        if obj.type.name=='SkinnedMeshRenderer':
            raw=obj.get_raw_data()
            # The mesh pointer follows the variable material list.
            offset=next(i for i in (192,204) if i+56+12*unpack_from("<I",raw,i+8)[0]==len(raw))
            mesh,count=unpack_from('<qI',raw,offset)
            assert 0<count<128
            skins[mesh]=[str(unpack_from('<q',raw,offset+16+12*i)[0]) for i in range(count)]
    for node in nodes.values():
        if node['name']=='16700_SunWuKong_lxy_atk_01':
            node['parent']='0'
    return nodes,skins
