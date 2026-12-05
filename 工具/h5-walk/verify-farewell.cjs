const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-farewell'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const rows = []
function rec(screen, item, ok, detail) {
  rows.push({ screen, item, ok, detail: detail || '' })
  console.log((ok ? '  ✅ ' : '  ❌ ') + '[' + screen + '] ' + item + (detail ? ' — ' + detail : ''))
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)))

  let navOk = false
  for (let a = 1; a <= 4 && !navOk; a++) {
    try { await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 }); navOk = true }
    catch (e) { await sleep(5000) }
  }
  if (!navOk) { console.log('打不开'); await browser.close(); return }
  let found = false
  for (let i = 0; i < 60 && !found; i++) { await sleep(1000); found = !!page.frames().find((f) => f.url() === 'about:srcdoc') }
  if (!found) { console.log('NO SRCDOC'); await browser.close(); return }
  await sleep(3000)
  const fr = () => page.frames().find((f) => f.url() === 'about:srcdoc')

  const txt = async () => (await fr().evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim()))
  const has = async (w) => (await txt()).includes(w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })
  const cdp = await page.createCDPSession()
  const tap = async (x, y, hold = 80) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(hold)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const clickT = async (w) => fr().evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const typeInto = async (s) => {
    await fr().evaluate(() => {
      const el = [...document.querySelectorAll('input, textarea')].find((e) => e.getBoundingClientRect().width > 8)
      if (el) { el.focus(); el.click() }
    })
    await page.keyboard.type(s, { delay: 35 })
  }
  const tapText = async (w) => {
    const p = await fr().evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
      if (!els.length) return null
      const el = els[els.length - 1]
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    }, w)
    if (!p) return false
    await tap(p.x, p.y)
    return true
  }

  // 快速走到主界面（跳过访谈）
  await clickT('开始'); await sleep(2800)
  await clickT('嗯，我在'); await sleep(2800)
  const envl = await fr().evaluate(() => {
    const el = document.querySelector('.ml-envelope, .al-env, [class*=envelope]')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (envl) { await tap(envl.x, envl.y); await sleep(3500) }
  await clickT('我准备好了'); await sleep(3000)
  await typeInto('小满'); await sleep(500)
  await clickT('好了'); await sleep(3500)
  await clickT('一只宠物'); await sleep(900)
  await clickT('下一步'); await sleep(3200)
  await clickT('嗯，谢谢你'); await sleep(2800)
  await typeInto('饭团'); await sleep(500)
  await clickT('下一步'); await sleep(3200)
  await clickT('好，我们约定'); await sleep(2800)
  await clickT('不用了'); await sleep(3000)
  await clickT('以后慢慢聊'); await sleep(1800)
  await clickT('先进去'); await sleep(5500)

  console.log('\n########## 告别仪式 ##########')
  const av = await fr().evaluate(() => {
    const el = document.querySelector('.tb-avatar')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (av) { await tap(av.x, av.y); await sleep(4000) }

  const fwRow = await fr().evaluate(() => {
    const el = [...document.querySelectorAll('.me-row')].find((e) => /告别仪式/.test(e.innerText || ''))
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  rec('入口', '我的面板里「告别仪式」', !!fwRow, fwRow ? JSON.stringify(fwRow) : '没找到')
  if (!fwRow) {
    const me = await txt()
    console.log('  面板内容: ' + me.slice(0, 200).replace(/\n/g, ' | '))
    fs.writeFileSync(path.join(OUT, 'report.txt'), rows.map((r) => (r.ok ? 'PASS' : 'FAIL') + ' ' + r.item).join('\n'), 'utf8')
    await browser.close(); return
  }

  await tap(fwRow.x, fwRow.y); await sleep(2500)
  const modal = await fr().evaluate(() => {
    const btns = [...document.querySelectorAll('button, [data-ma-tap], [class*=modal] *, [class*=dialog] *')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 12 && /准备好了|再等等/.test((e.innerText || '').trim()) })
      .map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim(), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    return { text: document.body.innerText, btns }
  })
  rec('确认框', '弹出「准备好了 / 再等等」', /准备好了/.test(modal.text) && /再等等/.test(modal.text), modal.btns.map((b) => b.text).join(' / '))
  await shot('01-modal')
  const confirm = modal.btns.find((b) => /准备好了/.test(b.text))
  if (confirm) { await tap(confirm.x, confirm.y); await sleep(7000) }

  const c = await txt()
  // 建档时已经选过「一只宠物」，所以告别仪式直接从 intro 开始，没有「选择」那一步
  rec('① 起点', '直接进 intro（建档已选类型）', /在告别之前/.test(c), c.slice(0, 60).replace(/\n/g, '|'))
  rec('① 起点', '标题「告别仪式」', /告别仪式/.test(c))
  rec('① 起点', '有「先停在这里」', /先停在这里/.test(c))
  await shot('02-start')

  await clickT('好，我们开始'); await sleep(7000)
  const r3 = await txt()
  rec('② 回顾', '进入回顾', /这段日子|都看过了|1 \/ 1/.test(r3), r3.slice(0, 70).replace(/\n/g, '|'))
  await shot('03-review')

  // 逐步推进，记录每一步看到的文字
  let reached = false
  const steps = []
  for (let k = 0; k < 22 && !reached; k++) {
    const t = await txt()
    if (/档案库/.test(t) && /天/.test(t)) { reached = true; break }
    const clicked = await fr().evaluate(() => {
      // 按源码里 farewell.wxml 的真实按钮文案
      const cands = ['都看过了', '继续', '让它们随风散去', '我还想留着', '接听', '把信收好',
        '这次不写了', '好', '收好', '轻点通知查看', '知道了', '埋', '拒绝']
      for (const w of cands) {
        const el = [...document.querySelectorAll('button, [data-ma-tap], .fw-primary, .bag-button, .choice, [class*=primary], [class*=btn]')]
          .find((e) => (e.innerText || '').trim().includes(w) && e.getBoundingClientRect().width > 8)
        if (el) { el.click(); return w }
      }
      return null
    })
    steps.push({ step: k + 1, screen: t.slice(0, 60).replace(/\n/g, '|'), clicked })
    if (!clicked) break
    console.log('    步 ' + (k + 1) + ' 点「' + clicked + '」 ← ' + t.slice(0, 50).replace(/\n/g, '|'))
    await sleep(5500)
    await shot('1' + String(k).padStart(2, '0') + '-step')
  }

  const end = await txt()
  rec('终点', '走到档案库', reached || /档案库/.test(end), end.slice(0, 80).replace(/\n/g, '|'))
  rec('终点', '经过的步骤数', steps.length > 3, steps.length + ' 步')

  console.log('\n--- 步骤明细 ---')
  steps.forEach((s) => console.log('  ' + s.step + '. ' + s.screen + (s.clicked ? '  → 点「' + s.clicked + '」' : '  → 没按钮')))

  // 档案库
  console.log('\n########## 档案库 ##########')
  rec('档案库', '标题', /档案库/.test(end))
  rec('档案库', '卡带架', await fr().evaluate(() => !!document.querySelector('.tape, [class*=tape]')))
  rec('档案库', '「开始新的旅程」', /开始新的旅程/.test(end))
  await shot('20-archive')
  const tape = await fr().evaluate(() => {
    const el = document.querySelector('.tape')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (tape) {
    await tap(tape.x, tape.y); await sleep(4000)
    const d = await txt()
    rec('档案库', '详情：统计（天/心里话/小目标）', /天/.test(d) && /心里话/.test(d), d.slice(0, 90).replace(/\n/g, '|'))
    rec('档案库', '详情：「永久删除」', /永久删除/.test(d))
    rec('档案库', '详情：「寄出和收到的信」', /寄出和收到的信/.test(d))
    rec('档案库', '详情：「定制实物手账本」', /手账本/.test(d))
    await shot('21-archive-detail')
  }

  const pass = rows.filter((r) => r.ok).length
  const fail = rows.filter((r) => !r.ok).length
  console.log('\n=========== 汇总: ' + pass + ' 通过 / ' + fail + ' 失败 ===========')
  if (fail) {
    rows.filter((r) => !r.ok).forEach((r) => console.log('  ❌ [' + r.screen + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')))
  }
  console.log('\n--- 页面错误 ---')
  console.log(errs.slice(0, 8).join('\n') || '(无)')
  fs.writeFileSync(path.join(OUT, 'report.txt'), rows.map((r) => (r.ok ? 'PASS' : 'FAIL') + ' [' + r.screen + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')).join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
