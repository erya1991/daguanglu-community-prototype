import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '../.runtime/stage00/tools/qa/node_modules/playwright/index.mjs'
import { applyBrowserFixture } from './stage03-fixtures.mjs'

const root = path.resolve(import.meta.dirname, '..')
const { url: base } = JSON.parse(fs.readFileSync(path.join(root, '.runtime/stage03/preview.json'), 'utf8'))
const preview = await (await fetch(base + '/_preview.json')).json()
assert.equal(preview.root, root)
assert.equal(preview.stage, 'stage03')
const run = 'PLAYWRIGHT-' + new Date().toISOString().replace(/[:.]/g, '-')
const sessionPrefix = 'stage03-pw-' + Date.now()
const out = path.join(root, '.runtime/stage03', run)
const evidence = path.join(root, 'docs/stages/stage-03/evidence', run)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: process.platform === 'darwin' ? 'chrome' : 'msedge', headless: true })
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Shanghai' })
context.setDefaultTimeout(9000)
const page = await context.newPage()
const results = [], errors = [], external = []
page.on('pageerror', error => errors.push({ url: page.url(), message: error.message }))
await context.route('**/*', route => {
  const url = route.request().url()
  if (url.startsWith(base + '/') || /^(blob:|data:)/.test(url)) return route.continue()
  external.push(url)
  return route.abort()
})
async function visit(app, route, session) {
  await page.goto(base + '/' + app + '/?session=' + sessionPrefix + '-' + session + '#/' + route)
  await page.locator(app === 'web' ? '.single-page-con' : 'uni-page-body').last().waitFor()
}
async function api(app, domain, action, ...args) {
  return page.evaluate(async ({ app, domain, action, args }) => {
    const { createBrowserAdapter } = await import('/_shared/storage-h5.js')
    const adapter = createBrowserAdapter(app)
    await adapter.start()
    return (domain ? adapter[domain] : adapter)[action](...args)
  }, { app, domain, action, args })
}
const account = () => api('resident', 'stage03', 'record', 'accounts')
const ledger = () => api('resident', 'stage03', 'query', 'ledger')
function miniButton(label) {
  return page.locator('uni-button:visible').filter({ hasText: new RegExp('^\\s*' + label + '\\s*$') }).first()
}
async function pay(bill, session) {
  await visit('resident', 'pages/stage01/fees/pay?id=' + bill._id, session)
  await page.locator('uni-switch').click()
  await page.locator('#payment-points input').fill('1000')
  await miniButton('确认缴费').click()
  await page.locator('uni-modal:visible .uni-modal__btn_primary').click()
}
async function seededBill() {
  const bill = (await api('resident', 'stage01', 'query', 'bills')).find(row => row.BL16 === 10000)
  assert.ok(bill)
  return bill
}
async function step(id, scenarios, check) {
  if (process.argv.includes('--checklist-only') && id !== 'checklist-isolated-save-download-and-viewport') return
  try {
    results.push({ id, scenarios, status: 'PASS', detail: await check() })
    console.log('PASS ' + id)
  } catch (error) {
    results.push({ id, scenarios, status: 'FAIL', error: error.stack })
    await page.screenshot({ path: path.join(out, id + '-failure.png'), fullPage: true }).catch(() => {})
    console.log('FAIL ' + id + ' ' + error.message)
  }
}
try {
  await step('service-rating-completes-order-and-credits', ['AC03-B10'], async () => {
    const session = 'service'
    await visit('web', 'points/accounts', session)
    const time = '2026-12-02T15:20:00+08:00'
    await api('web', 'service', 'auxiliary', 'clock', { time })
    const before = (await account()).available
    const book = {
      选定服务项目: 'SV-FAN', 选定服务规格: 'SPEC-FAN', 选定履约方式: 'POINT',
      到点服务地点: 'POINT-A', 联系人姓名: '林悦', 联系人电话: '13800000001',
      期望时间选择: '时间可协商', 服务约定确认: true
    }
    let order = (await api('resident', 'service', 'command', 'order.create', { data: book })).record
    async function serviceAction(app, action, data = {}) {
      order = (await api(app, 'service', 'command', action, { id: order._id, revision: order._rev, data, operationId: run + ':' + action })).record
    }
    await serviceAction('resident', 'order.pay')
    assert.equal((await account()).available, before)
    await serviceAction('merchant', 'order.accept', {
      服务人员: 'P-A', 安排服务日期: '2026-12-02', 安排开始时间: '15:00', 安排结束时间: '16:00'
    })
    const residentOrder = await api('resident', 'service', 'record', 'orders', order._id)
    await serviceAction('merchant', 'order.result', {
      实际完成内容: '按约完成清洗', 服务码: residentOrder.credential['服务码']
    })
    assert.equal(order['当前业务进度'], '待评价')
    const detail = 'pages/service/order?id=' + order._id
    await visit('resident', detail, session)
    await page.getByText('预计获得 59 积分', { exact: true }).waitFor()
    assert.equal(await page.getByText('实际获得 59 积分', { exact: true }).count(), 0)
    assert.equal((await account()).available, before)
    await visit('resident', 'pages/service/orders', session)
    await miniButton('评价服务').click()
    await page.waitForURL(/evaluation\.save/)
    await page.locator('[data-field-name="评价内容"] textarea').fill('服务已完成')
    await miniButton('评价服务').click()
    await page.waitForFunction(async id => {
      const { createBrowserAdapter } = await import('/_shared/storage-h5.js')
      const order = await createBrowserAdapter('resident').service.record('orders', id)
      return order['当前业务进度'] === '已完成'
    }, order._id)
    await page.waitForURL(url => url.hash.startsWith('#/pages/service/order?') && url.hash.includes(order._id))
    await page.getByText('实际获得 59 积分', { exact: true }).waitFor()
    await page.reload()
    await page.getByText('实际获得 59 积分', { exact: true }).waitFor()
    assert.equal((await account()).available, before + 59)
    assert.equal((await ledger()).filter(row => row.business === order._id && row.type === '获取').length, 1)
    await page.screenshot({ path: path.join(out, 'service-completed.png'), fullPage: true })
    return { order: order._id, before, after: before + 59, award: 59, setup: '使用真实本地 Adapter 创建、付款、商户接单与提交结果；通过 H5 评价按钮完成订单' }
  })

  await step('mall-completion-and-refund-visible-in-ledger', ['AC03-B09', 'AC03-B12'], async () => {
    const session = 'mall'
    await visit('resident', 'pages/stage03/ledger', session)
    await applyBrowserFixture(page, 'sources')
    await page.reload()
    const fixtureChildren = row => ['S03-MALL-1', 'S03-MALL-2'].includes(row.business)
    const entries = (await ledger()).filter(fixtureChildren)
    assert.deepEqual(entries.map(row => [row.business, row.type, row.quantity]).sort(), [
      ['S03-MALL-1', '扣回', -40], ['S03-MALL-1', '获取', 100]
    ])
    await page.getByText('商城消费 · 扣回', { exact: true }).waitFor()
    await page.getByText('商城消费 · 获取', { exact: true }).first().waitFor()
    await applyBrowserFixture(page, 'sources')
    await page.reload()
    assert.deepEqual((await ledger()).filter(fixtureChildren), entries)
    return { completedChild: 'S03-MALL-1', unfinishedChild: 'S03-MALL-2', award: 100, refunded: 40, fixtureReloadDoesNotDuplicate: true }
  })

  await step('failed-payment-can-retry-and-disabled-rule-keeps-cash', ['AC03-B16', 'AC03-B17', 'AC03-B21'], async () => {
    const session = 'unpaid'
    await visit('resident', 'pages/stage03/points', session)
    await applyBrowserFixture(page, 'payment-failure')
    const bill = await seededBill()
    await pay(bill, session)
    await page.getByText('本次付款未成功，可重新确认后再试', { exact: true }).waitFor()
    assert.equal((await account()).available, 1280)
    assert.equal((await ledger()).some(row => ['使用', '占用', '释放'].includes(row.type)), false)
    const rule = (await api('web', 'stage03', 'query', 'rules')).find(r => r.kind === 'use' && r.source === '物业费')
    await api('web', 'stage03', 'command', 'rule.toggle', { id: rule.id, enabled: false })
    await page.reload()
    await page.getByText('微信应付 ¥100.00', { exact: true }).waitFor()
    assert.equal(await page.locator('uni-switch:visible').count(), 0)
    await api('resident', '', 'identity', 'resident-b')
    await visit('resident', 'pages/stage01/fees/pay?id=' + bill._id, session)
    await miniButton('确认缴费').waitFor()
    assert.equal((await account()).available, 380)
    return { firstAccount: 1280, secondAccount: 380, negativeOrHeldLedgerEntries: 0, retryVisible: true, cash: 10000 }
  })

  await step('paid-balance-conflict-requires-original-payment-review', ['AC03-B19'], async () => {
    const session = 'balance-conflict'
    await visit('resident', 'pages/stage03/points', session)
    await applyBrowserFixture(page, 'payment-unknown')
    const bill = await seededBill()
    await pay(bill, session)
    await page.getByText('结果待确认', { exact: true }).first().waitFor()
    const payment = (await api('resident', 'stage01', 'query', 'payments')).find(row => row.PY03 === bill._id)
    assert.ok(payment)
    await api('web', 'stage03', 'command', 'adjust', {
      member: 'resident-a', direction: 'decrease', quantity: 300, reason: '付款等待期间余额变化'
    })
    await miniButton('查询原支付').click()
    await page.getByText('付款已成功，积分余额不足，请由物业核查原付款记录', { exact: true }).waitFor()
    assert.equal(await miniButton('确认缴费').count(), 0)
    assert.equal((await account()).available, 980)
    assert.equal((await ledger()).filter(row => row.business === payment.PY01 && row.type === '使用').length, 0)
    await api('web', 'stage03', 'command', 'adjust', {
      member: 'resident-a', direction: 'increase', quantity: 20, reason: '补录余额用于原付款核查'
    })
    await visit('web', 'property/payments', session)
    const row = page.locator('.s1-table tbody tr').filter({ hasText: payment.PY01 }).first()
    await row.getByText('更新核销登记', { exact: true }).click()
    const confirm = page.getByRole('button', { name: '确认更新核销登记', exact: true })
    await confirm.click()
    await confirm.waitFor({ state: 'hidden' })
    const recovered = await api('web', 'stage01', 'record', 'payments', payment._id)
    assert.equal(recovered.PY17, '成功', recovered.PY16)
    await visit('resident', 'pages/stage01/fees/pay?id=' + bill._id, session)
    await page.getByText('实际获得 90 积分', { exact: true }).waitFor()
    assert.equal((await account()).available, 90)
    assert.equal((await api('resident', 'stage01', 'query', 'payments')).filter(row => row.PY03 === bill._id).length, 1)
    const used = (await ledger()).filter(row => row.business === payment.PY01 && row.type === '使用')
    assert.equal(used.length, 1)
    return { cashPayment: payment.PY01, balanceAtException: 980, finalBalance: 90, duplicateCashPayments: 0 }
  })

  await step('legacy-browser-storage-migrates-once', ['AC03-C02'], async () => {
    const session = 'legacy'
    await visit('resident', 'pages/stage03/points', session)
    await applyBrowserFixture(page, 'payment-unknown')
    const bill = await seededBill()
    const result = await api('resident', 'stage01', 'command', 'pay', { id: bill._id, kind: '物业费', revision: bill._rev, points: 1000, operation: run })
    await page.evaluate(async ({ sessionPrefix, id }) => {
      const { NAMESPACE, createBrowserAdapter } = await import('/_shared/storage-h5.js')
      const { currentRule, entry, lockSource } = await import('/_shared/stage03/points.js')
      const session = createBrowserAdapter('resident').session
      if (session !== sessionPrefix + '-legacy') throw Error('Unexpected fixture session')
      const db = await new Promise((resolve, reject) => {
        const q = indexedDB.open(NAMESPACE, 1)
        q.onsuccess = () => resolve(q.result)
        q.onerror = () => reject(q.error)
      })
      await new Promise((resolve, reject) => {
        const tx = db.transaction('sessions', 'readwrite'), store = tx.objectStore('sessions')
        const request = store.get(session)
        request.onsuccess = () => {
          try {
            const s = request.result
            entry(s, 'resident-a', '占用', -1000, '旧预扣', { source: '物业费', business: id }, { available: -1000, held: 1000 })
            const payment = s.stage01.payments.find(row => row._id === id)
            const deduction = s.stage03.deductions[id]
            const source = lockSource(s, { source: '物业费', business: id, member: payment._account, community: payment._community, amount: payment.PY06, paidAt: payment.PY13 })
            deduction.useRule = structuredClone(currentRule(s, payment._community, '物业费', 'use'))
            deduction.earnRule = structuredClone(source.rule)
            delete deduction.policyVersion
            deduction.state = '已占用'
            entry(s, 'resident-a', '扣回', -80, '历史退款未扣样例', { source: '商城消费', business: 'OLD-REFUND' }, { debt: 80 })
            delete s.stage03.policyVersion
            store.put(s, session)
          } catch (error) { tx.abort(); reject(error) }
        }
        tx.oncomplete = resolve
        tx.onerror = () => reject(tx.error)
      })
      db.close()
    }, { sessionPrefix, id: result.id })
    await page.reload()
    await page.getByText('1200', { exact: true }).waitFor()
    assert.equal((await account()).available, 1200)
    const migrated = await ledger()
    assert.equal(migrated.filter(row => row.type === '余额衔接').length, 2)
    await page.reload()
    await page.getByText('1200', { exact: true }).waitFor()
    assert.deepEqual(await ledger(), migrated)
    await visit('resident', 'pages/stage01/fees/pay?id=' + bill._id, session)
    await miniButton('查询原支付').click()
    await page.getByText('实际获得 90 积分', { exact: true }).waitFor()
    assert.equal((await account()).available, 290)
    const used = (await ledger()).filter(row => row.business === result.id && row.type === '使用')
    assert.equal(used.length, 1)
    assert.equal(used[0].quantity, -1000)
    return { afterOpen: 1200, refundDebtDeductedOnce: 80, afterRecovery: 290, originalPayment: result.id }
  })

  await step('merchant-and-staff-h5-navigation-smoke', ['AC03-C03'], async () => {
    const observations = []
    for (const [width, height] of [[390, 844], [414, 896]]) {
      await page.setViewportSize({ width, height })
      for (const app of ['merchant', 'staff']) {
        await visit(app, 'pages/workbench/index', 'navigation')
        const tabbar = page.locator('.tabbar:visible')
        await tabbar.getByText('工作台', { exact: true }).waitFor()
        await tabbar.locator('.tabbar__item').filter({ hasText: /^我的$/ }).click()
        await page.waitForURL(url => url.hash.includes('/pages/profile/index'))
        await tabbar.locator('.tabbar__item').filter({ hasText: /^工作台$/ }).click()
        await tabbar.locator('.tabbar__item--active').getByText('工作台', { exact: true }).waitFor()
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
        observations.push({ app, width, height, workbenchProfileRoundTrip: true })
      }
    }
    return observations
  })

  await step('checklist-isolated-save-download-and-viewport', [], async () => {
    await page.goto(base + '/web/stage03-acceptance/index.html')
    await page.evaluate(() => localStorage.setItem('stage03-acceptance-v1.6-20261202', '{"sentinel":"prior"}'))
    await page.reload()
    const first = page.getByLabel('AC03-A03 是否通过', { exact: true })
    assert.deepEqual(await page.locator('td select').evaluateAll(selects => selects.map(select => select.getAttribute('aria-label').split(' ')[0])), ['AC03-A03', 'AC03-B01', 'AC03-B04', 'AC03-B06', 'AC03-B23'])
    assert.equal(await first.inputValue(), '通过')
    assert.equal(await page.getByLabel('AC03-B01 是否通过', { exact: true }).inputValue(), '未执行')
    const note = page.locator('tr').filter({ hasText: 'AC03-A03' }).locator('textarea')
    await note.fill('Playwright 测试记录 | 仅自动化\n<复验>')
    await page.reload()
    assert.equal(await first.inputValue(), '通过')
    assert.equal(await note.inputValue(), 'Playwright 测试记录 | 仅自动化\n<复验>')
    assert.equal(await page.evaluate(() => localStorage.getItem('stage03-acceptance-v1.6-20261202')), '{"sentinel":"prior"}')
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()])
    const text = fs.readFileSync(await download.path(), 'utf8')
    assert.match(text, /\| AC03-A03 \|.*\| 通过 \| Playwright 测试记录/)
    const rows = text.split('\n').filter(line => /^\| (AC03-|样式 \d+)/.test(line))
    assert.equal(rows.length, 5)
    for (const [width, height] of [[1366, 768], [1920, 1080], [390, 844], [414, 896]]) {
      await page.setViewportSize({ width, height })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    }
    return { rows: 5, recordedA03Pass: true, saveReload: true, download: true, previousKeyUntouched: true }
  })
} finally {
  await browser.close()
  fs.mkdirSync(evidence, { recursive: true })
  fs.writeFileSync(path.join(evidence, 'results.json'), JSON.stringify({ run, preview, results, errors, external, screenshots: path.relative(root, out) }, null, 2) + '\n')
  console.log('Evidence: ' + path.relative(root, evidence))
}
process.exitCode = results.some(result => result.status === 'FAIL') || errors.length || external.length ? 1 : 0
