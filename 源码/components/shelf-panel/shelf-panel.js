// 收藏面板：透明文件夹 + 四类内容（信件 / 物品 / 照片 / 记忆）
//
// 内容来自最新包的 folder-app.html——纯收藏界面，
// 没有小程序外壳（没有首页/聊天/我的 tab，没有状态栏）。
//
// 点开卡片进入对应的包：
//   信件 → 信箱    物品 → 照片墙
//   照片 → 照片墙  记忆 → 时光相册
//
// 三个包放在 public/ 下（构建后到 dist/ 根），iframe 用 src 按需加载。
// 不内联进主 chunk：三个包合计 10MB，内联会让主 chunk 涨到 29MB，超出发布预算。
const html = require('./page')

const PKG = {
  mailbox: 'pkg-mailbox.html',
  wall: 'pkg-wall.html',
  album: 'pkg-album.html'
}
const TITLE = { mailbox: '信 箱', wall: '照 片 墙', album: '时 光 相 册' }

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

      // 收藏页里点卡片时会调 parent.maOpenPkg(pkg, idx)
      window.maOpenPkg = (pkg, idx) => this.openPkg(pkg, idx)
      window.maClosePkg = () => this.closePkg()
    },

    openPkg(pkg) {
      const file = PKG[pkg]
      if (!file) return

      let layer = this._layer
      if (!layer) {
        layer = document.createElement('div')
        layer.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#D9D2DF;display:flex;flex-direction:column'
        layer.innerHTML =
          '<div style="flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px;' +
          'background:rgba(217,210,223,.95);backdrop-filter:blur(12px);' +
          'border-bottom:1px solid rgba(74,61,88,.12)">' +
          '<button id="maPkgBack" style="border:1px solid rgba(74,61,88,.25);border-radius:999px;' +
          'background:rgba(255,255,255,.6);color:#4A3D58;font:inherit;font-size:13px;' +
          'padding:6px 16px 6px 10px;cursor:pointer">‹ 收藏</button>' +
          '<span id="maPkgTitle" style="font-size:12px;color:#7A6A89;letter-spacing:.2em"></span>' +
          '</div>' +
          '<iframe id="maPkgFrame" style="flex:1;border:0;width:100%;background:#D9D2DF"></iframe>'
        document.body.appendChild(layer)
        layer.querySelector('#maPkgBack').addEventListener('click', () => this.closePkg())
        this._layer = layer
      }

      layer.querySelector('#maPkgTitle').textContent = TITLE[pkg] || ''
      const frame = layer.querySelector('#maPkgFrame')
      frame.src = 'about:blank'
      setTimeout(() => {
        frame.src = file
        layer.style.display = 'flex'
      }, 30)
    },

    closePkg() {
      const layer = this._layer
      if (!layer) return
      const frame = layer.querySelector('#maPkgFrame')
      if (frame) frame.src = 'about:blank'
      layer.style.display = 'none'
    },

    unmount() {
      window.maOpenPkg = null
      window.maClosePkg = null
      if (this._layer) { this._layer.remove(); this._layer = null }
      if (this._host) this._host.innerHTML = ''
      this._frame = null
      this._host = null
    }
  }
})
