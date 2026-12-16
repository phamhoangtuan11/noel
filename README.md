# Món quà Giáng sinh 🎄

Trang web tặng quà Giáng sinh chạy hoàn toàn bằng HTML/CSS/JS thuần, không cần build.

Luồng: **khóa mật mã → cảnh Noel hiện dần bằng hạt sáng → lá thư → cảnh tan thành bụi → cây thông hạt sáng màu xanh với ảnh bay quanh → (nút 🎄) quay về cảnh Noel.**

## Chạy thử
Mở thư mục bằng VS Code → chuột phải `index.html` → **Open with Live Server**.
(Hoặc mở qua Laragon: `http://localhost/noenl/`.) Cần chạy qua server, không mở trực tiếp bằng `file://`.

## Thay nội dung — `js/config.js`
| Muốn đổi | Sửa |
|---|---|
| Mật mã, dòng gợi ý | `passcode`, `hint` |
| Tiêu đề màn khóa, ảnh polaroid | `lockTitle`, `lockPhoto` |
| Lá thư | `letterTitle`, `letterParagraphs`, `letterSign`, `openGiftLabel` |
| Nhạc | `assets/music.mp3`: bản nhạc Noel không lời, giai điệu tự sáng tác, lặp liền mạch (~65 giây). Muốn đổi thì thay file này (hoặc sửa `music`) |
| Nút bật/tắt nhạc | `showMusicButton: true` |
| Tự highlight ảnh | `autoHighlightEvery: 5` (giây), `0` = chỉ khi bấm |

**Ảnh & video:** đặt trong thư mục `img/`, rồi khai báo đường dẫn trong `photos` (ảnh) và `videos` (video) của `config.js`. `lockPhoto` là ảnh polaroid ở màn khóa.
Video hiện trong vòng ảnh quanh cây như một ô ảnh động (không tiếng, có biểu tượng ▶). Bấm vào thì video phóng to ra giữa và phát có tiếng (nhạc nền nhỏ lại); bấm lần nữa thì video thu về.
Thiếu ảnh nào thì bỏ qua ảnh đó; không có ảnh nào thì vòng ảnh dùng ô gradient thay thế.

## Chỉnh hình ảnh — `js/visual-spec.js`
Mọi thông số hình ảnh nằm ở đây:
- `palette`: toàn bộ màu (nền, hạt, thư, nút…).
- `layout`: tọa độ từng vật thể trên sân khấu ảo 1600×1000 (mặt tuyết ở `v = 852`).
- `particles`: số hạt (desktop / mobile / giảm chuyển động), tỉ lệ chia hạt cho từng vật, kích thước, nhấp nháy, vật lý bụi.
- `timeline`: mốc thời gian của mọi hiệu ứng (mở khóa, hiện dần, thư, tan bụi, quay về).
- `sphere`: kích thước, tốc độ quay, highlight, kéo xoay.
  - `sphere.orbit`: số ảnh, số vòng xoắn, khoảng cách ảnh tới cây.
  - `sphere.tree`: số hạt, màu cây (`colors`), ruy-băng, trái tim, hộp quà, vòng bụi.
- `ui`: kích thước thẻ khóa, lá thư, nút tròn đáy.

## Chế độ debug — thêm `?debug=1` vào URL
- Góc trên-trái: FPS, số hạt, trạng thái, thời gian trong trạng thái; thanh trượt tua cho cảnh hiện dần và cảnh tan bụi.
- `1`–`7`: nhảy tới `LOCK / XMAS_DRAW / XMAS_IDLE / LETTER / EXPLODE / SPHERE / BACK`.
- `S` tua chậm 0.25× · `Space` tạm dừng · `→` tiến 1 frame khi đang dừng · `G` lưới sân khấu + điểm đích của hạt · `Enter` bỏ qua mật mã.
- Ở chế độ debug, phím số dùng để nhảy cảnh nên không gõ mật mã bằng bàn phím được — bấm trên bàn phím ảo hoặc nhấn `Enter`.

## Cấu trúc
```
index.html, css/style.css
js/config.js       nội dung
js/visual-spec.js  thông số hình ảnh
js/utils.js        easing, màu, RNG có seed, sân khấu ảo, sprite
js/background.js   nền khóa / Noel / vũ trụ, bokeh, tuyết, mặt tuyết, sao
js/lock.js         màn khóa
js/shapes.js       hình học từng vật + lấy mẫu điểm
js/particles.js    engine hạt
js/scene-xmas.js   glow, khói, xe tuần lộc, sao băng
js/letter.js       lá thư
js/transition.js   tan bụi ↔ cây ảnh
js/sphere.js       cây thông hạt sáng + ảnh bay quanh
js/audio.js        nhạc nền
js/debug.js        ?debug=1
js/main.js         máy trạng thái + vòng lặp
```
