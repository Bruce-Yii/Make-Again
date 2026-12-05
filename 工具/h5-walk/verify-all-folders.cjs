const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const http = require('http')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-verify-4'
const ROOT = 'D:\\12412\\作品库\\Make Again\\源码'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const DEMO_INJECT = '<script>window.__MA_DEMO__=true</script>'
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.webp': 'image/webp' }

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1')
      let name = decodeURIComponent(url.pathname)
      if (name === '/' || name === '') name = '/Make-Again-H5.html'
      const file = path.join(ROOT, name)
      if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('forbidden') }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end('not found') }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' })
        if (name.endsWith('.html')) return res.end(data.toString('utf8').replace('<body>', '<body>' + DEMO_INJECT))
        res.end(data)
      })
    })
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }))
  })
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }
  let pass = 0, fail = 0
  const check = (name, ok, detail) => {
    if (ok) { pass++; L('  ✅ ' + name + (detail ? ' — ' + detail : '')) }
    else { fail++; L('  ❌ ' + name + (detail ? ' — ' + detail : '')) }
  }

  const { server, port } = await startServer()
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERR ' + String(e).slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 200)) })

  await page.goto('http://127.0.0.1:' + port + '/Make-Again-H5.html', { waitUntil: 'networkidle2', timeout: 120000 })
  await sleep(3000)
  const clickT = async (w) => page.evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await page.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(7000)

  // 逐个文件夹走一遍：打开 → 点第一张卡 → 检查包 → 返回
  const folders = ['信件', '物品', '照片', '记忆']
  for (let i = 0; i < folders.length; i++) {
    const name = folders[i]
    L('\n=== 文件夹 ' + (i + 1) + '：' + name + ' ===')

    // 回到首页态（如果还在 open，先收起）
    await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const w = f.contentWindow
      if (w.maFolders.mode === 'open') w.maFolders.toBoard()
    })
    await sleep(2000)
    // 首页态左右滑动切到第 i 个文件夹。每次滑完读实际停在第几页，
    // 不够就再滑一次（弹簧动画有惯性，一次滑动不一定走一格）。
    const curIndex = () => page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const pages = [...d.querySelectorAll('.page')]
      // 首页态的文件夹在 #carousel 里，用 .fold 的 x 判断
      const folds = [...d.querySelectorAll('#carousel .fold')]
      if (!folds.length) return -1
      let best = 0, bestD = Infinity
      folds.forEach((el, k) => { const dx = Math.abs(el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2 - 195); if (dx < bestD) { bestD = dx; best = k } })
      return best
    })
    for (let guard = 0; guard < 8; guard++) {
      const now = await curIndex()
      if (now === i) break
      if (now < 0) break
      await page.mouse.move(300, 500)
      await page.mouse.down()
      await page.mouse.move(120, 500, { steps: 8 })
      await page.mouse.up()
      await sleep(1600)
    }
    await sleep(800)

    const home = await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      let best = 0, bestD = Infinity
      folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bestD) { bestD = dx; best = k } })
      const titles = [...d.querySelectorAll('#carousel .ctitle')]
      return {
        mode: f.contentWindow.maFolders.mode,
        index: best,
        title: titles[best] ? titles[best].textContent : '?'
      }
    })
    check('切到「' + name + '」', home.index === i, 'mode=' + home.mode + ' 停在第 ' + home.index + ' 个（' + home.title + '）')
    await shot('f' + (i + 1) + '-home')

    // 打开
    await page.mouse.click(195, 500)
    await sleep(4000)
    const opened = await page.evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      // 只看当前页（x 在屏幕内）的卡片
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
    check('「' + name + '」能打开', opened.mode === 'open', '当前页=' + opened.pageTitle + ' 可见卡片 ' + opened.vis)
    await shot('f' + (i + 1) + '-open')

    if (opened.vis === 0) { fail++; L('  ❌ 没有可点的卡片'); continue }

    // 点第一张在屏幕内的卡片
    const t = opened.rects.find((r) => r.y > 100 && r.y < 700) || opened.rects[0]
    await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
    await sleep(9000)

    const pkg = await page.evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return { found: false }
      const d = fr.contentDocument
      const app = d.querySelector('#app')
      const appStyle = app ? fr.contentWindow.getComputedStyle(app) : null
      return {
        found: true,
        title: (document.querySelector('#maPkgTitle') || {}).textContent,
        frameRect: (() => { const r = fr.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } })(),
        text: d && d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 160) : '(no doc)',
        canvases: d ? d.querySelectorAll('canvas').length : -1,
        imgs: d ? d.querySelectorAll('img').length : -1,
        hasTabbar: d ? !!d.querySelector('.tb') && fr.contentWindow.getComputedStyle(d.querySelector('.tb')).display !== 'none' : false,
        appBorderRadius: appStyle ? appStyle.borderRadius : '?',
        appBoxShadow: appStyle ? (appStyle.boxShadow === 'none' ? 'none' : 'HAS') : '?',
        appWidth: app ? app.clientWidth : -1,
        appHeight: app ? app.clientHeight : -1,
        appBg: appStyle ? appStyle.backgroundColor : '?',
        bodyBg: d && d.body ? fr.contentWindow.getComputedStyle(d.body).backgroundColor : '?'
      }
    })
    check('「' + name + '」点卡片开包', pkg.found, pkg.found ? 'title=' + pkg.title : '')
    if (pkg.found) {
      check('  包内容渲染', pkg.text.length > 3 || pkg.canvases > 0, 'text=' + pkg.text.slice(0, 50).replace(/\n/g, '|') + ' canvas=' + pkg.canvases)
      check('  无底部 tab 残留', !pkg.hasTabbar)
      check('  无圆角外框', pkg.appBorderRadius === '0px', 'radius=' + pkg.appBorderRadius)
      check('  无外框阴影', pkg.appBoxShadow === 'none', 'shadow=' + pkg.appBoxShadow)
      check('  #app 撑满 iframe', pkg.appWidth >= pkg.frameRect.w - 2 && pkg.appHeight >= pkg.frameRect.h - 2, 'app=' + pkg.appWidth + 'x' + pkg.appHeight + ' frame=' + JSON.stringify(pkg.frameRect))
      check('  底色统一到收藏页淡紫', pkg.bodyBg === 'rgb(244, 241, 250)' && (pkg.appBg === 'rgb(244, 241, 250)' || pkg.appBg === 'rgba(0, 0, 0, 0)'), 'appBg=' + pkg.appBg + ' bodyBg=' + pkg.bodyBg)
    }
    await shot('f' + (i + 1) + '-pkg')

    // 返回
    const back = await page.evaluate(() => {
      const b = document.querySelector('#maPkgBack')
      if (!b) return null
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
    })
    if (back) {
      await page.mouse.click(back.x + back.w / 2, back.y + back.h / 2)
      await sleep(2200)
      const st = await page.evaluate(() => {
        const f = document.querySelector('[data-pkg="shelf"] iframe')
        return { mode: f.contentWindow.maFolders.mode, layerHidden: document.querySelector('#maPkgLayer').style.display === 'none' }
      })
      check('  返回收藏', st.layerHidden, 'mode=' + st.mode)
    }
  }

  L('\n=== 错误 ===')
  L(errors.slice(0, 15).join('\n') || '(none)')
  L('\n=== 结果: ' + pass + ' 通过 / ' + fail + ' 失败 ===')
  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close(); server.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
