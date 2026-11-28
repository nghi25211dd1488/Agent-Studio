import type {
  ActionMapping,
  Job,
  ResourceItem,
  RoleKey,
  SeatConfig,
} from '../types/studio';

export const SEATS: SeatConfig[] = [
  {
    roleKey: 'bien-kich',
    name: 'Biên kịch — Sol',
    shortTitle: 'Biên kịch',
    agentName: 'Sol',
    model: 'xc/gpt-6.1-sol (xhigh) qua Codex',
    portraitUrl: '/src/assets/images/portrait_sol_scriptwriter_1795871362262.jpg',
  },
  {
    roleKey: 'nghien-cuu',
    name: 'Nghiên cứu — Hydro',
    shortTitle: 'Nghiên cứu',
    agentName: 'Hydro',
    model: 'Gemini (Hydrogen) qua Gemini CLI',
    portraitUrl: '/src/assets/images/portrait_hydro_researcher_1795871363202.jpg',
  },
  {
    roleKey: 'san-xuat',
    name: 'Sản xuất — Anda',
    shortTitle: 'Sản xuất',
    agentName: 'Anda',
    model: 'ElevenLabs, giọng Dũng Anda, model eleven_v4',
    portraitUrl: '/src/assets/images/portrait_anda_producer_1795871364853.jpg',
  },
  {
    roleKey: 'kiem-chung',
    name: 'Kiểm chứng — Muse QA',
    shortTitle: 'Kiểm chứng',
    agentName: 'Muse QA',
    model: 'Muse (điều phối + cổng chất lượng)',
    portraitUrl: '/src/assets/images/portrait_muse_qa_1795871365528.jpg',
  },
  {
    roleKey: 'neon',
    name: 'Neon — ghế dự bị',
    shortTitle: 'Dự bị',
    agentName: 'Neon',
    model: 'Gemini 4 Neon',
    portraitUrl: '/src/assets/images/portrait_neon_standby_1795871366137.jpg',
    standby: true,
    standbyReason: 'Đang chờ kích hoạt (chưa có key billing)',
  },
];

export const SEAT_BY_KEY: Record<RoleKey, SeatConfig> = SEATS.reduce(
  (acc, seat) => {
    acc[seat.roleKey] = seat;
    return acc;
  },
  {} as Record<RoleKey, SeatConfig>
);

export const INITIAL_JOBS: Job[] = [
  {
    id: 'job-1',
    slug: 'tap-2-vi-nguoi-giat-do-o-pompeii',
    title: 'Tập 2 VI — Người giặt đồ ở Pompeii: viết kịch bản 20 chương',
    detail: 'Hoàn tất trọn bộ 20 chương kịch bản tiếng Việt cho tập 2.',
    roleKey: 'bien-kich',
    status: 'done',
    progressDone: 20,
    progressTotal: 20,
    progressLabel: 'chương',
    updatedAt: '2026-11-28T04:15:00Z',
  },
  {
    id: 'job-2',
    slug: 'tap-1-vi-tho-lam-banh-san-xuat',
    title:
      'Tập 1 VI — Thợ làm bánh: đọc giọng E + dựng lại video + nhạc nền → Drive',
    detail:
      'Đọc giọng Dũng Anda bằng model eleven_v4, dựng lại video kèm nhạc nền và tải lên Drive.',
    roleKey: 'san-xuat',
    status: 'running',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-28T05:00:00Z',
  },
  {
    id: 'job-3',
    slug: 'kich-hoat-ghe-neon-billing',
    title: 'Kích hoạt ghế Neon — API key ở project có billing',
    detail:
      'Chờ chủ studio cấp cấu hình billing ở project để mở quota cho ghế dự bị Neon.',
    roleKey: 'neon',
    status: 'waiting_user',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-28T04:40:00Z',
  },
  {
    id: 'job-4',
    slug: 'tap-1-vi-kich-ban-viet-lai-12-chuong',
    title: 'Tập 1 VI: kịch bản viết lại xong — 12 chương, 29.061 ký tự',
    detail: 'Đã hoàn thiện bản viết lại đầy đủ 12 chương với 29.061 ký tự.',
    roleKey: 'bien-kich',
    status: 'done',
    progressDone: 12,
    progressTotal: 12,
    progressLabel: 'chương',
    updatedAt: '2026-11-27T17:30:00Z',
  },
  {
    id: 'job-5',
    slug: 'tap-1-en-drive-boring-history-for-sleep',
    title:
      'Tập 1 EN bản gốc + bản thêm nhạc nền đã lên Drive "Boring History for Sleep"',
    detail:
      'Đã bàn giao đủ cả hai phiên bản tiếng Anh lên thư mục Drive "Boring History for Sleep".',
    roleKey: 'san-xuat',
    status: 'done',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-27T14:20:00Z',
  },
  {
    id: 'job-6',
    slug: 'chot-giong-e-dung-anda-eleven-v4',
    title: 'Chốt giọng E (Dũng Anda) + luật eleven_v4 cho mọi video',
    detail:
      'Khóa quy chuẩn kiểm chứng: tiếng Việt bắt buộc dùng ElevenLabs eleven_v4 và giọng Dũng Anda.',
    roleKey: 'kiem-chung',
    status: 'done',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-26T16:10:00Z',
  },
  {
    id: 'job-7',
    slug: 'gemini-cli-hydrogen-neon-billing',
    title: 'Gemini CLI cài xong; Hydrogen gọi sống 3/3; Neon chờ billing',
    detail:
      'Đã hoàn tất cài đặt Gemini CLI, xác minh Hydrogen hoạt động 3/3 lượt gọi; Neon đang chờ billing.',
    roleKey: 'nghien-cuu',
    status: 'done',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-26T11:45:00Z',
  },
];

export const AI_RESOURCES: ResourceItem[] = [
  {
    id: 'res-experiential',
    name: 'Experiential Labs (GPT-6 Luna, DeepSeek V4.1 Flash)',
    category: 'LLM API',
    quotaStatus: '1.000.000 token/ngày dùng chung, reset 00:00 UTC — chi phí 0.0',
    verificationLabel: 'Đã kiểm chứng sống 28/11',
    verificationState: 'verified',
    expiryOrNote:
      'Gói Free; Clef là API quyết định riêng, không phải chat.',
  },
  {
    id: 'res-exaone',
    name: 'EXAONE — LG (Hàn Quốc), K-EXAONE 2.5',
    category: 'LLM API',
    quotaStatus: 'Hoạt động ổn định; máy chủ đôi lúc quá tải',
    verificationLabel: 'Đã kiểm chứng sống 28/11',
    verificationState: 'expiring',
    expiryOrNote:
      'Key hết hạn ~10/12/2026; chỉ dùng nội bộ (điều khoản cấm thương mại).',
  },
  {
    id: 'res-amd-token-lab',
    name: 'AMD Token Lab',
    category: 'LLM API',
    quotaStatus: '10 điểm API miễn phí',
    verificationLabel: 'Sắp hết hạn',
    verificationState: 'expiring',
    expiryOrNote: 'Hết hạn 10/12/2026.',
  },
  {
    id: 'res-elevenlabs',
    name: 'ElevenLabs (Startup Grant)',
    category: 'Giọng nói & Đa phương tiện',
    quotaStatus:
      '33.010.000 credits + 1.000.000 credits Image & Video',
    verificationLabel: 'Đang dùng sản xuất',
    verificationState: 'verified',
    expiryOrNote: 'Grant kết thúc 26/11/2027.',
  },
  {
    id: 'res-google-flow',
    name: 'Flow (Google)',
    category: 'Video & Nhạc nền',
    quotaStatus: '~25.000 credits (+ Flow Music 10.530 credits)',
    verificationLabel: 'Cần lưu ý mốc Veo',
    verificationState: 'expiring',
    expiryOrNote: 'Veo 3.1 ngừng 05/12/2026.',
  },
  {
    id: 'res-google-ai-ultra',
    name: 'Google AI Ultra + Colab Pro+',
    category: 'Điện toán & Mô hình tạo sinh',
    quotaStatus:
      '500 đơn vị điện toán/tháng; Wan 2.2 & MiniMax H3 đã chạy thật',
    verificationLabel: 'Đã chạy thực tế',
    verificationState: 'verified',
    expiryOrNote: 'Tài khoản ngoquyenhighschool.edu@gmail.com.',
  },
  {
    id: 'res-google-ai-pro',
    name: 'Google AI Pro 5TB × 2 tài khoản',
    category: 'Lưu trữ & Hệ sinh thái',
    quotaStatus: 'Kèm YouTube Premium',
    verificationLabel: 'Giới hạn bậc API',
    verificationState: 'limited',
    expiryOrNote: 'API vẫn bậc Free — không thay được quota API.',
  },
  {
    id: 'res-gemini-api',
    name: 'Gemini API (key tungbipdz@gmail.com)',
    category: 'LLM API',
    quotaStatus: 'Chạy được Gemini 3 Flash / 3.5 Flash / 4 Hydrogen',
    verificationLabel: 'Neon chờ billing',
    verificationState: 'limited',
    expiryOrNote:
      'Neon/Argon/Carbon quota = 0 ở bậc Free — chờ key project có billing.',
  },
  {
    id: 'res-docker-sandbox',
    name: 'Docker Sandbox',
    category: 'Hạ tầng thực thi',
    quotaStatus: '$250 credit',
    verificationLabel: 'Còn hiệu lực dài',
    verificationState: 'active',
    expiryOrNote: 'Đến 01/05/2027; chỉ việc phụ (CPU-only).',
  },
  {
    id: 'res-vultr',
    name: 'Vultr',
    category: 'Hạ tầng đám mây',
    quotaStatus: '$300 credit (mã FLY300VULTR)',
    verificationLabel: 'Chưa dùng / Sắp hết hạn',
    verificationState: 'expiring',
    expiryOrNote:
      'Hết hạn ~04/12/2026; chưa dùng, liên kết thẻ bị ngân hàng từ chối.',
  },
];

export const STUDIO_WORKFLOW_STEPS: string[] = [
  'Nhận brief',
  'Biên kịch viết',
  'Kiểm chứng duyệt',
  'Sản xuất đọc/dựng',
  'Kiểm chứng nghiệm thu',
  'Giao chủ studio',
];

export const STUDIO_HARD_RULES: string[] = [
  'Tiếng Việt chỉ dùng ElevenLabs eleven_v4.',
  'Giọng đọc cố định Dũng Anda cho mọi video.',
  'Mọi tập từ tập 2 phải có nhạc nền ngay từ đầu.',
  'Model Hydrogen không dùng cho sản phẩm cuối.',
];

export const ACTION_MAPPINGS: ActionMapping[] = [
  {
    action: 'getStudio',
    area: 'Toàn trang / Header',
    trigger: 'Tải ban đầu & nút Làm mới dữ liệu',
    params: '—',
    purpose: 'Lấy toàn bộ bảng việc (jobs) và hàng chờ brief (dispatches)',
  },
  {
    action: 'addDispatch',
    area: 'Khu D — Quầy tiếp nhận brief',
    trigger: 'Nút "Gửi vào hàng chờ" (form brief)',
    params: '{ brief, roleKey }',
    purpose: 'Thêm brief mới vào hàng chờ tiếp nhận và gán ghế phụ trách',
  },
  {
    action: 'deleteDispatch',
    area: 'Khu D — Quầy tiếp nhận brief',
    trigger: 'Nút "Xóa" trên từng thẻ brief chờ',
    params: '{ id }',
    purpose: 'Xóa một brief khỏi hàng chờ tiếp nhận',
  },
  {
    action: 'promoteDispatch',
    area: 'Khu D — Quầy tiếp nhận brief',
    trigger: 'Nút "Nâng thành việc" trên từng brief chờ',
    params: '{ id }',
    purpose: 'Nâng brief thành Job đang chạy trên bảng, gán cho ghế của brief',
  },
  {
    action: 'updateJobStatus',
    area: 'Khu C — Phòng điều phối',
    trigger: 'Nhóm nút trạng thái (Đang chạy / Chờ duyệt / Đã xong)',
    params: '{ id, status }',
    purpose: 'Đổi trạng thái của một việc trên bảng điều phối',
  },
  {
    action: 'bumpJobProgress',
    area: 'Khu C — Phòng điều phối',
    trigger: 'Nút "+1 tiến độ" trên từng việc',
    params: '{ id }',
    purpose: 'Tăng tiến độ một việc thêm 1 bước (tối đa = progressTotal)',
  },
];
