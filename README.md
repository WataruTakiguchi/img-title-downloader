# img-title-downloader

画像に相応しいタイトルを自動生成してダウンロードできる Chrome 拡張 (MV3) です。周辺文脈（figcaption / alt / 近傍見出し / 親 a の title / document.title）から自然なファイル名を作成します。

## 特徴
- 対象は `img` のみ
- `currentSrc` を優先
- 小さすぎる画像は除外（最小辺 80px）
- ポップアップに画像一覧（サムネ / 候補ファイル名 / サイズ）を表示
- 選択した画像だけを一括ダウンロード
- Windows 禁則文字の除去
- 重複ファイル名の回避

## 動作環境
- Chrome (MV3 対応)
- Node.js / npm

## セットアップ
```bash
npm install
```

## ビルド
```bash
npm run build
```

## Chrome での読み込み
1. `npm run build` で `dist/` を生成
2. `chrome://extensions` を開く
3. 右上の「デベロッパーモード」を ON
4. 「パッケージ化されていない拡張機能を読み込む」から `dist/` を選択

## 使い方
1. 画像が含まれるページを開く
2. 拡張のポップアップを開く
3. ダウンロードしたい画像にチェックを入れる
4. 「ダウンロード」をクリック

## ファイル名のルール
- 基本形式: `{page}_{title}.ext`
- `{page}`: `document.title` をベースに 30 文字まで
- `{title}`: 文脈優先順位で取得したタイトル
- `{page}` と `{title}` が同一・部分一致なら `{title}` を省略
- 最大 60 文字（拡張子除く）
- 重複時のみ連番付与: `{page}_{title}_{index}.ext`
- さらに重複する場合は `_dup2`, `_dup3` を付与

## 除外条件
- 最小辺 80px 未満
- `svg`

## 制限事項
- `chrome://` など内部ページや一部ドメインでは動作しません
- ページ構造によりタイトルが空になる場合があります

## 開発
- `src/content.ts`: 画像収集とファイル名生成
- `src/popup.ts`: UI 表示と操作
- `src/background.ts`: ダウンロード実行
- `src/manifest.json`: MV3 設定

## ライセンス
MIT
