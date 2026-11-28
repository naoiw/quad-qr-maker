# 開発・公開

Node.js 26 / pnpm 9.14.2を使用します。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

mainを本番とし、短命ブランチからPRを作成します。共通CIはmainへのPRとpushでLint、型チェック、テスト、ビルドを実行します。Dependabotの変更は個別にCIを確認してください。

## GitHub Pages公開

1. Settings → Pages → Build and deployment → Source: GitHub Actionsを選択する。
2. Protect mainのRulesetでPR必須・shared-check / validate必須・force pushと削除禁止を設定する。
3. PRのCI成功を確認してmainへマージする。mainへのpushでDeploy GitHub Pagesが自動実行される。
4. ActionsでmainのCIとデプロイの両方が成功したことを確認する。
5. https://naoiw.github.io/quad-qr-maker/ で確認する。

手動実行も維持します（Actions → Deploy GitHub Pages → Run workflow → main）。mainのCIとデプロイは別ワークフローであり、push後のCI完了を待つ設定ではありません。共通ワークフローが /quad-qr-maker/ のbaseを指定します。

## 検証

- A/B/C/Dを生成し、角を隠した4画像がそれぞれ一致する。
- 4種類の短いURL、日本語・絵文字・空白を試す。生成不能時は明確なエラーとなり、古いQRを残さない。
- 全体と4方向のPNG保存、PC・スマホ表示、ライト/ダークを確認する。
- 生成中の中止・入力変更でWorkerが終了する。
- 印刷・スマホカメラでの読み取り結果を確認する。合成画像のZXing-WASM検証とは区別する。

実機・公開後の動作確認は未実施のものを成功と記録しません。

## Educationの確認

- Maker / Education間のナビゲーション、/quad-qr-maker/education/ の直リンクとリロードを確認する。
- Pagesの成果物に education/index.html と関連アセットが含まれることを確認する。
- 角の切替、ガウス消去の演習、現行/全Version表、スマホ横スクロール・ダークモードを確認する。
- 計算量の式は tests/education.test.mjs で検証する。現行生成テストを維持する。
