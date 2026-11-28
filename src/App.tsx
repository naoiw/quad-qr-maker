import { useRef, useState, useEffect } from "react";
import { CORNERS, COVER, QUIET, VERSIONS, covered, type Corner, type Texts, type Version } from "./lib/quad";
import type { GenerationResult } from "./lib/verify";

const INITIAL: Texts = ["A", "B", "C", "D"];
type View = "all" | Corner;

export default function App() {
  const [texts, setTexts] = useState<Texts>(INITIAL);
  const [version, setVersion] = useState<"auto" | Version>("auto");
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<Version | null>(null);
  const [view, setView] = useState<View>("all");
  const [saveError, setSaveError] = useState("");
  const workerRef = useRef<Worker | null>(null);
  useEffect(() => () => workerRef.current?.terminate(), []);

  function stop() {
    workerRef.current?.terminate();
    workerRef.current = null;
    setBusy(false); setProgress(null);
  }

  function reset() {
    stop(); setResult(null); setSaveError("");
  }

  function changeText(index: number, text: string) {
    reset();
    setTexts(old => old.map((value, i) => i === index ? text : value) as unknown as Texts);
  }

  function generate() {
    reset(); setView("all"); setBusy(true);
    try {
      const worker = new Worker(new URL("./lib/generator.worker.ts", import.meta.url), { type: "module" });
      workerRef.current = worker;
      worker.onmessage = (event: MessageEvent<{ type: "progress"; version: Version } | { type: "result"; result: GenerationResult }>) => {
        if (workerRef.current !== worker) return;
        if (event.data.type === "progress") setProgress(event.data.version);
        else { setResult(event.data.result); stop(); }
      };
      worker.onerror = () => {
        if (workerRef.current !== worker) return;
        setResult({ status: "error", message: "生成処理でエラーが発生しました。" }); stop();
      };
      worker.postMessage({ texts, version: version === "auto" ? undefined : version });
    } catch {
      setResult({ status: "error", message: "生成処理を開始できませんでした。" }); stop();
    }
  }

  const matrix = result?.status === "success" ? result.matrix : null;
  const size = matrix ? matrix.size + 2 * QUIET : 0;
  const path = matrix ? Array.from(matrix.modules, (dark, i) => {
    const row = Math.floor(i / matrix.size), col = i % matrix.size;
    return dark && (view === "all" || !covered(matrix.size, row, col, view)) ? `M${col + QUIET} ${row + QUIET}h1v1h-1z` : "";
  }).join("") : "";

  function download() {
    if (!matrix) return;
    setSaveError("");
    try {
      const scale = Math.ceil(768 / size), width = size * scale;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = width;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, width); ctx.fillStyle = "#000";
      matrix.modules.forEach((dark, i) => {
        const row = Math.floor(i / matrix.size), col = i % matrix.size;
        if (dark && (view === "all" || !covered(matrix.size, row, col, view))) {
          ctx.fillRect((col + QUIET) * scale, (row + QUIET) * scale, scale, scale);
        }
      });
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = view === "all" ? "quad-qr.png" : `quad-qr-${view + 1}.png`;
      document.body.append(link);
      try { link.click(); } finally { link.remove(); }
    } catch { setSaveError("PNG画像の生成に失敗しました。"); }
  }

  return (
    <div className="page">
      <header className="site-header">
        <h1 className="site-brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
              <path d="M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" stroke="currentColor" strokeWidth="2" />
              <path d="M6 6h1v1H6z M17 6h1v1h-1z M6 17h1v1H6z M17 17h1v1h-1z" fill="currentColor" />
            </svg>
          </span>QUAD QR MAKER
        </h1>
        <span className="header-caption">EXPERIMENTAL QR GENERATOR</span>
      </header>
      <main className="main-content">
        <p className="notice">4隅に位置検出パターンを持つ実験的なQRコードです。隠す角で読み取れる文字列が変わります。通常のQR規格には準拠せず、全端末での読み取りを保証するものではありません。</p>
        <div className="maker-grid">
          <section className="panel" aria-labelledby="preview-title">
            <h2 id="preview-title">QRコード</h2>
            <div className="qr-preview">
              {matrix ? <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={view === "all" ? "4隅QRコード" : CORNERS[view] + "を隠したQRコード"} shapeRendering="crispEdges">
                <rect width={size} height={size} fill="#fff" /><path d={path} fill="#000" />
              </svg> : <p>{busy ? "生成中…" : "4つの入力から生成します"}</p>}
            </div>
            <div className="views" aria-label="隠す角">
              <button disabled={!matrix} aria-pressed={view === "all"} onClick={() => setView("all")}>全体</button>
              {CORNERS.map((label, i) => <button key={label} disabled={!matrix} aria-pressed={view === i} onClick={() => setView(i as Corner)}>{label}</button>)}
            </div>
            {matrix && <p className="details">Version {matrix.version} · {matrix.size} × {matrix.size} · 隠す範囲 {COVER} × {COVER}セル</p>}
            <div aria-live="polite">
              {result?.status === "success" && <p className="verified">{view === "all" ? "4方向の読み取り一致を確認済み（ZXing・2縮尺）" : "読み取り結果：" + result.decoded[view]}</p>}
            </div>
            <button className="primary" disabled={!matrix} onClick={download}>表示中のPNGを保存</button>
            {saveError && <p className="error" role="alert">{saveError}</p>}
          </section>
          <section className="panel" aria-labelledby="input-title">
            <h2 id="input-title">テキスト入力</h2>
            {CORNERS.map((label, i) => <label className="field" key={label} htmlFor={`text-${i}`}>
              <span>{label}を隠すと読み取れるテキスト</span>
              <textarea id={`text-${i}`} rows={2} value={texts[i]} onChange={event => changeText(i, event.target.value)} spellCheck={false} />
              <small>{new TextEncoder().encode(texts[i]).length} UTF-8 bytes</small>
            </label>)}
            <label className="field" htmlFor="version"><span>サイズ</span><select id="version" value={version} onChange={event => {
              reset(); setVersion(event.target.value === "auto" ? "auto" : Number(event.target.value) as Version);
            }}><option value="auto">自動（Version 5〜10）</option>{VERSIONS.map(v => <option key={v} value={v}>Version {v}（{17 + 4*v} × {17 + 4*v}）</option>)}</select></label>
            <div className="actions"><button className="primary" disabled={busy || texts.some(t => !t)} onClick={generate}>生成</button>
              {busy && <button onClick={stop}>中止</button>}</div>
            {busy && <p role="status">探索中{progress ? `：Version ${progress}` : ""}。端末により時間がかかります。</p>}
            {result?.status === "error" && <p role="alert" className="error">{result.message}</p>}
          </section>
        </div>
      </main>
      <footer className="site-footer"><span>QUAD QR MAKER</span><a href="https://github.com/naoiw/quad-qr-maker" target="_blank" rel="noopener noreferrer">GitHub ↗</a></footer>
    </div>
  );
}
