#!/usr/bin/env python3
"""Original ARM64 host-only conditional S1 local particle proof; no target operations."""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
RAWPATH=Path('/Users/teodev/Developer/hok-reference/recovered/libunity-valid.so');raw=RAWPATH.read_bytes()
with RAWPATH.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
sha=lambda b:hashlib.sha256(b).hexdigest()
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
def evidence(name,a,n):
 b=data(a,n);c=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);c.skipdata=True
 return dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in c.disasm(b,a)])
def machine():
    u = Uc(UC_ARCH_ARM64, UC_MODE_ARM)
    for s in segments:
        a = s['p_vaddr'] & ~4095
        n = (s['p_vaddr'] + s['p_memsz'] + 4095 & ~4095) - a
        u.mem_map(a, n)
        u.mem_write(s['p_vaddr'], raw[s['p_offset']:s['p_offset'] + s['p_filesz']])
    u.mem_map(1073741824, 1048576)
    u.mem_map(1342177280, 65536)
    u.reg_write(UC_ARM64_REG_FPCR, 0)
    return u
def birth(color=4294967295, translation=(0, 0, 0), full=False,dt=0):
    u = machine()
    put = lambda a, f, *x: u.mem_write(a, struct.pack(f, *x))
    ps = 1073741824
    pr = ps + 4096
    da = ps + 12288
    job = ps + 20480
    temp = ps + 24576
    mat = ps + 28672
    sp = 1342238720
    put(ps + 88, '<Q', pr)
    put(job, '<QQQ', ps, temp, ps+0x40000)
    put(ps+0x40000+0x148,'<4f',1,1,1,0)
    put(temp + 44, '<f', 10)
    for off, val in [(32, 2), (64, -0.009999999776482582), (160, .8500000238418579), (192, 1), (224, 1), (256, 0), (288, 0), (320, 0), (352, 0)]:
        put(pr + off + 12, '<f', val)
    rgba = [.8014705777168274,.8014705777168274,.8014705777168274,.609000027179718]
    put(pr + 136, '<4f', *rgba)
    put(pr + 416, '<16I', *range(1, 17))
    put(pr + 480, '<I', color)
    put(pr + 484, '<4f', 1, 1, 1, 0)
    put(pr + 520, '<ff', 1, float('inf'))
    put(mat, '<16f', 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, *translation, 1)
    for i, off in enumerate(range(8, 1992, 32)):
        put(da + off, '<Q', ps + 65536 + i * 256)
    for i, off in enumerate(range(1840, 2000, 8)):
        put(pr + off, '<Q', ps + 196608 + i * 256)
    put(pr+0x228,'<B',1)
    put(pr+0x22c,'<I',5)
    put(pr+0x450,'<16I',*range(1,17))
    put(da + 24, '<Q', 4)
    put(da + 2008, '<B', 1)
    put(30901904, '<B', 1)
    put(30901888, '<8H', *[128] * 8)
    put(sp, '<QQQB', temp + 256, 0, temp + 768, 1)
    for r, v in [(UC_ARM64_REG_X0, job), (UC_ARM64_REG_X1, temp + 1024), (UC_ARM64_REG_X2, 0), (UC_ARM64_REG_X3, temp + 1280), (UC_ARM64_REG_X4, mat), (UC_ARM64_REG_X5, da), (UC_ARM64_REG_X6, 0), (UC_ARM64_REG_X7, temp + 1536), (UC_ARM64_REG_SP, sp), (UC_ARM64_REG_LR, ps + 983040)]:
        u.reg_write(r, v)
    put(temp+1024,'<3f',1,0,1)
    u.reg_write(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',dt))[0])
    u.emu_start(22749356, ps + 983040 if full else 22752312, count=100000)

    def lane(off, kind='f'):
        p = struct.unpack('<Q', u.mem_read(da + off, 8))[0]
        return struct.unpack('<' + kind, u.mem_read(p, 4))[0]
    return dict(deltaSeconds=f32(dt),position=[lane(o)for o in [8,40,72]],velocity=[lane(o)for o in [104,136,168]],normalizedAgePercent=lane(968),size=lane(680),reciprocalLifetime=lane(1000))
def step(position,velocity,age,dt):
 u=machine();put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));ps=0x40000000;pr=ps+0x1000;da=ps+0x3000;job=ps+0x5000;tmp=ps+0x6000
 put(ps+0x58,'<Q',pr);put(job,'<QQ',ps,pr);put(tmp,'<Q',1);put(tmp+0x20,'<4f',*([dt]*4));put(pr+0x7c0,'<Q',tmp+0x100)
 for i,off in enumerate([8,0x28,0x48,0x68,0x88,0xa8,0xc8,0xe8,0x108,0x3c8,0x3e8]):
  target=ps+0x10000+i*0x100;put(da+off,'<Q',target)
  val=position[i]if i<3 else velocity[i-3]if i<6 else age if off==0x3c8 else .5 if off==0x3e8 else 0
  put(target,'<4f',*([val]*4))
 put(da+0x18,'<Q',4)
 for r,v in [(UC_ARM64_REG_X0,job),(UC_ARM64_REG_X1,da),(UC_ARM64_REG_X2,0),(UC_ARM64_REG_X3,tmp),(UC_ARM64_REG_X4,tmp+0x20),(UC_ARM64_REG_X5,0),(UC_ARM64_REG_SP,0x5000f000)]:u.reg_write(r,v)
 u.emu_start(0x15af6d0,0x15afa0c,count=10000)
 def lane(off):return struct.unpack('<f',u.mem_read(struct.unpack('<Q',u.mem_read(da+off,8))[0],4))[0]
 return dict(inputPosition=position,inputVelocity=velocity,inputAgePercent=age,deltaSeconds=f32(dt),position=[lane(o)for o in [8,0x28,0x48]],normalizedAgePercent=lane(0x3c8),stopRva='0x15afa0c-before-retirement')
# Source data admission, not a screenshot inference.
manifest=ROOT/'public/assets/native/projectiles/angela-s1/manifest.json';doc=json.loads(manifest.read_text())
pref=next(x for x in doc['prefabs']if x['registry']['suffix']=='_LOD4')
obj=next(x for x in pref['objects']if str(x['pathId'])=='-5160307832499739303');a=obj['data']
assert a['moveWithTransform']==0 and a['scalingMode']==2 and a['ringBufferMode']==0
assert a['ShapeModule']['enabled'] and a['ShapeModule']['type']==5
assert all(a['ShapeModule']['m_Scale'][k]==0 for k in 'xyz')
assert a['InitialModule']['startSpeed']['scalar']==f32(-.01) and a['InitialModule']['startLifetime']['scalar']==2
assert a['lengthInSec']==f32(.1) and a['simulationSpeed']==1 and a['startDelay']['minMaxState']==0 and a['startDelay']['scalar']==0 and not a['prewarm']
assert a['InitialModule']['maxNumParticles']==1 and not a['InitialModule']['size3D'] and not a['InitialModule']['rotation3D']
for field,val in [('startLifetime',2),('startSpeed',f32(-.01)),('startSize',f32(.85)),('startRotation',0),('gravityModifier',0)]:
 assert a['InitialModule'][field]['minMaxState']==0 and a['InitialModule'][field]['scalar']==val
for field in ['m_Position','m_Rotation']:
 assert all(a['ShapeModule'][field][k]==0 for k in 'xyz')
assert not a['ShapeModule']['alignToDirection'] and all(a['ShapeModule'][k]==0 for k in ['randomDirectionAmount','sphericalDirectionAmount','randomPositionAmount'])
em=a['EmissionModule'];assert em['enabled'] and em['m_BurstCount']==1
for field in ['rateOverTime','rateOverDistance']:assert em[field]['minMaxState']==0 and em[field]['scalar']==0
b=em['m_Bursts'][0];assert b['time']==0 and b['cycleCount']==1 and b['probability']==1 and b['countCurve']['minMaxState']==0 and b['countCurve']['scalar']==1
assert [k for k,v in a.items()if isinstance(v,dict)and v.get('enabled')]==['InitialModule','ShapeModule','EmissionModule','ColorModule']

fixtures=[birth(full=True,dt=x)for x in [.00001,.016,.066,.1]]
for f in fixtures:
 assert f['position'][2]==f32(f32(-.01)*f['deltaSeconds']) and f['normalizedAgePercent']==f32(f32(f['deltaSeconds']*100)*.5)
steps=[step(f['position'],f['velocity'],f['normalizedAgePercent'],.016)for f in fixtures]
steps.extend([step([2,3,-4],[0,0,f32(-.01)],99,.066),step([0,0,0],[0,0,f32(-.01)],100,.1)])
for s in steps:
 assert s['position']==[f32(p+f32(f32(v+0)*s['deltaSeconds']))for p,v in zip(s['inputPosition'],s['inputVelocity'])]
 assert s['normalizedAgePercent']==min(f32(s['inputAgePercent']+f32(s['deltaSeconds']*100)*.5),f32(100.00000762939453))
code=[evidence(*x)for x in [
 ('second-icall-table-registration',0x1846c3c,0xa0),('per-update-current-transform-cache-before-worker',0x159f584,0x138),('effective-selector-raw0',0x159dc64,0x148),('current-transform-cache-builder',0x159e0a8,0x2b0),
 ('ordinary-worker-integrate-and-birth',0x15a2c38,0x1a0),('ordinary-birth-stack-count-and-identity-matrix',0x15a3a30,0x98),('ordinary-initializer-argument-capture',0x15b20ac,0xc8),
 ('shape-enabled-and-defaults',0x15b2c38,0x44),('shape-type5-dispatch',0x1a06094,0x24),('shape-type5-zero-scale',0x1a099f0,0x1d0),('shape-zero-direction-fallback',0x1a14e08,0xb0),
 ('birth-fraction-age-and-speed',0x15b2e14,0xb8),('birth-final-age-position',0x15b3020,0x108),('constant-startspeed-evaluate-and-multiply',0x15b37fc,0x44),
 ('ordinary-age-and-position-kernel',0x15af6d0,0x33c),('render-current-cache-raw0-identity-raw1',0x15e9044,0x38),('emission-burst-fraction-write',0x15f6374,0x30)]]

def burst(dt):
 u=machine();put=lambda a,f,*x:u.mem_write(a,struct.pack(f,*x));state=0x40000000;cfg=state+0x1000;out=state+0x2000;b=cfg+0x50
 put(state+0xc,'<4I',1,2,3,4);put(cfg+0x48,'<I',1);put(b+8,'<f',0);put(b+0x14,'<H',0);put(b+0x1c,'<f',1);put(b+0x30,'<I',1);put(b+0x34,'<f',.01);put(b+0x38,'<f',1)
 for r,v in [(UC_ARM64_REG_X0,state),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,cfg),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_LR,state+0xf0000)]:u.reg_write(r,v)
 for r,v in [(UC_ARM64_REG_S0,0),(UC_ARM64_REG_S1,dt),(UC_ARM64_REG_S2,f32(.1))]:u.reg_write(r,struct.unpack('<I',struct.pack('<f',v))[0])
 u.emu_start(0x15f6228,state+0xf0000,count=10000)
 result=dict(deltaSeconds=f32(dt),burstCount=u.reg_read(UC_ARM64_REG_X0),continuousCount=struct.unpack('<Q',u.mem_read(out,8))[0],stateFloat3=list(struct.unpack('<3f',u.mem_read(state,12))))
 assert result['burstCount']==1 and result['continuousCount']==0 and result['stateFloat3']==[1,0,1]
 return result
burstFixtures=[burst(x)for x in [.00001,.016,.066,.1]]
# Exact second icall registration array, independent of first 3850-entry array.
with RAWPATH.open('rb')as f:
 e=ELFFile(f);rel={r['r_offset']:r['r_addend']for sec in e.iter_sections()if sec['sh_type']=='SHT_RELA'for r in sec.iter_relocations()if r['r_info_type']==1027}
getters=[]
for index in [125,133,143,163,165,167,169,233,235,237]:
 nameAddr=rel[0x1c1dbf0+index*8];name=data(nameAddr,220).split(b'\0')[0].decode();callback=rel[0x1c1f638+index*8]
 getters.append(dict(index=index,name=name,nameRva=hex(nameAddr),callbackRva=hex(callback),code=evidence(name,callback,0x50)))

proof=dict(schemaVersion=1,authority='Original APK12.1.1.6 retained Unity instructions plus host-only ARM64 Unicorn FPCR0 fixtures; no native calls or live particle claim.',unitySha256=sha(raw),source=dict(manifestUrl='/assets/native/projectiles/angela-s1/manifest.json',manifestSha256=sha(manifest.read_bytes()),fileKey=obj['fileKey'],particlePathId=obj['pathId'],explicitLOD=4),authored=dict(systemDuration=a['lengthInSec'],moveWithTransformRaw=0,scalingModeRaw=2,ringBufferModeRaw=0,shape=a['ShapeModule'],emission=a['EmissionModule'],initial=a['InitialModule']),conditions=['Fresh ordinary first system interval previous0,current=dt with 0<dt<=0.1 and no existing particles; not arbitrary pooled reuse.','Source default emission size/speed/lifetime multipliers1 and white emission color; no inherited velocity or external motion overrides.','Enabled source shape5 has zero scale/offset/rotation; source normalized direction fallback+Z then constant speed−.01. RNG still advances; helper does not reproduce scheduler/RNG state.','Ordinary step flag7e0=false, external velocity0, reciprocal lifetime.5, ringBuffer0; snapshots stop before native retirement/post modules.','Explicit LOD4/authored scalar stage only; no claim of selected active LOD or native clock.'],namedGetters=getters,burstFixtures=burstFixtures,firstUpdateFixtures=fixtures,ordinaryStepFixtures=steps,attachment=dict(updateCacheRva='0x159f5b4',ordinaryWorkerRva='0x159f6ac',renderSelectRva='0x15e9060',raw0Uses='current runtimeState+0x3c cache',raw1Uses='identity1d85b80',scalingMode2='cache particle scale154 unit; current emitter hierarchy rotation/translation remains caller input'),admitted=dict(conditionalFirstUpdateLocalPosition=True,conditionalOrdinaryKernelStep=True,currentEmitterAttachmentSelection=True,retirement=False,pooledReuse=False,emissionScheduler=False,liveParticle=False),code=code)
out=ROOT/'public/reference/native-projectiles/angela-s1-local-particle.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()))
