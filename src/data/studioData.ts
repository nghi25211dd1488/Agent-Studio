import type {
  ActionMapping,
  AgentPresence,
  AgentQuestion,
  ApprovalRequest,
  Job,
  PolicyRuleCode,
  ResourceProvider,
  RoleKey,
  SeatConfig,
} from '../types/studio';

/**
 * Generates a compact, valid 1.6-second PCM WAV data URI (warm narration cadence chord)
 * so inline <audio controls> in Khu F plays real audio without external network requests.
 */
function buildPreviewAudioDataUri(): string {
  const sampleRate = 8000;
  const durationSec = 1.6;
  const numSamples = Math.floor(sampleRate * durationSec);
  const bytesPerSample = 2;
  const dataSize = numSamples * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.sin((Math.PI * i) / numSamples);
    const wave =
      0.45 * Math.sin(2 * Math.PI * 196 * t) +
      0.3 * Math.sin(2 * Math.PI * 246.94 * t) +
      0.25 * Math.sin(2 * Math.PI * 293.66 * t);
    const sample = Math.max(-1, Math.min(1, wave * env * 0.5));
    view.setInt16(44 + i * 2, Math.floor(sample * 32767), true);
  }

  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(buffer).toString('base64');
  return `data:audio/wav;base64,${base64}`;
}

export const PREVIEW_AUDIO_DATA_URI = buildPreviewAudioDataUri();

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
    standbyReason: 'Chờ API key ở project có billing',
  },
];

export const SEAT_BY_KEY: Record<RoleKey, SeatConfig> = SEATS.reduce(
  (acc, seat) => {
    acc[seat.roleKey] = seat;
    return acc;
  },
  {} as Record<RoleKey, SeatConfig>
);

export const POLICY_RULE_DEFINITIONS: Record<
  PolicyRuleCode,
  { code: PolicyRuleCode; title: string; description: string }
> = {
  RULE_VI_TTS_MODEL: {
    code: 'RULE_VI_TTS_MODEL',
    title: 'Tiếng Việt chỉ dùng ElevenLabs eleven_v4',
    description:
      'Mọi bản thu tiếng Việt bắt buộc dùng model eleven_v4 của ElevenLabs.',
  },
  RULE_VOICE_FIXED: {
    code: 'RULE_VOICE_FIXED',
    title: 'Giọng đọc cố định Dũng Anda',
    description: 'Bắt buộc giữ giọng Dũng Anda thống nhất cho mọi video.',
  },
  RULE_EP2_BGM: {
    code: 'RULE_EP2_BGM',
    title: 'Từ tập 2 phải có nhạc nền ngay từ đầu',
    description:
      'Mọi tập từ tập 2 trở đi bắt buộc trộn nhạc nền ambient ngay từ bản dựng đầu tiên.',
  },
  RULE_NO_HYDROGEN_FINAL: {
    code: 'RULE_NO_HYDROGEN_FINAL',
    title: 'Cấm dùng Hydrogen cho sản phẩm cuối',
    description:
      'Model Hydrogen (ghế nghien-cuu) chỉ phục vụ tra cứu/đề cương, không xuất sản phẩm cuối.',
  },
};

export const INITIAL_JOBS: Job[] = [
  {
    id: 'job-1',
    slug: 'tap-2-vi-nguoi-giat-do-o-pompeii',
    title: 'Tập 2 VI — Người giặt đồ ở Pompeii: viết kịch bản 20 chương',
    detail: 'Hoàn tất trọn bộ 20 chương kịch bản tiếng Việt cho tập 2.',
    roleKey: 'bien-kich',
    nextRoleKey: 'san-xuat',
    status: 'done',
    progressDone: 20,
    progressTotal: 20,
    progressLabel: 'chương',
    updatedAt: '2026-11-28T04:15:00Z',
    episodeNumber: 2,
    language: 'VI',
    parentJobId: null,
    revisionCount: 1,
    activeQuestionId: null,
    artifacts: [
      {
        id: 'art-ep2-script-v2',
        type: 'script',
        label: 'Kịch bản Tập 2 VI — 20 chương hoàn chỉnh (34.820 ký tự)',
        url: 'https://drive.google.com/drive/folders/tap-2-vi-pompeii-script',
        version: 2,
        createdAt: '2026-11-28T04:10:00Z',
        previewChapterTitle:
          'Chương 1: Hơi ấm buổi bình minh tại xưởng giặt Fullonica của Stephanus',
        characterCount: 34820,
        previewContent: `[CHƯƠNG 1 — XƯỞNG GIẶT FULLONICA CỦA STEPHANUS, NĂM 79 SCN]
(Nhạc nền ambient ấm trầm mở nhẹ từ giây 0:00 — chuẩn luật Tập 2+ RULE_EP2_BGM)

Khi mặt trời còn chưa kịp chiếu qua đỉnh núi Vesuvius, những bể đá vôi trong xưởng giặt Fullonica trên phố Via dell'Abbondanza đã bốc hơi nước ấm. Bạn là một thợ giặt vải lanh và áo choàng toga ở Pompeii. Không có tiếng bước chân vội vã, chỉ có tiếng nước chảy đều đặn từ ống dẫn nước bằng chì xuống bể ngâm đất sét trắng Creta Fullonia.

[CHƯƠNG 2 — QUY TRÌNH TẨY TRẮNG BẰNG ĐẤT SÉT VÀ KIỀM TỰ NHIÊN]
Đôi bàn tay bạn chạm vào lớp vải len dày ấm. Trong không gian tĩnh lặng của buổi sớm La Mã, từng nhịp giẫm vải trong chậu đá vang lên chậm rãi, đều như nhịp thở sâu lúc nửa đêm...

[CHƯƠNG 14 — DẤU HIỆU TRO NÚI LỬA NHẸ TRÊN SÂN PHƠI (ĐÃ BỔ SUNG V2)]
Trên giàn phơi tầng thượng, một lớp bụi mịn xám bạc lặng lẽ phủ lên những tấm vải vừa vắt khô. Không ai hoảng loạn; người thợ chỉ khẽ giũ nhẹ tấm vải và lắng nghe tiếng gió Địa Trung Hải thổi qua mái ngói đất nung...`,
      },
      {
        id: 'art-ep2-audio-preview',
        type: 'audio_preview',
        label: 'Audio nghe thử chương 1 — Giọng Dũng Anda (eleven_v4 + BGM)',
        url: PREVIEW_AUDIO_DATA_URI,
        version: 2,
        createdAt: '2026-11-28T04:12:00Z',
        previewDurationSec: 96,
        voiceMeta: 'Giọng: Dũng Anda · Model: ElevenLabs eleven_v4 · BGM: -22 LUFS',
        previewContent:
          'Bản thu mẫu Chương 1 với giọng Dũng Anda trầm ấm (tốc độ đọc 0.92x cho giấc ngủ sâu), đã trộn sẵn lớp nhạc nền đàn lyre & tiếng nước chảy nhẹ ở mức -22 LUFS ngay từ giây đầu tiên.',
      },
      {
        id: 'art-ep2-drive',
        type: 'drive_link',
        label: 'Thư mục Drive Tập 2 VI — Người giặt đồ ở Pompeii',
        url: 'https://drive.google.com/drive/folders/tap-2-vi-pompeii',
        version: 2,
        createdAt: '2026-11-28T04:15:00Z',
        previewContent:
          'Thư mục bàn giao gồm: 01_KichBan_20Chuong_v2.docx, 02_AudioSample_DungAnda_eleven_v4.wav, 03_CheckList_MuseQA_Passed.json.',
      },
    ],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
  {
    id: 'job-2',
    slug: 'tap-1-vi-tho-lam-banh-san-xuat',
    title:
      'Tập 1 VI — Thợ làm bánh: đọc giọng E + dựng lại video + nhạc nền → Drive',
    detail:
      'Đọc giọng Dũng Anda bằng model eleven_v4, dựng lại video kèm nhạc nền và tải lên Drive.',
    roleKey: 'san-xuat',
    nextRoleKey: 'kiem-chung',
    status: 'running',
    progressDone: 3,
    progressTotal: 5,
    progressLabel: 'công đoạn',
    updatedAt: '2026-11-28T05:00:00Z',
    episodeNumber: 1,
    language: 'VI',
    parentJobId: 'job-4',
    revisionCount: 0,
    activeQuestionId: null,
    artifacts: [
      {
        id: 'art-ep1-audio-sample',
        type: 'audio_preview',
        label: 'Bản thu thử giọng Dũng Anda (eleven_v4) — Tập 1 VI',
        url: PREVIEW_AUDIO_DATA_URI,
        version: 1,
        createdAt: '2026-11-28T04:55:00Z',
        previewDurationSec: 84,
        voiceMeta: 'Giọng: Dũng Anda · Model: ElevenLabs eleven_v4 · Master WAV 48kHz',
        previewContent:
          'Bản thu âm đầy đủ 12 chương Tập 1 VI (Thợ làm bánh thời Trung Cổ). Giọng Dũng Anda giữ nhịp đọc đều, không nhấn gắt, phù hợp tiêu chuẩn kể chuyện ru ngủ.',
      },
      {
        id: 'art-ep1-drive-wip',
        type: 'drive_link',
        label: 'Drive — Tập 1 VI Thợ làm bánh (Đang dựng)',
        url: 'https://drive.google.com/drive/folders/tap-1-vi-tho-lam-banh',
        version: 1,
        createdAt: '2026-11-28T05:00:00Z',
        previewContent:
          'Timeline dựng video 1080p24: cảnh lò nướng bánh mì đá cổ, ánh lửa bập bùng chuyển cảnh mượt mỗi 45 giây.',
      },
    ],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
  {
    id: 'job-3',
    slug: 'kich-hoat-ghe-neon-billing',
    title: 'Kích hoạt ghế Neon — API key ở project có billing',
    detail:
      'Chờ chủ studio cấp cấu hình billing ở project để mở quota cho ghế dự bị Neon.',
    roleKey: 'neon',
    nextRoleKey: 'bien-kich',
    status: 'waiting_user',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-28T04:40:00Z',
    revisionCount: 0,
    activeQuestionId: null,
    artifacts: [],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
  {
    id: 'job-4',
    slug: 'tap-1-vi-kich-ban-viet-lai-12-chuong',
    title: 'Tập 1 VI: kịch bản viết lại xong — 12 chương, 29.061 ký tự',
    detail: 'Đã hoàn thiện bản viết lại đầy đủ 12 chương với 29.061 ký tự.',
    roleKey: 'bien-kich',
    nextRoleKey: 'san-xuat',
    status: 'done',
    progressDone: 12,
    progressTotal: 12,
    progressLabel: 'chương',
    updatedAt: '2026-11-27T17:30:00Z',
    episodeNumber: 1,
    language: 'VI',
    parentJobId: null,
    revisionCount: 1,
    activeQuestionId: null,
    artifacts: [
      {
        id: 'art-ep1-script-v2',
        type: 'script',
        label: 'Kịch bản Tập 1 VI viết lại (12 chương, 29.061 ký tự)',
        url: 'https://drive.google.com/drive/folders/tap-1-vi-script',
        version: 2,
        createdAt: '2026-11-27T17:30:00Z',
        previewChapterTitle: 'Chương 1: Men bánh mì chua lúc 3 giờ sáng tại lò nướng cổ',
        characterCount: 29061,
        previewContent: `[CHƯƠNG 1 — LÒ NƯỚNG BÁNH MÌ THỜI TRUNG CỔ]
Trong căn bếp lát đá còn vương mùi tro gỗ sồi từ đêm hôm trước, bạn mở nắp hũ men cái đã ủ suốt mười hai tiếng. Tiếng bột nở khẽ tách nhẹ, hương lúa mạch đen dịu dàng lan tỏa khắp căn phòng nhỏ...

[CHƯƠNG 2 — NHÀO BỘT TRÊN BÀN GỖ SỒI]
Từng động tác gấp bột lặp đi lặp lại chậm rãi, ấm áp, đưa người nghe rời xa mọi suy nghĩ thường nhật...`,
      },
    ],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
  {
    id: 'job-5',
    slug: 'tap-1-en-drive-boring-history-for-sleep',
    title:
      'Tập 1 EN bản gốc + bản thêm nhạc nền đã lên Drive "Boring History for Sleep"',
    detail:
      'Đã bàn giao đủ cả hai phiên bản tiếng Anh lên thư mục Drive "Boring History for Sleep".',
    roleKey: 'san-xuat',
    nextRoleKey: 'kiem-chung',
    status: 'done',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-27T14:20:00Z',
    episodeNumber: 1,
    language: 'EN',
    parentJobId: null,
    revisionCount: 0,
    activeQuestionId: null,
    artifacts: [
      {
        id: 'art-ep1-en-video',
        type: 'video',
        label: 'Video Master 1080p — Ep1 EN (Bản gốc + Bản BGM)',
        url: 'https://drive.google.com/drive/folders/boring-history-for-sleep',
        version: 2,
        createdAt: '2026-11-27T14:20:00Z',
        previewDurationSec: 2520,
        voiceMeta: 'EN Master · 1080p24 MP4 · AAC 320kbps · Ambient BGM -18 LUFS',
        previewContent:
          '2 bản video Master 1080p đã xuất bản và đồng bộ Google Drive:\n• Ep1_EN_TheMedievalBaker_CleanVoice.mp4 (42 phút)\n• Ep1_EN_TheMedievalBaker_WithAmbientBGM.mp4 (42 phút)',
      },
      {
        id: 'art-ep1-en-drive',
        type: 'drive_link',
        label: 'Drive "Boring History for Sleep" — Bản gốc + Bản BGM',
        url: 'https://drive.google.com/drive/folders/boring-history-for-sleep',
        version: 2,
        createdAt: '2026-11-27T14:20:00Z',
        previewContent:
          'Gồm 2 file MP4 Master (1080p, AAC 320kbps): Ep1_EN_TheMedievalBaker_CleanVoice.mp4 và Ep1_EN_TheMedievalBaker_WithAmbientBGM.mp4.',
      },
    ],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
  {
    id: 'job-6',
    slug: 'chot-giong-e-dung-anda-eleven-v4',
    title: 'Chốt giọng E (Dũng Anda) + luật eleven_v4 cho mọi video',
    detail:
      'Khóa quy chuẩn kiểm chứng: tiếng Việt bắt buộc dùng ElevenLabs eleven_v4 và giọng Dũng Anda.',
    roleKey: 'kiem-chung',
    nextRoleKey: 'san-xuat',
    status: 'done',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-26T16:10:00Z',
    revisionCount: 0,
    activeQuestionId: null,
    artifacts: [
      {
        id: 'art-qa-policy-v1',
        type: 'script',
        label: 'Biên bản khóa cổng QA 4 luật cứng Studio',
        url: 'https://drive.google.com/drive/folders/muse-qa-rules',
        version: 1,
        createdAt: '2026-11-26T16:10:00Z',
        previewChapterTitle: 'Biên bản quy chuẩn chất lượng Muse QA v2.0',
        previewContent: `1. RULE_VI_TTS_MODEL: Mọi bản thu tiếng Việt bắt buộc dùng model eleven_v4.
2. RULE_VOICE_FIXED: Giọng đọc cố định Dũng Anda cho toàn bộ chuỗi video.
3. RULE_EP2_BGM: Từ Tập 2 trở đi phải có nhạc nền ambient ngay từ đầu.
4. RULE_NO_HYDROGEN_FINAL: Model Hydrogen chỉ dùng cho nghiên cứu/đề cương, cấm xuất sản phẩm cuối.`,
      },
    ],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
  {
    id: 'job-7',
    slug: 'gemini-cli-hydrogen-neon-billing',
    title: 'Gemini CLI cài xong; Hydrogen gọi sống 3/3; Neon chờ billing',
    detail:
      'Đã hoàn tất cài đặt Gemini CLI, xác minh Hydrogen hoạt động 3/3 lượt gọi; Neon đang chờ billing.',
    roleKey: 'nghien-cuu',
    nextRoleKey: 'bien-kich',
    status: 'done',
    progressDone: 0,
    progressTotal: 0,
    progressLabel: '',
    updatedAt: '2026-11-26T11:45:00Z',
    revisionCount: 0,
    activeQuestionId: null,
    artifacts: [
      {
        id: 'art-hydro-cli-report',
        type: 'script',
        label: 'Nhật ký kiểm chứng Gemini CLI — Hydrogen 3/3',
        url: 'https://drive.google.com/drive/folders/hydro-cli-check',
        version: 1,
        createdAt: '2026-11-26T11:45:00Z',
        previewChapterTitle: 'Báo cáo kết nối Hydrogen CLI & Hồ sơ sử liệu',
        previewContent: `[TEST 1/3] Tra cứu quy trình giặt đồ Fullonica tại Pompeii (79 SCN) -> PASS (1.2s)
[TEST 2/3] Đối chiếu thuật ngữ kiến trúc La Mã & dụng cụ lò bánh mì Trung Cổ -> PASS (1.4s)
[TEST 3/3] Xuất khung đề cương 20 chương chuyển sang ghế Biên kịch Sol -> PASS (1.1s)`,
      },
    ],
    qaReport: {
      passed: true,
      checkedBy: 'kiem-chung',
      violations: [],
    },
  },
];

export const INITIAL_APPROVALS: ApprovalRequest[] = [
  {
    id: 'apr-tap-2-vi',
    sourceJobId: 'job-1',
    fromRoleKey: 'bien-kich',
    suggestedNextRoleKey: 'san-xuat',
    title: 'Tập 2 VI — Người giặt đồ ở Pompeii: viết kịch bản 20 chương',
    summary:
      'Biên kịch Sol đã hoàn tất trọn bộ 20/20 chương kịch bản tiếng Việt, đã qua cổng Muse QA xác nhận đạt 4 luật cứng. Đề xuất bàn giao ngay sang ghế Sản xuất — Anda để thu âm và dựng video.',
    suggestedNextBrief:
      'Tập 2 VI — Người giặt đồ ở Pompeii: đọc giọng Dũng Anda (eleven_v4) + nhạc nền ngay từ đầu + dựng video → Drive',
    artifactIds: [
      'art-ep2-script-v2',
      'art-ep2-audio-preview',
      'art-ep2-drive',
    ],
    status: 'pending',
    createdAt: '2026-11-28T04:16:00Z',
    needsPush: true,
  },
];

export const INITIAL_QUESTIONS: AgentQuestion[] = [
  {
    id: 'q-tap1-bgm-mix',
    jobId: 'job-2',
    fromRoleKey: 'san-xuat',
    question:
      'Tập 1 VI — Thợ làm bánh: Chủ studio muốn chốt mức trộn nhạc nền ambient ở -22 LUFS (ưu tiên giọng Dũng Anda ấm rõ ban đêm) hay giữ -18 LUFS như bản EN?',
    quickOptions: [
      'Chốt -22 LUFS (ưu tiên giọng Dũng Anda ban đêm)',
      'Giữ -18 LUFS đồng bộ bản EN',
      'Xuất cả 2 bản (-22 LUFS và -18 LUFS) lên Drive',
    ],
    checkpointId: 'cp-audio-mastering',
    status: 'open',
    createdAt: '2026-11-28T05:05:00Z',
    needsPush: true,
  },
];

export const INITIAL_PRESENCES: AgentPresence[] = [
  {
    roleKey: 'bien-kich',
    seatStatus: 'waiting',
    locked: false,
    location: 'Bàn Biên kịch · Đợi chủ duyệt Tập 2 VI',
    activeJobId: 'job-1',
    bubbleText: 'Đã trình kịch bản Tập 2 VI (20/20 chương) lên Bàn Chủ Studio!',
    updatedAt: '2026-11-28T04:16:00Z',
  },
  {
    roleKey: 'nghien-cuu',
    seatStatus: 'idle',
    locked: false,
    location: 'Bàn Nghiên cứu · Sẵn sàng',
    activeJobId: null,
    bubbleText: 'Gemini CLI (Hydrogen 3/3) sẵn sàng tra cứu tư liệu lịch sử.',
    updatedAt: '2026-11-28T04:30:00Z',
  },
  {
    roleKey: 'san-xuat',
    seatStatus: 'working',
    locked: false,
    location: 'Phòng thu ElevenLabs · Đang chạy Tập 1 VI',
    activeJobId: 'job-2',
    bubbleText: 'Đang thu giọng Dũng Anda (eleven_v4) & hỏi chủ mức LUFS nhạc nền.',
    updatedAt: '2026-11-28T05:05:00Z',
  },
  {
    roleKey: 'kiem-chung',
    seatStatus: 'idle',
    locked: false,
    location: 'Cổng QA · Đang trực 4 luật cứng',
    activeJobId: null,
    bubbleText: 'Cổng QA trực chiến: kiểm soát eleven_v4, Dũng Anda & BGM tập 2+.',
    updatedAt: '2026-11-28T04:50:00Z',
  },
  {
    roleKey: 'neon',
    seatStatus: 'locked',
    locked: true,
    lockReason: 'Chờ API key ở project có billing',
    location: 'Ghế dự bị · Đang khóa',
    activeJobId: 'job-3',
    bubbleText: 'Đang chờ chủ studio mở khóa billing project.',
    updatedAt: '2026-11-28T04:40:00Z',
  },
];

export const INITIAL_RESOURCES: ResourceProvider[] = [
  {
    id: 'res-experiential',
    name: 'Experiential Labs (GPT-6 Luna, DeepSeek V4.1 Flash)',
    category: 'LLM API',
    quotaSummary:
      '1.000.000 token/ngày, reset 00:00 UTC — kiểm chứng sống 28/11, cost 0.0',
    healthStatus: 'healthy',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: null,
    warningNote: 'Free; Clef là API quyết định riêng',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/experiential-labs',
  },
  {
    id: 'res-exaone',
    name: 'EXAONE — LG (K-EXAONE 2.5)',
    category: 'LLM API',
    quotaSummary: 'Kiểm chứng sống 28/11; đôi lúc quá tải',
    healthStatus: 'warning',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: '2026-12-10T00:00:00Z',
    warningNote: 'Hết hạn ~10/12/2026; chỉ nội bộ, cấm thương mại',
    commercialAllowed: false,
    allowedForFinalOutput: false,
    vaultSecretRef: 'vault://studio/exaone-lg',
  },
  {
    id: 'res-amd-token-lab',
    name: 'AMD Token Lab',
    category: 'LLM API',
    quotaSummary: '10 điểm API miễn phí',
    healthStatus: 'warning',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: '2026-12-10T00:00:00Z',
    warningNote: 'Hết hạn 10/12/2026',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/amd-token-lab',
  },
  {
    id: 'res-elevenlabs',
    name: 'ElevenLabs (Startup Grant)',
    category: 'Giọng nói & Đa phương tiện',
    quotaSummary: '33.010.000 credits + 1.000.000 credits Image & Video',
    healthStatus: 'healthy',
    lastVerifiedAt: '2026-11-28T05:00:00Z',
    expiresAt: '2027-11-26T00:00:00Z',
    warningNote: 'Đến 26/11/2027 — Nguồn giọng chuẩn Dũng Anda (eleven_v4)',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/elevenlabs-grant',
  },
  {
    id: 'res-google-flow',
    name: 'Flow (Google)',
    category: 'Video & Nhạc nền',
    quotaSummary: '~25.000 credits (+ Flow Music 10.530)',
    healthStatus: 'warning',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: '2026-12-05T00:00:00Z',
    warningNote: 'Veo 3.1 ngừng 05/12/2026',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/google-flow',
  },
  {
    id: 'res-google-ai-ultra',
    name: 'Google AI Ultra + Colab Pro+',
    category: 'Điện toán & Mô hình tạo sinh',
    quotaSummary: '500 đơn vị điện toán/tháng',
    healthStatus: 'healthy',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: null,
    warningNote: 'Wan 2.2 & MiniMax H3 đã chạy thật',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/google-ai-ultra',
  },
  {
    id: 'res-google-ai-pro',
    name: 'Google AI Pro 5TB × 2',
    category: 'Lưu trữ & Hệ sinh thái',
    quotaSummary: 'Kèm YouTube Premium',
    healthStatus: 'healthy',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: null,
    warningNote: 'API vẫn bậc Free — không thay được quota API',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/google-ai-pro',
  },
  {
    id: 'res-gemini-api',
    name: 'Gemini API (Tài khoản Studio chính)',
    category: 'LLM API',
    quotaSummary: 'Chạy 3 Flash / 3.5 Flash / 4 Hydrogen',
    healthStatus: 'warning',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: null,
    warningNote: 'Neon/Argon/Carbon quota 0 — chờ project có billing',
    commercialAllowed: true,
    allowedForFinalOutput: false,
    vaultSecretRef: 'vault://studio/gemini-cli',
  },
  {
    id: 'res-docker-sandbox',
    name: 'Docker Sandbox',
    category: 'Hạ tầng thực thi',
    quotaSummary: '$250 credit',
    healthStatus: 'healthy',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: '2027-05-01T00:00:00Z',
    warningNote: 'Đến 01/05/2027; chỉ việc phụ (CPU-only)',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/docker-sandbox',
  },
  {
    id: 'res-vultr',
    name: 'Vultr',
    category: 'Hạ tầng đám mây',
    quotaSummary: '$300 credit, chưa dùng',
    healthStatus: 'warning',
    lastVerifiedAt: '2026-11-28T04:00:00Z',
    expiresAt: '2026-12-04T00:00:00Z',
    warningNote: 'Hết hạn ~04/12/2026; thẻ bị ngân hàng từ chối',
    commercialAllowed: true,
    allowedForFinalOutput: true,
    vaultSecretRef: 'vault://studio/vultr-cloud',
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

export const STUDIO_HARD_RULES: {
  code: PolicyRuleCode;
  text: string;
}[] = [
  {
    code: 'RULE_VI_TTS_MODEL',
    text: 'Tiếng Việt chỉ dùng ElevenLabs eleven_v4.',
  },
  {
    code: 'RULE_VOICE_FIXED',
    text: 'Giọng đọc cố định Dũng Anda cho mọi video.',
  },
  {
    code: 'RULE_EP2_BGM',
    text: 'Mọi tập từ tập 2 phải có nhạc nền ngay từ đầu.',
  },
  {
    code: 'RULE_NO_HYDROGEN_FINAL',
    text: 'Model Hydrogen không dùng cho sản phẩm cuối.',
  },
];

export const ACTION_MAPPINGS: ActionMapping[] = [
  {
    action: 'getStudio',
    group: 'v1',
    area: 'Toàn trang / Header',
    trigger: 'Tải ban đầu & nút "Làm mới"',
    params: '—',
    purpose:
      'Tải toàn bộ dữ liệu: jobs[], dispatches[], approvals[], questions[], presences[], resources[]',
  },
  {
    action: 'addDispatch',
    group: 'v1',
    area: 'Khu D — Quầy tiếp nhận brief',
    trigger: 'Nút "Gửi vào hàng chờ"',
    params: '{ brief, roleKey }',
    purpose: 'Thêm brief mới vào quầy tiếp nhận',
  },
  {
    action: 'deleteDispatch',
    group: 'v1',
    area: 'Khu D — Quầy tiếp nhận brief',
    trigger: 'Nút "Xóa" trên thẻ brief chờ',
    params: '{ id }',
    purpose: 'Xóa brief khỏi hàng chờ',
  },
  {
    action: 'promoteDispatch',
    group: 'v1',
    area: 'Khu D — Quầy tiếp nhận brief',
    trigger: 'Nút "Nâng thành việc"',
    params: '{ id }',
    purpose: 'Nâng brief thành việc mới ở trạng thái queued',
  },
  {
    action: 'updateJobStatus',
    group: 'v1',
    area: 'Khu C — Phòng điều phối',
    trigger: 'Bộ chọn/nút đổi trạng thái 6 mức',
    params: '{ id, status }',
    purpose: 'Đổi trạng thái việc thủ công trên bảng điều phối',
  },
  {
    action: 'bumpJobProgress',
    group: 'v1',
    area: 'Khu C — Phòng điều phối',
    trigger: 'Nút "+1" trên từng việc',
    params: '{ id }',
    purpose: 'Tăng tiến độ +1 (tối đa = progressTotal)',
  },
  {
    action: 'submitForApproval',
    group: 'v2',
    area: 'Worker / Muse tự gọi khi xong trạm',
    trigger: 'Hệ thống tự động (UI chỉ hiển thị kết quả ở Khu F)',
    params:
      '{ jobId, fromRoleKey, suggestedNextRoleKey, summary, suggestedNextBrief, artifactIds }',
    purpose: 'Đẩy kết quả trạm qua cổng QA và tạo thẻ ApprovalRequest ở Khu F',
  },
  {
    action: 'approveAndHandoff',
    group: 'v2',
    area: 'Khu F — Bàn Chủ Studio',
    trigger: 'Nút "Duyệt & Chuyển đội thi công"',
    params: '{ approvalId, targetRoleKey, overrideBrief?, autoStart }',
    purpose:
      'Chủ studio duyệt thẻ chờ và tự động tạo/chuyển việc sang ghế kế tiếp',
  },
  {
    action: 'requestRevision',
    group: 'v2',
    area: 'Khu F — Bàn Chủ Studio',
    trigger: 'Nút "Yêu cầu sửa" + ô nhập phản hồi',
    params: '{ approvalId, feedback }',
    purpose:
      'Chủ studio trả việc về trạng thái running kèm ghi chú yêu cầu chỉnh sửa',
  },
  {
    action: 'raiseQuestion',
    group: 'v2',
    area: 'Worker tự gọi khi gặp vướng mắc',
    trigger: 'Hệ thống tự động (UI hiển thị thẻ câu hỏi ở Khu F & dấu ? ở Khu B)',
    params: '{ jobId, fromRoleKey, question, quickOptions, checkpointId }',
    purpose: 'Tạo AgentQuestion mở và tạm dừng việc sang paused_for_input',
  },
  {
    action: 'answerQuestion',
    group: 'v2',
    area: 'Khu F — Bàn Chủ Studio',
    trigger: 'Các nút trả lời nhanh (quickOptions) hoặc ô trả lời tự do',
    params: '{ questionId, reply }',
    purpose:
      'Chủ studio chốt câu trả lời, đóng câu hỏi và đưa việc về running',
  },
  {
    action: 'checkResourceHealth',
    group: 'v2',
    area: 'Khu E — Phòng tài nguyên',
    trigger: 'Nút "Kiểm tra nguồn AI"',
    params: '{ providerIds: ["all"] }',
    purpose: 'Kiểm tra tình trạng sức khỏe và hạn dùng của toàn bộ 10 nguồn AI',
  },
];
