# Code for Security

AI エージェントといっしょに自分のプロジェクトを点検し、**何を、誰が、どの順で直すか**を決めるためのスキルです。セキュリティの専任がいない、小規模なプロジェクト（シビックテック・非営利・自治体・個人開発など）のために作っています。

「調べればやることは出てくるが、自分のプロジェクトではどれが当てはまり、どこから手をつければよいか分からない」というところを、エージェントが埋めます。

## 使う

コーディングエージェントが要ります。Claude Code・Codex・Cursor・GitHub Copilot などに入れられます。

Claude Code なら、次の 2 つで入ります。

```sh
claude plugin marketplace add codeforjapan/code4security
claude plugin install code4security@code4security
```

ほかのエージェントと Claude デスクトップは、[スキルの入れ方](docs/checkup-session.md#1-スキルを入れる)を見てください。

入れたら、点検したいリポジトリでエージェントを開き、**「セキュリティ点検をしたい」**と頼みます。

1. エージェントがリポジトリを調べ、分からないことだけを質問します
2. 守るものと脅威を整理し、[基本の 21 項目](agent/skills/security-checkup/references/starter-items.md)と照らし合わせます
3. 対策に優先順位を付け、担当と追跡先を決めます

結果は、手元の `.code4security/` に ToDo の一覧として残ります。2 回目からは、前回の結果を引き継げます。準備から対策までの流れは、[点検から対策までの進め方](docs/checkup-session.md)にまとめています。

- 点検の間は、コードも設定も変えません。ファイルを書く前には、必ず確認します
- `.code4security/` は、まだ塞いでいない穴の一覧です。公開の場所に置かないでください
- よくある穴を減らすためのもので、安全を保証するものではありません。脆弱性診断の代わりにはなりません

### ほかにあるもの

- [はじめてのセキュリティ点検](https://yokinist.github.io/first-security-checkup/)（[`guide/`](guide/README.md)）: エージェントを使わずに、ブラウザで読める点検表
- [weekly-security-checker](checker/README.md)（`checker/`）: リポジトリをまとめて毎週調べる GitHub Action。試験運用中です

### 困ったとき

質問・誤りの指摘・提案は、[イシュー](https://github.com/codeforjapan/code4security/issues/new/choose)で受け付けています。イシューは公開されるので、自分のプロジェクトの穴は書かないでください。どこまで答えられるかは、[サポートの範囲](CONTRIBUTING.md#サポートの範囲)を見てください。

このリポジトリ自体の脆弱性は、[非公開で報告](https://github.com/codeforjapan/code4security/security/advisories/new)してください。

## 開発に参加する

文章の直しだけでも歓迎します。はじめに [CONTRIBUTING](CONTRIBUTING.md) を読んでください。

| ディレクトリ | 中身 | 直し方 |
|---|---|---|
| `agent/` | 点検のスキル | [agent/README.md](agent/README.md) |
| `guide/` | 点検表のデータとページ | [guide/CONTRIBUTING.md](guide/CONTRIBUTING.md) |
| `checker/` | 毎週の横断チェック | [checker/README.md](checker/README.md) |
| `docs/` | 使い方、[ロードマップ](docs/roadmap-v1.md)、設計の決定（[ADR](docs/adr/)） | [AGENTS.md](AGENTS.md) |

`agent/skills/` の変更を `main` にマージすると、新しい版が自動でリリースされ、利用者に配られます。マージの前に、[手元で試して](agent/README.md#直すとき)ください。

## ライセンス

コードとプロジェクトの文書は [MIT](LICENSE)、利用者や顧客に渡るガイダンスの文章とデータは [CC BY 4.0](LICENSE-CONTENT.md) です。

| パス | ライセンス |
|---|---|
| 下に挙げたもの以外 | MIT（`LICENSE`） |
| 点検項目と、点検の結果や報告書のひな形（`agent/skills/security-checkup/references/`） | CC BY 4.0（`LICENSE-CONTENT.md`） |
| `guide/` のコード | MIT（`guide/LICENSE`） |
| `guide/` の文章とデータ | CC BY 4.0（`guide/LICENSE-CONTENT.md`） |
| `checker/` | MIT（`checker/LICENSE`） |

`guide/` と `checker/` は、[yokinist](https://github.com/yokinist) さんのリポジトリから取り込みました。元の著作権表示は、それぞれの `LICENSE` に残しています。
