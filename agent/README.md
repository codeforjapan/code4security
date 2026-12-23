# agent/

コーディングエージェントに入れるスキルを置く場所です（[ADR 0004](../docs/adr/0004-repo-role-and-distribution.md)）。特定のエージェントでしか動かない書き方はしていません。ファイルを読み、コマンドを動かし、ファイルを書けるエージェントなら使えます。

| ディレクトリ | 何をするか |
|---|---|
| [`skills/security-checkup/`](skills/security-checkup/SKILL.md) | リポジトリを点検し、守るものと脅威を整理してから、Starter の 21 項目と照らし合わせ、優先して入れる対策と、その担当を決める。2 回目からは、前回の結果を引き継いで点検し直せる。点検の間は設定を変えない |

スキルは、[Agent Skills](https://agentskills.io/specification) の形（`SKILL.md`・`references/`・`scripts/`）で書いています。frontmatter に書くのは、仕様にある `name` と `description` だけです。`gh skill` などの共通のコマンドで入れられるよう、標準の置き場所（`skills/<スキルの名前>/SKILL.md`）に置いています。

このディレクトリは、そのまま plugin `code4security` にもなります。`.claude-plugin/plugin.json` と、リポジトリのルートの `.claude-plugin/marketplace.json` を、Claude・Codex・GitHub Copilot CLI が読みます。

## 使い方

準備から、点検の結果の ToDo を片づけるまでの流れは、[点検から対策までの進め方](../docs/checkup-session.md)にまとめています。

エージェントはファイルを変える前にあなたに承認を求めます。点検の結果（`.code4security/`）は、未対策の穴の一覧なので、公開リポジトリにコミットしないでください。

### 入れる

Claude Code では、次のコマンドで入れます。

```
/plugin install code4security --marketplace codeforjapan/code4security
```

Claude デスクトップ・Codex・Cursor・GitHub Copilot などでの入れ方と、新しくする方法は、[スキルを入れる](../docs/checkup-session.md#1-スキルを入れる)にあります。

## 直すとき

- 項目を足したり変えたりするときは、[#21](https://github.com/codeforjapan/code4security/issues/21) で決めてから、`references/starter-items.md`（目次）と `references/items/` の項目のファイルを直します
- 項目ごとの手順は `references/items/<No.>-<ID>.md` に 1 項目 1 ファイルで書きます。見出しは [01-secrets.md](skills/security-checkup/references/items/01-secrets.md) にそろえます（何を守るか・前提・済みの条件・確かめ方・判定・見つかったとき・満たす方法の例・シビックテックで気をつけること。「見つかったとき」は要る項目だけ）
- **`main` にマージすると、利用者に配られます。** 流れは[リリース](#リリース)を見てください
- 版の番号は書きません。`plugin.json`・`marketplace.json`・`SKILL.md` のどれかに書くと、CI が止めます。`SKILL.md` の先頭には、`name` と `description` だけを書きます
- 手元で直したスキルは、マージの前に、`claude --plugin-dir ./agent` か `gh skill install . security-checkup --from-local` で試せます
- `scripts/render.mjs` は、ToDo の一覧（`.code4security/index.html`）を作るスクリプトです。利用者の PC で動くので、依存パッケージを足さず、外部と通信せず、`todo/` を読んで `index.html` を書くだけに保ちます（[ADR 0005](../docs/adr/0005-schema-v2-and-project-state.md)）。直したらテストを動かします
  ```sh
  node --test agent/test/render.test.mjs
  ```
- `SKILL.md` の frontmatter には、Agent Skills の仕様にある欄だけを書きます。特定のエージェントだけが読む欄は書きません（[ADR 0004](../docs/adr/0004-repo-role-and-distribution.md)）

## リリース

リリースは、workflow [`agent-release`](../.github/workflows/agent-release.yml) が自動でします。タグを打ったり、番号を直したりする作業はありません。

1. `agent/skills/`・`agent/.claude-plugin/`・ライセンスのどれかが変わった PR を `main` にマージすると、動き出します
2. テストを通ったら、次の番号（`v0.3.0` の次は `v0.4.0`）を決め、`SKILL.md` と `plugin.json` に書き込んだものを、`release` ブランチ・タグ・GitHub のリリースに出します
3. 利用者と同じコマンドで（`gh skill`・`npx skills`・Claude Code・Codex・GitHub Copilot CLI）実際に入れ、出した版が入るかを確かめます

毎日 1 回も同じことをします。`main` と配っているものが違えば出し直し、どこかで失敗したらイシューを立てます。

- **`v1.0.0` のように上の桁を上げる**: Actions の画面で `agent-release` を選び、「Run workflow」の `level` を `major` にして動かします
- **間違ったものを配ってしまった**: 直前の変更を取り消す PR（Revert）をマージします。前の中身が、新しい番号で配られます。タグは消したり、付け替えたりしません
- **`release` ブランチとタグ**: 手では変えません
