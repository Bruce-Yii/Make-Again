// 本地预览：回忆页 + 做成纪念礼物
//
// 这个文件只做界面演示，数据是假的。
// 目的：让人看到「回忆页 → 做成纪念礼物 → 四类收藏」这条流程长什么样。
const fs = require('fs')
const path = require('path')

const OUT = path.resolve(__dirname, '../本地原型')

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>Make Again · 回忆</title>
<style>
* { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
html, body { margin: 0; height: 100%; overflow: hidden; }
body {
  background: radial-gradient(ellipse 58% 44% at 50% 50%, rgba(188,215,250,.45), transparent 70%),
              radial-gradient(ellipse 52% 40% at 50% 50%, rgba(250,220,234,.4), transparent 70%),
              radial-gradient(ellipse 48% 38% at 50% 50%, rgba(222,201,250,.32), transparent 70%),
              #F8FAFF;
  color: #35333D;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  display: flex; align-items: center; justify-content: center;
}
#app { position: relative; width: min(100vw, 430px); height: min(100vh, 900px); overflow: hidden; display: flex; flex-direction: column; }
@media (min-width: 500px) { #app { border-radius: 40px; box-shadow: 0 40px 100px rgba(50,30,70,.25); } }

/* ===== 顶栏 ===== */
.topbar { flex: none; display: flex; align-items: center; justify-content: space-between;
  padding: 54px 22px 14px; }
.tb-avatar { width: 40px; height: 40px; border-radius: 50%; border: 0; padding: 0;
  background: linear-gradient(160deg, #FBE6EE, #E3DCF6);
  box-shadow: 0 0 0 2px #FFF, 0 4px 12px rgba(110,90,150,.2);
  display: grid; place-items: center; color: rgba(31,28,39,.5); cursor: pointer; }
.tb-seg { position: relative; display: flex; padding: 4px; border-radius: 22px;
  background: rgba(255,255,255,.55); box-shadow: inset 0 1px 0 #FFF, 0 4px 12px rgba(110,90,150,.10); }
.tb-seg-thumb { position: absolute; top: 4px; left: 4px; width: calc(50% - 4px); height: calc(100% - 8px);
  border-radius: 18px; background: #FFF; box-shadow: 0 2px 8px rgba(110,90,150,.14);
  transition: transform .28s cubic-bezier(.2,.8,.2,1); }
.tb-seg-item { position: relative; z-index: 1; padding: 6px 18px; font-size: 13px;
  color: #9E98A6; cursor: pointer; transition: color .2s; }
.tb-seg-item.on { color: #665273; font-weight: 600; }

/* ===== 内容区 ===== */
#content { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 0 14px 110px; }

/* ===== 回忆：一整张信纸 ===== */
.mp-sheet { padding: 22px 20px 18px; border-radius: 6px; background: #FBF8F3;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 12px 30px rgba(60,40,90,.10); }
.mp-sec { margin-bottom: 26px; }
.mp-sec:last-child { margin-bottom: 0; }
.mp-head { display: flex; align-items: center; gap: 9px; margin-bottom: 9px; }
.mp-h { flex-shrink: 0; font-family: "Songti SC","STSong",serif; font-size: 16px; font-weight: 600;
  letter-spacing: 1px; color: #2B2733; }
.mp-rule { flex: 1; min-width: 12px; height: 1px; background: rgba(43,39,51,.14); }
.mp-count { flex-shrink: 0; font-size: 11.5px; color: rgba(43,39,51,.45); }

.mp-line { display: flex; gap: 12px; padding: 8px 0; }
.mp-line + .mp-line { border-top: 1px dashed rgba(43,39,51,.12); }
.mp-day { width: 46px; flex-shrink: 0; padding-top: 3px; font-size: 11px; color: rgba(43,39,51,.42); }
.mp-text { flex: 1; min-width: 0; font-size: 14.5px; line-height: 1.75; color: #2B2733; }

/* 信封 */
.mp-env { position: relative; height: 118px; margin: 13px 3px 0; border-radius: 3px;
  overflow: hidden; background: linear-gradient(160deg,#F5EFE4,#E8DED0);
  box-shadow: 0 5px 12px rgba(60,40,90,.10); cursor: pointer; }
.mp-env:active { transform: scale(.98); opacity: .85; }
.mp-env-stamp { position: absolute; right: 10px; top: 8px; width: 38px; height: 44px;
  background: linear-gradient(150deg,#F2D8E4,#D9BFD0); border-radius: 2px;
  border: 1px dashed rgba(255,255,255,.7); transform: rotate(4deg); }
.mp-env-seal { position: absolute; left: 50%; top: 58%; width: 44px; height: 44px; margin-left: -22px;
  border-radius: 50%; background: radial-gradient(circle at 36% 32%, #E8A0B4, #C06A88 60%, #A85570);
  box-shadow: 0 3px 6px rgba(120,50,80,.35), inset 0 -2px 4px rgba(0,0,0,.15); }
.mp-env-title { position: absolute; left: 14px; right: 100px; bottom: 11px; font-size: 14.5px;
  color: #3B3445; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.mp-env-sub { position: absolute; right: 12px; bottom: 12px; max-width: 90px; font-size: 10.5px;
  color: rgba(59,52,69,.5); }

/* 照片 */
.mp-gallery { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 20px 0; padding: 13px 3px 2px; }
.mp-keep { position: relative; width: 47%; }
.mp-keep.is-photo { padding: 6px 6px 26px; background: #FFF; box-shadow: 0 5px 11px rgba(60,40,90,.14);
  transform: rotate(var(--tilt,0deg)); }
.mp-photo { display: block; width: 100%; height: 120px; background: linear-gradient(150deg,#E4E0EC,#CFC8DC); }
.mp-caption { position: absolute; left: 5px; right: 5px; bottom: 6px; text-align: center;
  font-family: "Songti SC","STSong",serif; font-size: 11px; color: rgba(43,39,51,.6); }
.mp-tape { position: absolute; top: -11px; left: 50%; width: 65px; margin-left: -32px;
  height: 18px; background: rgba(232,220,240,.85); transform: rotate(-4deg); }

/* ===== 做成纪念礼物 ===== */
/* 固定在底部：它在屏幕外没人会滚下去找，必须一直在视野里 */
.mp-gift { position: absolute; left: 14px; right: 14px; bottom: 16px; z-index: 20;
  display: flex; align-items: center; gap: 10px;
  padding: 15px 17px; border-radius: 7px; background: rgba(251,248,243,.97);
  backdrop-filter: blur(12px);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.9), 0 8px 24px rgba(60,40,90,.16);
  cursor: pointer; transition: transform .18s; }
.mp-gift:active { transform: scale(.98); opacity: .8; }
.mp-gift-main { flex: 1; min-width: 0; }
.mp-gift-title { display: block; font-family: "Songti SC","STSong",serif; font-size: 16px;
  font-weight: 600; letter-spacing: 1px; color: #2B2733; }
.mp-gift-desc { display: block; margin-top: 4px; font-size: 12px; line-height: 1.6; color: rgba(43,39,51,.55); }
.mp-gift-arrow { flex: none; font-size: 20px; color: rgba(107,90,142,.5); }

/* ===== 收藏层（全屏） ===== */
#shelf { position: absolute; inset: 0; z-index: 50; background: #EDF1F9;
  display: none; flex-direction: column; }
#shelf.on { display: flex; }
.shelf-top { flex: none; display: flex; align-items: center; gap: 10px;
  padding: 54px 18px 12px; background: rgba(237,241,249,.95);
  backdrop-filter: blur(12px); border-bottom: 1px solid rgba(74,61,88,.10); }
.shelf-back { border: 1px solid rgba(74,61,88,.25); border-radius: 999px;
  background: rgba(255,255,255,.6); color: #4A3D58; font: inherit; font-size: 13px;
  padding: 6px 16px 6px 10px; cursor: pointer; }
.shelf-title { font-size: 12px; color: #7A6A89; letter-spacing: .2em; }
.shelf-frame { flex: 1; border: 0; width: 100%; background: #EDF1F9; }
</style>
</head>
<body>
<div id="app">
  <div class="topbar">
    <button class="tb-avatar" aria-label="我的">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
        <circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
      </svg>
    </button>
    <div class="tb-seg">
      <div class="tb-seg-thumb" style="transform: translateX(100%)"></div>
      <div class="tb-seg-item">陪伴</div>
      <div class="tb-seg-item on">回忆</div>
    </div>
    <div style="width:40px"></div>
  </div>

  <div id="content">
    <div class="mp-sheet">
      <!-- 我们的故事 -->
      <div class="mp-sec">
        <div class="mp-head"><span class="mp-h">我们的故事</span><div class="mp-rule"></div><span class="mp-count">8 件</span></div>
        <div class="mp-line"><span class="mp-day">3月14</span><span class="mp-text">缩在纸箱里发抖，抱起来只有一个巴掌大。那晚它睡在我枕头边。</span></div>
        <div class="mp-line"><span class="mp-day">4月02</span><span class="mp-text">第一次洗澡，洗完像一只委屈的拖把。之后每次看到浴室门都绕道走。</span></div>
        <div class="mp-line"><span class="mp-day">10月05</span><span class="mp-text">每天下午三点准时趴到窗台上晒太阳，等我下班。</span></div>
      </div>

      <!-- 收到的信 -->
      <div class="mp-sec">
        <div class="mp-head"><span class="mp-h">收到的信</span><div class="mp-rule"></div><span class="mp-count">2 封</span></div>
        <div class="mp-env">
          <div class="mp-env-stamp"></div><div class="mp-env-seal"></div>
          <div class="mp-env-title">主创写给你的信</div>
          <div class="mp-env-sub">来自 Make Again</div>
        </div>
        <div class="mp-env" style="transform:rotate(-0.8deg)">
          <div class="mp-env-stamp"></div><div class="mp-env-seal"></div>
          <div class="mp-env-title">三个月后的你</div>
          <div class="mp-env-sub">2026.08.26</div>
        </div>
      </div>

      <!-- 照片和物品 -->
      <div class="mp-sec">
        <div class="mp-head"><span class="mp-h">照片和物品</span><div class="mp-rule"></div><span class="mp-count">4 件</span></div>
        <div class="mp-gallery">
          <div class="mp-keep is-photo" style="--tilt:-1.2deg">
            <div class="mp-tape"></div><div class="mp-photo"></div>
            <div class="mp-caption">初雪</div>
          </div>
          <div class="mp-keep is-photo" style="--tilt:1.4deg">
            <div class="mp-tape"></div><div class="mp-photo"></div>
            <div class="mp-caption">小麦岛的落日</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 做成纪念礼物 -->
    <div class="mp-gift" id="giftBtn">
      <div class="mp-gift-main">
        <div class="mp-gift-title">做成纪念礼物</div>
        <div class="mp-gift-desc">把这段日子整理成一份能带走的纪念</div>
      </div>
      <div class="mp-gift-arrow">›</div>
    </div>
  </div>

  <!-- 收藏层 -->
  <div id="shelf">
    <div class="shelf-top">
      <button class="shelf-back" id="shelfBack">‹ 回忆</button>
      <span class="shelf-title">做 成 纪 念</span>
    </div>
    <iframe class="shelf-frame" id="shelfFrame" title="收藏"></iframe>
  </div>
</div>

<script>
  const gift = document.getElementById('giftBtn')
  const shelf = document.getElementById('shelf')
  const frame = document.getElementById('shelfFrame')
  const back = document.getElementById('shelfBack')

  gift.addEventListener('click', () => {
    shelf.classList.add('on')
    if (!frame.src || frame.src === 'about:blank') frame.src = '收藏-融合版.html'
  })
  back.addEventListener('click', () => {
    shelf.classList.remove('on')
  })
</script>
</body>
</html>
`

fs.writeFileSync(path.join(OUT, '回忆页-带礼物入口.html'), html, 'utf8')
console.log('已生成: 回忆页-带礼物入口.html')
console.log(`大小: ${Math.round(Buffer.byteLength(html) / 1024)}KB`)



