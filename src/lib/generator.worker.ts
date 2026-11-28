import { generateQuad } from "./verify";
import { prepareZXingModule } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string): string => path.endsWith(".wasm") ? wasmUrl : prefix + path } });
import type { Texts, Version } from "./quad";
self.onmessage = async (event: MessageEvent<{ texts: Texts; version?: Version }>) => {
  const result = await generateQuad(event.data.texts, event.data.version, version => self.postMessage({ type: "progress", version }));
  self.postMessage({ type: "result", result });
};
