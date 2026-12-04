import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

// 作品本体是 源码 目录构建出的单文件 H5（sync.mjs 同步成 public/make-again.html）。
//
// 为什么不用 `?raw` 内联：
//   6MB 的 HTML 内联进主 chunk 后，产物体积会让平台的移动安全扫描拒绝整包，
//   表现为发布单显示 DEPLOYED 但静态资源 404，线上永远是旧版本。
//   改成运行时 fetch，主 chunk 保持 400KB 级别，内容照旧完整。
//
// 两种数据模式：
//   默认          真后端（已为 QMuse 域名放开 CORS）
//   /?demo=1     离线演示：本机数据，后端不可用时也能把流程走完
// 注意：平台会给页面里的 localStorage 加命名空间前缀，所以开关必须注入到 iframe 内部。
const params = new URLSearchParams(window.location.search);
const demoMode = params.get("demo") === "1";
const apiBase = params.get("api") || "https://makeagain.edsionc.top/api";
const injectScript = demoMode
  ? `<script>window.__MA_DEMO__=true</script>`
  : `<script>window.__MA_API_OVERRIDE__=${JSON.stringify(apiBase)}</script>`;

// 测试密码：默认不开启（评委直接可看）。需要内部锁时用 /?lock=1 打开。
// 说明：这是页面级软门槛，源码可读，只用于挡住随手点开的访问，不是安全边界。
const ACCESS_PASSWORD = "makeagain";
const UNLOCK_KEY = "ma_test_unlocked";
const lockEnabled = params.get("lock") === "1";

export const Route = createFileRoute("/")({ component: MakeAgain });

function MakeAgain() {
  const [unlocked, setUnlocked] = useState(!lockEnabled);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  // 作品 HTML 在运行时取，不内联进主包（见文件顶部说明）
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/assets/make-again.html")
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(String(res.status)))))
      .then((text) => {
        if (!alive) return;
        setHtml(
          text.includes("<body>")
            ? text.replace("<body>", `<body>${injectScript}`)
            : injectScript + text,
        );
      })
      .catch(() => {
        if (alive) setHtml(injectScript + "<p style=\"font:14px sans-serif;padding:40px\">作品加载失败，请刷新重试。</p>");
      });
    return () => {
      alive = false;
    };
  }, []);

  // 平台在右下角固定挂了一个浮标，正好压住聊天页的发送键。
  // 它自带关闭按钮，这里替用户点掉；6 秒后还在就直接移除节点。
  useEffect(() => {
    const dismiss = () => {
      const close = document.querySelector<HTMLElement>(".muse-pill-close");
      if (close) close.click();
    };
    dismiss();
    const timer = window.setInterval(dismiss, 1500);
    const sweep = window.setTimeout(() => {
      document.querySelectorAll(".muse-pill-wrapper").forEach((el) => el.remove());
      window.clearInterval(timer);
    }, 6000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(sweep);
    };
  }, []);

  useEffect(() => {
    if (!lockEnabled) return;
    try {
      if (localStorage.getItem(UNLOCK_KEY) === "1") setUnlocked(true);
    } catch (_) {
      /* 无痕模式下读不到 localStorage，就当没解锁 */
    }
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (input.trim() === ACCESS_PASSWORD) {
      try {
        localStorage.setItem(UNLOCK_KEY, "1");
      } catch (_) {}
      setUnlocked(true);
      setError("");
    } else {
      setError("密码不对");
    }
  };

  if (!unlocked) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(160deg,#f6d5e3 0%,#e8dcf4 45%,#dce7f8 100%)",
          fontFamily: "-apple-system,BlinkMacSystemFont,sans-serif",
          padding: 24,
        }}
      >
        <form
          onSubmit={submit}
          style={{
            width: "100%",
            maxWidth: 320,
            background: "rgba(255,255,255,0.72)",
            borderRadius: 24,
            padding: "28px 22px",
            boxShadow: "0 18px 50px rgba(96,74,120,0.16)",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 22, letterSpacing: 1, color: "#2f2738" }}>Make Again</div>
          <div style={{ fontSize: 13, color: "#7d7389", marginTop: 6 }}>内部测试中，请输入访问密码</div>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="访问密码"
            autoFocus
            style={{
              width: "100%",
              marginTop: 20,
              padding: "12px 16px",
              borderRadius: 999,
              border: "1px solid #e0d6ec",
              background: "#fff",
              fontSize: 15,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
          {error ? <div style={{ color: "#c2536b", fontSize: 12, marginTop: 8 }}>{error}</div> : null}
          <button
            type="submit"
            style={{
              width: "100%",
              marginTop: 14,
              padding: "12px 0",
              borderRadius: 999,
              border: 0,
              background: "#2f2738",
              color: "#fff",
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            进入
          </button>
        </form>
      </div>
    );
  }

  if (!html) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "grid",
          placeItems: "center",
          background: "#F8FAFF",
          color: "#8A8098",
          font: "13px -apple-system, 'PingFang SC', sans-serif",
          letterSpacing: ".2em",
        }}
      >
        正在打开…
      </div>
    );
  }

  return (
    <iframe
      title="Make Again"
      srcDoc={html}
      allow="microphone; autoplay"
      style={{
        position: "fixed",
        inset: 0,
        border: 0,
        width: "100%",
        height: "100%",
        display: "block",
        background: "#efeaf6",
      }}
    />
  );
}
