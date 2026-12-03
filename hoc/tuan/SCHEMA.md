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

Chỉ có các ngày Thứ 2–Thứ 6 của tuần đó (bỏ ngày nghỉ Tết). `test` là đề cuối tuần (làm tối Thứ 6, cũng được trộn vào trang Đề luyện).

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
