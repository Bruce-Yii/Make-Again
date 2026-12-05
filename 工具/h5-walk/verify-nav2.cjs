// 单独验证：访谈发送、我的面板、告别仪式、档案库。
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const OUT = process.argv[2] || 'D:\\12412\\AppData\\Local\\Temp\\ma-nav-part2'
const URL = process.argv[3] || 'https://b1sdclst20lx.app.qmuse.pub'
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
  const bad = []
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 90)) })

  let navOk = false
  for (let a = 1; a <= 4 && !navOk; a++) {
    try { await page.goto(URL, { waitUntil: 'networkidle2', timeout: 120000 }); navOk = true }
    catch (e) { console.log('  打开失败 ' + a + ': ' + String(e).slice(0, 70)); await sleep(5000) }
  }
  if (!navOk) { console.log('站点打不开'); await browser.close(); return }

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

  // 走到访谈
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
  await clickT('我准备好了'); await sleep(4000)

  // ===== 访谈：打字 + 发送 =====
  console.log('\n########## 访谈 ##########')
  const before = await txt()
  rec('访谈', '提问屏出现', /先跟我聊聊|饭团/.test(before), before.slice(0, 70).replace(/\n/g, '|'))
  await shot('01-interview')

  const inputInfo = await fr().evaluate(() => {
    const list = [...document.querySelectorAll('textarea, input')].filter((e) => e.getBoundingClientRect().width > 40)
    return list.map((e) => ({ tag: e.tagName, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), ph: e.placeholder || '' }))
  })
  rec('访谈', '有输入框', inputInfo.length > 0, JSON.stringify(inputInfo))

  // 用真实键盘输入 + 找发送键
  await fr().evaluate(() => {
    const list = [...document.querySelectorAll('textarea, input')].filter((e) => e.getBoundingClientRect().width > 40)
    const box = list[list.length - 1]
    if (box) { box.focus(); box.click() }
  })
  await page.keyboard.type('它是一只橘猫，陪了我六年。', { delay: 30 })
  await sleep(800)
  const typed = await fr().evaluate(() => {
    const list = [...document.querySelectorAll('textarea, input')].filter((e) => e.getBoundingClientRect().width > 40)
    const box = list[list.length - 1]
    return box ? box.value : ''
  })
  rec('访谈', '输入框能打字', typed.length > 0, 'value=' + typed)
  await shot('02-typed')

  const sendBtn = await fr().evaluate(() => {
    const cands = [...document.querySelectorAll('button, [data-ma-tap], [class*=send]')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 })
      .map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim().slice(0, 12), cls: e.className, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) } })
    return cands
  })
  rec('访谈', '找到发送键', sendBtn.some((b) => /发送/.test(b.text) || /send/.test(b.cls)), JSON.stringify(sendBtn.slice(0, 6)))

  const send = sendBtn.find((b) => /发送/.test(b.text) || /send/.test(b.cls))
  let afterSend = before
  if (send) {
    await tap(send.x, send.y)
    await sleep(12000)
    const after = await txt()
    afterSend = after
    rec('访谈', '点发送后有回复', after.length > before.length + 5, '屏长 ' + before.length + ' → ' + after.length)
    rec('访谈', '回复内容出现', /橘猫|六年|饭团/.test(after), after.slice(-120).replace(/\n/g, '|'))
    await shot('03-after-send')
  }

  // 快捷回复：源码里访谈屏的选项是 .ob-bubble
  const chips = await fr().evaluate(() => {
    const els = [...document.querySelectorAll('.ob-bubble, [class*=bubble]')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 12 })
    return els.map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim().slice(0, 20), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
  })
  rec('访谈', '有快捷回复', chips.length > 0, chips.length + ' 个: ' + chips.slice(0, 4).map((c) => c.text).join(' / '))
  if (chips.length) {
    await tap(chips[0].x, chips[0].y)
    await sleep(12000)
    const after2 = await txt()
    rec('访谈', '点快捷回复有反应', after2 !== afterSend || after2.length > afterSend.length, '屏长 ' + afterSend.length + ' → ' + after2.length)
    rec('访谈', '快捷回复内容进了对话', /窗台|晒太阳|喵喵/.test(after2), after2.slice(-100).replace(/\n/g, '|'))
    await shot('04-after-chip')
  }

  // 常驻入口进主界面
  const leave = await fr().evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((e) => (e.innerText || '').trim() === '以后慢慢聊' && e.getBoundingClientRect().width > 8)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
  })
  if (leave) { await tap(leave.x, leave.y); await sleep(1800); await clickT('先进去'); await sleep(5500) }

  // ===== 我的面板 =====
  console.log('\n########## 我的面板 ##########')
  const av = await fr().evaluate(() => {
    const cands = [...document.querySelectorAll('.tb-avatar, [class*=avatar], [data-ma-tap]')]
      .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.y < 120 })
    return cands.map((e) => { const r = e.getBoundingClientRect(); return { cls: e.className, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width) } })
  })
  rec('我的面板', '顶栏有头像', av.length > 0, JSON.stringify(av.slice(0, 3)))
  await shot('05-topbar')
  if (av.length) {
    const a = av[0]
    await tap(a.x, a.y)
    await sleep(4000)
    const me = await txt()
    rec('我的面板', '面板打开', /陪伴|告别仪式|隐私/.test(me), me.slice(0, 100).replace(/\n/g, '|'))
    await shot('06-me')

    // 用 DOM 查面板里的行
    const rows2 = await fr().evaluate(() => {
      const els = [...document.querySelectorAll('.me-row, [class*=me-row], [class*=row]')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 20 })
      return els.map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    })
    rec('我的面板', '有设置行', rows2.length >= 3, rows2.length + ' 行: ' + rows2.map((r) => r.text).slice(0, 8).join(' / '))

    // 源码里：删除账号是 .me-danger（不是 .me-row），只有 remote 模式才显示
    const danger = await fr().evaluate(() => {
      const el = document.querySelector('.me-danger')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { text: (el.innerText || '').trim(), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    rec('我的面板', '「删除账号和全部数据」', !!danger && /删除账号/.test(danger.text), danger ? danger.text : '线上没有（源码里 wx:if="{{remote}}"）')

    for (const want of ['每天的关怀提醒', '告别仪式', '需要帮助时', '帮助与反馈', '隐私与数据', '关于 Make Again']) {
      const hit = rows2.find((r) => r.text.includes(want))
      rec('我的面板', '「' + want + '」', !!hit, hit ? hit.text.slice(0, 24) : '没找到')
    }

    // 开关
    const knob = await fr().evaluate(() => {
      const els = [...document.querySelectorAll('.me-knob, [class*=knob], [class*=switch]')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 10 && r.height > 10 })
      return els.map((e) => { const r = e.getBoundingClientRect(); return { cls: e.className, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    })
    rec('我的面板', '有关怀提醒开关', knob.length > 0, knob.length + ' 个')

    // 隐私说明：源码里 me-panel 的 go() 用 data-url + wx.navigateTo
    const privRow = await fr().evaluate(() => {
      const el = [...document.querySelectorAll('.me-row')].find((e) => /隐私与数据/.test(e.innerText || ''))
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), hasDataUrl: el.getAttribute('data-url') || el.dataset.url || null }
    })
    rec('我的面板', '「隐私与数据」可点', !!privRow, privRow ? JSON.stringify(privRow) : '')
    if (privRow) {
      await tap(privRow.x, privRow.y); await sleep(4000)
      const secs = await fr().evaluate(() => {
        const els = [...document.querySelectorAll('.privacy-section')]
        return els.map((e) => { const t = e.querySelector('.section-title'); const r = e.getBoundingClientRect(); return { title: t ? t.textContent.trim() : '', hasBody: !!e.querySelector('.body'), y: Math.round(r.y) } })
      })
      rec('隐私说明', '跳到隐私页', secs.length > 0, secs.length + ' 个章节')
      rec('隐私说明', '有 4 个章节', secs.length === 4, secs.map((s) => s.title).join(' / '))
      for (const want of ['我们会记下什么', '它们去了哪里', '保存多久，怎么删除', '陪伴的边界']) {
        const hit = secs.find((s) => s.title.includes(want))
        rec('隐私说明', '「' + want + '」', !!hit && hit.hasBody, hit ? 'y=' + hit.y : '没找到')
      }
      const p = await txt()
      rec('隐私说明', '正文含心理援助热线 400-161-9995', /400-161-9995/.test(p))
      rec('隐私说明', '正文含「不代表逝者或对方本人」', /不代表逝者/.test(p))
      rec('隐私说明', '正文含「不提供心理诊断或治疗」', /不提供心理诊断/.test(p))
      await shot('07-privacy')
      const bk = await fr().evaluate(() => {
        const el = document.querySelector('.tb-round, [class*=tb-round]')
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
      })
      rec('隐私说明', '顶栏有返回按钮', !!bk)
      if (bk) { await tap(bk.x, bk.y); await sleep(2500); rec('隐私说明', '点返回回到聊天', await has('陪伴') && await has('回忆')) }
    }

    // 告别仪式
    console.log('\n########## 告别仪式 ##########')
    const av2 = await fr().evaluate(() => {
      const el = document.querySelector('.tb-avatar')
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    if (av2) { await tap(av2.x, av2.y); await sleep(4000) }
    const rows3 = await fr().evaluate(() => {
      const els = [...document.querySelectorAll('.me-row, [class*=me-row], [class*=row]')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 20 })
      return els.map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
    })
    const fwRow = await fr().evaluate(() => {
      const el = [...document.querySelectorAll('.me-row')].find((e) => /告别仪式/.test(e.innerText || ''))
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
    })
    rec('告别仪式', '入口可点', !!fwRow, fwRow ? JSON.stringify(fwRow) : '没找到（源码 wx:if="{{!profile.onboarding}}"）')
    if (fwRow) {
      await tap(fwRow.x, fwRow.y); await sleep(2500)
      // 源码 farewell() 先弹 wx.showModal，要点「准备好了」才跳转
      const modal = await fr().evaluate(() => {
        const t = document.body.innerText
        const btns = [...document.querySelectorAll('button, [data-ma-tap], [class*=modal] *')]
          .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 12 && /准备好了|再等等/.test(e.innerText || '') })
          .map((e) => { const r = e.getBoundingClientRect(); return { text: (e.innerText || '').trim(), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) } })
        return { hasModalText: /准备好了/.test(t) && /再等等/.test(t), btns }
      })
      rec('告别仪式', '弹出确认框', modal.hasModalText, JSON.stringify(modal.btns.slice(0, 3)))
      await shot('08-farewell-modal')
      const confirm = modal.btns.find((b) => /准备好了/.test(b.text))
      if (confirm) { await tap(confirm.x, confirm.y); await sleep(7000) }
      const c = await txt()
      rec('告别仪式', '① 选择：这段旅程', /这段旅程/.test(c), c.slice(0, 70).replace(/\n/g, '|'))
      rec('告别仪式', '① 选项「一段已经结束的感情」', /一段已经结束的感情/.test(c))
      rec('告别仪式', '① 选项「一只离开的小伙伴」', /一只离开的小伙伴/.test(c))
      rec('告别仪式', '① 选项「一位想念的亲人」', /一位想念的亲人/.test(c))
      await shot('09-farewell-choose')

      await clickT('一只离开的小伙伴'); await sleep(3000)
      const i2 = await txt()
      rec('告别仪式', '② intro：在告别之前', /在告别之前/.test(i2), i2.slice(0, 60).replace(/\n/g, '|'))
      rec('告别仪式', '② 「中途想停下来，随时都可以」', /随时都可以/.test(i2))
      rec('告别仪式', '② 按钮「好，我们开始」', /好，我们开始/.test(i2))
      rec('告别仪式', '② 有「先停在这里」', /先停在这里/.test(i2))
      await shot('09-farewell-intro')

      await clickT('好，我们开始'); await sleep(7000)
      const r3 = await txt()
      rec('告别仪式', '③ 回顾屏', r3.length > 20, r3.slice(0, 70).replace(/\n/g, '|'))
      await shot('10-farewell-review')

      // 逐步推进到档案库
      let reached = false
      for (let k = 0; k < 16 && !reached; k++) {
        const t = await txt()
        if (/档案库/.test(t) && /天/.test(t)) { reached = true; break }
        const clicked = await fr().evaluate(() => {
          const cands = ['继续', '让它们随风散去', '我还想留着', '接听', '把信收好', '这次不写了', '好', '收好', '轻点通知查看', '埋']
          for (const w of cands) {
            const el = [...document.querySelectorAll('button, [data-ma-tap], .fw-primary, .bag-button, [class*=primary]')]
              .find((e) => (e.innerText || '').trim().includes(w) && e.getBoundingClientRect().width > 8)
            if (el) { el.click(); return w }
          }
          return null
        })
        if (!clicked) {
          rec('告别仪式', '第 ' + (k + 1) + ' 步', false, '找不到按钮，屏=' + t.slice(0, 80).replace(/\n/g, '|'))
          break
        }
        console.log('    → 点「' + clicked + '」')
        await sleep(5000)
        await shot('1' + k + '-farewell')
      }
      const end = await txt()
      rec('告别仪式', '走到档案库', reached || /档案库/.test(end), end.slice(0, 70).replace(/\n/g, '|'))
      await shot('11-farewell-end')

      // 档案库
      console.log('\n########## 档案库 ##########')
      rec('档案库', '标题', /档案库/.test(end))
      rec('档案库', '卡带架', await fr().evaluate(() => !!document.querySelector('.tape, [class*=tape]')))
      rec('档案库', '「开始新的旅程」', /开始新的旅程/.test(end))
      const tape = await fr().evaluate(() => {
        const el = document.querySelector('.tape')
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }
      })
      if (tape) {
        await tap(tape.x, tape.y); await sleep(4000)
        const d = await txt()
        rec('档案库', '详情：统计（天/心里话/小目标）', /天/.test(d) && /心里话/.test(d), d.slice(0, 80).replace(/\n/g, '|'))
        rec('档案库', '详情：「永久删除」', /永久删除/.test(d))
        rec('档案库', '详情：「寄出和收到的信」', /寄出和收到的信/.test(d))
        rec('档案库', '详情：「定制实物手账本」', /手账本/.test(d))
        await shot('12-archive-detail')
      }
    }
  }

  // 汇总
  const pass = rows.filter((r) => r.ok).length
  const fail = rows.filter((r) => !r.ok).length
  console.log('\n\n=========== 汇总 ===========')
  console.log('  总计: ' + pass + ' 通过 / ' + fail + ' 失败')
  if (fail) {
    console.log('\n--- 失败清单 ---')
    rows.filter((r) => !r.ok).forEach((r) => console.log('  ❌ [' + r.screen + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')))
  }
  console.log('\n--- 页面错误 ---')
  console.log(errs.slice(0, 10).join('\n') || '(无)')
  console.log('--- HTTP >= 400 ---')
  console.log(bad.slice(0, 10).join('\n') || '(无)')

  fs.writeFileSync(path.join(OUT, 'report.txt'), rows.map((r) => (r.ok ? 'PASS' : 'FAIL') + ' [' + r.screen + '] ' + r.item + (r.detail ? ' — ' + r.detail : '')).join('\n'), 'utf8')
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
