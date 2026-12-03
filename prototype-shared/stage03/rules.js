import { clone, need, now, id, integer, platform } from './common.js'
import { sourceConfig, sourceCode, sourceKey } from './source-configs.js'
import { deductionConfig, deductionCode } from './deduction-configs.js'

export function validateRule(s, data, requireName = true) {
  const r = clone(Object.fromEntries(['name','kind','source','sourceCode','enabled','method','fixed','unit','points','minimumAmount','cap','exchangePoints','exchangeValue','percent','minimumPoints','amountCap','note'].filter(k => data[k] !== undefined).map(k => [k, data[k]])))
  if (requireName) need(r.name?.trim(), '请填写规则名称')
  r.scope = 'global'
  need(['earn', 'use'].includes(r.kind), '规则类型无效')
  if (r.kind === 'earn') {
    const config = sourceConfig(s, r)
    need(config?.connected, config?.configurationError || '来源没有有效的查询配置')
    r.sourceCode = config.code
    r.sourceKind = config.sourceKind
    r.source = sourceKey(config.code)
    need(config.methods.includes(r.method), '该来源不支持所选计算方式')
    if (r.method === 'fixed') r.fixed = integer(r.fixed, '固定奖励积分')
    else { r.unit = integer(r.unit, '消费金额分'); r.points = integer(r.points, '对应奖励积分') }
    r.minimumAmount = r.minimumAmount ? integer(r.minimumAmount, '最低消费金额') : 0
    r.cap = r.cap ? integer(r.cap, '最大奖励积分') : 0
  } else {
    const config = deductionConfig(s, r)
    need(config, '请先在积分业务配置中登记抵扣业务')
    r.sourceCode = config.code
    r.source = config.code === 'PROPERTY' ? '物业费' : config.name
    r.exchangePoints = integer(r.exchangePoints, '兑换积分'); r.exchangeValue = integer(r.exchangeValue, '兑换金额分')
    need(Number.isFinite(Number(r.percent)) && r.percent > 0 && r.percent < 100, '抵扣比例须大于0且小于100%')
    r.percent = Number(r.percent); r.minimumPoints = r.minimumPoints ? integer(r.minimumPoints, '最低使用积分') : 0
    r.amountCap = r.amountCap ? integer(r.amountCap, '抵扣金额上限') : 0
    need(!r.amountCap || r.minimumPoints * r.exchangeValue / r.exchangePoints <= r.amountCap, '最低使用积分不能超过金额上限')
  }
  r.enabled = !!r.enabled
  return r
}
export function saveRule(s, ctx, data) {
  const a = platform(s, ctx), old = s.stage03.rules.find(r => r.id === data.id), r = validateRule(s, data)
  if (old?.everEnabled) need(ruleCode(old) === ruleCode(r) && old.kind === r.kind, '已启用规则不能变更业务来源')
  if (old?.enabled) need(r.note?.trim(), '变更生效规则须填写版本说明')
  if (r.enabled && r.kind === 'use') { const config=deductionConfig(s,r); need(config?.paymentEnabled,config?.configurationError || '抵扣业务尚未接入') }
  if (r.enabled) need(!s.stage03.rules.some(x => x.id !== old?.id && x.kind === r.kind && ruleCode(x) === ruleCode(r) && x.enabled), '同类业务仅允许一条启用规则')
  r.id = old?.id || id(s, 'RULE'); r.version = (old?.version || 0) + 1; r.everEnabled = !!(old?.everEnabled || r.enabled)
  r.updatedAt = now(); r.operator = a.name; r.effectiveAt = r.enabled ? r.updatedAt : ''; r.disabledAt = r.enabled ? '' : r.updatedAt
  const history = clone(old?.history || [])
  for (const version of history) { if (version.enabled && !version.disabledAt) version.disabledAt = r.updatedAt; version.enabled = false }
  r.history = [...history, { ...clone(r), history: undefined }]
  if (old) Object.assign(old, r); else s.stage03.rules.push(r)
  return r
}

export function toggleRule(s, ctx, data) {
  const a = platform(s, ctx), r = s.stage03.rules.find(row => row.id === data.id)
  need(r, '规则不存在')
  const enabled = typeof data.enabled === 'boolean' ? data.enabled : !r.enabled
  if (enabled) {
    validateRule(s, r)
    if(r.kind==='use'){const config=deductionConfig(s,r);need(config?.paymentEnabled,config?.configurationError || '抵扣业务尚未接入')}
    need(!s.stage03.rules.some(other => other.id !== r.id && other.kind === r.kind && ruleCode(other) === ruleCode(r) && other.enabled), '同类业务仅允许一条启用规则')
  }
  if (enabled === r.enabled) return r
  Object.assign(r, { enabled, everEnabled: r.everEnabled || enabled, updatedAt: now(), operator: a.name })
  if (enabled) { r.effectiveAt = r.updatedAt; r.disabledAt = '' } else r.disabledAt = r.updatedAt
  const current = r.history.find(version => version.version === r.version)
  if (current) Object.assign(current, { enabled, effectiveAt: r.effectiveAt, disabledAt: r.disabledAt, updatedAt: r.updatedAt, operator: r.operator })
  return r
}

export const ruleCode = r => r.kind === 'use' ? deductionCode(r) : sourceCode(r)

// Preserve current rules and all locked snapshots while changing future matching to one community-wide scope.
export function migrateRuleScope(s) {
  const d=s.stage03
  if(d.ruleScopeVersion===1)return
  const at=now(),defaultCommunity=s.communities.some(c=>c._id==='C-A')?'C-A':s.communities[0]?._id
  const changes=d.rules.map(r=>({id:r.id,community:r.community,enabled:r.enabled,disabledAt:r.disabledAt}))
  const groups=new Map()
  for(const r of d.rules) {
    const key=r.kind+':'+ruleCode(r)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(r)
  }
  for(const rows of groups.values()) {
    const enabled=rows.filter(r=>r.enabled)
    const winner=enabled.find(r=>r.community===defaultCommunity)||enabled[0]
    for(const r of rows) {
      const registered=r.kind!=='use'||!!deductionConfig(s,r)
      if(!registered)r.legacyOnly=true
      if(r.enabled&&(!registered||r!==winner)){r.enabled=false;r.disabledAt=at}
      if(r.community!==undefined){r.legacyCommunity=r.community;delete r.community}
      r.scope='global'
      const current=r.history?.find(v=>v.version===r.version)
      if(current&&current.enabled!==r.enabled){current.enabled=r.enabled;current.disabledAt=r.disabledAt}
    }
  }
  d.migrations ||= []
  d.migrations.push({id:'RULE-SCOPE-GLOBAL-1',at,defaultCommunity,previousRules:changes})
  d.ruleScopeVersion=1
}
