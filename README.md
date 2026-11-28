# Quad QR Maker

四隅すべてに位置検出パターンを持ち、隠す角に応じて4つの異なる文字列を読み取れるQRを探索する実験的なWebアプリです。

公開URL: https://naoiw.github.io/quad-qr-maker/

- 左上・右上・左下・右下を隠した際のテキストを個別に入力
- Version 5〜10、レベルL・マスク0固定。入力を正規化・切り詰めしない
- 各方向をZXingで2縮尺読み取りし、全入力に一致した候補だけ表示
- 全体と各角を隠した状態のプレビュー・PNG保存
- ブラウザ内で生成・検証
- [Education](https://naoiw.github.io/quad-qr-maker/education/)：4隅QRの原理、GF(2)の求解、Version別の理論計算量（対応外は参考試算）

通常のQR規格には準拠しません。全方向の解が見つかるとは限らず、容量や実機での読み取りに制約があります。紙で隠す場合は角の8×8セルを白く覆います。4つの内容を明示し、利用者の意図しないリンクへの誘導には使用しないでください。

## 開発

Node.js 26 / pnpm 9.14.2 / React 19 / TypeScript / Vite

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## 参考

- [情報量が4倍のQRコードを作ろう（reipandada / Qiita）](https://qiita.com/reipandada/items/17496db6ac5f64a5e61a)
- [4隅QRの参考デモ](https://codepen.io/reipandada/pen/XJRWbNL)
- [zxing-wasm](https://github.com/Sec-ant/zxing-wasm)（ZXing-C++、Apache-2.0 / MIT）
- [アーキテクチャ](docs/ARCHITECTURE.md) / [開発・公開](docs/DEVELOPMENT.md)

[MIT License](LICENSE)。QRコードは株式会社デンソーウェーブの登録商標です。
