const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-live-final'
const URL = process.argv[3] || 'https://b1sdclst20lx.app.qmuse.pub'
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

  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 160)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 160)) })
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 100)) })

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(16000)

  const frame = page.frames().find((f) => f.url() === 'about:srcdoc')
  check('QMuse 壳加载出 srcdoc iframe', !!frame)
  if (!frame) {
    L('frames: ' + page.frames().map((f) => f.url().slice(0, 60)).join(' | '))
    fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
    await browser.close(); return
  }

  const txt = async (n = 400) =>
    (await frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim())).slice(0, n)
  const clickT = async (w) =>
    frame.evaluate((w) => {
      const els = [...document.querySelectorAll('*')].filter(
        (el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8
      )
      if (els.length) { els[els.length - 1].click(); return true }
      return false
    }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  L('=== 落地页 ===')
  L(await txt(200))
  await shot('01-landing')

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)

  L('=== 聊天页 ===')
  L(await txt(250))
  check('进入聊天页', (await txt(400)).includes('陪伴'))

  await clickT('收藏')
  await sleep(8000)

  const info = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (!f) return null
    const d = f.contentDocument
    return {
      mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?',
      titles: [...d.querySelectorAll('.ptitle')].map((t) => t.textContent),
      total: d.querySelectorAll('.card').length
    }
  })
  check('收藏页加载', !!info, info ? JSON.stringify(info) : '')
  if (!info) {
    L('errors: ' + errors.join('\n'))
    fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
    await browser.close(); return
  }
  await shot('02-shelf')

  const folders = ['信件', '物品', '照片', '记忆']
  for (let i = 0; i < folders.length; i++) {
    const name = folders[i]
    L('\n=== ' + name + ' ===')

    await frame.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const w = f.contentWindow
      if (w.maFolders.mode === 'open') w.maFolders.toBoard()
    })
    await sleep(2000)

    const curIndex = () => frame.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      if (!folds.length) return -1
      let best = 0, bestD = Infinity
      folds.forEach((el, k) => {
        const r = el.getBoundingClientRect()
        const dx = Math.abs(r.x + r.width / 2 - 195)
        if (dx < bestD) { bestD = dx; best = k }
      })
      return best
    })
    for (let guard = 0; guard < 8; guard++) {
      const now = await curIndex()
      if (now === i || now < 0) break
      await page.mouse.move(300, 500)
      await page.mouse.down()
      await page.mouse.move(120, 500, { steps: 8 })
      await page.mouse.up()
      await sleep(1600)
    }
    await sleep(800)

    const home = await frame.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      let best = 0, bestD = Infinity
      folds.forEach((el, k) => {
        const r = el.getBoundingClientRect()
        const dx = Math.abs(r.x + r.width / 2 - 195)
        if (dx < bestD) { bestD = dx; best = k }
      })
      const titles = [...d.querySelectorAll('#carousel .ctitle')]
      return { mode: f.contentWindow.maFolders.mode, index: best, title: titles[best] ? titles[best].textContent : '?' }
    })
    check('切到「' + name + '」', home.index === i, '停在第 ' + home.index + ' 个（' + home.title + '）')
    await shot('f' + (i + 1) + '-home')

    await page.mouse.click(195, 500)
    await sleep(4500)
    const opened = await frame.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
      const cur = pages[0]
      const cards = cur ? [...cur.querySelectorAll('.card')] : []
      const vis = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
      return {
        mode: f.contentWindow.maFolders.mode,
        pageTitle: cur ? (cur.querySelector('.ptitle') || {}).textContent : '?',
        vis: vis.length,
        rects: vis.slice(0, 6).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
      }
    })
    check('「' + name + '」打开', opened.mode === 'open' && opened.vis > 0, '当前页=' + opened.pageTitle + ' 卡片 ' + opened.vis)
    await shot('f' + (i + 1) + '-open')

    if (opened.vis === 0) continue

    const t = opened.rects.find((r) => r.y > 100 && r.y < 700) || opened.rects[0]
    await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
    await sleep(10000)
    const pkg = await frame.evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { found: false }
      const d = fr.contentDocument
      const app = d.querySelector('#app')
      const appStyle = app ? fr.contentWindow.getComputedStyle(app) : null
      return {
        found: true,
        title: (document.querySelector('#maPkgTitle') || {}).textContent,
        frameRect: (() => { const r = fr.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
        text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 140) : '(no doc)',
        canvases: d ? d.querySelectorAll('canvas').length : -1,
        hasTabbar: d && d.querySelector('.tb') ? fr.contentWindow.getComputedStyle(d.querySelector('.tb')).display !== 'none' : false,
        appBorderRadius: appStyle ? appStyle.borderRadius : '?',
        appBoxShadow: appStyle ? (appStyle.boxShadow === 'none' ? 'none' : 'HAS') : '?',
        appBg: appStyle ? appStyle.backgroundColor : '?',
        bodyBg: d && d.body ? fr.contentWindow.getComputedStyle(d.body).backgroundColor : '?'
      }
    })
    check('  点卡片开包', pkg.found, pkg.found ? 'title=' + pkg.title : '')
    if (pkg.found) {
      check('  包内容渲染', pkg.text.length > 3 || pkg.canvases > 0, 'text=' + pkg.text.slice(0, 46).replace(/\n/g, '|'))
      check('  无底部 tab 残留', !pkg.hasTabbar)
      check('  无圆角外框', pkg.appBorderRadius === '0px', 'radius=' + pkg.appBorderRadius)
      check('  底色统一', pkg.bodyBg === 'rgb(244, 241, 250)' && (pkg.appBg === 'rgb(244, 241, 250)' || pkg.appBg === 'rgba(0, 0, 0, 0)'), 'app=' + pkg.appBg + ' body=' + pkg.bodyBg)
    }
    await shot('f' + (i + 1) + '-pkg')

    const back = await frame.evaluate(() => {
      const b = document.querySelector('#maPkgBack')
      if (!b) return null
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
    if (back) {
      await page.mouse.click(back.x + back.w / 2, back.y + back.h / 2)
      await sleep(2200)
      const st = await frame.evaluate(() => {
        const l = document.querySelector('#maPkgLayer')
        return { hidden: l ? l.style.display === 'none' : true }
      })
      check('  返回收藏', st.hidden)
    }
  }

  L('\n=== 页面错误 ===')
  L(errors.slice(0, 12).join('\n') || '(none)')
  L('=== HTTP >= 400 ===')
  L(bad.slice(0, 12).join('\n') || '(none)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
