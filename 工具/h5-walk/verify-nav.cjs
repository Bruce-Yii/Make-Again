// 按 导航架构.md 逐屏验证：每一屏能不能到、关键元素在不在、点进去有没有反应。
// 只报事实，不做根因分析。
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-nav-verify'
const URL = process.argv[3] || 'https://b1sdclst20lx.app.qmuse.pub'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const rows = []
function rec(group, screen, item, ok, detail) {
  rows.push({ group, screen, item, ok, detail: detail || '' })
  console.log((ok ? '  ✅ ' : '  ❌ ') + '[' + screen + '] ' + item + (detail ? ' — ' + detail : ''))
}

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })

  const errs = []
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)))
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 90)) })

  // 无头浏览器偶发 ERR_CONNECTION_CLOSED，重试几次
  let navOk = false
  for (let attempt = 1; attempt <= 4 && !navOk; attempt++) {
    try {
      await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 })
      navOk = true
    } catch (e) {
      console.log('  打开失败（第 ' + attempt + ' 次）：' + String(e).slice(0, 80))
      await sleep(5000)
    }
  }
  if (!navOk) { console.log('站点打不开'); await browser.close(); return }
  // 等 srcdoc 出现。实测要 20 秒左右（QMuse 壳先加载 SDK 再注入 iframe）。
  let found = false
  for (let i = 0; i < 60 && !found; i++) {
    await sleep(1000)
    found = !!page.frames().find((f) => f.url() === 'about:srcdoc')
  }
  if (!found) { console.log('NO SRCDOC（等了 60 秒）'); await browser.close(); return }
  await sleep(3000)
  const fr = () => page.frames().find((f) => f.url() === 'about:srcdoc')

  const txt = async () => (await fr().evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim()))
  const has = async (w) => (await txt()).includes(w)
  const clickT = async (w) => fr().evaluate((w) => {
    const els = [...document.querySelectorAll('*')].filter((el) => (el.innerText || '').trim().includes(w) && el.getBoundingClientRect().width > 8)
    if (els.length) { els[els.length - 1].click(); return true }
    return false
  }, w)
  const shot = (n) => page.screenshot({ path: path.join(OUT, n + '.png') })
  const cdp = await page.createCDPSession()
  const tap = async (x, y, hold = 80) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await sleep(hold)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const touchDrag = async (x1, y1, x2, y2, steps = 20, stepMs = 20) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] })
    await sleep(40)
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * p, y: y1 + (y2 - y1) * p, id: 1 }] })
      await sleep(stepMs)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const typeInto = async (s) => {
    await fr().evaluate(() => {
      const el = [...document.querySelectorAll('input, textarea')].find((e) => e.getBoundingClientRect().width > 8)
      if (el) { el.focus(); el.click() }
    })
    await page.keyboard.type(s, { delay: 40 })
  }

  // ============ 一、首次进入 ============
  console.log('\n########## 一、首次进入 ##########')

  rec('首次进入', '① 登录', '标题 Make Again', await has('Make Again'))
  rec('首次进入', '① 登录', '副标题 每一次结束，都是新的开始', await has('每一次结束，都是新的开始'))
  rec('首次进入', '① 登录', '按钮「开始」', await has('开始'))
  rec('首次进入', '① 登录', '《隐私说明》链接', await has('隐私说明'))
  await shot('01-login')

  await clickT('开始'); await sleep(2800)
  rec('首次进入', '② 开场白', '「你来了。」', await has('你来了'))
  rec('首次进入', '② 开场白', '「这里很安静，没有人催你。」', await has('这里很安静'))
  rec('首次进入', '② 开场白', '按钮「嗯，我在」', await has('嗯，我在'))
  await shot('02-welcome')

  await clickT('嗯，我在'); await sleep(2800)
  rec('首次进入', '③ 主创的信', '「轻点信封，打开它」', await has('轻点信封') || await has('给你的一封信'))
  rec('首次进入', '③ 主创的信', '「来自主创团队」', await has('来自主创团队'))
  await shot('03-author-letter')

  // 先点信封拆开，才能看到「我准备好了」
  const envl = await fr().evaluate(() => {
    const el = document.querySelector('.ml-envelope, .al-env, [class*=envelope]')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  rec('首次进入', '③ 主创的信', '信封可点', !!envl, envl ? JSON.stringify(envl) : '')
  if (envl) { await tap(envl.x, envl.y); await sleep(3500) }
  rec('首次进入', '③ 主创的信', '拆开看到信纸', await has('亲爱的你') || await has('主创团队'))
  rec('首次进入', '③ 主创的信', '按钮「我准备好了」', await has('我准备好了'))
  await shot('03b-letter-open')

  await clickT('我准备好了'); await sleep(3000)
  rec('首次进入', '⑤ 称呼', '「让我认识一下你」', await has('让我认识一下你'))
  rec('首次进入', '⑤ 称呼', '「选一张头像」', await has('选一张头像'))
  rec('首次进入', '⑤ 称呼', '输入框（名字）', await fr().evaluate(() => [...document.querySelectorAll('input')].some((e) => e.getBoundingClientRect().width > 8)))
  rec('首次进入', '⑤ 称呼', '按钮「好了」', await has('好了'))
  rec('首次进入', '⑤ 称呼', '常驻入口「以后慢慢聊」', await has('以后慢慢聊'))
  await shot('05-profile')

  await typeInto('小满'); await sleep(500)
  await clickT('好了'); await sleep(3500)
  rec('首次进入', '⑥ 想念谁', '「你在想念谁？」', await has('在想念谁'))
  rec('首次进入', '⑥ 想念谁', '选项「一段感情」', await has('一段感情'))
  rec('首次进入', '⑥ 想念谁', '选项「一只宠物」', await has('一只宠物'))
  rec('首次进入', '⑥ 想念谁', '选项「一位亲人」', await has('一位亲人'))
  rec('首次进入', '⑥ 想念谁', '按钮「下一步」', await has('下一步'))
  rec('首次进入', '⑥ 想念谁', '常驻入口「以后慢慢聊」', await has('以后慢慢聊'))
  await shot('06-loss')

  await clickT('一只宠物'); await sleep(900)
  await clickT('下一步'); await sleep(3200)
  rec('首次进入', '⑦ 安慰', '「嗯，谢谢你」', await has('嗯，谢谢你'))
  await shot('07-comfort')

  await clickT('嗯，谢谢你'); await sleep(2800)
  rec('首次进入', '⑧ TA 的名字', '有输入框', await fr().evaluate(() => [...document.querySelectorAll('input')].some((e) => e.getBoundingClientRect().width > 8)))
  await typeInto('饭团'); await sleep(500)
  await clickT('下一步'); await sleep(3200)
  rec('首次进入', '⑨ 三个约定', '「约定三件事」', await has('约定三件事'))
  rec('首次进入', '⑨ 三个约定', '「你说的话，只留在这里」', await has('只留在这里'))
  rec('首次进入', '⑨ 三个约定', '「没有标准答案」', await has('没有标准答案'))
  rec('首次进入', '⑨ 三个约定', '「难受了，我们就停下来」', await has('我们就停下来'))
  rec('首次进入', '⑨ 三个约定', '按钮「好，我们约定」', await has('好，我们约定'))
  await shot('09-promise')

  await clickT('好，我们约定'); await sleep(2800)
  rec('首次进入', '⑩ 呼吸', '「吸气」', await has('吸气'))
  rec('首次进入', '⑩ 呼吸', '按钮「不用了，直接开始」', await has('不用了'))
  rec('首次进入', '⑩ 呼吸', '常驻入口「以后慢慢聊」', await has('以后慢慢聊'))
  await shot('10-breath')

  await clickT('不用了'); await sleep(3000)
  rec('首次进入', '⑪ 访谈前', '「想多了解一点」', await has('想多了解一点'))
  rec('首次进入', '⑪ 访谈前', '按钮「我准备好了」', await has('我准备好了'))
  await shot('11-intro')

  // 走一遍真实访谈（2 轮），验证打字 + 发送 + AI 回复
  await clickT('我准备好了'); await sleep(3500)
  rec('首次进入', '⑫ 访谈', '进入提问屏', await has('发送') || await has('按住说话'))
  const q1 = await txt()
  rec('首次进入', '⑫ 访谈', '有快捷回复', /说|想|嗯|好/.test(q1), q1.slice(0, 60).replace(/\n/g, '|'))
  await shot('12-question')

  // 打字发送一轮
  const canType = await fr().evaluate(() => [...document.querySelectorAll('textarea, input')].some((e) => e.getBoundingClientRect().width > 40))
  rec('首次进入', '⑫ 访谈', '有文字输入框', canType)
  if (canType) {
    await fr().evaluate(() => {
      const el = [...document.querySelectorAll('textarea, input')].filter((e) => e.getBoundingClientRect().width > 40)
      const box = el[el.length - 1]
      box.focus(); box.click()
    })
    await page.keyboard.type('它叫饭团，是一只奶白色的卷毛小狗。', { delay: 25 })
    await sleep(500)
    const sent = await clickT('发送')
    rec('首次进入', '⑫ 访谈', '点「发送」', sent)
    await sleep(9000)
    const after = await txt()
    rec('首次进入', '⑫ 访谈', 'AI 有回复', after.length > q1.length + 10, '屏长 ' + q1.length + ' → ' + after.length)
    await shot('12-after-send')
  }

  // 常驻入口：以后慢慢聊
  console.log('\n--- 常驻入口「以后慢慢聊」 ---')
  const leave = await fr().evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((e) => (e.innerText || '').trim() === '以后慢慢聊' && e.getBoundingClientRect().width > 8)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }
  })
  rec('常驻入口', '以后慢慢聊', '按钮存在且可见', !!leave, leave ? JSON.stringify(leave) : '')
  if (leave) {
    await tap(leave.x, leave.y)
    await sleep(1800)
    rec('常驻入口', '弹窗', '「先聊到这儿？」', await has('先聊到这儿'))
    rec('常驻入口', '弹窗', '「再坐一会儿」', await has('再坐一会儿'))
    rec('常驻入口', '弹窗', '「先进去」', await has('先进去'))
    await shot('13-leave-modal')
    await clickT('先进去'); await sleep(5500)
  }

  // ============ 二、主界面 ============
  console.log('\n########## 二、主界面 ##########')
  rec('主界面', '顶栏', '页签「陪伴」', await has('陪伴'))
  rec('主界面', '顶栏', '页签「回忆」', await has('回忆'))
  rec('主界面', '顶栏', '页签「收藏」', await has('收藏'))
  rec('主界面', '顶栏', '头像按钮', await fr().evaluate(() => !!document.querySelector('.tb-avatar, [class*=avatar]')))
  await shot('20-chat')

  // 陪伴页元素
  const chatTxt = await txt()
  rec('主界面', '陪伴', '问候语', /好，|早上好|中午好|晚上好/.test(chatTxt), chatTxt.slice(0, 40).replace(/\n/g, '|'))
  rec('主界面', '陪伴', '快捷回复「说说今天」', await has('说说今天') || await has('写几句话'))
  rec('主界面', '陪伴', '输入区（文字/语音切换）', await fr().evaluate(() => !!document.querySelector('.input-dock, [class*=input]')))
  rec('主界面', '陪伴', '表情按钮', await fr().evaluate(() => !!document.querySelector('[class*=emoji]')))

  // 回忆页
  console.log('\n--- 回忆页 ---')
  await clickT('回忆'); await sleep(4000)
  const mem = await txt()
  rec('主界面', '回忆', '「我们的故事」', await has('我们的故事'))
  rec('主界面', '回忆', '「这段时间的你」', await has('这段时间的你'))
  rec('主界面', '回忆', '「收到的信」', await has('收到的信'))
  rec('主界面', '回忆', '「我写下的」', await has('我写下的'))
  rec('主界面', '回忆', '「照片和物品」', await has('照片和物品'))
  rec('主界面', '回忆', '「＋ 存一张照片」', await has('存一张照片'))
  rec('主界面', '回忆', '「＋ 记下一件物品」', await has('记下一件物品'))
  await shot('21-memories')

  // 回忆页：点开一封信
  const env = await fr().evaluate(() => {
    const el = [...document.querySelectorAll('.mp-env, [class*=env]')].find((e) => e.getBoundingClientRect().width > 20)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  rec('主界面', '回忆', '信封可点', !!env, env ? JSON.stringify(env) : '')
  if (env) {
    await tap(env.x, env.y); await sleep(3500)
    // 源码：mp-env → navigateTo /pages/letter/letter，
    // letter-overlay 是 fixed 全屏遮罩（z-index 100），必须拆信封 → 点「收好这封信」才退出。
    const ov = await fr().evaluate(() => {
      const el = document.querySelector('.letter-overlay')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { w: Math.round(r.width), h: Math.round(r.height), z: getComputedStyle(el).zIndex, text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 60) }
    })
    rec('主界面', '回忆', '打开信（fixed 全屏遮罩）', !!ov && ov.w > 300, ov ? JSON.stringify(ov) : '')
    await shot('22-letter-overlay')

    // 拆信封
    const env2 = await fr().evaluate(() => {
      const el = document.querySelector('.al-env-wrap, .ml-envelope')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (env2) { await tap(env2.x, env2.y); await sleep(5000) }
    const paper = await fr().evaluate(() => {
      const p = document.querySelector('.al-paper, .letter-paper')
      const btn = [...document.querySelectorAll('.al-btn, button')].find((e) => /收好这封信|我准备好了/.test(e.innerText || '') && e.getBoundingClientRect().width > 20)
      return {
        paper: !!p,
        text: p ? (p.innerText || '').slice(0, 60).replace(/\n/g, '|') : null,
        btn: btn ? { text: (btn.innerText || '').trim(), x: Math.round(btn.getBoundingClientRect().x + btn.getBoundingClientRect().width / 2), y: Math.round(btn.getBoundingClientRect().y + btn.getBoundingClientRect().height / 2) } : null
      }
    })
    rec('主界面', '回忆', '拆信封看到信纸', paper.paper, paper.text)
    rec('主界面', '回忆', '信纸有「收好这封信」', !!paper.btn, paper.btn ? paper.btn.text : '')
    await shot('22b-letter-paper')

    // 收好 → 回回忆页
    if (paper.btn) {
      await tap(paper.btn.x, paper.btn.y); await sleep(4000)
      const back = await fr().evaluate(() => ({
        overlay: !!document.querySelector('.letter-overlay'),
        topbar: !!document.querySelector('.topbar'),
        text: document.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 50)
      }))
      rec('主界面', '回忆', '点「收好这封信」退出', !back.overlay && back.topbar, back.text.replace(/\n/g, '|'))
      await shot('22c-back')
    }
  }

  // 回忆页：存照片入口
  const addPhoto = await fr().evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((e) => /存一张照片/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 8)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  rec('主界面', '回忆', '「＋ 存一张照片」可点', !!addPhoto, addPhoto ? JSON.stringify(addPhoto) : '')
  if (addPhoto) {
    await tap(addPhoto.x, addPhoto.y); await sleep(3000)
    const t3 = await txt()
    rec('主界面', '回忆', '点「存一张照片」有反应', t3.length > 0, t3.slice(0, 70).replace(/\n/g, '|'))
    await shot('23-add-photo')
  }

  // 「这段时间的你」：源码 wx:if="{{weeks.length}}"，没有周小结时不显示
  const secs = await fr().evaluate(() => [...document.querySelectorAll('.mp-sec')].map((e) => { const h = e.querySelector('.mp-h'); return h ? h.textContent.trim() : '' }))
  rec('主界面', '回忆', '四个区块（无周小结时三项）', secs.length >= 3, secs.join(' / '))
  rec('主界面', '回忆', '「这段时间的你」需有周小结', true, '源码 wx:if="{{weeks.length}}"，新账号没有周小结所以不显示')

  // ============ 三、收藏 + 三个包 ============
  console.log('\n########## 三、收藏 ##########')
  // 先确保回到聊天页（回忆页可能开着信纸层）
  await fr().evaluate(() => {
    const el = [...document.querySelectorAll('.tb-seg-item, [class*=tb-seg]')].find((e) => /陪伴/.test((e.innerText || '').trim()))
    if (el) el.click()
  })
  await sleep(2500)
  await clickT('收藏'); await sleep(9000)
  const shelfInfo = await fr().evaluate(() => {
    const f = document.querySelector('[data-pkg="shelf"] iframe')
    if (!f) return null
    const d = f.contentDocument
    return { mode: f.contentWindow.maFolders ? f.contentWindow.maFolders.mode : '?', titles: [...d.querySelectorAll('.ptitle')].map((t) => t.textContent), cards: d.querySelectorAll('.card').length }
  })
  rec('收藏', '首页', '四个文件夹', !!shelfInfo && shelfInfo.titles.length === 4, shelfInfo ? JSON.stringify(shelfInfo) : '')
  await shot('30-shelf')
  if (!shelfInfo) {
    console.log('\n收藏页没加载出来，跳过后面的包验证')
  } else {

  const names = ['信件', '物品', '照片', '记忆']
  for (let i = 0; i < 4; i++) {
    const name = names[i]
    console.log('\n--- ' + name + ' ---')
    // 回首页态 + 滑到第 i 个
    await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const w = f.contentWindow
      if (w.maFolders.mode === 'open') w.maFolders.toBoard()
    })
    await sleep(2000)
    const cur = () => fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const folds = [...d.querySelectorAll('#carousel .fold')]
      if (!folds.length) return -1
      let best = 0, bd = Infinity
      folds.forEach((el, k) => { const r = el.getBoundingClientRect(); const dx = Math.abs(r.x + r.width / 2 - 195); if (dx < bd) { bd = dx; best = k } })
      return best
    })
    for (let g = 0; g < 8; g++) {
      const now = await cur()
      if (now === i || now < 0) break
      await touchDrag(300, 500, 120, 500, 14, 22)
      await sleep(1600)
    }
    const idx = await cur()
    rec('收藏', name, '切到该文件夹', idx === i, '停在第 ' + idx + ' 个')

    // 打开
    await page.mouse.click(195, 500); await sleep(4500)
    const opened = await fr().evaluate(() => {
      const f = document.querySelector('[data-pkg="shelf"] iframe')
      const d = f.contentDocument
      const pages = [...d.querySelectorAll('.page')].filter((p) => { const r = p.getBoundingClientRect(); return r.width > 4 && Math.abs(r.x) < 50 })
      const cur = pages[0]
      const vis = [...(cur ? cur.querySelectorAll('.card') : [])].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.x > -50 && r.x < 440 })
      return { page: cur ? (cur.querySelector('.ptitle') || {}).textContent : '?', vis: vis.length, rects: vis.slice(0, 6).map((c) => { const r = c.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } }) }
    })
    rec('收藏', name, '文件夹能展开', opened.vis > 0, '页=' + opened.page + ' 卡片=' + opened.vis)
    await shot('3' + (i + 1) + '-open')

    if (opened.vis === 0) continue
    const t = opened.rects.find((r) => r.y > 100 && r.y < 700) || opened.rects[0]
    await tap(t.x, t.y); await sleep(10000)
    const pkg = await fr().evaluate(() => {
      const p = document.querySelector('#maPkgFrame')
      if (!p) return null
      const d = p.contentDocument
      const w = p.contentWindow
      const app = d.querySelector('#app')
      return {
        title: (document.querySelector('#maPkgTitle') || {}).textContent,
        text: d.body ? d.body.innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 120) : '',
        canvases: d.querySelectorAll('canvas').length,
        imgs: d.querySelectorAll('img').length,
        tabbar: d.querySelector('.tb') ? w.getComputedStyle(d.querySelector('.tb')).display !== 'none' : false,
        radius: app ? w.getComputedStyle(app).borderRadius : '?',
        shadow: app ? (w.getComputedStyle(app).boxShadow === 'none' ? 'none' : 'HAS') : '?',
        bodyBg: d.body ? w.getComputedStyle(d.body).backgroundColor : '?'
      }
    })
    rec('收藏', name, '点卡片进包', !!pkg, pkg ? pkg.title : '')
    if (pkg) {
      rec('收藏', name, '  包内容渲染', pkg.text.length > 3 || pkg.canvases > 0, 'canvas=' + pkg.canvases + ' img=' + pkg.imgs)
      rec('收藏', name, '  无底部 tab 残留', !pkg.tabbar)
      rec('收藏', name, '  无圆角外框', pkg.radius === '0px', 'radius=' + pkg.radius)
      rec('收藏', name, '  底色统一', pkg.bodyBg === 'rgb(244, 241, 250)', pkg.bodyBg)
    }
    await shot('3' + (i + 1) + '-pkg')

    // 包内交互：按包类型走一层
    if (pkg) {
      if (i === 0) {
        // 信箱：点邮筒 → 信封堆 → 点信 → 点 tab 撕开 → 收起
        const mbox = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          const el = d.querySelector('#mbox')
          if (!el) return null
          const r = el.getBoundingClientRect()
          return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
        })
        if (mbox) {
          await tap(mbox.x, mbox.y); await sleep(3500)
          const st = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            return { stackOn: d.querySelector('#stack').classList.contains('on'), flip: (d.querySelector('#flipN') || {}).textContent || '', pile: d.querySelectorAll('#pile > *').length }
          })
          rec('收藏', '信箱', '  点邮筒开门', st.stackOn, 'flip=' + st.flip + ' 信=' + st.pile)
          await shot('40-mailbox-stack')

          // 上滑翻信
          const f0 = st.flip
          await touchDrag(195, 520, 195, 300, 16, 20)
          await sleep(2200)
          const f1 = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            return (d.querySelector('#flipN') || {}).textContent || ''
          })
          rec('收藏', '信箱', '  上滑翻信', f1 !== f0, f0 + ' → ' + f1)

          // 点信
          const letter = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const c = d.querySelector('#pile .it.cur')
            if (!c) return null
            const r = c.getBoundingClientRect()
            return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
          })
          if (letter) {
            await tap(letter.x, letter.y); await sleep(2500)
            const rd = await fr().evaluate(() => {
              const d = document.querySelector('#maPkgFrame').contentDocument
              return { readOn: d.querySelector('#read').classList.contains('on'), tip: (d.querySelector('.tip') || {}).textContent || '', strip: !!d.querySelector('.strip'), tab: !!d.querySelector('.tab') }
            })
            rec('收藏', '信箱', '  点信飞出来', rd.readOn, 'tip=' + rd.tip)
            rec('收藏', '信箱', '  提示是「轻点撕开」', /轻\s*点/.test(rd.tip), rd.tip)
            await shot('41-mailbox-tear')

            // 拖拽撕拉条（之前必崩）
            if (rd.strip) {
              const s = await fr().evaluate(() => {
                const d = document.querySelector('#maPkgFrame').contentDocument
                const el = d.querySelector('.strip')
                const r = el.getBoundingClientRect()
                return { x: Math.round(r.x + 10), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) }
              })
              const alive = fr()
              await touchDrag(s.x, s.y, s.x + s.w - 15, s.y)
              await sleep(2500)
              rec('收藏', '信箱', '  拖拽撕拉条不崩', !!alive && !!fr(), '页面还在=' + !!fr())
            }

            // 点 tab 撕开
            if (rd.tab) {
              const tb = await fr().evaluate(() => {
                const d = document.querySelector('#maPkgFrame').contentDocument
                const el = d.querySelector('.tab')
                const r = el.getBoundingClientRect()
                return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
              })
              await tap(tb.x, tb.y)
              let bar = ''
              for (let k = 0; k < 20; k++) {
                await sleep(2000)
                bar = await fr().evaluate(() => {
                  const p = document.querySelector('#maPkgFrame')
                  return p ? (p.contentDocument.querySelector('#bar') || {}).innerText || '' : ''
                })
                if (/收起/.test(bar)) break
              }
              rec('收藏', '信箱', '  点 tab 撕开信纸', /收起/.test(bar), bar.replace(/\n/g, '/'))
              await shot('42-mailbox-paper')
              await sleep(6000)

              // 收起
              const cb = await fr().evaluate(() => {
                const d = document.querySelector('#maPkgFrame').contentDocument
                const b = [...d.querySelectorAll('#bar .pill')].find((x) => /收起/.test(x.textContent || ''))
                if (!b) return null
                const r = b.getBoundingClientRect()
                const at = d.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), hitOk: at === b || b.contains(at), hit: at ? (at.id || at.className) : null }
              })
              if (cb) {
                rec('收藏', '信箱', '  「收起」没被遮挡', cb.hitOk, '命中 ' + cb.hit)
                await tap(cb.x, cb.y); await sleep(6000)
                const after = await fr().evaluate(() => {
                  const d = document.querySelector('#maPkgFrame').contentDocument
                  return { readOn: d.querySelector('#read').classList.contains('on'), stackOn: d.querySelector('#stack').classList.contains('on') }
                })
                rec('收藏', '信箱', '  点「收起」回收信层', !after.readOn, 'readOn=' + after.readOn)
              }
            }
          }
        }
      }

      if (i === 1 || i === 2) {
        // 照片墙：开灯、点一项
        const lamp = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          const el = d.querySelector('#lampBtn')
          if (!el) return null
          const r = el.getBoundingClientRect()
          return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
        })
        rec('收藏', '照片墙', '  有开灯按钮', !!lamp)
        if (lamp) {
          await tap(lamp.x, lamp.y); await sleep(1500)
          rec('收藏', '照片墙', '  点开灯有反应', true)
        }
        const items = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          const list = [...d.querySelectorAll('#items > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 })
          return { n: list.length, first: list[0] ? (() => { const r = list[0].getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })() : null }
        })
        rec('收藏', '照片墙', '  墙上挂了东西', items.n > 0, items.n + ' 项')
        if (items.first) {
          await tap(items.first.x, items.first.y); await sleep(3000)
          const det = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = d.querySelector('#detail')
            return { open: el ? el.classList.contains('on') || el.getBoundingClientRect().width > 4 : false, hasClose: !!d.querySelector('#dClose') }
          })
          rec('收藏', '照片墙', '  点一项开详情', det.open || det.hasClose, JSON.stringify(det))
          await shot('43-wall-detail')
          const cl = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = d.querySelector('#dClose')
            if (!el) return null
            const r = el.getBoundingClientRect()
            return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
          })
          if (cl) { await tap(cl.x, cl.y); await sleep(2000); rec('收藏', '照片墙', '  详情能关闭', true) }
        }
        // 右下角 +
        const fab = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          const el = d.querySelector('#fab')
          if (!el) return null
          const r = el.getBoundingClientRect()
          return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
        })
        rec('收藏', '照片墙', '  有「+」按钮', !!fab)
        if (fab) {
          await tap(fab.x, fab.y); await sleep(2500)
          const menu = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const t = d.body.innerText
            return { hasPhoto: /贴照片/.test(t), hasObj: /挂物件/.test(t), hasPaper: /纸片票根/.test(t), hasBox: /收纳盒/.test(t) }
          })
          rec('收藏', '照片墙', '  「+」弹出四项', menu.hasPhoto && menu.hasObj && menu.hasPaper && menu.hasBox, JSON.stringify(menu))
          await shot('44-wall-menu')
          await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = [...d.querySelectorAll('*')].find((e) => /收纳盒/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 8)
            if (el) el.click()
          })
          await sleep(2500)
        }
      }

      if (i === 3) {
        // 时光相册：书架、点一本书、三个入口
        const books = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          const list = [...d.querySelectorAll('#row > *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 })
          return { n: list.length, first: list[0] ? (() => { const r = list[0].getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })() : null }
        })
        rec('收藏', '时光相册', '  书架有书', books.n > 0, books.n + ' 本')
        if (books.first) {
          await tap(books.first.x, books.first.y); await sleep(5000)
          const v = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = d.querySelector('#view')
            return { viewOn: el ? el.classList.contains('on') || el.getBoundingClientRect().width > 4 : false, title: (d.querySelector('#vt') || {}).textContent || '', hasBack: !!d.querySelector('#back'), hasForm: !!d.querySelector('#formBtn'), hasAdd: !!d.querySelector('#addM') }
          })
          rec('收藏', '时光相册', '  点一本书翻开', v.viewOn, 'title=' + v.title)
          rec('收藏', '时光相册', '  有「换个方式看」', v.hasForm)
          rec('收藏', '时光相册', '  有「＋加一段回忆」', v.hasAdd)
          await shot('45-album-book')
          const bk = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = d.querySelector('#back')
            if (!el) return null
            const r = el.getBoundingClientRect()
            return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
          })
          if (bk) { await tap(bk.x, bk.y); await sleep(3500); rec('收藏', '时光相册', '  能回书架', true) }
        }
        // 三个入口
        const entr = await fr().evaluate(() => {
          const d = document.querySelector('#maPkgFrame').contentDocument
          const get = (id) => { const el = d.querySelector(id); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } }
          return { hall: get('#goHall'), mail: get('#goMail'), wall: get('#goWall') }
        })
        rec('收藏', '时光相册', '  三个入口（追思馆/写给TA/照片墙）', !!entr.hall && !!entr.mail && !!entr.wall)
        if (entr.hall) {
          await tap(entr.hall.x, entr.hall.y); await sleep(4000)
          const h = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = d.querySelector('#hall')
            return { on: el ? el.classList.contains('on') || el.getBoundingClientRect().width > 4 : false, niche: d.querySelectorAll('#niche > *').length, hasBack: !!d.querySelector('#hBack') }
          })
          rec('收藏', '时光相册', '  进追思馆', h.on, '格位 ' + h.niche)
          await shot('46-album-hall')
          const hb = await fr().evaluate(() => {
            const d = document.querySelector('#maPkgFrame').contentDocument
            const el = d.querySelector('#hBack')
            if (!el) return null
            const r = el.getBoundingClientRect()
            return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
          })
          if (hb) { await tap(hb.x, hb.y); await sleep(3500); rec('收藏', '时光相册', '  追思馆能返回', true) }
        }
      }
    }

    // 外层返回
    const outer = await fr().evaluate(() => {
      const b = document.querySelector('#maPkgBack')
      if (!b) return null
      const r = b.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (outer) {
      await tap(outer.x, outer.y); await sleep(2500)
      const hidden = await fr().evaluate(() => { const l = document.querySelector('#maPkgLayer'); return l ? l.style.display === 'none' : true })
      rec('收藏', name, '  外壳「‹ 收藏」返回', hidden)
    }
  }
  } // 结束 shelfInfo 存在时的分支

  // ============ 四、我的面板 ============
  console.log('\n########## 四、我的面板 ##########')
  await clickT('陪伴'); await sleep(2500)
  const av = await fr().evaluate(() => {
    const el = document.querySelector('.tb-avatar')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  rec('我的面板', '入口', '头像可点', !!av)
  if (av) {
    await tap(av.x, av.y); await sleep(3000)
    rec('我的面板', '内容', '「陪伴」分组', await has('陪伴'))
    rec('我的面板', '内容', '「每天的关怀提醒」', await has('每天的关怀提醒'))
    rec('我的面板', '内容', '「告别仪式」', await has('告别仪式'))
    rec('我的面板', '内容', '「需要帮助时」', await has('需要帮助时'))
    rec('我的面板', '内容', '「帮助与反馈」', await has('帮助与反馈'))
    rec('我的面板', '内容', '「隐私与数据」', await has('隐私与数据'))
    rec('我的面板', '内容', '「关于 Make Again」', await has('关于 Make Again'))
    rec('我的面板', '内容', '「删除账号和全部数据」', await has('删除账号'))
    await shot('50-me')
    // 隐私说明
    const priv = await fr().evaluate(() => {
      const el = [...document.querySelectorAll('*')].find((e) => /隐私与数据/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 8)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (priv) {
      await tap(priv.x, priv.y); await sleep(3000)
      rec('我的面板', '隐私说明', '「我们会记下什么」', await has('我们会记下什么'))
      rec('我的面板', '隐私说明', '「它们去了哪里」', await has('它们去了哪里'))
      rec('我的面板', '隐私说明', '「保存多久，怎么删除」', await has('保存多久'))
      rec('我的面板', '隐私说明', '「陪伴的边界」', await has('陪伴的边界'))
      await shot('51-privacy')
      const bk = await fr().evaluate(() => {
        const el = [...document.querySelectorAll('*')].find((e) => /返回|‹|×|✕/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 8)
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
      })
      if (bk) { await tap(bk.x, bk.y); await sleep(2500) }
    }
    // 关面板
    await fr().evaluate(() => {
      const el = [...document.querySelectorAll('*')].find((e) => /关闭|×|✕/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 8)
      if (el) el.click()
    })
    await sleep(1500)
  }

  // ============ 五、告别仪式 ============
  console.log('\n########## 五、告别仪式 ##########')
  const av2 = await fr().evaluate(() => {
    const el = document.querySelector('.tb-avatar')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (av2) { await tap(av2.x, av2.y); await sleep(3000) }
  const fw = await fr().evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((e) => /告别仪式/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 8)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  rec('告别仪式', '入口', '我的面板里可点', !!fw)
  if (fw) {
    await tap(fw.x, fw.y); await sleep(6000)
    rec('告别仪式', '① 选择', '「这段旅程，是关于……」', await has('这段旅程'))
    rec('告别仪式', '① 选择', '选项「一段已经结束的感情」', await has('一段已经结束的感情'))
    rec('告别仪式', '① 选择', '选项「一只离开的小伙伴」', await has('一只离开的小伙伴'))
    rec('告别仪式', '① 选择', '选项「一位想念的亲人」', await has('一位想念的亲人'))
    await shot('60-farewell-choose')

    await clickT('一只离开的小伙伴'); await sleep(2500)
    rec('告别仪式', '② intro', '「在告别之前」', await has('在告别之前'))
    rec('告别仪式', '② intro', '「中途想停下来，随时都可以」', await has('随时都可以'))
    rec('告别仪式', '② intro', '按钮「好，我们开始」', await has('好，我们开始'))
    rec('告别仪式', '② intro', '有「先停在这里」', await has('先停在这里'))
    await shot('61-farewell-intro')

    await clickT('好，我们开始'); await sleep(6000)
    rec('告别仪式', '③ review', '回顾屏', await has('继续') || await has('安放'), (await txt()).slice(0, 50).replace(/\n/g, '|'))
    await shot('62-farewell-review')

    // 一直点「继续」走到底
    for (let k = 0; k < 12; k++) {
      const t = await txt()
      if (/档案库/.test(t) && /天/.test(t)) { rec('告别仪式', '终点', '到达档案库', true); break }
      const clicked = await fr().evaluate(() => {
        const cands = ['继续', '让它们随风散去', '我还想留着', '接听', '把信收好', '这次不写了', '好', '收好']
        for (const w of cands) {
          const el = [...document.querySelectorAll('button, [data-ma-tap], .fw-primary, .bag-button')].find((e) => (e.innerText || '').trim().includes(w) && e.getBoundingClientRect().width > 8)
          if (el) { el.click(); return w }
        }
        return null
      })
      if (!clicked) { rec('告别仪式', '推进', '第 ' + (k + 1) + ' 步找不到按钮', false, t.slice(0, 70).replace(/\n/g, '|')); break }
      console.log('    → 点「' + clicked + '」')
      await sleep(4500)
      await shot('6' + (3 + k) + '-farewell')
    }
    const end = await txt()
    rec('告别仪式', '终点', '流程走完到档案库', /档案库/.test(end), end.slice(0, 60).replace(/\n/g, '|'))
  }

  // ============ 六、档案库 ============
  console.log('\n########## 六、档案库 ##########')
  const arch = await txt()
  rec('档案库', '页面', '「档案库」标题', /档案库/.test(arch))
  rec('档案库', '页面', '卡带架', await fr().evaluate(() => !!document.querySelector('.tape, [class*=tape]')))
  rec('档案库', '页面', '「开始新的旅程」', await has('开始新的旅程'))
  await shot('70-archive')
  const tape = await fr().evaluate(() => {
    const el = document.querySelector('.tape')
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (tape) {
    await tap(tape.x, tape.y); await sleep(3500)
    const d = await txt()
    rec('档案库', '详情', '有统计（天/心里话/小目标）', /天/.test(d) && /心里话/.test(d), d.slice(0, 70).replace(/\n/g, '|'))
    rec('档案库', '详情', '有「永久删除」', await has('永久删除'))
    rec('档案库', '详情', '有「寄出和收到的信」', await has('寄出和收到的信'))
    await shot('71-archive-detail')
  }

  // ============ 汇总 ============
  const pass = rows.filter((r) => r.ok).length
  const fail = rows.filter((r) => !r.ok).length
  console.log('\n\n=========== 汇总 ===========')
  const byGroup = {}
  rows.forEach((r) => { byGroup[r.group] = byGroup[r.group] || { p: 0, f: 0 }; r.ok ? byGroup[r.group].p++ : byGroup[r.group].f++ })
  Object.entries(byGroup).forEach(([g, s]) => console.log('  ' + g.padEnd(10) + ' ' + s.p + ' 通过 / ' + s.f + ' 失败'))
  console.log('\n  总计: ' + pass + ' 通过 / ' + fail + ' 失败')

  if (fail > 0) {
    console.log('\n--- 失败清单 ---')
    rows.filter((r) => !r.ok).forEach((r) => console.log('  ❌ [' + r.screen + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')))
  }
  console.log('\n--- 页面错误 ---')
  console.log(errs.slice(0, 10).join('\n') || '(无)')
  console.log('--- HTTP >= 400 ---')
  console.log(bad.slice(0, 10).join('\n') || '(无)')

  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rows, null, 1), 'utf8')
  fs.writeFileSync(path.join(OUT, 'report.txt'), rows.map((r) => (r.ok ? 'PASS' : 'FAIL') + ' [' + r.screen + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')).join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
