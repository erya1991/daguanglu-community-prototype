export function timeText(value) { if(!value||!Number.isFinite(Date.parse(value)))return value||'—';return new Date(Date.parse(value)+8*3600000).toISOString().slice(0,16).replace('T',' ') }
export function ruleSummary(r) {
 if(!r)return '未配置'
 if(r.kind==='use')return r.exchangePoints+'积分抵'+(r.exchangeValue/100).toFixed(2)+'元，'+(r.minimumPoints?'最低使用'+r.minimumPoints+'积分，':'')+'每笔最多抵扣'+r.percent+'%'+(r.amountCap?'，最高'+(r.amountCap/100).toFixed(2)+'元':'')
 const main=r.method==='fixed'?'每次获得'+r.fixed+'积分':'每消费'+(r.unit/100).toFixed(2)+'元奖励'+r.points+'积分（最终向下取整）'
 if(r.sourceKind==='SIGNIN'||r.sourceCode==='SIGNIN'||r.source==='每日签到')return '每日首次签到获得'+r.fixed+'积分'
 return main+(r.minimumAmount?'，有效消费满'+(r.minimumAmount/100).toFixed(2)+'元可获得':'')+(r.cap?'，单笔最多'+r.cap+'积分':'')
}
export const labels={id:'记录编号',member:'Member账号',source:'来源业务',business:'关联业务编号',trade:'原Trade编号',type:'变动类型',quantity:'变动积分',reason:'变化说明',at:'发生时间',available:'变更后可用积分',held:'变更后占用积分',debt:'变更后待扣回',availableChange:'可用积分变化',heldChange:'占用变化积分',debtChange:'待扣回变化积分',rewardId:'原奖励记录号',originalLedger:'关联原积分流水',refundId:'原退款业务号',deductionId:'积分抵扣记录号',operator:'操作人',amount:'业务金额基数',originalAmount:'原有效消费金额',cumulativeRefund:'累计成功退款金额',remainingAmount:'退款后有效消费金额',originalReward:'原发放积分',retain:'重算应保留积分',beforeCompleted:'此前累计已完成扣回',beforePending:'此前仍待扣回积分',additional:'本次应扣回积分',immediate:'本次从可用扣回',pending:'本次增加待扣回',newReward:'新奖励记录号',completedAt:'业务完成时间',signDate:'签到日期',payment:'缴费请求编号',bill:'物业账单编号',points:'使用积分',discount:'积分抵扣价值',cash:'微信应付金额',state:'积分处理状态',reward:'缴费奖励积分',usedLedger:'积分使用流水编号',rewardLedger:'奖励流水编号',returnedLedger:'积分返还流水编号',createdAt:'创建时间',completedRecovery:'累计已完成扣回',pendingRecovery:'仍待扣回积分',ledgerId:'获取流水编号',offset:'抵销待扣回积分',added:'新增可用积分',updatedAt:'最近变更时间',exception:'异常说明',lockedAt:'规则锁定时间',completed:'有效完成',residentConfirmed:'居民确认事实',refunded:'累计成功退款',theoretical:'理论奖励积分',confirmed:'本次确认发放积分',rewardState:'发放状态',refundAt:'退款成功时间',recoveryAt:'扣回处理时间',recoveryState:'扣回处理结果',returnExpected:'应返还已用积分',returnActual:'本次实际返还积分'}
export function ledgerCategory(r) {
 if(['获取'].includes(r.type))return '获取'
 if(['使用','返还','占用','释放'].includes(r.type))return '使用'
 if(['扣回','待扣回抵销'].includes(r.type))return '扣回'
 return '人工调整'
}
export function ledgerTypeDisplay(r) { return ({返还:'退回已用积分',占用:'历史缴费预扣',释放:'历史缴费恢复',待扣回抵销:'历史退款扣分'})[r.type]||r.type }
const detailKeys=['type','quantity','at','available','sourceName','business','reason','operator']
export function details(r) {
 const result=detailKeys.filter(k=>r?.[k]!==undefined&&r[k]!==null&&r[k]!=='').map(key=>({key,label:key==='sourceName'?'积分来源':labels[key],value:key==='type'?ledgerTypeDisplay(r):key==='at'?timeText(r[key]):String(r[key])}))
 if(r?.rule)result.push({key:'rule',label:'适用规则',value:(r.rule.name||'积分规则')+' · V'+r.rule.version})
 return result
}
