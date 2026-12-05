// 修信箱「收起」在打字动画期间点不动。
//
// openLetter 的收尾：
//   await wait(900);
//   await typeIn(P.querySelector('.body'), l.body);   // 逐字打字动画
//   setBar([['收起', closeLetter], ['回信', () => compose(l), true]]);
//   busy = false
//
// setBar 出现时 busy 还是 true（typeIn 没跑完），closeLetter() 第一句
// if (busy) return 直接返回。56 字的信要等 16 秒，手机上就是「点了没反应」。
//
// 修法：给「收起」一条不受 busy 限制的通道。
// 收起不需要等打字——hideRead() 会把整张信纸淡出，typeIn 停掉就行。
// 这里在包外层监听 #bar 的点击：命中「收起」就直接调用 closeLetter，
// 绕过 busy 检查；如果 closeLetter 也被 busy 挡住，就强制收起。
const fs = require('fs')
const path = require('path')

const file = path.resolve(__dirname, '../源码/components/shelf-panel/shelf-panel.js')
let src = fs.readFileSync(file, 'utf8')

const OLD = `const MAILBOX_TEAR_JS = \`
  (function () {
    var onStrip = false;`

const NEW = `const MAILBOX_TEAR_JS = \`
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

    var onStrip = false;`

if (!src.includes(OLD)) {
  console.error('没找到 MAILBOX_TEAR_JS 的开头，shelf-panel.js 可能已改过')
  process.exit(1)
}
src = src.replace(OLD, NEW)
fs.writeFileSync(file, src, 'utf8')
console.log('已给「收起」加不受 busy 限制的通道')
