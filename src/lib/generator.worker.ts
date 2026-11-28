import { generateQuad } from "./verify";
import type { Texts, Version } from "./quad";
self.onmessage = (event: MessageEvent<{ texts: Texts; version?: Version }>) => {
  const result = generateQuad(event.data.texts, event.data.version, version => self.postMessage({ type: "progress", version }));
  self.postMessage({ type: "result", result });
};
