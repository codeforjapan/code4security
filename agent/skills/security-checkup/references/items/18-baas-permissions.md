# No.18 `baas-permissions`：サーバーレス・BaaS の読み書きの権限を、必要な範囲にする

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：Firebase や Supabase などに保存したデータ（利用者の登録情報、投稿、アップロードされたファイル）
- 脅威：BaaS では、ブラウザから直接データベースやストレージを読み書きする。キーやプロジェクトの ID はページを開けば見えるので、読み書きの権限の設定（Firebase のセキュリティルール、Supabase の RLS）が守りのすべてになる。試作のときの「誰でも読み書きできる」設定が本番に残っていると、アプリを通さずに全件を読まれる
- 起きたときの影響：個人情報の全件の持ち出し、書き換え、削除

フェーズ 1 の脅威に「データベースの中身が漏れる・壊される」に当たるものがあれば結びつける。`pii`・`sensitive` なら優先順位を上げる。

## 前提

条件 `baas`（サーバーレスや BaaS で、データの読み書きの権限を自分で設定している）のときだけ。当てはまらなければ `not_applicable`。

## 済みの条件

意図せず誰でも読み書きできる設定が残っていない。

**Starter で求めるのはここまで。** 関数やエンドポイントごとの細かい権限の設計までは求めない。「本人のデータだけ」に絞る設計は、フェーズ 3 で、次の一歩として示してよい。

## 確かめ方

1. Firebase なら、ルールのファイルを読む
   ```sh
   ls firestore.rules storage.rules database.rules.json 2>/dev/null
   grep -nE 'if\s+true|request\.time\s*<|request\.auth\s*!=\s*null\s*;|"\.(read|write)"\s*:\s*true' firestore.rules storage.rules database.rules.json 2>/dev/null
   ```
   - `allow read, write: if true;` は、誰でも読み書きできる
   - `request.time < timestamp.date(...)` は、試作用のテストモードのルール。期限までは誰でも読み書きできる
   - `if request.auth != null;` だけのものは、アカウントを作れば誰でも全件を読める。これも「誰でも」として扱う
2. Supabase なら、マイグレーションを読む
   ```sh
   ls supabase/migrations 2>/dev/null
   grep -rniE 'create table' supabase/migrations | sed -E 's/.*create table (if not exists )?([^ (]+).*/\2/I' | sort -u
   grep -rniE 'enable row level security' supabase/migrations | sed -E 's/.*alter table ([^ ]+).*/\1/I' | sort -u
   grep -rniE 'create (or replace )?view' supabase/migrations
   grep -rniE "storage\.buckets|public\s*=\s*true|'public',\s*true" supabase/migrations
   ```
   - 1 つ目にあって 2 つ目にないテーブルは、RLS が無効の可能性がある
   - ビューは、既定では RLS を通らずに全行を返す。Postgres 15 以上で `with (security_invoker = true)` が付いているかを見る
   - `public` が `true` のバケットは、URL を知っていれば誰でもファイルを読める
3. マイグレーションをリポジトリで管理していなければ、オーナーにダッシュボードの Security Advisor（Supabase）やルールの画面（Firebase）を見てもらう
4. オーナーに聞く：「誰でも読める・書けるようにしているデータはありますか？ それは意図したものですか？」。1・2 で見つけたものを見せてから聞く

## 判定

| 状況 | status |
|---|---|
| 誰でも読み書きできる設定がない。あっても、公開してよいデータだとオーナーが確かめた | `done` |
| 一部のテーブルやコレクションだけ確かめられた | `partial` |
| 意図せず誰でも読み書きできる設定がある | `todo`。`pii`・`sensitive` なら最優先にする |
| ルールやマイグレーションがリポジトリになく、オーナーも確かめられない | `unverified` |

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| Firebase のルールを、`if true` やテストモードから、ログインした本人のデータだけを許す形に書き換え、エミュレータでテストする | 全件の読み書き | Firebase |
| Supabase で、公開しているスキーマの全テーブルに RLS を有効にし、ポリシーを書く。ビューは `security_invoker = true` で作る | 同上 | Supabase |
| ほかの人にも見せるデータと、本人だけが見る項目（メールアドレスなど）を、別の文書やテーブルに分ける | ルールや RLS は文書や行の単位なので、一部の項目だけは隠せない | すべて |
| Supabase の secret キー（旧 service_role キー）は RLS を無視するので、ブラウザのコードに入れない | RLS を飛び越えた読み書き | Supabase |
| ストレージのバケットを非公開にし、見る権限のある人にだけ期限付きの URL で渡す | アップロードされたファイルの閲覧 | ストレージを使うとき |

## シビックテックで気をつけること

- ハッカソンなどで、動かすことを優先して、テストモードや `if true` のまま公開しやすい。テストモードは期限が来ると止まるので、期限を延ばすだけで済ませてしまうこともある
- ルールやポリシーをダッシュボードで直接書き換え、リポジトリに残していないことが多い。書いた人が抜けると、何を許しているか誰も分からなくなる。ルールもリポジトリで管理するよう勧める
