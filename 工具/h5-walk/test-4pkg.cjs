const puppeteer = require('puppeteer-core')
const fs = require('fs')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const OUT = process.argv[2]
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,120)))
  await page.goto(process.argv[3], { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')

  const results = []
  for (const [kind, name, expect] of [
    ['letters', '信件', '信 箱'],
    ['items', '物品', '照 片 墙'],
    ['photos', '照片', '照 片 墙'],
    ['memories', '记忆', '时 光 相 册']
  ]) {
    // 展开
    await fr.evaluate((k) => window.maFolders && window.maFolders.openKind(k), kind)
    await sleep(3500)
    // 点第一张卡
    await fr.evaluate((k) => {
      const f = folders.find(x => x.key === k)
      if (!f) return
      const cards = [...f.pg.cards.values()]
      const c = cards.find(x => x.ph.pkg)
      if (c && c.el) c.el.click()
    }, kind)
    await sleep(7000)

    const layer = await page.evaluate(() => {
      const l = document.getElementById('maPkgLayer')
      if (!l || l.style.display !== 'flex') return null
      return { title: l.querySelector('#maPkgTitle')?.textContent, src: l.querySelector('#maPkgFrame')?.src?.split('/').pop() }
    })
    const ok = layer && layer.title === expect
    console.log(`${name}: ${ok ? '✅' : '❌'} ${JSON.stringify(layer)}`)
    results.push([name, ok])
    await page.screenshot({ path: `${OUT}/q-${kind}.png` })

    // 关闭
    await page.evaluate(() => document.getElementById('maPkgBack')?.click())
    await sleep(2500)
  }
  console.log('\n=== 汇总 ===')
  results.forEach(([n, ok]) => console.log(`  ${n}: ${ok ? '✅' : '❌'}`))
  console.log('错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
