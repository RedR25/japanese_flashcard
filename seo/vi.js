// Vietnamese pages, for searches such as "50 bộ thủ" or "bộ thủ tiếng Trung": many Tomoling learners are Vietnamese, and
// the radicals deck already has each radical's Hán Việt name and Vietnamese meaning. The table is the English radicals
// page's own rows, so the two can't drift; the two versions name each other in `alternates` (hreflang). The per-radical
// pages are English only, so the list of them says so.
import { RADICALS } from '../src/data/radicals.js';
import { PAGES } from './pages.js';
import { RADICAL_PAGES } from './radicals.js';

const EN = PAGES.find((p) => p.slug === 'chinese-radicals');
const ROWS = EN.sections[0].table.rows; // [radical, other form, Hán Việt, pinyin, English, Vietnamese, examples]
const HSK1 = '/learn/hsk-1-vocabulary/';
const n = RADICALS.length;

export const VI_PAGES = [{
  path: '/learn/bo-thu/', parent: '/learn/', updated: '2026-12-06', access: 'free',
  htmlLang: 'vi', locale: 'vi_VN', alternates: EN.alternates,
  lang: 'zh-Hans', inLanguage: ['vi', 'zh-Hans'], type: 'Reference chart',
  name: `${n} bộ thủ tiếng Trung thông dụng`,
  title: `${n} Bộ Thủ Tiếng Trung Thông Dụng: Hán Việt, Nghĩa | Tomoling`,
  description: `Bảng ${n} bộ thủ tiếng Trung thông dụng kèm tên Hán Việt, pinyin, nghĩa và chữ ví dụ. Học bộ thủ miễn phí trên Tomoling, không cần tài khoản.`,
  h1: `${n} bộ thủ tiếng Trung thông dụng`,
  intro: [
    'Bộ thủ (部首, bùshǒu) là thành phần dùng để sắp xếp và tra cứu chữ Hán trong từ điển, đồng thời thường gợi ý nghĩa của chữ. Ví dụ, 河 (hà, sông) và 海 (hải, biển) đều có bộ ba chấm thủy 氵, dạng biến thể của bộ Thủy 水 (nước).',
    'Mỗi bộ thủ có một tên Hán Việt, và tên này thường xuất hiện trong những từ tiếng Việt quen thuộc: Nhân 人 trong “nhân dân”, Thủy 水 trong “thủy điện”, Khẩu 口 trong “nhân khẩu”. Vì vậy, học bộ thủ qua tên Hán Việt giúp người Việt nhớ nghĩa nhanh hơn.',
    `Bảng dưới đây có ${n} bộ thủ thông dụng, xếp theo thứ tự trong hệ thống bộ thủ Khang Hy, kèm dạng khác, tên Hán Việt, pinyin, nghĩa tiếng Việt, nghĩa tiếng Anh và chữ ví dụ. Hãy học vài bộ mỗi ngày, rồi tìm chúng trong những chữ bạn đã biết hoặc trong [danh sách từ vựng HSK 1](${HSK1}) (tiếng Anh). Trang này cũng có [bản tiếng Anh](${EN.path}).`,
  ],
  cta: [['Học bộ thủ miễn phí trên Tomoling', '/#/d/radicals']],
  sections: [
    {
      id: 'bang-bo-thu', h2: `Bảng ${n} bộ thủ`,
      table: {
        caption: `${n} bộ thủ tiếng Trung thông dụng, kèm dạng khác, tên Hán Việt, pinyin, nghĩa tiếng Việt, nghĩa tiếng Anh và chữ ví dụ`,
        cols: [{ label: 'Bộ thủ', lang: 'zh-Hans' }, { label: 'Dạng khác', lang: 'zh-Hans' }, { label: 'Hán Việt' }, { label: 'Pinyin' },
          { label: 'Nghĩa' }, { label: 'Tiếng Anh', lang: 'en' }, { label: 'Ví dụ', lang: 'zh-Hans' }],
        rows: ROWS.map(([g, alt, hv, pinyin, en, vi, ex]) => [g, alt, hv, pinyin, vi, en, ex]),
      },
      note: 'Dạng khác là hình dạng của bộ thủ khi làm thành phần của một chữ khác (水 → 氵 trong 河), hoặc dạng giản thể của nó (言 → 讠, 金 → 钅). Các chữ ví dụ đều là chữ giản thể.',
    },
    {
      id: 'trang-chi-tiet', h2: 'Trang chi tiết (tiếng Anh)',
      list: ROWS.map(([g, alt, hv, , , vi]) => `[Bộ ${hv} ${g}${alt ? ` (${alt})` : ''}](${RADICAL_PAGES.find((p) => p.glyph === g).path}): ${vi}`),
      note: 'Mỗi trang cho biết số thứ tự của bộ thủ trong 214 bộ Khang Hy, số nét, các chữ ví dụ kèm pinyin và nghĩa tiếng Anh, cùng một số từ HSK 1 có chứa bộ thủ đó (nếu có).',
    },
  ],
  faq: [
    ['Bộ thủ là gì?', 'Bộ thủ là thành phần mà từ điển dùng để sắp xếp và tra cứu chữ Hán. Bộ thủ thường gợi ý nghĩa của chữ: các chữ có bộ ba chấm thủy 氵 như 河 (sông), 海 (biển) và 洗 (rửa, giặt) phần lớn đều liên quan đến nước.'],
    ['Tiếng Trung có bao nhiêu bộ thủ?', `Hệ thống bộ thủ truyền thống theo Từ điển Khang Hy (康熙字典) có 214 bộ. ${n} bộ trong bảng này nằm trong số những bộ thường gặp nhất trong chữ Hán thông dụng, nên rất phù hợp để bắt đầu.`],
    ['Hán Việt là gì?', 'Hán Việt (âm Hán Việt) là cách người Việt đọc chữ Hán. Mỗi bộ thủ ở đây có một tên Hán Việt, như 人 Nhân (người) hay 水 Thủy (nước). Vì nhiều từ tiếng Việt có gốc Hán, như “nhân dân” hay “thủy điện”, tên Hán Việt giúp bạn liên hệ bộ thủ với những từ đã biết.'],
    ['Nên học bộ thủ như thế nào?', 'Mỗi ngày học vài bộ: nhìn hình dạng, đọc tên Hán Việt và pinyin, rồi tìm bộ đó trong các chữ ví dụ và trong những chữ bạn gặp hằng ngày. Trên Tomoling, bạn nhấn phím Space để lật thẻ, rồi nhấn 1 (chưa thuộc) hoặc 2 (đã thuộc); thẻ chưa thuộc sẽ quay lại sau vài thẻ, nên chữ khó được ôn nhiều hơn. Bạn có thể học bộ thủ theo tên Hán Việt (mặc định) hoặc theo pinyin.'],
  ],
  teaches: 'Các bộ thủ tiếng Trung thông dụng: nghĩa, pinyin và tên Hán Việt',
  related: [EN.path, HSK1],
}];
