const puppeteer = require('puppeteer-core')
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
;(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--no-sandbox','--allow-file-access-from-files'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, isMobile: true })
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0,150)))
  await page.goto(process.argv[2], { waitUntil: 'load', timeout: 60000 })
  await sleep(6000)
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('*')].filter(e => (e.innerText||'').trim() === '收藏' && e.getBoundingClientRect().width > 10)
    if (els.length) els[els.length-1].click()
  })
  await sleep(5000)
  const fr = page.frames().find(f => f.url() === 'about:srcdoc')

  await fr.evaluate(() => window.maFolders && window.maFolders.openKind('letters'))
  await sleep(4000)

  await fr.evaluate(() => {
    const f = folders.find(x => x.key === 'letters')
    const cards = [...f.pg.cards.values()]
    const c = cards.find(x => x.ph.pkg)
    if (c && c.el) c.el.click()
  })
  await sleep(6000)

  const layer = await page.evaluate(() => {
    const l = document.getElementById('maPkgLayer')
    if (!l) return null
    const frame = l.querySelector('#maPkgFrame')
    return { display: l.style.display, title: l.querySelector('#maPkgTitle')?.textContent, src: frame?.src }
  })
  console.log('子界面层: ' + JSON.stringify(layer))

  // 看 iframe 里有没有内容
  const frames = page.frames().map(f => f.url().slice(-30))
  console.log('frames: ' + frames.join(' | '))

  const pkgFrame = page.frames().find(f => f.url().includes('pkg-mailbox'))
  if (pkgFrame) {
    const t = await pkgFrame.evaluate(() => document.body.innerText.replace(/\n{2,}/g,'\n').trim().slice(0,150))
    console.log('信箱内容: ' + t)
  } else {
    console.log('信箱 iframe 没找到（file:// 下可能被拦）')
  }
  console.log('错误: ' + (errs.length ? errs.slice(0,3).join(' || ') : '无'))
  await browser.close()
})()
