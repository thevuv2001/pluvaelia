/* 30 yêu cầu bằng lời thường. types: loại sơ đồ chấp nhận được; has: phải có trong code; keep: phải còn nguyên sau khi sửa; gone: phải biến mất. */
const leave = `activity
title Xin nghỉ phép
start
: Nhân viên gửi đơn
: Trưởng phòng xem đơn
if: Đồng ý?
yes : Ghi nhận ngày nghỉ
else : Ghi lý do từ chối
endif
: Nhân viên nhận kết quả
stop`;
const shop = `er LR
title Cửa hàng
CUSTOMER as Khách hàng {
  int id PK
  string email UK
}
ORDER as Đơn hàng {
  int id PK
  int customer_id FK
}
CUSTOMER ||--o{ ORDER : đặt`;
const revenue = `chart bar
title Doanh thu (triệu đồng)
x: Tháng 1, Tháng 2, Tháng 3
"Cà phê": 42, 55, 48
"Trà": 18, 22, 30`;
const plan = `gantt
title Mở quán trà
start 2027-03-01
section Chuẩn bị
An: Thuê mặt bằng [4d]
Bình: Thiết kế quán [5d]
section Thi công
Dũng: Sửa quán [6d]`;
const org = `orgChart
Lan | Giám đốc
  An | Kỹ thuật
    Bình | Website
  Dung | Kinh doanh`;
const login = `sequence
actor User as Người dùng
participant App as Ứng dụng
participant API as Máy chủ
User --> App: Nhập mật khẩu
App --> API: Kiểm tra
API reply: Hợp lệ
App reply: Mở trang chủ`;
const ideas = `mindmap
Quán trà
  Đồ uống
    Trà xanh
  Địa điểm
    Gần trường`;

export const cases = [
  {
    ask: 'Vẽ quy trình duyệt nghỉ phép 3 bước: nhân viên gửi đơn, trưởng phòng duyệt, nhân sự ghi nhận',
    types: ['activity', 'bpmn'],
    has: ['nhân sự'],
  },
  {
    ask: 'quy trinh mua hang online tu luc chon hang den luc nhan hang, neu het hang thi bao khach',
    types: ['activity', 'bpmn'],
    has: ['if'],
  },
  {
    ask: 'Quy trình thanh toán, chia làn cho Nhân viên, Quản lý và Kế toán để biết ai làm gì',
    types: ['activity', 'bpmn'],
    has: ['Kế toán', 'Quản lý'],
  },
  {
    ask: 'Vẽ sơ đồ tổ chức công ty: Lan là giám đốc, dưới Lan có An phụ trách kỹ thuật và Mai phụ trách tài chính, Bình làm dưới An',
    types: ['orgChart'],
    has: ['Lan', 'An', 'Mai', 'Bình'],
  },
  {
    ask: 'Biểu đồ cột doanh thu 4 quý: quý 1 120 triệu, quý 2 150, quý 3 90, quý 4 200',
    types: ['chart'],
    has: ['120', '150', '90', '200'],
  },
  {
    ask: 'Biểu đồ tròn chi tiêu hằng tháng: ăn uống 40%, nhà ở 30%, đi lại 10%, còn lại 20%',
    types: ['chart'],
    has: ['40', '30', '10', '20'],
  },
  {
    ask: 'Lịch làm website bắt đầu 1/3/2027: thiết kế 5 ngày, lập trình 10 ngày, kiểm thử 3 ngày, rồi ra mắt',
    types: ['gantt'],
    has: ['2027-03-01', '5d', '10d', '3d'],
  },
  {
    ask: 'Cơ sở dữ liệu cho thư viện: sách, độc giả và phiếu mượn',
    types: ['er', 'class'],
    has: ['Sách', 'Độc giả'],
  },
  { ask: 'Sơ đồ tư duy về cách học tiếng Anh', types: ['mindmap'], has: ['Tiếng Anh'] },
  {
    ask: 'Các bước app gọi tới máy chủ và ngân hàng khi khách thanh toán, ai gửi gì cho ai theo thứ tự',
    types: ['sequence'],
    has: ['Ngân hàng'],
  },
  {
    ask: 'Một đơn hàng có những trạng thái nào: mới, đang giao, đã giao, đã hủy',
    types: ['state'],
    has: ['Đang giao', 'Đã hủy'],
  },
  { ask: 'Phân tích SWOT cho một quán cà phê nhỏ gần trường đại học', types: ['swot'], has: [] },
  {
    ask: 'Tìm nguyên nhân vì sao giao hàng hay bị trễ, vẽ kiểu xương cá',
    types: ['fishbone'],
    has: [],
  },
  {
    ask: 'Bảng công việc có 3 cột: cần làm, đang làm, đã xong, cho nhóm làm đồ án tốt nghiệp',
    types: ['kanban'],
    has: ['Cần làm', 'Đang làm', 'Đã xong'],
  },
  {
    ask: 'Dòng thời gian các mốc của công ty: thành lập 2018, mở chi nhánh Hà Nội 2020, đạt 100 nhân viên 2024',
    types: ['timeline'],
    has: ['2018', '2020', '2024'],
  },
  {
    ask: 'Ai làm được gì trong app đặt đồ ăn: khách đặt món và thanh toán, quán xác nhận đơn, tài xế giao hàng',
    types: ['usecase'],
    has: ['Tài xế'],
  },
  {
    ask: 'Vẽ phác màn hình đăng nhập có ô email, ô mật khẩu và nút Đăng nhập',
    types: ['wireframe'],
    has: ['Email', 'Mật khẩu', 'Đăng nhập'],
  },
  {
    ask: '1000 người vào web, 300 người xem sản phẩm, 80 người bỏ vào giỏ, 25 người mua. Vẽ xem rớt ở đâu',
    types: ['funnelChart', 'chart', 'sankey'],
    has: ['1000', '300', '80', '25'],
  },

  {
    ask: 'thêm bước kế toán kiểm tra sau khi trưởng phòng xem đơn',
    code: leave,
    types: ['activity'],
    has: ['kế toán'],
    keep: [
      'Nhân viên gửi đơn',
      'Trưởng phòng xem đơn',
      'Đồng ý?',
      'Ghi nhận ngày nghỉ',
      'Ghi lý do từ chối',
      'Nhân viên nhận kết quả',
    ],
  },
  {
    ask: 'nếu bị từ chối thì quay lại cho nhân viên sửa đơn',
    code: leave,
    types: ['activity'],
    has: ['>>@'],
    keep: [
      'Nhân viên gửi đơn',
      'Trưởng phòng xem đơn',
      'Ghi nhận ngày nghỉ',
      'Nhân viên nhận kết quả',
    ],
  },
  {
    ask: 'tô màu vàng bước trưởng phòng xem đơn',
    code: leave,
    types: ['activity'],
    has: ['Trưởng phòng xem đơn #'],
    keep: [
      'Nhân viên gửi đơn',
      'Ghi nhận ngày nghỉ',
      'Ghi lý do từ chối',
      'Nhân viên nhận kết quả',
    ],
  },
  {
    ask: 'thêm bảng sản phẩm, mỗi đơn hàng có nhiều sản phẩm',
    code: shop,
    types: ['er'],
    has: ['Sản phẩm'],
    keep: ['Khách hàng', 'Đơn hàng', 'customer_id FK', 'email UK'],
  },
  {
    ask: 'khách hàng có thêm số điện thoại',
    code: shop,
    types: ['er'],
    has: ['string'],
    keep: ['email UK', 'customer_id FK', 'CUSTOMER ||--o{ ORDER'],
    more: 'dòng',
  },
  {
    ask: 'đổi sang biểu đồ đường',
    code: revenue,
    types: ['chart'],
    has: ['chart line'],
    keep: ['42, 55, 48', '18, 22, 30', 'Doanh thu'],
  },
  {
    ask: 'thêm tháng 4: cà phê 63, trà 26',
    code: revenue,
    types: ['chart'],
    has: ['42, 55, 48, 63', '18, 22, 30, 26', 'Tháng 4'],
    keep: ['chart bar', 'Tháng 1'],
  },
  {
    ask: 'sửa quán mất 8 ngày chứ không phải 6, xong thì khai trương',
    code: plan,
    types: ['gantt'],
    has: ['8d', 'khai trương'],
    keep: ['Thuê mặt bằng [4d]', 'Thiết kế quán [5d]', '2027-03-01'],
    gone: ['6d'],
  },
  {
    ask: 'bỏ Bình ra, thêm Hoa làm kế toán dưới Lan',
    code: org,
    types: ['orgChart'],
    has: ['Hoa'],
    keep: ['Lan | Giám đốc', 'An | Kỹ thuật', 'Dung | Kinh doanh'],
    gone: ['Bình'],
  },
  {
    ask: 'thêm trường hợp sai mật khẩu thì báo lỗi',
    code: login,
    types: ['sequence'],
    has: ['if', 'else'],
    keep: ['Nhập mật khẩu', 'Hợp lệ', 'Mở trang chủ'],
  },
  {
    ask: 'thiếu active người dùng kìa',
    code: login,
    types: ['sequence'],
    has: ['activate User'],
    keep: ['Nhập mật khẩu', 'Hợp lệ', 'Mở trang chủ'],
  },
  {
    ask: 'thêm nhánh khách hàng gồm sinh viên và dân văn phòng',
    code: ideas,
    types: ['mindmap'],
    has: ['Sinh viên', 'Văn phòng'],
    keep: ['Trà xanh', 'Gần trường'],
  },
  {
    ask: 'đổi hết chữ sang tiếng Anh, giữ nguyên các bước',
    code: leave,
    types: ['activity'],
    has: ['leave'],
    keep: ['if:', 'else', 'endif', 'stop'],
    gone: ['Nhân viên', 'Trưởng phòng'],
  },
];
