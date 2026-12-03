import { clone,need,now,id,integer,day,DomainError } from './common.js'
import { SOURCE_CAPABILITIES, sourceConfig, sourceCode, sourceKey, sourceForKind } from './source-configs.js'
import { deductionConfig, deductionCode } from './deduction-configs.js'
export function account(s, member) {
 need(s.accounts.some(a=>a._id===member),'积分账户所属Member不存在')
 return s.stage03.accounts[member] ||= {id:member,member,available:0,held:0,debt:0,earned:0,used:0,returned:0,recovered:0,updatedAt:''}
}
export function entry(s,member,type,quantity,reason,ref={},changes={}) {
 const a=account(s,member), at=now()
 for(const [k,v] of Object.entries(changes)) a[k]+=v
 need(Number.isSafeInteger(a.available) && a.held>=0 && a.debt>=0,'积分余额状态不一致')
 a.updatedAt=at
 const r={id:id(s,'PL'),member,type,quantity,reason,at,state:({占用:'已占用',释放:'已释放',使用:'已使用',返还:'已返还'}[type]||'已确认'),available:a.available,held:a.held,debt:a.debt,availableChange:changes.available||0,heldChange:changes.held||0,debtChange:changes.debt||0,...clone(ref)}
 s.stage03.ledger.push(r);return r
}
export function currentRule(s,community,source,kind='earn') {
 let code=sourceCode(source)
 if(kind==='earn') {
  const config=sourceConfig(s,source)?.connected?sourceConfig(s,source):sourceForKind(s,code)
  if(!config)return null
  code=config.code
 } else {
  const config=deductionConfig(s,source)
  if(!config?.paymentEnabled)return null
  code=config.code
 }
 return s.stage03.rules.find(r=>(kind==='use'?deductionCode(r):sourceCode(r))===code && r.kind===kind && r.enabled && !r.legacyOnly) || null
}
export function calculate(rule, amount) {
 if(!rule)return 0
 if((rule.sourceKind||sourceCode(rule))==='SIGNIN')return rule.fixed
 if(amount<=0 || amount<(rule.minimumAmount||0))return 0
 const value=rule.method==='fixed'?rule.fixed:Math.floor(amount*rule.points/rule.unit)
 return rule.cap?Math.min(value,rule.cap):value
}
export function findSource(s,fact) {
 const exact=s.stage03.sources[sourceKey(fact)+':'+fact.business]
 if(exact)return exact
 const kind=sourceConfig(s,fact)?.sourceKind||sourceCode(fact)
 return Object.values(s.stage03.sources).find(r=>r.business===fact.business&&(r.sourceKind||sourceCode(r))===kind)
}
export function lockSource(s, fact, allowUnavailable=false) {
 const existing=findSource(s,fact)
 if(existing){need(!existing.rule||validLockedSource(existing),'来源没有有效的查询配置');return existing}
 const original=sourceCode(fact),config=sourceConfig(s,fact)?.connected?sourceConfig(s,fact):sourceForKind(s,original)||sourceConfig(s,fact)
 need(config,'来源不存在')
 need(config.connected||allowUnavailable,config.configurationError)
 need(fact.member && fact.business && fact.community,'来源身份、业务号及社区缺失')
 account(s,fact.member)
 const key=sourceKey(config.code)+':'+fact.business,rule=config.connected?currentRule(s,fact.community,config.code):null
 const r={...clone(fact),source:sourceKey(config.code),sourceCode:config.code,sourceKind:config.sourceKind||original,apiPath:config.apiPath,configurationError:config.configurationError,key,rule:rule?clone(rule):null,lockedAt:fact.paidAt||now(),completed:false,refunded:0,refunds:[],reward:null}
 s.stage03.sources[key]=r;return r
}
function validLockedSource(ref) {
 const kind=ref.sourceKind||sourceCode(ref),capability=SOURCE_CAPABILITIES.find(c=>c.code===kind)
 return !!capability && (!ref.apiPath || ref.apiPath===capability.apiPath)
}
export function grant(s,member,quantity,ref,reason) {
 need(ref.lockedSource ? validLockedSource(ref) : sourceConfig(s,ref)?.connected,'来源没有有效的查询配置')
 const reward={id:id(s,'RW'),member,quantity,completedRecovery:0,pendingRecovery:0,offset:0,added:quantity,at:now(),...clone(ref)}
 delete reward.lockedSource
 s.stage03.rewards.push(reward)
 const credit=entry(s,member,'获取',quantity,reason,{...ref,lockedSource:undefined,rewardId:reward.id},{available:quantity,earned:quantity})
 reward.ledgerId=credit.id
 return reward
}
export function completeSource(s,fact) {
 const r=findSource(s,fact);need(r,'来源尚无支付规则快照')
 if(r.reward)return s.stage03.rewards.find(x=>x.id===r.reward)
 need(!r.rule||validLockedSource(r),'来源没有有效的查询配置')
 if(fact.blocked || !fact.completed)return null
 r.completed=true;r.completedAt=fact.completedAt||now()
 const quantity=calculate(r.rule,Math.max(0,r.amount-r.refunded))
 if(!quantity)return null
 const reward=grant(s,r.member,quantity,{source:r.source,sourceCode:sourceCode(r),sourceKind:r.sourceKind||sourceCode(r),apiPath:r.apiPath,lockedSource:true,business:r.business,trade:r.trade||'',rule:r.rule,amount:r.amount-r.refunded,completedAt:r.completedAt},r.source+'完成奖励')
 r.reward=reward.id;return reward
}
export function refundSource(s,fact) {
 const r=findSource(s,fact);need(r,'原支付来源不存在')
 if(fact.status!=='成功')return null
 const existing=r.refunds.find(x=>x.id===fact.refundId);if(existing)return existing
 const amount=integer(fact.amount,'退款金额');need(r.refunded+amount<=r.amount,'累计退款不能超过原实付金额')
 const refund={id:fact.refundId,amount,at:fact.at||now()};need(refund.id,'退款业务号缺失')
 r.refunds.push(refund);r.refunded+=amount
 const reward=s.stage03.rewards.find(x=>x.id===r.reward);if(!reward)return refund
 const retain=calculate(r.rule,r.amount-r.refunded),obligation=Math.max(0,reward.quantity-retain)
 const additional=Math.max(0,obligation-reward.completedRecovery)
 if(!additional)return refund
 reward.completedRecovery+=additional
 const record=entry(s,r.member,'扣回',-additional,'消费退款扣回',{source:r.source,sourceCode:sourceCode(r),business:r.business,refundId:refund.id,rewardId:reward.id,originalLedger:reward.ledgerId,rule:r.rule,originalAmount:r.amount,cumulativeRefund:r.refunded,remainingAmount:r.amount-r.refunded,originalReward:reward.quantity,retain,additional,immediate:additional},{available:-additional,recovered:additional})
 refund.ledgerId=record.id;return refund
}
export function checkin(s,a,community,time=now()) {
 const date=day(time),key=a._id+':'+date
 if(s.stage03.signins[key])return s.stage03.signins[key]
 const rule=currentRule(s,community,'每日签到');need(rule,'今日签到暂未开放')
 const result=grant(s,a._id,calculate(rule),{source:rule.source,sourceCode:sourceCode(rule),business:'SIGN-'+key,rule,signDate:date},'每日签到')
 return s.stage03.signins[key]={id:'SIGN-'+key,date,at:time,reward:result.quantity,offset:result.offset,added:result.added,ledgerId:result.ledgerId,rule:clone(rule),rewardSummary:awardedSummary(result)}
}
function gcd(a,b){while(b){const t=a%b;a=b;b=t}return a}
export function quoteRule(r, available, amount, points=0) {
 const n=integer(points,'使用积分',true)
 need(Number.isSafeInteger(available),'可用积分须为整数');integer(amount,'账单金额分',true)
 if(!r){need(n===0,'积分抵扣规则未启用');return {enabled:false,available,maximum:0,points:0,discount:0,cash:amount,amount,unavailableReason:'积分抵扣规则未启用'}}
 const limit=Math.max(0,Math.min(Math.floor(amount*r.percent/100),r.amountCap||amount,amount-1))
 const step=r.exchangePoints/gcd(r.exchangePoints,r.exchangeValue)
 const rawMaximum=Math.floor(Math.min(Math.max(0,available),Math.floor(limit*r.exchangePoints/r.exchangeValue))/step)*step
 const minimum=r.minimumPoints||1,maximum=rawMaximum>=minimum?rawMaximum:0
 need(!n || (n>=minimum&&n<=maximum&&n%step===0),'积分数量不满足余额、最低使用、抵扣上限或兑换精度')
 const discount=n*r.exchangeValue/r.exchangePoints
 const unavailableReason=maximum?'':available<minimum?'可用积分不足，最低需要'+minimum+'积分':limit<=0?'本单金额不足以使用积分抵扣':rawMaximum<minimum?'本单可抵扣上限不足最低使用积分':'当前积分无法按兑换比例精确折算到分'
 return {enabled:true,rule:clone(r),available,maximum,step,minimum,points:n,discount,cash:amount-discount,amount,unavailableReason}
}
export function quote(s,member,community,amount,points=0) {
 return quoteRule(currentRule(s,community,'物业费','use'),account(s,member).available,amount,points)
}
export function referenceDiscount(rule,available) {
 if(!rule)return null
 const step=rule.exchangePoints/gcd(rule.exchangePoints,rule.exchangeValue)
 const points=Math.floor(Math.max(0,available)/step)*step
 return points>=(rule.minimumPoints||1)?points*rule.exchangeValue/rule.exchangePoints:0
}
export function awardedSummary(reward) {
 return {state:'awarded',expected:reward.quantity,awarded:reward.quantity,offset:reward.offset||0,added:reward.added??reward.quantity}
}
export function rewardPreview(rule,amount,state='expected') {
 const expected=rule?calculate(rule,Math.max(0,amount)):null
 return {state:rule&&state!=='none'?state:'none',expected:state==='none'?null:expected,awarded:0,offset:0,added:0}
}
export function sourceRewardSummary(s,source) {
 const reward=s.stage03.rewards.find(r=>r.id===source?.reward)
 if(reward)return awardedSummary(reward)
 return rewardPreview(source?.rule,Math.max(0,(source?.amount||0)-(source?.refunded||0)),source?.completed?'none':'pending')
}
export function paymentPoints(s,payment) {
 const deduction=s.stage03?.deductions[payment._id]
 if(!deduction)return null
 const source=findSource(s,{source:'物业费',business:payment._id})
 const summary=source?sourceRewardSummary(s,source):rewardPreview(currentRule(s,payment._community,'物业费'),deduction.cash,'expected')
 if(summary.state!=='awarded'&&['失败','已关闭'].includes(payment.PY12))Object.assign(summary,rewardPreview(null,0,'none'))
 return {...clone(deduction),rewardSummary:summary}
}
export function preparePayment(s,p,points,confirmedCash) {
 const q=quote(s,p._account,p._community,p.PY04,points)
 if(confirmedCash!==undefined)need(integer(confirmedCash,'已确认付款金额分',true)===q.cash,'付款金额已变化，请重新确认金额')
 p.PY05=q.discount;p.PY06=q.cash
 const r={id:id(s,'PD'),payment:p._id,bill:p._business,member:p._account,points:q.points,discount:q.discount,amount:q.amount,cash:q.cash,state:q.points?'待支付':'未使用',createdAt:now(),reward:0,policyVersion:3}
 s.stage03.deductions[p._id]=r
 return r
}
export function consumePayment(s,p) {
 const r=s.stage03?.deductions[p._id];if(!r||p.PY12!=='成功'||r.matchedAt||r.state==='已使用'||r.state==='已返还')return true
 let q
 if(r.points) {
  try {
   q=quote(s,r.member,p._community,r.amount,r.points)
   need(q.discount===r.discount&&q.cash===p.PY07,'积分兑换金额已变化')
  } catch(error) {
   if(!(error instanceof DomainError))throw error
   r.state='待核查';r.exception='付款已成功，'+(account(s,r.member).available<r.points?'积分余额不足':error.message)+'，请由物业核查原付款记录'
   return false
  }
 }
 const source=lockSource(s,{source:'物业费',business:p._id,member:p._account,community:p._community,amount:p.PY07,paidAt:p.PY14},true)
 r.matchedAt=p.PY14||now();r.useRule=q?.rule||null;r.earnRule=clone(source.rule);r.apiPath=q?deductionConfig(s,q.rule).apiPath:''
 if(r.points) {
  r.state='已使用';delete r.exception
  r.usedLedger=entry(s,r.member,'使用',-r.points,'物业费积分抵扣',{source:'物业费',business:p._id,deductionId:r.id,rule:r.useRule,apiPath:r.apiPath},{available:-r.points,used:r.points}).id
 }
 return true
}
// Only unpaid property submission snapshots cease to govern future payment results.
// Historical paid matches and all other source facts remain unchanged.
export function migratePropertyPayments(s) {
 for(const r of Object.values(s.stage03.deductions)) {
  if(r.policyVersion===3)continue
  const payment=s.stage01?.payments.find(p=>p._id===r.payment)
  if(!payment)continue
  if(payment.PY12==='成功') {
   if(!r.points||['已使用','已返还'].includes(r.state))r.matchedAt=payment.PY14||r.createdAt
  } else {
   const source=findSource(s,{source:'物业费',business:r.payment})
   r.submissionHistory={useRule:clone(r.useRule||null),earnRule:clone(r.earnRule||null),source:clone(source||null)}
   delete r.useRule;delete r.earnRule
   if(source)delete s.stage03.sources[source.key]
  }
  r.policyVersion=3
 }
}
export function settlePayment(s,p) {
 const r=s.stage03?.deductions[p._id];if(!r)return
 if(['失败','已关闭'].includes(p.PY12)&&r.state==='待支付')r.state='未使用'
 if(p.PY12==='成功'&&p.PY17==='成功'&&consumePayment(s,p)) {
  const reward=completeSource(s,{source:'物业费',business:p._id,completed:true,completedAt:p.PY18})
  r.reward=reward?.quantity||0;r.rewardLedger=reward?.ledgerId||''
 }
}
export function reversePayment(s,p,event) {
 const r=s.stage03.deductions[p._id];need(r && p.PY12==='成功'&&p.PY17==='成功'&&event.valid===true,'必须提供已支付核销的有效整笔冲正')
 if(r.reversal)return r
 need(event.id,'冲正业务号缺失');r.reversal={id:event.id,at:event.at||now()}
 if(r.state==='已使用') {r.state='已返还';r.returnedLedger=entry(s,r.member,'返还',r.points,'物业整笔退款退回已用积分',{source:'物业费',business:p._id,originalLedger:r.usedLedger,reversal:r.reversal,rule:r.useRule},{available:r.points,returned:r.points}).id}
 refundSource(s,{source:'物业费',business:p._id,refundId:event.id,status:'成功',amount:p.PY07})
 return r
}
export function migratePoints(s) {
 const d=s.stage03
 if(d.policyVersion===2)return
 const migration={id:'POINTS-POLICY-2',at:now(),accounts:[],deductions:[]}
 for(const a of Object.values(d.accounts))if(a.debt>0) {
  const before={available:a.available,debt:a.debt},amount=a.debt
  const rewards=d.rewards.filter(r=>r.member===a.member&&r.pendingRecovery>0)
  const row=entry(s,a.member,'余额衔接',-amount,'原退款未扣积分计入余额',{source:'历史余额',business:migration.id,rewardIds:rewards.map(r=>r.id),migration:clone(before)},{available:-amount,debt:-amount,recovered:amount})
  for(const reward of rewards){reward.legacyPendingRecovery=reward.pendingRecovery;reward.completedRecovery+=reward.pendingRecovery;reward.pendingRecovery=0}
  migration.accounts.push({member:a.member,before,ledgerId:row.id})
 }
 for(const r of Object.values(d.deductions))if(r.state==='已占用') {
  const p=s.stage01?.payments.find(p=>p._id===r.payment);need(p,'历史缴费记录缺失，无法衔接积分余额')
  const paid=p.PY12==='成功',type=paid?'使用':'余额衔接'
  const row=entry(s,r.member,type,paid?-r.points:r.points,paid?'历史付款已成功，确认积分使用':'历史未付预扣积分恢复',{source:'物业费',business:r.payment,deductionId:r.id,rule:r.useRule,migrationId:migration.id},paid?{held:-r.points,used:r.points}:{available:r.points,held:-r.points})
  r.legacyState=r.state;r.state=paid?'已使用':(['失败','已关闭'].includes(p.PY12)?'未使用':'待支付');r.policyVersion=2
  if(paid)r.usedLedger=row.id
  migration.deductions.push({id:r.id,paymentStatus:p.PY12,ledgerId:row.id})
 }
 for(const a of Object.values(d.accounts))need(a.held===0,'历史积分预扣与缴费记录不一致，请核查原记录')
 for(const r of Object.values(d.deductions)){if(['已释放','未占用'].includes(r.state)){r.legacyState=r.state;r.state='未使用'}r.policyVersion=2}
 for(const r of d.rules)for(const version of r.history||[])if(version.version!==r.version)version.enabled=false
 d.serviceCompletionBaseline=Object.fromEntries((s.service?.orders||[]).filter(o=>o['订单完成时间']).map(o=>[o._id,o['订单完成时间']]))
 d.migrations ||= [];d.migrations.push(migration);d.policyVersion=2
}
