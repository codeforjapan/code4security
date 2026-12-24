# No.10 `cicd-protection`：自動ビルドの仕組みを乗っ取られないよう守る

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：CI/CD（GitHub Actions など）が持つ権限と秘密の値。リポジトリへの書き込み、デプロイ先、パッケージの公開
- 脅威：workflow で使っている外部の action が乗っ取られる、または workflow の書き方に穴がある。CI が強い権限を持っていると、乗っ取った側がリポジトリに勝手に push したり、本番にデプロイしたりできる
- 起きたときの影響：コードの改ざん、改ざんされたアプリの公開、秘密の値の流出

フェーズ 1 の脅威に「CI や配布物の改ざん」に当たるものがあれば結びつける。なければ「フェーズ 1 で挙がらなかった脅威への共通の対策」とする。

## 前提

条件 `actions`（CI/CD を使っている）のときだけ。当てはまらなければ `not_applicable`。GitHub Actions 以外の CI は、オーナーに同じ観点（既定の権限、危ない書き方の検査）を聞く。

## 済みの条件

次の両方を満たせば `done`。片方なら `partial`。

1. workflow の `GITHUB_TOKEN` の既定の権限が読み取りだけ。書き込みが要るジョブだけに、`permissions:` で必要な権限を付けている
2. zizmor（workflow の危ない書き方を調べるツール）で、high の指摘がない

## 確かめ方

1. 既定の権限を見る（`gh` での読み取りなので承認は要らない）
   ```sh
   gh api repos/<o>/<r>/actions/permissions/workflow --jq '{default: .default_workflow_permissions, approve_pr: .can_approve_pull_request_reviews}'
   ```
   `default` が `read` なら読み取りだけ。`approve_pr` が `true` なら、workflow が PR を承認できる
2. 各 workflow に `permissions:` があるかを見る
   ```sh
   grep -LE '^permissions:' .github/workflows/*.y*ml
   ```
   出てきたファイルは、先頭に `permissions:` がない。1 の既定が `write` なら、これらのジョブは書き込みの権限を持つ
3. zizmor で調べる。手元で動かすので、動かす前に次の文面でオーナーに承認をもらう
   > 「GitHub Actions の workflow に、乗っ取られやすい書き方がないかを zizmor で調べます。workflow のファイルを読むだけで、何も変えません。動かしてよいですか？」
   ```sh
   zizmor --offline .github/workflows
   ```
   この項目の判定に使うのは、high の指摘だけ。high でない指摘も出るのは、No.11 で `template-injection` と `dangerous-triggers` を見るため

   入っていなければ `uvx zizmor` で一時的に使える。入れるかはオーナーに任せる。動かせなければ、2 は `unverified` にする

## 判定

| 状況 | status |
|---|---|
| 1 が `read`、3 で high の指摘がない | `done` |
| どちらか一方だけ | `partial` |
| 1 が `write` で、3 で high の指摘がある | `todo` |
| 1 は確かめられたが、3 を動かせなかった | 1 が `read` なら `partial`、`write` なら `todo`。`to_confirm` に zizmor を書く |
| 1 が 403・404 | `unverified`。オーナーに Settings → Actions → General を見てもらう |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| Settings → Actions → General → Workflow permissions を「Read」にし、「Allow GitHub Actions to create and approve pull requests」を外す | 乗っ取られた action での push や承認 | すべて |
| 各 workflow の先頭に `permissions: contents: read` を書き、書き込みが要るジョブだけに足す | 同上。設定を外されても workflow の側で守る | すべて |
| zizmor を CI で動かし、指摘があればマージを止める | 危ない書き方が新しく入る | すべて |
| デプロイの秘密の値を Environments に入れ、承認者を付ける | 乗っ取られた workflow からの本番へのデプロイ | デプロイを CI でしているとき |
| organization の設定で、使ってよい action を絞る | 知らない action が入る | `org` |

## シビックテックで気をつけること

- workflow は、ほかのプロジェクトや記事からコピーして使うことが多い。権限を広く取ったまま入ることがある
- 古いリポジトリでは、既定の権限が `write` のまま残っていることが多い（以前は `write` が既定だった）
- デプロイ用のキーを、抜けたメンバーが発行したまま CI の Secrets に入れていることがある。No.16・21 と一緒に見直す
