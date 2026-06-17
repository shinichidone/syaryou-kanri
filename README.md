# 社用車管理システム（喜仙グループ）

介護事業所向けの社用車一元管理Webアプリケーションです。

## 機能一覧

- **4ペイン構成** - 車両一覧 / 車両詳細 / 履歴管理 / アラート
- **車両管理** - 台帳登録・編集・削除
- **走行距離管理** - 月次入力、前月差分から自動計算
- **修理履歴管理** - 費用・業者・書類画像
- **タイヤ交換履歴管理**
- **保険料履歴管理**
- **事故履歴管理**
- **施設別ガソリン代管理** - 月次入力、1kmあたり燃料コスト自動計算
- **アラート機能** - 車検切れ・保険切れ・走行距離未入力・ガソリン代未入力など
- **タスク管理**
- **ダッシュボード** - グラフ・ランキング・買い替え候補
- **CSVエクスポート** - 全データ一括出力

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定（Supabase使用時）

```bash
cp .env.example .env.local
# .env.local を編集して Supabase の URL と ANON KEY を設定
```

### 3. 開発サーバーの起動

```bash
npm run dev
```

> **デモモード**: `.env.local` を設定しない場合は自動的にモックデータで動作します。

### 4. Supabaseの設定

`supabase/migrations/001_create_tables.sql` の内容を Supabase ダッシュボードの SQL Editor にペーストして実行してください。

## 技術スタック

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 3
- Supabase（PostgreSQL）
- date-fns
- lucide-react
- Recharts

## 施設一覧

- デイサービス喜仙 昭栄町
- デイサービス喜仙 南花台
- 訪問看護ステーション喜仙
- その他

施設の追加は `src/types/index.ts` の `FACILITIES` 配列を編集してください。
