/**
 * 祺遇星球 · 第一季 卡池
 * 12 张伙伴卡，四档稀有度：铜 / 银 / 金 / 彩
 * img 由 build 阶段替换为 data-uri，本地预览时走 assets/cards/*.webp
 */

const BRAND = {
  app: '如祺出行',
  campaign: '祺遇星球',
  season: '第一季',
  series: 'S01 · 城市漫游',
  tearHint: '◀ 按住封口向右拖动 ▶',
  packFoot: '5 张卡 · 随机',
  packSpec: 'METAL EDITION',
};

const RARITY = {
  bronze: { key: 'bronze', label: '铜', gems: '◆', rank: 1, word: '铜卡' },
  silver: { key: 'silver', label: '银', gems: '◆◆', rank: 2, word: '银卡' },
  gold: { key: 'gold', label: '金', gems: '◆◆◆', rank: 3, word: '金卡' },
  holo: { key: 'holo', label: '彩', gems: '✦✦✦', rank: 4, word: '彩卡' },
};

// 每张卡的 rig 决定眼睛/嘴的落点，坐标是基于 1:1 角色图的百分比
const CARDS = [
  {
    id: 'mochi', no: '01', name: '绒绒', tag: '暖焰', trait: '出发第一公里',
    rarity: 'bronze', img: 'mochi',
    rig: { eyeL: [35.5, 49.0, 8.6], eyeR: [55.5, 49.0, 8.6], mouth: [46.2, 58.0, 8.2] },
  },
  {
    id: 'voxel', no: '02', name: '方糖', tag: '晶格', trait: '稳稳抵达',
    rarity: 'bronze', img: 'voxel',
    rig: { eyeL: [40.5, 46.5, 8.2], eyeR: [58.5, 45.0, 8.2], mouth: [50.0, 54.8, 7.6] },
  },
  {
    id: 'sprout', no: '03', name: '芽芽', tag: '晨露', trait: '早高峰的一点绿',
    rarity: 'bronze', img: 'sprout',
    rig: { eyeL: [38.0, 52.0, 8.0], eyeR: [55.0, 52.0, 8.0], mouth: [47.0, 60.5, 7.4] },
  },
  {
    id: 'cloudy', no: '04', name: '云仔', tag: '流云', trait: '顺路顺风',
    rarity: 'bronze', img: 'cloudy',
    rig: { eyeL: [37.5, 50.5, 7.8], eyeR: [54.5, 50.5, 7.8], mouth: [46.5, 58.5, 7.2] },
  },
  {
    id: 'blaze', no: '05', name: '焰羽', tag: '炽核', trait: '夜归有光',
    rarity: 'silver', img: 'blaze',
    rig: { eyeL: [38.5, 53.5, 7.8], eyeR: [54.5, 53.5, 7.8], mouth: [47.0, 61.5, 7.0] },
  },
  {
    id: 'ripple', no: '06', name: '潮汐', tag: '深潮', trait: '跨江而行',
    rarity: 'silver', img: 'ripple',
    rig: { eyeL: [39.5, 47.5, 7.4], eyeR: [53.5, 47.5, 7.4], mouth: [46.8, 55.2, 6.8] },
  },
  {
    id: 'amethyst', no: '07', name: '紫棱', tag: '矿晶', trait: '城市的切面',
    rarity: 'silver', img: 'amethyst',
    rig: { eyeL: [38.5, 47.0, 8.2], eyeR: [56.5, 46.0, 8.2], mouth: [48.0, 55.5, 7.4] },
  },
  {
    id: 'saturn', no: '08', name: '星环', tag: '星环', trait: '环城高速',
    rarity: 'gold', img: 'saturn',
    rig: { eyeL: [39.0, 49.5, 7.4], eyeR: [54.0, 48.5, 7.4], mouth: [46.8, 56.8, 6.8] },
  },
  {
    id: 'nebula', no: '09', name: '星涡', tag: '星云', trait: '深夜接驳',
    rarity: 'gold', img: 'nebula',
    rig: { eyeL: [41.5, 46.5, 6.8], eyeR: [53.0, 46.5, 6.8], mouth: [47.5, 53.8, 6.2] },
  },
  {
    id: 'prismix', no: '10', name: '棱光', tag: '原初', trait: '一键出发',
    rarity: 'gold', img: 'mascot',
    rig: { eyeL: [37.5, 45.5, 7.4], eyeR: [54.5, 44.5, 7.4], mouth: [46.2, 52.5, 7.2] },
  },
  {
    id: 'helios', no: '11', name: '曜金', tag: '日冕', trait: '全天候在线',
    rarity: 'gold', img: 'helios',
    rig: { eyeL: [38.5, 47.5, 7.6], eyeR: [55.0, 47.0, 7.6], mouth: [47.0, 55.5, 7.2] },
  },
  {
    id: 'astral', no: '12', name: '星骸', tag: '秘藏', trait: '传说级乘客',
    rarity: 'holo', img: 'astral',
    rig: null,
  },
];

const POOL = {
  bronze: CARDS.filter((c) => c.rarity === 'bronze'),
  silver: CARDS.filter((c) => c.rarity === 'silver'),
  gold: CARDS.filter((c) => c.rarity === 'gold'),
  holo: CARDS.filter((c) => c.rarity === 'holo'),
};

// 单卡掉落权重（%），官方公示口径
const DROP = { bronze: 68, silver: 24, gold: 7.5, holo: 0.5 };

// 兑换档位
const EXCHANGE = [
  { rarity: 'bronze', need: 15, title: '2 元车费立减券', cond: '满 10 元可用', days: 7 },
  { rarity: 'silver', need: 10, title: '5 元车费立减券', cond: '满 20 元可用', days: 7 },
  { rarity: 'gold', need: 5, title: '8 元车费立减券', cond: '满 25 元可用', days: 7 },
  { rarity: 'holo', need: 1, title: '20 元免单券', cond: '抵扣上限 30 元', days: 7 },
];
