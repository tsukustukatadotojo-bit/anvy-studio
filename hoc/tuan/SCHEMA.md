# Bài soạn theo tuần cho Phòng học

Mỗi tuần một tệp `hoc/tuan/<ngày Thứ 2>.json` (ví dụ `2026-12-07.json`). Phòng học tải mọi tuần có trong `hoc/tuan/index.json` và hiện bài của từng ngày ở trang **Bài hôm nay** (`#/ngay/<ngày>`). Ngày nào chưa có bài soạn thì Phòng học tự sinh bài từ kho có sẵn.

Trước khi soạn, chạy `node hoc/tools/plan-week.mjs <ngày Thứ 2>` để xem lịch tuần (bài HSK, phạm vi chữ được dùng, bài tiếng Hàn, phần TOEIC và độ khó). Soạn xong, chạy `node hoc/tools/check-week.mjs hoc/tuan/<ngày Thứ 2>.json` và sửa cho tới khi báo `OK`.

## Cấu trúc

```json
{
  "week": "2026-12-07",
  "made": "2026-12-07T05:20:00+07:00",
  "plan": "Ghi chú giáo án nội bộ (không hiện cho học viên): mục tiêu tuần, cách chia thời gian, điểm cần ôn lại.",
  "days": {
    "2026-12-07": {
      "zh": { ...một buổi... },
      "ko": { ...một buổi... },
      "en": { ...một buổi... }
    }
  },
  "test": { "zh": [ ...bài tập... ], "ko": [ ... ], "en": [ ... ] }
}
```

Có các ngày Thứ 2–Thứ 7 của tuần đó (bỏ ngày nghỉ). Mỗi ngày chỉ soạn **những thứ tiếng mà lộ trình xếp cho ngày đó** (xem `order` trong `plan-week.mjs`), và soạn đủ khối lượng theo số phút `min` của từng buổi (buổi 120′ nhiều gấp đôi buổi 60′). `test` là đề cuối tuần, làm tối Thứ 7 cùng với các buổi của Thứ 7 (cũng được trộn vào trang Đề luyện).

### Lộ trình 2027 (`hoc/lo-trinh.js`)

Sinh bằng `node hoc/tools/build-lo-trinh.mjs` (đừng sửa tay tệp `lo-trinh.js`). Lịch thật: làm Thứ 2–Thứ 7 7:00–17:30, học 19:00–22:00 (Thứ 7 19:00–21:00), Chủ nhật nghỉ.

- Tới 3/7/2027: T2 Trung 120′ + Hàn 60′ · T3 Hàn 120′ + Anh 60′ · T4 Trung 120′ + Hàn 60′ · T5 Hàn 120′ + Anh 60′ · T6 Anh 60′ + Trung 60′ + Hàn 60′ · T7 đề cuối tuần (tháng 4–6 cách tuần một đề TOEIC đầy đủ 120′).
- Từ 5/7/2027: T2 Hàn 120′ + Trung 60′ · T3 Hàn 180′ · T4 Trung 120′ + Hàn 60′ · T5 Hàn 180′ · T6 Hàn 120′ + Anh 60′ (IELTS 6.5) · T7 đề cuối tuần (từ 8/2027 cách tuần một đề TOPIK II có giờ).
- Tiếng Hàn tính theo **suất 60′**: `ko.parts` = danh sách `[bài, suất]` của buổi đó. Sơ cấp 1: 3 suất/bài · Sơ cấp 2: 4 · Trung cấp 3: 8 · Trung cấp 4: 10.
- Mục tiêu, mốc thi và luật kỷ luật nằm trong `window.HOC_PLAN` (hiện ở trang Lộ trình).
- Tiếng Anh, giá trị `part` mới: `listen` (nghe Part 1–4: dùng `say` + `sayLang: "en"` cho câu hỏi – đáp và hội thoại ngắn), `full` (đề đầy đủ có giờ), `ielts` (đọc học thuật + từ vựng + viết lại đoạn mức IELTS 6.5).

### Một buổi

| Trường | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `title` | chuỗi | Tên buổi, ngắn |
| `goal` | chuỗi | Sau buổi này làm được gì |
| `steps` | `[["Tên bước", số phút], ...]` | Các bước trong buổi, tổng bằng thời lượng của buổi |
| `intro` | chuỗi | Phần giảng: giải thích đào sâu (chiết tự, bản chất ngữ pháp, so sánh với tiếng Việt, bẫy đề). Xuống dòng bằng `\n` |
| `video` | chuỗi (tuỳ chọn) | Link video có thật (chỉ link đã kiểm tra) |
| `vocab` | `[{ "w", "p", "m", "hv", "h", "ex", "note" }]` | Từ mới. `w` từ; `p` pinyin (Trung) hoặc phát âm thực tế `[...]` khi khác chữ viết (Hàn); `m` nghĩa tiếng Việt; `hv` âm Hán-Việt; `h` Hán tự của từ gốc Hán (Hàn); `ex` câu ví dụ (Anh); `note` mẹo nhớ |
| `grammar` | `[{ "t", "vi", "ex": [["câu", "pinyin hoặc ''", "nghĩa"]] }]` | Ngữ pháp, mẫu câu |
| `write` | `["你", "好"]` hoặc `["ㄱ", "ㅏ"]` | Chữ cần tập viết (Trung: chữ Hán; Hàn: chữ cái Hangul) |
| `ex` | mảng bài tập | Xem bên dưới |

### Bài tập (`ex`, `test`)

| Dạng | Mẫu |
| --- | --- |
| Trắc nghiệm | `{ "t": "mcq", "q": "…", "o": ["A", "B", "C", "D"], "a": 2, "why": "giải thích" }` |
| Đúng / sai | `{ "t": "tf", "q": "…", "a": true, "why": "…" }` |
| Điền | `{ "t": "fill", "q": "我＿＿李文。", "a": ["叫"], "why": "…" }` — chấm khớp chính xác (bỏ dấu câu, khoảng trắng) |
| Xếp câu | `{ "t": "order", "q": "Sắp xếp thành câu", "toks": ["你", "叫", "什么", "名字"], "a": "你叫什么名字", "vi": "Bạn tên là gì?" }` — `toks` để đúng thứ tự, Phòng học tự xáo |
| Dịch tự do | `{ "t": "tr", "q": "câu tiếng Việt", "a": "đáp án tham khảo", "lang": "zh" }` — học viên tự so hoặc gửi Claude chấm |
| Viết lại | `{ "t": "rw", "k": "vi2x", "q": "câu tiếng Việt", "a": ["đáp án 1", "cách viết khác"], "to": "zh", "h": "yêu cầu / gợi ý" }` — `k`: `vi2x` (Việt → ngoại ngữ), `x2vi` (ngoại ngữ → Việt, `to: "vi"`), `tf` (biến đổi câu trong cùng ngôn ngữ: phủ định, bị động, nối câu, đổi đuôi lịch sự…), `para` (viết lại cả đoạn), `word` (nhìn nghĩa viết từ). Máy chấm theo độ khớp với các đáp án, nên ghi đủ các cách viết đúng phổ biến |
| Đọc hiểu | `{ "t": "read", "title": "…", "text": "…", "vi": "bản dịch", "qs": [ mcq / tf ] }` hoặc có dịch từng câu: `{ "t": "read", "title": "…", "lv": 2, "sents": [["câu gốc", "dịch"]], "gloss": [["từ", "phiên âm", "nghĩa"]], "qs": [...] }` — bài có `sents` hiện thêm ở mục Luyện tập → Bài đọc. Bài đọc mở rộng vượt phạm vi chữ HSK1 thì thêm `"ext": true` (luôn kèm bảng từ và dịch) |

Thêm `"say": "câu cần đọc"` vào mcq/tf để có nút nghe (bài nghe); thêm `"sayLang": "ko"` hoặc `"en"` nếu không phải tiếng Trung. Với Part 6, đánh dấu chỗ trống trong `text` bằng `[1]` `[2]`… và mỗi câu hỏi tương ứng một chỗ trống.

## Quy tắc nội dung

- Tiếng Trung: trong `ex` và `test`, chữ Hán đứng một mình — **không viết pinyin cạnh chữ Hán** trong câu hỏi và bài đọc (pinyin chỉ được có trong `vocab`, `grammar` và phần `why`). Giai đoạn HSK1 chỉ dùng chữ của các bài đã học tới hôm đó (công cụ kiểm tra sẽ báo chữ vượt bài).
- Giải thích (`why`, `intro`) bằng tiếng Việt, đúng thứ tự [Đúng/Sai] → bản chất → câu chuẩn.
- TOEIC: soạn câu mới theo đúng định dạng đề, không chép nguyên văn đề của ETS hay sách có bản quyền.
- Mỗi buổi phải có bài viết lại (`rw`): câu Việt → ngoại ngữ, ngoại ngữ → Việt, biến đổi câu, và ít nhất một đoạn (`para`) mỗi 2 buổi.
- Bài đọc tăng dần độ khó và độ dài theo tuần; tiếng Anh dùng bài dài (350–600 từ) nhiều từ mới. Chủ đề: đời sống, xã hội, con người, nghệ thuật, công việc (hợp đồng, mua sắm, dự án điện) và tin tức/văn hoá của Trung Quốc, Hàn Quốc, Anh/Mỹ.
- Không có phần nói (speaking).
