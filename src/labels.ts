/** @module workimage/labels — local shell and shared drawing labels, no translation service. */
const keys='open|saveAs|title|discard|error|download|conflict|format|adjustTab|finetuneTab|filtersTab|annotateTabLabel|resizeTab|cropTool|rotateTool|flipX|flipY|brightnessTool|contrastTool|blurTool|warmthTool|textTool|penTool|lineTool|arrowTool|rectangleTool|ellipseTool|polygonTool|undoTitle|redoTitle|cancel|apply|confirm|width|height|original|custom|resetOperations|showImageTitle|zoomInTitle|zoomOutTitle'.split('|');
function dictionary(row:string){
  const values=row.split('|');
  if(values.length!==keys.length)throw Error('Incomplete locale');
  const d=Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
  return {...d,unFlipX:d.flipX,unFlipY:d.flipY,resize:d.resizeTab,brightness:d.brightnessTool,blur:d.blurTool,changesLoseWarningHint:d.discard,discardChangesWarningHint:d.discard} as Record<string,string>;
}
export const labels={
  en:dictionary('Open|Save as|Open an image to start editing|Discard unsaved changes?|Operation failed. Check the file and limits.|Download requested. Confirm the file before closing.|Image changed. Try again.|Format|Adjust|Fine-tune|Filters|Annotate|Resize|Crop|Rotate|Flip horizontal|Flip vertical|Brightness|Contrast|Blur|Warmth|Text|Pen|Line|Arrow|Rectangle|Ellipse|Polygon|Undo|Redo|Cancel|Apply|Confirm|Width|Height|Original|Custom|Reset|Show original|Zoom in|Zoom out'),
  'zh-Hant':dictionary('開啟|另存|開啟圖片開始編輯|要捨棄尚未儲存的變更嗎？|操作失敗，請確認檔案格式及大小限制。|已要求下載，關閉前請確認檔案。|圖片已變更，請重試。|格式|調整|微調|濾鏡|標註|調整大小|裁切|旋轉|水平翻轉|垂直翻轉|亮度|對比|模糊|色溫|文字|畫筆|線條|箭頭|矩形|橢圓|多邊形|復原|重做|取消|套用|確認|寬度|高度|原始|自訂|重設|顯示原圖|放大|縮小'),
  'zh-Hans':dictionary('打开|另存为|打开图片开始编辑|要放弃未保存的更改吗？|操作失败，请检查文件格式和大小限制。|已请求下载，关闭前请确认文件。|图片已更改，请重试。|格式|调整|微调|滤镜|标注|调整大小|裁剪|旋转|水平翻转|垂直翻转|亮度|对比度|模糊|色温|文字|画笔|线条|箭头|矩形|椭圆|多边形|撤销|重做|取消|应用|确认|宽度|高度|原始|自定义|重置|显示原图|放大|缩小'),
  ja:dictionary('開く|別名で保存|画像を開いて編集|未保存の変更を破棄しますか？|ファイルとサイズ制限を確認してください。|ダウンロードを要求しました。閉じる前に確認してください。|画像が変更されました。再試行してください。|形式|調整|微調整|フィルター|注釈|サイズ変更|切り抜き|回転|左右反転|上下反転|明るさ|コントラスト|ぼかし|暖かさ|文字|ペン|線|矢印|長方形|楕円|多角形|元に戻す|やり直す|キャンセル|適用|確認|幅|高さ|元の画像|カスタム|リセット|元の画像を表示|拡大|縮小'),
  ko:dictionary('열기|다른 이름으로 저장|이미지를 열어 편집 시작|저장하지 않은 변경 사항을 버릴까요?|파일과 크기 제한을 확인하세요.|다운로드 요청됨. 닫기 전에 확인하세요.|이미지가 변경되었습니다. 다시 시도하세요.|형식|조정|미세 조정|필터|주석|크기 변경|자르기|회전|좌우 반전|상하 반전|밝기|대비|흐림|색온도|텍스트|펜|선|화살표|사각형|타원|다각형|실행 취소|다시 실행|취소|적용|확인|너비|높이|원본|사용자 지정|재설정|원본 보기|확대|축소'),
  es:dictionary('Abrir|Guardar como|Abre una imagen para editar|¿Descartar cambios sin guardar?|Comprueba el archivo y los límites.|Descarga solicitada. Verifica el archivo antes de cerrar.|Imagen modificada. Inténtalo de nuevo.|Formato|Ajustar|Afinar|Filtros|Anotar|Redimensionar|Recortar|Girar|Voltear horizontalmente|Voltear verticalmente|Brillo|Contraste|Desenfoque|Calidez|Texto|Lápiz|Línea|Flecha|Rectángulo|Elipse|Polígono|Deshacer|Rehacer|Cancelar|Aplicar|Confirmar|Ancho|Alto|Original|Personalizado|Restablecer|Mostrar original|Acercar|Alejar'),
  fr:dictionary('Ouvrir|Enregistrer sous|Ouvrir une image à modifier|Abandonner les modifications non enregistrées ?|Vérifiez le fichier et les limites.|Téléchargement demandé. Vérifiez avant de fermer.|Image modifiée. Réessayez.|Format|Ajuster|Réglages|Filtres|Annoter|Redimensionner|Recadrer|Pivoter|Symétrie horizontale|Symétrie verticale|Luminosité|Contraste|Flou|Chaleur|Texte|Stylo|Ligne|Flèche|Rectangle|Ellipse|Polygone|Annuler|Rétablir|Annuler|Appliquer|Confirmer|Largeur|Hauteur|Original|Personnalisé|Réinitialiser|Voir l’original|Zoom avant|Zoom arrière'),
  de:dictionary('Öffnen|Speichern als|Bild zur Bearbeitung öffnen|Ungespeicherte Änderungen verwerfen?|Datei und Größenlimits prüfen.|Download angefordert. Vor dem Schließen prüfen.|Bild geändert. Erneut versuchen.|Format|Anpassen|Feinabstimmung|Filter|Markieren|Größe ändern|Zuschneiden|Drehen|Horizontal spiegeln|Vertikal spiegeln|Helligkeit|Kontrast|Unschärfe|Wärme|Text|Stift|Linie|Pfeil|Rechteck|Ellipse|Polygon|Rückgängig|Wiederholen|Abbrechen|Anwenden|Bestätigen|Breite|Höhe|Original|Benutzerdefiniert|Zurücksetzen|Original anzeigen|Vergrößern|Verkleinern'),
  pt:dictionary('Abrir|Salvar como|Abra uma imagem para editar|Descartar alterações não salvas?|Verifique o arquivo e os limites.|Download solicitado. Confira antes de fechar.|Imagem alterada. Tente novamente.|Formato|Ajustar|Ajuste fino|Filtros|Anotar|Redimensionar|Cortar|Girar|Inverter horizontalmente|Inverter verticalmente|Brilho|Contraste|Desfoque|Calor|Texto|Caneta|Linha|Seta|Retângulo|Elipse|Polígono|Desfazer|Refazer|Cancelar|Aplicar|Confirmar|Largura|Altura|Original|Personalizado|Redefinir|Mostrar original|Ampliar|Reduzir'),
  vi:dictionary('Mở|Lưu thành|Mở ảnh để chỉnh sửa|Bỏ thay đổi chưa lưu?|Kiểm tra tệp và giới hạn kích thước.|Đã yêu cầu tải xuống. Kiểm tra trước khi đóng.|Ảnh đã thay đổi. Hãy thử lại.|Định dạng|Điều chỉnh|Tinh chỉnh|Bộ lọc|Chú thích|Đổi kích thước|Cắt|Xoay|Lật ngang|Lật dọc|Độ sáng|Tương phản|Làm mờ|Độ ấm|Văn bản|Bút|Đường|Mũi tên|Chữ nhật|Elip|Đa giác|Hoàn tác|Làm lại|Hủy|Áp dụng|Xác nhận|Rộng|Cao|Gốc|Tùy chỉnh|Đặt lại|Xem ảnh gốc|Phóng to|Thu nhỏ'),
  th:dictionary('เปิด|บันทึกเป็น|เปิดภาพเพื่อแก้ไข|ละทิ้งการเปลี่ยนแปลงที่ยังไม่ได้บันทึกหรือไม่|ตรวจสอบไฟล์และขนาดที่กำหนด|ขอดาวน์โหลดแล้ว โปรดตรวจสอบก่อนปิด|ภาพเปลี่ยนแล้ว กรุณาลองอีกครั้ง|รูปแบบ|ปรับ|ปรับละเอียด|ฟิลเตอร์|ใส่คำอธิบาย|ปรับขนาด|ครอบตัด|หมุน|พลิกแนวนอน|พลิกแนวตั้ง|ความสว่าง|ความเปรียบต่าง|เบลอ|ความอบอุ่น|ข้อความ|ปากกา|เส้น|ลูกศร|สี่เหลี่ยม|วงรี|หลายเหลี่ยม|เลิกทำ|ทำซ้ำ|ยกเลิก|ใช้|ยืนยัน|กว้าง|สูง|ต้นฉบับ|กำหนดเอง|รีเซ็ต|ดูต้นฉบับ|ซูมเข้า|ซูมออก'),
  id:dictionary('Buka|Simpan sebagai|Buka gambar untuk mengedit|Buang perubahan yang belum disimpan?|Periksa berkas dan batas ukuran.|Unduhan diminta. Periksa sebelum menutup.|Gambar berubah. Coba lagi.|Format|Sesuaikan|Pengaturan rinci|Filter|Anotasi|Ubah ukuran|Pangkas|Putar|Balik horizontal|Balik vertikal|Kecerahan|Kontras|Buram|Kehangatan|Teks|Pena|Garis|Panah|Persegi panjang|Elips|Poligon|Urungkan|Ulangi|Batal|Terapkan|Konfirmasi|Lebar|Tinggi|Asli|Kustom|Atur ulang|Lihat asli|Perbesar|Perkecil')
};
const details:Record<keyof typeof labels,string>={
  en:'Hue|Saturation|Value|Color|Opacity|Fill|Delete', 'zh-Hant':'色相|飽和度|明度|色彩|不透明度|填滿|刪除', 'zh-Hans':'色相|饱和度|明度|颜色|不透明度|填充|删除',
  ja:'色相|彩度|明度|色|不透明度|塗りつぶし|削除',ko:'색조|채도|명도|색상|불투명도|채우기|삭제',es:'Tono|Saturación|Valor|Color|Opacidad|Relleno|Eliminar',
  fr:'Teinte|Saturation|Valeur|Couleur|Opacité|Remplir|Supprimer',de:'Farbton|Sättigung|Wert|Farbe|Deckkraft|Füllen|Löschen',pt:'Matiz|Saturação|Valor|Cor|Opacidade|Preencher|Excluir',
  vi:'Sắc độ|Bão hòa|Giá trị|Màu|Độ đục|Tô|Xóa',th:'เฉดสี|ความอิ่มตัว|ค่า|สี|ความทึบ|เติมสี|ลบ',id:'Rona|Saturasi|Nilai|Warna|Opasitas|Isi|Hapus'
};
for(const lang of Object.keys(details) as (keyof typeof labels)[]){
  const values=details[lang].split('|');
  ['hue','saturation','value','color','opacity','fill','remove'].forEach((key,i)=>{labels[lang][key]=values[i];});
}
export function localeOf(value:string):keyof typeof labels{
  const tag=value.toLowerCase().replaceAll('_','-');
  if(/^zh(-|$)/.test(tag))return /-(hant|tw|hk|mo)\b/.test(tag)?'zh-Hant':'zh-Hans';
  const base=tag.split('-')[0];
  return Object.hasOwn(labels,base)?base as keyof typeof labels:'en';
}
export function locale(){return localeOf(document.documentElement.lang||navigator.language);}
export function t(){return labels[locale()];}
