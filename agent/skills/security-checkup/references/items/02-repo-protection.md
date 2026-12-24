# No.2 `repo-protection`：リポジトリを勝手に変更されないよう守る

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：既定のブランチ（`main` など）のコードと履歴。そこからビルドされ、デプロイされるもの
- 脅威：メンバーのアカウントが乗っ取られる、または操作を誤って、既定のブランチの履歴を force push で書き換えたり、ブランチごと消したりする。複数人で開発しているなら、1 人のアカウントだけで、誰の目も通さずに悪意あるコードを入れられる
- 起きたときの影響：コードや履歴が失われる。改ざんされたコードがそのまま本番に出る

フェーズ 1 の脅威に「アカウントの乗っ取り」「コードの改ざん」に当たるものがあれば、この項目と結びつける。なければ「フェーズ 1 で挙がらなかった脅威への共通の対策」とする。

## 前提

すべてのプロジェクト。対象外にしない。PR を必須にするかは、条件 `team`（複数人で開発している）で決まる。

## 済みの条件

既定のブランチで、次をすべて満たせば `done`。一部だけなら `partial`。

1. force push を禁止している
2. ブランチの削除を禁止している
3. `team` なら、PR を通さないとマージできない（1 人以上の承認を求めるかはオーナーと決める）

リポジトリの設定でなく、organization の ruleset で守っている場合も満たす。

## 確かめ方

1. 既定のブランチの名前を確かめる
   ```sh
   gh repo view <o>/<r> --json defaultBranchRef --jq .defaultBranchRef.name
   ```
2. ruleset で守られているかを見る。organization の ruleset も、ここに出る
   ```sh
   gh api repos/<o>/<r>/rules/branches/<b> --jq '.[].type'
   ```
   `non_fast_forward` があれば force push を禁止、`deletion` があれば削除を禁止、`pull_request` があれば PR を必須にしている
3. 2 で何も出なければ、classic のブランチ保護を見る
   ```sh
   gh api repos/<o>/<r>/branches/<b>/protection \
     --jq '{force: .allow_force_pushes.enabled, delete: .allow_deletions.enabled, pr: (.required_pull_request_reviews != null)}'
   ```
   `force` と `delete` が `false` なら禁止している。`pr` が `true` なら PR を必須にしている

どちらも `gh` での読み取りなので、承認は要らない。

## 判定

| 状況 | status |
|---|---|
| 1〜3 をすべて満たす（`team` でなければ 1・2） | `done` |
| どれかだけ満たす | `partial`。足りないものを `to_confirm` に書く |
| ruleset もブランチ保護もない | `todo` |
| 2 が空で、3 が 404 と `Branch not protected` を返す | `todo` |
| 2 が空で、3 がほかの 404 を返す | 権限が足りないことがある。オーナーに Settings → Rules と Branches の画面を見てもらう。見られなければ `unverified` |
| 403 を返す | `unverified`（権限が足りない） |

非公開リポジトリでは、GitHub Free だと ruleset もブランチ保護も使えない（Pro・Team 以上が要る）。そのときは `todo` にし、フェーズ 3 で、公開にできるか、プランを変えるか、リスクを受け入れるかをオーナーに選んでもらう。

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| Settings → Rules → Rulesets で既定のブランチを対象に作り、「Restrict deletions」と「Block force pushes」を有効にする | 履歴の書き換えと、ブランチの削除 | すべて |
| 同じ ruleset で「Require a pull request before merging」を有効にする | 1 人のアカウントだけでの変更 | `team` |
| organization の ruleset で、すべてのリポジトリの既定のブランチをまとめて守る | 新しく作ったリポジトリの守り忘れ | `org` |
| OpenSSF Scorecard で、ブランチ保護やトークンの権限をまとめて確かめる | 設定の外れに気づかない | 公開リポジトリ |

## シビックテックで気をつけること

- 1 人で始めたプロジェクトに、あとからメンバーが増えても、守りは 1 人のときのまま残りやすい。`team` になったら PR を必須にするよう勧める
- PR を必須にしても、承認できる人がいなくなると開発が止まる。メンバーが少ないうちは「PR は必須、承認は任意」から始めてもよい
- 管理者を ruleset の対象から外す（bypass）設定は、管理者のアカウントが乗っ取られたときに守りが効かない。外す人は最小限にする
