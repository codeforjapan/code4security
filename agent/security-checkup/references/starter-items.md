# Starter の項目と確かめ方

Starter に入れる 21 項目。2026-11-11 のミーティングで決めた 20 項目（[#21 のまとめ](https://github.com/codeforjapan/code4security/issues/21#issuecomment-6906068931)）に、2026-11-17 に API キーの使用期限と利用額の上限（No.21）を足した（[No.21 を足したコメント](https://github.com/codeforjapan/code4security/issues/21#issuecomment-6949950209)）。項目ごとの詳しい説明（何を守るか、満たす方法の例など）は、[項目ごとの MD を書く作業](https://github.com/codeforjapan/code4security/issues/39)で足していく。

項目は「何が守れている状態か」で書いている。プレコミットでの確認、リンター、セキュリティのチェックを 1 つにまとめた CI などは、項目ではなく、項目を満たす方法として扱う。

## 使い方

- 「前提」が当てはまらない項目は「対象外」にする。条件の id は[条件の表](conditions.md#条件とコードからの手がかり)を見る
- 「確かめ方」で確かめたときと、オーナーが答えたときだけ、済み・一部済み・未着手を付ける。確かめられなければ「未確認」にする
- `gh api` が 403・404 を返したときは「未確認」にする。404 を「設定がない」と読まない
- コマンドは読み取りだけを使う。動かす前に、何を確かめるのかをオーナーに見せて承認をもらう。対象のコードは動かさない（ビルドもしない）
- 秘密の値は表示しない。Gitleaks には `--redact` を付ける
- 「オーナーに聞く」は、手がかり（ファイルの場所など）を見せてから聞く

`<o>` はオーナー、`<r>` はリポジトリ名、`<org>` は organization、`<b>` は既定のブランチ。

## 項目

| No. | ID | 内容 | 前提 | 確かめ方 | 済みの条件 | 参照先 |
|---|---|---|---|---|---|---|
| 1 | `secrets` | パスワードや API キーをコードに書かない | すべて | ① `gitleaks git --redact --no-banner .` で履歴を調べる ② `git ls-files` に `.env` などの秘密のファイルがないか ③ `gh api repos/<o>/<r> --jq .security_and_analysis` の push protection | ①②で見つからない。③は済みの条件にしないが、有効なら根拠に書く | DSO 2-2-1-2 |
| 2 | `repo-protection` | リポジトリを勝手に変更されないよう守る | すべて | `gh api repos/<o>/<r>/rules/branches/<b>`。classic のブランチ保護なら `gh api repos/<o>/<r>/branches/<b>/protection` | force push と削除を禁止している。`team` なら、PR を通さないとマージできない。一部だけなら一部済み | DSO 2-2-1-4 |
| 3 | `version-control` | コードを Git で履歴管理し、決まった URL で公開する | すべて（公開は `public` のとき） | ① `git rev-parse --is-inside-work-tree` ② `public` なら `gh repo view --json visibility,url` と、開発の履歴が残っているか（`git log` が数件しかない、別の場所から丸ごと貼り付けている、でないか） | ① Git で管理している ② `public` なら、決まった URL で履歴ごと公開している | OSPS-QA-01.01、OSPS-QA-01.02、DSOMM 066084c6 |
| 4 | `output-encoding` | 画面に出す値を、場所に合わせて無害化する | `frontend` | `dangerouslySetInnerHTML`・`v-html`・`innerHTML`・`\|safe`・`mark_safe` などの使い方を探し、利用者の入力が入るかを見せる | 該当がないか、入る値をオーナーが無害化済みと確かめた | DSOMM e1f37abb |
| 5 | `sql-parameters` | SQL などを、入力値の文字列連結で組み立てない | `db` | クエリを文字列の連結や埋め込み（テンプレートリテラル、`f"`、`format`、`.raw(`）で作っている箇所を探して見せる。code scanning に SQL injection のアラートがあれば添える | 該当がないか、すべてプレースホルダや ORM を使っている | DSOMM 00e91a8a |
| 6 | `sast` | コードの弱点をツールで自動検査する | すべて | `gh api repos/<o>/<r>/code-scanning/default-setup --jq .state`、または workflow の CodeQL・Semgrep と `gh run list --workflow <ファイル> -L 1 --json conclusion` | 設定があり、最後の実行が成功している | DSO 2-3-1-1 |
| 7 | `sca` | 使っているライブラリの既知の弱点を調べる | `deps` | `gh api repos/<o>/<r>/vulnerability-alerts`（204 なら Dependabot alerts が有効）、または CI の OSV-Scanner など | どちらかが動いている | DSO 2-3-2-1 |
| 8 | `dependency-cooldown` | 乗っ取られた版のライブラリを取り込まない | `deps` | ① lockfile（`package-lock.json`・`pnpm-lock.yaml`・`uv.lock` など）がコミットされているか ② 公開直後の版を待つ設定（`.github/dependabot.yml` の `cooldown`、Renovate の `minimumReleaseAge`、pnpm の `minimumReleaseAge`）があるか | ①② の両方。片方なら一部済み | DSO 2-3-2-2 |
| 9 | `pinning` | 使うライブラリやイメージの版を固定する | `deps`・`actions`・`container` のどれか | lockfile、action の `uses:` が 40 文字の SHA か、`FROM` のタグ（`latest` でない）か digest | 当てはまるものすべてが固定されている。一部なら一部済み | DSOMM f3c4971e |
| 10 | `cicd-protection` | 自動ビルドの仕組みを乗っ取られないよう守る | `actions` | ① `gh api repos/<o>/<r>/actions/permissions/workflow --jq .default_workflow_permissions` と各 workflow の `permissions:` ② `zizmor .github/workflows` | ① 既定が read ② high の指摘がない。一部なら一部済み | DSO 2-3-6-3 |
| 11 | `untrusted-input` | 自動ビルドに外から命令を仕込ませず、外部のプルリクエストを動かす処理に秘密を渡さない | `actions` | ① `run:` の中で `github.event.issue.title`・`github.event.pull_request.title`・`.body`・`github.head_ref`・コメントの本文などを `${{ }}` で直接埋め込んでいないか（zizmor の `template-injection`） ② `pull_request_target`・`workflow_run` の workflow が、PR 側のコードを checkout して動かしていないか（zizmor の `dangerous-triggers`） | ①② とも該当がない | OSPS-BR-01.01、OSPS-BR-01.03 |
| 12 | `artifact-secrets` | 配布物にパスワードやキーが残っていないか調べる | `publish`・`deploy` のどれか | ① 公開済みの配布物（npm・PyPI・Releases）を取得して `gitleaks dir <展開先> --redact` ② CI で配布物を検査する手順があるか ③ ブラウザに届く環境変数（`NEXT_PUBLIC_`・`VITE_`・`PUBLIC_`）の名前に KEY・SECRET・TOKEN がないか | ① か ② で検査して見つからず、③ も該当がない | DSOMM d5e6303c |
| 13 | `reporting` | 脆弱性の報告窓口と、不具合の報告方法を公開する | すべて | ① `gh api repos/<o>/<r>/private-vulnerability-reporting --jq .enabled`、`SECURITY.md` ② README・CONTRIBUTING・Issue テンプレート、`gh api repos/<o>/<r> --jq .has_issues` ③ `public` でなければ、オーナーに聞く：「不具合や脆弱性に気づいた人は、誰にどう知らせればよいか決まっていますか？」 | 脆弱性の報告先と、不具合の報告方法の両方が示されている。片方なら一部済み | DSO 2-7-5、OSPS-DO-02.01 |
| 14 | `vuln-list` | 見つかった脆弱性を一覧にする | すべて | ① `gh api repos/<o>/<r>/dependabot/alerts --paginate --jq 'map(select(.state=="open"))\|length'` と、code scanning の open の数 ② オーナーに聞く：「見つかった脆弱性の一覧を、誰が、どこで見ていますか？」 | 一覧を見られる場所があり、見る人が決まっている。直し切ったかは問わない | DSO 2-7-4 |
| 15 | `admin-mfa` | 管理者のアカウントに二段階認証を使う | すべて | ① `org` なら `gh api orgs/<org> --jq .two_factor_requirement_enabled` ② オーナーに聞く：「GitHub、ホスティング、データベース、ドメインなどの管理画面に入れる人は、全員二段階認証を使っていますか？ 二段階認証に対応していないサービスはありますか？」 | ①（`org` のとき）と ② の両方。二段階認証に対応していないサービスは、代わりの手当て（管理者を絞る、強いパスワードと通知など）をオーナーと決めて書く | DSOMM 8098e416 |
| 16 | `least-privilege` | 人にもツールにも、必要な権限だけを与える | すべて | ① `org` なら `gh api orgs/<org> --jq .default_repository_permission` と Owner の人数 ② No.10 の ① ③ `gh api repos/<o>/<r>/keys` の `read_only` ④ オーナーに聞く：「API キーやサービスのアカウントは、必要な機能だけに絞っていますか？ 抜けたメンバーの権限は外していますか？」 | ① が read 以下で、Owner の人数をオーナーが妥当と判断し、②③④ もそろう。一部なら一部済み | DSOMM d9dc7614 |
| 17 | `internal-login` | 組織内向けのシステムや管理画面にも、ログインを必須にする | `admin` | 管理画面や組織内向けの画面のルートと、そこにかかっている認証の処理を探して見せ、オーナーに確かめてもらう。「URL が分かりにくいから大丈夫」は済みにしない | オーナーが、すべての組織内向けの画面にログインが要ると確かめた | DSOMM 82e499d1 |
| 18 | `baas-permissions` | サーバーレス・BaaS の読み書きの権限を、必要な範囲にする | `firebase`・`supabase` のどれか。ほかのサーバーレスや BaaS もオーナーに聞く | ① Firebase：`firestore.rules`・`storage.rules`・`database.rules.json` に `allow read, write: if true;` や期限つきのテスト用ルールが残っていないか ② Supabase：マイグレーションで、公開スキーマのテーブルに `enable row level security` があるか、ストレージのバケットが public になっていないか ③ オーナーに聞く：「誰でも読める・書けるようにしているデータはありますか？ それは意図したものですか？」 | 意図せず誰でも読み書きできる設定が残っていない。関数やエンドポイントごとの細かい権限の設計までは求めない | DSO 2-7-9 |
| 19 | `https` | 公式サイトなどは HTTPS だけで公開する | `domain` | `curl -sI http://<ドメイン>` で HTTPS に転送されるか（外にアクセスするので、承認を得てから）。README・`package.json` の URL が `https://` か | HTTPS だけで公開している | OSPS-BR-03.01 |
| 20 | `usage-limits` | AI の機能とクラウドの利用量に上限を設ける | `ai`・`paidapi` のどれか | ① `ai` なら、AI を呼ぶ API のルートに、回数の制限（レートリミット）やログインの要求がかかっているか ② オーナーに聞く：「AI の API やクラウドに、利用料の上限か、予算を超えたときの通知を設定していますか？」 | ①（`ai` のとき）と ② の両方。片方なら一部済み | DSOMM 64aef733、f08a3219、10e23a8c |
| 21 | `api-key-limits` | 外部サービスの API キーに、使用期限と利用額の上限を付ける | `paidapi` | ① `.env.example` などから、使っている API キーの名前（`OPENAI_API_KEY`・`OPENROUTER_API_KEY` など）を挙げて見せる。値は読まない ② オーナーに聞く：「これらのキーに、使用期限と利用額の上限を付けていますか？ 期限のあと、誰が作り直すか決まっていますか？」 | すべてのキーに、使用期限と利用額の上限の両方が付いている。期限を付けられないサービスは、定期的に作り直す時期と担当を決めていればよい。一部のキーだけなら一部済み | CfS 独自（2026-11-11 のミーティング） |

### 参照先

- DSO：[OWASP DevSecOps Guideline](https://github.com/OWASP/DevSecOpsGuideline/tree/cb1f8462dd439acc64e2a3149c3419cab37c6580/current-version)（`cb1f846` に固定）。番号はページの番号
- DSOMM：[DevSecOps Maturity Model のデータ](https://github.com/devsecopsmaturitymodel/DevSecOps-MaturityModel-data/tree/a2c1b7e6c7cc22de0d478027d76fd8d02c41fd7a/src/assets/YAML/default)（`a2c1b7e` に固定）。ID は活動の UUID の先頭 8 文字
- OSPS：[OpenSSF OSPS Baseline](https://github.com/ossf/security-baseline/tree/v2026.08.28/baseline)（`v2026.08.28`）
- CfS 独自：どの参照先にもなく、CfS が決めた項目

参照先の文章は、ライセンスが合わないので写さない。

### 項目ごとに気をつけること

- No.1：秘密の値を push してしまったら、まずその値を無効にして作り直す。履歴を書き換えても、条件によっては GitHub に連絡しないと消えない。消すことより、無効にすることを先に勧める
- No.14：直し切ったかは問わない。まず一覧にして、誰が見るかを決める
- No.15：二段階認証に対応していない SaaS がある。今使っているサービスでは代わりの手当てを決め、新しくサービスを選ぶときは二段階認証に対応しているかを基準に入れるよう勧める
- No.18：Starter で求めるのは「意図せず誰でも読み書きできる状態を残さない」ことまで。それより細かい権限の設計は求めない
- No.20 と No.21：No.20 は、利用者が AI の機能やクラウドを使いすぎないようにする項目。No.21 は、キーそのものが漏れたり、持ち主が分からなくなったりしたときの被害を限る項目。どちらも利用額の上限が関わるが、守るものが違う
- No.21：メンバーが入れ替わると、誰がどのキーを持っているか分からなくなる。期限があれば、残ったキーもいずれ使えなくなり、上限があれば、漏れたときの請求に天井ができる。期限が切れて動かなくなるのを嫌って期限を付けないことが多いので、作り直す時期と担当を一緒に決めるよう勧める

## 満たす方法の例（フェーズ 3 で使う）

確認方法は項目として数えない。フェーズ 3 で対策を示すときに、項目を満たす方法の例として添える。同じ穴を塞ぐ方法は重ねてよい。

| 方法 | 満たせる項目 | 当てはまるとき |
|---|---|---|
| コミットの前に、秘密の値が入っていないかを手元で確かめる（lefthook と Gitleaks など） | No.1 | すべて |
| セキュリティのチェックを 1 つの CI にまとめ、通らなければマージを止める（セキュリティゲート） | No.1・6・7・10・11 など | `actions` |
| GitHub の secret scanning と push protection を有効にする | No.1 | `public`、または GitHub の有料のプラン |
| リンターに、セキュリティのルール（ESLint の security 系のプラグインなど）を入れる | No.4・5 など | すべて |
