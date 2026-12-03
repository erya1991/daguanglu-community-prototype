import { clone, need, now, id, platform } from './common.js'

// These paths dispatch to local prototype facts. They never perform HTTP requests.
export const SOURCE_CAPABILITIES = [
  { code: 'SIGNIN', legacy: '每日签到', name: '每日签到', business: '每日签到', apiPath: '/mock/points/signin', trigger: '同一居民当日首次有效签到', methods: ['fixed'] },
  { code: 'MALL', legacy: '商城消费', name: '商城消费', business: '商城商户子订单', apiPath: '/mock/points/mall', trigger: '商户子订单有效完成', methods: ['fixed', 'ratio'] },
  { code: 'SERVICE', legacy: '便民服务', name: '便民服务', business: '便民服务订单', apiPath: '/mock/points/service', trigger: '服务订单已完成且有效消费成立', methods: ['fixed', 'ratio'] },
  { code: 'PROPERTY', legacy: '物业费', name: '物业缴费', business: '物业缴费', apiPath: '/mock/points/property', trigger: '支付成功且账单核销成功', methods: ['fixed', 'ratio'] },
]
export function prepareSourceConfigs(s) {
  const d = s.stage03
  d.sourceConfigs ||= []
  for (const c of SOURCE_CAPABILITIES) {
    let row = d.sourceConfigs.find(r => r.code === c.code)
    if (!row) { row = { id: c.code, code: c.code, name: c.name, business: c.business, description: '', updatedAt: now() }; d.sourceConfigs.push(row) }
    if (row.integrationMode === undefined) row.integrationMode = 'query'
    if (row.apiPath === undefined) row.apiPath = c.apiPath
  }
  for (const row of d.sourceConfigs) if (row.integrationMode === undefined) row.integrationMode = 'query'
}
export function sourceCode(value) {
  const key = typeof value === 'object' ? value?.sourceCode || value?.source : value
  return SOURCE_CAPABILITIES.find(c => c.code === key || c.legacy === key)?.code || key || ''
}
export function sourceConfig(s, value) {
  const code = sourceCode(value), row = s.stage03.sourceConfigs?.find(r => r.code === code)
  if (!row) return null
  const original = SOURCE_CAPABILITIES.find(c => c.code === code)
  const route = SOURCE_CAPABILITIES.find(c => c.apiPath === row.apiPath)
  const configurationError = row.integrationMode !== 'query' ? '请选择接口查询方式' : !row.apiPath ? '请填写API接口地址' : !route ? 'API接口地址未匹配本地查询能力，请更新配置' : original && original.code !== route.code ? 'API接口与来源业务不匹配，请更新配置' : ''
  return { ...clone(row), id: code, code, kind: 'earn', integrationMode: row.integrationMode || 'query', apiPath: row.apiPath || '',
    sourceKind: configurationError ? '' : route.code, trigger: configurationError ? '' : route.trigger,
    methods: configurationError ? [] : [...route.methods], connected: !configurationError, configurationError }
}
export function sourceName(s, value) {
  return sourceConfig(s, value)?.name || (typeof value === 'object' ? value?.source || value?.sourceCode : value) || ''
}
export function sourceKey(value) {
  const code = sourceCode(value)
  return SOURCE_CAPABILITIES.find(c => c.code === code)?.legacy || code
}
export function saveSourceConfig(s, ctx, data) {
  const a = platform(s, ctx), old = data.id ? s.stage03.sourceConfigs.find(r => r.code === data.id) : null
  if (data.id) need(old && (!data.code || data.code === old.code), '来源编码创建后不可修改')
  else need(!data.code, '来源编码保存时自动生成，无需填写')
  need(String(data.name || '').trim(), '请填写来源名称')
  need(String(data.business || '').trim(), '请填写对应业务')
  need(data.integrationMode === 'query', '请选择接口查询方式')
  need(String(data.apiPath || '').trim(), '请填写API接口地址')
  need(!s.stage03.sourceConfigs.some(r => r.code !== old?.code && r.apiPath === String(data.apiPath).trim()), '该API接口已绑定其他积分来源')
  const code = old?.code || id(s, 'SOURCE')
  const row = { id: code, code, name: String(data.name).trim(), business: String(data.business).trim(), integrationMode: 'query', apiPath: String(data.apiPath).trim(),
    description: String(data.description || '').trim(), updatedAt: now(), operator: a.name }
  if (old) Object.assign(old, row)
  else s.stage03.sourceConfigs.push(row)
  return sourceConfig(s, code)
}

export function sourceForKind(s, kind) {
  return s.stage03.sourceConfigs.map(r => sourceConfig(s, r.code)).find(r => r.connected && r.sourceKind === kind) || null
}
