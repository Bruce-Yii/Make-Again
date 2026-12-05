const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-chain'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }
  let pass = 0, fail = 0
  const check = (name, ok, detail) => {
    if (ok) { pass++; L('  ✅ ' + name + (detail ? ' — ' + detail : '')) }
    else { fail++; L('  ❌ ' + name + (detail ? ' — ' + detail : '')) }
  }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto('https://b1sdclst20lx.app.qmuse.pub', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)
  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  if (!frame) { L('no srcdoc'); await browser.close(); return }

  const clickT = async (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)

  // 打开「信件」文件夹
  await page.mouse.click(195, 500)
  await sleep(4500)

  const cards = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    const vis = [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
    return vis.map((c) => {
      const r = c.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
  })
  L('信件文件夹可见卡片 ' + cards.length + ' 张')

  // 点第 2 张卡（不是主创的信，那张走 maOpenLetter）
  const t = cards[1] || cards[0]
  L('点第 2 张卡片: ' + JSON.stringify(t))
  await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
  await sleep(9000)
  await shot('01-mailbox-home')

  // 进入包内部：找 iframe
  const state = () => frame.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const w = fr.contentWindow
    const vis = (sel) => { const el = d.querySelector(sel); if (!el) return 'missing'; const s = w.getComputedStyle(el); return s.display === 'none' || s.visibility === 'hidden' || el.offsetWidth === 0 ? 'hidden' : 'visible' }
    return {
      title: (document.querySelector('#maPkgTitle') || {}).textContent,
      home: vis('#home'),
      stack: vis('#stack'),
      read: vis('#read'),
      menu: vis('#menu'),
      sheet: vis('#sheet'),
      picker: vis('#picker'),
      scrim: vis('#scrim'),
      backBtn: vis('#back'),
      mbox: vis('#mbox'),
      pileChildren: d.querySelectorAll('#pile > *').length,
      text: d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 220),
      // 哪些元素在屏幕上
      onScreen: [...d.querySelectorAll('#app > *')].filter((el) => {
        const r = el.getBoundingClientRect(); const s = w.getComputedStyle(el)
        return r.width > 4 && r.height > 4 && s.display !== 'none' && s.visibility !== 'hidden' && r.y < 844 && r.y + r.height > 0
      }).map((el) => (el.id || el.className || el.tagName) + '')
    }
  })

  const s1 = await state()
  L('--- 第 1 层：进包后 ---')
  L(JSON.stringify(s1, null, 1))
  check('进到信箱', !!s1 && s1.title === '信 箱')
  check('停在邮筒首页', s1 && s1.home === 'visible' && s1.stack === 'hidden', s1 ? 'home=' + s1.home + ' stack=' + s1.stack : '')
  check('返回按钮可用', s1 && s1.backBtn === 'visible')

  // 第 2 层：点邮筒开门
  const mbox = await frame.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const el = d.querySelector('#mbox')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
  })
  L('邮筒位置: ' + JSON.stringify(mbox))
  if (mbox) {
    await page.mouse.click(mbox.x + mbox.w / 2, mbox.y + mbox.h / 2)
    await sleep(3500)
    await shot('02-stack')
    const s2 = await state()
    L('--- 第 2 层：点邮筒后 ---')
    L(JSON.stringify(s2, null, 1))
    check('开门进信封堆', s2 && s2.stack === 'visible', s2 ? 'home=' + s2.home + ' stack=' + s2.stack + ' pile=' + s2.pileChildren : '')
    check('返回按钮还在', s2 && s2.backBtn === 'visible')
    check('信封堆有信', s2 && s2.pileChildren > 0, s2 ? 'pile 子元素 ' + s2.pileChildren : '')
  }

  // 第 3 层：点最上面那封信
  const pile = await frame.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    const d = fr.contentDocument
    const items = [...d.querySelectorAll('#pile > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 })
    if (!items.length) return null
    // 取 z-index 最高 / 最靠前的那个
    const top = items[items.length - 1]
    const r = top.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), count: items.length, cls: top.className }
  })
  L('信封堆: ' + JSON.stringify(pile))
  if (pile) {
    await page.mouse.click(pile.x + pile.w / 2, pile.y + pile.h / 2)
    await sleep(4000)
    await shot('03-read')
    const s3 = await state()
    L('--- 第 3 层：点信后 ---')
    L(JSON.stringify(s3, null, 1))
    check('进到读信/撕封条', s3 && (s3.read === 'visible' || s3.text.includes('封')), s3 ? 'read=' + s3.read : '')
    check('返回按钮还在', s3 && s3.backBtn === 'visible')
  }

  // 第 4 层：逐层返回，看能不能干净地退回收藏
  L('\n--- 逐层返回 ---')
  for (let i = 0; i < 5; i++) {
    const backInfo = await frame.evaluate(() => {
      // 包内自己的返回
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return null
      const d = fr.contentDocument
      const w = fr.contentWindow
      const b = d.querySelector('#back')
      if (!b) return { none: true }
      const s = w.getComputedStyle(b)
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), visible: s.display !== 'none' && r.width > 4 }
    })
    if (!backInfo) { L('  包已关闭'); break }
    if (backInfo.none || !backInfo.visible) {
      L('  第 ' + (i + 1) + ' 次：包内没有可见返回按钮（可能在最外层）')
      break
    }
    L('  第 ' + (i + 1) + ' 次点包内返回: ' + JSON.stringify(backInfo))
    await page.mouse.click(backInfo.x + backInfo.w / 2, backInfo.y + backInfo.h / 2)
    await sleep(2500)
    const st = await state()
    L('    → ' + (st ? 'home=' + st.home + ' stack=' + st.stack + ' read=' + st.read + ' onScreen=' + JSON.stringify(st.onScreen) : '包已关闭'))
    await shot('0' + (4 + i) + '-back' + (i + 1))
  }

  // 最后点外壳返回
  const outer = await frame.evaluate(() => {
    const b = document.querySelector('#maPkgBack')
    if (!b) return null
    const r = b.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
  })
  if (outer) {
    await page.mouse.click(outer.x + outer.w / 2, outer.y + outer.h / 2)
    await sleep(2500)
    const st = await frame.evaluate(() => {
      const l = document.querySelector('#maPkgLayer')
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      return { layerHidden: l ? l.style.display === 'none' : true, shelfMode: f ? f.contentWindow.maFolders.mode : '?' }
    })
    check('外壳返回到收藏', st.layerHidden, JSON.stringify(st))
    await shot('09-back-to-shelf')
  }

  L('\n=== 错误 ===')
  L(errors.slice(0, 12).join('\n') || '(none)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
