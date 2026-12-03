import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from '../.runtime/stage00/tools/qa/node_modules/playwright/index.mjs'

// Integration-only checks supplement the frozen Stage02/Stage03 suites in isolated sessions.
const root=path.resolve(import.meta.dirname,'..')
const base=process.env.STAGE03_URL || JSON.parse(fs.readFileSync(path.join(root,'.runtime/stage03/preview.json'))).url
const preview=await (await fetch(base+'/_preview.json')).json()
assert.equal(preview.root,root,'预览必须属于当前集成工作区')
const run='INTEGRATION-PUBLIC-'+new Date().toISOString().replace(/[:.]/g,'-')
const out=path.join(root,'.runtime/stage03',run)
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.platform==='darwin'?'chrome':'msedge',headless:true})
const context=await browser.newContext({viewport:{width:1366,height:768}})
context.setDefaultTimeout(10000)
const page=await context.newPage(),results=[],errors=[],blocked=[]
page.on('pageerror',e=>errors.push({url:page.url(),message:e.message}))
await context.route('**/*',r=>{const u=r.request().url();if(u.startsWith(base+'/')||/^(blob:|data:)/.test(u))return r.continue();blocked.push(u);return r.abort()})
const url=(app,route,group)=>base+'/'+app+'/?session=stage03-'+run+'-'+group+'#/'+route
async function go(app,route,group){await page.goto(url(app,route,group));await page.reload({waitUntil:'networkidle'});await page.locator(app==='web'?'.single-page-con':'uni-page-body').last().waitFor()}
async function call(app,account,method,args=[],baseApi=false){return page.evaluate(async({app,account,method,args,baseApi})=>{const{createBrowserAdapter}=await import('/_shared/storage-h5.js');const a=createBrowserAdapter(app);await a.start();if(account)await a.identity(account);return (baseApi?a:a.service)[method](...args)},{app,account,method,args,baseApi})}
async function step(id,fn){try{const details=await fn();results.push({id,status:'PASS',details});console.log('PASS',id)}catch(e){results.push({id,status:'FAIL',error:e.stack});console.error('FAIL',id,e.message)}await page.screenshot({path:path.join(out,id+'.png'),fullPage:true})}
async function access(actor,kind,params){return page.evaluate(async({actor,kind,params})=>{try{const{createBrowserAdapter}=await import('/_shared/storage-h5.js');const a=createBrowserAdapter(actor.app);await a.start();await a.identity(actor.account);const f=kind==='service'?await a.service.attachment(params):kind==='owned'?await a.ownedAttachment(params.id):await a.attachment(params);return{allowed:true,name:f.name,bytes:f.blob?.size||0}}catch(e){return{allowed:false,message:e.message}}},{actor,kind,params})}
try{
await step('web-direct-routes-and-highlighting',async()=>{
 const routes=[['spaces','社区房屋档案'],['service/orders','服务订单'],['service/funds','服务订单'],['service/aftersales','服务售后'],['community/activities','活动管理'],['points/sources','积分业务配置'],['points/rules','积分规则'],['points/accounts','积分账户']]
 await go('web','dashboard','routes');await call('web','platform-admin','start',[],true)
 for(const[route,label]of routes){await go('web',route,'routes');await page.locator('.sidebar-menu-con .ivu-menu-item.ivu-menu-item-active').filter({hasText:label}).waitFor();assert.equal(await page.locator('.sidebar-menu-con .ivu-menu-item.ivu-menu-item-active').last().innerText(),label);assert.ok(await page.locator('.sidebar-menu-con .ivu-menu-item.ivu-menu-item-active').isVisible());assert.ok(!(await page.locator('.single-page-con').innerText()).includes('无权访问'))}
 await call('web','property-admin','start',[],true);await page.reload();await go('web','points/accounts','routes');await page.locator('.header-right').getByText('物业管理员 · 物业管理员',{exact:true}).waitFor()
 assert.equal(await page.locator('.sidebar-menu-con').getByText('积分业务配置',{exact:true}).count(),0)
 assert.equal(await page.locator('.sidebar-menu-con').getByText('积分规则',{exact:true}).count(),0)
 await page.locator('.sidebar-menu-con .ivu-menu-item.ivu-menu-item-active').filter({hasText:'积分账户'}).waitFor()
 for(const route of ['points/sources','points/rules']){await go('web',route,'routes');await page.locator('.single-page-con').getByText(/无权|权限|仅平台管理员/).first().waitFor();assert.match(await page.locator('.single-page-con').innerText(),/无权|权限|仅平台管理员/)}
 await go('web','community/activities','routes');await page.locator('.sidebar-menu-con .ivu-menu-item.ivu-menu-item-active').filter({hasText:'活动管理'}).waitFor()
 return{routes:routes.map(r=>r[0]),propertyActivitiesAndAccounts:true,propertyConfigurationDenied:true}
})
await step('resident-and-merchant-portal-navigation',async()=>{
 await page.setViewportSize({width:390,height:844});await go('resident','pages/home/index','portal')
 const scopes=await call('resident','resident-a','scopes',[],true);await page.locator('.location').getByText(scopes.spaceRootName,{exact:true}).waitFor()
 await page.locator('[data-module="activities"]').click();await page.waitForURL(u=>u.hash.startsWith('#/pages/stage03/activities'))
 await go('resident','pages/service/index','portal');await page.locator('[data-module="resident-aftersales"]').click();await page.waitForURL(u=>u.hash.startsWith('#/pages/service/aftersales'))
 await go('resident','pages/profile/index','portal');await page.locator('[data-module="points"]').waitFor();assert.equal(await page.locator('[data-module="points"]').count(),1);await page.locator('[data-module="points"]').click();await page.waitForURL(u=>u.hash.startsWith('#/pages/stage03/points'))
 await go('merchant','pages/workbench/index','portal');await page.locator('.metrics uni-button').filter({hasText:'售后待办'}).click();await page.waitForURL(u=>u.hash.startsWith('#/pages/service/aftersales'))
 let section=JSON.parse(decodeURIComponent(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('section')));assert.equal(section.pendingForMerchant,true)
 await go('merchant','pages/workbench/index','portal');await page.locator('.metrics uni-button').filter({hasText:'期间支付成功金额'}).click();await page.waitForURL(u=>u.hash.startsWith('#/pages/service/funds'))
 section=JSON.parse(decodeURIComponent(new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('section')));assert.equal(section.groupBy,'order');assert.ok(!Object.hasOwn(section,'metric'))
 return{spaceRootName:scopes.spaceRootName,resident:['activities','aftersales','points'],merchantPending:true,merchantFunds:section}
})
await step('qualification-review-context',async()=>{
 await page.setViewportSize({width:1366,height:768});await go('web','service/qualifications','review')
 await call('web','platform-admin','auxiliary',['scenario',{name:'S02-QUAL'}]);const draft=await call('merchant','service-merchant-a','record',['qualifications','Q-A']);await call('merchant','service-merchant-a','command',['qualification.submit',{id:draft._id,revision:draft._rev,operationId:run+'-qualification-submit',data:{}}]);await page.reload()
 const rows=await call('web','platform-admin','query',['qualifications']);const target=rows.find(r=>(r._actions||[]).some(a=>a.name==='qualification.review'));assert.ok(target,'存在可审核申请')
 const row=page.locator('[data-record="'+target._id+'"]');await row.locator('[data-action="qualification.review"]').click()
 const panel=page.locator('.service-action-drawer:visible .action-review-panel');await panel.waitFor()
 for(const title of ['基本信息','申请材料','审核处理'])assert.equal(await panel.getByRole('heading',{name:title,exact:true}).count(),1)
 assert.ok((await panel.innerText()).length>80,'审核上下文应包含申请对象及已提交资料')
 const result={id:target._id,sections:['基本信息','申请材料','审核处理']}
 await page.locator('.service-action-drawer:visible').getByRole('button',{name:'返回',exact:true}).click()
 return result
})
await step('shared-attachment-authority',async()=>{
 await go('web','service/aftersales','files');await call('web','property-admin','auxiliary',['scenario',{name:'S02-RULING'}])
 const sale=(await call('web','property-admin','query',['aftersales',{}])).find(r=>(r._actions||[]).some(a=>a.name==='aftersale.ruling'));assert.ok(sale)
 const uploaded=await page.evaluate(async()=>{const{createBrowserAdapter}=await import('/_shared/storage-h5.js');const a=createBrowserAdapter('web');await a.start();await a.identity('property-admin');const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));return a.service.upload(new File([bytes],'集成权限依据.png',{type:'image/png'}),{visibility:'业务可见'})})
 const options=await call('web','property-admin','options')
 await call('web','property-admin','command',['aftersale.ruling',{id:sale._id,revision:sale._rev,operationId:run+'-ruling',data:{裁定结果:'不予退款',裁定后业务处理:'保留原状态',裁定说明:'独立集成会话附件权限验证',裁定作出人:'虚构线下裁定人',裁定作出时间:options.clock,裁定依据附件:[{id:uploaded.id,图片说明:'授权Web内部依据',显示顺序:1}]}}])
 const attempts=[]
 for(const actor of [{app:'resident',account:'resident-a'},{app:'merchant',account:'merchant'},{app:'staff',account:'property-admin'},{app:'web',account:'service-web-limited'}])for(const[kind,params]of [
 ['service',{table:'aftersales',id:sale._id,attachmentId:uploaded.id}],['service',{table:'aftersales',id:sale._id,attachmentId:uploaded.id,field:'问题证据'}],['service',{attachmentId:uploaded.id}],['owned',{id:uploaded.id}],['base',{table:'aftersales',id:sale._id,blob:uploaded.id,attachmentId:uploaded.id,field:'问题证据'}]]){const result=await access(actor,kind,params);assert.equal(result.allowed,false,actor.app+' / '+kind+' 必须拒绝');attempts.push({app:actor.app,kind,...result})}
 const authorized=await access({app:'web',account:'property-admin'},'service',{table:'aftersales',id:sale._id,attachmentId:uploaded.id});assert.equal(authorized.allowed,true);assert.ok(authorized.bytes>0)
 return{sale:sale._id,authorized,deniedAttempts:attempts.length}
})
await step('independent-integration-checklist',async()=>{
 const original='stage03-acceptance-v1.7-20261203',integration='stage03-integration-acceptance-20261203'
 await page.goto(base+'/web/stage03-acceptance/index.html');await page.locator('select').first().waitFor()
 const before=await page.evaluate(k=>localStorage.getItem(k),original)
 await page.goto(base+'/web/stage03-integration-acceptance/index.html');await page.locator('select').first().waitFor()
 assert.equal(await page.locator('select').count(),5)
 assert.deepEqual(await page.locator('select').evaluateAll(nodes=>nodes.map(n=>n.value)),Array(5).fill('未执行'))
 assert.equal(await page.title(),'Stage03 集成人工复验清单 · 大光路智慧社区')
 await page.locator('textarea').first().fill('自动化隔离会话：验证独立保存，不代表人工验收')
 await page.reload();assert.equal(await page.locator('textarea').first().inputValue(),'自动化隔离会话：验证独立保存，不代表人工验收')
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),original),before)
 const saved=await page.evaluate(k=>localStorage.getItem(k),integration);assert.ok(saved)
 const[download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'下载已填清单',exact:true}).click()]);assert.equal(download.suggestedFilename(),'Stage03-集成人工验收结果.md')
 return{items:5,default:'未执行',originalKeyUnchanged:true,integrationKey:integration,download:download.suggestedFilename()}
})
}finally{await browser.close();const report={run,base,preview,results,errors,blocked};fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));const passed=results.every(r=>r.status==='PASS')&&!errors.length&&!blocked.length;if(passed){const evidence=path.join(root,'docs/stages/stage-03/evidence',run);fs.cpSync(out,evidence,{recursive:true});console.log('证据',evidence)}else{console.log('待复测',out);process.exitCode=1}}
