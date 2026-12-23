# No.6 `sast`：コードの弱点をツールで自動検査する

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：アプリのコードと、それが扱うデータ
- 脅威：SQL インジェクションやクロスサイトスクリプティングのような典型的な穴を、書いた本人もレビューした人も見落とす。一度直しても、あとの変更でまた入る
- 起きたときの影響：No.4・5 などで防ぎたい被害が、気づかないまま起きる

この項目は、No.4・5 のような「コードの書き方」の項目を、人の注意だけに頼らず続けて見るためのもの。フェーズ 1 の脅威に、コードの穴から入られるものがあれば結びつける。

## 前提

すべてのプロジェクト。対象外にしない。

## 済みの条件

SAST（コードを動かさずに弱点を探すツール）の設定があり、最後の実行が成功している。

## 確かめ方

1. GitHub の CodeQL の既定のセットアップを見る
   ```sh
   gh api repos/<o>/<r>/code-scanning/default-setup --jq '{state, languages, updated_at}'
   ```
   `state` が `configured` なら有効
2. 1 が有効でなければ、workflow に CodeQL・Semgrep などがあるかを見る
   ```sh
   grep -rlE 'github/codeql-action|semgrep|returntocorp/semgrep' .github/workflows
   ```
   見つかれば、最後の実行の結果を見る
   ```sh
   gh run list --workflow <ファイル名> -L 1 --json conclusion,createdAt
   ```
3. 最後の解析の日時を見る（1・2 のどちらでも使える）
   ```sh
   gh api 'repos/<o>/<r>/code-scanning/analyses?per_page=1' --jq '.[0] | {created_at, tool: .tool.name}'
   ```
4. GitHub の外で動かしているなら（ほかの CI、手元の pre-commit）、オーナーに場所を聞く

## 判定

| 状況 | status |
|---|---|
| 1 が `configured`、または 2 の workflow があり、最後の実行が成功している | `done` |
| 設定はあるが、最後の実行が失敗している、または長く動いていない | `partial`。失敗の理由を `to_confirm` に書く |
| 設定がない | `todo` |
| 403・404 を返し、2 にも見つからない | `unverified`（非公開リポジトリで code scanning を使えないプランのことがある） |

非公開リポジトリでは、organization が GitHub Code Security を契約していないと code scanning を使えない。そのときは、CI で Semgrep を動かすなど、GitHub の外のツールを方法として示す。

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| Settings → Code security で CodeQL の既定のセットアップを有効にする | 典型的な穴。GitHub Actions の workflow の穴も調べる | 公開リポジトリ。非公開は Code Security を契約したとき |
| CI で Semgrep（コミュニティ版）を動かす | 同上 | `actions`。非公開リポジトリで CodeQL を使えないとき |
| セキュリティのチェックを 1 つの CI にまとめ、通らなければマージを止める | 新しい穴が入ったままマージされる | `actions` |
| PR ごとに、AI のセキュリティレビューを通す | 決まったルールでは見つけにくい、認可の漏れなど | すべて。人のレビューの代わりにはしない |

## シビックテックで気をつけること

- 有効にしたあと、アラートが溜まったまま誰も見ないことが多い。誰がアラートを見るかを、No.14（脆弱性の一覧）と一緒に決める
- 開発が止まったリポジトリでは、push がないので解析も動かない。既定のセットアップは週に 1 回の定期実行もするが、止まっていないかをときどき確かめる
