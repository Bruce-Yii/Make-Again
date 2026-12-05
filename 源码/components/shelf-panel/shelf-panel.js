// 收藏面板：透明文件夹 + 四类内容（信件 / 物品 / 照片 / 记忆）
//
// 内容来自最新包的 folder-app.html——纯收藏界面，
// 没有小程序外壳（没有首页/聊天/我的 tab，没有状态栏）。
//
// 点开卡片进入对应的包：
//   信件 → 信箱    物品 → 照片墙
//   照片 → 照片墙  记忆 → 时光相册
//
// 三个包内联成 js 模块。为什么不放 public/：
// 平台不发布 HTML 静态文件（/pkg-xxx.html 返回 500，.txt 返回 404），
// 只能内联。已压到 2.5MB（图片 130px、去掉内嵌的重复应用和字体）。
//
// 外壳统一：三个包进去后由同一套顶栏承载（‹ 收藏 + 标题），
// 配色统一到收藏页的浅蓝白，包自己的灰紫只留在内容区。
const html = require('./page')
const PKG = {
  mailbox: require('./pkg-mailbox'),
  wall: require('./pkg-wall'),
  album: require('./pkg-album')
}
const TITLE = { mailbox: '信 箱', wall: '照 片 墙', album: '时 光 相 册' }

// 统一外壳样式。
//
// 配色取自收藏页自己：文件夹是 #DDD3EC→#C4B8DB 的淡紫，面板是
// rgba(250,247,255,.86)，文字 #4F4260 / #8D7D9A。三个包的底色原本是
// #D9D2DF 灰紫，色相一致但更灰更暗；这里把包的底色统一到收藏页的淡紫，
// 让「点进去」不换世界。
//
// 三个包各自带 #app{border-radius:40px;box-shadow} 的手机外框，还有照片墙的
// 底部「聊天/收藏/我的」tab —— 那是小程序预览壳的残留，嵌进来会变成
// 「应用里又套一个应用」。统一盖掉。
const TONE = {
  bg: '#F4F1FA',        // 包内容区底色：收藏页淡紫再提亮一点，承托纸感内容
  bar: 'rgba(250,247,255,.94)',
  ink: '#4F4260',
  ink2: '#8D7D9A',
  line: 'rgba(79,66,96,.10)'
}

const SHELL_CSS = `
  #maPkgLayer { position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column;
    background: ${TONE.bg}; font-family: -apple-system, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif; }
  #maPkgBar { flex: none; display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 14px;
    background: ${TONE.bar}; backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border-bottom: 1px solid ${TONE.line}; }
  #maPkgBack { border: 0; border-radius: 999px; background: rgba(255,255,255,.78); color: ${TONE.ink};
    font: inherit; font-size: 13px; padding: 7px 16px 7px 11px; cursor: pointer;
    box-shadow: inset 0 1px 0 #FFF, 0 4px 14px rgba(110,90,150,.12); }
  #maPkgBack:active { transform: scale(.96); }
  #maPkgTitle { font-size: 12px; color: ${TONE.ink2}; letter-spacing: .2em; }
  #maPkgFrame { flex: 1; border: 0; width: 100%; background: ${TONE.bg}; display: block; }
`

// 注入到每个包内部：盖掉外壳残留，让 #app 撑满 iframe，底色统一。
const PKG_PATCH = `
  html, body { margin: 0; height: 100%; background: ${TONE.bg} !important; }
  body { display: block !important; }
  #app { width: 100% !important; height: 100% !important; max-width: none !important; max-height: none !important;
    border-radius: 0 !important; box-shadow: none !important; }
  .tb { display: none !important; }            /* 照片墙底部「聊天/收藏/我的」 */
  #maPkgPatch { display: none; }
`

// 三个包的底色各自不同（信箱 #F6F2F5→#E7E0EA 径向渐变、照片墙 #F7F3F6→#EEE8EE、
// 相册 #F6F0E8 暖米）。信箱和照片墙偏冷紫，和收藏页一致；相册是暖米色，
// 切进去会明显变调。这里把相册的底色拉到同一个淡紫。
const PKG_TONE_FIX = `
  #app { background: ${TONE.bg} !important; }
  #app::before, #app::after { background: none !important; }
`

// 三个包都把顶栏做成了 100px 左右（给小程序状态栏留位）。嵌进收藏页后
// 我们自己有一条 52px 的返回栏，包的顶栏再占 100px 会把内容压得很低。
// 统一把包顶栏上移，让它贴到我们的返回栏下面。
const PKG_TOP_FIX = `
  .top, .hd, .hdr, .mtop, .htop { top: 0 !important; }
`

// 相册书架自带暖色地板和光晕（.sun / .floor），#app 本身是 #F6F0E8 暖米，
// 切进去会明显变调。这里把 #app 和装饰层都拉到同一个淡紫，保留形状和动画。
const ALBUM_TONE_FIX = `
  #app { background: ${TONE.bg} !important; }
  #shelf { background: ${TONE.bg} !important; }
  #shelf .sun { background: radial-gradient(closest-side, rgba(196,184,219,.30), rgba(196,184,219,.10) 55%, rgba(196,184,219,0)) !important; }
  #shelf .floor { background: linear-gradient(180deg, rgba(221,211,236,.55), rgba(206,195,226,.85)) !important; }
`

// 信箱撕封条：禁掉横向触摸拖拽，只留「点一下撕开」。
//
// QMuse 运行时把 iframe 内的快速横向触摸拖拽判定成平台手势，
// touchMove 过程中打印
//   [QMuseRender] Blocked AlipayJSBridge JSAPI: handleLoggingAction
// 然后把整个页面（含 QMuse 壳自己的 srcdoc iframe）卸载重建。
//
// 实测：
//   鼠标拖拽   不触发卸载（但也撕不开，包只认 pointer/touch）
//   点一下     不触发，信纸正常展开
//   触摸拖拽   必触发整页卸载
//   拦 pointermove（capture）  无效——QMuse 拦的是浏览器层 touch 事件
//   touchmove 上 preventDefault + stopPropagation（capture）  有效
//
// 包里 tear() 原本是「拖着小贴纸往左撕，或者点一下自动撕开」。
// 点一下那条路安全，所以把撕拉条上的拖拽禁掉，click 仍会冒到 .ev 上
// 触发自动撕开。提示文案也从「沿虚线撕开」改成「轻点撕开」。
//
// 作用域必须收窄到撕拉条：信箱还有「上滑翻下一封 / 下滑翻回」，
// 全局拦 touchmove 会把翻信一起废掉。所以先记 touchstart 落在哪，
// 只在 .strip / .tab 上 preventDefault。
//
// 文案用 MutationObserver 改：tip() 是在撕封条之前才建的，
// 定时器会跑在它前面，改不到。
// 信箱的读信层底部有「收起 / 回信」两个按钮（#bar）。
//
// 遮挡链：#bar 是 #read 的子元素，.bar 的 z-index:80 只在 #read 的层叠
// 上下文里生效；而 #read 自己 z-index:40，#pile 里每封信的内联 z-index
// 是 96–100——信封堆一开，「收起」就被最上面那封信盖住。
// 实测 elementFromPoint 命中 #pile 而不是按钮；JS click() 有效，
// 说明功能没坏，纯粹是被遮挡。
//
// 原始层级：.top 顶栏 120 / #read 40 / #stack 20 / #pile 里的信 96-100。
// 修法：#read 抬到 110——高于信（100），低于顶栏（120）。
//
// 试过抬到 120（和顶栏同级）：#rbg 读信背景会挡住顶栏返回按钮，
// 命中变成 rbg。子元素再高也出不了父级的层叠上下文，所以只抬 #bar 无效。
// 也不碰 position / inset / height——包的布局靠 absolute 定位算，
// 改 position 会把 bar 挤出屏幕（试过，bar 的 y 变成 -10）。
const MAILBOX_TEAR_FIX = `
  .strip, .tab { touch-action: none; }
  #read { z-index: 110 !important; }
`
const MAILBOX_TEAR_JS = `
  (function () {
    // 「收起」在打字动画期间也要能点。
    // 包里 closeLetter() 第一句是 if (busy) return，打字没跑完就点不动。
    // 收起不需要等打字：hideRead() 会把整张信纸淡出。
    // 这里在捕获阶段拦 #bar 的点击，命中「收起」就直接收。
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var btn = t.closest('#bar .pill, #bar button');
      if (!btn) return;
      if (!/收起/.test(btn.textContent || '')) return;
      // 阻止包自己的 onclick（它会被 busy 挡住）
      e.stopImmediatePropagation();
      e.preventDefault();
      var R = document.querySelector('#read');
      var S = document.querySelector('#stack');
      var app = document.querySelector('#app');
      if (!R) return;
      // 直接收起：移除 on 类、清掉信纸、恢复信封堆
      R.classList.remove('on');
      var RBG = document.querySelector('#rbg');
      if (RBG) { try { RBG.getAnimations().forEach(function (a) { a.cancel() }) } catch (_) {} }
      ['.paper', '.col', '.tip', '.fly', '.chips', '.attbar', '.rig', '.slotbox'].forEach(function (sel) {
        R.querySelectorAll(sel).forEach(function (el) { el.remove() });
      });
      var bar = document.querySelector('#bar');
      if (bar) bar.innerHTML = '';
      if (app) app.classList.add('tray');
      if (S && S.classList.contains('on')) {
        // 信封堆已开：重新渲染一次，让最上面那封回到可见
        try {
          var pile = document.querySelector('#pile');
          if (pile) pile.scrollTop = 0;
        } catch (_) {}
      }
    }, true);

    var onStrip = false;
    document.addEventListener('touchstart', function (e) {
      var t = e.target;
      onStrip = !!(t && t.closest && t.closest('.strip, .tab'));
    }, { capture: true, passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!onStrip) return;
      e.preventDefault();
      e.stopPropagation();
    }, { capture: true, passive: false });

    // 「沿虚线撕开」是在教用户拖拽，改成「轻点撕开」
    var patch = function (root) {
      var t = root.querySelector && root.querySelector('.tip');
      if (t && /撕\\s*开/.test(t.textContent || '')) t.textContent = '轻 点 撕 开';
    };
    patch(document);
    var R = document.querySelector('#read');
    if (R && window.MutationObserver) {
      new MutationObserver(function (list) {
        list.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType === 1 && n.classList && n.classList.contains('tip')) {
              if (/撕\\s*开/.test(n.textContent || '')) n.textContent = '轻 点 撕 开';
            }
          });
        });
      }).observe(R, { childList: true });
    }
  })();
`

let shellStyleInjected = false
function ensureShellStyle() {
  if (shellStyleInjected || typeof document === 'undefined') return
  const style = document.createElement('style')
  style.id = 'maPkgShellStyle'
  style.textContent = SHELL_CSS
  document.head.appendChild(style)
  shellStyleInjected = true
}

function injectInto(doc, pkg) {
  const style = doc.createElement('style')
  style.id = 'maPkgPatch'
  style.textContent = PKG_PATCH + PKG_TOP_FIX
    + (pkg === 'album' ? ALBUM_TONE_FIX : '')
    + (pkg === 'mailbox' ? MAILBOX_TEAR_FIX : '')
  doc.head.appendChild(style)

  if (pkg === 'mailbox') {
    const script = doc.createElement('script')
    script.textContent = MAILBOX_TEAR_JS
    doc.body.appendChild(script)
  }
}

// 注意：这里不要给包桥接 localStorage。
// 包跑在无 src 的 iframe（about:blank）里，它继承父页面的 origin，
// frame.contentWindow.localStorage 本来就是同一个存储，直接可用。
// 之前加过一层 shim 把包的数据写进外层 window.localStorage，
// QMuse 运行时监听到存储变化会整页重载——用户撕封条时整个应用被刷掉。

Component({
  lifetimes: {
    attached() { this.mount() },
    detached() { this.unmount() }
  },

  methods: {
    mount() {
      if (typeof document === 'undefined') return
      const host = document.querySelector('[data-pkg="shelf"]')
      if (!host) return

      ensureShellStyle()

      const frame = document.createElement('iframe')
      frame.setAttribute('title', '收藏')
      frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#EDF1F9'

      host.innerHTML = ''
      host.appendChild(frame)
      const doc = frame.contentWindow.document
      doc.open()
      doc.write(html)
      doc.close()
      this._frame = frame
      this._host = host

      // 收藏页里点卡片时会调 parent.maOpenPkg(pkg, idx) / parent.maOpenLetter()
      window.maOpenPkg = (pkg, idx) => this.openPkg(pkg, idx)
      window.maOpenLetter = () => this.openPkg('mailbox', 0)
      window.maClosePkg = () => this.closePkg()
    },

    openPkg(pkg, idx) {
      const content = PKG[pkg]
      if (!content) return

      let layer = this._layer
      if (!layer) {
        layer = document.createElement('div')
        layer.id = 'maPkgLayer'
        layer.innerHTML =
          '<div id="maPkgBar">' +
          '<button id="maPkgBack" type="button">‹ 收藏</button>' +
          '<span id="maPkgTitle"></span>' +
          '</div>' +
          '<iframe id="maPkgFrame" title="收藏内容"></iframe>'
        document.body.appendChild(layer)
        layer.querySelector('#maPkgBack').addEventListener('click', () => this.closePkg())
        this._layer = layer
      }

      layer.querySelector('#maPkgTitle').textContent = TITLE[pkg] || ''
      layer.style.display = 'flex'

      // 每次都新建 iframe。复用同一个 iframe 会共用 window，三个包顶层都有
      // `const A` 这类声明，doc.open() 不清全局作用域，第二次打开就整包
      // SyntaxError，脚本全不执行（DOM 在所以看着像正常）。
      const old = layer.querySelector('#maPkgFrame')
      if (old) old.remove()
      const frame = document.createElement('iframe')
      frame.id = 'maPkgFrame'
      frame.setAttribute('title', '收藏内容')
      layer.appendChild(frame)

      const doc = frame.contentWindow.document
      doc.open()
      doc.write(content)
      doc.close()

      injectInto(doc, pkg)

      // 跳到具体那一项。三个包都在启动时挂了自己的全局入口，
      // 这里在文档写完后调用；找不到入口就停在包首页，不报错。
      this._pending = { pkg, idx }
      const w = frame.contentWindow
      const jump = () => {
        const p = this._pending
        if (!p) return
        try { this.jumpTo(w, p.pkg, p.idx) } catch (_) {}
      }
      if (w.document.readyState === 'complete') setTimeout(jump, 60)
      else w.addEventListener('load', () => setTimeout(jump, 60), { once: true })
      // 兜底：包可能用 rAF 初始化，第二帧再试一次
      setTimeout(jump, 600)
    },

    // 各包没有统一的「打开第 n 项」接口，这里按包分别处理。
    jumpTo(w, pkg, idx) {
      if (typeof idx !== 'number' || idx < 0) return
      const doc = w.document

      if (pkg === 'mailbox') {
        // 信箱：停在邮筒首页，用户自己点开门、翻信。
        // 它的翻信只认上滑/下滑手势，没有可编程入口，硬改会把手感弄坏。
        return
      }

      if (pkg === 'wall') {
        // 照片墙：数据项带 data-i，点开详情
        const items = doc.querySelectorAll('#items [data-i], #items .it, #items > *')
        const el = items[idx]
        if (el) el.click()
        return
      }

      if (pkg === 'album') {
        // 时光相册：书架上第 idx 本书
        const books = doc.querySelectorAll('#row .bk, #row > *')
        const el = books[idx]
        if (el) el.click()
      }
    },

    closePkg() {
      const layer = this._layer
      if (!layer) return
      this._pending = null
      layer.style.display = 'none'
      // 直接移除 iframe：留着会让包里的 rAF 循环和音频继续跑。
      const frame = layer.querySelector('#maPkgFrame')
      if (frame) frame.remove()
    },

    unmount() {
      window.maOpenPkg = null
      window.maClosePkg = null
      window.maOpenLetter = null
      if (this._layer) { this._layer.remove(); this._layer = null }
      if (this._host) this._host.innerHTML = ''
      this._frame = null
      this._host = null
      this._pending = null
    }
  }
})
