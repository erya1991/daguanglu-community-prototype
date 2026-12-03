import test from 'node:test'
import assert from 'node:assert/strict'
import {createSeed} from '../prototype-shared/core.js'
import {upgradeState} from '../prototype-shared/r1-migration.js'
import {upgradeProductState} from '../prototype-shared/r3-product.js'
import * as s1 from '../prototype-shared/stage01/index.js'
import * as s3 from '../prototype-shared/stage03/index.js'
import * as p from '../prototype-shared/stage03/points.js'
const admin={app:'web',account:'platform-admin',role:'platform'},property={app:'web',account:'property-admin',role:'property'},ra={app:'resident',account:'resident-a',role:'resident'},rb={app:'resident',account:'resident-b',role:'resident'}
const fresh=()=>{const s=createSeed();upgradeState(s);upgradeProductState(s);s1.prepare(s,'stage03-tests');s3.prepare(s,'stage03-tests');return s}
const atomic=(s,fn)=>{const next=structuredClone(s),result=fn(next);Object.assign(s,next);return result}
const command=(s,ctx,n,args={})=>atomic(s,d=>s3.command(d,ctx,n,args))
const pay=(s,ctx=ra,points=1000)=>atomic(s,d=>s1.command(d,ctx,'pay',{id:d.stage01.bills[0]._id,kind:'物业费',revision:d.stage01.bills[0]._rev,points,operation:'payment-1'}))
function source(s,business='M-1',amount=10000){return p.lockSource(s,{source:'商城消费',business,trade:'TRADE-1',member:'resident-a',community:'C-A',amount})}
test('A01-A05 活动发布、下架原链接和附件、结束轮播及删除',()=>{
 const s=fresh();assert.equal(s3.query(s,ra,'activities').length,3);assert.equal(s3.query(s,ra,'activities',{carousel:true}).length,2)
 assert.throws(()=>s3.record(s,ra,'activities','ACT-4'),/不可用/)
 command(s,property,'activity.publish',{id:'ACT-4'});assert.ok(s3.record(s,ra,'activities','ACT-4'))
 command(s,property,'activity.unpublish',{id:'ACT-4'})
 assert.throws(()=>s3.record(s,ra,'activities','ACT-4'),/不可用/);assert.throws(()=>s3.attachmentId(s,ra,{attachmentId:'S03-COVER-4'}),/不可用/)
 assert.throws(()=>command(s,admin,'activity.delete',{id:'ACT-1'}),/先下架/)
 command(s,property,'activity.delete',{id:'ACT-4'});assert.ok(s.stage03.activities.find(x=>x.id==='ACT-4').history.length>=4)
 assert.throws(()=>command(s,admin,'activity.save',{data:{title:'缺项'}}),/活动封面/)
})
test('R2 A01 A02 活动保存与发布同样校验必填，兼容旧草稿并保留发布状态',()=>{
 const s=fresh(),legacy=s.stage03.activities.find(r=>r.id==='ACT-4')
 const complete={title:'社区新活动',cover:legacy.cover,start:legacy.start,end:legacy.end,location:legacy.location,blocks:[{type:'text',text:'活动安排'}]}
 legacy.status='草稿'
 legacy.cover=''
 assert.equal(s3.record(s,admin,'activities',legacy.id).status,'未发布')
 assert.equal(s3.query(s,admin,'activities',{status:'未发布'})[0].id,legacy.id)
 assert.throws(()=>s3.record(s,ra,'activities',legacy.id),/不可用/)
 assert.throws(()=>command(s,admin,'activity.publish',{id:legacy.id}),/活动封面/)
 assert.deepEqual([legacy.status,legacy.cover],['草稿',''])
 for(const [field,invalid,message] of [
  ['title',' ',/活动名称/],['cover','',/活动封面/],['start','',/开始时间/],
  ['end',complete.start,/结束时间/],['location',' ',/活动地点/],['blocks',[{type:'text',text:' '}],/图文详情/]
 ]) {
  for(const publish of [false,true]) {
   const before=JSON.stringify(s.stage03.activities)
   assert.throws(()=>command(s,admin,'activity.save',{data:{...complete,[field]:invalid},publish}),message)
   assert.equal(JSON.stringify(s.stage03.activities),before)
  }
 }
 assert.throws(()=>command(s,admin,'activity.save',{data:{...complete,carousel:true,sort:-1}}),/整数/)
 assert.throws(()=>command(s,admin,'activity.save',{data:{...complete,cover:'INVALID-ATTACHMENT'},publish:true}),/上传成功/)
 command(s,admin,'activity.save',{data:{...complete,id:legacy.id}})
 assert.equal(s3.record(s,admin,'activities',legacy.id).status,'未发布')
 const saved=command(s,admin,'activity.save',{data:{...complete,status:'已发布'}})
 assert.equal(s3.record(s,admin,'activities',saved.id).status,'未发布')
 assert.throws(()=>s3.record(s,ra,'activities',saved.id),/不可用/)
 const published=command(s,admin,'activity.save',{data:complete,publish:true})
 assert.equal(s3.record(s,ra,'activities',published.id).status,'已发布')
 const before=s3.record(s,admin,'activities',published.id)
 command(s,admin,'activity.save',{data:{...complete,id:published.id,title:'更新标题'}})
 const after=s3.record(s,ra,'activities',published.id)
 assert.equal(after.status,'已发布')
 assert.equal(after.publishedAt,before.publishedAt)
 assert.equal(after.title,'更新标题')
 command(s,admin,'activity.unpublish',{id:published.id})
 command(s,admin,'activity.save',{data:{...complete,id:published.id}})
 assert.equal(s3.record(s,admin,'activities',published.id).status,'已下架')
})
test('B01-B06 权限、规则唯一及版本快照，Member与房屋隔离',()=>{
 const s=fresh(),r=s.stage03.rules.find(r=>r.source==='商城消费')
 for(const name of ['rule.save','rule.toggle','adjust'])assert.throws(()=>command(s,property,name,{id:r.id,data:r,member:'resident-a',quantity:1,reason:'核对'}),/平台管理员/)
 assert.throws(()=>s3.query(s,property,'rules'),/平台管理员/)
 assert.throws(()=>s3.record(s,ra,'accounts','resident-b'),/本人/)
 assert.equal(s3.record(s,ra,'accounts').houses.length,2)
 assert.equal(s3.record(s,rb,'accounts').available,380)
 const before=source(s)
 command(s,admin,'rule.save',{data:{...r,points:2,note:'比例调整'}})
 assert.equal(s.stage03.rules.find(x=>x.id===r.id).version,2);assert.equal(before.rule.points,1)
 assert.throws(()=>command(s,admin,'rule.save',{data:{...r,id:undefined,name:'重复'}}),/仅允许/)
 assert.throws(()=>command(s,admin,'adjust',{member:'resident-a',direction:'decrease',quantity:9999,reason:'纠错'}),/超过/)
 assert.throws(()=>command(s,admin,'adjust',{member:'resident-a',direction:'increase',quantity:5,reason:''}),/原因/)
 const result=command(s,admin,'adjust',{member:'resident-a',direction:'increase',quantity:5,reason:'核对补记',operation:'adj'})
 assert.deepEqual(command(s,admin,'adjust',{member:'resident-a',direction:'increase',quantity:5,reason:'核对补记',operation:'adj'}),result)
 assert.equal(p.account(s,'resident-a').available,1285)
 assert.equal(s3.query(s,ra,'ledger').find(r=>r.id===result.id).reason,'人工积分调整')
 assert.throws(()=>s3.query(s,admin,'accounts',{minimum:100,maximum:10}),/最低积分/)
})
test('B07-B08 北京时间签到跨日、重复、重入及停用',()=>{
 const s=fresh(),a=s3.options(s,ra).actor
 const first=p.checkin(s,a,'C-A','2026-11-16T15:59:59Z')
 assert.equal(first.date,'2026-11-16');assert.equal(first.reward,5)
 const rule=s.stage03.rules.find(r=>r.source==='每日签到')
 assert.equal(first.reward,p.calculate(rule));assert.equal(s3.preview(s,admin,{rule}).quantity,first.reward)
 assert.equal(s3.record(s,ra,'accounts').signinReward,first.reward)
 assert.deepEqual(p.checkin(s,a,'C-A','2026-11-16T01:00:00Z'),first)
 assert.equal(p.checkin(s,a,'C-A','2026-11-16T16:00:00Z').date,'2026-11-17')
 const last=s.stage03.ledger.at(-1);last.at='2026-11-16T16:00:00Z';assert.ok(s3.query(s,ra,'ledger',{start:'2026-11-17',end:'2026-11-17'}).some(r=>r.id===last.id))
 command(s,admin,'rule.toggle',{id:s.stage03.rules.find(r=>r.source==='每日签到').id})
 assert.throws(()=>p.checkin(s,a,'C-A','2026-11-18T00:00:00Z'),/未开放/)
})
test('B09-B10 子订单独立、完成事件发奖、阻断性售后及无规则不补发',()=>{
 const s=fresh();source(s,'SUB-1');source(s,'SUB-2')
 const a=p.completeSource(s,{source:'商城消费',business:'SUB-1',completed:true})
 assert.equal(a.quantity,100);assert.equal(s.stage03.sources['商城消费:SUB-2'].reward,null)
 assert.equal(p.completeSource(s,{source:'商城消费',business:'SUB-1',completed:true}).id,a.id)
 p.lockSource(s,{source:'便民服务',business:'SERVICE-1',member:'resident-a',community:'C-A',amount:10000})
 assert.equal(p.completeSource(s,{source:'便民服务',business:'SERVICE-1',completed:false}),null)
 assert.equal(p.completeSource(s,{source:'便民服务',business:'SERVICE-1',completed:true,residentConfirmed:true,blocked:true}),null)
 assert.equal(p.completeSource(s,{source:'便民服务',business:'SERVICE-1',completed:true,residentConfirmed:true}).quantity,100)
 const r=s.stage03.rules.find(r=>r.source==='商城消费');command(s,admin,'rule.toggle',{id:r.id});source(s,'NO-RULE')
 command(s,admin,'rule.toggle',{id:r.id});assert.equal(p.completeSource(s,{source:'商城消费',business:'NO-RULE',completed:true}),null)
 assert.equal(p.completeSource(s,{source:'商城消费',business:'SUB-2',completed:true}).quantity,100)
})
test('B12-B14 累计退款40→新奖10→累计60，差额扣20且余额可为负',()=>{
 const s=fresh();s.stage03.accounts['resident-a'].available=0
 source(s);p.completeSource(s,{source:'商城消费',business:'M-1',completed:true})
 command(s,admin,'adjust',{member:'resident-a',direction:'decrease',quantity:80,reason:'已用余额场景'})
 const reward=s.stage03.rewards.find(r=>r.business==='M-1')
 p.refundSource(s,{source:'商城消费',business:'M-1',refundId:'RF-1',status:'成功',amount:4000})
 assert.deepEqual([reward.completedRecovery,reward.pendingRecovery,p.account(s,'resident-a').available],[40,0,-20])
 p.grant(s,'resident-a',10,{source:'每日签到',business:'SIGN-NEW'},'新奖励')
 assert.deepEqual([reward.completedRecovery,reward.pendingRecovery],[40,0])
 p.refundSource(s,{source:'商城消费',business:'M-1',refundId:'RF-2',status:'成功',amount:2000})
 assert.equal(reward.pendingRecovery,0);assert.equal(reward.completedRecovery,60);assert.equal(s.stage03.ledger.at(-1).additional,20)
 const count=s.stage03.ledger.length;p.refundSource(s,{source:'商城消费',business:'M-1',refundId:'RF-2',status:'成功',amount:2000});assert.equal(s.stage03.ledger.length,count)
 assert.equal(p.account(s,'resident-a').debt,0);assert.equal(p.account(s,'resident-a').available,-30)
 const rows=s3.query(s,admin,'ledger',{member:'resident-a'});assert.ok(rows.find(r=>r.refundId==='RF-2').refundAt)
 const credit=rows.find(r=>r.business==='SIGN-NEW'&&r.type==='获取');assert.deepEqual([credit.theoretical,credit.confirmed,credit.offset,credit.added],[10,10,0,10])
})
test('B11 B15 B17-B22 付款扣点1280→280、核销奖励370及未付不扣和整退',()=>{
 const s=fresh();s.stage01.scenarios.payment='reconcile'
 const result=pay(s),payment=s.stage01.payments.find(x=>x._id===result.id),member=p.account(s,'resident-a')
 assert.equal(payment.PY05,1000);assert.equal(payment.PY06,9000)
 assert.deepEqual([member.available,member.held],[280,0]);assert.equal(payment.PY17,'异常')
 assert.throws(()=>pay(s,rb),/原单已有/)
 // Recover through the original Stage01 management action.
 s1.command(s,property,'recoverPayment',{id:payment._id})
 assert.equal(s.stage03.ledger.find(r=>r.type==='使用').available,280)
 assert.deepEqual([member.available,member.held],[370,0]);assert.equal(s.stage03.deductions[payment._id].reward,90)
 p.settlePayment(s,payment);assert.equal(member.available,370)
 p.reversePayment(s,payment,{id:'REV-1',valid:true});assert.equal(member.available,1280)
 p.reversePayment(s,payment,{id:'REV-1',valid:true});assert.equal(member.available,1280)
 for(const mode of ['failure','unknown']){const f=fresh();f.stage01.scenarios.payment=mode;pay(f);assert.deepEqual([p.account(f,'resident-a').available,p.account(f,'resident-a').held],[1280,0])}
})
test('B15 B16 金额上限、整数精度及停用后原微信缴费',()=>{
 const s=fresh()
 assert.equal(s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:1000}).cash,9000)
 assert.throws(()=>s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:99}),/不满足/)
 assert.throws(()=>s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:10000}),/不满足/)
 assert.throws(()=>s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:1.1}),/整数/)
 const r=s.stage03.rules.find(x=>x.kind==='use'&&x.source==='物业费');command(s,admin,'rule.toggle',{id:r.id});const paid=pay(s,ra,0)
 assert.equal(s.stage01.payments.find(x=>x._id===paid.id).PY07,10000)
 assert.equal(p.account(s,'resident-a').available,1380)
 assert.equal(p.currentRule(s,'C-A','停车费','use'),null)
})
test('C01 C02 业务失败无半笔状态，管理端小程序禁止Stage03办理',()=>{
 const s=fresh(),before=JSON.stringify(s)
 assert.throws(()=>pay(s,ra,999999),/不满足/)
 assert.equal(JSON.stringify(s),before)
 assert.throws(()=>s3.query(s,{...property,app:'staff'},'accounts'),/无权/)
})

import {createUniAdapter} from '../prototype-shared/storage-uni.js'
test('B10 C03 微信Adapter实际服务支付锁定买方，成功退款归原Member且不补旧单',async()=>{
 const data=new Map();globalThis.uni={getStorageSync:k=>structuredClone(data.get(k)),setStorageSync:(k,v)=>data.set(k,structuredClone(v))}
 const api=createUniAdapter('resident');await api.start();await api.identity('resident-a')
 const initial=await api.stage03.record('accounts')
 const input={选定服务项目:'SV-FAN',选定服务规格:'SPEC-FAN',选定履约方式:'POINT',到点服务地点:'POINT-A',联系人姓名:'林悦',联系人电话:'13800000001',期望时间选择:'时间可协商',服务约定确认:true}
 let o=(await api.service.command('order.create',{operationId:'s3-create',data:input})).record
 o=(await api.service.command('order.pay',{id:o._id,revision:o._rev,operationId:'s3-pay'})).record
 let facts=await api.stage03.query('sources'),fact=facts.find(r=>r.business===o._id)
 assert.equal(fact.member,'resident-a');assert.equal(fact.amount,5900);assert.equal(fact.rule.version,1);assert.equal(fact.reward,null)
 assert.equal((await api.stage03.record('accounts')).available,initial.available)
 const key='dgl-community-prototype-stage00:resident',s=data.get(key)
 // This adapter refund test supplies a completion source fixture; the real completed-order trigger is tested below.
 p.completeSource(s,{source:'便民服务',business:o._id,completed:true})
 data.set(key,structuredClone(s))
 await api.service.command('order.cancel',{id:o._id,revision:o._rev,operationId:'s3-cancel',data:{申请原因:'取消服务'}})
 facts=await api.stage03.query('sources');fact=facts.find(r=>r.business===o._id)
 assert.equal(fact.refunded,5900);assert.equal(fact.refunds.length,1)
 assert.equal((await api.stage03.record('accounts')).available,initial.available)
 const ledger=await api.stage03.query('ledger');assert.ok(ledger.some(r=>r.business===o._id&&r.type==='扣回'))
 await api.identity('resident-b');await assert.rejects(()=>api.stage03.record('accounts','resident-a'),/本人/)
 await assert.rejects(()=>api.stage03.command('adjust',{member:'resident-b',quantity:1,direction:'increase',reason:'越权'}),/无权/)
})
test('B13 B14 全额退款余额负80，后续50再50直接增加至20',()=>{
 const s=fresh();source(s,'ALL-REFUND');p.completeSource(s,{source:'商城消费',business:'ALL-REFUND',completed:true})
 command(s,admin,'adjust',{member:'resident-a',direction:'decrease',quantity:p.account(s,'resident-a').available-20,reason:'已使用积分场景'})
 p.refundSource(s,{source:'商城消费',business:'ALL-REFUND',refundId:'RF-ALL',status:'成功',amount:10000})
 assert.deepEqual([p.account(s,'resident-a').available,p.account(s,'resident-a').debt],[-80,0])
 p.grant(s,'resident-a',50,{source:'每日签到',business:'NEXT-1'},'后续奖励')
 assert.deepEqual([p.account(s,'resident-a').available,p.account(s,'resident-a').debt],[-30,0])
 p.grant(s,'resident-a',50,{source:'每日签到',business:'NEXT-2'},'后续奖励')
 assert.deepEqual([p.account(s,'resident-a').available,p.account(s,'resident-a').debt],[20,0])
})


test('B23 来源配置补齐旧缓存、改名不改来源键，实际接入能力不可伪造',()=>{
 const s=fresh(),oldSource=source(s,'LEGACY-SOURCE'),oldRule=structuredClone(oldSource.rule)
 delete s.stage03.sourceConfigs
 for(const rule of s.stage03.rules)delete rule.sourceCode
 const before={accounts:structuredClone(s.stage03.accounts),ledger:structuredClone(s.stage03.ledger),sources:structuredClone(s.stage03.sources)}
 s3.prepare(s,'stage03-existing')
 assert.equal(s3.query(s,admin,'sourceConfigs').length,4)
 assert.deepEqual(s.stage03.accounts,before.accounts);assert.deepEqual(s.stage03.ledger,before.ledger);assert.deepEqual(s.stage03.sources,before.sources)
 const config=s3.record(s,admin,'sourceConfigs','MALL')
 command(s,admin,'source.save',{data:{...config,name:'商城购物',connected:false,trigger:'任意付款',methods:['unknown']}})
 const updated=s3.record(s,admin,'sourceConfigs','MALL')
 assert.equal(updated.name,'商城购物');assert.equal(updated.trigger,'商户子订单有效完成');assert.deepEqual(updated.methods,['fixed','ratio']);assert.equal(updated.connected,true)
 assert.equal(s3.query(s,admin,'rules').find(r=>r.sourceCode==='MALL').sourceName,'商城购物')
 assert.equal(s3.record(s,ra,'accounts').earningWays.find(r=>r.sourceCode==='MALL').sourceName,'商城购物')
 assert.deepEqual(s.stage03.sources[oldSource.key].rule,oldRule)
 const repeat=p.lockSource(s,{sourceCode:'MALL',business:'LEGACY-SOURCE',member:'resident-a',community:'C-A',amount:99999})
 assert.equal(repeat,s.stage03.sources[oldSource.key]);assert.equal(repeat.amount,10000)
 const reward=p.completeSource(s,{sourceCode:'MALL',business:'LEGACY-SOURCE',completed:true})
 p.refundSource(s,{sourceCode:'MALL',business:'LEGACY-SOURCE',refundId:'LEGACY-REFUND',status:'成功',amount:1000})
 assert.equal(reward.completedRecovery,10);assert.equal(Object.keys(s.stage03.sources).filter(k=>k.endsWith(':LEGACY-SOURCE')).length,1)
 assert.throws(()=>command(s,admin,'source.save',{data:{...updated,code:'MALL_NEW'}}),/不可修改/)
 assert.throws(()=>command(s,admin,'source.save',{data:{code:'MALL',name:'重复'}}),/自动生成/)
 const made=command(s,admin,'source.save',{data:{name:'登记来源',business:'待定义业务',integrationMode:'query',apiPath:'/mock/unknown',connected:true,methods:['fixed'],trigger:'已经接入'}})
 const unconnected=s3.record(s,admin,'sourceConfigs',made.id)
 assert.match(made.id,/^SOURCE-/);assert.equal(unconnected.connected,false);assert.deepEqual(unconnected.methods,[])
 assert.throws(()=>command(s,admin,'rule.save',{data:{name:'伪造奖励',kind:'earn',sourceCode:made.id,community:'C-A',enabled:true,method:'fixed',fixed:5}}),/未匹配/)
 assert.throws(()=>p.lockSource(s,{sourceCode:made.id,business:'NO-BUSINESS',member:'resident-a',community:'C-A',amount:100}),/未匹配/)
 s.stage03.sources[made.id+':LEGACY']={source:made.id,business:'LEGACY',member:'resident-a',community:'C-A',amount:100,refunded:0,rule:{method:'fixed',fixed:5},reward:null,completed:false}
 const legacyBefore=JSON.stringify(s)
 assert.throws(()=>p.lockSource(s,{source:made.id,business:'LEGACY'}),/没有有效/)
 assert.throws(()=>p.completeSource(s,{source:made.id,business:'LEGACY',completed:true}),/没有有效/)
 assert.throws(()=>p.grant(s,'resident-a',5,{source:made.id,business:'LEGACY'},'伪造发奖'),/没有有效/)
 assert.equal(JSON.stringify(s),legacyBefore)
 for(const ctx of [property,ra])assert.throws(()=>command(s,ctx,'source.save',{data:{...updated,name:'越权'}}),/平台管理员|无权/)
 assert.throws(()=>s3.query(s,property,'sourceConfigs'),/平台管理员/)
})

test('B01 B02 B23 共用试算与实际计算一致，草稿试算不改变规则或账户',()=>{
 const s=fresh(),ratio=s.stage03.rules.find(r=>r.source==='商城消费'),before=JSON.stringify(s)
 const cases=[{...ratio,method:'ratio',unit:300,points:2,minimumAmount:100,cap:7},{...ratio,method:'fixed',fixed:30,minimumAmount:5000,cap:20}]
 for(const rule of cases)for(const amount of [0,99,100,4999,5000,10000]) {
  const preview=s3.preview(s,admin,{rule,amount})
  assert.equal(preview.valid,true);assert.equal(preview.quantity,p.calculate(rule,amount))
 }
 const use=s.stage03.rules.find(r=>r.kind==='use'&&r.source==='物业费')
 const sample=s3.preview(s,admin,{rule:use,amount:10000,available:1280})
 assert.equal(sample.maximum,1280);assert.equal(sample.points,1280);assert.equal(sample.discount,1280);assert.equal(sample.cash,8720)
 assert.equal(s3.preview(s,admin,{rule:{...use,sourceCode:undefined,source:'停车费'},amount:10000,available:1280}).valid,false)
 assert.equal(s3.preview(s,admin,{rule:{...use,exchangePoints:0},amount:10000,available:1280}).valid,false)
 const sign=s.stage03.rules.find(r=>r.source==='每日签到')
 assert.equal(s3.preview(s,admin,{rule:sign}).quantity,p.calculate(sign))
 assert.equal(p.calculate({...sign,source:undefined,sourceCode:'SIGNIN',minimumAmount:99999,cap:1}),5)
 assert.equal(s3.preview(s,admin,{rule:{...sign,method:'ratio'},amount:10000}).valid,false)
 assert.throws(()=>s3.preview(s,property,{rule:ratio,amount:10000}),/平台管理员/)
 assert.equal(JSON.stringify(s),before)
})

test('B12 固定消费奖励按原门槛重算，部分退款仍达门槛不按比例扣回',()=>{
 const s=fresh(),original=s.stage03.rules.find(r=>r.source==='商城消费')
 command(s,admin,'rule.save',{data:{...original,method:'fixed',fixed:50,minimumAmount:5000,cap:30,note:'固定消费方案'}})
 source(s,'FIXED',10000);const reward=p.completeSource(s,{source:'商城消费',business:'FIXED',completed:true})
 assert.equal(reward.quantity,30)
 command(s,admin,'rule.save',{data:{...s.stage03.rules.find(r=>r.id===original.id),fixed:99,minimumAmount:100,note:'后续版本'}})
 for(const [refundId,amount,retained]of [['FIXED-1',4000,30],['FIXED-2',1000,30],['FIXED-3',1,0],['FIXED-4',4999,0]]) {
  p.refundSource(s,{sourceCode:'MALL',business:'FIXED',refundId,status:'成功',amount})
  const current=s.stage03.rewards.find(r=>r.id===reward.id)
  assert.equal(current.quantity-current.completedRecovery-current.pendingRecovery,retained)
 }
 const current=s.stage03.rewards.find(r=>r.id===reward.id)
 assert.equal(current.completedRecovery,30);assert.equal(current.pendingRecovery,0)
 const after=JSON.stringify(s);p.refundSource(s,{sourceCode:'MALL',business:'FIXED',refundId:'FIXED-4',status:'成功',amount:4999});assert.equal(JSON.stringify(s),after)
})

test('B15 B16 最大抵扣与整数分精度保持，101积分可用且低余额给出原因',()=>{
 const s=fresh(),bill=s.stage01.bills[0],q=s3.propertyQuote(s,ra,{id:bill._id,points:101})
 assert.equal(q.step,1);assert.equal(q.maximum,1280);assert.equal(q.discount,101);assert.equal(q.cash,9899)
 assert.equal(q.rewardSummary.state,'expected');assert.equal(q.rewardSummary.expected,98)
 s.stage03.accounts['resident-a'].available=99
 assert.equal(s3.propertyQuote(s,ra,{id:bill._id}).maximum,0);assert.match(s3.propertyQuote(s,ra,{id:bill._id}).unavailableReason,/最低需要100/)
 assert.equal(s3.record(s,ra,'accounts').referenceDiscount,0)
 const use=s.stage03.rules.find(r=>r.kind==='use'&&r.source==='物业费')
 command(s,admin,'rule.toggle',{id:use.id})
 const disabled=s3.propertyQuote(s,ra,{id:bill._id})
 assert.equal(disabled.enabled,false);assert.ok(disabled.earnRule);assert.equal(disabled.rewardSummary.expected,100)
 assert.equal(s3.record(s,ra,'accounts').referenceDiscount,null)
 const precision=p.quoteRule({...use,exchangePoints:3,exchangeValue:100,minimumPoints:1},1000,10000,3)
 assert.equal(precision.step,3);assert.equal(precision.discount,100);assert.equal(precision.maximum,60)
 assert.equal(p.referenceDiscount({...use,exchangePoints:3,exchangeValue:100,minimumPoints:4},4),0)
 assert.equal(p.referenceDiscount({...use,exchangePoints:3,exchangeValue:100,minimumPoints:4},6),200)
})

test('B14 B20 负余额时签到直接增加，缴费投影区分预计与实发',()=>{
 const s=fresh()
 source(s,'DEBT-FOR-RESULT');p.completeSource(s,{sourceCode:'MALL',business:'DEBT-FOR-RESULT',completed:true})
 command(s,admin,'adjust',{member:'resident-a',direction:'decrease',quantity:p.account(s,'resident-a').available,reason:'余额已使用'})
 p.refundSource(s,{sourceCode:'MALL',business:'DEBT-FOR-RESULT',refundId:'RESULT-REFUND',status:'成功',amount:10000})
 const config=s3.record(s,admin,'sourceConfigs','SIGNIN');command(s,admin,'source.save',{data:{...config,name:'每日打卡'}})
 const signed=command(s,ra,'signin',{community:'C-A'})
 assert.deepEqual(signed.rewardSummary,{state:'awarded',expected:5,awarded:5,offset:0,added:5})
 assert.equal(s3.record(s,ra,'accounts').signRule.sourceName,'每日打卡')
 s.stage01.scenarios.payment='reconcile';const paymentResult=pay(s,ra,0),payment=s.stage01.payments.find(x=>x._id===paymentResult.id)
 let projected=s1.record(s,ra,'payments',payment._id)
 assert.deepEqual(projected.points.rewardSummary,{state:'pending',expected:100,awarded:0,offset:0,added:0})
 s1.command(s,property,'recoverPayment',{id:payment._id})
 projected=s1.record(s,ra,'payments',payment._id)
 assert.deepEqual(projected.points.rewardSummary,{state:'awarded',expected:100,awarded:100,offset:0,added:100})
 const f=fresh();f.stage01.scenarios.payment='failure';const failed=pay(f,ra,0)
 assert.equal(s1.record(f,ra,'payments',failed.id).points.rewardSummary.state,'none')
})

test('B05 B23 物业按原始账号辖区查询账户及直达流水，平台权限完整',()=>{
 const s=fresh(),pa=s.accounts.find(a=>a._id===property.account)
 assert.ok(s3.query(s,property,'accounts').some(a=>a.member==='resident-a'))
 pa['可查看小区']=[]
 assert.deepEqual(s3.query(s,property,'accounts'),[])
 assert.throws(()=>s3.record(s,property,'accounts','resident-a'),/授权范围/)
 assert.throws(()=>s3.query(s,property,'ledger',{member:'resident-a'}),/授权范围/)
 assert.throws(()=>s3.query(s,property,'sources',{member:'resident-a'}),/授权范围/)
 assert.ok(s3.record(s,admin,'accounts','resident-a'))
 assert.ok(s3.query(s,admin,'ledger',{member:'resident-a'}).length)
})

test('R1 A01-A05 全社区活动与时间状态分离，旧历史保留但无历史查询',()=>{
 const s=fresh(),old=s.stage03.activities.find(r=>r.id==='ACT-1');old.community='C-B'
 assert.ok(s3.query(s,ra,'activities').find(r=>r.id===old.id))
 assert.equal(s3.attachmentId(s,ra,{activity:old.id,attachmentId:old.cover}),old.cover)
 const ended=s.stage03.activities.find(r=>r.id==='ACT-3');ended.carousel=true
 assert.equal(s3.record(s,ra,'activities',ended.id).phase,'已结束');assert.equal(ended.status,'已发布')
 assert.ok(!s3.query(s,ra,'activities',{carousel:true}).some(r=>r.id===ended.id))
 assert.equal(s3.activityPhase({start:'2030-01-01',end:'2030-02-01'},Date.parse('2030-01-15')),'进行中')
 const existing=s3.record(s,property,'activities','ACT-4')
 command(s,property,'activity.save',{data:{...existing,title:'全社区活动'}})
 assert.equal(s3.record(s,property,'activities',existing.id).status,'未发布')
 assert.throws(()=>s3.query(s,admin,'activityHistory'),/未知查询/)
})

test('R1 B03 B08 启停同版，更新才增版，历史与同范围只一版启用',()=>{
 const s=fresh(),r=s.stage03.rules.find(r=>r.source==='商城消费'),locked=source(s,'VERSION-SNAPSHOT')
 const original=structuredClone(locked.rule)
 command(s,admin,'rule.toggle',{id:r.id,enabled:false});command(s,admin,'rule.toggle',{id:r.id,enabled:true})
 let current=s.stage03.rules.find(x=>x.id===r.id)
 assert.equal(current.version,1);assert.equal(current.history.length,1);assert.equal(current.history[0].enabled,true)
 command(s,admin,'rule.save',{data:{...current,points:2,note:'更新奖励参数'}})
 current=s.stage03.rules.find(x=>x.id===r.id)
 assert.equal(current.version,2);assert.deepEqual(current.history.map(h=>h.enabled),[false,true])
 command(s,admin,'rule.toggle',{id:r.id,enabled:false});current=s.stage03.rules.find(x=>x.id===r.id)
 assert.deepEqual(current.history.map(h=>h.enabled),[false,false]);assert.equal(current.version,2)
 command(s,admin,'rule.toggle',{id:r.id,enabled:true});assert.deepEqual(s.stage03.sources[locked.key].rule,original)
 const duplicate=command(s,admin,'rule.save',{data:{...current,id:undefined,enabled:false,name:'同范围草稿'}})
 assert.throws(()=>command(s,admin,'rule.toggle',{id:duplicate.id,enabled:true}),/仅允许一条/)
})

test('R1 B23 API地址唯一、本地匹配，改错不破坏旧锁定和正常现金支付',()=>{
 const s=fresh(),old=source(s,'BEFORE-ENDPOINT-EDIT'),config=s3.record(s,admin,'sourceConfigs','MALL')
 assert.throws(()=>command(s,admin,'source.save',{data:{name:'重复接口',business:'商城',integrationMode:'query',apiPath:config.apiPath}}),/已绑定/)
 assert.throws(()=>command(s,admin,'source.save',{data:{name:'空接口',business:'商城',integrationMode:'query',apiPath:''}}),/API接口地址/)
 const result=command(s,admin,'source.save',{data:{...config,apiPath:'https://example.invalid/do-not-fetch'}})
 assert.match(result.message,/未匹配/);assert.equal(result.record.connected,false)
 assert.throws(()=>source(s,'AFTER-ENDPOINT-EDIT'),/未匹配/)
 assert.equal(p.completeSource(s,{source:'商城消费',business:old.business,completed:true}).quantity,100)
 p.refundSource(s,{source:'商城消费',business:old.business,refundId:'OLD-REFUND-AFTER-EDIT',status:'成功',amount:10000})
 assert.equal(s.stage03.rewards.find(r=>r.business===old.business).completedRecovery,100)
 const propertyConfig=s3.record(s,admin,'sourceConfigs','PROPERTY')
 command(s,admin,'source.save',{data:{...propertyConfig,apiPath:'/mock/points/wrong-property'}})
 const paid=pay(s,ra,0),payment=s.stage01.payments.find(p=>p._id===paid.id)
 assert.equal(payment.PY12,'成功');assert.equal(payment.PY17,'成功');assert.equal(s.stage03.deductions[payment._id].reward,0)
 command(s,admin,'source.save',{data:propertyConfig});p.settlePayment(s,payment)
 assert.equal(s.stage03.deductions[payment._id].reward,0,'支付时无有效规则，配置恢复不补发')
})

test('R1 B04 B05 授权内汇总流水及四类筛选，负余额可查询且不能人工超减',()=>{
 const s=fresh();p.entry(s,'resident-b','返还',10,'退回已用积分',{source:'物业费',business:'RETURN-HISTORY'},{available:10,returned:10})
 const all=s3.query(s,admin,'ledger');assert.ok(all.some(r=>r.member==='resident-a'));assert.ok(all.some(r=>r.member==='resident-b'))
 const returned=s3.query(s,admin,'ledger',{type:'使用'}).find(r=>r.type==='返还')
 assert.equal(returned.category,'使用');assert.equal(returned.typeDisplay,'退回已用积分');assert.ok(returned.name)
 assert.ok(s3.query(s,ra,'ledger').every(r=>r.member==='resident-a'))
 assert.throws(()=>s3.query(s,ra,'ledger',{member:'resident-b'}),/本人/)
 s.accounts.find(a=>a._id===property.account)['可查看小区']=[]
 assert.deepEqual(s3.query(s,property,'ledger'),[])
 s.stage03.accounts['resident-a'].available=-80
 assert.equal(s3.query(s,admin,'accounts',{minimum:-100,maximum:-1})[0].member,'resident-a')
 assert.equal(s3.query(s,admin,'accounts',{minimum:'',maximum:-1})[0].member,'resident-a')
 assert.ok(!s3.query(s,admin,'accounts',{minimum:0}).some(r=>r.member==='resident-a'))
 assert.equal(s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id}).maximum,0)
 assert.equal(s3.record(s,ra,'accounts').referenceDiscount,0)
 assert.throws(()=>command(s,admin,'adjust',{member:'resident-a',direction:'decrease',quantity:1,reason:'不允许负余额人工扣减'}),/不能超过/)
 command(s,admin,'adjust',{member:'resident-a',direction:'increase',quantity:5,reason:'允许补记'})
 assert.equal(p.account(s,'resident-a').available,-75)
})

test('R1 B17-B21 未知付款不扣，成功余额不足保留现金事实并核查后只扣一次',()=>{
 const s=fresh();s.stage01.scenarios.payment='unknown';const paid=pay(s),pid=paid.id
 assert.equal(p.account(s,'resident-a').available,1280);assert.equal(s.stage03.deductions[pid].state,'待支付')
 command(s,admin,'adjust',{member:'resident-a',direction:'decrease',quantity:1000,reason:'其他合法支出'})
 s1.command(s,ra,'queryPayment',{id:pid});let payment=s.stage01.payments.find(r=>r._id===pid)
 assert.equal(payment.PY12,'成功');assert.equal(payment.PY07,9000);assert.equal(payment.PY17,'异常')
 assert.equal(s.stage03.deductions[pid].state,'待核查');assert.equal(p.account(s,'resident-a').available,280)
 assert.throws(()=>pay(s,rb),/原单已有/)
 command(s,admin,'adjust',{member:'resident-a',direction:'increase',quantity:720,reason:'余额补记'})
 s1.command(s,property,'recoverPayment',{id:pid});payment=s.stage01.payments.find(r=>r._id===pid)
 assert.equal(payment.PY17,'成功');assert.equal(p.account(s,'resident-a').available,90)
 s1.command(s,property,'recoverPayment',{id:pid});assert.equal(p.account(s,'resident-a').available,90)
 assert.equal(s.stage03.ledger.filter(r=>r.business===pid&&r.type==='使用').length,1)
 assert.equal(s.stage03.ledger.filter(r=>['占用','释放','待扣回抵销'].includes(r.type)).length,0)
})

test('R1 旧欠额一次转负余额，旧流水原样保留，新奖励不再抵销',()=>{
 const s=fresh();source(s,'LEGACY-DEBT');p.completeSource(s,{source:'商城消费',business:'LEGACY-DEBT',completed:true})
 const reward=s.stage03.rewards.find(r=>r.business==='LEGACY-DEBT'),account=p.account(s,'resident-a')
 p.entry(s,'resident-a','人工调整',20-account.available,'旧已使用积分',{source:'人工调整'},{available:20-account.available})
 reward.completedRecovery=20;reward.pendingRecovery=80
 p.entry(s,'resident-a','扣回',-100,'旧退款记录',{source:'商城消费',business:'LEGACY-DEBT',rewardId:reward.id},{available:-20,debt:80,recovered:20})
 delete s.stage03.policyVersion;const oldLedger=structuredClone(s.stage03.ledger)
 s3.prepare(s,'stage03-existing');assert.equal(account.available,-80);assert.equal(account.debt,0)
 assert.equal(reward.completedRecovery,100);assert.equal(reward.pendingRecovery,0)
 assert.deepEqual(s.stage03.ledger.slice(0,oldLedger.length),oldLedger)
 const after=JSON.stringify(s);s3.prepare(s,'stage03-existing');assert.equal(JSON.stringify(s),after)
 const gained=p.grant(s,'resident-a',50,{source:'每日签到',business:'AFTER-MIGRATION'},'新奖励')
 assert.equal(account.available,-30);assert.equal(gained.offset,0);assert.equal(gained.added,50)
})

test('R1 旧预扣按现金结果衔接，已付不二扣、未付恢复且重复升级无变化',()=>{
 for(const mode of ['unknown','failure','reconcile']) {
  const s=fresh();s.stage01.scenarios.payment='unknown';const paid=pay(s),payment=s.stage01.payments.find(r=>r._id===paid.id),deduction=s.stage03.deductions[paid.id]
  const source=p.lockSource(s,{source:'物业费',business:paid.id,member:payment._account,community:payment._community,amount:payment.PY06,paidAt:payment.PY13})
  deduction.useRule=structuredClone(p.currentRule(s,payment._community,'物业费','use'))
  deduction.earnRule=structuredClone(source.rule)
  delete deduction.policyVersion
  p.entry(s,'resident-a','占用',-1000,'旧预扣',{source:'物业费',business:paid.id},{available:-1000,held:1000});deduction.state='已占用'
  if(mode==='failure')payment.PY12='失败'
  if(mode==='reconcile'){payment.PY12='成功';payment.PY07=9000;payment.PY17='异常'}
  delete s.stage03.policyVersion;const oldLedger=structuredClone(s.stage03.ledger)
  s3.prepare(s,'stage03-existing');assert.equal(p.account(s,'resident-a').held,0)
  assert.equal(p.account(s,'resident-a').available,mode==='reconcile'?280:1280)
  assert.deepEqual(s.stage03.ledger.slice(0,oldLedger.length),oldLedger)
  const after=JSON.stringify(s);s3.prepare(s,'stage03-existing');assert.equal(JSON.stringify(s),after)
  if(mode!=='failure') {
   s1.command(s,mode==='unknown'?ra:property,mode==='unknown'?'queryPayment':'recoverPayment',{id:paid.id})
   assert.equal(p.account(s,'resident-a').available,370)
   assert.equal(s.stage03.ledger.filter(r=>r.business===paid.id&&r.type==='使用').length,1)
  }
 }
})

import * as serviceDomain from '../prototype-shared/service/index.js'
const merchant={app:'merchant',account:'service-merchant-a'}
function serviceCall(s,ctx,name,record,data={}) {
 return atomic(s,d=>{const current=record?d.service.orders.find(o=>o._id===record._id):null;const result=serviceDomain.command(d,ctx,name,{id:current?._id,revision:current?._rev,operationId:'points-'+name+'-'+(d.service.sequence+1),data});s3.bridgeService(d,ctx);return result.record})
}
test('R1 B10 实际服务支付→派工→待评价不发→订单已完成发奖，旧单不补发',()=>{
 const s=fresh();serviceDomain.prepare(s);serviceDomain.auxiliary(s,admin,'clock',{time:'2026-12-02T15:20:00+08:00'})
 const initial=p.account(s,'resident-a').available
 let o=serviceCall(s,ra,'order.create',null,{选定服务项目:'SV-FAN',选定服务规格:'SPEC-FAN',选定履约方式:'POINT',到点服务地点:'POINT-A',联系人姓名:'林悦',联系人电话:'13800000001',期望时间选择:'时间可协商',服务约定确认:true})
 o=serviceCall(s,ra,'order.pay',o);assert.equal(p.account(s,'resident-a').available,initial)
 o=serviceCall(s,merchant,'order.accept',o,{服务人员:'P-A',安排服务日期:'2026-12-02',安排开始时间:'15:00',安排结束时间:'16:00'})
 const serviceCode=serviceDomain.record(s,ra,'orders',o._id).credential['服务码']
 o=serviceCall(s,merchant,'order.result',o,{实际完成内容:'按约完成',服务码:serviceCode})
 assert.equal(o['当前业务进度'],'待评价');assert.equal(p.account(s,'resident-a').available,initial)
 o=serviceCall(s,ra,'evaluation.save',o,{总体评分:5,评价内容:'服务已完成'})
 assert.equal(p.account(s,'resident-a').available,initial+59)
 const sourceRow=Object.values(s.stage03.sources).find(r=>r.business===o._order)
 assert.equal(sourceRow.rule.version,1);assert.ok(sourceRow.reward)
 s3.bridgeService(s,ra);assert.equal(p.account(s,'resident-a').available,initial+59)
})

test('R1 服务资金与完成批量观测按时间排序，退款先后分别净额发奖与独立扣回',()=>{
 for(const refundBefore of [true,false]) {
  const s=fresh(),orderId='SERVICE-ORDER-'+refundBefore
  s.service={schemaVersion:1,orders:[{_id:orderId,_resident:'R-A',_community:'C-A',支付状态:'成功',当前业务进度:'已完成',订单完成时间:refundBefore?'2026-12-02T03:00:00Z':'2026-12-02T02:00:00Z'}],aftersales:[],funds:[{_id:'SERVICE-PAY',_order:orderId,_amount:10000,资金类型:'支付',资金状态:'成功',成功时间:'2026-12-02T01:00:00Z'},{_id:'SERVICE-REFUND',_order:orderId,_amount:4000,资金类型:'退款',资金状态:'成功',成功时间:refundBefore?'2026-12-02T02:00:00Z':'2026-12-02T03:00:00Z'}]}
  const initial=p.account(s,'resident-a').available;s3.bridgeService(s,ra)
  const reward=s.stage03.rewards.find(r=>r.business===orderId),rows=s.stage03.ledger.filter(r=>r.business===orderId)
  assert.equal(reward.quantity,refundBefore?60:100);assert.equal(rows.filter(r=>r.type==='扣回').length,refundBefore?0:1)
  assert.equal(p.account(s,'resident-a').available,initial+60)
  const after=JSON.stringify(s);s3.bridgeService(s,ra);assert.equal(JSON.stringify(s),after)
 }
})

test('R1 查询接口重新绑定来源仍按业务事件唯一，不重复产生奖励',()=>{
 const s=fresh(),old=source(s,'ROUTE-UNIQUE'),config=s3.record(s,admin,'sourceConfigs','MALL')
 command(s,admin,'source.save',{data:{...config,apiPath:'/mock/points/mall-v-next'}})
 const replacement=command(s,admin,'source.save',{data:{name:'商城新配置',business:'商城子订单',integrationMode:'query',apiPath:config.apiPath}})
 command(s,admin,'rule.save',{data:{name:'新配置规则',kind:'earn',sourceCode:replacement.id,community:'C-A',enabled:true,method:'ratio',unit:100,points:2}})
 const locked=p.lockSource(s,{sourceCode:replacement.id,business:'ROUTE-UNIQUE',member:'resident-a',community:'C-A',amount:10000})
 assert.equal(locked.key,old.key)
 const reward=p.completeSource(s,{sourceCode:replacement.id,business:'ROUTE-UNIQUE',completed:true})
 assert.equal(reward.quantity,100);assert.equal(p.completeSource(s,{source:'商城消费',business:'ROUTE-UNIQUE',completed:true}).id,reward.id)
 assert.equal(Object.values(s.stage03.sources).filter(r=>r.business==='ROUTE-UNIQUE').length,1)
 assert.equal(p.completeSource(s,{...p.lockSource(s,{source:'商城消费',business:'ROUTE-NEW',member:'resident-a',community:'C-A',amount:10000}),completed:true}).quantity,200)
})

import {seed as seedStage01} from '../prototype-shared/stage01/seed.js'

test('R2 积分业务配置默认分开获取与抵扣，物业唯一默认抵扣并匹配本地API',()=>{
 const s=fresh(),options=s3.options(s,admin)
 assert.equal(options.sourceConfigs.length,4)
 assert.deepEqual(options.deductionConfigs.map(r=>[r.code,r.name,r.paymentEnabled]),[['PROPERTY','物业费',true]])
 assert.ok(!s3.query(s,admin,'rules').some(r=>r.source==='停车费'))
 assert.ok(s3.query(s,admin,'rules').every(r=>r.scope==='global'&&!Object.hasOwn(r,'community')))
 const added=command(s,admin,'deduction.save',{data:{name:'场地使用',business:'场地预约',paymentEnabled:true,apiPath:'/mock/points/deductions/venue'}})
 assert.match(added.id,/^USE-/);assert.equal(added.record.paymentEnabled,false);assert.equal(added.record.apiPath,'/mock/points/deductions/venue')
 assert.equal(s3.record(s,admin,'deductionConfigs',added.id).name,'场地使用')
 assert.throws(()=>command(s,admin,'deduction.save',{data:{...added.record,code:'PROPERTY'}}),/不可修改/)
 for(const ctx of [property,ra])assert.throws(()=>command(s,ctx,'deduction.save',{data:{name:'越权',business:'越权'}}),/平台管理员|无权/)
 assert.throws(()=>s3.query(s,property,'deductionConfigs'),/平台管理员/)
 assert.deepEqual(s3.options(s,property).deductionConfigs,[]);assert.deepEqual(s3.options(s,ra).deductionConfigs,[])
 const mall=s3.record(s,admin,'sourceConfigs','MALL')
 command(s,admin,'source.save',{data:{...mall,apiPath:'/mock/missing-for-options'}})
 assert.ok(s3.options(s,admin).sourceConfigs.some(r=>r.code==='MALL'))
 assert.ok(!s3.options(s,property).sourceConfigs.some(r=>r.code==='MALL'))
 assert.ok(!s3.options(s,ra).sourceConfigs.some(r=>r.code==='MALL'))
})

test('R2 积分抵扣仅允许已配置业务，停车不能绕过配置新增启用或试算',()=>{
 const s=fresh(),propertyRule=s.stage03.rules.find(r=>r.kind==='use'),unregistered={...propertyRule,id:undefined,sourceCode:undefined,source:'停车费'}
 assert.throws(()=>command(s,admin,'rule.save',{data:unregistered}),/先在积分业务配置/)
 assert.equal(s3.preview(s,admin,{rule:unregistered,amount:10000,available:1280}).valid,false)
 const old={...unregistered,id:'OLD-PARKING-RULE',enabled:false};s.stage03.rules.push(old)
 assert.throws(()=>command(s,admin,'rule.toggle',{id:old.id,enabled:true}),/先在积分业务配置/)
 old.enabled=true
 assert.throws(()=>command(s,admin,'rule.toggle',{id:old.id,enabled:true}),/先在积分业务配置/)
 assert.equal(p.currentRule(s,'C-A','停车费','use'),null)
 assert.ok(!s3.query(s,admin,'rules').some(r=>r.id===old.id))
})

test('R2 积分规则按登记抵扣业务选择和更名，配置停车也不开放停车支付',()=>{
 const s=createSeed();upgradeState(s);upgradeProductState(s);s1.prepare(s,'stage01-r2-parking');seedStage01(s);s3.prepare(s,'r2-parking')
 const added=command(s,admin,'deduction.save',{data:{name:'停车费',business:'停车缴费',apiPath:'/mock/points/deductions/parking'}})
 const saved=command(s,admin,'rule.save',{data:{name:'停车积分方案',kind:'use',sourceCode:added.id,enabled:false,exchangePoints:100,exchangeValue:100,percent:20,minimumPoints:100}})
 const rule=s3.query(s,admin,'rules',{kind:'use'}).find(r=>r.id===saved.id)
 assert.equal(rule.sourceName,'停车费');assert.equal(rule.sourceCode,added.id)
 assert.equal(s3.preview(s,admin,{rule,amount:10000,available:1280}).discount,1280)
 assert.equal(p.currentRule(s,'C-A',added.id,'use'),null)
 command(s,admin,'deduction.save',{data:{...added.record,name:'停车缴费'}})
 assert.equal(s3.query(s,admin,'rules').find(r=>r.id===saved.id).sourceName,'停车缴费')
 const bill=s1.query(s,rb,'temporary')[0],before=p.account(s,'resident-b').available
 assert.ok(bill)
 const result=atomic(s,d=>s1.command(d,rb,'pay',{id:bill._id,kind:'临停',revision:bill._rev,quoteVersion:bill.TB11,points:100,operation:'r2-parking-no-points'}))
 const payment=s.stage01.payments.find(r=>r._id===result.id)
 assert.equal(payment.PY05,0);assert.equal(payment.PY06,payment.PY04)
 assert.equal(s.stage03.deductions[payment._id],undefined);assert.equal(p.account(s,'resident-b').available,before)
 assert.ok(!s.stage03.ledger.some(r=>r.business===payment._id))
})

test('R2 积分全社区规则统一匹配与试算，不以社区过滤也不能跨社区重复启用',()=>{
 const s=fresh(),mall=s.stage03.rules.find(r=>r.source==='商城消费'),use=s.stage03.rules.find(r=>r.kind==='use')
 assert.equal(p.currentRule(s,'C-A','商城消费').id,p.currentRule(s,'C-B','商城消费').id)
 assert.equal(p.currentRule(s,'C-B','物业费','use').id,use.id)
 assert.deepEqual(p.quote(s,'resident-a','C-A',10000,1000),p.quote(s,'resident-a','C-B',10000,1000))
 assert.equal(s3.options(s,{...admin,community:'C-B'}).earningWays.length,3)
 assert.equal(s3.query(s,admin,'rules',{community:'C-B'}).length,5)
 assert.throws(()=>command(s,admin,'rule.save',{data:{...mall,id:undefined,community:'C-B'}}),/仅允许一条/)
 const disabled=command(s,admin,'rule.save',{data:{...mall,id:undefined,community:'C-B',enabled:false}})
 assert.throws(()=>command(s,admin,'rule.toggle',{id:disabled.id,enabled:true}),/仅允许一条/)
 const preview=s3.preview(s,admin,{rule:{...mall,community:undefined},amount:12345})
 assert.equal(preview.valid,true);assert.equal(preview.quantity,123)
 assert.throws(()=>command(s,admin,'rule.save',{data:{...use,id:undefined,community:'C-B'}}),/仅允许一条/)
})

test('R2 积分旧社区规则迁移优先默认启用版本，保留其他规则与锁定快照',()=>{
 const s=fresh(),mall=s.stage03.rules.find(r=>r.source==='商城消费'),use=s.stage03.rules.find(r=>r.kind==='use')
 for(const rule of s.stage03.rules)rule.community='C-A'
 const other={...structuredClone(mall),id:'OLD-CB-MALL',community:'C-B',points:3};other.history=[{...structuredClone(other),history:undefined}]
 s.stage03.rules.unshift(other)
 const park={...structuredClone(use),id:'OLD-PARKING',sourceCode:undefined,source:'停车费',community:'C-A'};park.history=[{...structuredClone(park),history:undefined}]
 s.stage03.rules.push(park)
 const locked=source(s,'GLOBAL-SNAPSHOT'),payment={_id:'GLOBAL-PAY-SNAPSHOT',_account:'resident-a',_community:'C-A',_business:'BILL-SNAPSHOT',PY04:10000}
 p.preparePayment(s,payment,1000)
 const originals={source:structuredClone(locked),deduction:structuredClone(s.stage03.deductions[payment._id]),ledger:structuredClone(s.stage03.ledger),accounts:structuredClone(s.stage03.accounts)}
 delete s.stage03.ruleScopeVersion;delete s.stage03.deductionConfigs
 s3.prepare(s,'stage03-upgrade')
 assert.equal(p.currentRule(s,'C-B','商城消费').id,mall.id)
 assert.equal(s.stage03.rules.find(r=>r.id===other.id).enabled,false)
 assert.ok(s.stage03.rules.some(r=>r.id===park.id&&r.legacyOnly&&!r.enabled))
 assert.ok(!s3.query(s,admin,'rules').some(r=>r.id===park.id))
 assert.deepEqual(s.stage03.sources[locked.key],originals.source)
 assert.deepEqual(s.stage03.deductions[payment._id],originals.deduction)
 assert.deepEqual(s.stage03.ledger,originals.ledger);assert.deepEqual(s.stage03.accounts,originals.accounts)
 assert.equal(s.stage03.migrations.find(r=>r.id==='RULE-SCOPE-GLOBAL-1').previousRules.find(r=>r.id===other.id).enabled,true)
 const after=JSON.stringify(s);s3.prepare(s,'stage03-upgrade');assert.equal(JSON.stringify(s),after)
})

test('R2 积分旧默认社区没有启用规则时保留其他原启用规则，全社区更新不改快照',()=>{
 const s=fresh(),mall=s.stage03.rules.find(r=>r.source==='商城消费')
 mall.community='C-A';mall.enabled=false
 const other={...structuredClone(mall),id:'OLD-CB-ACTIVE',community:'C-B',enabled:true,points:2};other.history=[{...structuredClone(other),history:undefined}]
 s.stage03.rules.push(other);delete s.stage03.ruleScopeVersion
 s3.prepare(s,'stage03-upgrade')
 assert.equal(p.currentRule(s,'C-A','商城消费').id,other.id)
 const locked=source(s,'FALLBACK-GLOBAL-SNAPSHOT'),snapshot=structuredClone(locked.rule)
 command(s,admin,'rule.save',{data:{...other,points:4,note:'大光路统一规则更新'}})
 assert.equal(p.currentRule(s,'C-B','商城消费').version,2)
 assert.deepEqual(s.stage03.sources[locked.key].rule,snapshot)
 assert.equal(p.currentRule(s,'C-B','商城消费').points,4)
})


test('R3 积分抵扣接口必填且唯一路由，文字和未知接口不能启用实际抵扣',()=>{
 const s=fresh(),config=s3.record(s,admin,'deductionConfigs','PROPERTY'),use=s.stage03.rules.find(r=>r.kind==='use')
 assert.equal(config.apiPath,'/mock/points/deductions/property');assert.equal(config.paymentEnabled,true)
 for(const apiPath of ['', '物业费', 'https://example.invalid/pay', '//example.invalid/pay']) {
  assert.throws(()=>command(s,admin,'deduction.save',{data:{name:'文字不能绑定',business:'物业缴费',apiPath}}),/API接口地址/)
 }
 assert.throws(()=>command(s,admin,'deduction.save',{data:{name:'重复物业',business:'物业缴费',apiPath:config.apiPath}}),/已绑定/)
 const unknown=command(s,admin,'deduction.save',{data:{name:'物业费',business:'物业缴费',apiPath:'/mock/points/deductions/not-wired',paymentEnabled:true}})
 assert.equal(unknown.record.paymentEnabled,false);assert.match(unknown.message,/未匹配本地抵扣能力/)
 const draft={...use,id:undefined,sourceCode:unknown.id,enabled:false}
 const saved=command(s,admin,'rule.save',{data:draft})
 assert.equal(s3.preview(s,admin,{rule:draft,amount:10000,available:1280}).discount,1280)
 assert.throws(()=>command(s,admin,'rule.toggle',{id:saved.id,enabled:true}),/未匹配本地抵扣能力/)
 assert.throws(()=>command(s,admin,'rule.save',{data:{...draft,enabled:true}}),/未匹配本地抵扣能力/)
 assert.equal(p.currentRule(s,'C-A',unknown.id,'use'),null)
 command(s,admin,'deduction.save',{data:{...config,name:'物业缴费抵扣',apiPath:'/mock/points/deductions/wrong'}})
 assert.equal(p.currentRule(s,'C-A','物业费','use'),null)
 assert.throws(()=>s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:1000}),/规则未启用/)
 assert.equal(s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:0}).discount,0)
 command(s,admin,'deduction.save',{data:{...config,name:'物业缴费抵扣'}})
 assert.equal(s3.propertyQuote(s,ra,{id:s.stage01.bills[0]._id,points:1000}).discount,1000)
})

test('R3 积分旧抵扣配置仅补齐内置接口，其他登记资料原样保留',()=>{
 const s=fresh(),propertyConfig=s.stage03.deductionConfigs.find(r=>r.code==='PROPERTY')
 delete propertyConfig.apiPath;propertyConfig.name='既有物业积分';propertyConfig.description='保留旧说明'
 const legacy={id:'USE-OLD',code:'USE-OLD',name:'已登记场地费',business:'场地账单',description:'原登记内容'}
 s.stage03.deductionConfigs.push(legacy)
 const before=structuredClone(legacy),ledger=structuredClone(s.stage03.ledger)
 s3.prepare(s,'stage03-r3-api-upgrade')
 assert.equal(s3.record(s,admin,'deductionConfigs','PROPERTY').apiPath,'/mock/points/deductions/property')
 assert.equal(s3.record(s,admin,'deductionConfigs','PROPERTY').name,'既有物业积分')
 assert.deepEqual(s.stage03.deductionConfigs.find(r=>r.code==='USE-OLD'),before)
 assert.equal(s3.record(s,admin,'deductionConfigs','USE-OLD').paymentEnabled,false)
 assert.match(s3.record(s,admin,'deductionConfigs','USE-OLD').configurationError,/请填写API/)
 assert.deepEqual(s.stage03.ledger,ledger)
 const once=JSON.stringify(s);s3.prepare(s,'stage03-r3-api-upgrade');assert.equal(JSON.stringify(s),once)
})

test('R3 积分人工调整忽略新关联业务号，历史平台查询与居民隐私保留',()=>{
 const s=fresh(),old=s.stage03.ledger.find(r=>r.type==='人工调整'&&r.member==='resident-a'),oldBusiness=old.business
 const result=command(s,admin,'adjust',{member:'resident-a',direction:'increase',quantity:1,reason:'核对补记',business:'SHOULD-NOT-BE-SAVED'})
 const raw=s.stage03.ledger.find(r=>r.id===result.id)
 assert.equal(raw.business,undefined);assert.equal(raw.reason,'核对补记');assert.equal(raw.quantity,1)
 assert.equal(s3.record(s,admin,'ledger',result.id).business,undefined)
 assert.equal(s3.record(s,admin,'ledger',old.id).business,oldBusiness)
 assert.equal(s3.record(s,ra,'ledger',old.id).business,undefined)
 assert.equal(s3.record(s,ra,'ledger',result.id).reason,'人工积分调整')
 assert.ok(s3.query(s,admin,'ledger',{keyword:oldBusiness}).some(r=>r.id===old.id))
 assert.throws(()=>command(s,property,'adjust',{member:'resident-a',direction:'increase',quantity:1,reason:'越权'}),/平台管理员/)
})

test('R3 积分物业发起仅存确认金额，成功按当时有效规则扣分和发奖',()=>{
 const s=fresh(),before=p.account(s,'resident-a').available,use=s.stage03.rules.find(r=>r.kind==='use'),earn=s.stage03.rules.find(r=>r.kind==='earn'&&r.source==='物业费')
 const payment={_id:'R3-PAY',_account:'resident-a',_community:'C-A',_business:'R3-BILL',PY04:10000,PY12:'处理中',PY13:'2026-12-03T01:00:00Z'}
 p.preparePayment(s,payment,1000,9000)
 let deduction=s.stage03.deductions[payment._id]
 assert.equal(deduction.useRule,undefined);assert.equal(deduction.earnRule,undefined)
 assert.equal(p.findSource(s,{source:'物业费',business:payment._id}),undefined)
 assert.equal(p.account(s,'resident-a').available,before)
 assert.equal(p.paymentPoints(s,payment).rewardSummary.expected,90)
 command(s,admin,'rule.save',{data:{...use,percent:30,note:'成功前使用当前规则'}})
 command(s,admin,'rule.save',{data:{...earn,points:2,note:'成功前使用当前奖励'}})
 Object.assign(payment,{PY12:'成功',PY07:9000,PY14:'2026-12-03T01:01:00Z'})
 assert.equal(p.consumePayment(s,payment),true)
 deduction=s.stage03.deductions[payment._id]
 assert.equal(deduction.useRule.version,2);assert.equal(deduction.earnRule.version,2)
 assert.equal(deduction.apiPath,'/mock/points/deductions/property')
 assert.equal(p.account(s,'resident-a').available,before-1000)
 assert.equal(s.stage03.ledger.filter(r=>r.business===payment._id&&r.type==='使用').length,1)
 Object.assign(payment,{PY17:'成功',PY18:'2026-12-03T01:02:00Z'});p.settlePayment(s,payment)
 assert.equal(p.account(s,'resident-a').available,before-1000+180)
 assert.equal(p.paymentPoints(s,payment).rewardSummary.awarded,180)
 const ledger=structuredClone(s.stage03.ledger);p.consumePayment(s,payment);p.settlePayment(s,payment)
 assert.deepEqual(s.stage03.ledger,ledger)
})

test('R3 积分正常物业付款不接收规则版本，确认现金金额仍须一致',()=>{
 const s=fresh(),bill=s.stage01.bills[0]
 assert.throws(()=>atomic(s,d=>s1.command(d,ra,'pay',{id:bill._id,kind:'物业费',revision:bill._rev,points:1000,confirmedCash:8000,operation:'r3-wrong-cash'})),/重新确认金额/)
 const paid=atomic(s,d=>s1.command(d,ra,'pay',{id:bill._id,kind:'物业费',revision:bill._rev,points:1000,pointsRuleVersion:'obsolete-and-ignored',confirmedCash:9000,operation:'r3-normal-payment'}))
 const payment=s.stage01.payments.find(r=>r._id===paid.id)
 assert.equal(payment.PY07,9000);assert.equal(payment.PY17,'成功');assert.equal(p.account(s,'resident-a').available,370)
 const rows=s.stage03.ledger.filter(r=>r.business===paid.id)
 assert.deepEqual(rows.map(r=>[r.type,r.quantity]),[['使用',-1000],['获取',90]])
 const deduction=s.stage03.deductions[paid.id],source=p.findSource(s,{source:'物业费',business:paid.id}),historicalSource=structuredClone(source)
 deduction.policyVersion=2;delete deduction.matchedAt
 command(s,admin,'deduction.save',{data:{...s3.record(s,admin,'deductionConfigs','PROPERTY'),apiPath:'/mock/points/deductions/changed-after-payment'}})
 s3.prepare(s,'stage03-r3-paid-history')
 p.consumePayment(s,payment);p.settlePayment(s,payment)
 assert.equal(p.account(s,'resident-a').available,370)
 assert.deepEqual(s.stage03.ledger.filter(r=>r.business===paid.id),rows)
 assert.deepEqual(p.findSource(s,{source:'物业费',business:paid.id}),historicalSource)
})

test('R3 积分旧未付物业提交依据保留在历史但不再锁规则，其他来源快照不变',()=>{
 const s=fresh(),payment={_id:'R3-OLD-UNPAID',_account:'resident-a',_community:'C-A',_business:'R3-OLD-BILL',PY04:10000,PY12:'处理中',PY13:'2026-12-02T01:00:00Z'}
 p.preparePayment(s,payment,1000,9000);s.stage01.payments.push(payment)
 const deduction=s.stage03.deductions[payment._id],use=s.stage03.rules.find(r=>r.kind==='use'),earn=s.stage03.rules.find(r=>r.kind==='earn'&&r.source==='物业费')
 deduction.policyVersion=2;deduction.useRule=structuredClone(use);deduction.earnRule=structuredClone(earn)
 const original=p.lockSource(s,{source:'物业费',business:payment._id,member:'resident-a',community:'C-A',amount:9000,paidAt:payment.PY13})
 const oldSource=structuredClone(original),otherSources=structuredClone(Object.values(s.stage03.sources).filter(r=>r.business!==payment._id))
 s3.prepare(s,'stage03-r3-unpaid-history')
 assert.deepEqual(deduction.submissionHistory.source,oldSource)
 assert.equal(deduction.useRule,undefined);assert.equal(deduction.earnRule,undefined)
 assert.equal(p.findSource(s,{source:'物业费',business:payment._id}),undefined)
 assert.deepEqual(Object.values(s.stage03.sources),otherSources)
 assert.equal(p.account(s,'resident-a').available,1280)
 const once=JSON.stringify(s);s3.prepare(s,'stage03-r3-unpaid-history');assert.equal(JSON.stringify(s),once)
})


test('集成 物业报价与付款共同拒绝未来生效关系，拒绝不改变账务',()=>{
 const s=fresh(),bill=s.stage01.bills[0],residentId=s.accounts.find(r=>r._id==='resident-a')._resident
 const tomorrow=new Date(Date.now()+32*3600000).toISOString().slice(0,10)
 for(const relation of s.relations.filter(r=>r._resident===residentId&&r._house===bill._house))Object.assign(relation,{'关系状态':'有效','有效起始日':tomorrow,'有效结束日':''})
 const before=JSON.stringify(s)
 assert.throws(()=>s3.propertyQuote(s,ra,{id:bill._id,points:1000}),/有效授权/)
 assert.equal(JSON.stringify(s),before)
 assert.throws(()=>pay(s),/有效授权|无权访问/)
 assert.equal(JSON.stringify(s),before)
})

test('集成 物业报价与付款共同拒绝已到期关系和停用房屋',()=>{
 for(const scenario of ['expired','disabled-house']) {
  const s=fresh(),bill=s.stage01.bills[0],residentId=s.accounts.find(r=>r._id==='resident-a')._resident
  if(scenario==='expired') {
   const yesterday=new Date(Date.now()-16*3600000).toISOString().slice(0,10)
   for(const relation of s.relations.filter(r=>r._resident===residentId&&r._house===bill._house))relation['有效结束日']=yesterday
  } else s.houses.find(r=>r._id===bill._house)['档案状态']='停用'
  const before=JSON.stringify(s)
  assert.throws(()=>s3.propertyQuote(s,ra,{id:bill._id,points:1000}),/有效授权|已停用|缴费权限/)
  assert.equal(JSON.stringify(s),before)
  assert.throws(()=>pay(s),/有效授权|无权访问|已停用/)
  assert.equal(JSON.stringify(s),before)
 }
})

test('集成 物业当日有效关系允许报价付款，历史结清与现金奖励口径保持',()=>{
 const s=fresh(),bill=s.stage01.bills[0],residentId=s.accounts.find(r=>r._id==='resident-a')._resident
 const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
 for(const relation of s.relations.filter(r=>r._resident===residentId&&r._house===bill._house))Object.assign(relation,{'关系状态':'有效','有效起始日':today,'有效结束日':today})
 bill.BL14=2000
 const quote=s3.propertyQuote(s,ra,{id:bill._id,points:1000})
 assert.deepEqual([quote.amount,quote.discount,quote.cash,quote.rewardSummary.expected],[8000,1000,7000,70])
 const paid=pay(s),payment=s.stage01.payments.find(r=>r._id===paid.id),settledBill=s.stage01.bills.find(r=>r._id===bill._id)
 assert.deepEqual([payment.PY04,payment.PY05,payment.PY07,payment.PY17],[8000,1000,7000,'成功'])
 assert.deepEqual([settledBill.BL14,settledBill.BL15,settledBill.BL16],[2000,8000,0])
 assert.equal(p.account(s,'resident-a').available,350)
 assert.deepEqual(s.stage03.ledger.filter(r=>r.business===payment._id).map(r=>[r.type,r.quantity]),[['使用',-1000],['获取',70]])
})
