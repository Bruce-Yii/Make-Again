// 按住说话：申请麦克风 → 开始录 → 松手停止。录到的是临时文件，交给 service 转文字。
//
// 两套入口都要覆盖，因为页面用法不同：
//   - 引导页用 holdRecorder(...)：自己管按下/松开。
//   - 聊天页直接用 wx.getRecorderManager()：按小程序录音管理器的事件模型走。
//
// 浏览器里两者都落在同一套 WebAudio 录音上：getUserMedia 采 PCM → 降采样 16k →
// 手写 WAV 头（后端只认 WAV/MP3，MediaRecorder 在安卓上出的是 webm/opus）。
//
// 三个体验问题的处理：
//   1. 长按后要等一两秒才开始 → 预热：页面空闲时先把麦克风流拿到并挂起，
//      按下瞬间直接开录，不再等 getUserMedia 的冷启动。
//   2. 手指滑出圆圈就断 → 不再「出圈即取消」。滑动只用来标记「松手时丢弃」，
//      录音本身继续，松手才决定发不发。阈值按屏幕宽度算，不按按钮半径。
//   3. 轻微移动就失效 → 移动小于阈值完全忽略，不触发任何状态变化。
const config = require('./config')
const isH5 = typeof config.isH5 === 'function' ? config.isH5 : () => false

const TARGET_RATE = 16000
const MAX_SECONDS = 60
// 手指上移超过这个比例（相对屏幕高度）才算「想取消」
const CANCEL_RATIO = 0.12
// 小于这个位移（px）当作手抖，完全忽略
const JITTER_PX = 8

function mergeChunks(list) {
  let total = 0
  list.forEach(chunk => { total += chunk.length })
  const out = new Float32Array(total)
  let offset = 0
  list.forEach(chunk => { out.set(chunk, offset); offset += chunk.length })
  return out
}

// 取平均降采样，16k 足够语音识别
function downsample(input, inRate, outRate) {
  if (!input.length) return input
  if (inRate === outRate) return input
  const ratio = inRate / outRate
  const length = Math.floor(input.length / ratio)
  const out = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio)
    const end = Math.min(input.length, Math.floor((i + 1) * ratio))
    let sum = 0
    for (let j = start; j < end; j++) sum += input[j]
    out[i] = sum / Math.max(1, end - start)
  }
  return out
}

function encodeWav(samples, rate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const str = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)) }
  str(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  str(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  let offset = 44
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
    offset += 2
  }
  return new Blob([view], { type: 'audio/wav' })
}

// 预热：把麦克风流提前拿到并挂在后台。
// 只在用户已经点过页面（有手势）之后调用，否则浏览器会拦。
const warm = { stream: null, ctx: null, promise: null }

function prewarm() {
  if (!isH5() || typeof navigator === 'undefined' || !navigator.mediaDevices) return Promise.resolve(null)
  if (warm.stream && warm.stream.getTracks().every(track => track.readyState === 'live')) return Promise.resolve(warm.stream)
  if (warm.promise) return warm.promise
  warm.promise = navigator.mediaDevices
    .getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    .then(stream => {
      warm.stream = stream
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (Ctx) { warm.ctx = new Ctx(); if (warm.ctx.state === 'suspended') warm.ctx.resume().catch(() => {}) }
      return stream
    })
    .catch(() => null)
    .finally(() => { warm.promise = null })
  return warm.promise
}

// 一次录音的采集句柄，供 holdRecorder 和 recorderManager 共用
function createCapture() {
  let stream = null, ctx = null, source = null, node = null
  let chunks = [], recording = false, startedAt = 0, reused = false

  async function begin() {
    // 优先用预热好的流，省掉 getUserMedia 的冷启动
    const ready = warm.stream && warm.stream.getTracks().every(track => track.readyState === 'live')
    if (ready) {
      stream = warm.stream
      reused = true
    } else {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      })
      reused = false
    }
    const Ctx = window.AudioContext || window.webkitAudioContext
    ctx = warm.ctx && warm.ctx.state !== 'closed' ? warm.ctx : new Ctx()
    if (!warm.ctx) warm.ctx = ctx
    if (ctx.state === 'suspended') await ctx.resume()
    source = ctx.createMediaStreamSource(stream)
    node = ctx.createScriptProcessor(4096, 1, 1)
    chunks = []
    node.onaudioprocess = event => {
      if (!recording) return
      chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)))
    }
    source.connect(node)
    node.connect(ctx.destination)
    recording = true
    startedAt = Date.now()
  }

  function cleanup() {
    try { if (node) { node.onaudioprocess = null; node.disconnect() } } catch (_) {}
    try { if (source) source.disconnect() } catch (_) {}
    // 预热流留着复用，别把麦克风关掉，否则下次又要冷启动
    if (stream && !reused) { try { stream.getTracks().forEach(track => track.stop()) } catch (_) {} }
    node = null; source = null; ctx = null; stream = null
  }

  function finish() {
    if (!recording) return null
    recording = false
    const duration = Date.now() - startedAt
    const captured = chunks
    chunks = []
    cleanup()
    try {
      const pcm = downsample(mergeChunks(captured), 44100, TARGET_RATE)
      const url = URL.createObjectURL(encodeWav(pcm, TARGET_RATE))
      return { filePath: url, durationMs: duration }
    } catch (_) {
      return null
    }
  }

  function abort() { recording = false; chunks = []; cleanup() }
  return { begin, finish, abort, isRecording: () => recording }
}

// ---------- 引导页：按住/松开 ----------
function webHoldRecorder(handlers) {
  const h = handlers || {}
  const capture = createCapture()
  let holding = false, recording = false, timer = null, seconds = 0
  let startX = 0, startY = 0, cancelIntent = false
  const state = s => h.onState && h.onState(s)

  function stop() {
    if (!recording) { timer && clearInterval(timer); capture.abort(); return }
    recording = false
    clearInterval(timer)
    timer = null
    const result = capture.finish()
    const dropped = cancelIntent
    holding = false
    cancelIntent = false
    state({ recording: false, seconds: 0, canceling: false })
    if (dropped) return
    if (!result) { h.onError && h.onError('这段录音没能保存，可以再说一次'); return }
    if (result.durationMs < 1000) { h.onError && h.onError('说话时间太短，请至少说 1 秒'); return }
    h.onDone && h.onDone({ filePath: result.filePath, duration: Math.min(MAX_SECONDS, Math.max(1, Math.round(result.durationMs / 1000))) })
  }

  return {
    prewarm,
    press(event) {
      if (holding || recording) return
      holding = true
      cancelIntent = false
      // 兼容 TouchEvent 和 PointerEvent
      const touch = (event && event.touches && event.touches[0]) || (event && typeof event.clientY === 'number' ? event : null)
      startX = touch ? touch.clientX : 0
      startY = touch ? touch.clientY : 0
      state({ preparing: true, canceling: false })
      capture.begin().then(() => {
        // 手指在拿到麦克风之前就松开了：不录了
        if (!holding) { capture.abort(); state({ recording: false, seconds: 0 }); return }
        recording = true
        seconds = 0
        state({ recording: true, seconds: 0, canceling: false })
        timer = setInterval(() => { seconds = Math.min(MAX_SECONDS, seconds + 1); state({ recording: true, seconds, canceling: cancelIntent }) }, 1000)
        state({ preparing: false })
      }).catch(error => {
        holding = false
        state({ preparing: false })
        const denied = error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
        h.onError && h.onError(denied ? '没有拿到麦克风权限，可以在浏览器设置里允许后再试，也可以直接打字' : '这个浏览器暂时录不了音，可以打字告诉我')
      })
    },
    // 手指移动：只更新「松手要不要丢弃」，录音继续，绝不中断
    move(event) {
      if (!holding) return
      // 兼容两种事件：TouchEvent 带 touches，PointerEvent 直接用 clientX/Y
      const touch = (event && event.touches && event.touches[0]) || (event && typeof event.clientY === 'number' ? event : null)
      if (!touch) return
      const dx = Math.abs(touch.clientX - startX)
      const dy = touch.clientY - startY
      // 手抖范围内忽略——但已经在取消态时要允许恢复，所以只在「本来就没取消」时才提前返回
      if (!cancelIntent && dx < JITTER_PX && Math.abs(dy) < JITTER_PX) return
      const threshold = (window.innerHeight || 800) * CANCEL_RATIO
      const next = dy < -threshold
      if (next !== cancelIntent) {
        cancelIntent = next
        state({ recording, seconds, canceling: cancelIntent })
      }
    },
    release() {
      holding = false
      if (recording) { stop() } else { capture.abort(); state({ preparing: false }) }
    },
    cancel() { holding = false; recording = false; cancelIntent = false; clearInterval(timer); capture.abort(); state({ recording: false, seconds: 0, canceling: false }) },
    destroy() { holding = false; recording = false; cancelIntent = false; clearInterval(timer); capture.abort() }
  }
}

// ---------- 聊天页：wx.getRecorderManager 的事件模型 ----------
function webRecorderManager() {
  const callbacks = { Start: new Set(), Stop: new Set(), Error: new Set(), InterruptionBegin: new Set() }
  const capture = createCapture()
  let recording = false, timer = null

  const emit = (name, arg) => callbacks[name].forEach(callback => { try { callback(arg) } catch (_) {} })

  function stop() {
    if (!recording) return
    recording = false
    clearInterval(timer)
    timer = null
    const result = capture.finish()
    if (!result) { emit('Error', { errMsg: 'recorder:fail save' }); return }
    emit('Stop', { tempFilePath: result.filePath, duration: result.durationMs })
  }

  return {
    prewarm,
    start(options) {
      if (recording) return
      capture.begin().then(() => {
        recording = true
        emit('Start')
        const limit = Math.min(MAX_SECONDS, Math.max(1, Math.round(((options && options.duration) || MAX_SECONDS * 1000) / 1000)))
        timer = setTimeout(() => { if (recording) stop() }, limit * 1000)
      }).catch(error => {
        const denied = error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
        emit('Error', { errMsg: denied ? 'recorder:fail auth deny' : 'recorder:fail ' + ((error && error.message) || 'unknown') })
      })
    },
    stop,
    pause() {},
    resume() {},
    onStart(callback) { callbacks.Start.add(callback) },
    offStart(callback) { callbacks.Start.delete(callback) },
    onStop(callback) { callbacks.Stop.add(callback) },
    offStop(callback) { callbacks.Stop.delete(callback) },
    onError(callback) { callbacks.Error.add(callback) },
    offError(callback) { callbacks.Error.delete(callback) },
    onInterruptionBegin(callback) { callbacks.InterruptionBegin.add(callback) },
    offInterruptionBegin(callback) { callbacks.InterruptionBegin.delete(callback) }
  }
}

// H5 里把小程序录音管理器换成真实现（聊天页直接用它）
if (isH5() && typeof wx !== 'undefined' && typeof wx.getRecorderManager === 'function') {
  let shared = null
  wx.getRecorderManager = () => {
    if (!shared) shared = webRecorderManager()
    return shared
  }
}

function holdRecorder(handlers) {
  return isH5() ? webHoldRecorder(handlers) : nativeHoldRecorder(handlers)
}

// ---------- 小程序：原生录音 ----------
function nativeHoldRecorder(handlers) {
  const h = handlers || {}
  let manager = null, holding = false, recording = false, discard = false, request = 0, timer = null, seconds = 0
  const state = s => h.onState && h.onState(s)
  function setup() {
    if (manager) return
    manager = wx.getRecorderManager()
    manager.onStart(onStart); manager.onStop(onStop); manager.onError(onError); manager.onInterruptionBegin(onInterrupt)
  }
  function onStart() {
    if (!holding) { discard = true; manager.stop(); return }
    recording = true; seconds = 0
    state({ recording: true, seconds: 0 })
    timer = setInterval(() => { seconds = Math.min(60, seconds + 1); state({ recording: true, seconds }) }, 1000)
  }
  function onStop(result) {
    clearInterval(timer); recording = false; holding = false
    state({ recording: false, seconds: 0 })
    if (discard) return
    if (!result.tempFilePath || result.duration < 1000) { h.onError && h.onError('说话时间太短，请至少说 1 秒'); return }
    h.onDone && h.onDone({ filePath: result.tempFilePath, duration: Math.min(60, Math.max(1, Math.round(result.duration / 1000))) })
  }
  function onError() { clearInterval(timer); recording = false; holding = false; state({ recording: false, seconds: 0 }); h.onError && h.onError('录音没有成功，请检查麦克风权限后再试') }
  function onInterrupt() { discard = true; holding = false; if (manager) manager.stop() }
  return {
    prewarm() {},
    press() {
      if (holding || recording) return
      if (!wx.getRecorderManager) { h.onError && h.onError('当前环境不支持录音，可以打字回答'); return }
      holding = true; discard = false
      const mine = ++request
      state({ preparing: true })
      wx.authorize({
        scope: 'scope.record',
        success: () => {
          if (mine !== request || !holding) { state({ preparing: false }); return }
          try { setup(); manager.start({ duration: 60000, sampleRate: 16000, numberOfChannels: 1, encodeBitRate: 48000, format: 'mp3' }) }
          catch (_) { holding = false; state({ preparing: false }); h.onError && h.onError('录音暂时不可用，可以打字回答') }
        },
        fail: () => {
          holding = false; state({ preparing: false })
          wx.showModal({ title: '需要麦克风权限', content: '允许使用麦克风后，就可以按住说话。也可以直接打字。', confirmText: '去设置', cancelText: '打字', success: r => { if (r.confirm) wx.openSetting({}) } })
        }
      })
    },
    move() {},
    release() { holding = false; request++; if (manager && recording) manager.stop(); else state({ preparing: false }) },
    cancel() { discard = true; this.release() },
    destroy() {
      clearInterval(timer); discard = true; holding = false
      if (manager) { try { if (recording) manager.stop(); manager.offStart(onStart); manager.offStop(onStop); manager.offError(onError); manager.offInterruptionBegin(onInterrupt) } catch (_) {} }
    }
  }
}

module.exports = { holdRecorder, prewarm }
