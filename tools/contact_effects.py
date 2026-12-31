"""Stationary impact bursts in the two mobile 12.1.1.10 graphics tiers."""
from struct import unpack_from
from bow_impacts import impact_material, extent
from level_up import gradient_keys, particle_scale, size_keys
from export import json, out, rig, source, sources, UnityPy

# Lower detail uses a different particle system even when both share a material.
prefabs = {
    '105': ('LianPo_attack_hurt01','4193c6aeb36f2a69','e2c28253f05bd2ad'),
    '106': ('xiaoqiao_attack01_hurt','0334d9ea71482add','dccc7f398e976c55'),
    '110': ('JiaLouLuo_hurt','f309b599c182feae','eb9997b3d919fc10'),
    '112': ('gongshuban_hurt_01','295961275baa0b97','49cd19fc3b81bd24'),
    '114': ('LiuChan_hurt01','d5a4956d27a05e9d','20d2c24532b22ae9'),
    '117': ('zhongwuyan_hurt01','8e707863dc6ccc41','cde37ff3bfcf2bf3'),
    '129': ('DianWei_hurt01_01','54ce480606acb15d','b7a1cac58589a6ff'),
    '152': ('wangzhaojun_hurt01','c67104ced4715c6f','2bd31334992d65f2'),
    '153': ('LanLingWang_hurt01','16ba3717440b1095','828321b910d20316'),
    '166': ('XiangYu_hurt01','f714d1bf453279df','9735b17a25ce6bd9'),
    '167': ('Wukong_hurt01','173aa4f6254c44f3','09c94e29fb8605bf'),
    '174': ('YuJi_hurt01','e96bd2d69b85ab56','3b6be24709044bc7'),
    '184': ('caiwenji_hurt01','1faf51ebed4e8389','2e6f7dc43ccbb87d'),
    'valiant': ('XiangYu_hurt02','fa5c106868f11b8f','eb76e86dd909eb51'),
    'lane2': ('xiaobing_hurt_02','67a24764d546843a','7a76d636e8277b59'),
    'lane3': ('xiaobing_hurt_03','40a9d9d2523fbc77','812e6a1333d80c3e'),
    'lizard': ('PoisonLizard_hurt_01','4bc94b28790cca59','388cce18eab493ad'),
    'boar': ('PVPMonster_VFX_Boar_Big_Hurt_01','6ab9eaa338a4ec5c','1703fa2b25763d96'),
    'piglet': ('PVPMonster_VFX_Boar_Small_Hurt_01','afdd4c9f9d5e37d7','9a360389c841e772'),
    'venom': ('PoisonLizard_attack_01','c423cde816d9f520','a1c0a137d36dd7cc')
}

# Material, _MainTex record and visually matched stream. Two materials use
# the same flare as Hou Yi. Share those pixels, preserving their own tints.
textures = {
    'sword': ('608abf0a72814e9c','be9f0fbb6c9d3511','252a54bf5715f71d'),
    'valiant': ('d96964936ba7827b','f325cf7dc141bcfa','06ff2bd414c34636'),
    'punch-ring': ('ac89c7c7feb9e506','96ca2c46844dcc1a','579e650ca5e7afcf'),
    'punch': ('ab4fb57c9970acae','1d0ecb85af061040','074d6809758d6a3d'),
    'fan': ('334ecf1101333f5f','1c45f70f8e818696','077807a675e859b9'),
    'feather': ('1e0492a00c600091','19a698662b807f23','4f010fff3d929adb'),
    'shot': ('ccf3c1bf9ed22ac2','e4da1a49b67d29f6','0d3bb3e13ff46b91'),
    'shot-low': ('cf2340f47db46966','014c2a99f31fc610','d2c101ee40be003a'),
    'mech-ring': ('e1ea8e711355a4cf','94c2045d8615dc63','f19c53f3836b722c'),
    'mech': ('8056432dd29c7182','01a694fb33d47c57','3eae64bd6cf4f5f7'),
    'hammer': ('147068cd060c5e8d','1c39e5608e6c0fcb','3be85dd9897f25ea'),
    'hammer-low': ('af6b42bf1d756962','f3848775c16c4de5','e67db77cb4f1d2f6'),
    'glow': ('e0497425324dffaa','017b3666f3611c1b','119e0184a3c61a92'),
    'ice': ('dc250af60e5a5545','84799c7116cece50','43b56d4ab1176075'),
    'ice-low': ('a12ae7f95376f911','db57befb6956fcb8','6cfe06c6fe81db6a'),
    'dagger': ('fae2f8d868baf333','1ccc9b554e908075','cd59cc92ff159860'),
    'dagger-base': ('7ae7b368e8b94b75','6976c99f1b7ad749','1b8583a2e944554c'),
    'dagger-flash': ('d6c066dbc49c0840','5b883b8de9b71bf2','e0c758ed723cbc82'),
    'staff': ('87866bf7356781f5','6f5def35dd309dab','377582120556c0c9'),
    'staff-low': ('724cd8b72091e76c','f3848775c16c4de5','e67db77cb4f1d2f6'),
    'bolt': ('f17a66aa830ce18d','2636b43274abdde6','6af64cb2389e0ca1'),
    'bolt-low': ('b4bb877066e3a18c','b441582ca69f7dbc','008c9ee4d2b358fe'),
    'song': ('d9c5b7b0ebf2022a','47dc390e75e1c7be','382942692abfd25b'),
    'note': ('eec840d53cce5d86','7ca07d1baedd91a7','0c8a83005e29f687'),
    'lizard': ('122f57ee00d46751','4ee374e81cbdb5ad','c574f67a77a11c39'),
    'boar': ('1fc85531ed66008c','76a066e2248dd7e3','872e7c7ff57b87ea'),
    'venom': ('ef7ced8d5d1d4820','817b23447341b066','ae741b92fc6188f2')
}

def particles(p,props,scale):
    i,size,emit = p.InitialModule,p.SizeModule,p.EmissionModule
    assert size.enabled and emit.enabled and p.simulationSpeed==1
    assert emit.rateOverTime.scalar==emit.rateOverDistance.scalar==0
    assert i.startSpeed.scalar<=.01 and not i.startSize.minMaxState and not p.startDelay.minMaxState
    life = extent(i.startLifetime)
    colors = gradient_keys(p) if p.ColorModule.enabled else dict(color=[[0,1,1,1]],opacity=[[0,1]])
    data = dict(props, **colors,width=size_keys(size.curve,i.startSize.scalar*scale),
                rotation=extent(i.startRotation),life=round(life[1],5))
    if size.separateAxes:
        data['length']=size_keys(size.y,i.startSizeY.scalar*scale)
    if life[0]!=life[1]:
        data['minLife']=round(life[0],5)
    for burst in emit.m_Bursts:
        assert (burst.probability,burst.cycleCount,burst.countCurve.minMaxState)==(1,1,0)
        yield dict(data,delay=round(p.startDelay.scalar+burst.time,5),count=int(burst.countCurve.scalar))

def export_contacts():
    materials = {}
    for label,keys in textures.items():
        name = 'contact-'+label
        image = 'bow-hit-flare' if label in ('hammer-low','staff-low') else name
        ident,props = impact_material(name,image,*keys,file=image+'.png')
        materials[ident]=props
    used=set()
    profiles={}
    for lod in (3,4):
        groups={}
        for unit,entry in prefabs.items():
            name=entry[0]+'_LOD'+str(lod)
            label='contact/'+unit+'/LOD'+str(lod)
            blob=source(label,entry[lod-2])
            objects=list(UnityPy.load(blob).objects)
            names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
            assert name in names.values(), name
            sources[label]['prefab']=name
            def components(t):
                return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==t}
            renderers=components('ParticleSystemRenderer')
            emitters=components('Transform')
            nodes,_=rig(blob)
            layers=[]
            for owner,obj in components('ParticleSystem').items():
                material=unpack_from('<q',renderers[owner].get_raw_data(),124)[0]
                used.add(material)
                p=obj.read()
                scale=particle_scale(p,nodes[str(emitters[owner].path_id)],nodes)
                layers.extend(particles(p,materials[material],scale))
            assert layers
            groups[unit]=layers
        profiles[lod]=groups
    assert used==materials.keys()
    (out/'contacts.js').write_text('// Extracted by tools/contact_effects.py\nexport const contacts='+
        json.dumps(profiles,separators=(',',':'),allow_nan=False)+'\n')
