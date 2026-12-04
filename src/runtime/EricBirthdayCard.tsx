import { useEffect, useId, useState } from "react";
import { deliverBirthdayCard } from "./cardDelivery";
import type { JcodeLine } from "./jcodeStory";
import "./EricBirthdayCard.css";

export function ericBirthdayMoment(lines: JcodeLine[]) {
  const card = lines.findIndex(line => line.body === "那里夹着一张你亲手写下的生日贺卡。");
  const resume = lines.findIndex((line,index) => index > card && line.body === "他安静地看了很久，手指轻轻抚过贺卡上的字迹。");
  if (card < 0 || resume < 0) return undefined;
  let start = card;
  while (start > 0 && !lines[start - 1].speaker) start--;
  let position = -1, previousSpeech = true;
  for (const line of lines.slice(0,start + 1)) {
    if (line.speaker || previousSpeech) position++;
    previousSpeech = Boolean(line.speaker);
  }
  return { position, before: lines.slice(start,card + 1), leadIn: [...lines.slice(0,card + 1),...lines.slice(resume + 1)], after: [...lines.slice(0,start),...lines.slice(resume)] };
}
export type EricBirthdayEntry = { draft: string; opened?: boolean; submitted?: string; done?: boolean; delivered?: boolean };
export function EricBirthdayCard({ entry, onDraft, onSubmit, onContinue, player, identityKey, onDelivered }: {
  player?: string; identityKey?: string; onDelivered?: (body: string) => void;
  entry: EricBirthdayEntry; onDraft: (draft: string) => void; onSubmit: () => void; onContinue: () => void;
}) {
  const inputId = useId();
  const [enabled, setEnabled] = useState(false);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!player || !identityKey) return;
    const controller = new AbortController();
    fetch("/api/cards/status", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : undefined)
      .then(data => { if (data?.enabled === true) setEnabled(true); }).catch(() => {});
    return () => controller.abort();
  }, [player, identityKey]);
  async function send(body: string) {
    if (!enabled || !player || !identityKey || sending) return;
    setSending(true); setStatus("正在送达……");
    try { await deliverBirthdayCard(identityKey, player, body); onDelivered?.(body); setStatus("贺卡已送达"); }
    catch { setStatus("未能送达，贺卡已保存在本机，可以重试。"); }
    finally { setSending(false); }
  }
  const submitted = entry.submitted !== undefined;
  return <dialog className="eric-birthday-card" aria-label="写给 Eric Sohn 的生日贺卡"
    ref={node => { if (node && !node.open) node.showModal(); }} onCancel={event => event.preventDefault()}>
    <form className="eric-birthday-sheet" onSubmit={event => { event.preventDefault(); if (!submitted && entry.draft.trim()) { onSubmit(); void send(entry.draft); } }}>
      <h2>To Eric Sohn</h2>
      {submitted ? <p className="eric-birthday-message">{entry.submitted}</p> : <textarea id={inputId} aria-label="生日祝福" rows={6}
        maxLength={4000} value={entry.draft} onChange={event => onDraft(event.target.value)} placeholder="在这里写下你的祝福……" />}
      {enabled && <p className="eric-birthday-delivery" role="status">{status || (entry.delivered ? "贺卡已送达" : "")}</p>}
      <footer>{enabled && submitted && !entry.delivered && <button type="button" disabled={sending} onClick={() => void send(entry.submitted!)}>{sending ? "正在送达…" : "发送贺卡"}</button>}{submitted ? <button key="continue" type="button" disabled={sending} onClick={onContinue}>继续</button>
        : <button key="submit" type="submit" disabled={!entry.draft.trim()}>提交</button>}</footer>
    </form>
  </dialog>;
}
