# Starter の項目

Starter に入れる 21 項目。2026-11-11 のミーティングで決めた 20 項目（[#21 のまとめ](https://github.com/codeforjapan/code4security/issues/21#issuecomment-6906068931)）に、2026-11-17 に API キーの使用期限と利用額の上限（No.21）を足した（[No.21 を足したコメント](https://github.com/codeforjapan/code4security/issues/21#issuecomment-6949950209)）。この表は目次。項目ごとの手順（何を守るか、済みの条件、確かめ方、判定、満たす方法の例、シビックテックで気をつけること）は、[`items/`](items/) に 1 項目 1 ファイルで書いている（[#39](https://github.com/codeforjapan/code4security/issues/39)）。

項目は「何が守れている状態か」で書いている。プレコミットでの確認、リンター、セキュリティのチェックを 1 つにまとめた CI などは、項目ではなく、項目を満たす方法として扱う。

## 使い方

- 当てはまる項目は、表の No. のリンク先のファイルを読み、書いてある確かめ方と判定に従う
- 「前提」が当てはまらない項目は「対象外」にする。条件の id は[条件の表](conditions.md#条件とコードからの手がかり)を見る
- 項目のファイルの「確かめ方」で確かめたときと、オーナーが答えたときだけ、済み・一部済み・未着手を付ける。確かめられなければ「未確認」にする
- 項目のファイルの `evidence` は状態の根拠、`to_confirm` はまだ確かめることを指す。ToDo では、それぞれ「今の状態」と「まだ確かめること」に書く
- コマンドは GitHub の `gh` で書いている。GitLab なら `glab api` で同じ内容を読める API に置き換える（[SKILL.md](../SKILL.md#最初に確かめること)）
- `gh api`・`glab api` が 403・404 を返したときは「未確認」にする。404 を「設定がない」と読まない。項目のファイルに、返した内容ごとの読み方が書いてあれば、そちらに従う
- コマンドは読み取りだけを使う。ホスティング先の CLI（`gh`・`glab`）での読み取り以外は、動かす前に、何を確かめるのかをオーナーに見せて承認をもらう。対象のコードは動かさない（ビルドもしない）
- 秘密の値は表示しない。Gitleaks には `--redact` を付ける
- 「オーナーに聞く」は、手がかり（ファイルの場所など）を見せてから聞く

`<o>` はオーナー、`<r>` はリポジトリ名、`<org>` は organization、`<b>` は既定のブランチ。

## 項目

| No. | ID | 内容 | 前提 | 主な役割 | 参照先 |
|---|---|---|---|---|---|
| [1](items/01-secrets.md) | `secrets` | パスワードや API キーをコードに書かない | すべて | エンジニア | DSO 2-2-1-2 |
| [2](items/02-repo-protection.md) | `repo-protection` | リポジトリを勝手に変更されないよう守る | すべて | 両方 | DSO 2-2-1-4 |
| [3](items/03-version-control.md) | `version-control` | コードを Git で履歴管理し、決まった URL で公開する | すべて（公開は `public` のとき） | 両方 | OSPS-QA-01.01、OSPS-QA-01.02、DSOMM 066084c6 |
| [4](items/04-output-encoding.md) | `output-encoding` | 画面に出す値を、場所に合わせて無害化する | `frontend` | エンジニア | DSOMM e1f37abb |
| [5](items/05-sql-parameters.md) | `sql-parameters` | SQL などを、入力値の文字列連結で組み立てない | `db` | エンジニア | DSOMM 00e91a8a |
| [6](items/06-sast.md) | `sast` | コードの弱点をツールで自動検査する | すべて | エンジニア | DSO 2-3-1-1 |
| [7](items/07-sca.md) | `sca` | 使っているライブラリの既知の弱点を調べる | `deps` | エンジニア | DSO 2-3-2-1 |
| [8](items/08-dependency-cooldown.md) | `dependency-cooldown` | 乗っ取られた版のライブラリを取り込まない | `deps` | エンジニア | DSO 2-3-2-2 |
| [9](items/09-pinning.md) | `pinning` | 使うライブラリやイメージの版を固定する | `deps`・`actions`・`container` のどれか | エンジニア | DSOMM f3c4971e |
| [10](items/10-cicd-protection.md) | `cicd-protection` | 自動ビルドの仕組みを乗っ取られないよう守る | `actions` | 両方 | DSO 2-3-6-3 |
| [11](items/11-untrusted-input.md) | `untrusted-input` | 自動ビルドに外から命令を仕込ませず、外部のプルリクエストを動かす処理に秘密を渡さない | `actions` | エンジニア | OSPS-BR-01.01、OSPS-BR-01.03 |
| [12](items/12-artifact-secrets.md) | `artifact-secrets` | 配布物にパスワードやキーが残っていないか調べる | `publish`・`deploy` のどれか | エンジニア | DSOMM d5e6303c |
| [13](items/13-reporting.md) | `reporting` | 脆弱性の報告窓口と、不具合の報告方法を公開する | すべて | 両方 | DSO 2-7-5、OSPS-DO-02.01 |
| [14](items/14-vuln-list.md) | `vuln-list` | 見つかった脆弱性を一覧にする | すべて | 管理 | DSO 2-7-4 |
| [15](items/15-admin-mfa.md) | `admin-mfa` | 管理者のアカウントに二段階認証を使う | すべて | 管理 | DSOMM 8098e416 |
| [16](items/16-least-privilege.md) | `least-privilege` | 人にもツールにも、必要な権限だけを与える | すべて | 管理 | DSOMM d9dc7614 |
| [17](items/17-internal-login.md) | `internal-login` | 組織内向けのシステムや管理画面にも、ログインを必須にする | `admin` | 両方 | DSOMM 82e499d1 |
| [18](items/18-baas-permissions.md) | `baas-permissions` | サーバーレス・BaaS の読み書きの権限を、必要な範囲にする | `baas` | エンジニア | DSO 2-7-9 |
| [19](items/19-https.md) | `https` | 公式サイトなどは HTTPS だけで公開する | `domain` | 両方 | OSPS-BR-03.01 |
| [20](items/20-usage-limits.md) | `usage-limits` | AI の機能とクラウドの利用量に上限を設ける | `ai`・`paidapi` のどれか | 両方 | DSOMM 64aef733、f08a3219、10e23a8c |
| [21](items/21-api-key-limits.md) | `api-key-limits` | 外部サービスの API キーに、使用期限と利用額の上限を付ける | `paidapi` | 管理 | CfS 独自（2026-11-11 のミーティング） |

### 主な役割

| 役割 | どんな作業か | ToDo の `role` |
|---|---|---|
| エンジニア | リポジトリの中のコードや設定ファイルを変える。PR で進められる | `engineer` |
| 管理 | アカウント、organization、請求、外部サービスの管理画面の設定と、その運用。リポジトリの外の作業で、権限を持つ人と、ほかの人の合意が要る。情報システム担当の仕事に近く、エンジニアでなくてもできる | `admin` |
| 両方 | 1 つの項目に、上の 2 つが混ざる | `both` |

表の「主な役割」は目安。ToDo の役割は、そのプロジェクトで残っている作業を見て決める。たとえば `reporting` で `SECURITY.md` がもうあり、報告を受ける人を決めるだけなら「管理」にする。

### 参照先

- DSO：[OWASP DevSecOps Guideline](https://github.com/OWASP/DevSecOpsGuideline/tree/cb1f8462dd439acc64e2a3149c3419cab37c6580/current-version)（`cb1f846` に固定）。番号はページの番号
- DSOMM：[DevSecOps Maturity Model のデータ](https://github.com/devsecopsmaturitymodel/DevSecOps-MaturityModel-data/tree/a2c1b7e6c7cc22de0d478027d76fd8d02c41fd7a/src/assets/YAML/default)（`a2c1b7e` に固定）。ID は活動の UUID の先頭 8 文字
- OSPS：[OpenSSF OSPS Baseline](https://github.com/ossf/security-baseline/tree/v2026.08.28/baseline)（`v2026.08.28`）
- CfS 独自：どの参照先にもなく、CfS が決めた項目

参照先の文章は、ライセンスが合わないので写さない。

## 満たす方法の例（フェーズ 3 で使う）

確認方法は項目として数えない。フェーズ 3 で対策を示すときに、項目を満たす方法の例として添える。同じ穴を塞ぐ方法は重ねてよい。項目ごとの方法は、各項目のファイルの「満たす方法の例」にある。ここには、いくつもの項目にまたがる方法を置く。

| 方法 | 満たせる項目 | 当てはまるとき |
|---|---|---|
| コミットの前に、秘密の値が入っていないかを手元で確かめる（lefthook と Gitleaks など） | No.1 | すべて |
| セキュリティのチェックを 1 つの CI にまとめ、通らなければマージを止める（セキュリティゲート） | No.1・6・7・10・11 など | `actions` |
| GitHub の secret scanning と push protection を有効にする | No.1 | `public`、または GitHub の有料のプラン |
| リンターに、セキュリティのルール（ESLint の security 系のプラグインなど）を入れる | No.4・5 など | すべて |
