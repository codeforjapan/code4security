# No.11 `untrusted-input`：自動ビルドに外から命令を仕込ませず、外部のプルリクエストを動かす処理に秘密を渡さない

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：CI/CD の秘密の値と権限（No.10 と同じ）
- 脅威：
  - Issue のタイトルや PR のブランチ名などを `run:` や、`actions/github-script` の `script:` にそのまま埋め込んでいると、外部の人がその文字列に命令を仕込んで、CI の上で実行できる（コマンドインジェクション）
  - `pull_request_target` や `workflow_run` は、秘密の値を使える状態で動く。そこで外部の PR のコードを checkout して動かすと、PR を送った人のコードが秘密の値を読める
- 起きたときの影響：秘密の値の流出、リポジトリへの書き込み、改ざんされたアプリの公開

No.10 が「乗っ取られたときの被害を小さくする」項目なのに対し、この項目は「外部の人が入ってくる入口を塞ぐ」項目。フェーズ 1 の脅威に「CI の乗っ取り」があれば、両方と結びつける。

## 前提

条件 `actions`（CI/CD を使っている）のときだけ。当てはまらなければ `not_applicable`。公開リポジトリでは、誰でも Issue や PR を作れるので、優先度を上げる。

## 済みの条件

次の両方に該当がない。

1. `run:` と、`actions/github-script` の `script:` の中で、外部の人が書ける値（Issue・PR・コメントのタイトルや本文、ブランチ名など）を `${{ }}` で直接埋め込んでいない
2. `pull_request_target`・`workflow_run` で動く workflow が、PR 側のコードを checkout して動かしていない

## 確かめ方

1. 外部の人が書ける値を、直接埋め込んでいる箇所を探す
   ```sh
   grep -rnE '\$\{\{\s*github\.(event\.(issue|pull_request|comment|review|review_comment|discussion|head_commit|commits)[^}]*\.(title|body|message|name|email|label|ref)|head_ref)' \
     .github/workflows .github/actions 2>/dev/null
   ```
   見つかったら、それが `run:` か `script:` の中かを見る（`env:` に入れてから使っていれば問題ない）
2. 危ない起動のしかたを探す
   ```sh
   grep -lnE 'pull_request_target|workflow_run' .github/workflows/*.y*ml
   ```
   見つかった workflow で、`actions/checkout` に `ref: ${{ github.event.pull_request.head.sha }}` や `head.ref` を渡していないか、そのあとでビルドやテストを動かしていないかを読む
3. No.10 で zizmor を動かせたなら、その結果の `template-injection` と `dangerous-triggers` を見る。high でない指摘も、この 2 つは見る

## 判定

| 状況 | status |
|---|---|
| 1・2 とも該当がない | `done` |
| 該当はあるが、`env:` を通しているなど、安全に使っているとコードで確かめた | `done` |
| 1 か 2 に、直す必要のある箇所がある | `todo`。公開リポジトリなら優先度を上げる |
| 一部の workflow だけ確かめられた | `partial` |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| 外部の人が書ける値は、`env:` で環境変数に入れてから、`run:` では `"$TITLE"`、`script:` では `process.env.TITLE` のように使う | コマンドインジェクション | 1 に該当があるとき |
| `pull_request_target` をやめ、`pull_request` にする。秘密の値が要る処理は、PR のコードを動かすジョブと分ける | 外部の PR のコードに秘密の値を読まれる | 2 に該当があるとき |
| Settings → Actions → General で、外部のコントリビューターからの workflow の実行に承認を必須にする | 外部の PR で、確かめる前に workflow が動く | 公開リポジトリ |
| zizmor を CI で動かし、指摘があればマージを止める | 危ない書き方が新しく入る | すべて |

## シビックテックで気をつけること

- シビックテックの公開リポジトリは、初めての人からの PR を歓迎することが多い。その分、外部の PR が workflow を動かす機会も多い
- Issue に自動でラベルを付ける、PR にコメントを返す、といった便利な workflow をコピーしてくるときに、`pull_request_target` や埋め込みが入りやすい
- 生成 AI に Issue や PR を読ませる workflow は、本文に仕込んだ指示で AI を操られることがある。AI に渡す権限と秘密の値を絞る
