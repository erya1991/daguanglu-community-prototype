import * as stage03 from './stage03/index.js'
import * as serviceDomain from './service/index.js'
import * as stage01 from './stage01/index.js'
import { attachmentIsReferenced } from './stage01/upgrade.js'
import { upgradeProductState } from './r3-product.js'
import { seed as seedStage01 } from './stage01/seed.js'
import { roleInApp, DomainError } from './core.js'
import { upgradeState, upgradeIdentity, defaultIdentity, ordinaryAccounts, R1_SCHEMA } from './r1-migration.js'
// WeChat-only local storage; no browser module or browser global is imported here.
import {
  createSeed,
  execute,
  query,
  record,
  dashboard,
  actorFor,
  historyFor,
  optionsFor,
  display,
  fileVersions,
  scopeOptions,
  communitySummary,
  statistics,
  authorizeAttachment,
} from './core.js'
export function createUniAdapter(app) {
  const key = 'dgl-community-prototype-stage00:' + app,
    defaults = defaultIdentity,
    identityKey = key + ':identity'
  let context = uni.getStorageSync(identityKey) || { app, account: defaults[app], role: '' },
    listeners = [],
    queue = Promise.resolve()
  context = upgradeIdentity(context, app)
  const read = () => { const stored = uni.getStorageSync(key); const s = stored || createSeed(); upgradeState(s); upgradeProductState(s); stage01.prepare(s, stored ? "" : "stage01-wechat"); seedStage01(s); const serviceChanged = serviceDomain.prepare(s, "stage02-wechat"); stage03.prepare(s,"stage03-wechat"); if (serviceChanged && stored) uni.setStorageSync(key, s); return s },
    save = (s) => uni.setStorageSync(key, s)
  let cleanupPromise
  async function ensureStage01Cleanup() {
    if (cleanupPromise) return cleanupPromise
    cleanupPromise = (async () => {
      let s = read()
      if (!s.stage01?.pendingAttachmentCleanup?.length) return
      // Persist the cleanup queue before removing any native file, so failures can be retried.
      save(s)
      for (const item of [...s.stage01.pendingAttachmentCleanup]) {
        s = read()
        if (!attachmentIsReferenced(s, item.id)) {
          const sharedPath = item.path && Object.entries(s.attachments || {}).some(([id, meta]) => id !== item.id && meta?.path === item.path)
          if (item.path && !sharedPath) {
            if (typeof uni.removeSavedFile !== 'function') throw Error('旧工单图片尚未清理，请重试')
            await new Promise((resolve, reject) => uni.removeSavedFile({filePath:item.path,success:resolve,fail:e=>/no such file|not exist|enoent|不存在/i.test(e?.errMsg || '') ? resolve() : reject(new Error('旧工单图片清理失败，请重试'))}))
          }
          delete s.attachments[item.id]
        }
        s.stage01.pendingAttachmentCleanup = s.stage01.pendingAttachmentCleanup.filter(p => p.id !== item.id)
        save(s)
      }
    })()
    try { return await cleanupPromise } finally { cleanupPromise = null }
  }
  const notify = () => listeners.forEach((f) => f())
  const api = {
    app,
    session: '微信本端样例',
    context: () => ({ ...context }),
    onChange(f) {
      listeners.push(f)
      return () => (listeners = listeners.filter((x) => x !== f))
    },
    async start() {
      save(read())
      await ensureStage01Cleanup()
      uni.setStorageSync(identityKey, context)
      return api.info()
    },
    async info() {
      await ensureStage01Cleanup()
      const s = read()
      return {
        session: api.session,
        version: s.version,
        generation: s.generation,
        ...dashboard(s, context),
        accounts: ordinaryAccounts(s, app)
          .map((a) => ({
            id: a._id,
            name: a['人员姓名'],
            roles: a['授权角色']
              .filter((r) => roleInApp(app, r))
              .map((r) => ({
                id: r,
                name: s.roles.find((x) => x._id === r)?.['角色名称'],
              })),
          })),
      }
    },
    async identity(account, role) {
      const next = { app, account, role, identityVersion: R1_SCHEMA }
      actorFor(read(), next)
      context = next
      uni.setStorageSync(identityKey, next)
      notify()
      return api.info()
    },
    async scopes() {
      return scopeOptions(read(), context)
    },
    async scope(community, estate) {
      const opts = scopeOptions(read(), {...context, community})
      if (community && !opts.communities.some((c) => c.value === community)) throw Error('上下文不能扩大授权')
      if (estate && !opts.estates.some((e) => e.value === estate)) throw Error('上下文不能扩大授权')
      context = { ...context, community, estate }
      uni.setStorageSync(identityKey, context)
      notify()
    },
    async query(t, f) {
      return query(read(), context, t, f)
    },
    async record(t, id) {
      return record(read(), context, t, id)
    },
    async history(t, id) {
      return historyFor(read(), context, t, id)
    },
    async options(t, f, d) {
      return optionsFor(read(), context, t, f, d)
    },
    async label(t, k, v) {
      return display(read(), t, k, v)
    },
    async summary(id) {
      return communitySummary(read(), context, id)
    },
    async statistics(filters) { return statistics(read(), context, filters) },
    async labels(t, rows) {
      const s = read()
      return rows.map((r) => ({
        ...r,
        _labels: Object.fromEntries(
          Object.entries(r)
            .filter(([k]) => !k.startsWith('_'))
            .map(([k, v]) => [k, display(s, t, k, v)]),
        ),
      }))
    },
    command(c, p = {}) {
      const pending = queue.then(() => {
        const s = read(),
          result = execute(s, context, c, p)
        save(s)
        notify()
        return result
      })
      queue = pending.catch(() => {})
      return pending
    },
    async draft(k, data) {
      const s = read(),
        id = context.account + ':' + k
      s.drafts = s.drafts || {}
      if (data === undefined) return s.drafts[id] || null
      if (data === null) delete s.drafts[id]
      else s.drafts[id] = JSON.parse(JSON.stringify(data))
      save(s)
      return data
    },
    async reset() {
      const s = createSeed()
      s.generation = (read().generation || 0) + 1
      save(s)
      notify()
    },
    async sample(name) {
      const s = createSeed()
      if (name === 'approved') {
        const context = { app: 'resident', account: 'resident-a', role: 'resident' }
        const r = execute(s, context, 'apply', {
          data: {
            _house: 'H-A',
            申请类型: '绑定',
            申请关系类型: '业主',
            申请说明: '预置样例切换，不是跨App同步',
          },
        })
        execute(s, { app: 'web', account: 'audit', role: 'reviewer' }, 'review', {
          id: r.id,
          decision: '通过',
          对外审核说明: '预置已通过样例',
        })
      }
      save(s)
      notify()
    },
    async upload(file, { fail = false } = {}) {
      if (fail) throw Error('附件上传失败，请重试')
      if (file.size > 10 * 1024 * 1024) throw Error('文件不能超过10 MiB')
      const stored = await new Promise((res, rej) =>
        uni.saveFile({ tempFilePath: file.path, success: res, fail: rej }),
      )
      const id = 'local-' + Date.now(),
        s = read()
      s.attachments[id] = {
        name: file.name || '本地样例.png',
        size: file.size || 0,
        path: stored.savedFilePath,
        owner: context.account,
      }
      save(s)
      return { id, ...s.attachments[id] }
    },
    async versions(id) {
      return fileVersions(read(), context, id)
    },
    async ownedAttachment(id) {
      const state=read(),m=state.attachments[id]
      if (!m || m.owner !== context.account) throw Error('无权读取本地附件')
      if(m.stage02)serviceDomain.attachmentId(state,context,{attachmentId:id})
        if(m.stage03)stage03.attachmentId(state,context,{attachmentId:id})
      return m
    },
    async attachment(p) {
      const s = read(),
        id = authorizeAttachment(s, context, p)
      if(s.attachments[id]?.stage02)serviceDomain.attachmentId(s,context,{attachmentId:id})
        if(s.attachments[id]?.stage03)stage03.attachmentId(s,context,{attachmentId:id})
      return s.attachments[id]
    },
  }
  const stage01Write = (fn, signal = true) => { const pending = queue.then(async () => { await ensureStage01Cleanup(); const s = read(), value = fn(s); save(s); if(signal)notify(); return value }); queue = pending.catch(() => {}); return pending }
  api.stage01 = {
    query: async (table, filters) => { await ensureStage01Cleanup(); return stage01.query(read(), context, table, filters) },
    record: async (table, id) => { await ensureStage01Cleanup(); return stage01.record(read(), context, table, id) },
    options: async () => { await ensureStage01Cleanup(); return stage01.options(read(), context) },
    overview: async () => stage01.overview(read(), context),
    importPreview: async p => stage01.importPreview(read(), context, p),
    command: (name, p = {}) => stage01Write(s => stage01.command(s, context, name, p)),
    auxiliary: (name, p = {}) => stage01Write(s => stage01.auxiliary(s, context, name, p)),
    reset: () => stage01Write(s => { stage01.reset(s, context); seedStage01(s) }),
    async upload(file, options = {}) { const r = await api.upload(file, options); await stage01Write(s => { Object.assign(s.attachments[r.id], {stage01:true, uploadedAt:new Date().toISOString(), uploader:stage01.options(s, context).actor.name, status:'成功'}) }); return r },
    async attachment(p) { const s = read(), id = stage01.attachmentId(s, context, p); return s.attachments[id] },
    async accounts() { return [{id:'property-colleague',name:'陈晓',roles:[{id:'property',name:'物业管理员'}]}] },
  }

  api.service = {
    preflight: async data => serviceDomain.preflight(read(), context, data),
    query: async (table, filters) => serviceDomain.query(read(), context, table, filters),
    record: async (table, id) => serviceDomain.record(read(), context, table, id),
    options: async () => serviceDomain.options(read(), context),
    overview: async filters => serviceDomain.overview(read(), context, filters),
    command: (name, p = {}) => stage01Write(s => {const r=serviceDomain.command(s,context,name,p);stage03.bridgeService(s,context);return r}),
    auxiliary: (name, p = {}) => stage01Write(s => serviceDomain.auxiliary(s, context, name, p)),
    async reset() {
      const files=Object.values(read().attachments).filter(f => f.stage02 && f.path).map(f=>f.path)
      await stage01Write(s => serviceDomain.reset(s, context),false)
      try { if(typeof uni.removeSavedFile==='function') for(const filePath of files) await new Promise((resolve,reject)=>uni.removeSavedFile({filePath,success:resolve,fail:()=>reject(new Error('服务数据已复位，部分本端附件清理失败，请重试本端文件清理'))})) }
      finally { notify() }
    },
    draft: async (key, data) => api.draft('service:' + key, data),
    async upload(file, options = {}) {
      await api.service.options()
      if ((read().service?.outcomes?.upload) === "failure") throw new DomainError("上传失败，已保留所选文件与其他输入")
      const r=await api.upload(file,options)
      await stage01Write(s => Object.assign(s.attachments[r.id], {stage02:true, uploadedAt:new Date().toISOString(), uploader:serviceDomain.options(s,context).actor.name, status:'成功', table:options.table || '', recordId:options.id || options.recordId || '', visibility:options.visibility || '业务可见', description:options.description || '', order:options.order || 0}))
      return {...r,stage02:true,status:'成功'}
    },
    async attachment(p) {
      const state=read(),id=serviceDomain.attachmentId(state,context,p),meta=state.attachments[id]
      if(meta.path)return {...meta,id}
      if(!meta.base64 && !meta.text)throw new Error('本端附件已失效，请重新选择')
      const filesystem=uni.getFileSystemManager(), extension=(meta.name.match(/\.([a-z0-9]+)$/i)||[])[1]||'txt'
      const filePath=uni.env.USER_DATA_PATH+'/stage02-'+String(id).replace(/[^a-zA-Z0-9_-]/g,'')+'.'+extension
      await new Promise((resolve,reject)=>filesystem.writeFile({filePath,data:meta.base64||meta.text,encoding:meta.base64?'base64':'utf8',success:resolve,fail:()=>reject(new Error('本端演示附件保存失败，请重试'))}))
      await stage01Write(s=>{if(s.attachments[id]?.stage02)s.attachments[id].path=filePath},false)
      return {...meta,id,path:filePath}
    },
    accounts: async () => serviceDomain.accounts(read(), context),
  }
  api.stage03 = {
 options: async()=>stage03.options(read(),context), query: async(t,f)=>stage03.query(read(),context,t,f),
 record: async(t,id)=>stage03.record(read(),context,t,id), quote: async p=>stage03.propertyQuote(read(),context,p), preview: async p=>stage03.preview(read(),context,p),
 command: (n,p={})=>stage01Write(s=>stage03.command(s,context,n,p)),
 async upload(file) {
 const o=await api.stage03.options();if(!['platform','property'].includes(o.actor.role))throw new DomainError('无权上传活动图片')
 const r=await api.upload(file);await stage01Write(s=>Object.assign(s.attachments[r.id],{stage03:true,status:'成功',type:file.type||'image/jpeg'}));return r
 },
 async attachment(p) {const s=read(),m=s.attachments[stage03.attachmentId(s,context,p)];if(!m.path&&!m.asset)throw new DomainError('图片已失效，请重新上传');return {...m,path:m.path||m.asset}}
 }
 return api
}
