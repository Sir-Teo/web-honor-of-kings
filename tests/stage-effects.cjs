const dash=require('../web/assets/thunderblaze.json')
const echo=require('../web/assets/echo.json')
const {pinwheel,scatter,blades,formation}=require('../web/assets/feathers.json')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const cpu=process.env.CANVAS==='1'
  const browser=await launchChrome({canvas:cpu})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      p.setDefaultTimeout(8000)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          let t=window.sample??(now-played)/1000
          // Keep the absolute sample in Gao's second clip after the first frame
          // consumes the 450 ms charge and shifts the follow-up queue.
          if(pick.id===153&&skillSlot===2&&followUps?.length===0&&t>=.45)t-=.45
          if(pick.id===538&&skillSlot===2||pick.id===123&&skillSlot===2&&followUps?.length===0)t-=(played-skillStart)/1000
          if((pick.id===167||pick.id===537)&&skillSlot===1)t-=(played-skillStart)/1000
          if((pick.id===114||pick.id===129||pick.id===169)&&skillSlot===0&&followUps?.length){
            preview=followUps.at(-1);followUps=[]
          }`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(model.showSkill){
            if(pick.id===112)window.launcherModel=model
            if(pick.id===110)window.burstArrows=model.getObjectByName('guangjian_01')?.geometry.drawRange.count/6
            const visible=model.children.filter(m=>(m.isMesh||m.isSprite)&&!m.isSkinnedMesh&&m.visible).map(m=>m.name)
            if(pick.id===123)model.traverseVisible(o=>{
              if(o.name.startsWith('sweep_daoguang_'))visible.push(o.name)
            })
            const arena=model.getObjectByName('1231_LvBu_Mid004')
            if(arena?.visible)visible.push(arena.name)
            for(const part of ['daoguang_01','daoguang_05','qiu_an'])if(model.getObjectByName(part)?.visible)visible.push(part)
            if(model.shields?.visible)visible.push(model.shields.children[0].name)
            if(model.getObjectByName('Burning Sun Arrow')?.visible)visible.push('Burning Sun Arrow')
            if(pick.id===117){
              const prop=model.getObjectByName('Bip001 Prop1')
              for(const part of prop.children)if(part.visible)visible.push(part.name)
            }
            window.splitModel=model.getObjectByName('lanlinwang_van_01')
            const double=model.getObjectByName('Furious Advance double')?.visible
            const blade=model.children.find(m=>m.name==='Vortex Brand'&&m.visible)
            window.stageState={sampleTime,recast:recast?.clip,id:pick.id,slot:preview?skillSlot:null,visible,t:pick.id===537&&skillSlot===1?window.effectAge:t,double,height:camera.position.y,
              armored:model.suit?.visible,suitBlade:!!blade&&blade.material.map===model.suit.material.map,
              fade:model.fadeOpacity,split:model.getObjectByName('lanlinwang_van_01')?.visible}
            window.bounds=()=>{
              const point=model.position.clone(),xs=[],ys=[]
              model.traverseVisible(m=>{
                if(!m.visible||!m.isSkinnedMesh)return
                for(let i=0;i<m.geometry.attributes.position.count;i++){
                  m.getVertexPosition(i,point)
                  if(m.parent===arena&&point.y<0)continue
                  point.applyMatrix4(m.matrixWorld).project(camera)
                  xs.push(point.x);ys.push(point.y)
                }
              })
              return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]
            }
          }`)
        await route.fulfill({response,body:body
          .replace('(performance.now()-skillStart)/1000','window.recastAge??(performance.now()-skillStart)/1000')
          .replace('(now-skillStart)/1000,opening?.spear','window.effectAge??(now-skillStart)/1000,opening?.spear')})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      for(const [name,id,frames] of [
        ['Lian Po',105,[[.18,'nengliangzhao_van_02'],[.49,'zeze_van_Plane001b'],[2.34,'xuan_van_03_2']]],
        ['Ying',538,[[.26,'Knife_van_01b'],[.39,'ZhangFei_sea_15'],[.62,'ZhangFei_sea_15']]],
        ['Garuda',110,[[.82,'110_jialouluo_spell01_yu4_Mid'],[.22,'anguang'],[1.28,'guangjian_01']]],
        ['Devara',537,[[.27,'thunder-flash'],[.45,'tuan'],[.86,'thunder-flash']]],
        ['Wuyan',117,[[.23,'hammer-rocks'],[.88,'hammer-impact'],[1.24,'hammer-rocks']]],
        ['Luban No.7',112,[[.32,'gongshuban_a_0001'],[.72,'liu_van_01'],[.26,'paodan_a_0001']]],
        ['Arthur',166,[[.34,'Chongjibo_xjj_02'],[.71,'yasedun_van_01'],[.69,'yuanxuanze_van_01']]],
        ['Gao Changgong',153,[[.4,'lanlinwang_van_01'],[.49,'bishou_lanlingwang_wjf_01'],[.26,'ms_CPgt_wlt_099']]],
        ['Kaizer',193,[[.55,'Vortex Brand'],[.52,'Mokai_a_0001'],[.85,'yuanhuan_cpmj_3g_007']]],
        ['Hou Yi',169,[[.46,'jian_dr_02'],[.83,'houyi_van_01'],[.94,'Burning Sun Arrow']]],
        ['Angela',142,[[.34,'huoqiu_fly_01'],[.99,'MeiLin vortex core'],[.69,'anqila_van_02']]],
        ['Wang Zhaojun',152,[[.48,'Ice_bo_02'],[1.42,'Bingzhui_CPxs_kx_001'],[1.87,'Snow']]],
        ['Wukong',167,[[.35,'yuanzhu_xjj_02'],[.556,'Furious Advance arc'],[.34,'jingubang_van_01_High']]],
        ['Dian Wei',129,[[.42,'ms_CPmj_pxy_142_s3'],[.47,'ms_CPmj_QX_pmq_082'],[.66,'ms_CPmj_QX_pmq_079']]],
        ['Lu Bu',123,[[.69,'ms_CPmj_ljy_008'],[.58,'ms_CPmj_lzq_101'],[1.76,'1231_LvBu_Mid004']]],
        ['Sun Bin',118,[[.4,'ms_CPgt_yzw_019'],[.45,'helix_ryan_012'],[.72,'other_bo_50_1']]],
        ['Cai Yan',184,[[.4,'xuanzeyuanhuan_van_06'],[.68,'plane_ryan_008'],[2.2,'other_bo_06']]],
        ['Xiao Qiao',106,[[.72,'sanzi_xjj_01'],[.72,'other_bo_33'],[1.1,'meteor']]],
        ['Consort Yu',174,[[1.12,'Ray_a_0022'],[.68,'Circle_a_0006'],[.55,'ms_qiliu_zhuli_001']]],
        ['Daji',109,[[.68,'ms_CPgt_wlt_130'],[.72,'ms_CPgt_wlt_124'],[.57,'ms_CPgt_wlt_124']]],
        ['Liu Shan',114,[[.88,'ms_CPgt_zy_243'],[.63,'ms_CPgt_zy_232'],[1.26,'ms_CPgt_zy_246']]]
      ]){
        await press('.roster button:has-text("'+name+'")')
        await p.waitForFunction(id=>window.stageState?.id===id&&!stageState.visible.length,id)
        for(const [i,[t,mesh]] of frames.entries()){
          await p.evaluate(([t,id])=>{window.sample=t;if(id===110||id===537)window.effectAge=t},[t,id])
          if(hasTouch)await press('.skills button:nth-child('+(i+1)+')')
          else await p.keyboard.press('qer'[i])
          // Wang's prison and blizzard persist after the casting pose ends.
          const poseSlot=id===152&&i!==0?null:i
          await p.waitForFunction(([slot,mesh])=>stageState.slot===slot&&stageState.visible.includes(mesh),[poseSlot,mesh])
            .catch(async e=>{console.error(width,id,i,mesh,await p.evaluate(()=>stageState),errors.slice(0,3));throw e})
          if(id===142&&i<2||id===169&&i>0||id===184&&i===1||id===193&&i!==1){
            const [span,release,frameAtRelease,frames]=id===142?[i?1:1.066,.2,6,i?33:34]:
              id===169?i===1?[1.5,.25,7.5,48]:[1.2,.3,9,48]:
              id===184?[1.5,.2,6,44]:i===0?[1.2,.1,5,36]:[1.5,1,30,46]
            for(const [at,frame] of [[release,frameAtRelease],[(span+release)/2,(frames+frameAtRelease)/2],[t,null]]){
              await p.evaluate(at=>window.sample=at,at)
              await p.waitForFunction(at=>stageState.t===at,at)
              if(frame!=null)assert.ok(Math.abs(await p.evaluate(()=>stageState.sampleTime*30)-frame)<1e-6)
            }
          }
          if(id===118&&i!==1){
            for(const [at,frame] of [[.066,0],[.266,i===0?8:6],[t,null]]){
              await p.evaluate(at=>window.sample=at,at)
              await p.waitForFunction(at=>stageState.t===at,at)
              if(frame!=null)assert.equal(await p.evaluate(()=>stageState.sampleTime*30),frame)
            }
          }
          if(id===118&&i===2){
            assert.ok(!await p.evaluate(()=>stageState.visible.includes('sunbin_biao_wjf_001')))
            await p.evaluate(()=>window.sample=1.2)
            await p.waitForFunction(()=>stageState.t===1.2&&stageState.visible.includes('sunbin_biao_wjf_001'))
          }
          if(id===105){
            const samples=[[[.4,27],[.6,40]],[[1,30]],[[.75,24],[1.2,36],[2.55,78]]]
            for(const [at,frame] of samples[i]){
              await p.evaluate(at=>window.sample=at,at)
              await p.waitForFunction(at=>stageState.t===at,at)
              assert.equal(await p.evaluate(()=>stageState.sampleTime*30),frame)
            }
          }
          if(id===105&&i===2){
            await p.evaluate(()=>window.sample=2.8)
            await p.waitForFunction(()=>!stageState.visible.includes('xuan_van_03_2')&&
              ['dimian_CPxs_rmx_003','zeze_van_Plane001','fangpian_van_01'].every(key=>stageState.visible.includes(key)))
          }
          if(cpu){
            const samples=await p.evaluate(()=>{
              const c=document.querySelector('.stage canvas')
              const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
              let visible=0
              const colors=new Set()
              for(let k=0;k<pixels.length;k+=4)if(pixels[k+3]>100){
                colors.add(pixels[k]);visible++
              }
              return [visible,colors.size]
            })
            assert.ok(samples[0]>120&&samples[1]>28,JSON.stringify({width,id,i,samples}))
          }
          if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(cpu?'cpu-':'')+'stage-'+[width,id,i].join('-')+'.jpg'})
          if(id===117&&i===1){
            assert.equal(await p.evaluate(()=>stageState.visible.includes('1171_ZhongWuYan_Mid')),false)
            await p.evaluate(()=>window.sample=.36)
            await p.waitForFunction(()=>stageState.t===.36&&['1171_ZhongWuYan_Mid','glow_1'].every(n=>stageState.visible.includes(n)))
            if(process.env.CAPTURE)await p.screenshot({path:'.work/hammer-charge-'+width+'.jpg'})
            await p.evaluate(()=>window.sample=.88)
            await p.waitForFunction(()=>stageState.t===.88&&!stageState.visible.includes('glow_1'))
          }
          if(id===123&&i===2){
            assert.ok(!await p.evaluate(()=>stageState.visible.some(name=>name.startsWith('sweep_daoguang_'))))
            await p.evaluate(()=>window.sample=2.2)
            await p.waitForFunction(()=>stageState.visible.filter(name=>name.startsWith('sweep_daoguang_')).length===4)
            if(process.env.LU_CAPTURE)await p.screenshot({path:process.env.LU_CAPTURE+width+'stage.jpg'})
          }
          if(id===123)assert.equal(await p.evaluate(()=>stageState.visible.includes('qiu_an')),i===1)
          if(id===123)assert.equal(await p.evaluate(()=>stageState.visible.filter(n=>n.startsWith('daoguang_0')).length),i===0?2:0)
          if(id===110){
            const names=await p.evaluate(()=>stageState.visible)
            if(i===0)assert.ok(names.includes(blades.name)&&names.includes(formation.meshes.crest.name))
            if(i===1)assert.ok(names.includes(formation.meshes.blessing.name)&&!names.includes(blades.name))
            if(i===2)assert.ok(names.includes(pinwheel.name))
          }
          if(id===167){
            assert.equal(await p.evaluate(()=>stageState.double),i===1)
            assert.equal(await p.evaluate(()=>stageState.visible.filter(n=>n==='liu_van_01').length),2)
          }
          const bounds=await p.evaluate(()=>window.bounds())
          assert.ok(bounds.every(x=>Math.abs(x)<=1),JSON.stringify({width,id,i,bounds}))
          if(id===152){
            const names=[['Hanqi_CPxs_zl_004'],['Hanqi_CPxs_kx_001'],['Feng_CPxs_kx_001','Hanqi_CPxs_zl_002','xuanzeyuanhuan_van_01']]
            assert.ok(await p.evaluate(names=>names.every(n=>stageState.visible.includes(n)),names[i]))
            if(i===2){
              await p.evaluate(()=>window.sample=.3)
              await p.waitForFunction(()=>stageState.t===.3&&['xuanzeyuanhuan_van_06','fangpian_van_01'].every(n=>stageState.visible.includes(n)))
              assert.ok((await p.evaluate(()=>window.bounds())).every(x=>Math.abs(x)<=1))
              await p.evaluate(()=>window.sample=.52)
              await p.waitForFunction(()=>stageState.t===.52&&!stageState.visible.includes('xuanzeyuanhuan_van_06'))
            }
            if(i===1){
              await p.evaluate(()=>window.sample=.4)
              await p.waitForFunction(()=>stageState.t===.4&&stageState.visible.includes('Hanqi_CPxs_zl_003'))
              assert.ok(!await p.evaluate(()=>stageState.visible.includes('Hanqi_CPxs_kx_001')))
            }
          }
          if(id===106&&i===1){
            await p.evaluate(()=>window.sample=.565)
            await p.waitForFunction(()=>stageState.t===.565&&stageState.visible.includes('yuanhuan_a_0009_1'))
            assert.ok(!await p.evaluate(()=>stageState.visible.includes('other_bo_33')))
            await p.evaluate(()=>window.sample=.6)
            await p.waitForFunction(()=>stageState.t===.6&&stageState.visible.includes('other_bo_33'))
            assert.ok(!await p.evaluate(()=>stageState.visible.includes('yuanhuan_a_0009_1')))
          }
          if((id===152||id===142)&&i===1){
            await p.evaluate(()=>window.sample=2.2)
            await p.waitForFunction(mesh=>stageState.t===2.2&&stageState.slot===null&&stageState.visible.includes(mesh),id===142?'anqila_xuanfeng_a_RM':mesh)
            await p.evaluate(()=>window.sample=3.8)
            await p.waitForFunction(()=>stageState.t===3.8&&!stageState.visible.length)
          }
          if(id===174&&i===0){
            // At 660 ms plus 18 units at 32 per second, impact replaces flight.
            await p.evaluate(()=>window.sample=1.28)
            await p.waitForFunction(()=>stageState.t===1.28&&stageState.visible.includes('Ray_a_0002'))
            assert.ok(!await p.evaluate(()=>stageState.visible.includes('Ray_a_0022')))
          }
          if(id===537&&i===0)assert.ok(await p.evaluate(name=>stageState.visible.includes(name),dash.trace.name))
          if(id===537&&i===1){
            for(const [t,orb,glow] of [[.38,true,false],[.45,true,true],[.61,true,true],[1.07,false,true],[1.23,false,false]]){
              await p.evaluate(t=>window.effectAge=window.sample=t,t)
              await p.waitForFunction(t=>stageState.t===t,t)
              const names=await p.evaluate(()=>stageState.visible)
              assert.equal(names.includes('tuan'),orb)
              assert.equal(names.includes(echo.judgment.ring.name),glow)
              if(process.env.CAPTURE&&t===.61)await p.screenshot({path:'.work/judgment-stage-'+width+'.jpg'})
            }
          }
          if(id===537&&i===2){
            const check=keys=>p.waitForFunction(names=>names.every(n=>stageState.visible.includes(n)),keys.map(key=>echo[key].name))
            await check(['rise','weapon','rim'])
            await p.evaluate(()=>window.sample=1.64)
            await check(['spread','lightning','cracks','aura'])
            await p.evaluate(()=>window.sample=9.6)
            await p.waitForFunction(()=>stageState.t===9.6&&!stageState.visible.length)
          }
          if(id===112&&i!==1){
            const names=await p.evaluate(()=>stageState.visible)
            assert.ok(names.includes('fazheng_jp_05')&&names.includes('Plane005'))
            if(i===2)assert.ok(names.includes('ms_CPmj_lzq_009')&&names.includes('fazhen'))
            if(i===0){
              await p.evaluate(()=>window.sample=.3)
              await p.waitForFunction(()=>stageState.t===.3&&stageState.visible.includes('gongshuban_a_0001'))
              const gap=await p.evaluate(()=>{
                const hand=launcherModel.getObjectByName('Bip001 R Hand')
                const shell=launcherModel.children.find(m=>m.name==='gongshuban_a_0001'&&m.visible)
                return hand.getWorldPosition(hand.position.clone()).distanceTo(shell.getWorldPosition(hand.position.clone()))
              })
              assert.ok(gap<.0001,'preview hand separation '+gap)
            }
            await p.evaluate(()=>window.sample=.84)
            await p.waitForFunction(()=>stageState.t===.84&&['baozha_van_01','Cylinder001','Plane_a_003'].every(n=>stageState.visible.includes(n)))
            if(i===2){
              await p.evaluate(()=>window.sample=12.3)
              await p.waitForFunction(()=>stageState.t===12.3&&stageState.visible.includes('paodan_a_0001'))
              await p.evaluate(()=>window.sample=14.1)
              await p.waitForFunction(()=>stageState.t===14.1&&stageState.visible.includes('paodan_a_0001')&&!stageState.visible.includes('fazhen'))
              await p.evaluate(()=>window.sample=14.2)
              await p.waitForFunction(()=>stageState.t===14.2&&stageState.visible.includes('baozha_van_01'))
              await p.evaluate(()=>window.sample=14.6)
              await p.waitForFunction(()=>stageState.t===14.6&&!stageState.visible.length)
            }
          }
          if(id===112&&i===1){
            await p.evaluate(()=>window.sample=.59)
            await p.waitForFunction(()=>stageState.t===.59&&!stageState.visible.includes('liu_van_01'))
            await p.evaluate(()=>window.sample=.6)
            await p.waitForFunction(()=>stageState.t===.6&&stageState.visible.includes('Shark Cannon glow'))
            const distance=await p.evaluate(()=>{
              const gun=launcherModel.children.find(m=>m.isSkinnedMesh)
              const cap=gun.getVertexPosition(659,gun.position.clone()).applyMatrix4(gun.matrixWorld)
              const glow=launcherModel.children.find(m=>m.name==='Shark Cannon glow'&&m.visible)
              return cap.distanceTo(glow.getWorldPosition(cap.clone()))
            })
            assert.ok(distance<.0001,'preview muzzle separation '+distance)
            await p.evaluate(()=>window.sample=1.08)
            await p.waitForFunction(()=>stageState.visible.includes('yuanhuan_a_0004')&&!stageState.visible.includes('liu_van_01'))
          }
          if(id===167&&i===1){
            await p.evaluate(()=>window.sample=.78)
            await p.waitForFunction(()=>stageState.slot==null&&!stageState.double)
          }
        }
        if(id===538||id===110){
          await p.evaluate(id=>{
            window.recastAge=id===538?.5:1
            window.sample=window.effectAge=id===110?.7:.28
          },id)
          if(hasTouch)await press('.skills button:nth-child(3)')
          else await p.keyboard.press('r')
          await p.waitForFunction(id=>stageState.recast===(id===538?'Spell3_3':'Spell3_4')&&stageState.visible.length,id)
          const names=await p.evaluate(()=>stageState.visible)
          if(id===110)assert.ok(names.includes(scatter.name)&&!names.includes(pinwheel.name))
          if(id===110){
            assert.equal(names.filter(n=>n==='guangjian_01').length,1)
            assert.equal(await p.evaluate(()=>window.burstArrows),86)
          }
          else assert.ok(names.includes('Knife_van_01'),names.join())
          if(process.env.CAPTURE)await p.screenshot({path:'.work/recast-'+width+'-'+id+'.jpg'})
          await p.evaluate(()=>{delete window.recastAge;delete window.effectAge})
        }
        if(id===166){
          await p.evaluate(()=>window.sample=4.2)
          await p.waitForFunction(()=>stageState.slot==null&&stageState.visible.includes('yuanxuanze_van_01'))
          await p.evaluate(()=>window.sample=5.5)
          await p.waitForFunction(()=>!stageState.visible.length)
        }
        if(id===153){
          await p.evaluate(()=>window.sample=.71)
          await p.waitForFunction(()=>stageState.visible.includes('daoguang_wjf_lanlingwang_03')&&
            stageState.visible.includes('LanLingWang_CPmj_QX_pmq_05'))
          assert.equal(await p.evaluate(()=>stageState.height),4.5)
          assert.ok((await p.evaluate(()=>window.bounds())).every(x=>Math.abs(x)<=1))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(cpu?'cpu-':'')+'gao-stage-'+width+'.jpg'})
          await p.emulateMedia({reducedMotion:'reduce'})
          await p.waitForFunction(()=>stageState.height<=1.35&&stageState.visible.includes('daoguang_wjf_lanlingwang_03')&&
            !stageState.visible.includes('LanLingWang_CPmj_QX_pmq_05'))
          await p.emulateMedia({reducedMotion:'no-preference'})
          if(hasTouch)await press('.skills button[title="Shadow"]')
          else await p.keyboard.press('t')
          await p.waitForFunction(()=>stageState.fade===.36&&!stageState.visible.length&&!stageState.split)
          await p.evaluate(()=>window.sample=.32)
          await press('.skills button:first-child')
          await p.waitForFunction(()=>stageState.fade===1&&stageState.split&&stageState.t===.32)
          const start=await p.evaluate(()=>splitModel.position.x)
          await p.evaluate(()=>window.sample=.4)
          await p.waitForFunction(()=>stageState.split&&stageState.t===.4)
          assert.ok(await p.evaluate(()=>splitModel.position.x)>start)
          const threshold=await p.evaluate(()=>splitModel.userData.dissolve.x)
          assert.equal(await p.evaluate(()=>splitModel.geometry.attributes.position.count),434)
          await p.evaluate(()=>window.sample=.59)
          await p.waitForFunction(x=>stageState.t===.59&&stageState.split&&splitModel.userData.dissolve.x>x,threshold)
          await p.evaluate(()=>window.sample=.18)
          await p.waitForFunction(()=>stageState.t===.18&&!stageState.split&&
            stageState.visible.includes('daoguang_wjf_lanlingwang_01'))
        }
        if(id===193){
          assert.ok(!await p.evaluate(()=>stageState.visible.includes('other_bo_50_1')))
          await p.evaluate(()=>window.sample=1.12)
          await p.waitForFunction(()=>stageState.armored&&stageState.visible.includes('other_bo_50_1'))
          await p.evaluate(()=>window.sample=1.68)
          await p.waitForFunction(()=>stageState.visible.includes('yuanhuan_cpmj_3g_009')&&!stageState.visible.includes('other_bo_50_1'))
          await p.evaluate(()=>window.sample=.6)
          await press('.skills button:first-child')
          await p.waitForFunction(()=>stageState.suitBlade&&stageState.armored)
          await p.evaluate(()=>window.sample=.8)
          await p.waitForFunction(()=>stageState.t===.8)
          assert.ok(Math.abs(await p.evaluate(()=>stageState.sampleTime*30)-24.5)<1e-6)
          if(process.env.CAPTURE)await p.screenshot({path:'.work/suit-blade'+width+'.jpg'})
        }
        if(id===118||id===106){
          // The ultimate keeps playing after the casting clip ends.
          await p.evaluate(()=>window.sample=4.1)
          await p.waitForFunction(name=>stageState.t===4.1&&stageState.slot==null&&stageState.visible.includes(name),
            id===118?'zhizhen_van_01':'meteor')
          if(id===118){
            await p.evaluate(()=>window.sample=6.2)
            await p.waitForFunction(()=>stageState.visible.includes('other_bo_50_1')&&!stageState.visible.includes('zhizhen_van_01'))
            await p.evaluate(()=>window.sample=6.51)
            await p.waitForFunction(()=>!stageState.visible.length)
          }
        }
        await press('.skills .passive')
        // Lu Bu's passive deliberately lights the blade after clearing the arena.
        if(id===123)await p.waitForFunction(()=>stageState.slot==null&&stageState.visible.includes('ms_CPmj_pmq_019')&&
          stageState.visible.every(n=>['ms_CPmj_pmq_019','ms_CPmj_pmq_019_Mid','ms_CPmj_lzq_163'].includes(n)))
        else await p.waitForFunction(()=>stageState.slot==null&&!stageState.visible.length)
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'All sixty-three skill effects, framing and passive reset passed')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
