const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-mailbox-back'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const log = []
  const L = (s) => { log.push(s); console.log(s) }

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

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
  const cdp = await page.createCDPSession()
  async function tap(x, y, holdMs = 80) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(holdMs)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => { const el = [...document.querySelectorAll('input')].find((e) => e.getBoundingClientRect().width > 8); if (el) { el.focus(); el.click() } })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('以后慢慢聊'); await sleep(1600)
  await clickT('先进去'); await sleep(5500)
  await clickT('收藏'); await sleep(8000)
  await page.mouse.click(195, 500)
  await sleep(4500)
  const cards = await frame.evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    const d = f.contentDocument
    const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
    const cur = pages[0]
    return [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 }).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } })
  })
  const t = cards[1] || cards[0]
  await page.mouse.click(t.x + t.w / 2, t.y + t.h / 2)
  await sleep(9000)

  // 读 busy 状态：信箱的 busy 是脚本顶层 let，读不到。
  // 改用间接信号：#back 的 onclick 里 if(busy) return，
  // 所以连续点返回，统计点几次才真正生效。
  const state = () => frame.evaluate(() => {
    const fr = document.querySelector('#maPkgFrame')
    if (!fr) return null
    const d = fr.contentDocument
    const w = fr.contentWindow
    const vis = (sel) => { const el = d.querySelector(sel); if (!el) return 'missing'; const s = w.getComputedStyle(el); return (s.display === 'none' || s.visibility === 'hidden' || el.offsetWidth === 0) ? 'hidden' : 'visible' }
    return {
      read: vis('#read'), stack: vis('#stack'), home: vis('#home'),
      readOn: d.querySelector('#read') ? d.querySelector('#read').classList.contains('on') : false,
      backHidden: d.querySelector('#back') ? d.querySelector('#back').classList.contains('hide') : true,
      bar: (() => { const b = d.querySelector('#bar'); return b ? b.innerText.replace(/\s+/g, ' ').trim().slice(0, 40) : '' })(),
      // 有没有正在跑的动画
      runningAnims: d.getAnimations ? d.getAnimations().filter((a) => a.playState === 'running').length : -1
    }
  })

  // 点邮筒
  const mbox = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#mbox').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(mbox.x, mbox.y)
  await sleep(3500)

  // 点当前信
  const letter = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const cur = d.querySelector('#pile .it.cur')
    const r = cur.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(letter.x, letter.y)

  // 关键实验：立刻点返回（动画中）vs 等 4 秒后点返回
  L('=== 实验 A：读信后立刻点返回（动画进行中） ===')
  await sleep(300)
  let st = await state()
  L('点返回前: ' + JSON.stringify(st))
  const backPos = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#back').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(backPos.x, backPos.y)
  await sleep(2500)
  st = await state()
  L('立刻点返回后: ' + JSON.stringify(st))
  L('  read 还在吗: ' + (st.readOn ? '是（返回被 busy 挡住）' : '否（返回生效）'))
  await shot('01-immediate-back')

  L('\n=== 实验 B：等动画结束后点返回 ===')
  await sleep(5000)
  st = await state()
  L('点返回前: ' + JSON.stringify(st))
  const backPos2 = await frame.evaluate(() => {
    const d = document.querySelector('#maPkgFrame').contentDocument
    const r = d.querySelector('#back').getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  await tap(backPos2.x, backPos2.y)
  await sleep(3000)
  st = await state()
  L('等够再点返回后: ' + JSON.stringify(st))
  L('  read 还在吗: ' + (st.readOn ? '是（还是被挡）' : '否（返回生效）'))
  await shot('02-delayed-back')

  // 再点一次看能不能回到邮筒首页
  L('\n=== 再点返回（回信封堆 → 邮筒） ===')
  for (let i = 0; i < 3; i++) {
    const bp = await frame.evaluate(() => {
      const fr = document.querySelector('#maPkgFrame')
      if (!fr) return null
      const d = fr.contentDocument
      const b = d.querySelector('#back')
      if (!b || b.classList.contains('hide')) return { hidden: true }
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (!bp || bp.hidden) { L('  返回按钮已隐藏（到最外层了）'); break }
    await tap(bp.x, bp.y)
    await sleep(3000)
    st = await state()
    L('  第 ' + (i + 1) + ' 次: read=' + st.read + ' stack=' + st.stack + ' home=' + st.home + ' backHidden=' + st.backHidden)
    await shot('0' + (3 + i) + '-back-' + (i + 1))
  }

  fs.writeFileSync(path.join(OUT, 'report.txt'), log.join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
