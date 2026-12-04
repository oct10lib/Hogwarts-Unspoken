/** Only an explicitly submitted Eric birthday card crosses the network. */
export async function deliverBirthdayCard(identityKey: string, name: string, body: string) {
  const bytes = new TextEncoder().encode(`eric-birthday-v1:${identityKey}:${body}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const id = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
  const response = await fetch("/api/cards/submit", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, name, body }), signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("未能送达，你的贺卡已保存在本机，可以重试。");
  const result = await response.json();
  if (result.ok !== true) throw new Error("未能确认送达，请重试。");
}
