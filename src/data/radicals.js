// 50 common Chinese radicals (bộ thủ). Source list: prepedu.com/vi/blog/50-bo-thu-thuong-dung
// [radical, variants, Hán Việt name, pinyin, English, Vietnamese, example characters]
const RAW = [
  ['人', '亻', 'Nhân', 'rén', 'person', 'người', '他你休体'],
  ['刀', '刂', 'Đao', 'dāo', 'knife', 'con dao', '分切别到'],
  ['力', '', 'Lực', 'lì', 'strength', 'sức mạnh', '办加动男'],
  ['口', '', 'Khẩu', 'kǒu', 'mouth', 'cái miệng', '吃叫喝吗'],
  ['囗', '', 'Vi', 'wéi', 'enclosure', 'vây quanh', '四回国图'],
  ['土', '', 'Thổ', 'tǔ', 'earth', 'đất', '地在场坐'],
  ['大', '', 'Đại', 'dà', 'big', 'to lớn', '天太夫奇'],
  ['女', '', 'Nữ', 'nǚ', 'woman', 'phụ nữ', '妈好姐妹'],
  ['宀', '', 'Miên', 'mián', 'roof', 'mái nhà', '家安字室'],
  ['山', '', 'Sơn', 'shān', 'mountain', 'núi', '岛岁峰岩'],
  ['巾', '', 'Cân', 'jīn', 'cloth, towel', 'khăn', '布帽帮带'],
  ['广', '', 'Nghiễm', 'guǎng', 'shelter', 'mái che lớn', '店床府座'],
  ['彳', '', 'Xích', 'chì', 'step', 'bước chân', '行往很得'],
  ['心', '忄', 'Tâm', 'xīn', 'heart, mind', 'tim, tâm', '想忘快情'],
  ['手', '扌', 'Thủ', 'shǒu', 'hand', 'tay', '打找拿指'],
  ['攴', '攵', 'Phộc', 'pū', 'tap, strike', 'đánh nhẹ', '教收放数'],
  ['日', '', 'Nhật', 'rì', 'sun, day', 'mặt trời, ngày', '明早时春'],
  ['木', '', 'Mộc', 'mù', 'tree, wood', 'cây, gỗ', '林树本桌'],
  ['水', '氵', 'Thủy', 'shuǐ', 'water', 'nước', '河海洗汤'],
  ['火', '灬', 'Hỏa', 'huǒ', 'fire', 'lửa', '灯炒热点'],
  ['牛', '牜', 'Ngưu', 'niú', 'ox', 'trâu, bò', '牧物特牵'],
  ['犬', '犭', 'Khuyển', 'quǎn', 'dog', 'chó', '狗猫狼哭'],
  ['玉', '王', 'Ngọc', 'yù', 'jade', 'ngọc', '玩球现理'],
  ['田', '', 'Điền', 'tián', 'field', 'ruộng', '男画界留'],
  ['疒', '', 'Nạch', 'nè', 'sickness', 'bệnh tật', '病疼痛瘦'],
  ['目', '', 'Mục', 'mù', 'eye', 'mắt', '看眼睡眉'],
  ['石', '', 'Thạch', 'shí', 'stone', 'đá', '破碗码研'],
  ['禾', '', 'Hòa', 'hé', 'grain', 'lúa', '种秋租香'],
  ['竹', '⺮', 'Trúc', 'zhú', 'bamboo', 'tre, trúc', '笔笑等答'],
  ['米', '', 'Mễ', 'mǐ', 'rice', 'gạo', '粉糖精粮'],
  ['糸', '纟', 'Mịch', 'mì', 'silk thread', 'sợi tơ', '红给级线'],
  ['肉', '月', 'Nhục', 'ròu', 'meat, flesh', 'thịt', '肚胖脸腿'],
  ['艸', '艹', 'Thảo', 'cǎo', 'grass', 'cỏ', '草茶花苦'],
  ['虫', '', 'Trùng', 'chóng', 'insect', 'sâu bọ', '蛇蚊虾蛋'],
  ['衣', '衤', 'Y', 'yī', 'clothing', 'quần áo', '裤袜被装'],
  ['言', '讠', 'Ngôn', 'yán', 'speech', 'lời nói', '说话语请'],
  ['貝', '贝', 'Bối', 'bèi', 'shell, valuables', 'vật quý', '贵货费账'],
  ['足', '⻊', 'Túc', 'zú', 'foot', 'chân', '跑跳踢路'],
  ['車', '车', 'Xa', 'chē', 'vehicle', 'xe', '轮转辆软'],
  ['辵', '辶', 'Sước', 'chuò', 'walk', 'chợt đi chợt dừng', '这过还远'],
  ['邑', '阝', 'Ấp', 'yì', 'city (right side)', 'vùng đất', '都那部邮'],
  ['金', '钅', 'Kim', 'jīn', 'metal, gold', 'kim loại, vàng', '钱银铁错'],
  ['門', '门', 'Môn', 'mén', 'gate', 'cửa', '问间闭闲'],
  ['阜', '阝', 'Phụ', 'fù', 'mound (left side)', 'gò đất', '院阳阴队'],
  ['雨', '', 'Vũ', 'yǔ', 'rain', 'mưa', '雪雷零需'],
  ['頁', '页', 'Hiệt', 'yè', 'head, page', 'đầu, trang', '题顺顶颜'],
  ['食', '饣', 'Thực', 'shí', 'eat, food', 'ăn', '饭饿饱馆'],
  ['馬', '马', 'Mã', 'mǎ', 'horse', 'ngựa', '骑驾验骂'],
  ['魚', '鱼', 'Ngư', 'yú', 'fish', 'cá', '鲜鲸鲁鲤'],
  ['鳥', '鸟', 'Điểu', 'niǎo', 'bird', 'chim', '鸡鸭鸣鹅'],
];

// Answered by Hán Việt name (default) or pinyin, picked in Study options or Asteroid Shooter. Same ids, so progress is shared.
const build = (byPinyin) => RAW.map(([glyph, alt, hv, pinyin, en, vi, ex], i) => ({
  id: `r${i + 1}`,
  glyph,
  glyphAlt: alt,
  answer: byPinyin ? pinyin : hv,
  answerSub: `${byPinyin ? hv : pinyin} · ${en} · ${vi}`,
  meanings: `${en}, ${vi}`.replace(/ \(.*?\)/g, '').split(', '), // Asteroid Shooter also takes these: "person", "người"
  examples: [...ex],
}));
// The same radicals as Word Range words, keyed by side id.
export const RADICAL_WORDS = RAW.map(([zh, , hv, pinyin, en, vi]) => ({ zh, hv, pinyin, en, vi }));
export const RADICALS = build(false);
export const RADICALS_PINYIN = build(true);
