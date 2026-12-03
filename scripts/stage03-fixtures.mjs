// Development-only source events. Not imported by any product page or business action.
import {lockSource,completeSource,refundSource,grant,reversePayment} from '../prototype-shared/stage03/points.js'
export const SCENARIOS=['sources','refund-deltas','refund-negative','debt','reversal','payment-unknown','payment-failure','payment-reconcile']
export function applyFixture(s,name) {
 if(name==='debt')name='refund-negative'
 if(!s.stage03)throw Error('请先启动Stage03会话')
 if(!SCENARIOS.includes(name))throw Error('未知Stage03夹具')
 if(name.startsWith('payment-')){s.stage01.scenarios.payment=name.slice(8)==='unknown'?'unknown':name.slice(8)==='failure'?'failure':'reconcile';return}
 if(name==='reversal'){const p=s.stage01.payments.find(p=>p.PY02==='物业费'&&p.PY12==='成功'&&p.PY17==='成功'&&s.stage03.deductions[p._id]);if(!p)throw Error('请先完成一笔物业缴费');reversePayment(s,p,{id:'S03-REV-'+p._id,valid:true});return}
 if(s.stage03.fixtureRuns?.includes(name))return
 const member='resident-a',community='C-A'
 if(name==='sources'){
  for(const [source,business,completed] of [['商城消费','S03-MALL-1',true],['商城消费','S03-MALL-2',false],['便民服务','S03-SERVICE-1',true],['便民服务','S03-SERVICE-2',false],['便民服务','S03-SERVICE-3',false]]){
   lockSource(s,{source,business,trade:source==='商城消费'?'S03-TRADE-1':'',member,community,amount:10000})
   completeSource(s,{source,business,completed})
  }
  refundSource(s,{source:'商城消费',business:'S03-MALL-1',refundId:'S03-MALL-RF1',status:'成功',amount:4000})
 }
 if(name==='refund-deltas'){
  const source='商城消费'
  const after={source,business:'S03-REFUND-AFTER',member,community,amount:10000}
  lockSource(s,after)
  completeSource(s,{...after,completed:true})
  for(const [refundId,amount] of [['S03-RF-A40',4000],['S03-RF-A20',2000],['S03-RF-A20',2000]]){
   refundSource(s,{...after,refundId,status:'成功',amount})
  }
  const before={source,business:'S03-REFUND-BEFORE',member,community,amount:10000}
  lockSource(s,before)
  refundSource(s,{...before,refundId:'S03-RF-B40',status:'成功',amount:4000})
  completeSource(s,{...before,completed:true})
 }
 if(name==='refund-negative'){
  const source='商城消费',business='S03-DEBT'
  lockSource(s,{source,business,member,community,amount:10000})
  completeSource(s,{source,business,completed:true})
  // An explicit development adjustment leaves 20 available before cumulative refunds.
  const {entry}=pointsExports;entry(s,member,'人工调整',-(s.stage03.accounts[member].available-20),'已使用积分场景',{source:'人工调整',business:'S03-DEBT-USED',operator:'平台管理员'},{available:-(s.stage03.accounts[member].available-20)})
  refundSource(s,{source,business,refundId:'S03-DEBT-RF1',status:'成功',amount:10000})
 }
 (s.stage03.fixtureRuns||=[]).push(name)
}
import * as pointsExports from '../prototype-shared/stage03/points.js'
export async function applyBrowserFixture(page,name){
 await page.evaluate(async({name,source,SCENARIOS})=>{
  const {createBrowserAdapter,NAMESPACE}=await import('/_shared/storage-h5.js')
  const api=createBrowserAdapter('web');await api.start()
  const pointsExports=await import('/_shared/stage03/points.js'),{lockSource,completeSource,refundSource,grant,reversePayment}=pointsExports
  const apply=eval('('+source+')')
  const db=await new Promise((resolve,reject)=>{const q=indexedDB.open(NAMESPACE,1);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})
  await new Promise((resolve,reject)=>{const tx=db.transaction('sessions','readwrite'),store=tx.objectStore('sessions'),q=store.get(api.session);q.onsuccess=()=>{try{const s=q.result;apply(s,name);store.put(s,api.session)}catch(e){tx.abort();reject(e)}};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})
 },{name,source:applyFixture.toString(),SCENARIOS})
}
if(typeof process!=='undefined' && process.argv[1]?.endsWith('stage03-fixtures.mjs')){
 const args=process.argv.slice(2),name=args.find(a=>a.startsWith('--scenario='))?.slice(11)||'sources',session=args.find(a=>a.startsWith('--session='))?.slice(10)||'stage03-fixtures'
 if(!/^stage03-[a-zA-Z0-9_-]+$/.test(session))throw Error('夹具仅允许独立Stage03会话')
 const fs=await import('node:fs'),path=await import('node:path'),{chromium}=await import('../.runtime/stage00/tools/qa/node_modules/playwright/index.mjs'),base=JSON.parse(fs.readFileSync('.runtime/stage03/preview.json','utf8')).url
 const context=await chromium.launchPersistentContext(path.resolve('.runtime/stage03/manual-fixture-profile'),{channel:process.platform==='darwin'?'chrome':'msedge',headless:!args.includes('--open'),viewport:{width:1366,height:768}})
 const page=await context.newPage();await page.goto(base+'/web/?session='+session+'#/points/accounts')
 await applyBrowserFixture(page,name)
 await page.reload();console.log('Stage03夹具已应用：'+name+'；独立浏览器会话：'+session)
 await page.screenshot({path:'.runtime/stage03/fixture-'+name+'.png',fullPage:true})
 if(args.includes('--open'))await new Promise(resolve=>context.on('close',resolve));else await context.close()
}
