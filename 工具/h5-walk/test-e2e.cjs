// 端到端测试：登录 → 建档 → 跳过访谈 → 收藏 → 三个包
// 用法: node test-e2e.cjs <输出目录> <URL>
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

const OUT = process.argv[2]
const URL = process.argv[3]

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox']
  })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0, 120)))

  await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })

  // 线上页面在 iframe（about:srcdoc）里，本地直出。
  // 平台浮标「使用 QMuse 创作」会先出现，不能拿它当加载完成的信号。
  let frame = null
  for (let i = 0; i < 40; i++) {
    await sleep(3000)
    frame = page.frames().find(f => f.url() === 'about:srcdoc')
    if (!frame) continue
    const t = await frame.evaluate(() => document.body.innerText.trim()).catch(() => '')
    if (t.includes('Make Again') || t.includes('开始') || t.includes('陪伴')) break
    frame = null
  }
  if (!frame) { console.log('没有可用 frame'); await browser.close(); return }
  console.log('首屏: ' + (await frame.evaluate(() => document.body.innerText.replace(/\n+/g, ' ').trim().slice(0, 60))))

  const clickT = (w) => frame.evaluate((w) => {
    const els = [...document.querySelectorAll('*')]
      .filter(el => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const txt = () => frame.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 200))

  // 走到跳过访谈
  for (const s of ['开始', '嗯，我在', 'M', '我准备好了']) { await clickT(s); await sleep(2800) }
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('小满'); await sleep(400)
  await clickT('好了'); await sleep(3500)
  await clickT('一段感情'); await sleep(800); await clickT('下一步'); await sleep(3200)
  await clickT('嗯，谢谢你'); await sleep(2800)
  await frame.evaluate(() => {
    const el = [...document.querySelectorAll('input')].find(e => e.getBoundingClientRect().width > 8)
    if (el) { el.focus(); el.click() }
  })
  await page.keyboard.type('阿远'); await sleep(400); await clickT('下一步'); await sleep(3200)
  await clickT('好，我们约定'); await sleep(2800)
  await clickT('不用了，直接开始'); await sleep(3200)
  await clickT('现在不想聊，直接开始'); await sleep(1600)
  await frame.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(e => (e.innerText || '').trim() === '直接开始')
    if (b) b.click()
  })
  await sleep(4500)
  console.log('主界面: ' + (await txt()).slice(0, 60).replace(/\n/g, ' '))

  // 进收藏
  const gotCollect = await frame.evaluate(() => {
    const b = document.querySelector('.tb-collect')
    if (b) { b.click(); return true }
    return false
  })
  console.log('点收藏按钮: ' + gotCollect)
  await sleep(4000)
  await page.screenshot({ path: OUT + '/e1-收藏.png' })
  console.log('\n收藏页: ' + (await txt()).replace(/\n/g, ' / '))

  // 三个挂件
  // 注意：聊天页顶部也有 data-key（陪伴/回忆页签），必须先限定在收藏页里找，
  // 否则会点到隐藏的那个，表现为「点了没反应」。
  // 线上页面在 iframe 里，所以要在 frame 内查询，不是外层 document。
  const clickPeg = (key) => frame.evaluate((k) => {
    const page = [...document.querySelectorAll('.ma-native-page')]
      .find(p => !p.hidden && p.dataset.route === 'pages/collection/collection')
    if (!page) return 'no collection page'
    const peg = page.querySelector(`.peg[data-key="${k}"]`)
    if (!peg) return 'no peg'
    peg.click()
    return 'ok'
  }, key)

  const results = []
  for (const [key, name] of [['letters', '信箱'], ['photos', '照片墙'], ['memories', '时光相册']]) {
    console.log(`\n点 ${name}: ` + await clickPeg(key))

    let ok = false
    for (let i = 0; i < 8; i++) {
      await sleep(2500)
      const state = await frame.evaluate(() => {
        const pages = [...document.querySelectorAll('.ma-native-page')].filter(p => !p.hidden)
        const pkg = document.querySelector('.pkg')
        const frame = document.querySelector('[data-pkg] iframe')
        return {
          route: pages.map(p => p.dataset.route).join('|'),
          kicker: pkg ? (pkg.querySelector('.pkg-kicker')?.innerText || '') : '',
          inner: frame && frame.contentDocument ? frame.contentDocument.body.innerText.slice(0, 60).replace(/\n/g, ' ') : ''
        }
      })
      if (state.kicker && state.inner) {
        console.log(`\n=== ${name} ✅ ===`)
        console.log('  标题: ' + state.kicker)
        console.log('  内容: ' + state.inner)
        await page.screenshot({ path: `${OUT}/e2-${key}.png` })
        ok = true
        break
      }
    }
    if (!ok) {
      console.log(`\n=== ${name} ❌ 打不开 ===`)
      await page.screenshot({ path: `${OUT}/e2-${key}-fail.png` })
    }
    results.push([name, ok])

    // 返回收藏
    await frame.evaluate(() => {
      const b = document.querySelector('.pkg-back')
      if (b) b.click()
    })
    await sleep(2500)
  }

  console.log('\n=== 汇总 ===')
  for (const [n, ok] of results) console.log(`  ${n}: ${ok ? '✅' : '❌'}`)
  console.log('错误: ' + (errs.length ? errs.slice(0, 3).join(' || ') : '无'))
  await browser.close()
})()

