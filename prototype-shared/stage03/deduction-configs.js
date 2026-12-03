import { clone, need, now, id, platform } from './common.js'

// Local capability identifiers only; these paths never perform HTTP requests.
export const DEDUCTION_CAPABILITIES = [{code:'PROPERTY',apiPath:'/mock/points/deductions/property'}]
export function prepareDeductionConfigs(s) {
  const d=s.stage03
  d.deductionConfigs ||= []
  if(!d.deductionConfigs.some(r=>r.code==='PROPERTY'))d.deductionConfigs.push({id:'PROPERTY',code:'PROPERTY',name:'物业费',business:'物业缴费',description:'',updatedAt:now()})
  const property=d.deductionConfigs.find(r=>r.code==='PROPERTY')
  if(property.apiPath===undefined)property.apiPath=DEDUCTION_CAPABILITIES[0].apiPath
}
export function deductionCode(value) {
  const key=typeof value==='object'?value?.sourceCode||value?.source:value
  return key==='物业费'?'PROPERTY':key||''
}
export function deductionConfig(s,value) {
  const code=deductionCode(value),row=s.stage03.deductionConfigs?.find(r=>r.code===code)
  if(!row)return null
  const route=DEDUCTION_CAPABILITIES.find(c=>c.apiPath===row.apiPath)
  const configurationError=!row.apiPath?'请填写API接口地址':!route?'API接口地址未匹配本地抵扣能力，请更新配置':route.code!==code?'API接口与抵扣业务不匹配，请更新配置':''
  return {...clone(row),id:code,code,kind:'use',integrationMode:'local',apiPath:row.apiPath||'',paymentEnabled:!configurationError,configurationError}
}
export function saveDeductionConfig(s,ctx,data) {
  const a=platform(s,ctx),old=data.id?s.stage03.deductionConfigs.find(r=>r.code===data.id):null
  if(data.id)need(old&&(!data.code||data.code===old.code),'业务编码创建后不可修改')
  else need(!data.code,'业务编码保存时自动生成，无需填写')
  need(String(data.name||'').trim(),'请填写抵扣业务名称')
  need(String(data.business||'').trim(),'请填写对应业务')
  const apiPath=String(data.apiPath||'').trim()
  need(apiPath,'请填写API接口地址')
  need(/^\/[A-Za-z0-9][A-Za-z0-9/_-]*$/.test(apiPath),'API接口地址须为本地接口路径')
  need(!s.stage03.deductionConfigs.some(r=>r.code!==old?.code&&r.apiPath===apiPath),'该API接口已绑定其他抵扣业务')
  const code=old?.code||id(s,'USE')
  const row={id:code,code,name:String(data.name).trim(),business:String(data.business).trim(),apiPath,description:String(data.description||'').trim(),updatedAt:now(),operator:a.name}
  if(old)Object.assign(old,row);else s.stage03.deductionConfigs.push(row)
  return deductionConfig(s,code)
}
