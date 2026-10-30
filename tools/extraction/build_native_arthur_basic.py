"""Arthur ordinary melee source rows and original clock/amount host fixtures."""
import ast, inspect, json, struct, sys, xml.etree.ElementTree as ET
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT, REF, sha, data
import build_native_hou_yi_passive_zero_startup as zero


def window_fixture(current,previous=0,active=False):
    # Add the original runner's active-vector find/erase and leave callbacks.
    # A fresh sample skipping the whole window enters AND leaves without a
    # normal Update; it must not be relabeled as a blanket no-side-effect case.
    source=inspect.getsource(zero.fixture)
    source=source.replace('def fixture(duration,current,eventStart=0,eventLength=3000,actionLength=3000):',
      'def run(duration,current,eventStart=0,eventLength=3000,actionLength=3000,previous=0,active=False):')
    source=source.replace('actionLength if duration else 1000','actionLength')
    source=source.replace('append=ret+48','append=ret+48;leave=ret+64;find=ret+80;erase=ret+96')
    source=source.replace('[ret,enter,update,append]','[ret,enter,update,append,leave,find,erase]')
    source=source.replace('Q(0x4bc9948,append);events=[]',
      'Q(0x4bc9948,append);Q(0x4bc99b8,find);Q(0x4bc9968,erase);Q(evtable+0xc0,leave);W(track+0x6c,previous);W(track+0x34,int(active));Q(track+0x38,event);events=[]')
    source=source.replace("elif a==append:W(track+0x34,1);Q(track+0x38,event)",
      "elif a==append:W(track+0x34,1);Q(track+0x38,event)\n  elif a==leave:events.append(['leave',current])\n  elif a==find:c.reg_write(UC_ARM64_REG_W0,0)\n  elif a==erase:W(track+0x34,0)")
    env=dict(vars(zero));exec(source,env)
    result=env['run'](True,current,200,300,1500,previous,active)
    result.update(startMs=200,endMs=500,freshPreviousTrackTimeMs=previous,preparedActive=active)
    return result


def main():
    folder=ROOT/'public/reference/native-combat'
    graph=json.loads((folder/'skill-damage-types.json').read_bytes())
    cycle=json.loads((folder/'basic-attack-cycle.json').read_bytes())
    raw_rows=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes()
    table=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']
    assert sha(raw_rows)==table['sourceSha256']
    index=next(i for i,r in enumerate(table['rows']) if r['iCfgID']==166000)
    row=table['rows'][index];offset=152+1048*index
    assert struct.unpack_from('<I',raw_rows,offset)[0]==166000
    function=row['astSkillFuncInfo_bytes']['elements'][0]
    params=[p['iParam'] for p in function['astSkillFuncParam_bytes']['elements']]
    groups=[p['iParam'] for p in function['astSkillFuncGroup_bytes']['elements']]
    assert function['nSkillFuncType']==0 and params==[0,0,10000]+[0]*6+[10000]+[0]*9 and groups==[0]*19
    assert row['iDuration']==row['bAgeImmeExcute']==row['bAgeImmeStop']==0
    roots=[]
    for skill_id in [16600,16601]:
        step=next(s for s in cycle['steps'] if s['skillId']==skill_id)
        program=next(p for p in cycle['programs'] if p['key']==step['programKey'])
        raw=(REF/'volume-0'/(program['key']+'.bin')).read_bytes()
        assert sha(raw)==program['sourceSha256']
        assert program['declaredDurationMs']==1500
        props=lambda t:{p['name']:p['value'] for p in t['events'][0]['properties']}
        spawn,collision,hit=[program['tracks'][i] for i in [9,10,11]]
        assert spawn['eventClass']=='AGE::SpawnObjectDuration' and spawn['events'][0]['startMs']==200 and spawn['events'][0]['durationMs']==500
        assert props(spawn)=={'targetId':2,'objectSpaceId':0,'translation':[0,0,1500]}
        assert props(collision)=={'targetId':2,'type':0,'Size':[3000,10000,4000]}
        assert hit['events'][0]['startMs']==200 and hit['events'][0]['durationMs']==300
        assert props(hit)['TargetSkillCombine_1']==166000 and props(hit)['TargetSkillCombine_2']==166130
        roots.append({'skillId':skill_id,'rootDeclaredMs':1500,'programKey':program['key'],'programSha256':program['sourceSha256'],
          'spawnTrack':spawn,'collisionTrack':collision,'hitTrack':hit})
    hurt=next(p for p in graph['programs'] if p['key']=='33974310816dcd1a')
    assert sha((REF/'volume-0'/(hurt['key']+'.bin')).read_bytes())==hurt['sourceSha256']
    ssf=hurt['tracks'][5]
    assert ssf['eventClass']=='AGE::SkillFuncInstant' and not ssf['conditions']
    assert ssf['events'][0]['startMs']==0 and hurt['declaredDurationMs']==500
    # Original complete normal calculator, with declared optional getters as in
    # the existing independent basic-amount proof. No target execution.
    source=(ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text()
    node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef) and n.name=='percent_fixture')
    fn=ast.get_source_segment(source,node)
    fn=fn.replace('def percent_fixture(maximum,current,extraAD=0,d4=0,enabled=False,mode=1,flat=1):',
      'def basic_fixture(physical,d4,enabled):\n maximum,current,extraAD,mode,flat=10000,10000,0,0,0')
    old='u.mem_write(OWNER+0xa1,bytes([int(enabled)]));'
    assert fn.count(old)==1
    fn=fn.replace(old,'W(P+0x74,physical);W(P+0x108,10000);W(P+0x16c,0);'+old)
    fn=fn.replace("'rawBaseline':struct","'physicalAttackSnapshot':physical,'rawBaseline':struct")
    sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
    from core_code import rel
    env=dict(globals(),ref=REF,raw=data,rels=rel)
    exec(fn,env)
    amounts=[env['basic_fixture'](*args) for args in [(0,0,True),(182,0,True),(333,25,True),(333,25,False),(1000,10000,True)]]
    assert all(f['rawBaseline']==f['physicalAttackSnapshot']+(f['payloadD4'] if f['baseTermEnabled'] else 0) for f in amounts)
    entries=[window_fixture(t) for t in [0,199,200,201,499,500,501,1500]]
    assert [f['events'] for f in entries]==[[],[],[],[['enter',201],['update',1]],[['enter',499],['update',299]],[['enter',500],['update',300]],[['enter',501],['leave',501]],[['enter',1500],['leave',1500]]]
    active_windows=[window_fixture(t,201,True) for t in [201,500,501]]
    assert [f['events'] for f in active_windows]==[[['update',1]],[['update',300]],[['leave',501]]]
    tick_source=inspect.getsource(zero.fixture).replace('actionLength if duration else 1000','actionLength')
    tick_env=dict(vars(zero));exec(tick_source,tick_env)
    hurt_ticks=[dict(tick_env['fixture'](False,t,0,0,500),declaredActionMs=500) for t in [0,1,2,33]]
    assert [f['events'] for f in hurt_ticks]==[[],[['enter',1]],[['enter',2]],[['enter',33]]]
    dependencies=[{'url':'/reference/native-combat/'+name+'.json','sha256':sha((folder/(name+'.json')).read_bytes())} for name in
      ['basic-attack-cycle','basic-attack-amount','arthur-s1-runtime','arthur-s1-normal-leave','child-action-schedule','structure-hurt-actions','basic-attack-target-inputs','actor-collision-config']]
    target_inputs=json.loads((folder/'basic-attack-target-inputs.json').read_bytes())
    structure_spheres={};structure_sources=[]
    for cfg,record in target_inputs['profiles']['structures'].items():
        info=record['actorInfo'];raw_xml=(ROOT/'public'/info['url'].lstrip('/')).read_bytes();assert sha(raw_xml)==info['sha256'];xml=ET.fromstring(raw_xml)
        shape_type=int(xml.findtext('collisionType'));center=[int(xml.findtext('iCollisionCenter/'+a)) for a in ['x','y','z']];size=[int(xml.findtext('iCollisionSize/'+a)) for a in ['x','y','z']]
        assert shape_type==2 and center[0]==center[2]==0 and size[0]==record['collisionSizeXRaw']>0
        structure_spheres[cfg]={'typeRaw':shape_type,'centerRaw':center,'browserRadiusRaw':size[0]}
        structure_sources.append({'cfgId':int(cfg),'identity':record['identity'],'actorInfo':info,'centerRaw':center,'sizeRaw':size,'configuredRadiusChoiceRaw':size[0]})
    assert len(structure_spheres)==12
    proof={'schemaVersion':1,'codeVersion':'12.1.1.6','scope':'Ordinary Arthur16600/16601 hit-window and166000 primary amount/startup declarations',
      'dependencies':dependencies,'roots':roots,'primary':{'combineId':166000,'rowIndex':index,'sourceByteOffset':offset,
      'rawTableSha256':sha(raw_rows),'rawRowSha256':sha(raw_rows[offset:offset+1048]),'parameters':params,'growthGroups':groups,
      'bAgeImmeExcute':row['bAgeImmeExcute'],'bAgeImmeStop':row['bAgeImmeStop'],'rawDuration':row['iDuration'],
      'programKey':hurt['key'],'programSha256':hurt['sourceSha256'],'declaredActionMs':500,'skillFuncInstantTrack':5,'skillFuncInstantStartMs':0},
      'amountFixtures':amounts,'freshHitWindowFixtures':entries,'activeHitWindowFixtures':active_windows,'freshHurtTickFixtures':hurt_ticks,'structureConfiguredShapes':structure_sources,
      'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()} for a,n in [(0x2d1f39c,0x394),(0x2fea76c,0x220),(0x2fea98c,0x378),(0x2fead04,0x40)]],
      'conclusions':{'amount':'166000 matches ordinary selector0/flat0/Param2=10000/Param9=10000; AD + enabled property36. Snapshot values remain explicit inputs.',
      'window':'Fresh Duration200 equality waits; firstpositive after200 through500 inclusive enters/updates. Fresh samples beyond500 enter then leave without normalUpdate; no blanket side-effect-free skip claim. Already-active crossing500 leaves before normalUpdate.',
      'hurt':'Primary immediate0 waits next normal chosen snapshot under explicit context overridefalse. Local SkillFuncInstant0 waits at0, enters onpositive. No parent overshoot or fabricated66 initialdelta.',
      'secondary':'Root requests166000 then166130. Secondary is source-grouped mark trigger, never an unconditional extra amount. Present marks and accepted P5 remain separate.'},
      'fixtureContract':{'originalCompleteNormalCalculator':True,'originalCompleteFreshEventRunner':True,'targetCalls':0,
      'stubs':['Event enter/update record only; active-duration vector append modeled','Optional/keyed amounts return0; external getter inputs explicit; normal selectors and coefficients execute original instructions']},
      'limits':['No actual native input, attack acceptance, controller/candidate enumeration or HP observation.',
      'Configured local box does not establish current installed shape/physical pose/axes or parent-follow. First-sample whole-window skip enter/leave side effects remain outside the normal-update helper admission.',
      'Root AS, manager phase, selected target query, normal receiver and no forced/reentry/leave-hit overrides are caller admissions.',
      'A1E1 conditional hit-reaction/stop/animation, native complete packet/critical/shield/HP outputs and166130 present-mark behavior remain separate.']}
    path=folder/'arthur-basic.json';path.write_text(json.dumps(proof,indent=2)+'\n')
    profile={'url':'/reference/native-combat/arthur-basic.json','sha256':sha(path.read_bytes()),'skillIds':[16600,16601],
      'rootDeclaredMs':1500,'hitStartMs':200,'hitEndMs':500,'queryIntervalMs':1000,'perTargetIntervalMs':1000,'candidateBudget':1,
      'spawnStartMs':200,'spawnEndMs':700,'localTranslationRaw':[0,0,1500],'fullSizeRaw':[3000,10000,4000],
      'primaryCombineId':166000,'secondaryCombineId':166130,'primaryImmediate':False,'primaryDeclaredMs':500,'primaryTickStartMs':0}
    (ROOT/'src/native-arthur-basic-profile.ts').write_text('// Generated by build_native_arthur_basic.py.\nexport const NATIVE_ARTHUR_BASIC = '+json.dumps(profile,indent=2)+' as const;\nexport const NATIVE_ARTHUR_BASIC_STRUCTURE_SPHERES = '+json.dumps(structure_spheres,indent=2)+' as const;\n')
    print(profile['sha256'])


if __name__=='__main__':main()
