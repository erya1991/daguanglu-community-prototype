import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '../.runtime/stage00/tools/qa/node_modules/playwright/index.mjs'
import { applyBrowserFixture } from './stage03-fixtures.mjs'

const root = path.resolve(import.meta.dirname, '..')
const runtime = path.join(root, '.runtime/stage03-integration')
const { url: base } = JSON.parse(await fs.readFile(path.join(root, '.runtime/stage03/preview.json'), 'utf8'))
const { root: previewRoot } = await (await fetch(base + '/_preview.json')).json()
assert.equal(previewRoot, root, '请先启动当前集成工作区的本地预览')
const open = process.argv.includes('--open')
const browser = await chromium.launchPersistentContext(path.join(runtime, 'review-browser'), {
  channel: process.platform === 'darwin' ? 'chrome' : 'msedge',
  headless: !open,
  viewport: { width: 1366, height: 900 },
})
const sessions = {
  mall: 'stage03-integration-mall',
  refund: 'stage03-integration-refund',
  negative: 'stage03-integration-negative',
  service: 'stage03-integration-service',
}
const visit = (page, app, session, route) => page.goto(base + '/' + app + '/?session=' + session + '#/' + route)

try {
  const page = browser.pages()[0] || await browser.newPage()
  for (const [key, fixture] of [['mall', 'sources'], ['refund', 'refund-deltas'], ['negative', 'refund-negative']]) {
    await visit(page, 'web', sessions[key], 'points/accounts')
    await applyBrowserFixture(page, fixture)
  }
  await visit(page, 'web', sessions.service, 'points/accounts')
  const service = await page.evaluate(async () => {
    const { createBrowserAdapter } = await import('/_shared/storage-h5.js')
    const web = createBrowserAdapter('web')
    const resident = createBrowserAdapter('resident')
    const merchant = createBrowserAdapter('merchant')
    await web.start()
    await resident.start()
    await merchant.start()
    await resident.identity('resident-a', 'resident')
    await merchant.identity('service-merchant-a', 'merchant')
    const date = '2026-12-03' // Keep the prepared service date stable across browser restarts.
    await web.service.auxiliary('clock', { time: date + 'T15:20:00+08:00' })
    const runId = 'stage03-integration-review'
    let order = (await resident.service.command('order.create', {
      operationId: runId,
      data: {
        选定服务项目: 'SV-FAN', 选定服务规格: 'SPEC-FAN', 选定履约方式: 'POINT',
        到点服务地点: 'POINT-A', 联系人姓名: '林悦', 联系人电话: '13800000001',
        期望时间选择: '时间可协商', 服务约定确认: true,
      },
    })).record
    order = (await resident.service.command('order.pay', {
      id: order._id, revision: order._rev, operationId: runId,
    })).record
    await merchant.service.command('order.accept', {
      id: order._id, revision: order._rev, operationId: runId,
      data: { 服务人员: 'P-A', 安排服务日期: date, 安排开始时间: '15:00', 安排结束时间: '16:00' },
    })
    order = await resident.service.record('orders', order._id)
    const points = (await resident.stage03.query('ledger')).filter(row => row.business === order._id)
    return {
      id: order._id,
      progress: order['当前业务进度'],
      hasCode: /^\d{6}$/.test(order.credential?.['服务码'] || ''),
      balance: (await resident.stage03.record('accounts')).available,
      awardCount: points.filter(row => row.type === '获取').length,
    }
  })

  assert.ok(['待服务', '待评价', '已完成'].includes(service.progress))
  if (service.progress === '待服务') assert.ok(service.hasCode && service.awardCount === 0)

  const cases = {}
  for (const key of ['mall', 'refund', 'negative']) {
    await visit(page, 'resident', sessions[key], 'pages/stage03/ledger')
    cases[key] = await page.evaluate(async () => {
      const { createBrowserAdapter } = await import('/_shared/storage-h5.js')
      const api = createBrowserAdapter('resident')
      await api.start()
      const balance = (await api.stage03.record('accounts')).available
      const ledger = await api.stage03.query('ledger')
      return {
        balance,
        rows: ledger.filter(r => /^(S03-MALL-[12]|S03-REFUND-|S03-DEBT$)/.test(r.business || ''))
          .map(({ business, refundId, type, quantity }) => ({ business, refundId, type, quantity })),
      }
    })
  }
  const quantities = (key, id) => cases[key].rows.filter(row => row.business === id).map(row => row.quantity).sort((a, b) => a - b)
  assert.deepEqual(quantities('mall', 'S03-MALL-1'), [-40, 100])
  assert.deepEqual(quantities('mall', 'S03-MALL-2'), [])
  assert.deepEqual(quantities('refund', 'S03-REFUND-AFTER'), [-40, -20, 100])
  assert.deepEqual(quantities('refund', 'S03-REFUND-BEFORE'), [60])
  assert.deepEqual(quantities('negative', 'S03-DEBT'), [-100, 100])
  const report = { base, sessions, service, cases }
  await fs.writeFile(path.join(runtime, 'manual-samples.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify({ service, negativeBalance: cases.negative.balance, sessions }))
  if (open) {
    const ready = await page.goto(base + '/web/stage03-integration-acceptance/index.html')
    assert.ok(ready?.ok(), '请先发布 Stage03 集成复验填写页')
    await page.bringToFront()
    await new Promise(resolve => browser.once('close', resolve))
  }
} finally {
  await browser.close()
}
