import path from 'node:path'
import {spawnSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..')
const commands=[{cmd:process.execPath,args:['miniapp/scripts/sync-shared.mjs'],cwd:root},{cmd:process.execPath,args:['.runtime/stage00/tools/yarn/bin/yarn.js','--cwd','web/manager','build'],cwd:root},...['resident','merchant','staff'].map(a=>({cmd:process.platform==='win32'?'npm.cmd':'npm',args:['run','build:h5','--workspace=@daguanglu/'+a+'-miniapp'],cwd:path.join(root,'miniapp'),shell:process.platform==='win32'}))]
for(const c of commands){const r=spawnSync(c.cmd,c.args,{cwd:c.cwd,shell:c.shell||false,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1)}
if (process.argv.includes('--stage03')) {
 const publication = spawnSync(process.execPath, ['scripts/publish-stage03-checklist.mjs','--all'], {cwd:root, stdio:'inherit'})
 if (publication.status !== 0) process.exit(publication.status || 1)
}
console.log('Four same-origin preview artifacts ready. Run npm run preview.' + (process.argv.includes('--stage03') ? ' For Stage03 use -- --stage03.' : ''))
