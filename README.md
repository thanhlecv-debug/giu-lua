# Giữ Lửa – Hành trình sinh tồn

Trò chơi sinh tồn nhẹ nhàng chạy ngay trên trình duyệt, chơi được trên điện thoại và máy tính. Toàn bộ game nằm trong một tệp `index.html`, không cần cài đặt.

## Cách mở
- Chơi online: https://thanhlecv-debug.github.io/giu-lua/ (khi GitHub Pages đã bật).
- Hoặc tải `index.html` về rồi mở bằng Chrome, Safari hoặc Edge.
- Trên điện thoại nên xoay ngang để có màn hình rộng hơn.

## Mục tiêu
Sống sót đủ số ngày của vùng đã chọn (7 ngày ở Cấp 1). Thắng bản 7 ngày ở vùng nào thì vùng đó mở **Cấp độ 2**: 30 ngày, bản đồ rộng hơn, đổi mùa và có trùm vào đêm 10, 20, 30. Tám vùng đều chọn được ngay từ đầu, mỗi vùng có số sao độ khó và nét riêng.

## Năm chỉ số cần giữ
- ❤️ **Máu**: hết là thua.
- 🍗 **Đói** và 💧 **Khát**: thấp thì hồi sức chậm, cạn thì mất máu.
- ⚡ **Thể lực**: tốn khi đi, chặt, đào, đánh, né. Hết thì đi chậm và không làm việc nặng. Nghỉ, ngồi gần lửa, ăn hoặc ngủ để hồi.
- 🌡️ **Thân nhiệt**: tụt khi ở ngoài lúc đêm, mưa, bão. Lửa, lều, nhà và áo da giữ ấm.

## Ngủ ở đâu
- Ngoài trời: chỉ hồi nửa thể lực, lạnh nhanh, dễ bị sói đánh lén.
- ⛺ Lều: hồi đủ, che mưa, cất 10 ô đồ.
- 🏠 Nhà gỗ, nhà gạch: ấm cả đêm, cửa chặn sói, đặt thêm bếp và kho thóc.

## Công cụ và tài nguyên
- ⛏️ Cuốc mới đào được đá. 🪓 Rìu chặt nhanh, đỡ mệt. 🎣 Cần câu bắt cá. 🧴 Bình tre mang nước. 🫙 Bộ lọc nước cho uống nước hồ an toàn. Công cụ dùng mãi sẽ gãy.
- 🧵 Sợi tuốt ở bụi cây, 🟫 da có được khi săn thú: dùng làm cuốc, túi, áo ấm, lều.
- 🥩 Thịt, cá sống phải nướng bên lửa mới ăn được. Nước hồ nên đun sôi.

## Cất đồ
Túi có 8 ô, mỗi ô 20 món (túi da: 12 ô). Đầy thì đồ rơi xuống đất. Rương gỗ cất 16 ô, kho thóc giữ đồ ăn không hỏng. Đồ ăn để trong túi hỏng sau 2 đến 3 ngày; nướng để được 5 ngày, hun khói thì không hỏng.

## Điều khiển
- Điện thoại: cần gạt bên trái để đi, các nút bên phải: Làm việc, Ăn, Né, Làm (chế tạo), Ngủ, Túi.
- Bàn phím: WASD hoặc mũi tên để đi, `E` làm việc, `Q` ăn, `Space` né, `C` chế tạo, `Z` ngủ, `B` túi đồ.

## Chế độ bé
Chỉ hiện đói và thể lực, túi không giới hạn, đồ ăn không hỏng, không thua.

## Chơi chung (2–4 người)
- Người tạo bấm **🏠 Tạo phòng**, rồi bấm **📤 Gửi link mời bạn** để gửi link có sẵn mã phòng qua Zalo, Messenger. Bạn bè mở link, chọn nhân vật, bấm **🔑 Nhập mã phòng**. Cũng có thể đọc mã 5 số cho nhau.
- Vùng và cấp độ do chủ phòng chọn. Chơi chung được cả Cấp độ 2 nếu chủ phòng đã mở Cấp 2 ở vùng đó.
- Lều, rương, kho thóc dựng ra là kho chung của cả phòng. Mỗi người có thể lực, thân nhiệt, túi đồ riêng. Ai cũng đánh được sói và trùm; hạ trùm thì cả phòng nhận Than Hồng và trang bị.
- Phòng chơi đi qua máy chủ trung gian công khai, nên cần Internet. Không gửi thông tin cá nhân nào ngoài tên bạn tự đặt.

## Phụ kiện
Chọn khăn, nón, kính, lông chim… dưới phần chọn nhân vật để bạn bè nhận ra bạn trong phòng chơi và trên bảng xếp hạng.

## Bảng xếp hạng ngày và tuần
- Hết mỗi ván, game gửi điểm cao nhất của bạn (tên tự đặt, nhân vật, phụ kiện, vùng, số ngày, điểm). Chế độ bé không tính điểm.
- GitHub Action trong kho (`.github/workflows/leaderboard.yml`) chạy khoảng 30 phút một lần, gộp điểm vào `leaderboard.json`. Bảng **Hôm nay** làm mới lúc 0 giờ, bảng **Tuần này** làm mới sáng thứ Hai, theo giờ Việt Nam.
- Bảng chỉ để vui: máy chủ trung gian không có đăng nhập nên ai rành kỹ thuật vẫn có thể gửi điểm giả. Script chỉ loại các điểm vượt mức có thể đạt được.

