const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-4fix'
const URL = process.argv[3] || 'https://b1sdclst20lx.app.qmuse.pub'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const rows = []
function rec(group, item, ok, detail) {
  rows.push({ group, item, ok, detail: detail || '' })
  console.log((ok ? '  ✅ ' : '  ❌ ') + '[' + group + '] ' + item + (detail ? ' — ' + detail : ''))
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
    try { await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 }); navOk = true }
    catch (e) { await sleep(5000) }
  }
  if (!navOk) { console.log('打不开'); await browser.close(); return }
  let found = false
  for (let i = 0; i < 60 && !found; i++) { await sleep(1000); found = !!page.frames().find((f) => f.url() === 'about:srcdoc') }
  if (!found) { console.log('NO SRCDOC'); await browser.close(); return }
  await sleep(3000)
  const fr = () => page.frames().find((f) => f.url() === 'about:srcdoc')

  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })
  const cdp = await page.createCDPSession()
  const tap = async (x, y, hold = 80) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(hold)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const touchDrag = async (x1, y1, x2, y2, steps = 14, stepMs = 22) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] })
    await sleep(40)
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * p, y: y1 + (y2 - y1) * p, id: 1 }] })
      await sleep(stepMs)
    }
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

  // ===== 1. 收藏页加载耗时 =====
  console.log('\n########## 1. 收藏页加载 ##########')
  const t0 = Date.now()
  await clickT('收藏')
  let frameAt = null, decodedAt = null
  for (let i = 0; i < 150; i++) {
    await sleep(100)
    const s = await fr().evaluate(() => {
      const host = document.querySelector('[data-pkg="shelf"]')
      if (!host) return { host: false }
      const f = host.querySelector('iframe')
      if (!f) return { host: true, frame: false }
      const d = f.contentDocument
      const imgs = [...d.querySelectorAll('.card img')]
      return { frame: true, imgs: imgs.length, decoded: imgs.filter((im) => im.complete && im.naturalWidth > 0).length }
    })
    const el = Date.now() - t0
    if (s.frame && frameAt === null) frameAt = el
    if (s.frame && s.imgs > 0 && s.decoded === s.imgs && decodedAt === null) { decodedAt = el; break }
  }
  rec('性能', 'iframe 创建', frameAt !== null, frameAt + 'ms')
  rec('性能', '全部图片解码', decodedAt !== null, decodedAt + 'ms')
  rec('性能', '总耗时 < 3 秒（线上）', decodedAt !== null && decodedAt < 3000, decodedAt + 'ms')
  await shot('01-shelf')

  // ===== 2. 四类封面 =====
  console.log('\n########## 2. 卡片封面 ##########')
  const names = ['信件', '物品', '照片', '记忆']
  for (let i = 0; i < 4; i++) {
    const name = names[i]
    await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      if (f.contentWindow.maFolders.mode === 'open') f.contentWindow.maFolders.toBoard()
    })
    await sleep(2000)
    for (let g = 0; g < 8; g++) {
      const now = await fr().evaluate(() => {
        const f = document.querySelector('[data-pkg="shelf"] iframe')
        const d = f.contentDocument
        const folds = [...d.querySelectorAll('#carousel .fold')]
        if (!folds.length) return -1
        let best = 0, bd = Infinity
        folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
        return best
      })
      if (now === i || now < 0) break
      await touchDrag(300, 500, 120, 500)
      await sleep(1600)
    }
    await page.mouse.click(195, 500)
    await sleep(5000)
    const cov = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
      const cur = pages[0]
      if (!cur) return null
      const imgs = [...cur.querySelectorAll('.card img')]
      // 读 SVG 里的元素数量，判断是不是有内容的封面
      const svgContent = imgs.map((im) => {
        const src = im.src || ''
        if (!src.startsWith('data:image/svg')) return { svg: false, shapes: 0 }
        const dec = decodeURIComponent(src.split(',')[1] || '')
        return { svg: true, shapes: (dec.match(/<(rect|path|circle|ellipse|polygon)/g) || []).length }
      })
      return { page: (cur.querySelector('.ptitle') || {}).textContent, n: imgs.length, svg: svgContent.filter((x) => x.svg).length, withShapes: svgContent.filter((x) => x.shapes >= 3).length, decoded: imgs.filter((im) => im.complete && im.naturalWidth > 0).length }
    })
    rec('封面', name + ' 有内容（≥3 个图形）', cov && cov.withShapes >= cov.n - 1, cov ? cov.withShapes + '/' + cov.n + ' 张有图形' : '没读到')
    rec('封面', name + ' 全部解码', cov && cov.decoded === cov.n, cov ? cov.decoded + '/' + cov.n : '')
    await shot('02-cover-' + (i + 1) + '-' + name)
  }

  // ===== 3. 信箱清晰度 =====
  console.log('\n########## 3. 信箱清晰度 ##########')
  await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (f.contentWindow.maFolders.mode === 'open') f.contentWindow.maFolders.toBoard()
  })
  await sleep(2500)
  for (let g = 0; g < 8; g++) {
    const now = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      if (!folds.length) return -1
      let best = 0, bd = Infinity
      folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
      return best
    })
    if (now === 0 || now < 0) break
    await touchDrag(120, 500, 300, 500)
    await sleep(1600)
  }
  await page.mouse.click(195, 500)
  await sleep(5000)
  const lc = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    const vis = [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
    return vis.slice(1, 3).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
  })
  if (lc.length) {
    await tap(lc[0].x, lc[0].y)
    await sleep(10000)
    const mb = await fr().evaluate(() => {
      const p = document.querySelector('#maPkgFrame')
      if (!p) return null
      const d = p.contentDocument
      // 主要大图：信封 pocket/flap、信纸 ip/pimg、邮筒 shell/peek
      const big = [...d.querySelectorAll('img')].filter((im) => {
        const r = im.getBoundingClientRect()
        return r.width > 120 && im.naturalWidth > 0
      })
      return big.map((im) => {
        const r = im.getBoundingClientRect()
        return { cls: im.className || im.parentElement.className, natural: im.naturalWidth + 'x' + im.naturalHeight, display: Math.round(r.width) + 'x' + Math.round(r.height), ratio: (im.naturalWidth / Math.max(1, r.width)).toFixed(2) }
      })
    })
    if (mb) {
      rec('信箱', '大图不放大超过 1.25 倍', mb.every((x) => parseFloat(x.ratio) >= 0.8), mb.map((x) => x.cls + ' ' + x.natural + '→' + x.display + '(' + x.ratio + 'x)').join(' | '))
    }
    await shot('03-mailbox')

    // ===== 4. 「收起」busy 锁 =====
    console.log('\n########## 4. 「收起」busy 锁 ##########')
    const mbox = await fr().evaluate(() => {
      const d = document.querySelector('#maPkgFrame').contentDocument
      const r = d.querySelector('#mbox').getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    await tap(mbox.x, mbox.y); await sleep(3500)
    const letter = await fr().evaluate(() => {
      const d = document.querySelector('#maPkgFrame').contentDocument
      const cur = d.querySelector('#pile .it.cur')
      const r = cur.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    await tap(letter.x, letter.y); await sleep(2500)
    const tab = await fr().evaluate(() => {
      const d = document.querySelector('#maPkgFrame').contentDocument
      const tb = d.querySelector('.tab')
      if (!tb) return null
      const r = tb.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (tab) {
      await tap(tab.x, tab.y)
      let bar = ''
      for (let k = 0; k < 20; k++) {
        await sleep(1500)
        bar = await fr().evaluate(() => {
          const p = document.querySelector('#maPkgFrame')
          return p ? (p.contentDocument.querySelector('#bar') || {}).innerText || '' : ''
        })
        if (/收起/.test(bar)) break
      }
      const cb = await fr().evaluate(() => {
        const d = document.querySelector('#maPkgFrame').contentDocument
        const b = [...d.querySelectorAll('#bar .pill')].find((x) => /收起/.test(x.textContent || ''))
        if (!b) return null
        const r = b.getBoundingClientRect()
        const body = d.querySelector('.paper .body')
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), typed: body ? (body.textContent || '').length : 0 }
      })
      rec('收起', '打字动画期间按钮可见', !!cb, cb ? '已打 ' + cb.typed + ' 字' : '没找到')
      if (cb) {
        await tap(cb.x, cb.y)
        await sleep(3500)
        const after = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          return { readOn: d.querySelector('#read').classList.contains('on'), paper: !!d.querySelector('.paper'), stackOn: d.querySelector('#stack').classList.contains('on') }
        })
        rec('收起', '立即收起（不等打字结束）', !after.readOn, 'readOn=' + after.readOn + ' paper=' + after.paper + ' stackOn=' + after.stackOn)
        await shot('04-after-close')
      }
    }
  }

  console.log('\n=== 页面错误 ===')
  console.log(errs.slice(0, 8).join('\n') || '(无)')
  const pass = rows.filter((r) => r.ok).length
  const fail = rows.filter((r) => !r.ok).length
  console.log('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  if (fail) rows.filter((r) => !r.ok).forEach((r) => console.log('  ❌ [' + r.group + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')))
  fs.writeFileSync(path.join(OUT, 'report.txt'), rows.map((r) => (r.ok ? 'PASS' : 'FAIL') + ' [' + r.group + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')).join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
