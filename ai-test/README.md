# Thử AI vẽ sơ đồ

Chấm xem một AI viết code Pluvaelia đúng đến đâu: 31 yêu cầu tiếng Việt (18 vẽ mới, 13 sửa sơ đồ có
sẵn). Engine đọc lại mọi câu trả lời; code sai thì gửi lỗi cho AI sửa, tối đa hai lần. **Chưa lần nào
chạy với AI thật**, nên chưa biết chất lượng và chi phí thật.

```sh
cd ai-test
npm install
npm run build
npm run check                      # không gọi AI, không cần key
node dist/thu-ai.mjs               # Gemini 3.5 Flash-Lite, cần GEMINI_API_KEY
node dist/thu-ai.mjs --model claude-haiku-5-5   # cần ANTHROPIC_API_KEY, tốn tiền
```

Kết quả nằm ở `ket-qua/<model>.html`. Đặt key trong biến môi trường của máy, không ghi vào file nào
trong repo.

## Đang ở đâu

- Đăng nhập và lưu sơ đồ đã nằm ở `main`, xem `packages/pluvaelia-account/README.md`.
- Bản thiết kế khung chat: https://claude.ai/artifact/6FBZEPdmc5YB4gs4gyNTcF (cần đăng nhập Claude).
- Chưa làm: khung chat trong Studio, hàm trên máy chủ gọi AI, lưu đoạn chat theo từng sơ đồ.

## Đã chọn

- Dùng Gemini 3.5 Flash-Lite miễn phí trước. Bản miễn phí của Google được dùng nội dung gửi lên để cải
  thiện sản phẩm, nên giao diện phải nói rõ điều đó. Claude Haiku 5.5 là phương án trả phí.
- Chỉ người đã đăng nhập mới dùng AI. Đề xuất: 10 lượt mỗi người mỗi ngày, cả trang khoảng 200 lượt.
- Key AI chỉ nằm trên máy chủ. AI trả lời một câu ngắn và một khối code; engine kiểm tra trước khi vẽ.
- Không huấn luyện riêng: gửi kèm `demos/skill/download/pluvaelia-prompt.md`, chấm bằng công cụ này rồi
  sửa hướng dẫn ở chỗ AI hay sai.
