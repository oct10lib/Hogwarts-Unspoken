import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { captureGameSave, decodeGameSave, encodeGameSave, restoreGameSave, saveSummary, SAVE_HOUSES, SAVE_LEADS, type GameSave } from "./saveTransfer";
import "./SaveTransfer.css";

// Native scene dialogs make the outer menu inert. Put the same entry inside
// the ordinary reading surface so a player can migrate midway through a day.
export function SceneSaveTransferLink() {
  const [surface, setSurface] = useState<Element | null>(null);
  useEffect(() => {
    const update = () => setSurface([...document.querySelectorAll("dialog.hogwarts-scene[open]:not(.hogwarts-wager):not(.hogwarts-clue)")].at(-1) ?? null);
    update(); const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    return () => observer.disconnect();
  }, []);
  return surface ? createPortal(<a className="save-transfer-scene-link" href="?save=transfer" aria-label="迁移当前存档">存档迁移</a>, surface) : null;
}

export function SaveTransfer() {
  const [tab, setTab] = useState<"export" | "import">(() => new URLSearchParams(location.search).get("mode") === "import" ? "import" : "export");
  const [code, setCode] = useState("");
  const [candidate, setCandidate] = useState<GameSave>();
  const [exported, setExported] = useState<GameSave>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const output = useRef<HTMLTextAreaElement>(null);
  const summary = candidate ? saveSummary(candidate) : exported ? saveSummary(exported) : undefined;
  const execute = async (job: () => Promise<void>) => {
    setBusy(true); setMessage("");
    try { await job(); } catch (error) { setMessage(error instanceof Error ? error.message : "操作失败，请稍后重试。"); } finally { setBusy(false); }
  };
  const changeTab = (next: "export" | "import") => { setTab(next); setCode(""); setCandidate(undefined); setExported(undefined); setMessage(""); };
  return <section className="save-transfer-page" aria-labelledby="save-transfer-title">
    <div className="save-transfer-paper">
      <p className="save-transfer-eyebrow">HOGWARTS UNSPOKEN</p>
      <h1 id="save-transfer-title">存档迁移与备份</h1>
      <p>在旧网址导出当前进度，再在新网址导入。也可以用来更换设备或浏览器。</p>
      <div className="save-transfer-tabs" role="group" aria-label="存档操作">
        <button type="button" aria-pressed={tab === "export"} disabled={busy} onClick={() => changeTab("export")}>导出当前进度</button>
        <button type="button" aria-pressed={tab === "import"} disabled={busy} onClick={() => changeTab("import")}>导入存档</button>
      </div>
      {tab === "export" ? <>
        <p>请使用原来游玩时的浏览器打开旧网址。生成存档不会清除原来的进度。</p>
        <button type="button" disabled={busy} onClick={() => void execute(async () => { const save = captureGameSave(localStorage); const text = await encodeGameSave(save); setExported(save); setCode(text); })}>{busy ? "正在生成……" : "生成当前存档"}</button>
        {code && <>
          <label htmlFor="save-export-code">完整存档码</label>
          <textarea id="save-export-code" ref={output} readOnly value={code} rows={4} spellCheck={false} />
          <div className="save-transfer-actions">
            <button type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(code); setMessage("完整存档码已复制。请到新网址的「导入存档」中粘贴。"); }
              catch { output.current?.focus(); output.current?.select(); output.current?.setSelectionRange(0, code.length); setMessage("请长按存档码，选择「全选」后复制；也可以保存存档文件。"); }
            }}>复制完整存档码</button>
            <button type="button" onClick={() => {
              const url = URL.createObjectURL(new Blob([code], { type: "text/plain;charset=utf-8" }));
              const link = document.createElement("a"); link.href = url; link.download = `Hogwarts-Unspoken-${new Date().toISOString().slice(0, 10)}.hogwarts-save.txt`; document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30000);
            }}>保存存档文件</button>
          </div>
          <p className="save-transfer-hint">存档码较长，请完整复制。保存文件同样可以迁移全部进度。</p>
        </>}
      </> : <>
        <label htmlFor="save-import-code">粘贴完整存档码</label>
        <textarea id="save-import-code" disabled={busy} value={code} rows={5} maxLength={16 * 1024 * 1024} spellCheck={false} placeholder="HU1.…" onChange={e => { setCode(e.target.value); setCandidate(undefined); setMessage(""); }} />
        <label className="save-transfer-file">或选择存档文件<input type="file" accept=".txt,.hogwarts-save,text/plain" disabled={busy} onChange={event => {
          const file = event.currentTarget.files?.[0]; if (!file) return;
          setCandidate(undefined); setCode("");
          void execute(async () => { if (file.size > 16 * 1024 * 1024) throw Error("文件过大，请选择游戏导出的存档文件。"); setCode(await file.text()); });
          event.currentTarget.value = "";
        }} /></label>
        <button type="button" disabled={busy || !code.trim()} onClick={() => void execute(async () => { setCandidate(await decodeGameSave(code)); })}>{busy ? "正在读取……" : "读取并核对存档"}</button>
      </>}
      {summary && <dl className="save-transfer-summary">
        <dt>玩家</dt><dd>{summary.name}</dd>
        <dt>学院／年级</dt><dd>{SAVE_HOUSES[summary.house]} · {summary.year}年级</dd>
        <dt>路线</dt><dd>{SAVE_LEADS[summary.loveInterest]}</dd>
        <dt>进度</dt><dd>{summary.day ? `12月${summary.day}日` : "保留存档中的原进度"}</dd>
        <dt>导出时间</dt><dd>{new Date(summary.exportedAt).toLocaleString()}</dd>
      </dl>}
      {tab === "import" && candidate && <>
        <p>确认后将切换到这份存档，继续其中的进度。当前浏览器中同一轮游戏的记录会被这份存档替换；如需保留，请先导出备份。</p>
        <button type="button" disabled={busy} onClick={() => void execute(async () => { restoreGameSave(localStorage, candidate); window.location.replace(window.location.pathname); })}>确认导入并继续游戏</button>
      </>}
      {message && <p className="save-transfer-message" role="status">{message}</p>}
      <p className="save-transfer-hint">存档包含你的选择和自由填写的文字，请自行保管。此功能不会将内容上传到服务器。</p>
      <a className="save-transfer-back" href="./">返回游戏</a>
    </div>
  </section>;
}
