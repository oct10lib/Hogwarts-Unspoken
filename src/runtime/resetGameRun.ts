type Identity = { name: string; house: string; year: number; runId?: string };
export function clearGameRun(storage: Pick<Storage, "length" | "key" | "removeItem">, identity: Identity) {
  const run = identity.runId ?? [identity.name, identity.house, identity.year].join("-");
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key): key is string => Boolean(key));
  for (const key of keys) {
    if (key === "foundphone-hogwarts-identity-v1" ||
      ((key.startsWith("hogwarts-") || key.startsWith("foundphone-")) &&
        (key.endsWith(`:${run}`) || key.includes(`:${run}:`) || key.endsWith(`-${run}`) || key.startsWith(`foundphone-album-notices-v1-${run}-`)))) storage.removeItem(key);
  }
}
