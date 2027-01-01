# Catcher

把各家銀行的信用卡活動登錄時間排成一張時刻表。開放前提醒你輸入驗證碼，時間一到自動送出，銀行塞車時自動重試。

## 開始開發

```bash
pnpm install
pnpm dev
```

`pnpm dev` 不需要後端或任何帳號，資料存在瀏覽器，適合調整畫面。查詢與登錄要用 `pnpm dev:server`。

| 指令 | 用途 |
|---|---|
| `pnpm dev:server` | 網頁加上本機 Worker 與 D1，免登入，會連到真的銀行 |
| `pnpm test` | 單元測試 |
| `pnpm test:e2e` | E2E 測試 |
| `pnpm test:live` | 確認銀行網站的登錄頁沒有改版，只讀取不送出 |
| `pnpm typecheck` | 型別檢查 |

## 資料夾

| 位置 | 內容 |
|---|---|
| `packages/core` | 時刻、篩選、重試規則與 usecase，不依賴任何框架 |
| `packages/banks/src/<銀行>` | 每家銀行一個資料夾 |
| `packages/storage` | Repository 實作：`sql` 給 D1，`key-value` 給瀏覽器與 App |
| `packages/client` | 畫面共用的狀態，`src/actions` 一個 action 一個檔案 |
| `apps/api` | Cloudflare Worker |
| `apps/web` | React 網頁 |
| `apps/mobile` | Capacitor 打包的 Android App，畫面與網頁共用 |

```text
畫面 → actions → Gateway ─┬─ API → usecases → D1、銀行
                          └─ 直接執行 usecases → 裝置儲存空間
```

平台差異都在 `packages/client/src/platform.ts` 的 `Platform`，網頁與 App 的實作放在 `apps/web/src/platform`。

## 連線方式

| | 從裝置直接連線 | 由伺服器代為連線 |
|---|---|---|
| 網頁 | 不行，瀏覽器會擋下跨網站的連線 | 可以 |
| Android App | 可以 | 還沒開放，要先有 App 的 Google 登入 |

第一次開啟時選擇，之後在個人設定更改。

## Android App

需要 JDK 21 與 Android SDK，並設定 `JAVA_HOME` 與 `ANDROID_HOME`。

| 指令 | 用途 |
|---|---|
| `pnpm --filter @catcher/mobile run apk` | 打包測試用 APK，放在 `apps/mobile/android/app/build/outputs/apk/debug` |
| `pnpm --filter @catcher/mobile start` | 打包並安裝到手機或模擬器 |
| `pnpm --filter @catcher/mobile run open` | 用 Android Studio 開啟 |
| `pnpm --filter @catcher/mobile run release` | 打包正式版 APK 與 AAB |

正式版用環境變數 `ANDROID_KEYSTORE_FILE`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS` 簽章。GitHub Actions 的 `Android` 也會打包，正式版需要 secrets `ANDROID_KEYSTORE`（keystore 檔的 base64）、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`。

## 登錄流程

1. `open`：連線到銀行，取回驗證碼圖片
2. `verify`：送出使用者輸入的驗證碼，確認身分
3. `listCampaigns`：開放時間一到，讀取活動並依規則篩選
4. `submit`：送出登錄

逾時、連不上、銀行忙碌會自動重試，間隔逐次拉長。驗證碼錯誤或連線過期會換一張新的驗證碼。

`Platform` 的 `readCode(image)` 是選用的接口：收到驗證碼圖片的 data URL，回傳建議的字，會填進輸入框並自動送出；同一次登錄被銀行退回過，就只填入、由使用者確認後送出。長度不符的結果會被忽略。`prepareCodeReader()` 也是選用的，開始連線銀行時呼叫，用來預先載入模型。

網頁版用 Worker 的 `CODE_READER` 選擇辨識方式，三種都只辨識數字：

| `CODE_READER` | 方式 | 需要 |
|---|---|---|
| `browser`（預設） | 在瀏覽器執行 [ddddocr](https://github.com/sml2h3/ddddocr) 的模型，圖片不離開裝置 | 無 |
| `workers-ai` | Cloudflare Workers AI 的視覺模型 | Cloudflare 帳號 |
| `google-vision` | Google Cloud Vision | 密鑰 `GOOGLE_VISION_KEY` |
| `off` | 不辨識 | 無 |

Android App 由 `CodeReaderPlugin` 用 Java 執行同一個模型，不受 `CODE_READER` 影響。

本機測試 `google-vision` 時，在 `apps/api/.dev.vars` 加上 `CODE_READER=google-vision` 與 `GOOGLE_VISION_KEY`，再重新啟動 `pnpm dev:server`。測試 `workers-ai` 改用 `pnpm dev:server:ai`，要先執行 `wrangler login`，會使用帳號的 Workers AI 額度。

身分證字號與生日加密存在使用者的裝置，登錄時經由 Worker 轉送給銀行，不會寫入資料庫或紀錄檔。

### 背景登錄

等待開放、讀取活動與送出都在 `packages/core/src/usecases`，不依賴畫面。目前網頁與 App 都只有提醒；App 補上背景服務並實作 `Platform` 的 `scheduler`，就能在背景登錄：

| 接口 | App 要做的事 |
|---|---|
| `sync(wakeUps)` | 活動有變動時呼叫，用系統排程取代原有的喚醒時間 |
| `sleep(milliseconds, signal)` | 用系統的計時等待，網頁沿用 `setTimeout` |
| `askCode(request)` | 用通知請使用者輸入驗證碼，沒有回覆就回傳 `null` |

系統喚醒後呼叫 `configurePlatform` 與 `runScheduledPlan({ planId, opensAt })`。不用驗證碼的銀行會直接完成；需要使用者處理時改發通知。

## 銀行

| 方式 | 銀行 |
|---|---|
| 協助登錄 | 遠東商銀、彰化銀行、凱基銀行、玉山銀行、第一銀行、上海商銀、土地銀行、兆豐銀行、安泰銀行、華南銀行、合作金庫 |
| 提醒並開啟官方頁面 | 國泰世華、中國信託、台新、富邦、永豐、聯邦、元大、星展、滙豐、臺銀、臺企銀、台中商銀、高雄、渣打、陽信、三信、樂天信用卡、美國運通 |

加入協助登錄：在 `packages/banks/src/<銀行>/connector.ts` 實作 `BankConnector`，再加進 `packages/banks/src/index.ts` 的 `createConnectors`。

## 部署

1. 建立 D1：`pnpm --filter @catcher/api exec wrangler d1 create catcher`
2. 把 `database_id` 與 Google 用戶端 ID 填入 `apps/api/wrangler.jsonc`
3. 產生密鑰：`pnpm --filter @catcher/api secrets`
4. 存入 Worker：在 `apps/api` 執行 `pnpm exec wrangler secret put SESSION_SECRET` 與 `pnpm exec wrangler secret put VAPID_KEY`
5. 在 GitHub Actions 加入 `CLOUDFLARE_API_TOKEN` 與 `CLOUDFLARE_ACCOUNT_ID`
6. 推送 `v*` 標籤，或手動執行 Deploy

Google 用戶端的「已授權的 JavaScript 來源」要加入 `http://localhost`、`http://localhost:5173` 與正式網址。

本機執行 `pnpm dev:server` 前，把第 3 步的輸出與 `GOOGLE_CLIENT_ID` 存成 `apps/api/.dev.vars`。
