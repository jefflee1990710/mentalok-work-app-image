# WorkImage

已實作：React 操作介面、Canvas 2D 影像處理與 Konva 標註。支援原圖比對、縮放、復原／重做、矩形及橢圓裁切、旋轉、翻轉、尺寸、亮度、對比、模糊、色溫、HSV 及八款濾鏡。標註可使用文字、筆跡、線條、箭頭、矩形、橢圓、多邊形；可在清單選取後修改位置、旋轉、比例、樣式或刪除。從工作區或選檔器開啟靜態 PNG、JPEG、WebP，支援三種格式另存。輸入最多 12 MiB，輸入與輸出單邊最多 4096 px、800 萬像素。未儲存變更須確認才可捨棄。獨立預覽下載不視為已確認寫入。介面以文件 `lang` 優先，其次瀏覽器語系；外框和主要工具提供 12 語系，進階控制項可能仍顯示英文。

## 已實作的 Agent 工具

安裝後只接受可見且持有主機編輯權的文件。開檔建立新 token，每 800 毫秒更新 5 秒租約，隱藏或換檔時登出。空字串取 token；非空輸入使用 JSON，結果須核對 token。主機用 `awaitEditor` 等候單筆請求（一般 15 秒、匯出 25 秒）。`busy`、逾時或衝突時重新讀取，不自動重試寫入。

- `image_info`：傳入 `{"token":"…"}`，從即時編輯器取得尺寸、裁切、調色、標註數、未儲存狀態和版本。其餘工具均須額外傳入 `revision`。介面及 Agent 共用即時文件模型，提交時檢查版本、局部套用後讀回，不模擬點擊。
- `flip_x`、`flip_y`：切換水平或垂直翻轉。`rotate`：設定絕對順時針 `degrees`（-90、0、90、180）。
- `crop`：以翻轉後、旋轉前的全圖像素輸入 `x,y,width,height`。`resize`：設定輸出 `width,height`，不自動鎖定比例。已有輸出尺寸會保留。
- `annotate`：在相同座標系用 `x,y,text` 新增文字（最多 500 字元），可選 `fontSize`（6–256）、`color`（#RRGGBB）。`adjust`：設定 `brightness`（-1 至 1）或 `contrast`（-100 至 100），保留其他調整。
- `export_image`：`format` 為 `png`、`jpeg` 或 `webp`；使用者選擇目的地，檢查版本、MIME 和畫布尺寸後串流寫入。無法讀回唯寫檔案，成功以 SDK 提交為準。JPEG 不保留透明度。

## 驗證與後續

Node 22.13+，依賴相鄰 `../../mentalok-work/sdk/app-sdk`。執行 `npm ci`、`npm run dev`。驗證：`npm test`、`npm run typecheck`、`npm run build`、`npm run validate`、`npm run smoke`（Chrome、模擬 SDK）。`dist/app.mentalokapp` 包含圖示與 `dist/THIRD-PARTY-LICENSES.txt`。

打包的第三方執行庫 React、React DOM、scheduler、Konva 及 image-size 均已核對 MIT 授權正文；自有 Mentalok SDK 另計，不將它或開發工具宣稱為 MIT。尚待 Desktop 實機驗證。歷史記錄最多 80 步，標註最多 500 個。未實作動畫、分層工程檔或 Agent 修改既有標註。
