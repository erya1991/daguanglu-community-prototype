import { actorFor, DomainError, inScope } from '../core.js'
export { DomainError }
export const clone = x => JSON.parse(JSON.stringify(x))
export const need = (ok, message) => { if (!ok) throw new DomainError(message) }
export const now = () => new Date().toISOString()
export const day = time => new Date(Date.parse(time) + 8 * 3600000).toISOString().slice(0, 10)
export const id = (s, prefix) => prefix + '-' + (++s.stage03.sequence)
export function actor(s, ctx, management = false) {
 const a = actorFor(s, ctx)
 need(management ? ctx.app === 'web' && ['platform','property'].includes(a.role) : (ctx.app === 'web' && ['platform','property'].includes(a.role)) || (ctx.app === 'resident' && a.role === 'resident'), '无权办理此业务')
 return a
}
export function platform(s, ctx) { const a=actor(s,ctx,true); need(a.role==='platform','仅平台管理员可维护积分规则或调整积分'); return a }
export function resident(s, ctx) { const a=actor(s,ctx); need(ctx.app==='resident' && a.role==='resident','请由居民本人办理'); return a }
export function communityVisible(s,a,community) {
 if (['platform','property'].includes(a.role)) return true // follows existing management scope
 return s.relations.some(r=>r._resident===a.resident && r['关系状态']==='有效' && (!r['有效结束日'] || r['有效结束日']>=day(now())) && s.houses.some(h=>h._id===r._house && (r._community===community || h['所属社区']===community)))
}
export const integer=(v,title,zero=false)=>{const n=Number(v);need(Number.isSafeInteger(n)&&n>=(zero?0:1),title+'须为'+(zero?'非负':'正')+'整数');return n}
export const money=n=>'¥'+(Number(n||0)/100).toFixed(2)


export function memberVisible(s,a,member) {
 const memberAccount=s.accounts.find(x=>x._id===member&&x._resident)
 if(!memberAccount)return false
 if(a.role==='resident')return member===a._id
 if(a.role==='platform')return true
 if(a.role!=='property')return false
 const original=s.accounts.find(x=>x._id===a._id)
 const scoped={...a,stage00FullScope:false,可查看社区:original['可查看社区']||[],可查看小区:original['可查看小区']||[],_orgs:original._orgs||[original['所属组织']]}
 return s.relations.some(r=>r._resident===memberAccount._resident&&r['关系状态']==='有效'&&(!r['有效结束日']||r['有效结束日']>=day(now()))&&s.houses.some(h=>h._id===r._house&&inScope(s,scoped,h)))
}
