import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),run='TEST-'+new Date().toISOString().replace(/[:.]/g,'-'),out=path.join(root,'docs/stages/stage-03/evidence',run)
const args=['--test','--test-reporter=tap','tests/stage03.test.mjs','tests/stage01.test.mjs','tests/service-mainflow.test.mjs','tests/service-adapters.test.mjs']
const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:10*1024*1024})
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'tests.log'),r.stdout+'\n'+r.stderr)
const count=k=>Number(r.stdout.match(new RegExp('^# '+k+' (\\d+)','m'))?.[1]||0)
const report={run,command:'node '+args.join(' '),node:process.version,status:r.status===0?'PASS':'FAIL',tests:count('tests'),pass:count('pass'),fail:count('fail'),skipped:count('skipped'),exit:r.status}
fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));process.exitCode=r.status||0
