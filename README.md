# Catcher

把各家銀行的信用卡活動登錄時間排成一張時刻表。開放前自動填入驗證碼，時間一到自動送出，銀行塞車時自動重試。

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
| Android App | 可以，不用登入 | 還沒開放 |

網頁第一次開啟時選擇，之後在個人設定更改。App 目前固定從裝置直接連線。

## Android App

需要 JDK 21 與 Android SDK，並設定 `JAVA_HOME` 與 `ANDROID_HOME`。

| 指令 | 用途 |
|---|---|
| `pnpm --filter @catcher/mobile run apk` | 打包測試用 APK，放在 `apps/mobile/android/app/build/outputs/apk/debug` |
| `pnpm --filter @catcher/mobile start` | 打包並安裝到手機或模擬器 |
| `pnpm --filter @catcher/mobile run open` | 用 Android Studio 開啟 |
| `pnpm --filter @catcher/mobile run release` | 打包正式版 APK 與 AAB |

### 發布

1. 第一次發布前執行 `node apps/mobile/scripts/create-keystore.mjs`，產生簽章金鑰並存進 GitHub secrets。金鑰留在 `~/.catcher`，請備份，遺失後就不能更新已安裝的 App。
2. 推送 `v1.0.0` 這樣的 tag，GitHub Actions 會打包、簽章並發布到 Releases。

手動執行 `Android` 可以取得測試用 APK。

### App 更新

App 開啟時查詢 GitHub Releases，有新版就跳出視窗，下載後開啟系統安裝程式。沒開 App 時 `UpdateJob` 每天查一次，同一版只通知一次。個人設定也能手動檢查。

只有用同一把金鑰簽章的版本能覆蓋安裝，安裝時由 Android 檢查。

## 登錄流程

1. `open`：連線到銀行，取回驗證碼圖片
2. `verify`：送出驗證碼，確認身分
3. `listCampaigns`：開放時間一到，讀取活動並依規則篩選
4. `submit`：送出登錄

逾時、連不上、銀行忙碌會自動重試，間隔逐次拉長。驗證碼錯誤或連線過期會換一張新的驗證碼。

`Platform` 的 `readCode(image)` 是選用的接口：收到驗證碼圖片的 data URL，回傳建議的字，會填進輸入框並自動送出；同一次登錄失敗三次後，就只填入、由使用者確認後送出。長度不符的結果會被忽略。`prepareCodeReader()` 也是選用的，開始連線銀行時呼叫，用來預先載入模型。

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

App 在個人設定開啟「背景登錄」後，沒打開也會在開放時登錄：

1. `Schedule` 把每個活動的開放時間交給系統鬧鐘，平常不執行任何程式。
2. 開放前幾分鐘 `RegistrationService` 以前景服務啟動，載入沒有畫面的 `background.html`，執行 `runScheduledPlan`。
3. 需要驗證碼時用 `CodeReader` 自動辨識並送出，辨識不出來或被銀行退回就換一張重試。連續失敗三次才用通知顯示圖片，讓使用者直接回覆。
4. 時間一到查詢活動並送出。還沒出現符合的活動時，會持續查詢到開放後 3 分鐘。
5. 用通知告知結果，服務隨即結束。

App 開啟時用 `BatteryPlugin` 檢查手機是否限制背景執行，有限制就建議解除。小米、OPPO、vivo 等品牌的「自動啟動」沒有公開方法可以偵測，只會提示一次。

網頁只有提醒，登錄時頁面要開著。

身分資料、時刻表、紀錄與排程都用 Android Keystore 裡的 AES-256-GCM 金鑰加密，金鑰不會離開 Keystore，App 也不參與系統備份。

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
