import { actorFor } from '../core.js'
import { activeAftersale } from '../service/common.js'
import { clone,need,now,id,day,actor,platform,resident,communityVisible,integer,memberVisible,DomainError } from './common.js'
import { account,entry,checkin,currentRule,quote,lockSource,completeSource,refundSource,calculate,quoteRule,referenceDiscount,rewardPreview,sourceRewardSummary,awardedSummary,migratePoints,migratePropertyPayments,findSource } from './points.js'
import { saveRule,validateRule,toggleRule,migrateRuleScope } from './rules.js'
import { prepareDeductionConfigs,deductionConfig,deductionCode,saveDeductionConfig } from './deduction-configs.js'
import { prepareSourceConfigs,sourceConfig,sourceCode,sourceName,saveSourceConfig } from './source-configs.js'
import { ruleSummary,ledgerCategory,ledgerTypeDisplay } from './presentation.js'
import { billingCommand,billColumns } from '../stage01/billing.js'
export function prepare(s,session='') {
 if(s.stage03){prepareSourceConfigs(s);prepareDeductionConfigs(s);migratePoints(s);migratePropertyPayments(s);migrateRuleScope(s);return}
 const d=s.stage03={ruleScopeVersion:1,policyVersion:2,serviceCompletionBaseline:{},sequence:100,activities:[],rules:[],accounts:{},ledger:[],rewards:[],sources:{},signins:{},deductions:{},operations:{},serviceMembers:{},seenFunds:{}}
 for(const f of s.service?.funds||[])if(f['资金状态']==='成功')d.seenFunds[f._id]=true
 prepareSourceConfigs(s)
 prepareDeductionConfigs(s)
 const ctx={app:'web',account:'platform-admin',role:'platform'}
 for(const source of ['商城消费','便民服务','物业费','每日签到'])saveRule(s,ctx,{name:source+'积分',kind:'earn',source,enabled:true,method:source==='每日签到'?'fixed':'ratio',fixed:5,unit:100,points:1})
 for(const source of ['物业费'])saveRule(s,ctx,{name:source+'积分抵扣',kind:'use',source,enabled:true,exchangePoints:100,exchangeValue:100,percent:20,minimumPoints:100})
 for(const [member,n]of [['resident-a',1080],['resident-b',380]])entry(s,member,'人工调整',n,'期初积分',{source:'人工调整',business:'OPEN-'+member,operator:'平台管理员'},{available:n})
 for(const [source,business,completed]of [['商城消费','S03-MALL-PAID',true],['商城消费','S03-MALL-PENDING',false],['便民服务','S03-SERVICE-CONFIRMED',true],['便民服务','S03-SERVICE-SUBMITTED',false]]){
  lockSource(s,{source,business,trade:source==='商城消费'?'S03-TRADE-1':'',member:'resident-a',community:'C-A',amount:10000})
  completeSource(s,{source,business,completed})
 }
 const at=now(),base=Date.now()
 for(const [index,title,start,end,status,carousel] of [[1,'秋日邻里读书会',2,3,'已发布',true],[2,'社区健步同行',-1,1,'已发布',true],[3,'邻里手作时光',-4,-3,'已发布',true],[4,'冬日便民集市',5,6,'未发布',false],[5,'旧物焕新交流',-2,2,'已下架',false]]) {
  const key='ACT-'+index,cover='S03-COVER-'+index
  s.attachments[cover]={stage03:true,owner:'platform-admin',name:'社区生活.png',type:'image/png',size:3025215,status:'成功',asset:'/static/images/home/hero-community-life.png'}
  d.activities.push({id:key,title,cover,summary:'相聚家门口，共享社区美好生活。',blocks:[{type:'text',text:'欢迎邻里朋友共同参与，分享生活中的美好故事。',bold:false}],organizer:'青禾社区',start:new Date(base+start*86400000).toISOString(),end:new Date(base+end*86400000).toISOString(),location:'青禾社区活动室',phone:'025-12345678',community:'C-A',status,carousel,sort:index,createdAt:at,creator:'平台管理员',updatedAt:at,operator:'平台管理员',publishedAt:status==='未发布'?'':at,publisher:status==='未发布'?'':'平台管理员',history:[{action:'创建',at,operator:'平台管理员',note:'内容建档'}]})
 }
 if(String(session).startsWith('stage03-')) {
  for(const house of ['H-A','H-A2']) {
   const h=s.houses.find(x=>x._id===house)
   if(h&&!s.relations.some(r=>r._resident==='R-A'&&r._house===house&&r['关系状态']==='有效'))s.relations.push({_id:'S03-REL-'+house,_rev:1,_resident:'R-A',_house:house,_community:h['所属社区'],_estate:h['所属小区'],'居民姓名':s.residents.find(x=>x._id==='R-A')['居民姓名'],'房屋地址':h['完整房屋地址'],'关系类型':'业主','关系状态':'有效','有效起始日':'2026-01-01','有效结束日':'','来源申请编号':'S03-FIXTURE','建立时间':now(),_stage03:true})
  }
  const text=billColumns.join(',')+'\nS03-100,H-A,2026-12-01,2026-12-31,100,0,2026-12-31,社区物业服务费\nS03-80,H-A,2027-01-01,2027-01-31,80,0,2027-01-31,已确认可缴金额80元'
  billingCommand(s,{app:'web',account:'property-admin',role:'property'},'import',{text,source:'Stage03独立账单'})
  for(const b of s.stage01.bills.filter(b=>b.BL22==='Stage03独立账单')){b._stage03=true;billingCommand(s,{app:'web',account:'property-admin',role:'property'},'publish',{id:b._id,revision:b._rev,confirm:true})}
 }
}
function ruleView(s,r) {
 const row={...clone(r),scope:'global',...(r.kind==='earn'?{sourceCode:sourceCode(r),sourceName:sourceName(s,r)}:{sourceCode:deductionCode(r),sourceName:deductionConfig(s,r)?.name||r.source}),summary:ruleSummary(r)}
 delete row.community
 return row
}
function earningWays(s) {
 return s.stage03.rules.filter(r=>r.kind==='earn'&&r.enabled&&!r.legacyOnly&&(r.sourceKind||sourceCode(r))!=='SIGNIN'&&sourceConfig(s,r)?.connected).map(r=>{
  const source=sourceConfig(s,r)
  return {sourceCode:source.code,sourceName:source.name,business:source.business,trigger:source.trigger,summary:ruleSummary(r),rule:ruleView(s,r)}
 })
}
export function options(s,ctx) {
 const a=actor(s,ctx),communities=s.communities.filter(c=>communityVisible(s,a,c._id)).map(c=>({value:c._id,label:c['社区名称']}))
 const community=ctx.community&&communities.some(c=>c.value===ctx.community)?ctx.community:communities[0]?.value||''
 const sourceConfigs=s.stage03.sourceConfigs.map(r=>sourceConfig(s,r.code)).filter(r=>a.role==='platform'||r.connected),deductionConfigs=ctx.app==='web'&&a.role==='platform'?s.stage03.deductionConfigs.map(r=>deductionConfig(s,r.code)):[]
 return {actor:a,communities,community,canMaintainRules:ctx.app==='web'&&a.role==='platform',canMaintainSources:ctx.app==='web'&&a.role==='platform',sourceConfigs,deductionConfigs,earningWays:earningWays(s),rules:s.stage03.rules.filter(r=>r.enabled&&!r.legacyOnly&&(r.kind==='use'?deductionConfig(s,r)?.paymentEnabled:sourceConfig(s,r)?.connected)).map(r=>ruleView(s,r))}
}
function memberAllowed(s,a,member){need(a.role!=='resident'||member===a._id,'只能查询本人积分');need(s.accounts.some(x=>x._id===member&&x._resident),'居民账户不存在');need(memberVisible(s,a,member),'积分账户不在当前授权范围')}
const activityStatus = status => status === '草稿' ? '未发布' : status
function activityAllowed(s,a,r){need(r&&!r.deleted,'活动内容已不可用');if(a.role==='resident')need(r.status==='已发布','活动内容已不可用')}
export function activityPhase(r,time=Date.now()){if(!Number.isFinite(Date.parse(r.start))||!Number.isFinite(Date.parse(r.end)))return '未设置';return time<Date.parse(r.start)?'未开始':time>=Date.parse(r.end)?'已结束':'进行中'}
export function query(s,ctx,table,filters={}) {
 const a=actor(s,ctx),d=s.stage03
 let rows=[]
 if(table==='accounts'){for(const k of ['minimum','maximum'])if(filters[k]!==null&&filters[k]!==undefined&&filters[k]!=='')need(Number.isSafeInteger(Number(filters[k])),'积分余额区间须为整数');if(filters.minimum!==null&&filters.minimum!==undefined&&filters.minimum!==''&&filters.maximum!==null&&filters.maximum!==undefined&&filters.maximum!=='')need(Number(filters.minimum)<=Number(filters.maximum),'最低积分不能大于最高积分')}
 if(table==='activities') rows=d.activities.filter(r=>!r.deleted&&(a.role!=='resident'||r.status==='已发布')).map(r=>{
  const phase=activityPhase(r)
  return {...r,status:activityStatus(r.status),ended:phase==='已结束',phase}
 })
 else if(table==='sourceConfigs'){platform(s,ctx);rows=d.sourceConfigs.map(r=>sourceConfig(s,r.code))}
 else if(table==='deductionConfigs'){platform(s,ctx);rows=d.deductionConfigs.map(r=>deductionConfig(s,r.code))}
 else if(table==='rules'){platform(s,ctx);rows=d.rules.filter(r=>!r.legacyOnly&&(r.kind!=='use'||deductionConfig(s,r))).map(r=>ruleView(s,r))}
 else if(table==='accounts'){actor(s,ctx,true);rows=s.accounts.filter(x=>x._resident&&x['授权角色'].includes('resident')&&memberVisible(s,a,x._id)).map(x=>({...account(s,x._id),name:x['人员姓名'],communities:s.relations.filter(r=>r._resident===x._resident&&r['关系状态']==='有效').map(r=>r._community)}))}
 else if(table==='ledger'||table==='rewards'||table==='sources') {
  const member=a.role==='resident'?a._id:filters.member
  if(a.role==='resident'&&filters.member)need(filters.member===a._id,'只能查询本人积分')
  if(member)memberAllowed(s,a,member)
  else need(table==='ledger','请选择积分账户')
  rows=(table==='sources'?Object.values(d.sources):d[table]).filter(r=>member?r.member===member:memberVisible(s,a,r.member))
  rows=rows.map(r=>({...r,name:s.accounts.find(x=>x._id===r.member)?.['人员姓名']||r.member,category:ledgerCategory(r),group:ledgerCategory(r),typeDisplay:ledgerTypeDisplay(r),displayType:ledgerTypeDisplay(r)}))
 }else need(false,'未知查询对象')
 rows=rows.filter(r=>(!filters.keyword||[r.title,r.name,r.id,r.business,r.code].join(' ').includes(filters.keyword))&&(!filters.kind||r.kind===filters.kind)&&(!filters.status||r.status===filters.status)&&(!filters.type||(['获取','使用','扣回','人工调整'].includes(filters.type)?r.category===filters.type:r.type===filters.type))&&(!filters.category||r.category===filters.category)&&(!filters.source||sourceCode(r)===sourceCode(filters.source)||(table==='sources'&&r.sourceKind===sourceCode(filters.source)))&&(!filters.sourceCode||sourceCode(r)===filters.sourceCode)&&(filters.connected===undefined||r.connected===filters.connected)&&(table==='activities'||table==='rules'||!filters.community||r.community===filters.community||r.communities?.includes(filters.community))&&(!filters.phase||r.phase===filters.phase)&&(!filters.start||((r.at||r.start)?day(r.at||r.start):'')>=filters.start)&&(!filters.end||((r.at||r.start)?day(r.at||r.start):'')<=filters.end)&&(!filters.carousel||r.carousel&&r.status==='已发布'&&!r.ended)&& (filters.enabled===undefined||r.enabled===filters.enabled)&&((filters.minimum===null||filters.minimum===undefined||filters.minimum==='')||r.available>=Number(filters.minimum))&&((filters.maximum===null||filters.maximum===undefined||filters.maximum==='')||r.available<=Number(filters.maximum))&&(!filters.debt|| (filters.debt==='yes'?r.debt>0:r.debt===0)))
 if(table==='activities'){
  rows.sort(filters.carousel
   ? (x,y)=>(x.sort-y.sort)||(y.publishedAt||'').localeCompare(x.publishedAt||'')
   : (x,y)=>(y.createdAt||y.updatedAt||'').localeCompare(x.createdAt||x.updatedAt||''))
 }else{
  rows.sort((x,y)=>(y.at||y.updatedAt||'').localeCompare(x.at||x.updatedAt||''))
 }
 return clone(rows).map(r=>{if(table==='ledger'){
 const reward=d.rewards.find(x=>x.id===r.rewardId)
 if(r.type==='获取'&&reward)Object.assign(r,{theoretical:reward.quantity,confirmed:reward.quantity,offset:reward.offset,added:reward.added,rewardState:'已发放'})
 if(r.refundId){const refund=findSource(s,r)?.refunds.find(x=>x.id===r.refundId);Object.assign(r,{refundAt:refund?.at,recoveryAt:r.at,recoveryState:r.pending?'部分扣回待抵销':'已全额扣回'})}
 if(r.type==='返还'){const deduction=d.deductions[r.business];if(deduction)Object.assign(r,{deductionId:deduction.id,returnExpected:deduction.points,returnActual:r.quantity,originalReward:deduction.reward})}
 }if(['ledger','rewards','sources'].includes(table)){r.sourceCode=sourceCode(r);r.sourceName=sourceName(s,r);if(table==='sources')r.rewardSummary=sourceRewardSummary(s,r)}if(a.role==='resident'){delete r.history;delete r.creator;delete r.operator;delete r.publisher;delete r.trade;if(r.type==='人工调整'){r.reason='人工积分调整';delete r.business}}return r})
}
export function record(s,ctx,table,key) {
 const a=actor(s,ctx)
 if(table==='sourceConfigs'){platform(s,ctx);const r=sourceConfig(s,key);need(r,'来源配置不存在');return r}
 if(table==='deductionConfigs'){platform(s,ctx);const r=deductionConfig(s,key);need(r,'抵扣业务配置不存在');return r}
 if(table==='activities'){const r=s.stage03.activities.find(x=>x.id===key);activityAllowed(s,a,r);return query(s,ctx,table).find(x=>x.id===key)}
 if(table==='accounts') {
  const member=key||a._id;memberAllowed(s,a,member);const acc=s.accounts.find(x=>x._id===member),community=options(s,ctx).community
  const originalSign=s.stage03.signins[member+':'+day(now())],sign=originalSign?{...originalSign,rewardSummary:originalSign.rewardSummary||awardedSummary({quantity:originalSign.reward,offset:originalSign.offset,added:originalSign.added})}:null,rule=currentRule(s,community,'每日签到'),useRule=currentRule(s,community,'物业费','use')
  return clone({...account(s,member),name:acc['人员姓名'],communities:s.communities.filter(c=>s.relations.some(r=>r._resident===acc._resident&&r._community===c._id&&r['关系状态']==='有效')).map(c=>c['社区名称']),houses:s.relations.filter(x=>x._resident===acc._resident&&x['关系状态']==='有效').map(x=>s.houses.find(h=>h._id===x._house)?.['完整房屋地址']).filter(Boolean),signin:sign||null,signinReward:calculate(rule),signRule:rule?ruleView(s,rule):null,community,useRule:useRule?ruleView(s,useRule):null,referenceDiscount:referenceDiscount(useRule,account(s,member).available),earningWays:earningWays(s),rewards:[]})
 }
 const r=query(s,ctx,table).find(x=>x.id===key);need(r,'记录不存在');return r
}
function validateActivity(s,a,r) {
 need(typeof r.title==='string'&&r.title.trim(),'请填写活动名称')
 need(r.cover,'请上传活动封面')
 need(Number.isFinite(Date.parse(r.start)),'请选择开始时间')
 need(Number.isFinite(Date.parse(r.end)),'请选择结束时间')
 need(Date.parse(r.start)<Date.parse(r.end),'结束时间须晚于开始时间')
 need(typeof r.location==='string'&&r.location.trim(),'请填写活动地点')
 need(!r.phone||/^[+\d\s()-]{7,20}$/.test(r.phone),'咨询电话格式不正确')
 if(r.carousel){
  need(r.sort!==''&&r.sort!=null,'请填写轮播排序')
  r.sort=integer(r.sort,'轮播排序',true)
 }
 need(Array.isArray(r.blocks),'请填写活动图文详情')
 r.blocks=r.blocks.map(b=>b.type==='image'?{type:'image',image:b.image}:{type:'text',text:String(b.text||''),bold:!!b.bold})
 need(r.blocks.some(b=>b.text?.trim()||b.image),'请填写活动图文详情')
 for(const attachment of [r.cover,...r.blocks.filter(b=>b.type==='image').map(b=>b.image)].filter(Boolean)) {
  const meta=s.attachments[attachment];need(meta?.stage03&&meta.status==='成功'&&meta.type?.startsWith('image/'),'图片尚未上传成功')
  need(meta.owner===a._id||s.stage03.activities.some(x=>x.id===r.id&&(x.cover===attachment||x.blocks.some(b=>b.image===attachment))),'不可使用他人未发布附件')
 }
}
function publishActivity(r,operator,at) {
 r.status='已发布'
 r.publishedAt=at
 r.publisher=operator
}
export function command(s,ctx,name,p={}) {
 const a=actor(s,ctx),d=s.stage03
 const operation=p.operation?a._id+':'+name+':'+p.operation:''
 if(operation&&d.operations[operation])return clone(d.operations[operation])
 let result
 if(name==='activity.save') {
  actor(s,ctx,true)
  const data=p.data||{},old=d.activities.find(x=>x.id===data.id)
  if(data.id)activityAllowed(s,a,old)
  const at=now()
  const r={...(old||{createdAt:at,creator:a.name,history:[]}),...Object.fromEntries(['title','cover','summary','blocks','organizer','start','end','location','phone','carousel','sort'].map(k=>[k,clone(data[k]??(k==='blocks'?[]:''))]))}
  validateActivity(s,a,r)
  r.id=old?.id||id(s,'ACT')
  r.status=activityStatus(old?.status||'未发布')
  r.updatedAt=at
  r.operator=a.name
  r.history=[...r.history,{action:old?'修改':'创建',at,operator:a.name,note:''}]
  if(p.publish===true&&r.status!=='已发布'){
   publishActivity(r,a.name,at)
   r.history.push({action:'发布',at,operator:a.name,note:''})
  }
  if(old)Object.assign(old,r);else d.activities.push(r)
  result={id:r.id,message:p.publish===true?'活动已发布':'活动已保存'}
 }else if(name.startsWith('activity.')) {
  actor(s,ctx,true);const r=d.activities.find(x=>x.id===p.id);activityAllowed(s,a,r)
  const action=name.slice(9);need(['publish','unpublish','delete'].includes(action),'未知活动操作')
  if(action==='publish'&&r.status==='已发布')return {id:r.id,message:'活动已发布'}
  if(action==='unpublish'&&r.status==='已下架')return {id:r.id,message:'活动已下架'}
  if(action==='publish'){validateActivity(s,a,r);publishActivity(r,a.name,now())}
  if(action==='unpublish')r.status='已下架'
  if(action==='delete'){need(r.status!=='已发布','已发布活动请先下架');r.deleted=true}
  r.updatedAt=now();r.operator=a.name;r.history.push({action:{publish:'发布',unpublish:'下架',delete:'删除'}[action],at:now(),operator:a.name,note:p.note||''})
  result={id:r.id,message:'操作已完成'}
 }else if(name==='source.save'){const r=saveSourceConfig(s,ctx,p.data);result={id:r.code,record:r,message:r.configurationError?'来源配置已保存；'+r.configurationError:'来源配置已保存'}}
 else if(name==='deduction.save'){const r=saveDeductionConfig(s,ctx,p.data);result={id:r.code,record:r,message:r.configurationError?'抵扣业务配置已保存；'+r.configurationError:'抵扣业务配置已保存'}}
 else if(name==='rule.save'){const r=saveRule(s,ctx,p.data);result={id:r.id,message:'规则已保存'}}
 else if(name==='rule.toggle'){const r=toggleRule(s,ctx,p);result={id:r.id,message:'规则状态已更新'}}
 else if(name==='adjust'){
  platform(s,ctx);const n=integer(p.quantity,'调整积分');need(p.reason?.trim(),'请填写调整原因');need(['increase','decrease'].includes(p.direction),'调整方向无效');memberAllowed(s,a,p.member)
  const amount=p.direction==='decrease'?-n:n;if(amount<0)need(n<=Math.max(0,account(s,p.member).available),'减少不能超过可用积分')
  const r=entry(s,p.member,'人工调整',amount,p.reason,{source:'人工调整',operator:a.name},{available:amount});result={id:r.id,message:'积分已调整'}
 }else if(name==='signin'){
  const me=resident(s,ctx),o=options(s,ctx);need(o.communities.some(c=>c.value===p.community),'请选择本人社区');result=checkin(s,me,p.community)
 }else need(false,'未知业务动作')
 if(operation)d.operations[operation]=clone(result)
 return result
}
export function attachmentId(s,ctx,p) {
 const a=actor(s,ctx),m=s.attachments[p.attachmentId];need(m?.stage03,'附件不存在')
 const records=s.stage03.activities.filter(r=>r.cover===p.attachmentId||r.blocks.some(b=>b.image===p.attachmentId))
 if(p.activity){const r=records.find(x=>x.id===p.activity);activityAllowed(s,a,r)}
 else if(records.length){need(records.some(r=>!r.deleted&&(a.role!=='resident'||r.status==='已发布')),'活动内容已不可用')}
 else need(a.role!=='resident'&&m.owner===a._id,'无权查看该附件')
 return p.attachmentId
}
export function propertyQuote(s,ctx,p){
 const a=resident(s,ctx),b=s.stage01.bills.find(b=>b._id===p.id);need(b&&b.BL19==='已发布','账单不可缴')
 need(s.relations.some(r=>r._resident===a.resident&&r._house===b._house&&r['关系状态']==='有效'&&(!r['有效结束日']||r['有效结束日']>=day(now()))),'没有本账单缴费权限')
 const result=quote(s,a._id,b._community,Math.max(0,b.BL13-b.BL14-b.BL15),p.points||0),earnRule=currentRule(s,b._community,'物业费')
 return {...result,earnRule:earnRule?ruleView(s,earnRule):null,rewardSummary:rewardPreview(earnRule,result.cash)}
}
export function bridgeService(s,ctx) {
 const d=s.stage03;if(!d||!s.service)return
 const a=actorFor(s,ctx)
 for(const o of s.service.orders||[]) {
  if(!d.serviceMembers[o._id]&&a.role==='resident'&&o._resident===a.resident)d.serviceMembers[o._id]=a._id
  const member=d.serviceMembers[o._id];if(!member)continue
  const events=(s.service.funds||[]).filter(f=>f._order===o._id&&f['资金状态']==='成功'&&!d.seenFunds[f._id]&&['支付','退款'].includes(f['资金类型'])).map(f=>({kind:f['资金类型'],at:f['成功时间'],fund:f}))
  const eligible=o['订单完成时间']&&o['当前业务进度']==='已完成'&&o['支付状态']==='成功'&&!activeAftersale(s,o)&&!d.serviceCompletionBaseline?.[o._id]
  if(eligible)events.push({kind:'完成',at:o['订单完成时间']})
  const rank={支付:0,退款:1,完成:2}
  events.sort((x,y)=>(Date.parse(x.at)-Date.parse(y.at))||rank[x.kind]-rank[y.kind])
  for(const event of events) {
   const fact={source:'便民服务',business:o._id},f=event.fund
   if(event.kind==='支付')lockSource(s,{...fact,member,community:o._community,amount:f._amount,paidAt:event.at},true)
   else if(event.kind==='退款'&&findSource(s,fact))refundSource(s,{...fact,refundId:f._id,status:'成功',amount:f._amount,at:event.at})
   else if(event.kind==='完成'&&findSource(s,fact))completeSource(s,{...fact,completed:true,completedAt:event.at})
   if(f)d.seenFunds[f._id]=true
  }
 }
}

export function preview(s,ctx,p={}) {
 platform(s,ctx)
 try {
  const rule=validateRule(s,p.rule||{},false),summary=ruleSummary(rule)
  if(rule.kind==='earn') {
   const quantity=calculate(rule,(rule.sourceKind||sourceCode(rule))==='SIGNIN'?undefined:integer(p.amount,'示例消费金额分',true))
   return {valid:true,error:'',summary,quantity}
  }
  const available=Number(p.available),amount=integer(p.amount,'示例账单金额分',true);need(Number.isSafeInteger(available),'示例可用积分须为整数')
  const first=quoteRule(rule,available,amount,0),points=p.points===undefined?first.maximum:p.points
  return {valid:true,error:'',summary,...quoteRule(rule,available,amount,points)}
 }catch(error){if(!(error instanceof DomainError))throw error;return {valid:false,error:error.message,summary:''}}
}
