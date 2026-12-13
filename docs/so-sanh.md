# So sánh Giữ Lửa với các game sinh tồn phổ biến

Mục đích: học **cơ chế và cách thiết kế chung** (nhịp chơi, cách dạy người mới, chơi chung, lý do quay lại). Giữ Lửa không sao chép tên, nhân vật, hình ảnh, âm nhạc hay màn chơi của game nào. Nhận xét dưới đây là đánh giá thiết kế của nhóm làm game, không phải số liệu chính thức.

## Bảng so sánh nhanh

| Khía cạnh | Các game sinh tồn lớn làm tốt (cơ chế chung) | Giữ Lửa trước vòng 9 | Giữ Lửa sau vòng 9 |
|---|---|---|---|
| Vòng lặp cốt lõi | Thu thập → chế tạo → xây → sống qua đêm; mỗi đêm khó hơn | Có đủ vòng lặp, nhưng có nhà + lửa thì đêm gần như an toàn | Sói tăng theo ngày, có bầy nhỏ, có sói lang thang ban ngày ở vùng xa trại |
| Nhịp ngày đêm | Báo hiệu rõ trước khi tối (ánh sáng đổi màu, âm thanh) | Trời tối dần, ít cảnh báo | Báo trước 18 giây: tiếng tù và, viền cam, đồng hồ đếm ngược, mũi tên chỉ về lửa/lều; mặt trời–mặt trăng trên HUD, sao, vệt nắng, bóng đổ theo giờ |
| Dạy người mới | Dạy dần bằng mục tiêu nhỏ, không đọc nhiều chữ | Có hướng dẫn và nhiệm vụ, chữ còn nhiều | Giữ như cũ; chế độ không cần biết chữ làm ở đợt 2 |
| Mục tiêu ngắn hạn | Mỗi phiên chơi có mục tiêu rõ (sống đến ngày N, đánh trùm) | 7 ngày, mục tiêu riêng từng vùng | Thêm thưởng điểm khi hoàn thành mục tiêu vùng; xếp loại S cần làm mục tiêu |
| Lý do quay lại mỗi ngày | Thử thách ngày, chuỗi ngày, phần thưởng sưu tầm | Bảng xếp hạng ngày/tuần | Thử thách hôm nay (cùng bản đồ cho mọi người), quà chuỗi 7 ngày, 18 huy hiệu, phụ kiện mở khoá, rương bí ẩn |
| Tiến trình dài hạn | Cấp nhân vật, mở khoá dần | Cấp, điểm nâng cấp, trang bị huyền thoại | Thêm huy hiệu, bộ sưu tập, cấp hiện trên bảng xếp hạng |
| Chơi chung | Vào phòng nhanh, chia vai, giao tiếp đơn giản | Phòng 4 người, chat, giọng nói, chuyển chủ phòng | Thêm khen "đồng đội tốt nhất" sau ván |
| Cộng đồng | Bảng xếp hạng, chia sẻ thành tích | Bảng ngày/tuần, cập nhật 30 phút | Điểm hiện ngay (đọc trực tiếp), gộp 5 phút, thả tim, chấm sao và nhận xét có lọc link/từ tục |
| Cảm giác đánh | Phản hồi mạnh khi trúng đòn (rung, số sát thương, vệt chém) | Rung nhẹ, số nhỏ | Vệt chém, vòng va chạm, số sát thương nảy to |
| Âm nhạc | Nhạc đổi theo vùng và tình huống | Một vòng nhạc ngắn lặp lại | Nhạc tổng hợp theo vùng, ngày/đêm/nguy hiểm/trùm, chuyển mượt, chỉnh âm lượng riêng |
| Quy mô nội dung | Nhiều loài, nhiều vùng, bản đồ đa dạng | 8 vùng, nhân vật tự vẽ bằng mã | Vẽ lại nhân vật, thú, bản đồ nhiều mốc làm ở đợt 2 |

## Giữ Lửa còn thiếu gì (và lý do)

- **Đồ hoạ nhân vật và thú** còn đơn giản so với game thương mại: đang làm ở đợt 2 (2D chất lượng cao, nhiều khung hoạt hình).
- **Bản đồ** còn ít điểm mốc: đợt 2 thêm cây cổ thụ, thác, tháp canh, xác thuyền, tàn tích và vật trang trí theo vùng.
- **Chế độ cho trẻ chưa biết chữ** và **bản tiếng Anh**: đợt 2.
- **Chơi chung xa nhau** dựa vào máy chủ MQTT công cộng miễn phí, nên không đảm bảo ổn định như máy chủ riêng.
- Không có mua bán, quảng cáo hay tài khoản trực tuyến: đây là lựa chọn có chủ ý để game an toàn cho trẻ em.

## Những điểm đã áp dụng ngay ở vòng 9

1. Đêm có áp lực thật nhưng có báo trước, để người chơi có thời gian chuẩn bị.
2. Mỗi ngày có một lý do quay lại (thử thách chung, quà chuỗi ngày).
3. Thành tích được nhìn thấy (huy hiệu, phụ kiện mở khoá, cấp trên bảng xếp hạng).
4. Tương tác xã hội tích cực và an toàn (tim, khen, chấm sao; không có chat với người lạ ngoài phòng chơi).
