# No.20 `usage-limits`：AI の機能とクラウドの利用量に上限を設ける

フェーズ 2 で、この項目を照らし合わせるときに読む。

## 何を守るか

- 守るもの：プロジェクトのお金と、サービスが動き続けること
- 脅威：
  - 誰でも使える AI の機能やフォームを、bot に叩き続けられる。キーを隠していても、自分のサーバーの口を叩かれれば、その分の利用料がかかる
  - 従量課金のクラウドが、設定の誤りや想定外のアクセスで使われすぎる
- 起きたときの影響：高額な請求。利用上限まで使い切られて、サービスが止まる

No.21 は、キーそのものが漏れたり、持ち主が分からなくなったりしたときの被害を限る項目。この項目は、正しいキーのまま、利用者や bot に使われすぎるのを防ぐ。どちらも利用額の上限が関わるが、守るものが違う。

## 前提

条件 `ai`（利用者が使う生成 AI の機能がある）か `paidapi`（従量課金の API やクラウドを使っている）に当てはまるとき。どちらにも当てはまらなければ `not_applicable`。

## 済みの条件

次の両方を満たせば `done`。片方なら `partial`。

1. `ai` なら、AI を呼ぶ API のルートに、回数の制限（レートリミット）かログインの要求がかかっている
2. AI の API やクラウドに、利用料の上限か、予算を超えたときの通知を設定している（オーナーの答え）

`ai` でなければ 2 だけで決める。

## 確かめ方

1. `ai` なら、AI を呼んでいる箇所と、そこに至る API のルートを探す。SDK を使わずに HTTP で直接呼ぶこともあるので、次の 3 つで探す
   - SDK の読み込み（JavaScript・TypeScript と Python）
     ```sh
     grep -rnlE "(from |require\()['\"](openai|@anthropic-ai/sdk|ai|@ai-sdk/[a-z-]+|@openrouter/[a-z-]+|@google/genai|@google/generative-ai|@google-cloud/vertexai|@mistralai/mistralai|cohere-ai|groq-sdk|together-ai|replicate|@huggingface/inference|@aws-sdk/client-bedrock-runtime|@azure/openai|ollama|langchain|@langchain/[a-z-]+|llamaindex)(/[^'\"]*)?['\"]|^\s*(import|from) (openai|anthropic|google\.genai|google\.generativeai|vertexai|mistralai|cohere|groq|together|replicate|huggingface_hub|litellm|ollama|langchain[a-z_]*|llama_index)\b|bedrock-runtime" \
       --exclude-dir={node_modules,.next,dist,build,.git,.venv} .
     ```
   - API の URL（OpenRouter や、OpenAI の SDK で別のサービスにつなぐ使い方も拾う）
     ```sh
     grep -rnlE 'api\.openai\.com|openai\.azure\.com|api\.anthropic\.com|openrouter\.ai/api|generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com|api\.mistral\.ai|api\.cohere\.(com|ai)|api\.groq\.com|api\.together\.(xyz|ai)|api\.deepseek\.com|api\.x\.ai|api\.perplexity\.ai|api\.replicate\.com|api-inference\.huggingface\.co|router\.huggingface\.co' \
       --exclude-dir={node_modules,.next,dist,build,.git,.venv} .
     ```
   - キーの環境変数の名前。値は表示しないよう、`-o` で名前だけを出す。`.env` は読まない（`.env.example` などの見本は、開いて名前を見てよい）
     ```sh
     grep -rnoE --exclude='.env' --exclude='.env.*' '\b(OPENAI|AZURE_OPENAI|ANTHROPIC|OPENROUTER|GEMINI|GOOGLE_GENERATIVE_AI|MISTRAL|COHERE|GROQ|TOGETHER|DEEPSEEK|XAI|PERPLEXITY|REPLICATE|HF|HUGGINGFACE)_API_(KEY|TOKEN)\b' \
       --exclude-dir={node_modules,.next,dist,build,.git,.venv} . | sort -u
     ```
   ここに挙げていないサービスもある。依存の定義（`package.json`・`requirements.txt`・`pyproject.toml` など）にも目を通し、AI のサービスらしいものがあればオーナーに聞く
2. 1 で見つけたルートに、回数の制限かログインの要求がかかっているかを見る
   ```sh
   grep -rnlE 'ratelimit|rateLimit|rate_limit|@upstash/ratelimit|express-rate-limit|slowapi|limiter|turnstile|recaptcha|hcaptcha' \
     --exclude-dir={node_modules,.next,dist,build,.git,.venv} .
   ```
   ログインの要求は、No.17 の確かめ方の 2 と同じ探し方で見る。ルートごとに表にしてオーナーに見せる。ホスティングや WAF 側で制限をかけていることもあるので、オーナーにも聞く
3. 入力の長さに上限があるかも見る（長い入力は、1 回あたりの利用料を増やす）。済みの条件にはしないが、根拠に書く
4. オーナーに聞く：「AI の API やクラウドに、利用料の上限か、予算を超えたときの通知を設定していますか？ 通知だけのものと、超えたら止まるものの、どちらですか？」

## 判定

| 状況 | status |
|---|---|
| 1・2 で制限かログインがかかり（`ai` のとき）、4 で上限か通知がある | `done` |
| どちらか一方だけ | `partial` |
| どちらもない | `todo` |
| 4 にオーナーが答えられない | 1・2 の結果だけで `partial` か `unverified`。誰に確かめるかを `to_confirm` に書く |

予算の通知は、使用を止めない。通知だけのときは、`evidence` にそう書き、誰が通知を受けて止めるかを `to_confirm` に書く。

## 満たす方法の例（フェーズ 3）

| 方法 | 防げること | 当てはまるとき |
|---|---|---|
| AI を呼ぶ API のルートに、送信元ごとの回数の制限をかける（ホスティングやフレームワークの機能、`@upstash/ratelimit` など） | bot による叩き続け | `ai` |
| 誰でも使える画面に、bot 対策（Cloudflare Turnstile など）を入れる | 同上 | `ai`。誰でも送れるフォーム |
| AI に渡す入力に、長さの上限を付ける | 1 回あたりの利用料の膨らみ | `ai` |
| サービスの管理画面で、利用料の上限を設定する。上限がなければ、予算の通知を設定し、受け取る人を決める | 使われすぎ | `ai`・`paidapi` |
| Google Cloud なら、API ごとの割り当て（quota）の上限を下げる。予算の通知は使用を止めない | 同上 | Google Cloud |

## シビックテックで気をつけること

- 請求先が、プロジェクトを始めたメンバーの個人のクレジットカードになっていることがある。その人が抜けると、通知を誰も受け取らず、気づいたときには高額になっている。通知の宛先を、プロジェクトの共有の窓口にする
- 無料枠の範囲で始めたサービスが、利用者が増えて有料になることがある。無料枠を超えたら止まる設定か、通知を入れておく
- 災害時や選挙の前など、急にアクセスが増える場面がある。上限で止まったときにどうするかも、オーナーと決めておく
