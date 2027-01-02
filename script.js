/* =====================================================================
   TENNIS CHAMPIONS 3D
   Разделы файла:
   1. Утилиты и данные      2. Сохранения       3. Звук
   4. Физика мяча           5. Счёт             6. Модель теннисиста
   7. Мир (корты, трибуны)  8. Игрок и ИИ       9. Матч
   10. Управление           11. Интерфейс       12. Главный цикл
   Размеры — в метрах, скорость — в м/с. Ось X — ширина корта, Z — длина.
   ===================================================================== */
(function () {
'use strict';
const T = THREE;

/* ============================ 1. УТИЛИТЫ И ДАННЫЕ ============================ */
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const gauss = () => clamp(Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()), -2.5, 2.5);
const $ = s => document.querySelector(s);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const COURT = { L: 11.885, W: 4.115, D: 5.485, S: 6.40, POST: 6.40, R: 0.0335, WX: 10.6, WZ: 20 };
const netH = x => lerp(0.914, 1.07, clamp(Math.abs(x) / COURT.POST));

const STAT_NAMES = { spd: 'Скорость', pow: 'Сила удара', acc: 'Точность', sta: 'Выносливость' };

/* Теннисисты вымышлены. Характеристики от 1 до 10. */
const CHARS = [
  { id: 'leo', hd: 'leo', bd: 'b_tank', name: 'Лео Маринеску', short: 'Маринеску', cc: 'МДА', style: 'Универсал', ai: 'all', spd: 7, pow: 7, acc: 7, sta: 7, h: 1.85, kit: 0 },
  { id: 'nika', hd: 'nika', name: 'Ника Ветрова', short: 'Ветрова', cc: 'КАЗ', style: 'Быстрые ноги', ai: 'rally', f: 1, spd: 9, pow: 5, acc: 7, sta: 8, h: 1.74, kit: 1 },
  { id: 'matteo', hd: 'matteo', name: 'Маттео Фальконе', short: 'Фальконе', cc: 'ИТА', style: 'Силовой игрок', ai: 'pow', spd: 5, pow: 9, acc: 6, sta: 7, h: 1.93, kit: 2 },
  { id: 'sofia', hd: 'sofia', name: 'София Линдгрен', short: 'Линдгрен', cc: 'ШВЕ', style: 'Снайпер', ai: 'all', f: 1, spd: 7, pow: 6, acc: 9, sta: 6, h: 1.78, kit: 3 },
  { id: 'kenji', hd: 'kenji', name: 'Кендзи Арата', short: 'Арата', cc: 'ЯПО', style: 'Защитник', ai: 'def', spd: 9, pow: 6, acc: 7, sta: 9, h: 1.76, kit: 4, tier: 0 },
  { id: 'amara', hd: 'amara', name: 'Амара Нкоси', short: 'Нкоси', cc: 'ЮАР', style: 'Игра у сетки', ai: 'net', f: 1, spd: 8, pow: 8, acc: 7, sta: 8, h: 1.8, kit: 5, tier: 1 },
  { id: 'viktor', hd: 'viktor', name: 'Виктор Штальберг', short: 'Штальберг', cc: 'ГЕР', style: 'Пушечная подача', ai: 'srv', spd: 7, pow: 10, acc: 8, sta: 7, h: 1.98, kit: 6, tier: 2 },
  { id: 'isabel', hd: 'isabel', name: 'Исабель Корваль', short: 'Корваль', cc: 'ИСП', style: 'Чемпионка', ai: 'all', f: 1, spd: 9, pow: 9, acc: 9, sta: 9, h: 1.82, kit: 7, tier: 3 }
];
const charById = id => (id === 'mine' && mineChar()) || CHARS.find(c => c.id === id) || CHARS[0];

const KITS = [
  { n: 'Белый с красным', shirt: 0xf6f6f2, shorts: 0x22303c, acc: 0xd8342b },
  { n: 'Лимонный', shirt: 0xe6ef4e, shorts: 0xf4f4f0, acc: 0x14503c },
  { n: 'Терракота', shirt: 0xc9512c, shorts: 0x2a2320, acc: 0xffd9a8 },
  { n: 'Небесный', shirt: 0x7cc4ea, shorts: 0xffffff, acc: 0x124a86 },
  { n: 'Чёрно-жёлтый', shirt: 0x202225, shorts: 0x202225, acc: 0xe2f23c },
  { n: 'Коралловый', shirt: 0xff6f61, shorts: 0x5a1433, acc: 0xffffff },
  { n: 'Изумруд', shirt: 0x0f7a55, shorts: 0xf3f3ee, acc: 0xf3f3ee },
  { n: 'Королевский', shirt: 0x2b3fa8, shorts: 0xf7f7f7, acc: 0xf4b63a },
  { n: 'Графит', shirt: 0x3b4148, shorts: 0x1d2024, acc: 0xff7a2f, price: 150 }, { n: 'Мята', shirt: 0xa8ead0, shorts: 0x16453a, acc: 0xffffff, price: 150 }, { n: 'Вишня', shirt: 0x9c1232, shorts: 0xf4f1ea, acc: 0xf6c9d0, price: 220 },
  { n: 'Закат', shirt: 0xff9a3c, shorts: 0x7b2447, acc: 0xffe27a, price: 280 }, { n: 'Лаванда', shirt: 0xc3b2ee, shorts: 0x3b2d6b, acc: 0xffffff, price: 280 }, { n: 'Чемпион', shirt: 0xfbfaf3, shorts: 0xfbfaf3, acc: 0xc99a2e, price: 600 },
  { n: 'Мои цвета', shirt: 0x1f5fd0, shorts: 0xffffff, acc: 0xffd23c, mine: 1 },
  { n: 'Свой набор', shirt: 0xf6f6f2, shorts: 0x22303c, acc: 0xd8342b, mix: 1 } // футболка от одного комплекта, шорты от другого
];
/* Напульсники и мячи из магазина */
const BANDS = [{ n: 'Без напульсников', c: null }, { n: 'Белые', c: 0xffffff, price: 60 }, { n: 'Чёрные', c: 0x1b1d20, price: 60 }, { n: 'Красные', c: 0xd62f2a, price: 80 }, { n: 'Лаймовые', c: 0xc6ee2c, price: 80 }, { n: 'Синие', c: 0x2566d8, price: 80 }, { n: 'Золотые', c: 0xe0a92c, price: 260 }];
const BALLS = [{ n: 'Классический', c: '#d6ec2f', tr: [.93, 1, .55] }, { n: 'Оранжевый', c: '#ff8a2a', tr: [1, .62, .25], price: 120 }, { n: 'Розовый', c: '#ff6fae', tr: [1, .55, .78], price: 120 }, { n: 'Белый', c: '#f6f8f4', tr: [1, 1, 1], price: 160 }, { n: 'Голубой', c: '#54c8ff', tr: [.45, .85, 1], price: 160 }, { n: 'Огненный', c: '#ff4a1c', tr: [1, .38, .08], price: 400 }];
const RACKETS = [
  { n: 'Красная', c: 0xd62f2a }, { n: 'Синяя', c: 0x1b63d6 }, { n: 'Белая', c: 0xf4f4f4 },
  { n: 'Лайм', c: 0xb8e61e }, { n: 'Чёрная', c: 0x1c1c20 }, { n: 'Золотая', c: 0xe0a92c, gold: 1 },
  { n: 'Бирюза', c: 0x17b5a6, price: 120 }, { n: 'Маджента', c: 0xd62d86, price: 120 }, { n: 'Оранж', c: 0xff7a1f, price: 120 }, { n: 'Небо', c: 0x7fd0ff, price: 180 }, { n: 'Хром', c: 0xd5dbe2, metal: 1, price: 350 }, { n: 'Тёмная медь', c: 0xa8552a, metal: 1, price: 350 }
];

/* e — упругость отскока, mu — трение покрытия */
const COURTS = [
  { id: 'hard', n: 'Синий хард', sub: 'Ровный средний отскок', e: .77, mu: .56, irr: .02, in: '#2a64b0', out: '#3f8a68', rows: 13, seat: 0x274a78, wall: '#173a63' },
  { id: 'grass', n: 'Зелёная трава', sub: 'Быстрый и низкий отскок', e: .70, mu: .42, irr: .13, in: '#5c9a3e', out: '#4c8836', rows: 9, seat: 0x1f5a3a, wall: '#174a30' },
  { id: 'clay', n: 'Красный грунт', sub: 'Медленный и высокий отскок', e: .83, mu: .68, irr: .08, in: '#c4623a', out: '#b85a34', rows: 10, seat: 0x7a4a30, wall: '#1f4b39', tier: 0 },
  { id: 'arena', n: 'Центральная арена', sub: 'Ночной матч под прожекторами', e: .76, mu: .53, irr: .02, in: '#24387a', out: '#1b4a58', rows: 22, seat: 0x23263c, wall: '#0c1024', tier: 2 }
];
const courtById = id => COURTS.find(c => c.id === id) || COURTS[0];

/* Боты: семь ступеней. Первое число — сила ИИ */
const BOTS = [
  { lv: -1, n: 'Супер слабый', who: 'Дронов', d: 'Медленно бегает и бьёт тихонько. Для самого первого матча.' },
  { lv: -.5, n: 'Слабый', who: 'Холлис', d: 'Держит мяч в игре, но часто ошибается.' },
  { lv: .5, n: 'Средний', who: 'Салсара', d: 'Уже целится в углы. Нужно побегать.' },
  { lv: 1, n: 'Сильный', who: 'Бергстрём', d: 'Запоминает, куда вы бьёте, и меняет тактику.' },
  { lv: 1.5, n: 'Очень сильный', who: 'Парк-Ли', d: 'Очень быстро бегает и достаёт почти всё.' },
  { lv: 2, n: 'Профессионал', who: 'Кессиди', d: 'Почти не ошибается и наказывает за короткий мяч.' },
  { lv: 2.6, n: 'Легенда', who: 'Корваль', d: 'Самый трудный соперник в игре.' }
];
const LEVELS = BOTS.map(b => [b.lv, b.n]), nearLv = v => BOTS.reduce((a, b) => Math.abs(b.lv - v) < Math.abs(a - v) ? b.lv : a, BOTS[0].lv), LV_MIN = -1, LV_MAX = 2.6;
/* Параметры ИИ для опорных уровней; промежуточные значения интерполируются */
const AI_AT = [-1, 0, 1, 2, 2.6], AI_LV = [
  { move: .43, react: .78, pow: .58, err: 2.6, place: .05, serve: .10, read: 1.1, charge: 0, miss: .37 },
  { move: .70, react: .42, pow: .76, err: 1.75, place: .42, serve: .42, read: .55, charge: .1, miss: .15 },
  { move: .80, react: .25, pow: .93, err: 1.08, place: .78, serve: .70, read: .25, charge: .35, miss: .092 },
  { move: .87, react: .15, pow: .99, err: .76, place: .88, serve: .93, read: .09, charge: .55, miss: .070 },
  { move: .96, react: .08, pow: 1.045, err: .6, place: .95, serve: 1.0, read: .04, charge: .68, miss: .036 }
];
function aiParams(lv) {
  lv = clamp(lv, LV_MIN, LV_MAX); let i = 0; while (i < AI_AT.length - 2 && lv > AI_AT[i + 1]) i++; const f = (lv - AI_AT[i]) / (AI_AT[i + 1] - AI_AT[i]), o = {};
  for (const k in AI_LV[0]) o[k] = lerp(AI_LV[i][k], AI_LV[i + 1][k], f);
  return o;
}

const FORMATS = [
  { id: 'tb', n: 'Тай-брейк', sub: 'до 7 очков, 3–5 мин', sets: 1, games: 0 },
  { id: 'short', n: 'Короткий сет', sub: 'до 3 геймов', sets: 1, games: 3 },
  { id: 'one', n: '1 сет', sub: 'до 6 геймов', sets: 1, games: 6 },
  { id: 'bo3', n: '3 сета', sub: 'до 2 побед в сетах', sets: 2, games: 6 },
  { id: 'bo5', n: '5 сетов', sub: 'до 3 побед в сетах', sets: 3, games: 6 },
  { id: 'game', n: 'Один гейм', sub: 'подачи по очереди: 1–2–2', sets: 1, games: 1, alt: 1 }
];
const fmtById = id => FORMATS.find(f => f.id === id) || FORMATS[1];

const xOpp = (name, short, cc, base, kit, d = {}) => Object.assign({}, charById(base), { id: 'x_' + short, name, short, cc, kit, tier: undefined }, d);
const CAREER = [
  { n: 'Клубный круг', court: 'hard', lv: .1, foes: [
    xOpp('Павел Дронов', 'Дронов', 'БОЛ', 'leo', 6, { style: 'Любитель', hd: 'dronov', bd: undefined, spd: 5, pow: 5, acc: 5, sta: 5 }),
    xOpp('Эмма Холлис', 'Холлис', 'АВС', 'sofia', 1, { hd: 'hollis', spd: 6, pow: 5, acc: 6, sta: 6 }), charById('kenji')],
    reward: 'Кендзи Арата, красный грунт и «Грунтовая серия»' },
  { n: 'Региональный тур', court: 'clay', lv: .7, foes: [
    xOpp('Диего Салсара', 'Салсара', 'АРГ', 'matteo', 3, { style: 'Мотор', ai: 'rally', hd: 'salsara', spd: 7, pow: 7, acc: 6, sta: 8 }),
    xOpp('Юна Парк-Ли', 'Парк-Ли', 'КОР', 'nika', 5, { hd: 'park', spd: 8, pow: 6, acc: 8, sta: 7 }), charById('amara')],
    reward: 'Амара Нкоси и «Травяной Мастерс»' },
  { n: 'Мировая серия', court: 'grass', lv: 1.25, foes: [
    xOpp('Олле Бергстрём', 'Бергстрём', 'НОР', 'viktor', 2, { hd: 'berg', spd: 7, pow: 8, acc: 7, sta: 7 }),
    xOpp('Лейла Хаддар', 'Хаддар', 'МАР', 'sofia', 4, { hd: 'haddar', spd: 8, pow: 7, acc: 8, sta: 8 }), charById('viktor')],
    reward: 'Виктор Штальберг, центральная арена и «Финал чемпионов»' },
  { n: 'Путь на вершину', court: 'arena', lv: 1.85, foes: [
    xOpp('Торн Кессиди', 'Кессиди', 'США', 'matteo', 7, { hd: 'kessidi', bd: 'b_tank', spd: 8, pow: 9, acc: 8, sta: 8 }),
    charById('viktor'), charById('isabel')],
    reward: 'Исабель Корваль и золотая ракетка' }
];
const TOURS = [
  { id: 'club', n: 'Кубок клуба', court: 'hard', lv: .25, pts: 2 },
  { id: 'clay', n: 'Грунтовая серия', court: 'clay', lv: .9, pts: 3, tier: 0 },
  { id: 'grass', n: 'Травяной Мастерс', court: 'grass', lv: 1.4, pts: 4, tier: 1 },
  { id: 'final', n: 'Финал чемпионов', court: 'arena', lv: 2, pts: 6, tier: 2 }
];
/* Дуэли: арена зависит от числа кубков */
const DUEL = [{ at: 0, court: 'hard' }, { at: 120, court: 'grass' }, { at: 300, court: 'clay' }, { at: 550, court: 'arena' }];
/* Сила бота в дуэли растёт медленно: 0 кубков — супер слабый, 1000 — слабый, 3500 — почти средний, 10 000 — сильный. Проиграли — следующий бот ещё немного слабее */
const BUILD = '02.01.2027, 09:49';
const duelLv = c => clamp(-1 + .25 * Math.pow(Math.max(0, c) / 1000, .7) + num(save.duelAdj, -.45, .15, 0), LV_MIN, 1.8);
const duelOf = c => { let i = 0; DUEL.forEach((d, k) => { if (c >= d.at) i = k; }); return i; };
const EMOTES = ['Удачи!', 'Отличный удар!', 'Вот это да!', 'Повезло…', 'Ещё не конец!', 'Спасибо за игру'];
const ROUNDS = ['Четвертьфинал', 'Полуфинал', 'Финал'];

/* ============================ 2. СОХРАНЕНИЯ ============================ */
const KEY = 'tennis-champions-3d-v1';
/* Камеры матча: переключаются в паузе, в настройках и клавишей B */
const CAMS = [['std', 'За игроком'], ['close', 'Ближе'], ['tv', 'ТВ'], ['side', 'Сбоку'], ['top', 'Сверху']], camName = () => (CAMS.find(c => c[0] === save.set.cam) || CAMS[0])[1], nextCam = () => { const L = CAMS.filter(c => c[0] !== 'side' || innerWidth > innerHeight * 1.25), i = L.findIndex(c => c[0] === save.set.cam); save.set.cam = L[(i + 1) % L.length][0]; if (App.match) App.match.camP = null; persist(); };
const DEF_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', hit: 'Space', serve: 'KeyE', top: 'KeyQ', slice: 'KeyF', lob: 'KeyC', drop: 'KeyV' };
const DEF_KEYS2 = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', run: 'ShiftRight', hit: 'Enter', serve: 'KeyL', top: 'Slash', slice: 'Period', lob: 'Comma', drop: 'KeyM' };
const KEY_NAMES = { up: 'Вперёд', down: 'Назад', left: 'Влево', right: 'Вправо', run: 'Быстрый бег', hit: 'Удар', serve: 'Подача', top: 'Топспин', slice: 'Резаный', lob: 'Свеча', drop: 'Укороченный' };
const defaults = () => ({
  chars: ['leo', 'nika', 'matteo', 'sofia'], courts: ['hard', 'grass'], gold: 0,
  ver: 3, rev: 0, bots: {}, prog: {}, hist: [], acad: {}, foes: {}, cg: {}, thist: [], name: '', coins: 0, own: { kits: [], rackets: [], bands: [0], balls: [0] }, ach: {}, st: { matches: 0, sets: 0, games: 0, pts: 0, df: 0, winners: 0, srvMax: 0, tours: 0, pro: 0, dry: 0, fsIn: 0, fsTot: 0, drops: 0, smash: 0, spent: 0 }, cups: 0, cupsBest: 0, streak: 0, swipes: 0, wins: 0, losses: 0, aces: 0, maxSpeed: 0, bestRally: 0,
  career: { tier: 0, foe: 0 }, points: 0, up: { spd: 0, pow: 0, acc: 0, sta: 0 },
  tours: {}, tour: null, records: { serve: 0, machine: 0, rally: 0 },
  me: { char: 'leo', kit: 0, bot: -1, racket: 0, band: 0, ball: 0, model: 0, shoes: 0, socks: 0, hat: 0, emo: 0, entry: 0, aura: 0, fx: 0, banner: 0, frame: 0 }, last: { opp: 'matteo', court: 'hard', lv: 0, fmt: 'short', p2: 'nika' }, seenHelp: 0,
  set: { vol: .8, sfx: .9, mus: .45, music: 1, voice: 1, umpire: 1, comm: 'voice', cvol: .8, talk: 'voice', tvol: .9, feel: 1, hawk: 'auto', intro: 'all', wx: 'auto', quality: 'auto', cam: 'std', rep: 'auto', aim: 'auto', ctl: 'auto', assist: 'help', marker: 1, touch: 'auto', tsize: 1, lefty: 0, one: 0, jsens: 1, msens: 1, txt: 1, contrast: 0, motion: 'auto', fps: 0, eco: 0, gshadow: 'auto', gcrowd: 'auto', gtex: 'auto', gfx: 'auto', dres: 1, tod: 'auto', m2: 'slice', m3: 'top', pos: { por: {}, lan: {} }, keys: Object.assign({}, DEF_KEYS), keys2: Object.assign({}, DEF_KEYS2) }
});
function mergeSave(d, s) {
  for (const k of Object.keys(s)) {
    if (k === '__proto__') continue; if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && s[k] && typeof s[k] === 'object') mergeSave(d[k], s[k]);
    else d[k] = s[k];
  }
  return d;
}
/* Единое хранилище прогресса. Рядом лежит запасная копия с контрольной суммой: если основная запись повреждена, игра поднимется с неё */
const Store = {
  last: 0, note: '', fail: '', warn: null, // warn(текст) — сообщение игроку, если запись не удалась
  sum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); },
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, put(k, v) { try { localStorage.setItem(k, v); if (localStorage.getItem(k) === v) return true; this.why = 'other'; return false; } catch (e) { this.why = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22) ? 'full' : 'deny'; return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } },
  /* Поле неверного типа заменяется начальным значением, остальной прогресс остаётся */
  clean(d, s) { for (const k in d) { const a = d[k], b = s[k]; if (a === null) continue; if (b === undefined || b === null || typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || (typeof a === 'number' && !isFinite(b))) { if (!(k === 'tour' || k === 'cm')) s[k] = a; } else if (typeof a === 'object' && !Array.isArray(a)) this.clean(a, b); } if (!('coins' in d)) return s; s.coins = Math.max(0, Math.round(s.coins)); s.points = Math.max(0, Math.round(s.points)); return this.fix(s, d); },
  /* Смысловая проверка: списки содержат только известные значения, числа в разумных пределах */
  fix(s, d) {
    const ids = (a, L, base) => [...new Set(base.concat(a.filter(x => L.some(c => c.id === x))))], rng = (o, k, a, b, r) => { const v = +o[k]; o[k] = isFinite(v) ? clamp(r ? Math.round(v) : v, a, b) : a; }, obj = o => o && typeof o === 'object' && !Array.isArray(o);
    s.chars = ids(s.chars, CHARS, d.chars); s.courts = ids(s.courts, COURTS, d.courts); rng(s.career, 'tier', 0, 4, 1); rng(s.career, 'foe', 0, 2, 1); if (s.career.max !== undefined) rng(s.career, 'max', 0, 4, 1); for (const k in d.up) rng(s.up, k, 0, 6, 1); for (const k of ['wins', 'losses', 'aces', 'cups', 'cupsBest', 'streak', 'bestRally']) rng(s, k, 0, 1e7, 1); s.name = String(s.name).replace(/[<>]/g, '').slice(0, 16);
    for (const [k, a, b] of [['vol', 0, 1], ['sfx', 0, 1], ['mus', 0, 1], ['voice', 0, 1], ['cvol', 0, 1], ['tvol', 0, 1], ['tsize', .75, 1.3], ['jsens', .5, 1.6], ['msens', .5, 1.6], ['txt', 1, 1.3]]) rng(s.set, k, a, b); for (const K of ['keys', 'keys2']) for (const k in d.set[K]) if (typeof s.set[K][k] !== 'string' || !s.set[K][k]) s.set[K][k] = d.set[K][k];
    const t = s.tour; if (t && !(obj(t) && Array.isArray(t.field) && t.field.length === 8 && Array.isArray(t.rounds) && Array.isArray(t.rounds[t.round]) && TOURS.concat({ id: 's30' }).some(x => x.id === t.id) && t.field.slice(1).every(f => obj(f) && f.id && f.short))) s.tour = null;
    s.hist = s.hist.filter(obj); s.thist = s.thist.filter(obj); if (s.riv !== undefined && !obj(s.riv)) s.riv = {}; if (obj(s.riv)) for (const k of Object.keys(s.riv)) { const q = s.riv[k]; if (!obj(q) || !Array.isArray(q.h) || !isFinite(q.w) || !isFinite(q.l)) delete s.riv[k]; } if (s.world !== undefined && !(obj(s.world) && Array.isArray(s.world.r) && s.world.r.every(isFinite) && isFinite(s.world.me) && Array.isArray(s.world.log))) delete s.world; return s;
  },
  parse(raw) { if (!raw) return null; try { const s = JSON.parse(raw); if (!s || typeof s !== 'object' || Array.isArray(s) || !s.set && s.wins === undefined) return null; return this.clean(defaults(), mergeSave(defaults(), s)); } catch (e) { return null; } },
  load() {
    const raw = this.get(KEY), a = this.parse(raw); this.blank = !raw && !this.get(KEY + '-copy'); if (a) { this.pre(raw); return a; } const c = this.get(KEY + '-copy'), b = c && this.get(KEY + '-sum') === this.sum(c) ? this.parse(c) : null; if (raw) this.put(KEY + '-broken', raw); if (b) this.note = 'Основная запись была повреждена. Прогресс восстановлен из запасной копии.'; if (!b && raw) { const p = this.parse(this.get(KEY + '-pre')); if (p) { this.note = 'Основная запись была повреждена. Прогресс восстановлен из копии прошлой версии.'; return p; } this.note = 'Сохранение повреждено, и рабочей копии нет. Игра начата заново, а повреждённая запись отложена в браузере.'; } return b || defaults();
  },
  /* Запись. Если места не хватило, сначала убираем лишнее (старые черновики, подробности давних матчей), а прежняя запись не трогается, пока новая не легла */
  save() {
    if (this.hold) return true; if (this.blank && !this.late()) { this.fail = 'deny'; clearTimeout(this.tm); this.tm = setTimeout(() => this.save(), 5000); if (this.warn) this.warn('deny'); return false; } save.rev = (save.rev || 0) + 1; let s = JSON.stringify(save), ok = this.put(KEY, s); if (!ok && this.why === 'full') { this.del(KEY + '-broken'); ok = this.put(KEY, s); if (!ok) { save.hist.forEach((h, i) => { if (i > 5) delete h.q; }); s = JSON.stringify(save); ok = this.put(KEY, s); } if (!ok) { save.hist.length = Math.min(save.hist.length, 8); s = JSON.stringify(save); ok = this.put(KEY, s); } }
    clearTimeout(this.tm); if (!ok) { this.fail = this.why || 'other'; this.tm = setTimeout(() => this.save(), 20000); if (this.warn) this.warn(this.fail); return false; } if (this.fail) { this.fail = ''; if (this.warn) this.warn(''); } const t = Date.now(); if (t - this.last > 45000 || t < this.last) this.copy(s); return true;
  },
  /* При запуске браузер не отдал запись, а теперь она есть: берём её, а не пишем пустой прогресс поверх */
  late() {
    if (!this.put(KEY + '-t', '1')) return false; this.del(KEY + '-t'); /* память ещё не читается: писать рано */ this.blank = false; const c = this.get(KEY + '-copy'), s = this.parse(this.get(KEY)) || (c && this.get(KEY + '-sum') === this.sum(c) ? this.parse(c) : null); if (!s) return true;
    for (const k of Object.keys(save)) delete save[k]; Object.assign(save, s); return true;
  },
  /* Копия, сделанная перед первым запуском новой версии */
  pre(raw) { if (raw && !this.get(KEY + '-pre')) { let v = 0; try { v = JSON.parse(raw).ver || 0; } catch (e) { return; } if (v < 3) this.put(KEY + '-pre', raw); } },
  /* Запасная копия, которую игрок может вернуть сам */
  spare() { const c = this.get(KEY + '-copy'); if (c && this.get(KEY + '-sum') === this.sum(c)) { const s = this.parse(c); if (s) return s; } return this.parse(this.get(KEY + '-pre')); },
  copy(s = JSON.stringify(save)) { this.last = Date.now(); if (this.put(KEY + '-copy', s)) this.put(KEY + '-sum', this.sum(s)); },
  /* Перенос на другое устройство: одна строка с контрольной суммой */
  pack() { const s = JSON.stringify(save); return 'TC3D.' + this.sum(s) + '.' + btoa(unescape(encodeURIComponent(s))); },
  unpack(t) { const m = /^TC3D\.([a-z0-9]+)\.([A-Za-z0-9+/=]+)$/.exec(String(t).replace(/\s+/g, '')); if (!m) return null; try { const s = decodeURIComponent(escape(atob(m[2]))); return this.sum(s) === m[1] ? this.parse(s) : null; } catch (e) { return null; } }
};
let save = Store.load(); if (Store.blank) setTimeout(() => { if (Store.blank) Store.save(); }, 300);
/* сохранения первой версии хранили описание соперников целиком — обновляем их по id */
if (save.tour && save.tour.field) save.tour.field = save.tour.field.map(f => f && (CHARS.concat(CAREER.flatMap(s => s.foes)).find(c => c.id === f.id) || f));
/* раньше свайпы были включены у всех; теперь на компьютере по умолчанию клавиатура и мышь */
if (!save.ctlAuto) { save.ctlAuto = 1; if (save.set.ctl === 'swipe') save.set.ctl = 'auto'; }
const persist = () => Store.save();

/* ============================ 3. ЗВУК (синтез, без файлов) ============================ */
const Snd = {
  ctx: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx, g = () => c.createGain();
    this.master = g(); this.sfx = g(); this.mus = g();
    const comp = c.createDynamicsCompressor();
    this.sfx.connect(this.master); this.mus.connect(this.master); this.master.connect(comp); comp.connect(c.destination);
    const n = c.sampleRate * 2, buf = this.noise = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // запись аплодисментов: сотни отдельных хлопков
    const an = c.sampleRate * 4, ab = this.clap = c.createBuffer(2, an, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const a = ab.getChannelData(ch);
      for (let k = 0; k < 900; k++) {
        const s = Math.floor(Math.random() * (an - 900)), v = .05 + Math.random() * .16, len = 200 + Math.random() * 500;
        let lp = 0; const f = .25 + Math.random() * .5;
        for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * f; a[s + i] += lp * v * Math.exp(-i / (len * .22)); }
      }
    }
    // эхо стадиона
    const rl = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, rl, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < rl; i++) { lp += ((Math.random() * 2 - 1) - lp) * .45; a[i] = lp * Math.pow(1 - i / rl, 3.2) * (i < 700 ? 0 : 1); } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = g(); rg.gain.value = .5; this.rev.connect(rg); rg.connect(this.master); this.echo = g(); this.echo.gain.value = .5; this.echo.connect(this.rev); this.sfx.connect(this.echo);
    this.vox = g(); this.vox.connect(this.master); this.pvox = g(); this.pvox.connect(this.master); this.cvox = g(); this.cvox.connect(this.master); const vs = g(); vs.gain.value = .16; this.vox.connect(vs); vs.connect(this.rev); this.netBuf = [0, 1].map(k => this.makeNet(k)); this.q = 0; this.nodes = [];
    this.volumes(); this.startMusic(); this.loadVoice(); this.loadComm(); this.loadWow();
  },
  volumes() {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = save.set;
    this.master.gain.setTargetAtTime(s.vol, t, .03); this.sfx.gain.setTargetAtTime(s.sfx, t, .03); this.vox.gain.setTargetAtTime(s.umpire ? s.voice * 1.1 : 0, t, .03);
    this.pvox.gain.setTargetAtTime(s.tvol, t, .03); this.mus.gain.setTargetAtTime(s.music ? s.mus * (this.duck ? 0 : .5) : 0, t, .25);
  },
  burst(type, freq, q, vol, dec, rate = 1) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.playbackRate.value = rate; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dec);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + dec + .02);
  },
  tone(f0, f1, vol, dec, type = 'sine', at = 0, out) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dec);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + dec);
    o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + dec + .03);
  },
  /* Удар ракетки. Чистый — плотный и звонкий, из центра струн; неточный — сухой щелчок по ободу. p — сила, q — чистота, x и far — где бьют */
  makeHit(k) {
    const sr = this.ctx.sampleRate, n = Math.floor(sr * .30), b = this.ctx.createBuffer(1, n, sr), a = b.getChannelData(0), bad = k > 2, M = bad ? [[262, .55, 40], [640, .5, 62], [1180, .62, 70], [2350, .5, 85], [3700, .26, 110]] : [[118, .85, 30], [212, .75, 34], [438, 1, 27], [566, .8, 24], [905, .30, 44], [1420, .20, 60], [2210, .10, 90]], w = [0, .035, -.03, 0, .06][k]; let l1 = 0, l2 = 0, l3 = 0;
    const ph = M.map(() => Math.random() * .6); for (let i = 0; i < n; i++) { const t = i / sr, N = Math.random() * 2 - 1; let v = 0; M.forEach((m, j) => { const f = m[0] * (1 + w) * (j < 2 && !bad ? 1 + .55 * Math.exp(-t * 70) : 1); v += Math.sin(6.2832 * f * t + ph[j]) * m[1] * Math.exp(-t * m[2]); }); l1 += (N - l1) * .55; l2 += (l1 - l2) * .16; l3 += (N - l3) * .09; a[i] = v * (1 - Math.exp(-t * 2600)) * .55 + (l1 - l2) * Math.exp(-t * (bad ? 150 : 230)) * (bad ? 1.5 : 1.15) + l3 * Math.exp(-t * 60) * (bad ? .5 : 1.5); }
    let m = 0; for (let i = 0; i < n; i++) { a[i] = Math.tanh(a[i] * 1.35) * Math.min(1, (n - i) / (sr * .05)); m = Math.max(m, Math.abs(a[i])); } for (let i = 0; i < n; i++) a[i] *= .96 / m; return b;
  },
  play(b, vol, rate = 1, x = 0, far = 0, off = 0) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; let o = g; s.connect(g); if (far > .2) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lerp(14000, 4200, far); o.connect(f); o = f; } if (x && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(x / 9, -.7, .7); o.connect(p); o = p; } o.connect(this.sfx); s.start(c.currentTime + off); },
  hit(p = .5, q = .7, x = 0, far = 0) { if (!this.ctx) return; this.hb = this.hb || [0, 1, 2, 3, 4].map(k => this.makeHit(k)); const bad = clamp((.52 - q) / .3), v = (.55 + p * .55) * (1 - far * .42), r = lerp(1.10, .90, p) * rnd(.97, 1.03); if (bad < 1) this.play(this.hb[Math.floor(rnd(3))], v * (1 - bad * .8), r, x, far); if (bad > 0) this.play(this.hb[3 + Math.floor(rnd(2))], v * .8 * bad, r * 1.05, x, far); },
  serve(p = .7, x = 0, far = 0) { if (!this.ctx) return; this.hit(.55 + p * .5, .9, x, far); this.burst('bandpass', 2100, .8, .35 * (1 - far * .4), .07); },
  /* Скрип кроссовок, скольжение по грунту, выдох на сильном ударе, стук сердца перед решающим мячом */
  squeak(surf, x = 0, far = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; if (surf === 'clay' || surf === 'grass') { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = surf === 'clay' ? .30 : .14; s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(surf === 'clay' ? 2600 : 1300, t); f.frequency.exponentialRampToValueAtTime(surf === 'clay' ? 1100 : 700, t + d); f.Q.value = .7; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.10 * (1 - far * .6), t + .04); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + d + .02); return; }
    const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f0 = rnd(1500, 2100), d = rnd(.06, .12); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * rnd(1.15, 1.45), t + d); l.frequency.value = rnd(90, 160); lg.gain.value = 160; l.connect(lg); lg.connect(o.frequency); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = f0 * 1.6; f.Q.value = 2.2; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05 * (1 - far * .6), t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(f); f.connect(g); g.connect(this.sfx); o.start(t); l.start(t); o.stop(t + d + .02); l.stop(t + d + .02);
  },
  puff(k = 1, f = 0, far = 0) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; for (const [fr, q, v] of [[f ? 950 : 720, 2.2, .20], [f ? 1900 : 1500, 2.6, .11]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(fr * 1.15, t); b.frequency.exponentialRampToValueAtTime(fr * .75, t + .2); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * k * (1 - far * .6), t + .03); g.gain.exponentialRampToValueAtTime(.0006, t + .22); s.connect(b); b.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + .24); } },
  heart(n = 3) { if (!this.ctx) return; for (let i = 0; i < n; i++) for (const [d, v] of [[0, .5], [.20, .32]]) this.tone(66, 40, v, .16, 'sine', .15 + i * .82 + d); },
  bounce(v = .5) { if (!this.ctx) return; this.burst('lowpass', 900, .7, .35 * v + .08, .06); this.tone(190, 90, .4 * v + .08, .07); },
  /* Удар в сетку: глухой хлопок полотна, шорох ячеек, гул стального троса и дрожь ленты */
  makeNet(tape) {
    const sr = this.ctx.sampleRate, n = Math.floor(sr * 1.3), b = this.ctx.createBuffer(1, n, sr), a = b.getChannelData(0), ks = (f, amp, dmp, br) => { // струна Карплуса — Стронга
      const L = Math.round(sr / f), d = new Float32Array(L); let p = 0; for (let i = 0; i < L; i++) { p += ((Math.random() * 2 - 1) - p) * br; d[i] = p; } for (let i = 0, k = 0; i < n; i++) { const j = (k + 1) % L; a[i] += d[k] * amp * Math.exp(-i / sr * (tape ? 9 : 6.5)); d[k] = (d[k] * .5 + d[j] * .5) * dmp; k = j; } };
    if (tape) { ks(196, .55, .9965, .8); ks(294.5, .35, .996, .9); ks(98, .5, .997, .5); } else { ks(73, .9, .9955, .35); ks(110.5, .5, .995, .4); ks(219, .16, .994, .7); }
    let l1 = 0, l2 = 0, l3 = 0; for (let i = 0; i < n; i++) {
      const t = i / sr, w = Math.random() * 2 - 1; l1 += (w - l1) * .5; l2 += (l1 - l2) * .12; l3 += (w - l3) * .03; const sh = l1 - l2; // шорох полотна
      a[i] += Math.sin(6.2832 * (tape ? 210 : 62 + 70 * Math.exp(-t * 38)) * t) * Math.exp(-t * (tape ? 60 : 17)) * (tape ? .5 : 1.25) + sh * Math.exp(-t * (tape ? 34 : 11)) * (tape ? .7 : .85) * (1 - Math.exp(-t * 700)) + w * Math.exp(-t * 420) * .8 + l3 * Math.exp(-t * 7) * 1.4;
      for (const q of tape ? [.055, .10] : [.07, .125, .19, .27]) if (t > q) a[i] += sh * Math.exp(-(t - q) * 95) * .5 * Math.exp(-q * 4); // лента и стяжка дребезжат
    } let m = 0; for (let i = 0; i < n; i++) { a[i] = Math.tanh(a[i] * 1.5) * Math.min(1, (n - i) / (sr * .2)); m = Math.max(m, Math.abs(a[i])); } for (let i = 0; i < n; i++) a[i] *= .95 / m; return b;
  },
  net(v = 1, tape = false) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.netBuf[tape ? 1 : 0]; s.playbackRate.value = rnd(.93, 1.07); g.gain.value = clamp(.35 + v * .85, .3, 1.25); s.connect(g); g.connect(this.sfx); s.start(); },
  /* --- судья: очередь готовых фраз --- */
  get talking() { return !!this.ctx && this.q > this.ctx.currentTime + .05; },
  async loadVoice() { const d = People.d.voice; if (!this.ctx || !d || this.vb || this.vl) return; this.vl = true; try { const s = atob(d.mp3), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); this.vb = await this.ctx.decodeAudioData(u.buffer); } catch (e) { console.warn('Голос судьи недоступен', e); } },
  /* ids — фразы подряд; o.now — перебить (крик линейного), o.gap — пауза перед фразой */
  say(ids, o = {}) {
    if (!this.ctx || !this.vb || !save.set.umpire) return; const c = this.ctx, T0 = People.d.voice.t, T1 = this.cb ? People.d.comm.t : {}, t0 = c.currentTime; if (o.now) { this.nodes.forEach(n => { try { n.stop(); } catch (e) { } }); this.nodes = []; this.q = 0; }
    let t = Math.max(t0 + (o.now ? .02 : .05), this.q) + (o.gap || 0); for (const id of ids) { const e = T0[id] || T1[id]; if (!e) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = T0[id] ? this.vb : this.cb; g.gain.value = o.now ? 1.15 : 1; s.connect(g); g.connect(this.vox); s.start(t, Math.max(0, e[0] - .03), e[1] + .09); this.nodes.push(s); if (!o.now) (this.chair = this.chair || []).push([t, t + e[1]]); t += e[1] + .12; }
    this.q = t; if (this.nodes.length > 14) this.nodes.splice(0, 6);
  },
  async loadComm() { const d = People.d.comm; if (!this.ctx || !d || this.cb || this.cl2) return; this.cl2 = true; try { const s = atob(d.mp3), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); this.cb = await this.ctx.decodeAudioData(u.buffer); } catch (e) { console.warn('Голос комментатора недоступен', e); } },
  /* Комментатор ждёт, пока судья договорит; если ждать долго, останется только текст */
  comment(id) {
    if (!this.ctx || !this.cb) return; const e = People.d.comm.t[id], c = this.ctx, t0 = c.currentTime, t = Math.max(t0 + .15, this.q + .25); if (!e || t - t0 > 3.2) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.cb; g.gain.value = save.set.cvol; s.connect(g); g.connect(this.cvox); s.start(t, Math.max(0, e[0] - .03), e[1] + .09); this.nodes.push(s); this.q = t + e[1] + .1; this.cN = (this.cN || 0) + 1;
  },
  async loadWow() { const d = People.d.wow; if (!this.ctx || !d || this.wb || this.wl) return; this.wl = true; try { const s = atob(d.mp3), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); this.wb = await this.ctx.decodeAudioData(u.buffer); } catch (e) { console.warn('Голос для ярких розыгрышей недоступен', e); } },
  /* Несколько фраз комментатора подряд; возвращает, через сколько секунд он закончит */
  tell(ids, gap = .2) {
    if (!this.ctx || !this.wb) return 0; const c = this.ctx, T0 = People.d.wow.t, t0 = c.currentTime; let t = Math.max(t0 + .05, this.q || 0) + gap; if (t - t0 > 9) return 0;
    for (const id of ids) { const e = T0[id]; if (!e) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.wb; g.gain.value = save.set.cvol; s.connect(g); g.connect(this.cvox); s.start(t, Math.max(0, e[0] - .03), e[1] + .09); this.nodes.push(s); t += e[1] + .16; } this.q = t; this.tN = (this.tN || 0) + ids.length; return t - t0;
  },
  hush() { if (this.nodes) this.nodes.forEach(n => { try { n.stop(); } catch (e) { } }); this.nodes = []; this.q = 0; this.chair = []; },
  get chairTalks() { if (!this.ctx || !this.chair) return false; const t = this.ctx.currentTime; this.chair = this.chair.filter(x => x[1] > t); return this.chair.some(x => x[0] <= t); },
  whoosh() { if (!this.ctx) return; this.burst('bandpass', 850, 1.4, .13, .16, .8); },
  click() { if (!this.ctx) return; this.tone(660, 880, .16, .07, 'triangle'); },
  back() { if (!this.ctx) return; this.tone(560, 380, .15, .09, 'triangle'); },
  step() { if (!this.ctx) return; this.burst('highpass', 1800, .7, .035, .05); },
  applause(k = 1) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain();
    s.buffer = this.clap; s.loop = true; const d = 1.6 + k * 1.6;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55 * k, t + .3); g.gain.setValueAtTime(.55 * k, t + d * .5); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 3); s.stop(t + d + .05);
    if (k > .7) this.cheer(k);
  },
  cheer(k = 1) {
    const c = this.ctx, t = c.currentTime;
    for (const [f, q] of [[650, 2], [1050, 3], [1500, 4]]) {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true;
      b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * .8, t); b.frequency.linearRampToValueAtTime(f * 1.15, t + .5); b.frequency.linearRampToValueAtTime(f * .85, t + 2);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16 * k, t + .35); g.gain.exponentialRampToValueAtTime(.001, t + 2.2);
      s.connect(b); b.connect(g); g.connect(this.sfx); s.start(t, Math.random()); s.stop(t + 2.3);
    }
  },
  ooh() { if (!this.ctx) return; const c = this.ctx; for (const f of [310, 370, 440]) this.tone(f, f * .72, .035, .7, 'triangle', Math.random() * .08); },
  jingle(win) {
    if (!this.ctx) return;
    (win ? [523, 659, 784, 1047, 784, 1047, 1319] : [440, 415, 349, 294]).forEach((f, i) => { const d = win ? .13 : .27; this.tone(f, f, .24, win ? .4 : .55, 'triangle', i * d); this.tone(f / 2, f / 2, .13, .5, 'sine', i * d); });
  },
  startMusic() {
    let step = 0, next = this.ctx.currentTime + .1; const bpm = 108, s16 = 60 / bpm / 4;
    const ch = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 69]], hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const lead = [0, 2, 3, 1, 2, 0, 3, 2];
    setInterval(() => {
      const c = this.ctx; if (c.state !== 'running') { next = c.currentTime + .1; return; }
      if (next < c.currentTime) next = c.currentTime + .05;
      while (next < c.currentTime + .25) {
        const on = save.set.music && !this.duck;
        if (on) {
          const at = next - c.currentTime, bar = Math.floor(step / 16) % 4, k = step % 16, C = ch[bar], M = this.mus;
          if (k === 0) C.forEach(m => this.pad(hz(m), at, s16 * 15, M));
          if ([0, 3, 6, 10, 12].includes(k)) this.tone(hz(C[0] - 12), hz(C[0] - 12), .34, .24, 'triangle', at, M);
          if (k % 4 === 0) this.tone(130, 42, .5, .16, 'sine', at, M);
          if (k % 4 === 2) this.hat(at, .07, M); if (k === 4 || k === 12) this.hat(at, .16, M, 1700, .12);
          if (k % 2 === 0 && Math.floor(step / 64) % 2) this.tone(hz(C[lead[k / 2]] + 12), hz(C[lead[k / 2]] + 12), .1, .3, 'triangle', at, M);
        }
        step++; next += s16;
      }
    }, 90);
  },
  pad(f, at, len, out) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = rnd(-7, 7); l.type = 'lowpass'; l.frequency.value = 780;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.055, t + .3); g.gain.linearRampToValueAtTime(.0001, t + len);
    o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05);
  },
  hat(at, vol, out, f = 7000, dec = .05) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = 'highpass'; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dec);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dec + .02);
  }
};

/* ============================ 4. ФИЗИКА МЯЧА ============================ */
const G = 9.81, K_DRAG = 0.0196, K_LIFT = 0.0357, R = COURT.R, ALPHA = 0.55;
const A = { x: 0, y: 0, z: 0 };
/* Ускорение: тяжесть + сопротивление воздуха + эффект Магнуса от вращения */
function accel(s) {
  const v = Math.hypot(s.vx, s.vy, s.vz), d = K_DRAG * v;
  A.x = -d * s.vx; A.y = -G - d * s.vy; A.z = -d * s.vz;
  const w = Math.hypot(s.wx, s.wy, s.wz);
  if (w > 1 && v > .5) {
    const cx = s.wy * s.vz - s.wz * s.vy, cy = s.wz * s.vx - s.wx * s.vz, cz = s.wx * s.vy - s.wy * s.vx, c = Math.hypot(cx, cy, cz);
    if (c > 1e-6) { const f = K_LIFT * v * v / (2 + v / (R * w)) / c; A.x += cx * f; A.y += cy * f; A.z += cz * f; }
  }
}
function fly(s, dt) {
  accel(s); const h = dt * dt / 2;
  s.x += s.vx * dt + A.x * h; s.y += s.vy * dt + A.y * h; s.z += s.vz * dt + A.z * h;
  s.vx += A.x * dt; s.vy += A.y * dt; s.vz += A.z * dt;
}
/* Отскок с трением: верхнее вращение ускоряет мяч вперёд, нижнее — тормозит */
function bounceOn(s, e, mu) {
  const vy = Math.abs(s.vy); s.y = R; s.vy = vy * e * clamp(1.05 - vy * .011, .84, 1.02); // быстрый мяч сминается сильнее и отскакивает ниже
  const sx = s.vx + R * s.wz, sz = s.vz - R * s.wx, sl = Math.hypot(sx, sz);
  if (sl > 1e-4) {
    const J = Math.min(mu * (1 + e) * vy, sl * ALPHA / (1 + ALPHA)), fx = -J * sx / sl, fz = -J * sz / sl;
    s.vx += fx; s.vz += fz; s.wx -= fz / (ALPHA * R); s.wz += fx / (ALPHA * R);
  }
  s.wy *= .7;
}
const copyBall = b => ({ x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, wx: b.wx, wy: b.wy, wz: b.wz });

function setLaunch(s, p, v, th, az, top, side) {
  const dx = Math.sin(az), dz = Math.cos(az), c = Math.cos(th) * v;
  s.x = p.x; s.y = p.y; s.z = p.z; s.vx = dx * c; s.vy = Math.sin(th) * v; s.vz = dz * c;
  s.wx = top * dz; s.wy = side; s.wz = -top * dx; return s;
}
const FL = { x: 0, z: 0, t: 0, net: 99, nx: 0 }, TS = {};
function flight(p, v, th, az, top, side) {
  const s = setLaunch(TS, p, v, th, az, top, side), dt = 1 / 90; let t = 0; FL.net = 99; FL.nx = 0;
  while (t < 5) {
    const oz = s.z, oy = s.y, ox = s.x; fly(s, dt); t += dt;
    if (oz * s.z <= 0 && oz !== s.z) { const k = oz / (oz - s.z); FL.net = lerp(oy, s.y, k); FL.nx = lerp(ox, s.x, k); }
    if (s.y <= R && s.vy < 0) { const k = (oy - R) / Math.max(1e-6, oy - s.y); FL.x = lerp(ox, s.x, k); FL.z = lerp(oz, s.z, k); FL.t = t; return FL; }
  }
  FL.x = s.x; FL.z = s.z; FL.t = t; return FL;
}
/* Подбирает начальную скорость и угол так, чтобы мяч прошёл над сеткой и упал в (tx,tz).
   o: speed, top, side, margin (запас над сеткой), theta (фиксированный угол для свечи) */
function solveShot(p, tx, tz, o) {
  const D = Math.hypot(tx - p.x, tz - p.z), az0 = Math.atan2(tx - p.x, tz - p.z);
  const ux = Math.sin(az0), uz = Math.cos(az0); let az = az0, v = o.speed, th = 0;
  const range = (sp, a) => { const f = flight(p, sp, a, az, o.top, o.side || 0); return (f.x - p.x) * ux + (f.z - p.z) * uz; };
  for (let n = 0; n < 22; n++) {
    if (o.theta) {
      let a = 3, b = 40; th = o.theta;
      for (let i = 0; i < 16; i++) { v = (a + b) / 2; range(v, th) < D ? a = v : b = v; }
    } else {
      if (range(v, .8) < D) { v *= 1.1; continue; }
      let a = -.5, b = .8;
      for (let i = 0; i < 15; i++) { th = (a + b) / 2; range(v, th) < D ? a = th : b = th; }
    }
    const f = flight(p, v, th, az, o.top, o.side || 0);
    const lat = (f.x - tx) * uz - (f.z - tz) * ux;
    if (Math.abs(lat) > .06) { az -= lat / D; if (n < 20) continue; }
    if (p.z * tz < 0 && !o.theta && f.net < netH(f.nx) + R + o.margin) { v *= .95; continue; }
    break;
  }
  return { v, th, az };
}
/* Предсказание полёта вперёд (через один отскок) — для ИИ и подсказок */
function predict(b, surf, maxT = 3.5) {
  const s = copyBall(b), out = [], dt = 1 / 60; let bn = b.bounces || 0, first = null;
  for (let t = 0; t < maxT; t += dt) {
    const oz = s.z; fly(s, dt);
    if (oz * s.z < 0 && s.y < netH(s.x) + R && Math.abs(s.x) < COURT.POST) { s.vz *= -.1; s.vx *= .3; s.z = Math.sign(oz) * .04; }
    if (s.y <= R && s.vy < 0) { bounceOn(s, surf.e, surf.mu); bn++; if (!first) first = { x: s.x, z: s.z, t }; if (bn >= 2) { out.end = { x: s.x, z: s.z, t }; break; } }
    out.push({ x: s.x, y: s.y, z: s.z, t, bn, vz: s.vz });
  }
  out.first = first; return out;
}

/* ============================ 5. СЧЁТ ============================ */
class Score {
  constructor(fmt, server = 0) { this.fmt = fmt; this.sets = [[0, 0]]; this.won = [0, 0]; this.pts = [0, 0]; this.gameServer = server; this.tb = fmt.games === 0; this.over = false; this.winner = -1; this.gno = 0; }
  /* тай-брейк и «Один гейм»: первая подача одна, дальше по две */
  get server() { if (!this.tb && !this.fmt.alt) return this.gameServer; const n = this.pts[0] + this.pts[1]; return Math.floor((n + 1) / 2) % 2 ? 1 - this.gameServer : this.gameServer; }
  /* пары: внутри команды подающие чередуются от гейма к гейму (в тай-брейке — от отрезка к отрезку) */
  get serverP() { const n = this.pts[0] + this.pts[1], k = this.gno + (this.tb || this.fmt.alt ? Math.floor((n + 1) / 2) : 0); return this.server + 2 * (Math.floor(k / 2) % 2); }
  get deuceSide() { return (this.pts[0] + this.pts[1]) % 2 === 0; }
  clone() { const s = Object.create(Score.prototype); Object.assign(s, this); s.sets = this.sets.map(a => a.slice()); s.won = this.won.slice(); s.pts = this.pts.slice(); return s; }
  point(w) {
    const l = 1 - w, r = { game: false, set: false, match: false, tb: false }; if (this.over) return r;
    this.pts[w]++; const p = this.pts, need = this.tb ? this.fmt.tbTo || 7 : 4, gap = this.fmt.noad && !this.tb ? 1 : 2;
    if (p[w] < need || p[w] - p[l] < gap) return r;
    const set = this.sets[this.sets.length - 1], wasTb = this.tb, g = this.fmt.games;
    r.game = true; this.lastTb = wasTb || this.fmt.alt ? p.slice() : null; this.pts = [0, 0]; set[w]++;
    this.gameServer = 1 - this.gameServer; this.gno++; this.tb = false;
    if (wasTb || this.fmt.alt || (set[w] >= g && set[w] - set[l] >= 2)) {
      r.set = true; this.won[w]++;
      if (this.won[w] >= this.fmt.sets) { r.match = true; this.over = true; this.winner = w; }
      else { this.sets.push([0, 0]); }
    } else if (set[0] === g && set[1] === g) { this.tb = true; r.tb = true; }
    return r;
  }
  label(i) {
    const a = this.pts[i], b = this.pts[1 - i]; if (this.tb) return String(a);
    if (a >= 3 && b >= 3) return a > b && !this.fmt.noad ? 'AD' : '40';
    return ['0', '15', '30', '40'][Math.min(3, a)];
  }
  call(names) {
    if (this.tb) return `Тай-брейк ${this.pts[0]}:${this.pts[1]}`;
    const [a, b] = this.pts;
    if (a >= 3 && b >= 3) return this.fmt.noad ? 'Решающее очко' : a === b ? 'Ровно (Deuce)' : `Больше (Advantage): ${names[a > b ? 0 : 1]}`;
    if (a === b && a === 0) return '';
    return `${this.label(0)} : ${this.label(1)}`;
  }
  /* Матчбол / сетбол / брейк-пойнт */
  pressure() {
    const rank = [];
    for (let i = 0; i < 2; i++) { const s = this.clone(), srv = this.server, r = s.point(i); rank.push(r.match ? [3, 'Матчбол', i] : r.set ? [2, 'Сетбол', i] : r.game && !this.tb && srv !== i ? [1, 'Брейк-пойнт', i] : [0, '', i]); }
    const m = rank[0][0] >= rank[1][0] ? rank[0] : rank[1]; return m[0] ? { text: m[1], who: m[2] } : null;
  }
}
/* ============================ 2б. ПРЕДМЕТЫ ============================ */
/* Номер предмета в списке хранится в сохранении, поэтому новые добавляются только в конец.
   r — редкость 0–4, price — цена в монетах, src — где получить: s1…s6 — сезонный пропуск, cup1…6 — кубок сезона, lv:N — уровень, ev:… — событие, ach:… — достижение */
const RAR = [['Обычный', '#7f9389'], ['Необычный', '#2f9e55'], ['Редкий', '#2874d8'], ['Эпический', '#9140d6'], ['Легендарный', '#c98a06']];
const rarByPrice = p => p >= 600 ? 4 : p >= 400 ? 3 : p >= 220 ? 2 : 1;
const EMOTES2 = [
  { n: 'Кулак вверх', wv: 0 }, { n: 'Рывок рукой', wv: 1 }, { n: 'Обе руки вверх', wv: 2, price: 120 }, { n: 'Громче, трибуны!', wv: 3, price: 200 }, { n: 'Танец', a: 'dance', price: 450 }, { n: 'Прыжки', a: 'hop', price: 240 }, { n: 'Привет трибунам', a: 'wave', price: 160 },
  { n: 'Поклон', a: 'bow', src: 'lv:20' }, { n: 'Сила', a: 'flex', src: 'ach:win50', r: 3 }
];
const ENTRIES = [{ n: 'Обычный выход' }, { n: 'С приветствием', a: 'wave', price: 180 }, { n: 'Бегом на корт', a: 'fist', v: 4.4, t: 700, price: 260 }, { n: 'Танцуя', a: 'dance', v: 1.9, t: 300, price: 520 }, { n: 'Королевский поклон', a: 'bow', v: 1.7, t: 1300, src: 'lv:40' }];
const AURAS = [{ n: 'Без эффекта' }, { n: 'Белые искры', k: 'spark', c: [0xffffff, 0xdff6ff], price: 220 }, { n: 'Лепестки', k: 'fall', c: [0xff9ec4, 0xffd7e6, 0xffffff], price: 340 }, { n: 'Золотое кольцо', k: 'ring', c: [0xffd24a, 0xfff1b0], price: 650 }, { n: 'Сияние мастера', k: 'column', c: [0xdcf047, 0xffffff, 0x8ff0c0], src: 'lv:80' }];
const FX = [{ n: 'Конфетти', f: 'confetti' }, { n: 'Лаймовый залп', f: 'burst', c: [0xdcf047, 0xffffff], price: 260 }, { n: 'Лепестковый дождь', f: 'rain', c: [0xff8fb8, 0xffd3e2], price: 380 }, { n: 'Фейерверк', f: 'fire', c: [0xff5a3c, 0xffd24a, 0x54c8ff, 0xb58cff], price: 700 }, { n: 'Золотой дождь', f: 'rain', c: [0xffd24a, 0xffb52e, 0xfff3c4], src: 'lv:90' }];
for (const f of FX) if (f.f !== 'confetti') f.f = { k: f.f, c: f.c };
const MODELS = [{ n: 'Классика' }, { n: 'Две половины', pat: 'split', c2: 0xf4f4f4, price: 140 }, { n: 'Кольца', pat: 'rings', c2: 0x1c1c20, price: 220 }, { n: 'Переход в белый', pat: 'fade', c2: 0xffffff, price: 260 }, { n: 'Лаймовые струны', pat: 'tip', c2: 0xdcf047, str: 0xdcf047, price: 420 }, { n: 'Полночь', pat: 'fade', c2: 0x0b1030, str: 0x9fb8ff, src: 'lv:50', r: 3 }, { n: 'Сотня', pat: 'spiral', c2: 0xffd24a, str: 0xffe9a0, glow: .28, src: 'lv:100', r: 4 }];
const SHOES = [{ n: 'Белые' }, { n: 'Чёрные', c: 0x24262a, c2: 0xf2f2f2, price: 80 }, { n: 'Красные', c: 0xc9302a, c2: 0xffffff, price: 120 }, { n: 'Синие', c: 0x2462c4, c2: 0xffffff, price: 120 }, { n: 'Лаймовые', c: 0xc8e632, c2: 0x22303c, price: 200 }, { n: 'Грунтовые', c: 0xc65f35, c2: 0x5a2b18, price: 200 }, { n: 'Золотая подошва', c: 0xf7f4ea, c2: 0xe0a92c, price: 480 }, { n: 'Шаг мастера', c: 0x1b1d3a, c2: 0x7df0ff, src: 'lv:60', r: 3 }];
const SOCKS = [{ n: 'Белые' }, { n: 'Чёрные', c: 0x202226, c2: 0x202226, top: .19, price: 50 }, { n: 'Высокие белые', c: 0xf6f6f4, c2: 0xd8342b, top: .34, price: 70 }, { n: 'Красные', c: 0xc9302a, c2: 0xffffff, top: .22, price: 90 }, { n: 'Синие', c: 0x2462c4, c2: 0xffffff, top: .22, price: 90 }, { n: 'Лаймовые высокие', c: 0xc8e632, c2: 0x22303c, top: .34, price: 160 }];
const HATS = [{ n: 'Без головного убора' }, { n: 'Белая повязка', k: 'band', c: 0xf6f6f2, price: 80 }, { n: 'Красная повязка', k: 'band', c: 0xc9302a, price: 90 }, { n: 'Белая кепка', k: 'cap', c: 0xf2f2ee, price: 150 }, { n: 'Тёмная кепка', k: 'cap', c: 0x22303c, price: 150 }, { n: 'Белый козырёк', k: 'visor', c: 0xf6f6f2, price: 180 }, { n: 'Лаймовая кепка', k: 'cap', c: 0xc8e632, price: 260 }, { n: 'Королевский козырёк', k: 'visor', c: 0xd9a320, src: 'ach:r10', r: 3 }];
/* Баннеры профиля: рисунок собирается из простых фигур */
const BANNERS = [{ n: 'Клубный зелёный', c: ['#17543f', '#0e3d2f', '#dcf047'], p: 'court' }, { n: 'Синий хард', c: ['#2a64b0', '#173a63', '#ffffff'], p: 'court', price: 100 }, { n: 'Грунт', c: ['#c4623a', '#7a2f18', '#ffe0c4'], p: 'waves', price: 100 }, { n: 'Полёт мяча', c: ['#0b6e8c', '#07394a', '#dcf047'], p: 'arc', price: 180 }, { n: 'Сетка', c: ['#2b2f36', '#14161a', '#e8ecf0'], p: 'net', price: 180 }, { n: 'Солнце над кортом', c: ['#ff9a3c', '#8a2f2a', '#ffe27a'], p: 'sun', price: 320 }, { n: 'Аншлаг', c: ['#5a2f8f', '#1f1140', '#ff8fd0'], p: 'dots', price: 420 },
  { n: 'Тридцатый рубеж', c: ['#123c69', '#0a1d36', '#54c8ff'], p: 'rays', src: 'lv:30', r: 2 }, { n: 'Скоростной', c: ['#d0342c', '#4a0d12', '#ffffff'], p: 'speed', src: 'ev:speed', r: 3 }, { n: 'Выходной чемпион', c: ['#17705a', '#06281f', '#ffd24a'], p: 'rays', src: 'ev:weekend', r: 3 }, { n: 'Сотня эйсов', c: ['#2a64b0', '#0c1f44', '#dcf047'], p: 'speed', src: 'ach:ace100', r: 3 }];
/* Рамка портрета и карточки */
const FRAMES = [{ n: 'Простая', c: '#ffffff' }, { n: 'Лаймовая', c: '#dcf047', price: 120 }, { n: 'Терракотовая', c: '#e0713f', price: 120 }, { n: 'Двойная', c: '#54c8ff', d: 1, price: 280 }, { n: 'Бронза', c: '#c98a4b', d: 1, src: 'lv:10', r: 1 }, { n: 'Четыре корта', c: '#e2b13c', d: 2, src: 'ev:slam', r: 4 }];
KITS.push({ n: 'Чёрная пантера', shirt: 0x16171b, shorts: 0x16171b, acc: 0xd6342c, price: 260 }, { n: 'Песок и море', shirt: 0xe9d8b4, shorts: 0x1d6f86, acc: 0xffffff, price: 220 }, { n: 'Малина', shirt: 0xd23a6d, shorts: 0xffffff, acc: 0x5a1433, price: 180 }, { n: 'Семидесятый', shirt: 0x0c1f44, shorts: 0xf3ead2, acc: 0xe2b13c, src: 'lv:70', r: 3 }, { n: 'Форма чемпионов', shirt: 0x5c1230, shorts: 0x1d0a12, acc: 0xffd24a, src: 'ev:champs', r: 4 });
RACKETS.push({ n: 'Слоновая кость', c: 0xefe5cf, price: 140 }, { n: 'Лаванда', c: 0xb9a2ee, price: 180 }, { n: 'Золотая ракетка', c: 0xffc93a, metal: 1, src: 'ev:golden', r: 4 }, { n: 'Изумрудная', c: 0x0f8a5f, metal: 1, src: 'ach:streak10', r: 3 });

/* Шесть тем, каждая длится 30 дней; через полгода они начинаются заново. Слова становятся названиями вещей */
const THEMES = [
  { n: 'Зимний свет', d: 'Иней на трибунах, лёгкий мяч и длинные тени', court: 'hard', cup: 'Кубок зимнего света', c: ['#8fd3f4', '#174a7c', '#eaf8ff'], k: [0xbfe6f7, 0x1b4f86, 0xffffff, 0x0d2547], w: ['Иней', 'Метель', 'Полярная звезда', 'Хрусталь'], emo: { a: 'five', n: 'Дай пять' }, pat: 'fade', bp: 'dots' },
  { n: 'Рыжая пыль', d: 'Долгие розыгрыши и скольжение по грунту', court: 'clay', cup: 'Кубок рыжей пыли', c: ['#ff9a5a', '#8a2f16', '#ffe9d2'], k: [0xe0713f, 0x7a2f18, 0xffe0c4, 0x3a1a10], w: ['Терракота', 'Каньон', 'Пыльная буря', 'Закат'], emo: { a: 'clapr', n: 'Аплодисменты струнами' }, pat: 'wave', bp: 'waves' },
  { n: 'Цветущий сад', d: 'Быстрая трава и белые линии', court: 'grass', cup: 'Садовый кубок сезона', c: ['#8fd16a', '#1d5a34', '#ffd9ea'], k: [0x7ac25a, 0x1f5a3a, 0xffffff, 0xf08fb8], w: ['Клевер', 'Пион', 'Утренняя роса', 'Шмель'], emo: { a: 'laugh', n: 'Счастливый смех' }, pat: 'spiral', bp: 'arc' },
  { n: 'Неоновая ночь', d: 'Прожекторы, музыка и поздние матчи', court: 'arena', cup: 'Кубок неоновой ночи', c: ['#3cf0ff', '#2a1160', '#ff4fc8'], k: [0x1a1440, 0x120c2c, 0x3cf0ff, 0xff4fc8], w: ['Импульс', 'Синтез', 'Ночной город', 'Вспышка'], emo: { a: 'spin', n: 'Вращение ракетки' }, pat: 'rings', glow: .5, bp: 'speed' },
  { n: 'Золотая осень', d: 'Тёплый свет и большие финалы', court: 'clay', cup: 'Кубок золотой осени', c: ['#ffc04a', '#7a1f2e', '#fff0c8'], k: [0xd9912c, 0x5e1a28, 0xfff0c8, 0x9c2a35], w: ['Клён', 'Янтарь', 'Листопад', 'Урожай'], emo: { a: 'point', n: 'Это тебе!' }, pat: 'tip', bp: 'sun' },
  { n: 'Морской бриз', d: 'Солёный ветер и яркое солнце', court: 'hard', cup: 'Кубок морского бриза', c: ['#4fe0c8', '#0b5a73', '#fff2d8'], k: [0x37c9b2, 0x0b5a73, 0xfff2d8, 0xff7a5c], w: ['Прибой', 'Коралл', 'Маяк', 'Парус'], emo: { a: 'hair', n: 'Поправить причёску' }, pat: 'split', bp: 'waves' }
];
THEMES.forEach((t, i) => {
  const s = 's' + (i + 1), [a, b, c, d] = t.k, w = t.w, H = t.c;
  KITS.push({ n: w[0], shirt: a, shorts: b, acc: c, src: s, r: 1 }, { n: w[1], shirt: b, shorts: d, acc: a, src: s, r: 2 }, { n: w[2], shirt: d, shorts: c, acc: a, src: s, r: 3 }, { n: w[3], shirt: c, shorts: a, acc: b, src: s, r: 2 });
  RACKETS.push({ n: w[0], c: a, src: s, r: 1 }, { n: w[2], c: d, metal: 1, src: s, r: 3 }); MODELS.push({ n: w[1], pat: t.pat, c2: c, str: t.glow ? a === 0x1a1440 ? c : a : undefined, glow: t.glow || 0, src: s, r: 4 });
  SHOES.push({ n: w[1], c: a, c2: b, src: s, r: 1 }, { n: w[3], c: d, c2: c, src: s, r: 3 }); SOCKS.push({ n: w[0], c: a, c2: b, top: .24, src: s, r: 1 }, { n: w[2], c: b, c2: c, top: .34, src: s, r: 2 });
  HATS.push({ n: 'Кепка «' + w[3] + '»', k: 'cap', c: a, src: s, r: 2 }, { n: 'Повязка «' + w[1] + '»', k: 'band', c: d, src: s, r: 1 }); BANDS.push({ n: w[0], c: a, src: s, r: 1 }); BALLS.push({ n: w[2], c: H[0], tr: [1, 3, 5].map(q => parseInt(H[0].slice(q, q + 2), 16) / 255), src: s, r: 2 });
  EMOTES2.push(Object.assign({ src: s, r: 3 }, t.emo)); ENTRIES.push({ n: 'Выход «' + w[2] + '»', a: t.emo.a, v: 2, t: 900, src: s, r: 3 }); AURAS.push({ n: w[1], k: ['fall', 'spark', 'fall', 'column', 'fall', 'ring'][i], c: H.map(q => parseInt(q.slice(1), 16)), src: s, r: 3 }); FX.push({ n: w[3], f: { k: ['rain', 'burst', 'rain', 'fire', 'rain', 'burst'][i], c: H.map(q => parseInt(q.slice(1), 16)) }, src: s, r: 4 });
  BANNERS.push({ n: w[0], c: [H[1], H[1], H[0]], p: 'court', src: s, r: 1 }, { n: w[1], c: [H[0], H[1], H[2]], p: t.bp, src: s, r: 2 }, { n: t.n, c: [H[1], '#0a1420', H[0]], p: 'rays', src: s, r: 4 }, { n: t.cup, c: [H[0], H[1], '#ffd24a'], p: 'cup', src: 'cup' + (i + 1), r: 3 }); FRAMES.push({ n: t.n, c: H[0], d: 2, src: s, r: 3 });
});
/* Редкость старых вещей считается по цене */
for (const L of [KITS, RACKETS, BANDS, BALLS, EMOTES2, ENTRIES, AURAS, FX, MODELS, SHOES, SOCKS, HATS, BANNERS, FRAMES]) for (const q of L) if (q.r === undefined) q.r = q.gold ? 4 : q.price ? rarByPrice(q.price) : q.src ? 3 : 0;
/* Частицы: победные эффекты и эффекты выхода */
const FXF = {
  run(w, f, x, z) {
    if (f === 'confetti' || !f) return w.confetti(x, z); const c = f.c, S = (n, g) => { for (let i = 0; i < n; i++) g(i); };
    if (f.k === 'burst') S(3, k => setTimeout(() => S(110, i => { const a = rnd(6.283), v = rnd(2, 7); w.part(x, 1, z, Math.cos(a) * v, rnd(3, 9), Math.sin(a) * v, rnd(1.4, 2.6), pick(c), 6, 1.1); }), k * 420));
    else if (f.k === 'rain') S(300, () => w.part(x + rnd(-7, 7), rnd(4, 13), z + rnd(-6, 6), rnd(-.8, .8), rnd(-1.2, 0), rnd(-.8, .8), rnd(3, 7), pick(c), 1, 1));
    else S(6, k => setTimeout(() => { const X = x + rnd(-7, 7), Y = rnd(5.5, 9), Z = z + (z > 0 ? -1 : 1) * rnd(3, 12), q = pick(c); S(70, i => { const u = rnd(-1, 1), a = rnd(6.283), r = Math.sqrt(1 - u * u), v = rnd(4.5, 6); w.part(X, Y, Z, Math.cos(a) * r * v, u * v + 1, Math.sin(a) * r * v, rnd(1, 1.9), rnd() < .2 ? 0xffffff : q, 2.4, 1.3); }); if (App.match && App.match.mode !== 'demo' && Snd.ctx) Snd.burst('lowpass', 420, .8, .28, .5); }, k * 380));
  },
  aura(w, a, at) {
    if (!a.k) return; const c = a.c; for (let k = 0; k < 26; k++) setTimeout(() => { const [x, z] = at(); for (let i = 0; i < 9; i++) { const u = rnd(6.283), r = a.k === 'ring' ? .75 : rnd(.25, .9), X = x + Math.cos(u) * r, Z = z + Math.sin(u) * r; a.k === 'fall' ? w.part(X * 1 + rnd(-.8, .8), rnd(2.2, 3.4), Z + rnd(-.8, .8), rnd(-.3, .3), -.4, rnd(-.3, .3), rnd(1.5, 2.6), pick(c), .9, 1) : a.k === 'ring' ? w.part(X, .1, Z, 0, 2.4, 0, .8, pick(c), 0, .4) : a.k === 'column' ? w.part(X, rnd(.1, 1.4), Z, 0, rnd(1.4, 3.2), 0, rnd(.7, 1.3), pick(c), -1, .3) : w.part(X, rnd(.4, 2), Z, Math.cos(u) * 1.6, rnd(1, 3), Math.sin(u) * 1.6, rnd(.4, .9), pick(c), 5, .8); } }, k * 90);
  }
};
/* Премиум-вещи: две коллекции. Меняют только внешний вид. src: 'dn' — продаются в премиум-магазине.
   Как и остальные предметы, новые добавляются только в конец */
const PM = { mode: (() => { const m = document.querySelector('meta[name="tc3d-shop"]'); return m && m.content === 'demo' ? 'demo' : ''; })() };
/* Режим автора: включается ключом, который проверяет сервер (см. 06m-adm.js). Всё открыто только на этом устройстве */
const ADM = { on: false, raw: false, key: '' }; try { ADM.key = localStorage.getItem('tc3d-adm') || ''; ADM.on = !!ADM.key && /^http/.test(location.protocol); if (ADM.on) PM.mode = 'demo'; } catch (e) { }
const PREM = [], addPrem = (id, name, c, L) => { const at = {}; for (const k in L) { const [T, q] = L[k]; T.push(Object.assign({ src: 'dn', r: 4 }, q)); at[k] = T.length - 1; }
  PREM.push({ id: id + 'r', set: id, n: `Супер-ракетка «${name}»`, d: 'Светится в игре', p: 1.99, c, it: [['rackets', at.rackets], ['models', at.models]] }, { id: id + 'k', set: id, n: `Супер-форма «${name}»`, d: 'Форма, кроссовки, носки и повязка', p: 1.99, c, it: [['kits', at.kits], ['shoes', at.shoes], ['socks', at.socks], ['hats', at.hats], ['bands', at.bands]] }, { id: id + 'b', set: id, n: `Супер-мяч «${name}»`, d: 'Мяч с ярким следом и салют победы', p: .99, c, it: [['balls', at.balls], ['fx', at.fx]] },
    { id: id + 'all', set: id, all: 1, n: `Набор «${name}»`, d: 'Всё сразу и подарок: эффект выхода и баннер', p: 2.99, c, it: ['rackets', 'models', 'kits', 'shoes', 'socks', 'hats', 'bands', 'balls', 'fx', 'auras', 'banners'].map(k => [k, at[k]]) }); };
addPrem('bolt', 'Молния', ['#39d8ff', '#0b1550', '#e9fbff'], { rackets: [RACKETS, { n: 'Молния', c: 0x14308c, metal: 1 }], models: [MODELS, { n: 'Молния', pat: 'spiral', c2: 0x39d8ff, str: 0xa8f3ff, glow: .3 }], kits: [KITS, { n: 'Молния', shirt: 0x0d1a5c, shorts: 0x0d1a5c, acc: 0x39d8ff }], shoes: [SHOES, { n: 'Молния', c: 0x39d8ff, c2: 0x0d1a5c }], socks: [SOCKS, { n: 'Молния', c: 0x0d1a5c, c2: 0x39d8ff, top: .34 }], hats: [HATS, { n: 'Повязка «Молния»', k: 'band', c: 0x39d8ff }], bands: [BANDS, { n: 'Молния', c: 0x39d8ff }], balls: [BALLS, { n: 'Молния', c: '#7ae9ff', tr: [.22, .85, 1] }], fx: [FX, { n: 'Гроза', f: { k: 'fire', c: [0x39d8ff, 0xffffff, 0x5a7bff] } }], auras: [AURAS, { n: 'Разряд', k: 'column', c: [0x39d8ff, 0xffffff, 0x5a7bff] }], banners: [BANNERS, { n: 'Молния', c: ['#1b2f9a', '#070c30', '#39d8ff'], p: 'speed' }] });
addPrem('dragon', 'Дракон', ['#ff5a24', '#3a0808', '#ffe2a8'], { rackets: [RACKETS, { n: 'Дракон', c: 0x9c1410, metal: 1 }], models: [MODELS, { n: 'Дракон', pat: 'spiral', c2: 0xffb52e, str: 0xffc65c, glow: .3 }], kits: [KITS, { n: 'Дракон', shirt: 0x8c1212, shorts: 0x1a0a0a, acc: 0xffb52e }], shoes: [SHOES, { n: 'Дракон', c: 0x1a0a0a, c2: 0xff5a24 }], socks: [SOCKS, { n: 'Дракон', c: 0x1a0a0a, c2: 0xffb52e, top: .34 }], hats: [HATS, { n: 'Повязка «Дракон»', k: 'band', c: 0xffb52e }], bands: [BANDS, { n: 'Дракон', c: 0xffb52e }], balls: [BALLS, { n: 'Дракон', c: '#ff7a2a', tr: [1, .34, .06] }], fx: [FX, { n: 'Дыхание дракона', f: { k: 'burst', c: [0xff5a24, 0xffb52e, 0xfff0c0] } }], auras: [AURAS, { n: 'Пламя', k: 'column', c: [0xff5a24, 0xffb52e, 0xff2a12] }], banners: [BANNERS, { n: 'Дракон', c: ['#a31a12', '#1d0505', '#ffb52e'], p: 'rays' }] });

/* ============================ 6. МОДЕЛЬ ТЕННИСИСТА ============================
   Тела и лица (слегка мультяшные, перерисованы toon.py) — на основе библиотеки Microsoft Rocketbox (лицензия MIT), файлы people/*.js.
   Анимация процедурная: ноги — цикл бега, руки — инверсная кинематика, кисти держат ракетку,
   глаза следят за мячом, веки моргают, грудная клетка дышит. */
const _c = new T.Color(), _m = new T.Matrix4(), _v = V(), _v2 = V(), _q = new T.Quaternion(), _q2 = new T.Quaternion();
const lin = hex => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const shade = (hex, k) => { const c = lin(hex); return c.map(v => clamp(v * k)); };

/* Склеивает геометрии в одну с вершинными цветами */
function mergeGeo(parts) {
  const P = [], N = [], C = [], U = [];
  for (const [g0, col, mat] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0; if (mat) g.applyMatrix4(mat);
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = Array.isArray(col) ? col : lin(col);
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c[0], c[1], c[2]); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return o;
}
const MX = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
const SPH = (a = 14, b = 10) => new T.SphereGeometry(1, a, b);

/* Загрузка людей: <script> вместо fetch, чтобы игра открывалась и двойным щелчком */
const People = {
  d: {}, wait: {}, ref: {}, seen: {}, tick: 0,
  /* Учёт: кто сейчас на корте. Давно не нужные лица и формы освобождают память и видеопамять, а при встрече загружаются снова из кэша браузера */
  use(n) { this.seen[n] = ++this.tick; }, hold(L) { L.forEach(n => { this.ref[n] = (this.ref[n] || 0) + 1; this.use(n); }); }, drop(L) { L.forEach(n => { this.ref[n] = Math.max(0, (this.ref[n] || 0) - 1); }); },
  keep: ['b_tank', 'b_woman', 'b_jersey', 'h_leo', 'h_sofia', 'b_staff', 'h_ump', 'h_dronov', 'h_berg'],
  trim() {
    const lim = isMobile() ? 4 : 10, L = Object.keys(this.d).filter(n => /^[hb]_/.test(n) && this.d[n] && this.d[n].G && !this.keep.includes(n) && !this.ref[n]).sort((a, b) => (this.seen[a] || 0) - (this.seen[b] || 0)); while (L.length > lim) { const n = L.shift(), d = this.d[n]; for (const k of ['G', 'OG', 'N', 'C', 'O']) if (d[k] && d[k].dispose) d[k].dispose(); delete this.d[n]; delete this.wait[n]; this.freed = (this.freed || 0) + 1; }
  },
  need(names) { return Promise.all([...new Set(names)].map(n => this.one(n))); },
  one(n) {
    this.use(n); if (this.wait[n]) return this.wait[n];
    return this.wait[n] = new Promise((ok, no) => {
      const s = document.createElement('script'), bad = t => { clearTimeout(tm); delete this.wait[n]; s.remove(); no(new Error(t + n)); }, tm = setTimeout(() => bad('Слишком долго загружается people/'), 60000); s.src = `people/${n}.js`; s.onerror = () => bad('Не загрузился файл people/');
      s.onload = async () => { clearTimeout(tm); try { await this.prep(n, this.d[n]); s.remove(); ok(); } catch (e) { delete this.wait[n]; no(e); } }; document.head.appendChild(s);
    });
  },
  img: u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }),
  tex(i, srgb) { const t = new T.Texture(i); if (srgb) t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t; },
  geo(q) {
    const s = atob(q.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const n = q.nv, b = u.buffer, g = new T.BufferGeometry(); let p = 0;
    const pos = new Int16Array(b, 0, n * 3), f = new Float32Array(n * 3); for (let i = 0; i < f.length; i++) f[i] = pos[i] / 32767 * 2; p = n * 6;
    g.setAttribute('position', new T.BufferAttribute(f, 3)); const uv = new Uint16Array(b, p, n * 2); p += n * 4; g.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
    const nr = new Int8Array(b, p, n * 4), nf = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nf[i * 3 + k] = nr[i * 4 + k] / 127; p += n * 4; g.setAttribute('normal', new T.BufferAttribute(nf, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(b, p, n * 4), 4)); p += n * 4; g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b, p, n * 4), 4, true)); p += n * 4 + (n % 2) * 2;
    g.setIndex(new T.BufferAttribute(new Uint16Array(b, p, q.ni), 1)); return g;
  },
  async prep(n, d) {
    if (!d) throw new Error('Пустой файл ' + n); if (d.img) { d.i = await this.img(d.img); d.img = null; return; } if (d.looks) { await Promise.all(Object.values(d.looks).map(async q => { q.i = await this.img(q.m); q.m = null; })); d.G = 1; return; } if (d.mp3 || d.faces || d.courts) return; if (d.joints) this.J = d.joints; const [c, nm, m, o] = await Promise.all([this.img(d.c), this.img(d.n), d.m ? this.img(d.m) : 0, d.o ? this.img(d.o) : 0]);
    d.G = this.geo(d.geo); d.N = this.tex(nm); if (m) { d.ci = this.px(c); d.mi = this.px(m); d.w = c.width; } else d.C = this.tex(c, true); if (n.startsWith('h_')) this.face(d.G, d.G); if (o) { d.OG = this.geo(d.ogeo); if (n.startsWith('h_')) this.face(d.OG, d.G); d.O = this.tex(o, true); } d.geo = d.ogeo = d.c = d.n = d.m = d.o = null;
  },
  /* Мимика: улыбка и брови. Развёртка у всех лиц общая, поэтому уголки губ находим по ней */
  face(g, G) {
    let c = this.fcOf; if (!c || c.G !== G) { const uv = G.attributes.uv, p = G.attributes.position; let b = 9, k = 0; for (let i = 0; i < uv.count; i++) { const d = Math.hypot(uv.getX(i) - .454, uv.getY(i) - .406); if (d < b) { b = d; k = i; } } c = this.fcOf = { G, x: Math.abs(p.getX(k)), y: p.getY(k), z: p.getZ(k) }; }
    const p = g.attributes.position, n = p.count, S = new Float32Array(n * 3), B = new Float32Array(n * 3), w = (x, y, z, cx, cy, cz, r) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r));
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(x), s = Math.sign(x) || 1, i3 = i * 3; if (z > c.z + .045) continue; const inn = clamp(1 - (z - c.z - .012) / .02), k = w(a, y, z, c.x, c.y, c.z, .017) * inn, ch = w(a, y, z, c.x + .014, c.y + .026, c.z + .004, .021), mid = w(a, y, z, 0, c.y, c.z - .008, .014) * inn;
      S[i3] = s * (k * .0100 + ch * .0026); S[i3 + 1] = k * .0125 + ch * .0062 - mid * .0014; S[i3 + 2] = k * .0035 - ch * .0050; const br = w(a, y, z, .030, c.y + .092, c.z - .002, .021); B[i3 + 1] = br * .0062; B[i3 + 2] = -br * .001;
    } g.morphAttributes.position = [new T.BufferAttribute(S, 3), new T.BufferAttribute(B, 3)]; g.morphTargetsRelative = true;
  },
  px(i) { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); },
  /* Перекраска формы по маске и подгонка тона кожи тела к лицу */
  /* Карта ног на развёртке: для каждого пикселя носка и кроссовка известна его высота над кортом */
  feet(d) {
    if (d.ft) return d.ft; const w = d.w, M = d.ft = { h: new Float32Array(w * w), s: new Uint8Array(w * w), m: 1 }, g = d.G.attributes, ix = d.G.index.array, B = this.J.bones, foot = new Set(['footR', 'footL', 'toeR', 'toeL'].map(n => B.indexOf(n))), shin = new Set(['shinR', 'shinL'].map(n => B.indexOf(n))); let sum = 0, cnt = 0;
    const kind = i => { let b = 0, v = -1; for (let q = 0; q < 4; q++) { const e = g.skinWeight.getComponent(i, q); if (e > v) { v = e; b = g.skinIndex.getComponent(i, q); } } return foot.has(b) ? 1 : shin.has(b) ? 2 : 0; };
    for (let t = 0; t < ix.length; t += 3) {
      const a = [ix[t], ix[t + 1], ix[t + 2]], y = a.map(i => g.position.getY(i)); if (Math.min(...y) > .42) continue; const ks = a.map(kind); if (!ks.some(k => k)) continue; const mean = (y[0] + y[1] + y[2]) / 3, shoe = ks.filter(k => k === 1).length > 1 && mean < .115 ? 1 : 2; const u = a.map(i => g.uv.getX(i) * w), v = a.map(i => g.uv.getY(i) * w), x0 = Math.max(0, Math.floor(Math.min(...u) - 1)), x1 = Math.min(w - 1, Math.ceil(Math.max(...u) + 1)), y0 = Math.max(0, Math.floor(Math.min(...v) - 1)), y1 = Math.min(w - 1, Math.ceil(Math.max(...v) + 1)), D = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2]); if (Math.abs(D) < 1e-6) continue; const e = 1.2 / Math.sqrt(Math.abs(D));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const l0 = ((v[1] - v[2]) * (px + .5 - u[2]) + (u[2] - u[1]) * (py + .5 - v[2])) / D, l1 = ((v[2] - v[0]) * (px + .5 - u[2]) + (u[0] - u[2]) * (py + .5 - v[2])) / D, l2 = 1 - l0 - l1; if (l0 < -e || l1 < -e || l2 < -e) continue; const i = py * w + px; if (M.s[i] && !(l0 >= 0 && l1 >= 0 && l2 >= 0)) continue; M.s[i] = shoe; M.h[i] = l0 * y[0] + l1 * y[1] + l2 * y[2]; if (shoe === 1) { sum += d.ci.data[i * 4 + 1]; cnt++; } }
    } M.l = Math.max(30, sum / Math.max(1, cnt)); return M;
  },
  dress(d, k, skin, gear) {
    const w = d.w, c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'), I = x.createImageData(w, w), o = I.data, b = d.ci.data, m = d.mi.data, rgb = h => [h >> 16, h >> 8 & 255, h & 255], S = rgb(k.shirt), H = rgb(k.shorts), A1 = rgb(k.acc), g = [0, 1, 2].map(i => clamp(skin[i] / d.skin[i], .3, 1.3)), SH = gear && gear.shoes ? SHOES[gear.shoes] : null, SO = gear && gear.socks ? SOCKS[gear.socks] : null, F = SH || SO ? this.feet(d) : null, S1 = SH && rgb(SH.c), S2 = SH && rgb(SH.c2), O1 = SO && rgb(SO.c), O2 = SO && rgb(SO.c2);
    for (let i = 0; i < b.length; i += 4) {
      let r = m[i] / 255, h = m[i + 1] / 255, a = m[i + 2] / 255; const fix = Math.min(r, h); r -= fix; h -= fix; const s = clamp(1 - r - h - a - fix), L = b[i + 1] / 226;
      if (F) { const j = i >> 2, z = F.s[j]; if (z === 1 && SH) { const e = clamp(.42 + .58 * b[i + 1] / F.l, .3, 1.35), C = F.h[j] < .021 ? S2 : S1; o[i] = C[0] * e; o[i + 1] = C[1] * e; o[i + 2] = C[2] * e; o[i + 3] = 255; continue; } if (z === 2 && SO && F.h[j] < SO.top) { const kn = (.93 + .07 * Math.sin(F.h[j] * 900)) * clamp(b[i + 1] / (h + r + a > .3 || b[i + 2] > 150 ? 226 : 170), .72, 1.06), C = F.h[j] > SO.top - .028 && F.h[j] < SO.top - .010 ? O2 : O1; o[i] = C[0] * kn; o[i + 1] = C[1] * kn; o[i + 2] = C[2] * kn; o[i + 3] = 255; continue; } }
      for (let q = 0; q < 3; q++) o[i + q] = b[i + q] * (fix + s * g[q]) + (S[q] * r + H[q] * h + A1[q] * a) * L; o[i + 3] = 255;
    } x.putImageData(I, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
  },
  files: ch => ['b_tank', ch.bd || (ch.f ? 'b_woman' : 'b_jersey'), 'h_' + ch.hd].concat(ch.look ? ['h_' + ch.look.face, 'looks'] : [])
};
window.TC3D_DATA = (n, o) => { People.d[n] = o; };

/* Юбка со складками: кости таза и бёдер */
function skirtGeo(k, BI) {
  const pos = [], col = [], si = [], sw = [], idx = [], N = 88, rows = [[1.024, .155, .121, 0], [1.022, .165, .131, 0], [.985, .177, .139, 0], [.980, .175, .138, 0], [.93, .187, .146, .12], [.88, .196, .155, .32], [.82, .212, .172, .5], [.76, .226, .188, .6], [.715, .236, .198, .66], [.700, .239, .201, .68], [.698, .236, .198, .68]], sh = lin(k.shorts), ac = lin(k.acc);
  rows.forEach((r, ri) => { for (let i = 0; i < N; i++) { const a = i / N * 6.28318, d = clamp((ri - 2) / 3), pl = 1 + ([0, .05, .055, .0][i % 4] - .02) * d, x = Math.cos(a), c = ri >= 8 || ri < 3 ? ac : sh, e = .82 + (i % 4 === 0 ? 0 : .2); pos.push(x * r[1] * pl, r[0] + Math.sin(a * 3) * .004 * d, Math.sin(a) * r[2] * pl + .026); col.push(...c.map(v => v * lerp(1, e, d))); const t = smooth(x * 1.3 * .5 + .5), w = r[3]; si.push(BI.pelvis, BI.thighR, BI.thighL, 0); sw.push(1 - w, w * t, w * (1 - t), 0); } });
  for (let q = 0; q < rows.length - 1; q++) for (let i = 0; i < N; i++) { const a = q * N + i, b = q * N + (i + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

let stringTex = null;
function stringsTexture() {
  if (stringTex) return stringTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fdfdf2'; g.lineWidth = 1.7;
  for (let i = 4; i < 128; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  stringTex = new T.CanvasTexture(c); stringTex.anisotropy = 4; return stringTex;
}
/* Рисунок обода: у каждой модели свой переход цвета */
const MODEL_K = { split: t => t > .5 ? 1 : 0, rings: t => Math.floor(t * 9) % 2, fade: t => t, tip: t => t > .82 ? 1 : 0, wave: t => .5 + .5 * Math.sin(t * 16), spiral: (t, a) => Math.floor(t * 6 + a) % 2 ? 1 : 0 };
function buildRacket(def, model) {
  const grp = new T.Group(), c = def.c, P = [];
  const fr = new T.TorusGeometry(1, .075, 8, 34), p = fr.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * .128, p.getY(i) * .166, p.getZ(i) * .155); fr.computeVertexNormals();
  P.push([fr, c, MX(0, .47, 0)]);
  const tb = (a, b, r, col) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), 8); return [g, col, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))]; };
  P.push(tb(V(0, .13, 0), V(.075, .335, 0), .0095, c), tb(V(0, .13, 0), V(-.075, .335, 0), .0095, c));
  P.push([new T.CylinderGeometry(.0165, .0185, .20, 10), 0x1a1a1c, MX(0, .02, 0)], [new T.CylinderGeometry(.013, .016, .05, 10), 0xf2f2f2, MX(0, .135, 0)], [new T.CylinderGeometry(.021, .021, .014, 10), 0x1a1a1c, MX(0, -.082, 0)]);
  const geo = mergeGeo(P), md = MODELS[model] || MODELS[0]; if (md.pat) { const p = geo.attributes.position, q = geo.attributes.color, A = lin(c), B2 = lin(md.c2), f = MODEL_K[md.pat]; for (let i = 0; i < p.count; i++) if (p.getY(i) > .165) { const k = clamp(f(clamp((p.getY(i) - .165) / .48), Math.atan2(p.getX(i), p.getY(i) - .47) / 1.0472 + 3)); q.setXYZ(i, lerp(A[0], B2[0], k), lerp(A[1], B2[1], k), lerp(A[2], B2[2], k)); } }
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: def.gold || def.metal ? .22 : .35, metalness: def.gold || def.metal ? .85 : .25, emissive: md.glow ? md.c2 : 0, emissiveIntensity: md.glow || 0 })); m.castShadow = true; grp.add(m);
  const s = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshStandardMaterial({ map: stringsTexture(), color: md.str || 0xffffff, transparent: true, side: T.DoubleSide, roughness: .5, depthWrite: false })); s.scale.set(.123, .160, 1); s.position.y = .47; grp.add(s);
  return grp;
}

/* Стиль людей: чуть крупнее голова, кисти и кроссовки; свет ложится мягкими ступенями, по краю — светлый контур */
const HEAD_K = 1.20, _sw = new T.Matrix4();
function swell(m, p, x, y, z) { _sw.set(x, 0, 0, p.x * (1 - x), 0, y, 0, p.y * (1 - y), 0, 0, z, p.z * (1 - z), 0, 0, 0, 1); m.multiply(_sw); }
function toonMat(m, rim = 1) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) ); dotNL = mix( dotNL, smoothstep( .04, .30, dotNL ) * .62 + smoothstep( .42, .72, dotNL ) * .30, .78 );'))
      .replace('#include <opaque_fragment>', 'float rimK = pow( 1. - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.2 ); outgoingLight += diffuseColor.rgb * rimK * ' + (rim ? '.50 + diffuseColor.rgb * vec3( .15, .105, .08 )' : '.0') + ';\n' + (rim === 2 ? 'if ( ! gl_FrontFacing ) outgoingLight = vec3( .045, .012, .012 );\n' : '') + '#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'toon' + rim; return m;
}

const DOWN = V(0, -1, 0);
/* Двухкостная ИК: плечо → локоть → кисть, цель в координатах родителя */
const ikA = V(), ikP = V(), ikE = V();
function ik(up, fo, target, a, b, pole) {
  ikA.copy(target).sub(up.position); const L = clamp(ikA.length(), .06, a + b - .004); ikA.normalize();
  const cos = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sin = Math.sqrt(1 - cos * cos);
  ikP.copy(pole).addScaledVector(ikA, -pole.dot(ikA)); if (ikP.lengthSq() < 1e-5) ikP.set(0, 0, 1); ikP.normalize();
  ikE.copy(ikA).multiplyScalar(cos).addScaledVector(ikP, sin); up.quaternion.setFromUnitVectors(DOWN, ikE);
  ikE.multiplyScalar(-a).addScaledVector(ikA, L).normalize().applyQuaternion(_q.copy(up.quaternion).invert()); fo.quaternion.setFromUnitVectors(DOWN, ikE);
}

const Rig = {}; // разметка скелета, общая для мужчин и для женщин
function rigOf(f) {
  const key = f ? 'f' : 'm'; if (Rig[key]) return Rig[key]; const J = People.J[key], P = {}; for (const n in J) P[n] = V(...J[n]); const r = { P, names: People.J.bones, BI: {} }; r.names.forEach((n, i) => { r.BI[n] = i; });
  const dir = (a, b) => P[b].clone().sub(P[a]); r.UA = dir('armR', 'foreR').length(); r.FA = dir('foreR', 'handR').length();
  for (const s of ['R', 'L']) {
    const u = dir('arm' + s, 'fore' + s).normalize(), w = dir('fore' + s, 'hand' + s).normalize(), h = V().crossVectors(u, w).normalize(); // ось локтя
    r['ub' + s] = basis(u, h).invert(); r['fb' + s] = basis(w, h).invert();
    const fd = P['f2a' + s].clone().add(P['f3a' + s]).multiplyScalar(.5).sub(P['hand' + s]).normalize(), kn = dir('f4a' + s, 'f1a' + s); kn.addScaledVector(fd, -kn.dot(fd)).normalize(); const pn = V().crossVectors(kn, fd), cu = dir('f2a' + s, 'f2b' + s); if (pn.dot(cu) < 0) pn.negate();
    const g = kn.clone().multiplyScalar(.74).addScaledVector(fd, .67).normalize(); r['fd' + s] = fd; r['pn' + s] = pn; r['hg' + s] = basis(g, fd).invert(); r['palm' + s] = fd.clone().multiplyScalar(.088).addScaledVector(pn, .030); // точка хвата относительно запястья
    r['curl' + s] = V().crossVectors(fd, pn).normalize(); const td = dir('f0a' + s, 'f0b' + s).normalize(); r['thumb' + s] = V().crossVectors(td, pn.clone().multiplyScalar(.8).addScaledVector(kn, -.6)).normalize();
  } return Rig[key] = r;
}
/* Кватернион, переводящий (X→a, Y→b⊥) */
function basis(a, b, out) { const x = _bx.copy(a).normalize(), y = _by.copy(b).addScaledVector(x, -b.dot(x)); if (y.lengthSq() < 1e-7) y.set(x.y, -x.x, 0.01); y.normalize(); _bz.crossVectors(x, y); _bm.makeBasis(x, y, _bz); return (out || new T.Quaternion()).setFromRotationMatrix(_bm); }
const _bx = V(), _by = V(), _bz = V(), _bm = new T.Matrix4(), ONE = V(1, 1, 1), AX = V(1, 0, 0), AY = V(0, 1, 0);

class Athlete {
  constructor(ch, kit, racket, o2 = {}) {
    this.ch = ch; const k = (typeof kit === 'object' && kit) || KITS[kit] || KITS[0], f = !!ch.f, R0 = this.rg = rigOf(f), P = R0.P; this.root = new T.Group(); this.scale = ch.h / 1.83; const ms = this.ms = ch.h / (f ? 1.735 : 1.805); this.hk = this.scale / ms; this.root.scale.setScalar(ms);
    // управляющий скелет (в координатах модели, вне сцены)
    this.rig = new T.Group(); const b = this.b = {}, mk = (n, par, at, from) => { const q = b[n] = new T.Object3D(); q.position.copy(at); if (from) q.position.sub(from); (par ? b[par] : this.rig).add(q); };
    mk('hips', null, P.pelvis); mk('spine', 'hips', P.spine, P.pelvis); mk('chest', 'spine', P.spine2, P.spine); mk('neck', 'chest', P.neck, P.spine2); mk('head', 'neck', P.head, P.neck);
    for (const s of ['R', 'L']) { mk('clav' + s, 'chest', P['clav' + s], P.spine2); mk('arm' + s, 'clav' + s, P['arm' + s], P['clav' + s]); mk('fore' + s, 'arm' + s, V(0, -R0.UA, 0)); mk('hand' + s, 'fore' + s, V(0, -R0.FA, 0)); mk('thigh' + s, 'hips', P['thigh' + s], P.pelvis); mk('shin' + s, 'thigh' + s, P['shin' + s], P['thigh' + s]); mk('foot' + s, 'shin' + s, P['foot' + s], P['shin' + s]); }
    // кости кожи: матрица кости сразу переводит вершину из исходной позы в текущую
    People.hold(this.held = [...new Set(People.files(ch))]); this.K = R0.names.map(() => { const q = new T.Bone(); q.matrixAutoUpdate = false; this.root.add(q); return q; }); const sk = this.skel = new T.Skeleton(this.K, this.K.map(() => new T.Matrix4())), I = new T.Matrix4();
    const add = (g, m) => { const q = new T.SkinnedMesh(g, m); q.bind(sk, I); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; this.root.add(q); return q; }, D = People.d, bd = D[ch.bd || (f ? 'b_woman' : 'b_jersey')], hd = D['h_' + ch.hd], nv = V(1, 1, 1); this.own = []; const lk = ch.look && D.looks ? People.look(ch) : { C: hd.C, O: hd.O, skin: hd.skin, own: [] }; this.own.push(...lk.own);
    const map = bd.C || People.dress(bd, k, lk.skin, o2); if (!bd.C) this.own.push(map); const mat = q => { const r = q.hair ? 0 : q.inner ? 2 : 1; delete q.hair; delete q.inner; return toonMat(new T.MeshStandardMaterial(Object.assign({ envMapIntensity: .22 }, q)), r); };
    add(bd.G, mat({ map, normalMap: bd.N, normalScale: new T.Vector2(.55, .55), roughness: .92 })); this.faces = [add(hd.G, mat({ map: lk.C, normalMap: hd.N, normalScale: new T.Vector2(.4, .4), roughness: .82, side: T.DoubleSide, shadowSide: T.FrontSide, inner: 1 }))];
    if (hd.OG) { const m = add(hd.OG, mat({ hair: 1,  map: lk.O, alphaTest: .38, side: T.DoubleSide, roughness: .6 })); this.faces.push(m); m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: lk.O, alphaTest: .4 }); }
    if (f && !ch.bd) { const g = skirtGeo(k, R0.BI); this.own.push(g); add(g, mat({ vertexColors: true, roughness: .82, side: T.DoubleSide })); }
    this.racket = buildRacket(RACKETS[racket] || RACKETS[0], o2.model); this.grip = new T.Group(); this.root.add(this.grip); this.grip.add(this.racket);
    const bc = BANDS[o2.band] && BANDS[o2.band].c; if (bc !== null && bc !== undefined) for (const s of ['R', 'L']) { // напульсники сидят на предплечье
      const a = P['fore' + s], h = P['hand' + s], ax = V().subVectors(h, a), L = ax.length(), g = new T.CylinderGeometry(.0385, .0365, .062, 18, 3, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .10 * Math.cos(y / .031 * 1.4); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
      g.applyMatrix4(new T.Matrix4().compose(a.clone().addScaledVector(ax, .84), new T.Quaternion().setFromUnitVectors(V(0, -1, 0), ax.clone().normalize()), V(1, 1, 1))); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: bc, roughness: .9, side: T.DoubleSide })); m.castShadow = true; m.frustumCulled = false; this.K[R0.BI['fore' + s]].add(m);
    }
    const ht = o2.hat && HATS[o2.hat]; if (ht && ht.k) this.K[R0.BI.head].add(headwear(ht.k, hd, P, ht.c)); else if (ch.look && (WEAR[ch.look.wear] || WEAR[0])[1]) this.K[R0.BI.head].add(headwear(WEAR[ch.look.wear][1], hd, P, ch.look.wc));
    this.smile = this.brow = this.aw = 0; this.actN = ''; this.wv = 0; this.ax = this.az = 0; this.miss = 0;
    this.ph = 0; this.crouch = .3; this.w = 0; this.hy = 0; this.breath = rnd(6); this.blink = rnd(1, 4); this.jaw = 0; this.sway = rnd(9); this.uR = V(0, 0, -1); this.uL = V(0, 0, -1); this.q = {}; for (const n of ['upR', 'foR', 'haR', 'upL', 'foL', 'haL', 'pR', 'pL']) this.q[n] = new T.Quaternion(); this.wR = V(); this.wL = V();
    this.sw = { mode: 'idle', s: -1, kind: 'fh', c: V(.7, 1, -.5), type: 'flat' };
  }
  dispose() { if (this.held) { People.drop(this.held); this.held = null; } this.own.forEach(o => o.dispose()); this.skel.dispose(); this.root.traverse(m => { if (m.isMesh) { if (!m.isSkinnedMesh) m.geometry.dispose(); m.material.dispose(); if (m.customDepthMaterial) m.customDepthMaterial.dispose(); } }); if (this.root.parent) this.root.parent.remove(this.root); }
  /* Точка на ладони в мировых координатах (для мяча в руке) */
  palm(s, out) { this.root.updateMatrixWorld(true); const r = this.rg; return out.copy(r['palm' + s]).addScaledVector(r['pn' + s], .022).add(r.P['hand' + s]).applyMatrix4(this.K[r.BI['hand' + s]].matrixWorld); }
  /* st: {fx,fz — скорость в локальных координатах, look:Vector3 локальная цель взгляда, jump, mood} */
  update(dt, st) {
    const b = this.b, sw = this.sw, fx = st.fx || 0, fz = st.fz || 0, spd = Math.hypot(fx, fz), sl = this.sl = damp(this.sl || 0, sw.kind === 'sv' && sw.mode !== 'idle' ? 0 : st.slide || 0, st.slide ? 15 : 9, dt), run = clamp(spd / 6) * (1 - sl * .75), mv = clamp(spd / 1.2) * (1 - sl), hk = this.hk, r = this.rg;
    this.breath += dt * (1 + (st.tired || 0) * 1.3); this.sway += dt; const serve = sw.kind === 'sv', swinging = sw.mode !== 'idle';
    this.w = damp(this.w, swinging ? 1 : 0, swinging ? (sw.mode === 'fwd' ? 40 : 13) : 7, dt); const w = this.w;
    let ang = spd > .15 ? Math.atan2(-fx, -fz) : 0, sign = 1; if (Math.abs(ang) > 1.9) { ang -= Math.sign(ang) * Math.PI; sign = -1; }
    const hipT = clamp(ang, -1.3, 1.3) * clamp(run * 1.5) * (1 - w * .55); 
    // стойка: на подаче — боком к сетке, на ударах — разворот бёдер вместе с замахом
    const foll = sw.mode === 'follow', e1 = clamp(sw.s + 1), hold = st.hold && !swinging, toss = serve && sw.mode === 'prep' ? smooth(clamp(((sw.toss || 0) - .22) / .62)) : 0;
    const st0 = serve && swinging ? (foll ? lerp(-.30, .30, clamp(sw.s)) : lerp(-.95, -.30, smooth(e1))) : hold ? -.70 : swinging && sw.kind !== 'oh' ? (sw.kind === 'bh' ? 1 : -1) * (foll ? -.22 * clamp(sw.s * 1.3) : lerp(.55, .05, e1)) * (1 - run * .65) : swinging ? (foll ? .15 : lerp(-.75, -.1, e1)) * (1 - run * .65) : 0;
    this.hy = damp(this.hy, hipT + st0, foll || sw.mode === 'fwd' || toss && e1 > .02 ? 18 : 11, dt); this.hw = damp(this.hw || 0, hold ? 1 : 0, 8, dt);
    const rel = ang - this.hy, fwd = Math.cos(rel) * sign, lat = -Math.sin(rel) * sign; this.ph += dt * (spd > .15 ? (4.2 + spd * 1.62) * (1 - sl * .85) : 0); const ph = this.ph;
    const win = st.mood === 'win', miss = st.mood === 'miss', sad = st.mood === 'lose' || miss, relaxed = st.mood === 'relax', calm = win || sad || relaxed, still = 1 - mv; this.miss = damp(this.miss, miss ? 1 : 0, 5, dt); this.ax = damp(this.ax, clamp((st.ax || 0) / 26, -1, 1), 8, dt); this.az = damp(this.az, clamp((st.az || 0) / 26, -1, 1), 8, dt); const air = st.jump > .13;
    const cT = air ? .12 : calm ? .06 : serve && swinging ? (foll ? .10 : lerp(lerp(.14, .56, toss), .05, smooth(e1))) : hold ? .16 : lerp(.36, .30, run) + (swinging ? foll ? -.13 : .07 * (1 - e1) : 0) + (sw.kind !== 'oh' && w > .5 && sw.c.y < .7 ? .35 * (.7 - sw.c.y) / .5 : 0);
    this.crouch = damp(this.crouch, cT + sl * .20, serve && swinging && e1 > .02 ? 17 : 8, dt); const pep = st.pep || 0; if (st.act && st.act !== this.actN && this.aw < .25) { this.actN = st.act; this.aT = 0; } this.aw = damp(this.aw, st.act && st.act === this.actN && !swinging ? 1 : 0, 7, dt); this.aT = (this.aT || 0) + dt; const act = this.aw > .02 ? this.actN : '', aw = this.aw, at = this.aT; const c = this.crouch + (act === 'dance' ? (.10 + .09 * Math.sin(at * 13)) * aw : act === 'laugh' ? .04 * aw : act === 'hop' ? (.12 + .11 * Math.sin(at * 12)) * aw : 0), bob = (calm ? .006 : .024 + pep * .020) * Math.sin(this.sway * (calm ? 1.7 : 4.6)) * still, shift = Math.sin(this.sway * (calm ? .7 : 2.3)) * (calm ? .035 : .028) * still * (serve ? .4 : 1) + (act === 'dance' ? Math.sin(at * 6.5) * .085 * aw : 0);
    // ноги
    const A0 = .30 + run * .58, spread = lerp(relaxed || win || sad ? .035 : serve && swinging || hold ? .16 : .17, .02, run), kick = serve && foll ? Math.sin(clamp(sw.s / 1.15) * Math.PI) * w : 0; b.hips.position.y = 0;
    b.hips.rotation.set(-run * .10 * fwd, this.hy + Math.sin(ph) * .13 * run * fwd, Math.cos(ph) * .045 * mv + shift * .5);
    for (const [s, sg, off] of [['R', 1, 0], ['L', -1, Math.PI]]) {
      const p = ph + off, sn = Math.sin(p), cs = Math.cos(p); let tx = c + bob + mv * A0 * sn * fwd + run * .12, tz = sg * spread + mv * A0 * .55 * sn * lat - shift;
      let kx = -(2 * c + 2 * bob) - mv * (.22 + 1.45 * run) * Math.max(0, cs * (fwd < -.3 ? -1 : 1)) - mv * .12, ty = -sg * (calm ? .16 : .10) * (1 - run), lift = 0;
      if (sl > .02) { // торможение и скольжение: ведущая нога вытянута вперёд по ходу, опорная согнута сзади
        const v = Math.max(spd, .6), sx = fx / v, sz = -fz / v, lead = Math.abs(sx) > .45 ? Math.sign(sx) === sg : sg < 0; tz += sl * sg * Math.abs(sx) * (lead ? .52 : .20); tx += sl * sz * (lead ? .42 : -.30); if (lead) kx += sl * .30 * Math.abs(sx); else kx -= sl * .28; }
      if (kick && sg > 0) { tx -= .42 * kick; kx -= .85 * kick; } if (air && !serve) { tx = sg > 0 ? .15 : .55; kx = sg > 0 ? -.55 : -1.1; lift = -.45; } if (calm && !st.sit) { tx += sg * .03; } if (st.sit) { tx = 1.45; kx = -1.42; tz = sg * .07; ty = 0; }
      b['thigh' + s].rotation.set(tx, ty, tz); b['shin' + s].rotation.x = kx; const push = mv * run * Math.max(0, -sn * fwd) * .55; b['foot' + s].rotation.set(clamp(-tx - kx, -.75, .8) * .9 - push + lift, 0, -tz * .8); this['toe' + s] = push;
    }
    // корпус
    let tw = -.45 * this.hw, lean = .12 + run * .10 * fwd + c * .28 - this.az * .20, side = shift * -.4 - this.ax * .22; if (win) lean = -.08; if (sad) lean = .20; if (relaxed) lean = .02; if (st.sit) lean = .04; let hx = 0, hz = 0, hy2 = 0; if (act) { const s1 = Math.sin(at * 6.5); if (act === 'laugh') { lean += (.16 + Math.abs(Math.sin(at * 9)) * .05) * aw; hx = .30 * aw; hz = Math.sin(at * 4) * .08 * aw; } if (act === 'bow') lean += .62 * smooth(Math.sin(clamp(at / 1.7) * Math.PI)) * aw; if (act === 'shrug') { hz = .20 * aw; } if (act === 'think') { hz = -.14 * aw; hx = .10 * aw; hy2 = .22 * aw; } if (act === 'stretch') side += Math.sin(at * 2.1) * .26 * aw; if (act === 'dance') { side -= s1 * .10 * aw; hz = s1 * .12 * aw; } if (act === 'watch') { hx = -.42 * aw; hy2 = .30 * aw; } if (act === 'wave') hz = -.10 * aw; if (act === 'hair') hz = .12 * aw; }
    if (w > .01) {
      const k = sw.s < 0 ? -smooth(-sw.s) : smooth(sw.s); if (sw.kind === 'fh') tw = k < 0 ? 1.0 * k : .75 * k; else if (sw.kind === 'bh') tw = k < 0 ? -1.15 * k : -.6 * k; else tw = k < 0 ? 1.05 * k : .55 * k; if (this.twK !== sw.kind) { this.twK = sw.kind; this.twB = 1; } this.twB = Math.max(0, (this.twB || 0) - dt / .16); this.twA = this.twB > 0 && w > .25 ? lerp(tw, this.twA || 0, this.twB) : tw; tw = this.twA;
      if (sw.kind === 'sv' || sw.kind === 'oh') { lean = lerp(-.24, .40, smooth((sw.s + 1) / 2)); side += -.20 * (1 - Math.abs(sw.s)); } const reach = clamp(Math.abs(sw.c.x) - 1.0, 0, .7); side += -Math.sign(sw.c.x) * reach * .5; tw = lerp(-.45 * this.hw, tw, w); side = lerp(shift * -.4 - this.ax * .22, side, w);
    } const br = Math.sin(this.breath * 2.1) * (.010 + (st.tired || 0) * .022), arm = mv * run * .16 * Math.sin(ph) * (1 - w);
    b.spine.rotation.set(-lean * .55, -this.hy * .45 + tw * .4, side * .5); b.chest.rotation.set(-lean * .45 + br, -this.hy * .55 + tw * .6 - arm, side * .5);
    // взгляд: глаза опережают голову, голова — корпус
    let ly = 0, lx = 0, ex = 0, ey = 0; if (st.look) { const yy = Math.atan2(-st.look.x, -st.look.z) - tw, xx = Math.atan2(st.look.y - 1.62, Math.hypot(st.look.x, st.look.z)) + lean; ly = clamp(yy, -1.15, 1.15); lx = clamp(xx, -.55, .8); this.ly = damp(this.ly || 0, ly, 9, dt); this.lx = damp(this.lx || 0, lx, 9, dt); ey = clamp(yy - this.ly, -.45, .45); ex = clamp(xx - this.lx, -.3, .3); } if (sad) this.lx = damp(this.lx || 0, -.55, 4, dt); if (win) this.lx = damp(this.lx || 0, .22, 4, dt);
    b.neck.rotation.set((this.lx || 0) * .4, (this.ly || 0) * .4, 0); b.head.rotation.set((this.lx || 0) * .6 + Math.sin(this.sway * .9) * .012 + hx + (st.talk ? Math.sin(this.sway * 5.3) * .035 : 0), (this.ly || 0) * .6 + Math.sin(this.sway * .53) * .02 + hy2 + (st.talk ? Math.sin(this.sway * 3.1) * .05 : 0), -side * .6 + hz + (st.talk ? Math.sin(this.sway * 2.3) * .04 : 0));
    // цели рук
    const hr = _a.set(.27, 1.00 + bob * .5, -.34), hl = _b.set(.02, 1.13 + bob * .5, -.50), rd = _d.set(-.50, .58, -.62), rn = _n.set(.6, .1, -.8); let gripL = calm ? 0 : 1 - run;
    if (mv > .05) { const s1 = Math.sin(ph); hr.lerp(_t.set(.33, 1.10 - .10 * s1, -.12 - .27 * s1), run); hl.lerp(_t.set(-.31, 1.10 + .10 * s1, -.12 + .27 * s1), run); rd.lerp(_t.set(-.05, .55, -.8), run); }
    if (relaxed) { hr.set(.285, .86, -.07 + shift * .5); hl.set(-.285, .84, -.05 - shift * .5); rd.set(.10, -.72, -.62); rn.set(1, 0, 0); } if (win) { const j = Math.sin(this.breath * 7) * .05; if (this.wv === 2) { const u = Math.abs(Math.sin(this.breath * 4)) * .10; hr.set(.40, 1.90 + u, -.12); hl.set(-.42, 1.88 + u, -.14); rd.set(.35, .9, -.1); } else if (this.wv === 3) { const u = Math.sin(this.breath * 5) * .16; hr.set(.52, 1.40 + u, -.22); hl.set(-.54, 1.42 + u, -.24); rd.set(.55, .7, -.3); } else if (this.wv) { hr.set(.33, 1.02, -.20); hl.set(-.24, 1.40 + j * 1.8, -.40 - j); rd.set(.15, .35, -.92); } else { hr.set(.36, 1.92 + j, -.10); hl.set(-.30, 1.60 + j, -.36); rd.set(.2, .95, -.1); } } if (sad && this.miss > .5) { hr.set(.31, .84, -.14); hl.set(-.09, 1.60 - .06 * this.miss, -.20); rd.set(.12, -.86, -.45); rn.set(1, 0, 0); } else if (sad) { hr.set(.29, .86, -.12); hl.set(-.13, 1.02, -.17); rd.set(.05, -.93, -.3); rn.set(1, 0, 0); }
    if (st.sit) { hr.set(.16, .70, -.46); hl.set(-.16, .70, -.46); } if (st.stand) { hr.set(.13, .86, .20); hl.set(-.13, .88, .20); } if (st.cheer) { const j = Math.sin(this.breath * 8) * .05; hr.set(.26, 1.58 + j, -.14); hl.set(-.26, 1.58 - j, -.14); } if (st.clap) { const j = Math.abs(Math.sin(this.breath * 5)) * .07; hr.set(.04 + j, 1.12, -.36); hl.set(-.04 - j, 1.12, -.36); } if (st.lift) { const j = Math.sin(this.breath * 3) * .03; if (st.lift !== 3) hl.set(-.17, 1.98 + j, -.12); if (st.lift !== 2) hr.set(.17, 1.98 + j, -.12); if (st.lift === 2) hr.set(.28, 1.05, -.12); if (st.lift === 3) hl.set(-.28, 1.05, -.12); }
    if (act) { // жесты: приветствие, смех, танец, раздумья и прочее
      const L = _al.copy(hl), Rr = _ar.copy(hr), D = _ad.copy(rd), s1 = Math.sin(at * 6.5), sq = Math.abs(Math.sin(at * 7));
      switch (act) {
        case 'wave': L.set(-.42 + Math.sin(at * 9.5) * .11, 1.76, -.20); break; case 'laugh': L.set(-.03, 1.10 + Math.sin(at * 17) * .012, -.25); break; case 'think': L.set(-.075, 1.445, -.265); break;
        case 'shrug': L.set(-.47, 1.16, -.30); Rr.set(.45, 1.12, -.28); D.set(.5, .35, -.75); break; case 'stretch': L.set(-.13, 2.02, -.04); Rr.set(.13, 2.02, -.04); D.set(-.9, .2, 0); break;
        case 'dance': L.set(-.30, 1.24 + s1 * .16, -.34); Rr.set(.32, 1.24 - s1 * .16, -.32); D.set(.25, .8, -.5); break; case 'flex': L.set(-.36, 1.66, -.03); break; case 'point': L.set(-.12, 1.42, -.62); break;
        case 'watch': L.set(-.07, 1.30, -.34); break; case 'hair': L.set(-.13, 1.72, -.06); break; case 'fist': L.set(-.26, 1.30 + sq * .16, -.40); break; case 'five': L.set(-.20, 1.62, -.52); break;
        case 'clapr': Rr.set(.13, 1.10, -.34); D.set(-.42, .82, -.30); L.set(-.24 + sq * .11, 1.42, -.44 + sq * .02); break; case 'spin': Rr.set(.24, 1.10, -.40); D.set(Math.sin(at * 9) * .8, Math.cos(at * 9) * .8, -.55); break; case 'hop': L.set(-.26, 1.10, -.34); break;
      } hl.lerp(L, aw); hr.lerp(Rr, aw); rd.lerp(D, aw); gripL *= 1 - aw;
    }
    if (st.drib !== undefined && !calm) { hl.set(-.25, .80 + st.drib * .20, -.40); hr.set(.25, .98, -.30); rd.set(.10, .30, -.95); gripL = 0; }
    if (serve && !calm && st.drib === undefined && (st.hold || w > .3) && w < .3) { hr.set(.20, 1.06, -.42); hl.set(.02, 1.00, -.46); rd.set(.10, .42, -.9); gripL = 0; }
    { // смена позы (радость, огорчение, ходьба, стойка) — плавный переход рук
      const I = this.il || (this.il = { k: null, t: 0, r: V(), l: V(), d: V(), n: V(), pr: V(), pl: V(), pd: V(), pn: V() }), key = (relaxed ? 1 : win ? 2 + (this.wv || 0) : sad ? miss ? 8 : 9 : 0) + (st.drib !== undefined ? 16 : 0) + (st.hold ? 32 : 0) + (st.sit ? 64 : 0) + (st.stand ? 128 : 0) + (st.cheer ? 256 : 0) + (st.clap ? 512 : 0) + (st.lift || 0) * 1024 + (win && this.miss > .5 ? 0 : sad && this.miss > .5 ? 8192 : 0);
      if (I.k !== null && I.k !== key) { I.t = 1; I.r.copy(I.pr); I.l.copy(I.pl); I.d.copy(I.pd); I.n.copy(I.pn); } I.k = key; rd.normalize();
      if (I.t > 0) { I.t = Math.max(0, I.t - dt / .28); const u = smooth(I.t), m = u * (1 - u) * 4; hr.lerp(I.r, u); hl.lerp(I.l, u); hr.z -= .12 * m; rd.lerp(I.d, u); rd.z -= .3 * m; rd.normalize(); rn.lerp(I.n, u); }
      I.pr.copy(hr); I.pl.copy(hl); I.pd.copy(rd); I.pn.copy(rn);
    }
    if (w > .01) { this.swingPose(w, hr, hl, rd, rn, dt); gripL = lerp(gripL, sw.kind === 'bh' && sw.type !== 'slice' && sw.type !== 'drop' ? 1 : 0, w); } hr.multiplyScalar(hk); hl.multiplyScalar(hk); rd.normalize();
    // ракетка не проходит сквозь корпус и голову: точки обода выталкиваются наружу
    for (let it = 0; it < 2; it++) for (let y = .18; y < .66; y += .15) { const py = hr.y + rd.y * y, hd = py > 1.50 && py < 1.86; if (py < .80 || py > 1.86) continue; const cz = -lean * Math.max(0, py - 1.0) * .8 - (hd ? .03 : 0), px = hr.x + rd.x * y, pz = hr.z + rd.z * y - cz, D = Math.hypot(px, pz), need = hd ? .185 : .255; if (D < need) { const k = (need - D) / Math.max(D, .02); hr.x += px * k; hr.z += pz * k; if (D < .02) hr.z -= need; } }
    // постановка стоп на землю
    this.rig.updateMatrixWorld(true); let low = 9; for (const s of ['R', 'L']) { const m = b['foot' + s].matrixWorld; _v.set(0, -.098, .055).applyMatrix4(m); low = Math.min(low, _v.y); _v.set(0, -.098, -.17).applyMatrix4(m); low = Math.min(low, _v.y); }
    this.hipY = this.hipY === undefined ? -low : damp(this.hipY, -low, 28, dt); b.hips.position.set(st.sit ? 0 : shift * .5, st.sit ? .60 : this.hipY, r.P.pelvis.z);
    // плечевой пояс поднимается вместе с рукой
    for (const [s, h, sg] of [['R', hr, 1], ['L', hl, -1]]) { const up = clamp((h.y - 1.45) / .5) + (act === 'shrug' ? .55 * aw : act === 'laugh' ? (.18 + Math.sin(at * 17) * .12) * aw : 0); b['clav' + s].rotation.set(0, sg * clamp((-h.z - .3) * .5, 0, .22), sg * (up * .42 - .02 * br)); } this.rig.updateMatrixWorld(true);
    this.hand('R', hr, rd, 1, dt); this.hand('L', hl, rd, gripL, dt);
    // ракетка в ладони
    rn.addScaledVector(rd, -rn.dot(rd)).normalize(); _x.crossVectors(rd, rn).normalize(); _m.makeBasis(_x, rd, rn); this.grip.quaternion.setFromRotationMatrix(_m); this.grip.position.copy(this.gp);
    // лицо
    this.blink -= dt; const hitNow = sw.mode === 'follow' && sw.s < .5 && w > .5; if (this.blink < -.16) this.blink = rnd(1.4, 4.6); const joy = st.joy !== undefined ? st.joy : win ? .7 : relaxed ? .55 : miss ? .05 : sad ? 0 : .30; this.smile = damp(this.smile, hitNow || sw.mode === 'fwd' ? .15 : act === 'laugh' ? 1.15 : joy, 6, dt); this.brow = damp(this.brow, hitNow ? .15 : st.brow !== undefined ? st.brow : act === 'shrug' || act === 'wave' ? .9 : win ? .7 : sad ? .5 : .45 + (st.talk ? .5 + Math.sin(this.sway * 2.9) * .5 : 0), 8, dt); for (const q of this.faces) if (q.morphTargetInfluences) { q.morphTargetInfluences[0] = this.smile * .72; q.morphTargetInfluences[1] = this.brow; }
    const lid = act === 'laugh' ? .62 * aw : miss ? .5 : this.blink < 0 ? Math.sin(clamp(-this.blink / .16) * Math.PI) : hitNow ? .35 : 0; this.jaw = damp(this.jaw, st.talk ? (typeof st.talk === 'number' ? .015 + .17 * st.talk : .03 + .11 * Math.abs(Math.sin(this.breath * 19))) : act === 'laugh' ? .13 + .05 * Math.sin(at * 17) : hitNow ? .16 : win ? .085 + Math.sin(this.breath * 5) * .03  : .004 + (joy > .7 ? .03 : 0) + (st.tired || 0) * .05, st.talk ? 26 : 16, dt);
    this.skin(lid, ex, ey);
  }
  /* Рука: ИК до запястья, поворот кисти под рукоять, скрутка предплечья */
  hand(s, target, rd, grip, dt) {
    const b = this.b, r = this.rg, R1 = s === 'R', sg = R1 ? 1 : -1, up = b['arm' + s], fo = b['fore' + s], Q = this.q, w = R1 ? this.wR : this.wL, u = R1 ? this.uR : this.uL, cl = b['clav' + s].matrixWorld, hq = Q['ha' + s];
    _m.copy(cl).invert(); w.copy(target); if (Q['i' + s]) w.sub(_v.copy(r['palm' + s]).applyQuaternion(hq));
    for (let it = 0; it < 2; it++) {
      ik(up, fo, _v2.copy(w).applyMatrix4(_m), r.UA, r.FA, _p.set(sg * .62, -.85, .42)); up.updateMatrixWorld(true);
      _s.setFromMatrixPosition(up.matrixWorld); _e.setFromMatrixPosition(fo.matrixWorld); _h.setFromMatrixPosition(b['hand' + s].matrixWorld); const ua = _e2.copy(_e).sub(_s).normalize(), fa = _h2.copy(_h).sub(_e).normalize();
      _hn.crossVectors(ua, fa); if (_hn.lengthSq() < .004) { _t2.set(sg * .62, -.85, .42); _hn.crossVectors(_t2, ua); } _hn.normalize();
      basis(ua, _hn, Q['up' + s]).multiply(r['ub' + s]); basis(fa, _hn, Q['fo' + s]).multiply(r['fb' + s]);
      // желаемая ориентация кисти: ось рукояти совпадает с осью ракетки, пальцы продолжают предплечье
      _t.copy(fa).addScaledVector(rd, -fa.dot(rd)); const l = _t.length(); if (l > .12) { _t.divideScalar(l); if (it === 0) u.lerp(_t, clamp(dt * 14 + .02)); } u.addScaledVector(rd, -u.dot(rd)); if (u.lengthSq() < 1e-4) u.set(rd.y, -rd.x, .1); u.normalize();
      basis(rd, u, hq).multiply(r['hg' + s]); if (grip < 1) hq.slerp(Q['fo' + s], 1 - grip); Q['i' + s] = 1; w.copy(target).sub(_v.copy(r['palm' + s]).applyQuaternion(hq));
    }
    // запястье не гнётся дальше естественного предела
    const d = _q.copy(hq).multiply(_q2.copy(Q['fo' + s]).invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); const tw = 2 * Math.atan2(d.x * _h2.x + d.y * _h2.y + d.z * _h2.z, d.w), t = clamp(Math.atan2(Math.sin(tw), Math.cos(tw)), -2.2, 2.2);
    Q['fo' + s].premultiply(_q2.setFromAxisAngle(_h2, t * .62)); Q['up' + s].premultiply(_q2.setFromAxisAngle(_e2, t * .16)); this['g' + s] = grip; if (R1) this.gp = (this.gp || V()).copy(_h).add(_v.copy(r.palmR).applyQuaternion(hq)); (this['S' + s] = this['S' + s] || V()).copy(_s); (this['E' + s] = this['E' + s] || V()).copy(_e); (this['H' + s] = this['H' + s] || V()).copy(_h);
  }
  set(n, q, p, pb) { const m = this.K[this.rg.BI[n]].matrix; m.compose(p, q, ONE); const e = m.elements, x = pb.x, y = pb.y, z = pb.z; e[12] -= e[0] * x + e[4] * y + e[8] * z; e[13] -= e[1] * x + e[5] * y + e[9] * z; e[14] -= e[2] * x + e[6] * y + e[10] * z; return m; }
  skin(lid, ex, ey) {
    const b = this.b, r = this.rg, P = r.P, BI = r.BI, K = this.K, W = (n, d, pb) => { b[d].matrixWorld.decompose(_v, _q, _v2); return this.set(n, _q, _v, pb); }, turn = (n, par, piv, ax, a) => { const m = K[BI[n]].matrix; _q.setFromAxisAngle(ax, a); _m.compose(piv, _q, ONE); const e = _m.elements, x = piv.x, y = piv.y, z = piv.z; e[12] -= e[0] * x + e[4] * y + e[8] * z; e[13] -= e[1] * x + e[5] * y + e[9] * z; e[14] -= e[2] * x + e[6] * y + e[10] * z; m.multiplyMatrices(K[BI[par]].matrix, _m); };
    W('pelvis', 'hips', P.pelvis); W('spine', 'spine', P.spine); W('spine2', 'chest', P.spine2); W('neck', 'neck', P.neck); W('head', 'head', P.head); swell(K[BI.head].matrix, P.head, HEAD_K, HEAD_K, HEAD_K);
    b.spine.matrixWorld.decompose(_v, _q, _v2); b.chest.matrixWorld.decompose(_v2, _q2, _t); _q.slerp(_q2, .5); this.set('spine1', _q, _v.lerp(_v2, .5), _t.copy(P.spine).lerp(P.spine2, .5));
    turn('jaw', 'head', P.jaw, AX, -this.jaw); for (const s of ['L', 'R']) { const e = P['eye' + s]; turn('lidT' + s, 'head', e, AX, -lid * .60 + ex * .45); turn('lidB' + s, 'head', e, AX, lid * .15 + ex * .18 + Math.max(0, this.smile) * .13); const m = K[BI['eye' + s]].matrix; _q.setFromEuler(_eu.set(ex, ey, 0)); _m.compose(e, _q, ONE); const q = _m.elements; q[12] -= q[0] * e.x + q[4] * e.y + q[8] * e.z; q[13] -= q[1] * e.x + q[5] * e.y + q[9] * e.z; q[14] -= q[2] * e.x + q[6] * e.y + q[10] * e.z; m.multiplyMatrices(K[BI.head].matrix, _m); }
    for (const s of ['R', 'L']) {
      const Q = this.q; W('clav' + s, 'clav' + s, P['clav' + s]); this.set('arm' + s, Q['up' + s], this['S' + s], P['arm' + s]); this.set('fore' + s, Q['fo' + s], this['E' + s], P['fore' + s]); this.set('hand' + s, Q['ha' + s], this['H' + s], P['hand' + s]); swell(K[BI['hand' + s]].matrix, P['hand' + s], 1.13, 1.13, 1.13);
      const g = lerp(.38, 1.18, this['g' + s]); for (let f = 1; f < 5; f++) { turn(`f${f}a${s}`, 'hand' + s, P[`f${f}a${s}`], r['curl' + s], g * (1 + (f - 2) * .05)); turn(`f${f}b${s}`, `f${f}a${s}`, P[`f${f}b${s}`], r['curl' + s], g * 1.12); } turn('f0a' + s, 'hand' + s, P['f0a' + s], r['thumb' + s], g * .42); turn('f0b' + s, 'f0a' + s, P['f0b' + s], r['thumb' + s], g * .5);
      W('thigh' + s, 'thigh' + s, P['thigh' + s]); W('shin' + s, 'shin' + s, P['shin' + s]); W('foot' + s, 'foot' + s, P['foot' + s]); swell(K[BI['foot' + s]].matrix, P['foot' + s], 1.16, 1, 1.12); turn('toe' + s, 'foot' + s, _t2.set(P['toe' + s].x, .02, P['toe' + s].z), AX, (this['toe' + s] || 0) * .9);
    } this.root.matrixWorldNeedsUpdate = true;
  }
  swingPose(w, hr, hl, rd, rn, dt) {
    const sw = this.sw, s = sw.s, c = sw.c, K = SW[sw.kind], sl = sw.type === 'slice' || sw.type === 'drop', tp = sw.type === 'top' || sw.type === 'lob', bh = sw.kind === 'bh', over = sw.kind === 'sv' || sw.kind === 'oh';
    _cd.set(bh ? -.88 : .88, clamp((c.y - 1.0) * .9, -.75, .55), -.12); if (over) _cd.set(.10, .97, -.16); _cd.normalize();
    _ch.copy(c).addScaledVector(_cd, -.47); const back = _bh.copy(K.b[0]), bd = _bd.copy(K.b[1]), fol = _fh.copy(K.f[0]), fd = _fd.copy(K.f[1]);
    if (!over) { if (sl) { back.y += .38; fol.y -= .55; fol.z -= .2; fd.y -= .8; } if (tp) { back.y -= .28; fol.y += .15; } back.y += (c.y - 1) * .35; }
    if (s < 0) {
      const k = smooth(1 + s); // замах → контакт
      if (over) { // петля за спиной
        const m = 4 * k * (1 - k); hrT.lerpVectors(back, _ch, k); hrT.y -= m * .10; rdT.lerpVectors(bd, _cd, k); rdT.y -= m * 1.5; rdT.z += m * .7; hrT.x += m * .11;
      } else { hrT.lerpVectors(back, _ch, k); hrT.z += 4 * k * (1 - k) * .06; hrT.x += (bh ? -1 : 1) * 4 * k * (1 - k) * .12; rdT.lerpVectors(bd, _cd, k); }
    } else {
      const k = smooth(Math.min(1, s * 1.15)); hrT.lerpVectors(_ch, fol, k); hrT.z -= 4 * k * (1 - k) * .16; rdT.lerpVectors(_cd, fd, k); rdT.z -= 4 * k * (1 - k) * .7;
    }
    // смена удара посреди замаха (справа ↔ слева, конец прошлого удара → новый замах) идёт плавно, без рывка
    const B = this.bl || (this.bl = { k: '', s: 0, t: 0, h: V(), d: V(), ph: V(), pd: V() }); if (B.k && (B.k !== sw.kind || B.s > .2 && s < -.8) && w > .2) { B.t = 1; B.h.copy(B.ph); B.d.copy(B.pd); } if (over && s >= 0 && B.s < -.35 && w > .2) { B.t = B.q = 1; B.h.copy(B.ph); B.d.copy(B.pd); } B.k = sw.kind; B.s = s; if (B.t > 0) { B.t = Math.max(0, B.t - dt / (B.q ? .06 : .20)); if (sw.mode === 'fwd') B.t = Math.min(B.t, -s * .8); if (sw.mode === 'follow' && !B.q) B.t = 0; if (!B.t) B.q = 0; const u = smooth(B.t); hrT.lerp(B.h, u); hrT.z -= .22 * 4 * u * (1 - u); rdT.normalize().lerp(B.d, u); rdT.z -= .5 * 4 * u * (1 - u); rdT.normalize(); }
    B.ph.copy(hrT); B.pd.copy(rdT).normalize(); hr.lerp(hrT, w); rd.lerp(rdT, w); rn.lerp(_t.set(0, sl ? .35 : tp ? -.22 : 0, -1), w);
    if (bh && !(sl)) hl.lerp(_t.copy(hr).addScaledVector(_t2.copy(rd).normalize(), .10), w);
    else if (over) { const u = clamp((s + 1) * 1.1); hl.lerp(_t.set(-.16, 1.98, -.30).lerp(_t2.set(-.12, 1.10, -.22), smooth(u)), w); if (sw.toss !== undefined && sw.toss < .18) hl.lerp(_t.set(-.12, .95, -.38), 1 - sw.toss / .18); }
    else hl.lerp(_t.set(-.45, 1.25, -.35).lerp(_t2.set(-.30, 1.15, -.10), smooth(s)), w);
  }
}
const _t3 = V(), _al = V(), _ar = V(), _ad = V(), _s = V(), _e = V(), _h = V(), _e2 = V(), _h2 = V(), _hn = V(), _eu = new T.Euler(), _a = V(), _b = V(), _d = V(), _n = V(), _t = V(), _t2 = V(), _p = V(), _x = V(), _ch = V(), _cd = V(), _bh = V(), _bd = V(), _fh = V(), _fd = V(), hrT = V(), rdT = V();
const SW = {
  fh: { b: [V(.52, 1.18, .30), V(.40, .62, .66)], f: [V(-.16, 1.42, -.32), V(-.72, .35, .55)] },
  bh: { b: [V(-.46, 1.08, .06), V(-.66, .42, .62)], f: [V(.36, 1.40, -.30), V(.70, .40, .55)] },
  sv: { b: [V(.42, 1.52, .22), V(-.10, .92, -.10)], f: [V(-.22, .84, -.42), V(-.55, -.62, .10)] },
  oh: { b: [V(.42, 1.52, .22), V(-.10, .92, -.10)], f: [V(-.18, .90, -.45), V(-.5, -.6, .0)] }
};
/* ============================ 6б. СВОЙ ТЕННИСИСТ: ВНЕШНОСТЬ ============================ */
/* У всех лиц одна развёртка, поэтому лицо одного человека ложится на причёску другого */
const FACES = { m: ['leo', 'matteo', 'kenji', 'viktor', 'dronov', 'salsara', 'berg', 'kessidi'], f: ['nika', 'sofia', 'amara', 'isabel', 'haddar'] };
const HAIRS = { m: [['leo', 'Волны'], ['viktor', 'Очень короткая'], ['dronov', 'Короткая'], ['berg', 'Ёжик'], ['kenji', 'Зачёс назад'], ['salsara', 'Кудри до ушей'], ['kessidi', 'Пышные кудри'], ['matteo', 'Косички']], f: [['nika', 'Хвост'], ['sofia', 'Пучок'], ['hollis', 'Набок'], ['park', 'Каре'], ['haddar', 'Длинные'], ['isabel', 'Высокий хвост'], ['amara', 'Афрокудри']] };
const HAIR_COL = [['Свой', null], ['Чёрный', 0x1c1719], ['Тёмный', 0x3a261c], ['Каштан', 0x6b4128], ['Рыжий', 0x9c4420], ['Русый', 0x9a7a54], ['Блонд', 0xd3ac6c], ['Пепельный', 0xb9b4ab], ['Синий', 0x2b55b8], ['Розовый', 0xd0588f]];
const TONES = [['Свой', null], ['Светлый', [214, 165, 138]], ['Средний', [196, 143, 110]], ['Смуглый', [166, 114, 78]], ['Тёмный', [119, 74, 46]], ['Очень тёмный', [84, 52, 34]]];
const WEAR = [['Ничего', ''], ['Повязка', 'band'], ['Кепка', 'cap'], ['Козырёк', 'visor']];
const STYLES = [['Универсал', 'all', { spd: 7, pow: 7, acc: 7, sta: 7 }], ['Силовой игрок', 'pow', { spd: 5, pow: 10, acc: 6, sta: 7 }], ['Быстрые ноги', 'def', { spd: 9, pow: 5, acc: 6, sta: 8 }], ['Снайпер', 'all', { spd: 6, pow: 6, acc: 10, sta: 6 }], ['Игра у сетки', 'net', { spd: 8, pow: 7, acc: 7, sta: 6 }], ['Пушечная подача', 'srv', { spd: 5, pow: 10, acc: 7, sta: 6 }], ['Мотор', 'rally', { spd: 8, pow: 5, acc: 6, sta: 9 }]];
const LANDS = ['МДА', 'РОМ', 'УКР', 'КАЗ', 'ГРУ', 'АРМ', 'ИТА', 'ФРА', 'ИСП', 'ГЕР', 'ПОЛ', 'БОЛ', 'СЕР', 'АВС', 'США', 'БРА', 'ЯПО', 'КОР', 'ИНД', 'ЮАР'];
const newMine = () => ({ name: '', sn: '', f: 0, face: 'leo', hair: 'leo', hc: 0, tone: 0, wear: 0, wc: 0xd8342b, h: 1.85, body: 0, style: 0, cc: 'МДА', kit: { shirt: 0x1f5fd0, shorts: 0xffffff, acc: 0xffd23c }, pic: '' });
/* Описание созданного игрока в том же виде, что и у остальных теннисистов */
function mineChar() {
  const m = save.mine; if (!m) return null; const S = STYLES[m.style] || STYLES[0], full = [m.name, m.sn].filter(Boolean).join(' ') || 'Мой теннисист';
  return Object.assign({ id: 'mine', hd: m.hair, look: { face: m.face, hc: m.hc, tone: m.tone, wear: m.wear, wc: m.wc }, bd: m.f ? undefined : m.body ? 'b_tank' : undefined, name: full, short: m.sn || m.name || 'Мой', cc: m.cc, style: S[0], ai: S[1], f: m.f ? 1 : undefined, h: m.h, kit: 14, pic: m.pic }, S[2]);
}
Object.assign(People, {
  lk: {},
  mask(n) { if (this.lk[n]) return this.lk[n]; const q = this.d.looks.looks[n]; return this.lk[n] = { a: q.i ? this.px(q.i).data : null, l: q.l }; },
  /* Текстуры головы: лицо, причёска, цвет волос и тон кожи */
  look(ch) {
    const L = ch.look, H = this.d['h_' + ch.hd], F = this.d['h_' + L.face] || H, hs = H.skin, fs = F.skin, t = (TONES[L.tone] || TONES[0])[1] || fs, hc = (HAIR_COL[L.hc] || HAIR_COL[0])[1], N = 1024, A1 = this.px(H.C.image), o = A1.data, f = F === H ? null : this.px(F.C.image).data, mh = this.mask(ch.hd), mf = this.mask(L.face), C = hc === null ? null : [hc >> 16, hc >> 8 & 255, hc & 255], cl = C ? C[0] * .3 + C[1] * .59 + C[2] * .11 : 0, g = cl < mh.l * 1.2 ? .85 : .5;
    const m = (M, x, y) => { if (!M.a) return 0; const fx = Math.min(254.99, x / 4), fy = Math.min(254.99, y / 4), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, q = (a, b) => M.a[(b * 256 + a) * 4]; return ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v) / 255; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, u = x / N, v = y / N; if ((v > .615 && u < .2) || (v > .80 && u <= .36)) continue; const h = m(mh, x, y), d = Math.hypot((u - .5) / .185, (v - .335) / .205), w = f && d < 1 ? Math.min(1, (1 - d) * 4) * (1 - h) * (1 - m(mf, x, y)) : 0; let k = 0, br = 1; if (ch.hd === 'amara' && v > .55 && o[i] + o[i + 1] + o[i + 2] > 330) br = .56; if (C && h > 0) k = clamp(Math.pow((o[i] * .3 + o[i + 1] * .59 + o[i + 2] * .11) / mh.l, g), .3, 1.45);
      for (let c = 0; c < 3; c++) { let s = o[i + c] * t[c] / hs[c] * br; if (w > 0) s = s * (1 - w) + f[i + c] * t[c] / fs[c] * w; o[i + c] = s * (1 - h) + (C ? C[c] * k : o[i + c]) * h; }
    }
    const mk = (I) => { const c = document.createElement('canvas'); c.width = I.width; c.height = I.height; c.getContext('2d').putImageData(I, 0, 0); const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.flipY = false; q.anisotropy = 8; return q; }, r = { C: mk(A1), O: H.O, skin: t, own: [] }; r.own.push(r.C);
    if (H.O && C) { const I = this.px(H.O.image), a = I.data; let s = 0, n = 0; for (let i = 0; i < a.length; i += 16) if (a[i + 3] > 120) { s += a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; n++; } s = Math.max(8, s / Math.max(1, n)); for (let i = 0; i < a.length; i += 4) { const k = clamp(Math.pow((a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / s, g), .3, 1.45); a[i] = C[0] * k; a[i + 1] = C[1] * k; a[i + 2] = C[2] * k; } r.O = mk(I); r.own.push(r.O); }
    return r;
  }
});
/* Повязка, кепка и козырёк строятся по форме головы вместе с волосами */
function headwear(kind, hd, P, col) {
  const vs = [], eat = g => { if (!g) return; const a = g.attributes.position; for (let i = 0; i < a.count; i++) vs.push([a.getX(i), a.getY(i), a.getZ(i)]); }; eat(hd.G); const ey = P.eyeR.y, top = Math.max(...vs.map(v => v[1])), cz = P.eyeR.z + .085, N = 40;
  const ring = (y, pad, lim) => { const r = new Float32Array(N); for (const v of vs) { if (Math.abs(v[1] - y) > .012) continue; const a = Math.atan2(v[2] - cz, v[0]), i = Math.floor((a / 6.28319 + 1) * N) % N, d = Math.hypot(v[0], v[2] - cz); if (d < .17) r[i] = Math.max(r[i], d); } for (let k = 0; k < 6; k++) for (let i = 0; i < N; i++) if (!r[i]) r[i] = Math.max(r[(i + 1) % N], r[(i + N - 1) % N]) * .995; const q = Array.from(r); for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) r[i] = Math.max(q[i], (q[(i + 1) % N] + q[(i + N - 1) % N] + q[i]) / 3); return Array.from(r, d => Math.min(lim || 9, d + pad)); };
  const pos = [], idx = [], push = (R1, y, tilt) => { for (let i = 0; i <= N; i++) { const a = (i % N + .5) / N * 6.28319, r = R1[i % N], z = Math.sin(a) * r; pos.push(Math.cos(a) * r, y + z * tilt, cz + z); } }, join = n => { for (let q = 0; q < n - 1; q++) for (let i = 0; i < N; i++) { const a = q * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } };
  const tl = -.12, y0 = ey + (kind === 'cap' ? .046 : .044); let n = 0; const brim = () => { const b = pos.length / 3, M = 18, R0 = ring(y0, .005); for (let q = 0; q <= 4; q++) for (let i = 0; i <= M; i++) { const u = i / M * 2 - 1, a = -1.5708 + u * 1.12, j = ((a / 6.28319 + 1) * N) % N, r0 = R0[Math.floor(j) % N], e = q / 4, ex = .086 * Math.sqrt(Math.max(0, 1 - u * u * .92)) * e, x = Math.cos(a) * r0, z = Math.sin(a) * (r0 + 0) - ex; pos.push(x * (1 + e * .05), y0 + .004 + z * tl - e * .030 - u * u * .014 * e, cz + z); } for (let q = 0; q < 4; q++) for (let i = 0; i < M; i++) { const a = b + q * (M + 1) + i, c = a + M + 1; idx.push(a, a + 1, c, c, a + 1, c + 1); } };
  if (kind === 'cap') { const T1 = top + .006, H1 = T1 - y0; let pr = ring(y0, .005); push(pr, y0 - .012, tl); push(pr, y0 + .012, tl); n = 2; for (const f of [.30, .52, .70, .84, .94, .99]) { const y = y0 + H1 * f, cap = Math.sqrt(Math.max(0, 1 - Math.pow(f, 2.4))), r = ring(y, .007).map((d, i) => Math.min(pr[i], Math.max(d, pr[i] * cap * .6))); push(r, y, tl * (1 - f)); pr = r; n++; } push(pr.map(() => .001), T1 + .002, 0); n++; join(n); brim(); }
  else { const a = ring(y0 - .014, .004), b = ring(y0 + .018, .004), c = a.map((d, i) => Math.max(d, b[i]) + .002); push(a, y0 - .016, tl); push(c, y0 - .008, tl); push(c, y0 + .012, tl); push(b, y0 + .020, tl); join(4); if (kind === 'visor') brim(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: col, roughness: .85, side: T.DoubleSide })); m.castShadow = true; m.frustumCulled = false; return m;
}
/* ============================ 6в. ГРАФИКА: УРОВНИ, АВТОПОДБОР, РАЗРЕШЕНИЕ ============================ */
const isMobile = () => matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const Q_ORD = ['low', 'medium', 'high', 'ultra'], Q_NAMES = { low: 'Низкая', medium: 'Средняя', high: 'Высокая', ultra: 'Ультра' };
/* fx: 0 — только нужное, 1 — обычные, 2 — все; soft — вторая тень прожекторов, grass — живая трава у бортов */
const QUAL = {
  low: { shadow: 1024, crowd: 1200, pr: 1, props: 0, tex: 1024, fx: 0, grass: 0, soft: 0 },
  medium: { shadow: 1536, crowd: 3600, pr: 1.5, props: 1, tex: 1024, fx: 1, grass: 700, soft: 0 },
  high: { shadow: 2048, crowd: 8000, pr: 2, props: 1, tex: 2048, fx: 2, grass: 2200, soft: 0 },
  ultra: { shadow: 4096, crowd: 14000, pr: 2.5, props: 1, tex: 3072, fx: 2, grass: 4200, soft: 1 }
};
const Q_OPT = { gshadow: [['auto', 'Как графика'], ['off', 'Нет'], ['low', 'Простые'], ['high', 'Чёткие']], gcrowd: [['auto', 'Как графика'], ['low', 'Мало'], ['medium', 'Половина'], ['high', 'Полные трибуны']], gtex: [['auto', 'Как графика'], ['low', 'Простые'], ['high', 'Чёткие']], gfx: [['auto', 'Как графика'], ['low', 'Меньше'], ['high', 'Все']] };
const Gfx = {
  info: null, cap: null,
  /* Что умеет устройство: спрашиваем саму видеокарту, а не только считаем ядра процессора */
  detect(gl) {
    const p = (k, d) => { try { const v = gl.getParameter(k); return v === null || v === undefined ? d : v; } catch (e) { return d; } }; let name = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); name = String(x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER) || ''); } catch (e) { }
    const I = this.info = { gpu: name, tex: p(gl.MAX_TEXTURE_SIZE, 4096), gl2: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext, mob: isMobile(), mem: navigator.deviceMemory || 0, cpu: navigator.hardwareConcurrency || 4 };
    const n = name.toLowerCase(); let v; // 0 низкая … 3 ультра
    if (/swiftshader|llvmpipe|basic render|software/.test(n)) v = 0; else if (I.mob) { v = 1; if (/mali-[34t]|adreno \(tm\) [1-5]\d\d|powervr|videocore/.test(n) || I.tex < 8192 || (I.mem && I.mem <= 3)) v = 0; }
    else if (/rtx|radeon rx [5-9]\d{3}|radeon pro w|apple m\d+ (pro|max|ultra)|arc\W+[ab]\d/.test(n)) v = 3; else if (/gtx|radeon rx|quadro|apple m\d|geforce/.test(n)) v = 2; else if (/hd graphics|intel.*uhd|mali|adreno/.test(n)) v = 1; else v = I.cpu >= 8 && (!I.mem || I.mem >= 8) ? 2 : 1;
    if (!I.gl2 || I.tex < 4096) v = Math.min(v, 1); this.cap = Math.min(v, I.mob ? 1 : 2); this.best = v; // «Ультра» сама не включается: её выбирает игрок
    const px = innerWidth * innerHeight * Math.pow(Math.min(devicePixelRatio || 1, 2), 2); if (px > 6e6 && v < 3 && this.cap > 0 && !I.mob) this.cap--;
    const m = save.set.gauto; if (m && m.g === this.key && Q_ORD.includes(m.q)) this.auto = Q_ORD[Math.min(this.cap, Q_ORD.indexOf(m.q))]; else this.auto = Q_ORD[this.cap];
  },
  get key() { return Store.sum(this.info ? this.info.gpu + Math.round(Math.max(screen.width, screen.height)) : ''); },
  get name() { return save.set.quality === 'auto' ? this.auto || 'medium' : QUAL[save.set.quality] ? save.set.quality : 'medium'; },
  /* Итоговый набор: уровень графики плюс то, что игрок поменял отдельно */
  get q() {
    const s = save.set, o = Object.assign({}, QUAL[this.name]); if (s.gshadow === 'off') o.shadow = 0; else if (s.gshadow === 'low') o.shadow = 1024; else if (s.gshadow === 'high') o.shadow = Math.max(2048, o.shadow); if (s.gcrowd !== 'auto') o.crowd = { low: 1200, medium: 3600, high: 14000 }[s.gcrowd] || o.crowd; if (s.gtex !== 'auto') o.tex = s.gtex === 'low' ? 1024 : Math.max(2048, o.tex); if (s.gfx !== 'auto') { o.fx = s.gfx === 'low' ? 0 : 2; o.grass = s.gfx === 'low' ? 0 : Math.max(2200, o.grass); }
    if (s.eco) { o.shadow = Math.min(o.shadow, 1024); o.crowd = Math.min(o.crowd, 1200); o.pr = 1; o.fx = 0; o.grass = 0; o.soft = 0; o.tex = 1024; } if (this.info && isMobile()) { o.pr = Math.min(o.pr, 2); o.tex = Math.min(o.tex, 2048); o.shadow = Math.min(o.shadow, 2048); } if (this.info) o.tex = Math.min(o.tex, this.info.tex / 2); return o;
  },
  get sig() { const q = this.q; return [q.shadow, q.crowd, q.props, q.tex, q.fx, q.grass, q.soft].join(); },
  /* ===== Подстройка на ходу. Каждые 40 кадров смотрим на середину времён кадра ===== */
  buf: [], good: 0, ceil: 1, last: 0, stuck: 0, rest: 0,
  reset() { this.buf.length = 0; this.good = 0; this.ceil = 1; this.stuck = 0; this.rest = 0; this.was = null; this.slowN = 0; this.lock = 0; this.cT = null; },
  tick(dt) {
    if (!(dt > .002 && dt < .4)) { this.buf.length = 0; return; } this.buf.push(dt * 1000); if (this.buf.length < 40) return; const B = this.buf.slice().sort((a, b) => a - b), med = B[20], bad = B[34]; this.buf.length = 0; this.ms = med; this.fps = Math.round(1000 / med); this.show();
    if (!save.set.dres && save.set.quality !== 'auto') return; const T0 = Math.max(save.set.eco ? 33.4 : 16.7, this.lock || 0), slow = med > T0 * 1.2 || bad > T0 * 1.9, now = performance.now(); if (now < this.rest) return;
    if (this.cT) { // меньше зрителей тоже не помогло: такая частота у самого экрана или браузера, возвращаем картинку
      const c = this.cT; this.cT = null; if (med > c.ms * .95) { W3.setCrowd(c.k); this.lock = med; this.rest = now + 2000; return; } }
    if (this.was) { // помогло ли прошлое уменьшение? если нет, дело не в видеокарте и мутить картинку незачем
      const w = this.was; this.was = null; if (med > w.ms * .94) this.stuck++; else this.stuck = 0; if (this.stuck >= 2) { this.stuck = 0; W3.res = Math.min(1, w.r0); W3.resize(); if (W3.crowdK > .35) { this.cT = { ms: med, k: W3.crowdK }; W3.setCrowd(W3.crowdK * .6); } else { this.rest = now + 30000; this.down(); } return; }
    }
    if (slow) { this.good = 0; if (save.set.dres && W3.res > .52) { this.was = { ms: med, r0: this.stuck ? this.r0 : W3.res }; this.r0 = this.was.r0; this.ceil = Math.min(this.ceil, W3.res); this.ceilT = now; W3.res = Math.max(.5, W3.res * clamp(Math.sqrt(T0 / med) * 1.02, .78, .94)); W3.resize(); } else if (W3.crowdK > .35) W3.setCrowd(W3.crowdK * .6); else this.down(); }
    else if (med < T0 * 1.06) { this.good++; if (now - (this.ceilT || 0) > 25000) this.ceil = 1; if (this.good >= 4 && W3.res < 1 && W3.res * 1.07 < (this.ceil < 1 ? this.ceil * .99 : 1.08)) { this.good = 0; W3.res = Math.min(1, W3.res * 1.07); W3.resize(); } }
  },
  /* Разрешения и зрителей уже не хватает: «Авто» спускается на уровень ниже и запоминает это для устройства */
  down() { const i = Q_ORD.indexOf(this.name); this.rest = performance.now() + 6000; if (save.set.quality !== 'auto') return; if (i > 0) { this.auto = Q_ORD[i - 1]; save.set.gauto = { g: this.key, q: this.auto }; persist(); W3.res = Math.max(W3.res, .7); W3.resize(); this.want = true; } else if (W3.r.shadowMap.enabled && ++this.slowN > 1) W3.shadows(false); },
  /* Сцена пересобирается только в спокойный момент: в меню или между очками */
  calm() { if (!this.want) return; const m = App.match; if (UI.cur && UI.cur !== 'pause' || !m || (m.state === 'point' && m.card === 2) || m.mode === 'demo') { this.want = false; this.apply(); } },
  apply() { if (!W3) return; W3.shadows(true); W3.setCrowd(1); W3.resize(); W3.setCourt(W3.courtId); if (App.match) App.match.hud(); this.reset(); },
  show() { const e = $('#fps'); if (!e) return; e.hidden = !save.set.fps; if (save.set.fps) e.textContent = `${this.fps} к/с · ${Math.round(W3.res * 100)}% · ${Q_NAMES[this.name]}`; }
};
/* Меньше движения: системная настройка или выбор игрока */
const calmUI = () => save.set.motion === 'less' || (save.set.motion !== 'full' && matchMedia('(prefers-reduced-motion:reduce)').matches);

/* Служебные сообщения: сохранение, видеокарта, загрузка */
const Sys = {
  L: {}, set(k, t, acts = [], ms = 0) { clearTimeout(this.L[k] && this.L[k].tm); if (!t) delete this.L[k]; else this.L[k] = { t, acts, tm: ms ? setTimeout(() => this.set(k, ''), ms) : 0 }; this.draw(); },
  draw() { const e = $('#sys'); if (!e) return; const K = Object.keys(this.L); e.hidden = !K.length; e.innerHTML = K.map(k => `<div role="alert"><span>${esc(this.L[k].t)}</span>${this.L[k].acts.map((a, i) => `<button data-sys="${k}:${i}">${esc(a[0])}</button>`).join('')}</div>`).join(''); },
  init() { $('#sys').addEventListener('click', e => { const b = e.target.closest('[data-sys]'); if (!b) return; const [k, i] = b.dataset.sys.split(':'), a = this.L[k] && this.L[k].acts[+i]; this.set(k, ''); if (a && a[1]) a[1](); }); }
};

/* ============================ 7. МИР: КОРТЫ, ТРИБУНЫ, СВЕТ ============================ */
const canvasTex = (w, h, draw, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Gfx.q.tex > 1024 ? 16 : 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
};
const SKY = {
  hard: { top: '#2f7fd0', mid: '#8cc4ee', low: '#e4f1f7', sun: 0xfff1d8, si: 3.1, hemi: 1.0, dir: [-14, 24, 9], fog: 0xcfe4f0, gnd: 0x7d8d84 },
  grass: { top: '#4a90d2', mid: '#a5cfee', low: '#eef4ee', sun: 0xfff0cf, si: 3.0, hemi: 1.0, dir: [15, 22, 8], fog: 0xdce9e4, gnd: 0x5c7a45 },
  clay: { top: '#4f86bd', mid: '#e8c9a4', low: '#fbe3bd', sun: 0xffd9a0, si: 3.3, hemi: .85, dir: [17, 15, 7], fog: 0xf0d8b8, gnd: 0x8f7458 },
  arena: { top: '#05060f', mid: '#090c1c', low: '#10142a', sun: 0xf3f6ff, si: 3.0, hemi: .55, dir: [-5, 26, 6], fog: 0x0b0e1e, gnd: 0x0a0c16 }
};
/* Вечер: у каждого корта своё небо. fl — горят прожекторы, tn — оттенок трибун */
const EVE = {
  hard: { top: '#0b1636', mid: '#37498c', low: '#f0906a', sun: 0xfff3df, si: 2.7, hemi: .46, dir: [-12, 25, 8], fog: 0x4a5488, gnd: 0x4a5668, fl: 1, tn: [.56, .58, .78] },
  grass: { top: '#2c4a7c', mid: '#d39a86', low: '#ffd796', sun: 0xffb26a, si: 3.2, hemi: .72, dir: [21, 12, 8], fog: 0xe0b48e, gnd: 0x6d6a3e, fl: 0, tn: [1.14, .98, .80] },
  clay: { top: '#191d4a', mid: '#8a4468', low: '#ff8a50', sun: 0xffeed2, si: 2.9, hemi: .48, dir: [13, 24, 7], fog: 0x7a4a5c, gnd: 0x6a4434, fl: 1, tn: [.74, .58, .66] }
};
const ADS = ['TENNIS CHAMPIONS 3D', 'VOLTERRA', 'aeris sport', 'NORDWELL', 'КОРТ №1', 'Lumora', 'TENNIS CHAMPIONS 3D', 'Pinewater'];

class World {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    Gfx.detect(r.getContext()); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(45, 1, .2, 420); this.cam.position.set(0, 7, 24);
    this.pmrem = new T.PMREMGenerator(r); this.uT = { value: 0 }; this.uF = { value: 0 }; this.uWind = { value: 1 }; this.uC = { value: 0 }; this.cheerT = 0;
    this.hemi = new T.HemisphereLight(0xffffff, 0x666666, 1); this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -15; sc.right = 15; sc.top = 21; sc.bottom = -21; sc.near = 4; sc.far = 60; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .02;
    this.scene.add(this.hemi, this.sun, this.sun.target); this.dyn = new T.Group(); this.scene.add(this.dyn);
    this.buildBall(); this.buildFx(); this.res = 1; this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, q = Gfx.q;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr) * this.res); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  setCourt(id) {
    const q = Gfx.sig + (this.tod || ''); if (this.courtId === id && this.q === q) return; this.courtId = id; this.q = q; const Q = this.Q = Gfx.q;
    if (this.staff) { this.staff.forEach(q => q.a.dispose()); this.staff = null; } if (this.env) { this.env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { for (const k of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap']) if (m[k] && m[k] !== stringTex) m[k].dispose(); m.dispose(); }); if (o.isInstancedMesh) o.dispose(); }); this.scene.remove(this.env); }
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.sun.shadow.mapSize.set(Q.shadow || 512, Q.shadow || 512); this.shadows(true);
    const S = this.S = this.tod === 'eve' && EVE[id] || SKY[id], c = this.court = courtById(id), g = this.env = new T.Group(); this.scene.add(g);
    this.sun.color.set(S.sun); this.sun.intensity = S.si; this.sun.position.set(...S.dir).multiplyScalar(1.15); this.hemi.color.set(id === 'arena' ? 0x9fb0ff : 0xdcecff); this.hemi.groundColor.set(S.gnd); this.hemi.intensity = S.hemi;
    this.scene.fog = new T.Fog(S.fog, id === 'arena' ? 60 : 70, id === 'arena' ? 190 : 300); this.r.toneMappingExposure = id === 'arena' ? 1.0 : .92;
    this.sky(g, S, id); this.surface(g, c, id, Q); this.net(g); this.stadium(g, c, id, Q); this.props(g, c, id, Q); this.marks = []; this.buildMarks(g, id); if (Q.grass && id !== 'arena') this.tufts(g, id, Q.grass);
    // вторая, более слабая тень: на вечернем корте свет идёт с нескольких мачт
    if (this.sun2) { this.scene.remove(this.sun2, this.sun2.target); if (this.sun2.shadow.map) this.sun2.shadow.map.dispose(); this.sun2.dispose(); this.sun2 = null; } if (Q.soft && Q.shadow && (id === 'arena' || S.fl)) { const L = this.sun2 = new T.DirectionalLight(S.sun, 1); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -15, right: 15, top: 21, bottom: -21, near: 4, far: 60 }); L.shadow.bias = -.0006; L.shadow.normalBias = .02; L.position.set(-S.dir[0], S.dir[1], -S.dir[2]).multiplyScalar(1.15); this.scene.add(L, L.target); } if (this.ek) this.ends(1);
  }
  /* Время суток: 'eve' — вечер. Арена всегда ночная */
  setTod(v) { this.tod = v === 'eve' ? 'eve' : ''; }
  shadows(on) { const v = !!(on && this.Q && this.Q.shadow); if (this.r.shadowMap.enabled === v) return; this.r.shadowMap.enabled = v; this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(q => { q.needsUpdate = true; }); }); }
  /* Живая трава и кустики у бортов: колышутся от ветра в шейдере */
  tufts(g, id, n) {
    const P = [], blade = (a, h, w, l) => { const q = new T.BufferGeometry(), c = Math.cos(a), s = Math.sin(a); q.setAttribute('position', new T.Float32BufferAttribute([-w * c, 0, -w * s, w * c, 0, w * s, l * s, h, -l * c], 3)); q.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); q.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); return [q, [1, 1, 1], null]; };
    for (let i = 0; i < 7; i++) P.push(blade(i * .9, rnd(.6, 1), .055, rnd(-.28, .28))); const geo = mergeGeo(P), mt = new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide }); mt.onBeforeCompile = s => { s.uniforms.uT = this.uF; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fp=instanceMatrix[3][0]*1.3+instanceMatrix[3][2]*.9;transformed.x+=(sin(uT*2.1+fp)+.5*sin(uT*5.3+fp*2.))*.10*position.y*position.y;'); };
    const m = new T.InstancedMesh(geo, mt, n), o3 = new T.Object3D(), lawn = id === 'grass', cs = lawn ? [0x5f9c3e, 0x6fae48, 0x4c8733] : id === 'clay' ? [0x7a8a3c, 0x8f9a48, 0x64792f] : [0x3f7f45, 0x579a52, 0x2f6a3a];
    for (let i = 0; i < n; i++) { let x, z, h; const e = rnd() < .62; if (lawn) { const d = Math.pow(rnd(), 1.8) * 1.5; if (e) { x = (rnd() < .5 ? -1 : 1) * (COURT.WX - .12 - d); z = rnd(-COURT.WZ + .3, COURT.WZ - .3); } else { z = (rnd() < .5 ? -1 : 1) * (COURT.WZ - .12 - d); x = rnd(-COURT.WX + .3, COURT.WX - .3); } h = rnd(.05, .13) * (1.25 - d * .5); if (Math.abs(x) < 1.6 && Math.abs(z) > 18) h *= .4; } else { x = (i % 2 ? -1 : 1) * (COURT.WX - .28 - rnd(.34)); z = (i % 4 > 1 ? -1 : 1) * (COURT.WZ - .3 - rnd(id === 'clay' ? 1.1 : 1.6)); h = rnd(.35, .85); } o3.position.set(x, 0, z); o3.rotation.y = rnd(6.3); o3.scale.set(h * (lawn ? 1.5 : .7), h, h * (lawn ? 1.5 : .7)); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); m.setColorAt(i, _c.set(pick(cs)).multiplyScalar(rnd(.8, 1.1))); }
    m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  }
  sky(g, S, id) {
    const tex = canvasTex(1024, 512, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h * .56); gr.addColorStop(0, S.top); gr.addColorStop(.66, S.mid); gr.addColorStop(1, S.low); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      if (id !== 'arena') for (let i = 0; i < 26; i++) { // облака
        const cx = rnd(w), cy = rnd(h * .20, h * .44), s = rnd(.4, 1.1); for (let k = 0; k < 26; k++) {
          const px = cx + gauss() * 46 * s, py = cy + gauss() * 7 * s, r = rnd(8, 26) * s;
          for (const o of [0, -w, w]) { const q = x.createRadialGradient(px + o, py, 0, px + o, py, r); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(px + o - r, py - r, 2 * r, 2 * r); }
        }
      } else for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${rnd(.2, .8)})`; x.fillRect(rnd(w), rnd(h * .4), 1.3, 1.3); }
    });
    const m = new T.Mesh(new T.SphereGeometry(250, 32, 20), new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; g.add(m); this.skyMesh = m;
    // карта окружения для отражений
    const es = new T.Scene(), em = new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })); es.add(em);
    const fl = new T.Mesh(new T.CircleGeometry(48, 24), new T.MeshBasicMaterial({ color: S.gnd })); fl.rotation.x = -Math.PI / 2; fl.position.y = -4; es.add(fl);
    if (id === 'arena') for (const [x, z] of [[-14, -20], [14, -20], [-14, 0], [14, 0], [-14, 20], [14, 20]]) { const l = new T.Mesh(new T.BoxGeometry(6, .4, 4), new T.MeshBasicMaterial({ color: new T.Color(9, 9.4, 11) })); l.position.set(x, 24, z); es.add(l); }
    if (this.envRT) this.envRT.dispose(); this.envRT = this.pmrem.fromScene(es, .03, .1, 100); this.scene.environment = this.envRT.texture; es.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  surface(g, c, id, Q) {
    const W = COURT.WX * 2, H = COURT.WZ * 2, tw = Q.tex, th = tw * 2, sx = tw / W, sy = th / H;
    const tex = canvasTex(tw, th, (x) => {
      x.fillStyle = c.out; x.fillRect(0, 0, tw, th); const R0 = (cx, cz, hw, hl) => x.fillRect((cx - hw + W / 2) * sx, (cz - hl + H / 2) * sy, 2 * hw * sx, 2 * hl * sy);
      if (id === 'grass') { // полосы от газонокосилки
        const n = 16; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#62a340' : '#4f8c36'; x.fillRect(0, i * th / n, tw, th / n + 1); }
      } else { x.fillStyle = c.in; if (id === 'clay') { x.fillStyle = '#c8683f'; R0(0, 0, COURT.D + 1.2, COURT.L + 2.4); } else R0(0, 0, COURT.D, COURT.L); }
      // живое покрытие: пятна тона, следы щётки и валика, тень у бортов
      const spots = (n, r0, r1, L) => { for (let i = 0; i < n; i++) { const px = rnd(tw), py = rnd(th), r = rnd(r0, r1) * sx, q = x.createRadialGradient(px, py, 0, px, py, r), c = pick(L); q.addColorStop(0, c + ')'); q.addColorStop(1, c.replace(/[\d.]+$/, '0') + ')'); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); } };
      spots(70, 1.5, 5, id === 'grass' ? ['rgba(30,70,14,.10', 'rgba(190,215,120,.09'] : id === 'clay' ? ['rgba(110,42,18,.11', 'rgba(255,190,140,.09'] : ['rgba(6,18,40,.07', 'rgba(235,245,255,.045']);
      if (id === 'clay') for (let i = 0; i < tw; i += 2) { x.fillStyle = `rgba(${i % 4 ? '80,28,10' : '255,205,165'},${rnd(.015, .06)})`; x.fillRect(i, 0, 1.4, th); } // щётка, которой ровняют грунт
      if (id === 'hard' || id === 'arena') { for (let i = 0; i < 16; i++) { x.fillStyle = `rgba(255,255,255,${rnd(.006, .018)})`; x.fillRect(rnd(tw), 0, rnd(.3, 1.4) * sx, th); } for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const a = rnd(6.3), l = rnd(.05, .32) * sx, px = (gauss() * 2 + W / 2) * sx, py = (s * (COURT.L + .4 + gauss() * .7) + H / 2) * sy; x.strokeStyle = `rgba(10,16,26,${rnd(.05, .16)})`; x.lineWidth = rnd(.7, 2.2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l * .5); x.stroke(); } } // следы подошв
      for (const [x0, y0, x1, y1] of [[0, 0, 1.6 * sx, 0], [tw, 0, tw - 1.6 * sx, 0], [0, 0, 0, 1.6 * sy], [0, th, 0, th - 1.6 * sy]]) { const q = x.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,.26)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, tw, th); }
      // надписи за задними линиями
      x.save(); x.fillStyle = id === 'grass' ? 'rgba(255,255,255,.20)' : 'rgba(255,255,255,.34)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${1.5 * sy}px "Sofia Sans Extra Condensed","Arial Narrow",Arial`; if (id !== 'clay') for (const s of [1, -1]) { x.save(); x.translate(tw / 2, (s * (COURT.L + 4.6) + H / 2) * sy); if (s < 0) x.rotate(Math.PI); x.fillText('TENNIS CHAMPIONS 3D', 0, 0); x.restore(); } x.restore();
      // износ у задних линий
      const wear = id === 'grass' ? 'rgba(178,150,92,' : id === 'clay' ? 'rgba(226,150,110,' : 'rgba(255,255,255,';
      const k = id === 'grass' ? .055 : id === 'clay' ? .05 : .008;
      for (const s of [-1, 1]) for (let i = 0; i < 130; i++) { const px = (gauss() * 1.6 + W / 2) * sx, py = (s * (COURT.L + .5 + gauss() * .5) + H / 2) * sy, r = rnd(.2, .7) * sx, q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, wear + k + ')'); q.addColorStop(1, wear + '0)'); x.fillStyle = q; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
      if (id === 'clay') { x.lineWidth = 1; for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${rnd() < .5 ? '90,36,16' : '246,180,140'},.07)`; const yy = rnd(th), xx = rnd(tw); x.beginPath(); x.arc(xx, yy, rnd(40, 260), rnd(6), rnd(6)); x.stroke(); } }
      const im = x.getImageData(0, 0, tw, th), d = im.data, amp = id === 'grass' ? 26 : id === 'clay' ? 18 : 7;
      for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n * .8; } x.putImageData(im, 0, 0);
    });
    const rough = { hard: .62, grass: .95, clay: .97, arena: .34 }[id];
    const bump = canvasTex(256, 256, x => { const im = x.createImageData(256, 256), d = im.data; for (let i = 0; i < 65536; i++) { const v = 128 + (Math.random() - .5) * (id === 'grass' ? 200 : 130); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); if (id === 'grass') { x.globalAlpha = .4; for (let i = 0; i < 1500; i++) { x.strokeStyle = rnd() < .5 ? '#fff' : '#000'; const a = rnd(256), b = rnd(256); x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(-2, 2), b + rnd(3, 7)); x.stroke(); } } }, [W / 1.1, H / 1.1]); bump.colorSpace = T.NoColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: { hard: .5, grass: 1.6, clay: 1.2, arena: .35 }[id], roughness: rough, metalness: 0, envMapIntensity: id === 'arena' ? .9 : .45 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g.add(m); if ((id === 'hard' && this.tod === 'eve') || id === 'arena') { m.material.roughness = rough * .66; m.material.envMapIntensity *= 1.25; } /* отблеск прожекторов на гладком покрытии */ this.floor = m.material; this.floorR = m.material.roughness; this.floorE = m.material.envMapIntensity;
    if (id === 'arena' && Q.fx > 1) { const rm = canvasTex(512, 512, x => { x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 500; i++) { const v = Math.round(rnd(110, 255)); x.strokeStyle = `rgba(${v},${v},${v},.22)`; x.lineWidth = rnd(1, 5); x.beginPath(); const a = rnd(512), b = rnd(512); x.moveTo(a, b); x.lineTo(a + rnd(-60, 60), b + rnd(-60, 60)); x.stroke(); } }, [3, 6]); rm.colorSpace = T.NoColorSpace; m.material.roughnessMap = rm; }
    // разметка — отдельной геометрией, чтобы линии были чёткими
    const P = [], ln = (x, z, w, l) => { const q = new T.PlaneGeometry(w, l); q.rotateX(-Math.PI / 2); P.push([q, 0xffffff, MX(x, .006, z)]); }, t = .06, { L, W: w1, D, S } = COURT;
    for (const s of [-1, 1]) { ln(0, s * (L - .05), 2 * D, .10); ln(s * (w1 - t / 2), 0, t, 2 * L); ln(s * (D - t / 2), 0, t, 2 * L); ln(0, s * (S - t / 2), 2 * w1, t); ln(0, s * (L - .15), .06, .12); } ln(0, 0, t, 2 * S);
    const lm = new T.Mesh(mergeGeo(P), new T.MeshStandardMaterial({ color: id === 'grass' ? 0xf4f6ec : 0xffffff, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); lm.receiveShadow = true; g.add(lm);
  }
  net(g) {
    const tex = canvasTex(64, 64, (x) => { x.clearRect(0, 0, 64, 64); x.strokeStyle = '#0c0f0e'; x.lineWidth = 7; x.strokeRect(0, 0, 64, 64); }, [220, 18]); tex.generateMipmaps = true;
    const N = 56, geo = new T.PlaneGeometry(2 * COURT.POST, 1, N, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const h = netH(p.getX(i)) - .03; p.setY(i, (p.getY(i) + .5) * h); } geo.computeVertexNormals();
    const m = this.netMesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, transparent: true, side: T.DoubleSide, roughness: .9, depthWrite: false })); this.netBase = p.array.slice(); m.castShadow = false; g.add(m);
    const sh = new T.Mesh(new T.PlaneGeometry(2 * COURT.POST, .5), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .13, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(0, .009, 0); g.add(sh);
    const tape = new T.BoxGeometry(2 * COURT.POST, .065, .035, N, 1, 1), q = tape.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + netH(q.getX(i)) - .032);
    const wm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .7 }), tm = this.tape = new T.Mesh(tape, wm); this.tapeBase = q.array.slice(); tm.castShadow = true; g.add(tm);
    const st = new T.Mesh(new T.BoxGeometry(.05, .9, .02), wm); st.position.y = .45; g.add(st);
    const pg = mergeGeo([-1, 1].flatMap(s => [[new T.CylinderGeometry(.045, .045, 1.12, 14), 0x14372a, MX(s * COURT.POST, .56, 0)], [SPH(12, 8), 0xd9b04a, MX(s * COURT.POST, 1.13, 0, .05)], [new T.CylinderGeometry(.02, .02, .1, 8), 0xd9d9d9, MX(s * COURT.POST, .7, .06, 1, 1, 1, 1.57)]]));
    const pm = new T.Mesh(pg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .4 })); pm.castShadow = true; g.add(pm); this.netK = 0; this.netT = 0;
  }
  /* Смена сторон: правила и мяч остаются на месте, поворачивается весь стадион вместе с солнцем, судьёй и трибунами */
  get ez() { return this.ek ? -1 : 1; }
  ends(k) { this.ek = k ? 1 : 0; const e = this.ez, D = this.S && this.S.dir; if (!this.env || !D) return; this.env.rotation.y = k ? Math.PI : 0; this.env.updateMatrixWorld(true); this.sun.position.set(D[0] * e, D[1], D[2] * e).multiplyScalar(1.15); if (this.sun2) this.sun2.position.set(-D[0] * e, D[1], -D[2] * e).multiplyScalar(1.15); }
  bumpNet(x, y, v) { this.netX = x * this.ez; this.netY = y; this.netK = clamp(v * .02, -.3, .3) * this.ez; this.netT = 0; this.netDirty = true; }
  /* контур стадиона: прямоугольник со скруглением; o — отступ наружу */
  path(o, hx = COURT.WX, hz = COURT.WZ, r0 = 1.2) {
    const P = [], r = r0 + o, n = 7; let len = 0;
    for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (hx - r0), cz = (q < 2 ? 1 : -1) * (hz - r0); for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; P.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) }); } }
    P.push(Object.assign({}, P[0])); P.forEach((p, i) => { if (i) len += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); p.l = len; }); P.len = len; return P;
  }
  sweep(prof, uvLen) { // prof: [[отступ, высота, цвет], ...] — лента между соседними точками профиля
    const pos = [], col = [], uv = [], idx = [];
    for (let k = 0; k < prof.length - 1; k++) {
      const A1 = this.path(prof[k][0]), B1 = this.path(prof[k + 1][0]), c = lin(prof[k][2]), b = pos.length / 3;
      A1.forEach((p, i) => { const q = B1[i]; pos.push(p.x, prof[k][1], p.z, q.x, prof[k + 1][1], q.z); col.push(...c, ...c); const u = p.l / (uvLen || 1); uv.push(u, 0, u, 1); });
      for (let i = 0; i < A1.length - 1; i++) { const a = b + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
  }
  stadium(g, c, id, Q) {
    // рекламный борт
    const n = ADS.length, tex = canvasTex(4096, 128, (x, w, h) => {
      const cw = w / n; ADS.forEach((s, i) => { x.fillStyle = id === 'arena' ? (i % 2 ? '#101a4c' : '#0b1030') : c.wall; x.fillRect(i * cw, 0, cw, h); x.fillStyle = id === 'arena' ? (i % 2 ? '#dcf047' : '#9fd4ff') : '#ffffff'; x.font = `800 ${s.length > 14 ? 42 : 62}px "Sofia Sans Extra Condensed","Arial Narrow",Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(i * cw + cw / 2, h / 2 + 4); x.fillText(s, 0, 0); x.restore(); });
    }, [1, 1]);
    const per = this.path(0).len, wallH = 1.15, wg = this.sweep([[0, 0, 0xffffff], [0, wallH, 0xffffff]], per / Math.round(per / (n * 5.2)) );
    const wm = new T.MeshStandardMaterial({ map: tex, roughness: .6, side: T.DoubleSide }); if (id === 'arena') { wm.emissive = new T.Color(0xffffff); wm.emissiveMap = tex; wm.emissiveIntensity = .75; }
    const wall = new T.Mesh(wg, wm); wall.receiveShadow = true; g.add(wall);
    this.led = id === 'arena' ? tex : null;
    // чаша трибун
    const rows = c.rows, D = .86, prof = [], RH = i => wallH + .15 + i * .42 + Math.max(0, i - 11) * .10 + (i > 11 ? 2.2 : 0), conc = { hard: 0xb9bfc4, grass: 0xc9c8bb, clay: 0xcbb79c, arena: 0x3a3f57 }[id];
    prof.push([0, wallH, conc], [.05, wallH + .08, conc], [.9, wallH + .08, shade(conc, .7)]); let o = .9;
    for (let i = 0; i < rows; i++) { const y = RH(i); prof.push([o, y, i % 2 ? conc : shade(conc, .92)]); prof.push([o + D, y, shade(conc, .72)]); o += D; }
    prof.push([o, RH(rows - 1) + 1.1, shade(c.seat, .9)], [o + .3, RH(rows - 1) + 1.1, shade(c.seat, .6)], [o + .3, -1, conc]);
    const bowl = new T.Mesh(this.sweep(prof), new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: T.DoubleSide, envMapIntensity: .5 })); g.add(bowl); this.outer = o; this.topY = RH(rows - 1);
    // кресла и зрители
    const slots = []; for (let i = 0; i < rows; i++) {
      const p = this.path(.9 + i * D + .42), cnt = Math.floor(p.len / .60); let k = 1;
      for (let j = 0; j < cnt; j++) { const l = j * .60 + (i % 2) * .1; while (k < p.length - 1 && p[k].l < l) k++; if (Math.floor(l / 9.6) !== Math.floor((l - 1.1) / 9.6)) continue; const a = p[k - 1], b = p[k], t = clamp((l - a.l) / Math.max(1e-5, b.l - a.l)); slots.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), y: RH(i), r: Math.atan2(lerp(a.nx, b.nx, t), lerp(a.nz, b.nz, t)), i }); }
    }
    const seatG = mergeGeo([[new T.BoxGeometry(.46, .05, .42), 0xffffff, MX(0, .40, -.04)], [new T.BoxGeometry(.46, .42, .05), 0xffffff, MX(0, .62, .19, 1, 1, 1, .1)]]);
    const seats = Q.crowd > 2000 ? slots : slots.filter((_, i) => i % 2 === 0), seatM = new T.MeshStandardMaterial({ color: c.seat, roughness: .6 }), o3 = new T.Object3D();
    // четыре сектора: невидимые камере трибуны не рисуются
    const sector = a => [s => s.z < -14, s => s.z > 14, s => Math.abs(s.z) <= 14 && s.x < 0, s => Math.abs(s.z) <= 14 && s.x >= 0].map(f => a.filter(f)).filter(q => q.length);
    for (const S of sector(seats)) { const sm = new T.InstancedMesh(seatG, seatM, S.length); S.forEach((s, i) => { o3.position.set(s.x, s.y, s.z); o3.rotation.y = s.r; o3.updateMatrix(); sm.setMatrixAt(i, o3.matrix); }); g.add(sm); }
    const pc = slots.slice(); for (let i = pc.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1));[pc[i], pc[j]] = [pc[j], pc[i]]; }
    const N = Math.min(Q.crowd, Math.floor(pc.length * .86)); pc.length = N;
    this.slots = pc.slice(0, 400); this.crowdM = []; this.crowd(g, sector(pc), id); this.setCrowd(this.crowdK);
    if (id === 'arena') this.arenaRoof(g, o); else this.outside(g, id, o, Q);
    // табло над дальней трибуной
    const bc = this.boardC = document.createElement('canvas'); bc.width = 1024; bc.height = 320; this.boardT = new T.CanvasTexture(bc); this.boardT.colorSpace = T.SRGBColorSpace;
    const by = this.topY + (id === 'arena' ? -1.5 : 3.6), bz = -(COURT.WZ + o + (id === 'arena' ? -2 : .4)), brd = new T.Mesh(new T.PlaneGeometry(13, 4.06), new T.MeshBasicMaterial({ map: this.boardT, toneMapped: false, fog: false })); brd.position.set(0, by, bz + .32); g.add(brd);
    const fr = new T.Mesh(mergeGeo([[new T.BoxGeometry(13.5, 4.5, .5), 0x15181c, MX(0, by, bz)], [new T.BoxGeometry(.3, 5, .3), 0x3a3f45, MX(-5, by - 3.6, bz - .1)], [new T.BoxGeometry(.3, 5, .3), 0x3a3f45, MX(5, by - 3.6, bz - .1)]]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 })); g.add(fr); this.board();
  }
  /* Зрители: снимки настоящих 3D-людей в трёх ракурсах и двух позах, повёрнутые к камере */
  crowd(g, sectors, id) {
    const d = People.d.crowd; if (!d) return; if (!d.t) { d.t = new T.Texture(d.i); d.t.colorSpace = T.SRGBColorSpace; d.t.anisotropy = 4; d.t.needsUpdate = true; }
    const tint = { hard: [1.12, 1.12, 1.12], grass: [1.12, 1.12, 1.06], clay: [1.24, 1.12, .96], arena: [.62, .66, .84] }[id]; if (this.S.tn) this.S.tn.forEach((v, i) => { tint[i] = v; });
    const mat = new T.ShaderMaterial({ uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { tC: { value: null }, tint: { value: this.tint0 = V(...tint) } }]), fog: true, alphaToCoverage: true,
      vertexShader: `attribute vec4 aP; uniform float uT; uniform float uC; uniform float uW; varying vec2 vU; varying float vL;
#include <fog_pars_vertex>
void main(){ vec3 c=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec2 d=normalize(cameraPosition.xz-c.xz), f=vec2(-sin(aP.x),-cos(aP.x));
 float a=acos(clamp(dot(d,f),-1.,1.)), sg=f.x*d.y-f.y*d.x, vw=a<.42?0.:a<1.2?1.:2., mir=(sg>0.?1.:-1.); if(vw<.5) mir=aP.w>.5?1.:-1.;
 float wv=1.-smoothstep(.0,.42,abs(atan(c.z,c.x)-uW)); float on=max(step(aP.z*.92+.05,uC),step(.35,wv)), hop=wv*.22+on*abs(sin(uT*(5.+aP.w*2.5)+aP.z*40.))*.13+sin(uT*(.8+aP.w)+aP.z*30.)*.006; float s=.96+aP.w*.12;
 vec3 r=vec3(d.y,0.,-d.x); vec3 p=c+r*position.x*.96*s+vec3(0.,(position.y*1.56)*s+hop,0.); float ux=mir>0.?uv.x:1.-uv.x;
 vU=vec2((aP.y+ux*.98+.01)/24.,1.-(on*3.+vw+1.-uv.y*.985-.008)/6.); vL=.80+.32*fract(aP.z*17.3); vec4 mvPosition=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform sampler2D tC; uniform vec3 tint; varying vec2 vU; varying float vL;
#include <fog_pars_fragment>
void main(){ vec4 t=texture2D(tC,vU,-.6); float a=(t.a-.45)/max(fwidth(t.a),.001)+.5; if(a<.1) discard; gl_FragColor=vec4(t.rgb/max(t.a,.3)*t.a*tint*vL,clamp(a,0.,1.));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
    mat.uniforms.tC.value = d.t; mat.uniforms.tint.value = V(...tint); mat.uniforms.uT = this.uT; mat.uniforms.uC = this.uC; mat.uniforms.uW = this.uW; const o3 = new T.Object3D();
    for (const S of sectors) {
      const q = new T.PlaneGeometry(1, 1); q.translate(0, .5, 0); const A1 = new Float32Array(S.length * 4), m = new T.InstancedMesh(q, mat, S.length);
      S.forEach((s, i) => { o3.position.set(s.x, s.y - .02, s.z); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); A1.set([s.r, Math.floor(rnd(24)), Math.random(), Math.random()], i * 4); }); q.setAttribute('aP', new T.InstancedBufferAttribute(A1, 4)); m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.userData.full = S.length; this.crowdM.push(m); g.add(m);
    }
  }
  board(d) {
    this.boardD = d === undefined ? this.boardD : d; const x = this.boardC && this.boardC.getContext('2d'); if (!x) return; d = this.boardD;
    x.fillStyle = '#0a1c16'; x.fillRect(0, 0, 1024, 320); const F = (s, w = 800) => `${w} ${s}px "Sofia Sans Extra Condensed","Arial Narrow",Arial`; x.textBaseline = 'middle';
    if (!d) { x.fillStyle = '#dcf047'; x.font = F(150); x.textAlign = 'center'; x.fillText('TENNIS CHAMPIONS', 512, 135); x.fillStyle = '#fff'; x.font = F(70); x.fillText('центральный корт', 512, 250); }
    else for (let i = 0; i < 2; i++) {
      const y = 92 + i * 136; x.textAlign = 'left'; x.fillStyle = d.srv === i ? '#dcf047' : '#0a1c16'; x.beginPath(); x.arc(44, y, 15, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = F(104); x.fillText(d.names[i], 84, y, 480); x.textAlign = 'center'; x.fillStyle = '#9fc4b4';
      d.sets.slice(-4).forEach((s, k, a) => x.fillText(s[i], 860 - (a.length - k) * 72, y)); x.fillStyle = '#dcf047'; x.fillText(d.pts[i], 940, y);
    }
    this.boardT.needsUpdate = true;
  }
  arenaRoof(g, o) {
    const y = this.topY + 7, ring = this.sweep([[o + .3, -1, 0x141829], [o + .3, y, 0x1b2036], [o - 9, y + 2.4, 0x0f1324], [o - 9, y + 1.4, 0x2a3152], [o + .3, y - 1, 0x0f1324]]);
    g.add(new T.Mesh(ring, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide })));
    const P = [], led = [], hx = COURT.WX + o - 9, hz = COURT.WZ + o - 9;
    for (let i = -3; i <= 3; i++) { P.push([new T.CylinderGeometry(.12, .12, hx * 2, 6), 0x39405f, MX(0, y + 2, i * hz / 3.2, 1, 1, 1, 0, 0, 1.5708)], [new T.CylinderGeometry(.08, .08, hx * 2, 6), 0x39405f, MX(0, y + 3.2, i * hz / 3.2, 1, 1, 1, 0, 0, 1.5708)]); for (let k = -5; k <= 5; k++) P.push([new T.CylinderGeometry(.05, .05, 1.7, 5), 0x39405f, MX(k * hx / 5.4, y + 2.6, i * hz / 3.2, 1, 1, 1, 0, 0, k % 2 ? .75 : -.75)]); }
    for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) { P.push([new T.BoxGeometry(1.5, .35, 1.1), 0x22273c, MX(s * hx * .8, y + 1.7, i * hz / 4.4, 1, 1, 1, 0, 0, s * .5)]); led.push([s * hx * .8 - s * .1, y + 1.45, i * hz / 4.4, s]); }
    g.add(new T.Mesh(mergeGeo(P), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 })));
    const glow = canvasTex(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(225,235,255,.75)'); q.addColorStop(1, 'rgba(120,150,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
    for (const [x, yy, z] of led) { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(5.5); s.position.set(x, yy, z); g.add(s); }
    const cone = canvasTex(4, 128, (x) => { const q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(190,210,255,.17)'); q.addColorStop(1, 'rgba(190,210,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 4, 128); });
    for (const [x, yy, z, s] of led.filter((_, i) => i % 2 === 0)) { const h = 26, m = new T.Mesh(new T.CylinderGeometry(.5, 4.6, h, 18, 1, true), new T.MeshBasicMaterial({ map: cone, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.set(x - s * 7, yy - h / 2 + .6, z * .9); m.rotation.z = -s * .55; g.add(m); }
    const strip = this.sweep([[9.9 + .92, this.topY > 10 ? 7.25 : 5, 0xffffff], [9.9 + .92, 8.0, 0xffffff]], 12), tx = canvasTex(1024, 64, (x) => { x.fillStyle = '#14207a'; x.fillRect(0, 0, 1024, 64); x.fillStyle = '#dcf047'; x.font = '800 46px "Sofia Sans Extra Condensed","Arial Narrow",Arial'; x.textBaseline = 'middle'; for (let i = 0; i < 3; i++) x.fillText('TENNIS CHAMPIONS 3D', 20 + i * 345, 34); }, [1, 1]); g.add(new T.Mesh(strip, new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide })));
  }
  outside(g, id, o, Q) {
    const gr = new T.Mesh(new T.CircleGeometry(245, 40), new T.MeshStandardMaterial({ color: id === 'hard' ? 0x8b9690 : id === 'grass' ? 0x5f8f45 : 0x94885f, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -.12; g.add(gr); const o3 = new T.Object3D();
    // деревья
    const nT = id === 'hard' ? 40 : 110, cols = id === 'clay' ? [0x6f7a34, 0x8a8a3a, 0x55692f] : [0x3f7a35, 0x4f8f3c, 0x2f6430], L = [];
    for (let k = 0; k < 6; k++) { const s = new T.SphereGeometry(1, 14, 10), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + .13 * Math.sin(x * 7 + k) * Math.sin(y * 6 + k * 2) + .09 * Math.sin(z * 11 + x * 5); p.setXYZ(i, x * q, y * q, z * q); } s.computeVertexNormals(); L.push([s, [.78 + k * .05, .78 + k * .05, .74 + k * .05], MX(Math.cos(k * 1.9) * (k ? 1.15 : 0), 4.2 + (k % 3) * 1.05, Math.sin(k * 1.9) * (k ? 1.15 : 0), k ? 1.55 : 2.1)]); }
    const lm = new T.InstancedMesh(mergeGeo(L), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .4 }), nT), tm = new T.InstancedMesh(new T.CylinderGeometry(.22, .34, 4, 7), new T.MeshStandardMaterial({ color: 0x5f4a36, roughness: 1 }), nT);
    for (let i = 0; i < nT; i++) { const a = i / nT * 6.283 + rnd(-.03, .03), r = rnd(18, 44), k = rnd(1.15, 1.9), cx = Math.cos(a), cz = Math.sin(a); o3.position.set(cx * (COURT.WX + o + r), -.2, cz * (COURT.WZ + o + r)); o3.scale.set(k, k * rnd(.9, 1.25), k); o3.rotation.y = rnd(6); o3.updateMatrix(); lm.setMatrixAt(i, o3.matrix); lm.setColorAt(i, _c.set(pick(cols))); o3.position.y += 2 * k - .2; o3.updateMatrix(); tm.setMatrixAt(i, o3.matrix); } lm.frustumCulled = tm.frustumCulled = false; g.add(lm, tm); lm.material.onBeforeCompile = s => { s.uniforms.uT = this.uF; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fp=instanceMatrix[3][0]*.3+instanceMatrix[3][2]*.2;transformed.x+=(sin(uT*1.1+fp)+.4*sin(uT*2.7+fp*3.))*.035*max(0.,position.y-2.);'); }; const night = this.S.fl;
    if (id !== 'grass') { // городские здания вдали
      const win = canvasTex(64, 128, (x) => { x.fillStyle = id === 'clay' ? '#e6cfae' : '#b9cbd8'; x.fillRect(0, 0, 64, 128); for (let a = 0; a < 6; a++) for (let b = 0; b < 12; b++) { x.fillStyle = rnd() < .3 ? '#f3f0dc' : id === 'clay' ? '#a98f74' : '#6f8ca3'; x.fillRect(4 + a * 10, 4 + b * 10, 6, 7); } }, [2, 3]);
      const n = 46, bm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: win, roughness: .7, emissive: night ? 0xffc878 : 0, emissiveMap: night ? win : null, emissiveIntensity: night ? .34 : 1 }), n);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = rnd(115, 170), h = id === 'clay' ? rnd(13, 24) : rnd(18, 62); o3.position.set(Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r); o3.scale.set(rnd(12, 24), h, rnd(12, 24)); o3.rotation.y = -a; o3.updateMatrix(); bm.setMatrixAt(i, o3.matrix); bm.setColorAt(i, _c.setHSL(rnd(.05, .12), .1, rnd(.72, .95))); } bm.frustumCulled = false; g.add(bm);
    } else { // клубный дом и живая изгородь
      const P = [[new T.BoxGeometry(26, 8, 8), 0xf1ede0, MX(0, 6, -(COURT.WZ + o + 22))], [new T.CylinderGeometry(.1, 7.2, 5, 4, 1), 0x4a5a50, MX(0, 12.4, -(COURT.WZ + o + 22), 2.8, 1, 1, 0, .7854)], [new T.BoxGeometry(3, 11, 3), 0xe8e2d0, MX(0, 11, -(COURT.WZ + o + 18.6))], [new T.CylinderGeometry(.05, 2.4, 3.4, 4), 0x2f5a44, MX(0, 18.2, -(COURT.WZ + o + 18.6), 1, 1, 1, 0, .7854)], [new T.CylinderGeometry(1, 1, .1, 20), 0xffffff, MX(0, 14.6, -(COURT.WZ + o + 17), 1, 1, 1, 1.5708)]]; g.add(new T.Mesh(mergeGeo(P), new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 })));
    }
    if (id !== 'grass') { // мачты освещения
      const P = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx * (COURT.WX + o + 1.5), z = sz * (COURT.WZ * .62); P.push([new T.CylinderGeometry(.16, .28, 19, 8), 0xdfe3e6, MX(x, 9, z)]); for (let i = 0; i < 6; i++) P.push([new T.BoxGeometry(.25, .7, .8), 0xf6f8fa, MX(x - sx * .3, 17.4 + Math.floor(i / 3) * .9, z + (i % 3 - 1) * 1)]); } g.add(new T.Mesh(mergeGeo(P), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 })));
      if (night) { const gl = canvasTex(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.16, 'rgba(255,246,222,.8)'); q.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }), sm = new T.SpriteMaterial({ map: gl, blending: T.AdditiveBlending, depthWrite: false, fog: false }); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let k = 0; k < 3; k++) { const s = new T.Sprite(sm); s.scale.setScalar(7); s.position.set(sx * (COURT.WX + o + 1), 17.9, sz * COURT.WZ * .62 + (k - 1)); g.add(s); } }
    }
  }
  props(g, c, id, Q) {
    // судейская вышка, скамейки, сумки, зонты
    const W = 0xf4f5f2, w = MX, P = [], x0 = -7.6, dk = lin(c.wall);
    for (const [a, b] of [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]) P.push([new T.CylinderGeometry(.03, .03, 2.0, 8), W, w(x0 + a, .98, b, 1, 1, 1, b * -.12, 0, a * .12)]);
    for (let i = 0; i < 5; i++) P.push([new T.BoxGeometry(.05, .04, .8), W, w(x0 + .47 - i * .02, .3 + i * .36, 0)]);
    P.push([new T.BoxGeometry(.8, .06, .8), dk, w(x0, 1.96, 0)], [new T.BoxGeometry(.08, .75, .7), dk, w(x0 - .36, 2.35, 0)], [new T.BoxGeometry(.7, .05, .07), W, w(x0, 2.28, .38)], [new T.BoxGeometry(.7, .05, .07), W, w(x0, 2.28, -.38)], [new T.BoxGeometry(.34, .04, .74), dk, w(x0 + .52, 1.42, 0)]);
    for (const s of [-1, 1]) {
      const z = s * 3.4; P.push([new T.BoxGeometry(.55, .07, 1.9), W, w(-9.3, .45, z)], [new T.BoxGeometry(.06, .5, 1.9), W, w(-9.56, .75, z, 1, 1, 1, 0, 0, .12)]); for (const q of [-.8, .8]) P.push([new T.BoxGeometry(.45, .44, .06), 0x8a9094, w(-9.3, .22, z + q)]);
      P.push([new T.CapsuleGeometry(.16, .75, 4, 10), s < 0 ? 0xc9402f : 0x1d57b8, w(-8.9, .18, z + 1.25, 1, 1, 1, 1.57)], [new T.BoxGeometry(.4, .42, .5), 0xe6eef2, w(-9.25, .21, z - 1.45)], [new T.CylinderGeometry(.035, .035, .24, 8), 0x3aa0e0, w(-9.2, .60, z - .5)], [new T.CylinderGeometry(.035, .035, .24, 8), 0xf08a2c, w(-9.2, .60, z - .38)], [new T.BoxGeometry(.4, .03, .6), 0xffffff, w(-9.3, .50, z + .4, 1, 1, 1, 0, .1)]);
      if (id !== 'arena') P.push([new T.CylinderGeometry(.025, .025, 2.4, 8), W, w(-9.7, 1.2, z)], [new T.ConeGeometry(1.25, .42, 8), dk, w(-9.6, 2.45, z)]);
    }
    // тележки с мячами, кулер, фототочки, цветочные ящики, выходы под трибуны
    for (const s of [-1, 1]) {
      const z = s * 16.8; P.push([new T.BoxGeometry(.5, .32, .5), 0x3c4348, w(8.6, .62, z)], [new T.CylinderGeometry(.02, .02, .5, 6), 0xb9c1c6, w(8.4, .25, z - .2)], [new T.CylinderGeometry(.02, .02, .5, 6), 0xb9c1c6, w(8.8, .25, z + .2)]); for (let i = 0; i < 26; i++) P.push([new T.SphereGeometry(.034, 7, 5), 0xd6ec2f, w(8.6 + rnd(-.2, .2), .79 + rnd(.05), z + rnd(-.2, .2))]);
      P.push([new T.CylinderGeometry(.16, .16, .55, 14), s < 0 ? 0x2f7fd0 : 0xe08a2c, w(-9.9, .72, s * 1.75)], [new T.BoxGeometry(.5, .45, .5), 0xe9edef, w(-9.9, .22, s * 1.75)]);
      P.push([new T.BoxGeometry(2.6, 1.05, .12), 0x101614, w(0, .53, s * (COURT.WZ - .07))], [new T.BoxGeometry(2.9, .12, .2), 0xf4f5f2, w(0, 1.10, s * (COURT.WZ - .1))], [new T.BoxGeometry(.14, 1.1, .2), 0xf4f5f2, w(-1.38, .55, s * (COURT.WZ - .1))], [new T.BoxGeometry(.14, 1.1, .2), 0xf4f5f2, w(1.38, .55, s * (COURT.WZ - .1))]);
      if (id === 'grass' || id === 'clay') for (const x of [-8.6, -5.8, -3.2, 3.2, 5.8, 8.6]) { P.push([new T.BoxGeometry(1.7, .34, .36), id === 'clay' ? 0x8a5a3c : 0x2c5a42, w(x, .17, s * (COURT.WZ - .32))]); for (let i = 0; i < 11; i++) { P.push([new T.SphereGeometry(.12, 7, 5), 0x3c7a35, w(x - .75 + i * .15, .40, s * (COURT.WZ - .32) + rnd(-.08, .08))]); P.push([new T.SphereGeometry(.052, 6, 4), pick(id === 'clay' ? [0xe8442e, 0xffd24a, 0xffffff] : [0xb06fd8, 0xffffff, 0xf08ab8]), w(x - .75 + i * .15 + rnd(-.05, .05), .51, s * (COURT.WZ - .32) + rnd(-.1, .1))]); } }
    }
    const m = new T.Mesh(mergeGeo(P), new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); m.castShadow = true; g.add(m); if (id !== 'arena') this.flags(g, c);
    this.staff = null; if (!Q.props) return; const crew = ['b_tank', 'b_staff', 'h_ump', 'h_dronov', 'h_berg']; if (!crew.every(n => People.d[n] && People.d[n].G)) { if (People.late) People.need(crew).then(() => { if (this.env === g && !this.staff) this.crew(g, x0); }).catch(() => { }); return; } this.crew(g, x0);
  }
  /* Судья на вышке, линейные и болбои. Загружаются после старта, чтобы игра открывалась быстрее */
  crew(g, x0) {
    this.staff = [];
    const add = (hd, x, y, z, ry, st) => { const b = new Athlete({ id: 'staff', hd, bd: 'b_staff', h: hd === 'berg' ? 1.86 : 1.81 }, 6, 0); b.grip.visible = false; b.root.position.set(x, y, z); b.root.rotation.y = ry; st.look = V(0, 1, -6); for (let i = 0; i < 24; i++) b.update(.05, st); g.add(b.root); this.staff.push({ a: b, st, ry }); };
    add('ump', x0 - .02, 1.44, 0, -Math.PI / 2, { sit: 1, mood: 'relax' });
    for (const [h, x, z, ry] of [['dronov', -5.4, -19.2, Math.PI], ['berg', 5.4, -19.2, Math.PI], ['berg', -9.8, -8.6, -Math.PI / 2], ['dronov', 9.8, -8.6, Math.PI / 2]]) add(h, x, 0, z, ry, { stand: 1, mood: 'relax' });
  }
  flags(g, c) { // флаги по верхнему краю чаши колышутся в шейдере
    const N = 40, pt = this.path(this.outer + .15), y = this.topY + 1.1, q = new T.PlaneGeometry(1.5, .95, 8, 1); q.translate(.75, 0, 0); const mt = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 }); mt.onBeforeCompile = s => { s.uniforms.uT = this.uF; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fp=instanceMatrix[3][0]*.7+instanceMatrix[3][2]*.4;transformed.z+=sin(uT*5.+position.x*4.2+fp)*.16*position.x;transformed.y-=position.x*position.x*.05;'); };
    const fm = new T.InstancedMesh(q, mt, N), pm = new T.InstancedMesh(new T.CylinderGeometry(.03, .04, 3.2, 6), new T.MeshStandardMaterial({ color: 0xe6e9ea, roughness: .4 }), N), o3 = new T.Object3D(), cs = [0xdcf047, 0xffffff, c.seat, 0xd9483b, 0x2f6fc1];
    for (let i = 0, k = 1; i < N; i++) { const l = (i + .5) / N * pt.len; while (k < pt.length - 1 && pt[k].l < l) k++; const a = pt[k - 1], b = pt[k], t = (l - a.l) / Math.max(1e-5, b.l - a.l), x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t); o3.position.set(x, y + 1.6, z); o3.rotation.y = 0; o3.updateMatrix(); pm.setMatrixAt(i, o3.matrix); o3.position.y = y + 2.65; o3.rotation.y = .5; o3.updateMatrix(); fm.setMatrixAt(i, o3.matrix); fm.setColorAt(i, _c.set(cs[i % cs.length])); } fm.frustumCulled = pm.frustumCulled = false; g.add(fm, pm);
  }
  buildBall() {
    const tex = canvasTex(256, 128, (x) => { x.fillStyle = '#d6ec2f'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,170,.18)' : 'rgba(120,150,10,.16)'; x.fillRect(rnd(256), rnd(128), 2, 2); } x.strokeStyle = '#fbfff0'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 256; i += 2) { const y = 64 + 34 * Math.sin(i / 256 * 12.566); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); });
    const m = this.ballM = new T.Mesh(new T.SphereGeometry(R, 22, 16), new T.MeshStandardMaterial({ map: tex, roughness: .92, emissive: 0x5a6a08, emissiveIntensity: .55 })); m.castShadow = true; this.scene.add(m);
    const st = canvasTex(64, 64, (x) => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(.5, 'rgba(0,0,0,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
    this.blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = .012; this.scene.add(this.blob);
    this.feet = [0, 1, 2, 3].map(() => { const f = new T.Mesh(this.blob.geometry, new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, opacity: .5, polygonOffset: true, polygonOffsetFactor: -3 })); f.rotation.x = -Math.PI / 2; f.position.y = .010; f.visible = false; this.scene.add(f); return f; });
    // след мяча — лента, повёрнутая к камере
    const n = this.trN = 22, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 8), 4)); const ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.trail = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); this.trail.frustumCulled = false; this.scene.add(this.trail); this.tr = [];
  }
  foot(i, x, z, y, on) { const f = this.feet[i]; f.visible = on !== false; f.position.x = x; f.position.z = z; f.scale.set(1.05 - y * .4, .78 - y * .3, 1); f.material.opacity = Math.max(.12, .5 - y * .6); }
  /* Цвет мяча из магазина */
  setBall(i) {
    if (this.ballI === i) return; this.ballI = i; const B0 = BALLS[i] || BALLS[0], old = this.ballM.material.map; this.trC = B0.tr;
    this.ballM.material.map = canvasTex(256, 128, x => { x.fillStyle = B0.c; x.fillRect(0, 0, 256, 128); for (let k = 0; k < 2600; k++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.10)'; x.fillRect(rnd(256), rnd(128), 2, 2); } x.strokeStyle = B0.c === '#f6f8f4' ? '#9aa79f' : '#fbfff0'; x.lineWidth = 5; x.beginPath(); for (let k = 0; k <= 256; k += 2) { const y = 64 + 34 * Math.sin(k / 256 * 12.566); k ? x.lineTo(k, y) : x.moveTo(k, y); } x.stroke(); });
    this.ballM.material.emissive.set(B0.c).multiplyScalar(.35); this.ballM.material.needsUpdate = true; if (old) old.dispose();
  }
  /* Автонастройка: на слабом устройстве трибуны редеют без пересборки */
  setCrowd(k) { this.crowdK = k; if (this.crowdM) this.crowdM.forEach(m => { m.count = Math.max(1, Math.floor(m.userData.full * k)); }); }
  buildFx() {
    const fg = new T.BufferGeometry(), nF = 26; fg.setAttribute('position', new T.BufferAttribute(new Float32Array(nF * 3).fill(-60), 3)); this.flash = new T.Points(fg, new T.PointsMaterial({ size: 1.5, map: canvasTex(64, 64, x => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(235,242,255,.7)'); q.addColorStop(1, 'rgba(200,220,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); this.flash.frustumCulled = false; this.scene.add(this.flash); this.wave = -1; this.uW = { value: -9 }; this.crowdK = 1;
    const n = this.pN = 420, g = new T.BufferGeometry(); this.pp = Array.from({ length: n }, () => ({ l: 0 })); this.pi = 0;
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-50), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
    this.pts = new T.Points(g, new T.PointsMaterial({ size: .09, vertexColors: true, transparent: true, opacity: .85, depthWrite: false })); this.pts.frustumCulled = false; this.scene.add(this.pts);
    // круг на корте от отскока и короткая вспышка у ракетки при сильном ударе
    const rt = canvasTex(128, 128, x => { const q = x.createRadialGradient(64, 64, 26, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.72, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); }); this.rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; m.l = 0; this.scene.add(m); return m; }); this.ri = 0;
    const ring = (r0, r1, c, o) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 40), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.visible = false; this.scene.add(m); return m; };
    this.aimM = ring(.34, .46, 0xdcf047, .85); this.aimM.add(new T.Mesh(new T.CircleGeometry(.09, 16), this.aimM.material)); this.standM = ring(.42, .54, 0xffffff, .6); this.landM = ring(.10, .24, 0xffffff, .55); this.goalM = ring(.16, .27, 0xffb03a, .9); this.targets = [];
  }
  puff(x, z, v, col) { const n = Math.floor(clamp(v * 2, 3, 16)); for (let i = 0; i < n; i++) this.part(x + rnd(-.05, .05), .03, z + rnd(-.05, .05), rnd(-1, 1), rnd(.4, 1.6), rnd(-1, 1), rnd(.25, .55), col, 5); }
  part(x, y, z, vx, vy, vz, l, c, g, dr = 2) { const p = this.pp[this.pi = (this.pi + 1) % this.pN]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = l; p.g = g; p.d = dr; const a = this.pts.geometry.attributes.color; _c.set(c); a.setXYZ(this.pi, _c.r, _c.g, _c.b); a.needsUpdate = true; }
  ring(x, y, z, r, t, col, op, face) { if (!this.Q || !this.Q.fx) return; const m = this.rings[this.ri = (this.ri + 1) % this.rings.length]; m.visible = true; m.l = m.t = t; m.r = r; m.o = op; m.face = face; m.position.set(x, y, z); m.material.color.set(col); m.material.blending = face ? T.AdditiveBlending : T.NormalBlending; if (!face) m.rotation.set(-Math.PI / 2, 0, 0); }
  /* Отскок: чем сильнее мяч, тем заметнее. v — скорость вниз, s — вдоль корта */
  impact(b, v, s) { const id = this.courtId, k = clamp((v * 1.4 + s) / 45); if (k < .18) return; this.ring(b.x, .016, b.z, .25 + k * .55, .16 + k * .16, id === 'clay' ? 0xffc9a4 : id === 'grass' ? 0xdff0b8 : 0xffffff, .25 + k * .4); if (this.Q && this.Q.fx > 1 && (id === 'hard' || id === 'arena') && k > .5) this.puff(b.x, b.z, 1.6, id === 'arena' ? 0x9fb4e8 : 0xcfdcf0); }
  confetti(x, z) { const cs = [0xdcf047, 0xffffff, 0xe0533a, 0x3d8be0, 0xf4b63a]; for (let i = 0; i < 260; i++) this.part(x + rnd(-6, 6), rnd(5, 11), z + rnd(-5, 5), rnd(-1.5, 1.5), rnd(-1, 1), rnd(-1.5, 1.5), rnd(3, 6), pick(cs), 1.2, 1); }
  buildMarks(g, id) { if (id !== 'clay' && id !== 'grass') { this.markM = null; return; } const m = this.markM = new T.InstancedMesh(new T.CircleGeometry(1, 14), new T.MeshBasicMaterial({ color: id === 'clay' ? 0x6e2c14 : 0x2e5a20, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 60); m.frustumCulled = false; for (let i = 0; i < 60; i++) m.setMatrixAt(i, MX(0, -9, 0, .001)); this.mi = 0; g.add(m); }
  /* След скольжения на грунте: одна полоса на каждое торможение, старые затираются по кругу */
  skid(i, x, z, vx, vz) { x *= this.ez; z *= this.ez;
    if (this.courtId !== 'clay' || !this.env) return; if (!this.skM || this.skM.parent !== this.env) { const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.skM = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0x8f3f22, transparent: true, opacity: .30, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 40); this.skM.frustumCulled = false; _m.makeScale(0, 0, 0); for (let k = 0; k < 40; k++) this.skM.setMatrixAt(k, _m); this.env.add(this.skM); this.skN = 0; this.skA = {}; }
    let a = this.skA[i]; if (!a) a = this.skA[i] = { n: this.skN = (this.skN + 1) % 20, x, z }; const dx = x - a.x, dz = z - a.z, L = Math.hypot(dx, dz); if (L < .12) return; const an = Math.atan2(dx, dz), px = Math.cos(an) * .15, pz = -Math.sin(an) * .15, q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), an);
    for (const s of [0, 1]) { const k = s ? 1 : -1; _m.compose(V((a.x + x) / 2 + px * k, .009, (a.z + z) / 2 + pz * k), q, V(.085, 1, L * (s ? 1 : .72))); this.skM.setMatrixAt(a.n * 2 + s, _m); } this.skM.instanceMatrix.needsUpdate = true;
  }
  skidEnd(i) { if (this.skA) this.skA[i] = null; }
  mark(b) { if (!this.markM) return; const s = Math.hypot(b.vx, b.vz), q = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(b.vx * this.ez, b.vz * this.ez), 0)).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2)); _m.compose(V(b.x * this.ez, .010, b.z * this.ez), q, V(.035, .035 + s * .0022, 1)); this.markM.setMatrixAt(this.mi = (this.mi + 1) % 60, _m); this.markM.instanceMatrix.needsUpdate = true; }
  setTargets(list) { this.targets.forEach(t => { this.scene.remove(t.m); t.m.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }); this.targets = (list || []).map(t => { const m = new T.Group(); [[t.r, t.c, .55], [t.r * .62, 0xffffff, .75], [t.r * .3, t.c, .95]].forEach(([r, c, o], i) => { const d = new T.Mesh(new T.CircleGeometry(r, 36), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - i, toneMapped: false })); d.rotation.x = -Math.PI / 2; d.position.y = .014 + i * .003; d.renderOrder = i; m.add(d); }); m.position.set(t.x, 0, t.z); this.scene.add(m); return Object.assign({ m, hit: 0 }, t); }); }
  cheer(k) { this.cheerT = Math.max(this.cheerT, k); }
  update(dt, ball) {
    this.uT.value += dt; this.uF.value += dt * lerp(1, this.uWind.value, .6); this.stepWeather(dt); this.cheerT = Math.max(0, this.cheerT - dt * .38); this.uC.value = damp(this.uC.value, Math.min(1, Math.max(this.cheerT * 1.6, this.tension || 0)), 5, dt);
    if (this.wave >= 0) { this.wave += dt * .34; this.uW.value = this.wave * 7.6 - 3.6; if (this.wave > 1) { this.wave = -1; this.uW.value = -9; } } // «волна» по трибунам
    if (dt > 0 && this.slots) { const pa = this.flash.geometry.attributes.position; let ch = false; for (let i = 0; i < pa.count; i++) { if (pa.getY(i) > 0) { if (rnd() < .35) { pa.setY(i, -60); ch = true; } } else if (this.uC.value > .45 && rnd() < dt * (this.courtId === 'arena' ? 5 : 1.6)) { const s = this.slots[Math.floor(rnd(this.slots.length))]; pa.setXYZ(i, s.x * this.ez, s.y + 1.1, s.z * this.ez); ch = true; } } if (ch) pa.needsUpdate = true; } // вспышки фотокамер
    if (this.led) this.led.offset.x += dt * .012;
    if (this.staff && dt > 0) for (const s of this.staff) { if (ball && !ball.hidden) { const p = s.a.root.position, dx = ball.x * this.ez - p.x, dz = ball.z * this.ez - p.z, c = Math.cos(s.ry), q = Math.sin(s.ry); s.st.look.set(dx * c - dz * q, ball.y - p.y, dx * q + dz * c); } if (s === this.staff[0]) s.st.talk = Snd.chairTalks; s.a.update(dt, s.st); }
    // сетка колышется после касания
    if (this.netDirty && this.netMesh) {
      this.netT += dt; const k = this.netK * Math.exp(-this.netT * 4) * Math.cos(this.netT * 16), on = Math.abs(this.netK) * Math.exp(-this.netT * 4) > .002;
      for (const [m, B0, tp] of [[this.netMesh, this.netBase, 0], [this.tape, this.tapeBase, 1]]) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - this.netX, y = B0[i * 3 + 1]; p.setZ(i, B0[i * 3 + 2] + (on ? k * Math.exp(-dx * dx * .9) * (tp ? .55 : Math.sin(clamp(y, 0, 1) * 2.4)) : 0)); } p.needsUpdate = true; } if (!on) this.netDirty = false;
    }
    for (const m of this.rings) if (m.visible) { m.l -= dt; if (m.l <= 0) { m.visible = false; continue; } const k = 1 - m.l / m.t; m.scale.setScalar(m.r * (.35 + 1.3 * Math.sqrt(k))); m.material.opacity = m.o * (1 - k); if (m.face) m.quaternion.copy(this.cam.quaternion); }
    const pa = this.pts.geometry.attributes.position; let any = false; for (let i = 0; i < this.pN; i++) { const p = this.pp[i]; if (p.l <= 0) continue; any = true; p.l -= dt; p.vy -= p.g * dt; const d = Math.exp(-p.d * dt); p.vx *= d; p.vz *= d; if (p.g < 2) { p.vy = Math.max(p.vy, -1.6); p.x += Math.sin(p.l * 5 + i) * dt * .6; } p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += p.vz * dt; if (p.l <= 0) p.y = -50; pa.setXYZ(i, p.x, p.y, p.z); } if (any) pa.needsUpdate = true;
    if (ball) this.drawBall(ball, dt);
  }
  drawBall(b, dt) {
    const m = this.ballM; m.visible = this.blob.visible = !b.hidden; this.trail.visible = !b.hidden && !b.held; if (b.hidden) { this.tr.length = 0; return; }
    m.position.set(b.x, b.y, b.z); const d = m.position.distanceTo(this.cam.position), px = R / (d * Math.tan(this.cam.fov * Math.PI / 360)) * innerHeight / 2, s = clamp(4.2 / px, 1, 2.6); m.scale.setScalar(b.held ? 1 : s);
    const w = Math.hypot(b.wx, b.wy, b.wz); if (w > 1 && !b.held) { _q.setFromAxisAngle(_v.set(b.wx / w, b.wy / w, b.wz / w), Math.min(1.2, w * dt)); m.quaternion.premultiply(_q); }
    const h = clamp(b.y / 6); this.blob.position.set(b.x, .013, b.z); this.blob.scale.setScalar(.16 * s + h * .35); this.blob.material.opacity = .95 - h * .55; if (b.held) this.blob.visible = false;
    const tr = this.tr; if (b.held || b.cut) { tr.length = 0; b.cut = false; } tr.unshift({ x: b.x, y: b.y, z: b.z }); if (tr.length > this.trN) tr.length = this.trN; const pa = this.trail.geometry.attributes.position, ca = this.trail.geometry.attributes.color, sp = clamp((Math.hypot(b.vx, b.vy, b.vz) - 9) / 30), P = b.pow ? [1, .62, .26] : this.trC || [.93, 1, .55], wd = b.pow ? 1.35 : 1;
    for (let i = 0; i < this.trN; i++) { const q = tr[Math.min(i, tr.length - 1)], n = tr[Math.min(i + 1, tr.length - 1)], k = 1 - i / this.trN; _v.set(q.x - n.x, q.y - n.y, q.z - n.z); _v2.set(this.cam.position.x - q.x, this.cam.position.y - q.y, this.cam.position.z - q.z); _v.cross(_v2); const l = _v.length() || 1, r = R * s * k * .85 * wd / l; pa.setXYZ(i * 2, q.x + _v.x * r, q.y + _v.y * r, q.z + _v.z * r); pa.setXYZ(i * 2 + 1, q.x - _v.x * r, q.y - _v.y * r, q.z - _v.z * r); const o = k * k * (b.pow ? .78 : .6) * sp, g2 = b.pow ? lerp(.45, 1, k) : 1; ca.setXYZW(i * 2, P[0], P[1] * g2, P[2] * g2, o); ca.setXYZW(i * 2 + 1, P[0], P[1] * g2, P[2] * g2, o); } pa.needsUpdate = ca.needsUpdate = true;
  }
  render() { this.r.render(this.scene, this.cam); }
}
/* ============================ 7б. ПОГОДА, СЛЕД МЯЧА, КУБОК ============================ */
/* Погода меняет только свет, небо и мелочи вокруг корта. На полёт мяча она не влияет. */
const WX = {
  sun: { n: 'Солнечно', sun: 1, hemi: 1, cl: .10, gr: 0, sp: 1, wind: 1, rain: 0 },
  cloud: { n: 'Облачно', sun: .58, hemi: 1.0, cl: .85, gr: .30, sp: 1.6, wind: 1.3, rain: 0 },
  grey: { n: 'Пасмурно', sun: .16, hemi: 1.12, cl: 1, gr: .75, sp: 1.8, wind: 1.4, rain: 0 },
  wind: { n: 'Ветрено', sun: .88, hemi: 1.02, cl: .55, gr: .12, sp: 6, wind: 3.2, rain: 0 },
  rain: { n: 'Лёгкий дождь', sun: .14, hemi: 1.12, cl: 1, gr: .85, sp: 2.4, wind: 1.7, rain: 1 }
};
const WX_NEXT = { sun: ['cloud', 'cloud', 'wind'], cloud: ['sun', 'sun', 'grey', 'wind'], grey: ['cloud', 'cloud', 'rain'], wind: ['sun', 'cloud'], rain: ['grey', 'cloud'] };
Object.assign(World.prototype, {
  /* t — вид погоды или 'auto' (сама меняется раз в пару минут) */
  weather(t, now = true) {
    this.wxAuto = !WX[t]; if (!this.wxAuto) this.wx = t; else if (!this.wx || now) this.wx = pick(['sun', 'sun', 'sun', 'cloud', 'cloud', 'wind', 'grey']);
    this.wxT = rnd(80, 150); if (now || !this.wc) this.wc = Object.assign({}, WX[this.wx]);
  },
  buildWeather() {
    const tex = canvasTex(1024, 512, (x, w, h) => { for (let i = 0; i < 30; i++) { const cx = rnd(w), cy = rnd(h * .14, h * .46), s = rnd(.8, 2.0); for (let k = 0; k < 30; k++) { const px = cx + gauss() * 50 * s, py = cy + gauss() * 9 * s, r = rnd(12, 34) * s, v = Math.round(rnd(205, 250)); for (const o of [0, -w, w]) { const q = x.createRadialGradient(px + o, py, 0, px + o, py, r); q.addColorStop(0, `rgba(${v},${v},${v + 4},.20)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = q; x.fillRect(px + o - r, py - r, 2 * r, 2 * r); } } } });
    const m = this.cloudM = new T.Mesh(new T.SphereGeometry(238, 32, 16, 0, 6.2832, 0, 1.62), new T.MeshBasicMaterial({ map: tex, side: T.BackSide, transparent: true, depthWrite: false, fog: false, opacity: 0 })); tex.wrapS = T.RepeatWrapping; tex.repeat.set(1, .515); tex.offset.set(0, .485); m.renderOrder = -9; m.frustumCulled = false; this.scene.add(m);
    const n = this.rainN = 420, a = new Float32Array(n * 6), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { const X = rnd(-19, 19), Y = rnd(0, 15), Z = rnd(-26, 26); a.set([X, Y, Z, X + .02, Y + .42, Z], i * 6); } g.setAttribute('position', new T.BufferAttribute(a, 3)); this.rainM = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xcfe0ea, transparent: true, opacity: 0, depthWrite: false })); this.rainM.frustumCulled = false; this.rainM.visible = false; this.scene.add(this.rainM);
  },
  stepWeather(dt) {
    if (!this.wc) this.weather('auto'); if (!this.cloudM) this.buildWeather(); const S = this.S || SKY[this.courtId], in1 = this.courtId === 'arena', c = this.wc, q = WX[this.wx]; this.cloudM.visible = !in1; if (in1) { this.rainM.visible = false; this.uWind.value = 1; this.r.toneMappingExposure = 1; this.hemi.intensity = S.hemi * (this.glow || 1); this.sun.intensity = this.sun2 ? S.si * .72 : S.si; if (this.sun2) this.sun2.intensity = S.si * .42; return; }
    if (this.wxAuto && dt > 0 && (this.wxT -= dt) <= 0) { this.wx = pick(WX_NEXT[this.wx]); this.wxT = rnd(80, 150); Comm.weather(this.wx); }
    for (const k of ['sun', 'hemi', 'cl', 'gr', 'sp', 'wind', 'rain']) c[k] = damp(c[k], q[k], .28, dt); this.cloudR = (this.cloudR || 0) + dt * c.sp * .0016; this.cloudM.rotation.y = this.cloudR; this.cloudM.material.opacity = c.cl;
    // тень от проходящего облака
    const sh = 1 - .30 * c.cl * smooth(clamp(Math.sin(this.cloudR * 90) * 1.6 - .5)) * (1 - c.gr); this.sun.intensity = S.si * (S.fl ? lerp(.82, 1, c.sun) : c.sun * sh); this.hemi.intensity = S.hemi * c.hemi * (this.glow || 1); const g = 1 - c.gr * .42; this.r.toneMappingExposure = .92 * (1 - c.gr * .20); this.skyMesh.material.color.setRGB(g, g, g * 1.02); this.cloudM.material.color.setScalar(1 - c.gr * .36); if (this.scene.fog) { _c.set(S.fog); const L = (_c.r + _c.g + _c.b) / 3; this.scene.fog.color.setRGB(lerp(_c.r, L, c.gr) * g, lerp(_c.g, L, c.gr) * g, lerp(_c.b, L, c.gr) * g); }
    if (this.crowdM && this.crowdM[0]) this.crowdM[0].material.uniforms.tint.value.copy(this.tint0).multiplyScalar(1 - c.gr * .22); this.uWind.value = c.wind; if (this.sun2) { this.sun2.intensity = this.sun.intensity * .42; this.sun.intensity *= .72; } if (this.floor) { /* мокрый корт темнее и блестит */ this.wet = damp(this.wet || 0, c.rain, .12, dt); const w = this.wet; this.floor.roughness = lerp(this.floorR, this.courtId === 'grass' ? .62 : .24, w); this.floor.envMapIntensity = lerp(this.floorE, 1.15, w); this.floor.color.setScalar(1 - w * .26); } if (dt > 0 && c.wind > 2 && rnd() < dt * 5) this.part(rnd(-12, -8), rnd(.4, 3.5), rnd(-16, 16), rnd(5, 9), rnd(-.3, .6), rnd(-1, 1), rnd(1.2, 2.4), this.courtId === 'clay' ? 0xc98a5e : 0x9fb06a, .8, .2);
    const rm = this.rainM; rm.visible = c.rain > .03; if (rm.visible) { rm.material.opacity = c.rain * .42; if (dt > 0) { const p = rm.geometry.attributes.position, a = p.array; for (let i = 0; i < this.rainN; i++) { const o = i * 6; let y = a[o + 1] - dt * (13 + (i % 7)); if (y < 0) { y += 15; const X = rnd(-19, 19), Z = rnd(-26, 26); a[o] = X; a[o + 3] = X + .03; a[o + 2] = a[o + 5] = Z; } a[o + 1] = y; a[o + 4] = y + .42; } p.needsUpdate = true; } }
  },
  /* След для видеоповтора: труба по траектории и пятно на корте */
  hawk(pts, h) {
    if (pts && this.rings) this.rings.forEach(m => { m.visible = false; });
    if (this.hkG) { this.hkG.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); this.scene.remove(this.hkG); this.hkG = null; } if (!pts) return; const g = this.hkG = new T.Group(), cv = new T.CatmullRomCurve3(pts);
    g.add(new T.Mesh(new T.TubeGeometry(cv, Math.min(160, pts.length * 2), R * .8, 8), new T.MeshBasicMaterial({ color: 0xdcf047, transparent: true, opacity: .42, depthWrite: false, toneMapped: false })));
    const s = Math.hypot(h.vx, h.vz), m = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: h.d >= 0 ? 0x1c5f3f : 0xb3261e, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 })); m.scale.set(R, R * (1 + s * .022), 1); m.quaternion.setFromEuler(new T.Euler(0, Math.atan2(h.vx, h.vz), 0)).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2)); m.position.set(h.x, .012, h.z); g.add(m); this.scene.add(g);
  }
});
Object.defineProperty(World.prototype, 'wxName', { get() { const n = WX[this.wx || 'sun'].n; return this.courtId === 'arena' ? 'Крытая арена' : this.tod !== 'eve' ? n : this.wx === 'sun' ? 'Ясный вечер' : 'Вечер, ' + n.toLowerCase(); } });
/* Кубок для церемонии */
function buildCup(gold = 0xe2b13c) {
  const g = new T.Group(), P = [[0, .0], [.10, .0], [.105, .03], [.05, .06], [.028, .10], [.032, .15], [.10, .20], [.145, .28], [.155, .38], [.165, .40], [.150, .40], [.135, .29], [.08, .21], [0, .19]].map(p => new T.Vector2(p[0], p[1])), M = new T.MeshStandardMaterial({ color: gold, metalness: .92, roughness: .2, side: T.DoubleSide, envMapIntensity: 1.5 });
  g.add(new T.Mesh(new T.LatheGeometry(P, 36), M)); for (const s of [-1, 1]) { const h = new T.Mesh(new T.TorusGeometry(.07, .012, 8, 20, 4.2), M); h.position.set(s * .155, .30, 0); h.rotation.z = s > 0 ? -2.1 : 1.04; g.add(h); } const b = new T.Mesh(new T.CylinderGeometry(.11, .12, .07, 24), new T.MeshStandardMaterial({ color: 0x2a1c12, roughness: .5 })); b.position.y = -.035; g.add(b); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

/* ============================ 8. ИГРОК И ИИ ============================ */
const T_IDEAL = 1.11, T_GAUGE = 1.36, TOSS_V = 5.6; // тайминг подачи
const CLEAN = .88; // с этой чистоты мяч считается пойманным в центр струн
const SHOT_NAMES = { flat: 'Удар', top: 'Топспин', slice: 'Резаный', lob: 'Свеча', drop: 'Укороченный', volley: 'Удар с лёта', smash: 'Смэш' };

class Player {
  constructor(m, idx, o) {
    this.m = m; this.idx = idx; this.team = idx % 2; this.side = this.team ? -1 : 1; this.ch = o.ch; this.human = !!o.human; this.kit = o.kit === undefined ? o.ch.kit : o.kit; this.racket = o.racket || 0;
    const up = o.up || {}, s = k => clamp(o.ch[k] + (up[k] || 0) * .5, 1, 11); this.st = { spd: s('spd'), pow: s('pow'), acc: s('acc'), sta: s('sta') };
    this.x = this.team ? -1 : 1; this.z = this.side * (COURT.L + .8); this.y = 0; this.vx = this.vz = this.vy = 0;
    this.spd = 4.35 + this.st.spd * .17; this.pow = .80 + this.st.pow * .034; this.acc = this.st.acc / 10; this.stam = 100; this.err = 1;
    this.inp = { x: 0, z: 0, run: false }; this.arm = null; this.mood = ''; this.moodT = 0; this.stepT = 0;
    this.stats = { pts: 0, aces: 0, df: 0, win: 0, ue: 0, fsIn: 0, fsTot: 0, max: 0, clean: 0, netpt: 0, dist: 0, bp: 0, games: 0, srv: 0, drops: 0, smash: 0 };
    this.a = new Athlete(o.ch, this.kit, this.racket, Object.assign({}, o.gear, { band: o.band })); this.gear = o.gear || {}; this.stO = { fx: 0, fz: 0, look: V(), jump: 0, tired: 0, hold: false, mood: '', ax: 0, az: 0 }; this.aax = this.aaz = 0; m.w.dyn.add(this.a.root);
  }
  local(x, z) { return { x: (x - this.x) * this.side, z: (z - this.z) * this.side }; }
  press(type) {
    const m = this.m; if (m.paused || !this.human) return; if (m.sc) { m.sc.skip = true; return; } if (m.card === 2 && m.stT > 1.9) { m.skip = true; return; } if (m.cu && !m.card && m.state === 'point' && m.stT > .8) { m.stT = Math.max(m.stT, 2.4); return; }
    if ((m.state === 'ready' || m.state === 'toss') && m.srv === this.idx) { m.serveKey(type); return; }
    if (m.state !== 'rally' || m.ball.last === this.team) { if (this.a.sw.mode === 'idle' && m.state === 'rally') this.pre = { type, t: m.t }; return; }
    this.arm = { type, t: m.t, held: true, rel: 0 };
  }
  /* Свайп: g = {tx,tz — цель, c — сила 0..1, curve — подкрутка вбок, type} */
  swipe(g) {
    const m = this.m; if (m.paused || m.state !== 'rally') return false; this.goal = null; const a = { type: g.type, t: m.t, held: false, rel: m.t, fix: g.c, tx: g.tx, tz: g.tz, curve: g.curve, sw: true };
    if (m.ball.last === this.team) { this.preSw = a; return false; } this.arm = a; return true;
  }
  release(type) { if (this.arm && this.arm.held && (!type || this.arm.type === type)) { this.arm.held = false; this.arm.rel = this.m.t; } this.pre = null; }
  charge() { const a = this.arm; return a ? a.fix !== undefined ? a.fix : clamp(((a.held ? this.m.t : a.rel) - a.t) / .8) : 0; }
  move(dt, ix, iz, run, cap) {
    const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const moving = l > .08;
    let v = this.spd * (this.arm && this.arm.held && this.human ? .88 : 1); this.running = run && moving && this.stam > 2;
    if (this.running) { v *= lerp(1.10, 1.38, clamp(this.stam / 35)); this.stam -= dt * 9.5 * (1.5 - this.st.sta * .085); } else this.stam += dt * (moving ? 2.6 : 6) * (.6 + this.st.sta * .06);
    this.stam = clamp(this.stam, 0, 100); if (cap) v = Math.min(v, cap);
    // разгон сильнее с места, на скорости слабее; смена направления — через торможение опорной ногой
    const sp = Math.hypot(this.vx, this.vz), clay = this.m.w.courtId === 'clay', tx = ix * v, tz = iz * v, turn = sp > 1 && moving ? (this.vx * tx + this.vz * tz) / (sp * Math.max(.1, Math.hypot(tx, tz))) : 1;
    const ac = (moving ? (turn < 0 ? (clay ? 19 : 25) : lerp(27, 15, clamp(sp / v)) * (turn < .7 ? 1.15 : 1)) : clay ? 15 : 21) * (this.human ? 1.12 : 1) * dt, dx = tx - this.vx, dz = tz - this.vz, d = Math.hypot(dx, dz), pvx = this.vx, pvz = this.vz;
    if (sp > 4.3 && (turn < -.2 || !moving) && this.m.mode !== 'demo' && this.m.t - (this.sqT || -9) > .55) { this.sqT = this.m.t; Snd.squeak(this.m.w.courtId, this.x, this.side < 0 ? 1 : 0); } if (clay && sp > 4.2 && (turn < 0 || !moving) && rnd() < .3) this.m.w.puff(this.x, this.z, 2, 0xd08a62); if (d > ac) { this.vx += dx / d * ac; this.vz += dz / d * ac; } else { this.vx = tx; this.vz = tz; }
    { const now = Math.hypot(this.vx, this.vz), dec = dt > 0 ? (sp - now) / dt : 0; if (this.y === 0 && sp > (clay ? 2.5 : 3.8) && (dec > (clay ? 6 : 13) || turn < -.3)) { this.slT = clay ? .30 : .14; this.slK = clay ? clamp((sp - 1.6) / 2.6, .35, 1) : .38; } this.slT = Math.max(0, (this.slT || 0) - dt); if (now < .5 && this.slT > .08) this.slT = .08; if (clay && this.slT > 0 && sp > 1.6) this.m.w.skid(this.idx, this.x, this.z, this.vx, this.vz); else if (clay) this.m.w.skidEnd(this.idx); }
    if (dt > 0) { this.aax = damp(this.aax, (this.vx - pvx) / dt, 9, dt); this.aaz = damp(this.aaz, (this.vz - pvz) / dt, 9, dt); }
    const ox = this.x, oz = this.z; this.x = clamp(this.x + this.vx * dt, -COURT.WX + .6, COURT.WX - .6); this.z = this.side * clamp(this.side * (this.z + this.vz * dt), .7, COURT.WZ - 1.4); const ds = Math.hypot(this.x - ox, this.z - oz); this.stats.dist += this.m.state === 'rally' ? ds : 0;
    this.stepT += ds; if (this.stepT > 1.25) { this.stepT = 0; if (this.m.mode !== 'demo') Snd.step(); }
  }
  goto(dt, x, z, run, max) { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d < .06) { this.move(dt, 0, 0); return true; } const k = Math.min(1, d * 1.35 + .05); this.move(dt, dx / d * k, dz / d * k, run && d > .8, max); return d < .25; }
  /* Анимация замаха синхронизируется с расчётным временем контакта */
  animate(dt) {
    const m = this.m, b = m.ball, sw = this.a.sw, sc = this.a.scale; if (this.y > 0 || this.vy > 0) { this.vy -= G * dt; this.y = Math.max(0, this.y + this.vy * dt); if (this.y === 0) this.vy = 0; }
    const live = m.state === 'rally' && b.last !== this.team && b.last >= 0 && b.bounces < 2;
    if (sw.mode === 'follow') { sw.s += dt / (sw.kind === 'sv' ? .55 : .42); if (sw.s >= 1.25) { sw.mode = 'idle'; } }
    else if (sw.kind === 'sv' && sw.mode === 'prep') { const t = sw.toss = m.tossT; sw.s = m.state === 'toss' ? Math.min(-.06, -1 + smooth((t - (T_IDEAL - .30)) / .32)) : -1; const u = Math.max(t, T_IDEAL) - .18; sw.c.set(-.16 + .30 * u, clamp(1.75 * sc + TOSS_V * u - 4.905 * u * u, 2.05, 2.8), -.38 - .14 * u).divideScalar(sc); if (m.state !== 'toss' && m.state !== 'ready') sw.mode = 'idle'; }
    else if (sw.mode === 'whiff') { sw.s += dt / .16; if (sw.s >= 0) { sw.mode = 'follow'; sw.s = 0; } }
    else if (this.arm && live) {
      const fr = (this.z - b.z) * this.side, df = (this.vz - b.vz) * this.side, th = df < -1 ? (fr - .55) / -df : 9;
      if (sw.mode === 'fwd' && th < -.05) { sw.mode = 'follow'; sw.s = 0; } // мяч уже пролетел: удар доводится до конца, а не застывает
      else if (th < .75 && th > -.2) {
        const t = Math.max(0, th); let y = b.y + b.vy * t - 4.9 * t * t; if (y < .25) y = b.bounces ? .4 : .95; const lx = ((b.x + b.vx * t) - this.x - this.vx * t) * this.side;
        if (sw.mode !== 'fwd') { const pr = sw.mode === 'prep', kind = y > (pr && sw.kind === 'oh' ? 1.86 : 1.98) * sc ? 'oh' : lx >= (pr && sw.kind === 'bh' ? .16 : pr && sw.kind === 'fh' ? -.3 : -.08) ? 'fh' : 'bh'; if (sw.mode === 'idle' || kind !== sw.kind) { sw.kind = kind; } sw.mode = 'prep'; sw.s = -1; sw.type = this.arm.type; }
        sw.c.set(clamp(lx, -1.7, 1.7) / sc, clamp(y, .15, 2.75) / sc, -.55 / sc); if (Math.abs(sw.c.x) < .32 && sw.kind !== 'oh') sw.c.x = .32 * (sw.kind === 'bh' ? -1 : 1);
        if (th < .15) { if (sw.mode !== 'fwd') { sw.mode = 'fwd'; Snd.whoosh(); if (y > 2.3 * sc && this.y === 0) this.vy = 3.1; } sw.s = -clamp(th / .15); }
      } else if ((this.arm.held && th > 0) || sw.mode === 'prep') { if (sw.mode === 'idle') { const lx = (b.x - this.x) * this.side; sw.kind = lx >= 0 ? 'fh' : 'bh'; sw.c.set(lx >= 0 ? .8 : -.8, 1, -.55); sw.type = this.arm.type; } sw.mode = 'prep'; sw.s = -1; }
    } else if (sw.mode === 'prep' || sw.mode === 'fwd') { sw.mode = 'idle'; }
    if (this.moodT > 0) { this.moodT -= dt; if (this.moodT <= 0) this.mood = ''; }
    const lx = Math.abs(sw.c.x) > 1.25 && (sw.mode === 'fwd' || sw.mode === 'follow') && sw.kind !== 'sv' ? Math.sign(sw.c.x) * (Math.abs(sw.c.x) - 1.2) * this.side : 0; this.lunge = damp(this.lunge || 0, lx * (sw.mode === 'follow' ? Math.max(0, 1 - sw.s) : 1), 18, dt);
    this.a.root.position.set(this.x + this.lunge, this.y, this.z); this.a.root.rotation.y = this.side > 0 ? 0 : Math.PI;
    const S = this.stO; S.look.set((b.x - this.x) * this.side, b.y, (b.z - this.z) * this.side); if (b.hidden || this.mood === 'relax') S.look.set(0, 1.5, -8);
    S.fx = this.vx * this.side; S.fz = this.vz * this.side; S.ax = this.aax * this.side; S.az = this.aaz * this.side; S.jump = this.y; S.slide = this.slT > 0 ? this.slK : 0; S.tired = clamp((55 - this.stam) / 55); S.hold = m.state === 'ready' && m.srv === this.idx; S.mood = sw.mode === 'idle' ? this.mood : ''; const rl = m.state === 'rally'; if (this.actT > 0) this.actT -= dt; S.act = this.actT > 0 && sw.mode === 'idle' ? this.act : ''; S.drib = m.state === 'ready' && m.srv === this.idx && m.drib ? m.dribH : undefined;
    S.pep = m.state === 'ready' || m.state === 'walk' ? 1 : .35; if (this.joyT > 0) this.joyT -= dt; S.joy = this.joyT > 0 ? this.joy : this.mood ? undefined : rl ? .08 : .55; S.talk = m.mode === 'demo' ? 0 : Talk.mouth(this); if (m.cu === this && m.stT > .5) S.look.set(Math.sin(m.t) * .4, 1.62, -4); this.a.update(dt, S); m.w.foot(this.idx, this.x + this.lunge, this.z, this.y, this.a.root.visible);
  }
  do(act, t = 1.6, joy) { this.act = act; this.actT = t; if (joy !== undefined) { this.joy = joy; this.joyT = t + .4; } }
  whiff() { const sw = this.a.sw; sw.mode = 'whiff'; sw.s = -1; if (sw.kind === 'sv') sw.kind = 'fh'; sw.c.set(sw.kind === 'bh' ? -.8 : .8, 1, -.55); Snd.whoosh(); this.arm = null; }
}

/* Лучшая точка приёма мяча: где и когда игрок успевает его встретить */
function planIntercept(p, path, o = {}) {
  let best = null, bc = 1e9; const v = p.spd * (o.sprint === false ? 1 : 1.25) * (o.move || 1), sc = p.a.scale;
  for (let i = 0; i < path.length; i += 2) {
    const s = path[i]; if (s.z * p.side < .5 || s.bn >= 2) continue; const vol = s.bn === 0; if (vol && !o.volley) continue; if (s.y < .3 || s.y > 2.35 * sc) continue;
    const up = o.oh && vol && s.y > 2.08 * sc && path[i + 2] && path[i + 2].y < s.y; /* свеча идёт вниз: бьём над головой */ if (o.oh > 1 && !up) continue;
    for (const h of [1, -1]) {
      if (o.hand && h !== o.hand) continue; const px = clamp(s.x - h * p.side * (up ? .5 : .75), -9.8, 9.8), pz = clamp((s.z + p.side * .5) * p.side, .9, 18.4) * p.side, d = Math.hypot(px - p.x, pz - p.z), sl = s.t - d / v - (o.wait || 0);
      const c = (up ? Math.abs(s.y - 2.2) : Math.abs(s.y - 1.05) * (s.y > 1.6 ? .9 : .55)) + (sl < 0 ? -sl * 14 : 0) + d * .05 + s.t * .12 + (h < 0 ? .12 : 0) + (vol ? (o.volley > 1 ? -.35 : .5) : 0); if (c < bc) { bc = c; best = { x: px, z: pz, t: s.t, y: s.y, bx: s.x, bz: s.z, late: sl < -.05, vol }; }
    }
  } return best;
}

/* Шесть манер игры. pow — сила, care — осторожность, wait — сколько ударов терпит до атаки, net — тяга к сетке,
   back — где стоит за линией, sv и svA — скорость и точность подачи, b — любимые удары */
const PLAY = {
  all: { n: 'Универсал', d: 'Меняет удары и подстраивается под вас.', tip: 'Играйте разнообразно: шаблон он запомнит.', pow: 1, care: 1, wait: 2, net: .12, back: .9, sv: 1, svA: 1, miss: 1, b: {} },
  pow: { n: 'Агрессивный', d: 'Бьёт сильно и рано идёт в атаку, но чаще ошибается.', tip: 'Держите мяч глубоко и ждите его ошибку.', pow: 1.4, care: .62, wait: 1, net: .16, back: .4, sv: 1.04, svA: .95, miss: 1.16, b: { flat: .20, slice: -.15, lob: -.2 } },
  def: { n: 'Защитный', d: 'Далеко стоит, всё достаёт и подрезает.', tip: 'Укороченный удар и выход к сетке ломают его игру.', pow: .6, care: 1.5, wait: 6, net: 0, back: 1.9, sv: .95, svA: 1.05, miss: .82, b: { slice: .20, lob: .12, top: .10, flat: -.15, drop: -.1 } },
  srv: { n: 'Сильная подача', d: 'Набирает очки подачей и первым же ударом.', tip: 'Отойдите глубже на приёме и затягивайте розыгрыш.', pow: 1.25, care: .85, wait: 1, net: .2, back: .8, sv: 1.10, svA: 1.12, miss: 1.08, b: { flat: .14, drop: -.05 } },
  net: { n: 'Игра у сетки', d: 'При каждом удобном случае бежит вперёд и бьёт с лёта.', tip: 'Обводите по линии или перебрасывайте свечой.', pow: 1, care: .95, wait: 1, net: .62, back: .5, sv: 1.02, svA: 1.04, miss: 1, b: { slice: .12, flat: .05 } },
  rally: { n: 'Длинные розыгрыши', d: 'Не спешит, гоняет из угла в угол и ждёт, когда вы устанете.', tip: 'Берегите силы и сокращайте розыгрыш короткими мячами.', pow: .8, care: 1.25, wait: 8, net: .03, back: 1.2, sv: .97, svA: 1, miss: .86, b: { top: .24, flat: -.12, lob: -.1 } }
};
/* Покрытие меняет план на игру: на грунте терпят и крутят, на траве идут вперёд и режут */
const AT_COURT = { hard: { back: 0, wait: 0, net: 0, b: {} }, clay: { back: .65, wait: 2, net: -.05, b: { top: .15, drop: .07, flat: -.10, slice: -.03 } }, grass: { back: -.35, wait: -1, net: .11, b: { slice: .12, flat: .10, top: -.07 } }, arena: { back: -.1, wait: 0, net: .02, b: { flat: .05 } } };
const PLAY_BY = { 'Быстрые ноги': 'rally', 'Пушечная подача': 'srv', 'Мотор': 'rally' }, playOf = ch => PLAY[PLAY_BY[ch.style] || ch.ai] || PLAY.all;

class AI {
  constructor(m, p, lv, o = {}) { this.m = m; this.p = p; this.sty = playOf(p.ch); this.set(lv); this.o = o; this.seen = -1; this.net = false; p.err = this.k.err; this.tac = p.ch.ai === 'pow' ? 'attack' : p.ch.ai === 'def' ? 'defend' : p.ch.ai === 'net' ? 'net' : 'base'; this.home0 = this.tac; this.run = 0; this.svW = [0, 0, 0]; this.weak = [0, 0]; this.hab = 0; this.tried = {}; this.mem = { n: 0, drop: 0, lob: 0, slice: 0, pow: 0, net: 0, fh: .8, bh: .8, nf: 0, nb: 0, sv: [[0, 0], [0, 0]], sn: 0 }; this.cm = null; this.env = AT_COURT[m.w.courtId] || AT_COURT.hard; }
  /* Итог розыгрыша: ИИ запоминает, куда выгодно бить, и меняет тактику, если проигрывает */
  learn(won, side) {
    if (side !== undefined) this.weak[side] = clamp(this.weak[side] + (won ? 1 : -.7), -3, 4); if (won) { this.run = Math.max(0, this.run - 1); this.tried[this.tac] = (this.tried[this.tac] || 0) + 1; return; }
    this.tried[this.tac] = (this.tried[this.tac] || 0) - 1; if (++this.run < (this.lv > 1.2 ? 2 : this.lv > .5 ? 3 : 5)) return; this.run = 0;
    const L = ['base', 'attack', 'defend', 'net'].filter(t => t !== this.tac && (t !== 'net' || this.p.st.spd >= 7 || this.p.ch.ai === 'net') && (t !== 'defend' || this.p.stam > 45)); L.sort((a, b) => (this.tried[b] || 0) - (this.tried[a] || 0) + rnd(-.8, .8)); this.tac = L[0];
  }
  /* Чужой удар: копим привычку соперника бить влево или вправо */
  watch(dir) { this.hab = clamp(this.hab * .85 + dir * .3, -1, 1); }
  /* Что соперник делает чаще всего. Старое постепенно забывается, поэтому смена стиля его сбивает */
  note(p, type, tx, c, q) {
    const M = this.mem, f = .88, up = (k, v) => { M[k] = M[k] * f + (v ? 1 - f : 0); }; M.n++; up('drop', type === 'drop'); up('lob', type === 'lob'); up('slice', type === 'slice'); up('pow', c > .55 || type === 'smash'); up('net', Math.abs(p.z) < 7.5);
    if (p.a.sw.kind === 'bh') { M.bh = lerp(M.bh, q, .14); M.nb++; } else if (p.a.sw.kind === 'fh') { M.fh = lerp(M.fh, q, .14); M.nf++; }
  }
  /* Насколько хорошо соперник умеет пользоваться замеченным */
  get iq() { return clamp((this.lv + .4) / 2.6); }
  /* Подача соперника: с какой стороны и куда он подаёт чаще. d: 1 — в поле, 0 — в центр */
  noteServe(deuce, wide) { const s = this.mem.sv[deuce ? 0 : 1]; s[0] *= .85; s[1] *= .85; s[wide ? 1 : 0]++; this.mem.sn++; }
  lean(deuce) { const s = this.mem.sv[deuce ? 0 : 1], n = s[0] + s[1]; return n < 1.9 ? 0 : clamp((s[1] - s[0]) / n, -1, 1) * this.iq; }
  /* Где ждать мяч: покрытие, сила и укороченные удары соперника */
  get depth() { const M = this.mem, k = this.iq * clamp(M.n / 10); return this.env.back + (M.pow * 1.1 - M.drop * 4.2) * k; }
  /* Комбинации: первый удар готовит второй */
  combo(q, o) {
    const m = this.m, W = Math.abs(q.x), r = rnd(); this.cm = null; if (this.lv < .2 || !o) return; const n = m.rally + 1, my = this.p.idx, bh = -o.side;
    if (q.type === 'drop') this.cm = { k: 'over', n: n + 1, x: -Math.sign(q.x) }; else if (W > 2.1 && (q.type === 'top' || q.type === 'flat')) this.cm = { k: r < .24 + this.iq * .14 ? 'behind' : 'open', n: n + 1, x: Math.sign(q.x) };
    else if (q.type === 'slice' && Math.sign(q.x) === bh && this.sty.net + this.env.net > .1 && r < .6) { this.cm = { k: 'charge', n: n + 1, x: bh }; this.go = true; } else if (q.type === 'top' && Math.sign(q.x) === bh && r < .45) this.cm = { k: 'moon', n: n + 1, x: bh, c: ((this.lc && this.lc.k === 'moon' && this.lc.c) || 0) + 1 }; this.lc = this.cm;
  }
  comboBias(type, x) {
    const c = this.cm; if (!c || c.n !== this.m.rally) return 0; const s = Math.abs(x) < 1 ? 0 : Math.sign(x), g = lerp(.16, .42, this.iq);
    if (c.k === 'open') return s === -c.x && type !== 'lob' && type !== 'slice' ? g : 0; if (c.k === 'behind') return s === c.x && (type === 'top' || type === 'flat') ? g : 0; if (c.k === 'over') return type === 'lob' ? g * 1.1 : s === c.x ? g * .6 : 0; if (c.k === 'charge') return type === 'flat' || type === 'drop' ? g * .7 : 0;
    return c.c >= 2 ? (s === -c.x && type === 'flat' ? g * 1.2 : 0) : s === c.x && type === 'top' ? g * .8 : 0;
  }
  /* Простыми словами: к чему соперник приспособился (показываем после матча) */
  learned() {
    const M = this.mem, L = []; if (this.lv < .15 || M.n < 14) return L; if (M.drop > .10) L.push('Часто встречает укороченные и стал стоять ближе к корту.'); if (M.net > .26) L.push('Запомнил ваши выходы к сетке: чаще обводит и бросает свечу.'); if (M.pow > .42) L.push('Отошёл глубже, чтобы успевать за сильными ударами.'); if (M.nb > 6 && M.nf > 6 && Math.abs(M.fh - M.bh) > .07) L.push(M.bh < M.fh ? 'Нашёл слабое место и чаще играет вам под удар слева.' : 'Чаще играет вам под удар справа: там вы ошибались больше.');
    if (Math.abs(this.hab) > .45) L.push(`Ждёт удары ${(this.hab > 0) === (this.m.pl[0].side > 0) ? 'вправо' : 'влево'}: туда вы бьёте чаще.`); for (const [i, n] of [[1, 'справа'], [0, 'слева']]) { const l = this.lean(!i); if (Math.abs(l) > .4) L.push(`Угадывает подачу ${l > 0 ? 'в боковую линию' : 'в центр'}, когда вы подаёте ${n === 'справа' ? 'слева' : 'справа'}.`); } return L.slice(0, 3);
  }
  /* Все боты мягче своей подписи: игрок с телефона не обязан играть идеально */
  set(lv) { lv = -1 + (lv + 1) * (this.m.mode === 'demo' ? 1 : .82); this.lv = lv; this.k = aiParams(lv); }
  update(dt) {
    const m = this.m, p = this.p, b = m.ball, k = this.k;
    if (m.state === 'rally') {
      if (m.dbl && !(b.last !== p.team && b.last >= 0 && m.mine(p))) { p.arm = null; this.cover(dt); return; }
      if (b.last !== p.team && b.last >= 0) {
        if (this.seen !== b.hitId) { this.seen = b.hitId; this.wait = k.react * rnd(.8, 1.25) + (m.serveLive ? .04 + k.react * .12 : 0); this.plan = null; this.re = 0; this.leave = false; this.ex = gauss() * k.read * .6; p.arm = null; this.wf = 0;
          /* не угадал направление: чем быстрее, чище и дальше от него удар, тем чаще соперник сначала шагает не туда — так появляются эйсы и удары навылет */
          if (!this.o.coop && !m.dbl && m.lastT) { const dx = m.lastT.x - p.x, sv = m.serveLive, q = b.q || .6, pr = (sv ? clamp((b.kmh - 88) / 80) * .44 * q * q : clamp((b.kmh - 68) / 60) * .33 * q * q) * clamp(Math.abs(dx) / (sv ? 1.6 : 3)) * lerp(1.1, .6, clamp((this.lv + 1) / 3.6)) * (sv ? 1 - .75 * this.lean(m.score.deuceSide) * (Math.abs(m.lastT.x) > 2.05 ? 1 : -1) : 1 - .55 * this.iq * this.hab * Math.sign(m.lastT.x - p.x)); if (sv) this.noteServe(m.score.deuceSide, Math.abs(m.lastT.x) > 2.05); if (rnd() < pr) { this.wf = -Math.sign(dx); this.wait += sv ? .30 : .27; } } }
        this.wait -= dt; if (this.wait <= 0 && (!this.plan || (b.bounces && !this.re))) {
          if (b.bounces) { this.re = 1; this.ex *= .25; } const path = predict(b, m.surf), f = path.first;
          this.plan = planIntercept(p, path, { volley: m.serveLive || (m.dbl && m.rally < 2) ? 0 : this.net || Math.abs(p.z) < 7 ? 2 : this.tac === 'net' ? 1 : 0, move: k.move });
          if (!b.bounces && f && !m.serveLive) { const over = Math.max(Math.abs(f.x) - m.HW, Math.abs(f.z) - COURT.L); if (over > .12 + k.read * rnd(.4, 1.6)) this.leave = true; }
          if (this.plan) { this.at = m.t + this.plan.t; if (this.plan.vol && this.leave) this.plan = planIntercept(p, path, { move: k.move }) || this.plan; }
        }
        if (this.plan) {
          const left = this.at - m.t, d = Math.hypot(this.plan.x + this.ex - p.x, this.plan.z - p.z), run = d / (p.spd * k.move) > left * .8; p.goto(dt, this.plan.x + this.ex, this.plan.z, run, p.spd * k.move * (run ? 1.38 : 1));
          if (!this.leave && left < .7 && !p.arm && !(m.serveLive && !b.bounces)) p.arm = { type: 'flat', t: m.t, held: true, rel: 0, ai: true, fix: 0 };
        } else p.move(dt, this.wf ? this.wf * .45 : 0, 0);
      } else { // восстановление позиции
        if (this.home !== b.hitId) { this.home = b.hitId; const c = m.rally, short = Math.abs(p.z) < COURT.L - 2.2; const sv1 = c <= 1 && m.srv === p.idx, S = this.sty; const go = this.go; this.go = false; this.net = !this.o.coop && (go || (this.tac === 'net' && c > 1 && rnd() < .55) || (sv1 && this.lv > .4 && rnd() < (S.net + this.env.net) * .7) || (c > 1 && rnd() < (S.net + this.env.net) * .4) || (short && rnd() < .30 + this.lv * .2 + S.net * .4) || (this.tac === 'attack' && c > 2 && rnd() < .12) || (this.net && Math.abs(p.z) < 8)); }
        const o = m.pl[1 - p.idx], tx = m.lastT ? m.lastT.x : o ? o.x : 0, hx = clamp(-tx * (this.net ? -.35 : .26) + (this.lv > .9 ? this.hab * .55 : 0), -1.6, 1.6); /* биссектриса углов: соперник справа — смещаемся влево */ p.goto(dt, hx, p.side * (this.net ? 3.1 : COURT.L + clamp((this.tac === 'defend' ? 1.7 : this.tac === 'attack' ? .5 : this.sty.back) + this.depth, -.7, 3.2)), Math.abs(hx - p.x) > 2.5, p.spd * k.move * (Math.abs(hx - p.x) > 2.5 ? 1.25 : 1));
      }
    } else if (m.state === 'ready' || m.state === 'toss') {
      if (m.srv === p.idx) { p.move(dt, 0, 0); if (m.state === 'ready' && m.stT > this.pause && (!Snd.talking || m.stT > 4 || m.mode === 'demo')) { const s2 = m.serveNo === 2; this.sv = { q: clamp(1 - Math.abs(gauss()) * .16 * k.err, .3, 1), type: s2 ? 'top' : rnd() < .7 ? 'flat' : rnd() < .5 ? 'slice' : 'top' }; m.toss(); } if (m.state === 'toss' && m.tossT >= T_IDEAL) { this.pause = rnd(.9, 1.7); m.strikeServe(this.sv.type, this.sv.q); } }
      else { const s = m.spot(p); if (!m.dbl && m.rcv === p.idx) { s.x += (m.score.deuceSide ? 1 : -1) * p.side * this.lean(m.score.deuceSide) * .45; s.z += p.side * clamp(this.env.back * .7, -.3, .6); } p.goto(dt, s.x, s.z, false); }
    }
  }
  /* Пары: напарник держит свою половину, у сетки или у задней линии */
  cover(dt) {
    const m = this.m, p = this.p, b = m.ball, k = this.k, q = m.mate(p), ours = b.last === p.team; if (this.cv !== b.hitId) { this.cv = b.hitId; const z = Math.abs(p.z); this.net = this.net ? z < 11 : z < 8 || (ours && m.rally > 2 && (this.tac === 'net' || this.lv > .8) && rnd() < .22 + this.lv * .1); if (Math.abs(p.x - q.x) > 1.2) this.half = Math.sign(p.x - q.x); else if (!this.half || this.half === m.halfOf(q)) this.half = -m.halfOf(q); }
    if (!this.half) this.half = -m.halfOf(q); const tx = m.lastT && ours ? m.lastT.x : b.x, hx = clamp(this.half * 2.45 + tx * .22, -4.3, 4.3), hz = this.net ? (ours ? 2.9 : 3.8) : COURT.L + .4, far = Math.hypot(hx - p.x, p.side * hz - p.z) > 2.4; p.goto(dt, hx, p.side * hz, far, p.spd * k.move * (far ? 1.2 : .95));
  }
  /* Пары: ищем щель между соперниками */
  chooseD(c) {
    const m = this.m, p = this.p, k = this.k, O = m.pl.filter(q => q.team !== p.team), r = rnd(), up = O.filter(q => Math.abs(q.z) < 7).length, W = m.HW - .75; let ch = k.charge * rnd(.3, 1.4), d = rnd(8.2, 10.5), type, ax = 0, bs = -9;
    for (const x of [-W, -W * .5, 0, W * .5, W]) { let g = 9; for (const o of O) { const z = Math.abs(o.z), at = lerp(p.x, x, clamp((Math.abs(p.z) + z) / (Math.abs(p.z) + d))); g = Math.min(g, Math.abs(at - o.x) * (z < 7 ? 1.25 : 1)); } g += gauss() * (1.7 - k.place * 1.3) - (Math.abs(x) > 3.5 ? .5 : 0); if (g > bs) { bs = g; ax = x; } }
    if (c.q < .45) { type = r < .45 ? 'lob' : r < .75 ? 'top' : 'slice'; ch *= .3; } else if (up === 2) { type = r < .32 ? 'lob' : r < .75 ? 'top' : 'flat'; if (type === 'top') d = rnd(6, 8.5); } else if (up === 1 && r < .14) type = 'lob'; else if (c.y > 1.35 && Math.abs(p.z) < COURT.L - .5) { type = 'flat'; ch = Math.max(ch, k.charge * 1.1); d = rnd(6.5, 9.5); } else if (c.y < .55) type = r < .6 ? 'top' : 'slice'; else type = r < .5 ? 'top' : r < .62 ? 'slice' : 'flat';
    if (type === 'lob') { const o = O.reduce((a, q) => Math.abs(q.z) < Math.abs(a.z) ? q : a); ax = clamp(o.x, -W * .8, W * .8); } ch = clamp(ch); p.stam = Math.max(0, p.stam - ch * 2); return { type, x: ax * lerp(.75, 1, k.place), z: -p.side * d, c: ch };
  }
  /* Подача: сильный игрок запоминает, куда она приносит очки, но иногда меняет направление, чтобы его не прочитали */
  serveAim(sg) { const k = this.k; let d = rnd() < .5 ? 2 : rnd() < .75 ? 0 : 1; if (this.lv > .6 && rnd() < .62) d = [0, 1, 2].sort((a, b) => this.svW[b] - this.svW[a] + rnd(-.5, .5))[0]; this.sd = d; if (d === 1) return { x: sg * lerp(2.05, rnd(1.7, 2.5), k.place), z: -this.p.side * lerp(4.9, 5.85, k.place * rnd(.7, 1)) }; const wide = d === 2; return { x: sg * lerp(2.05, wide ? 3.65 : .45, k.place * rnd(.5, 1)), z: -this.p.side * lerp(4.9, 5.75, k.place * rnd(.6, 1)) }; }
  choose(c) { // c: {y,q,vol,stretch}
    if (this.m.dbl) return this.chooseD(c);
    const m = this.m, p = this.p, k = this.k, o = m.pl[1 - p.idx], r = rnd(), T1 = this.tac, ox = o ? o.x : 0, oz = o ? Math.abs(o.z) : 12;
    if (this.o.coop) { const g = clamp(m.tr.streak / 40); return { type: r < .5 ? 'top' : r > .9 - g * .1 ? 'slice' : 'flat', x: clamp(lerp(ox * .6, -ox * .7, g) + rnd(-1, 1) * (1.1 + g * 1.6), -3.5, 3.5), z: -p.side * rnd(8 - g * 1.5, 9.6 + g), c: g * .9 }; } // тренер постепенно усложняет
    return this.plan2(c, o, r);
  }
  /* Решение игрока. Видит только то, что видно с корта: где стоит соперник, куда бежит, какой мяч летит к нему самому.
     Для каждого возможного удара прикидывает, успеет ли соперник, и во что обойдётся ошибка. Слабый игрок оценивает грубо, сильный — точно */
  plan2(c, o, r) {
    const m = this.m, p = this.p, k = this.k, S = this.sty, lv = this.lv, T1 = this.tac, ox = o ? o.x : 0, oz = o ? Math.abs(o.z) : 12, ov = o ? clamp(o.vx, -5, 5) : 0, pz = Math.abs(p.z), IQ = clamp((lv + 1) / 3.4), inside = pz < COURT.L - .3, W = lerp(2.7, 3.95, k.place), out = [];
    if (c.q < .45) { // едва достал: выиграть время и вернуться
      const lob = oz < 7 ? .85 : lerp(.3, .55, IQ), type = r < lob ? 'lob' : r < lob + (1 - lob) * .75 ? 'slice' : 'top'; return { type, x: clamp((oz < 7 ? -ox * .5 : ox * -.25) + rnd(-1.4, 1.4), -3, 3), z: -p.side * (type === 'lob' ? rnd(9.6, 10.5) : rnd(8.8, 10.2)), c: k.charge * .25 };
    }
    const E = this.env, M = this.mem, iq = this.iq, mk = clamp(M.n / 10) * iq, bhS = o ? -o.side : 0, wing = M.nb > 4 && M.nf > 4 ? clamp((M.fh - M.bh) * 1.3, -.17, .17) * iq : .04 * iq, calm = clamp((m.rally - S.wait - E.wait) / 4), weak = this.weak, push = (type, x, d, v, risk) => {
      const T0 = Math.hypot(x - p.x, d + pz) / v * 1.12, hx = ox + ov * .3, fwd = type === 'drop' ? Math.max(0, oz - 3.4) : 0, need = Math.max(0, Math.hypot(x - hx, fwd) - .75), can = 5.4 * Math.max(0, T0 - .38 - (type === 'drop' ? .22 : 0)); let g = (need - can) * .42;
      if (oz < 6.5) g = type === 'lob' ? .75 : type === 'drop' ? -1 : (Math.abs(x - hx) - 1.7) * .5; else if (type === 'lob') g -= .8; if (type === 'drop' && (oz < COURT.L + .4 || !inside && pz > COURT.L + 1.2)) g -= 1.1;
      if (lv > 1 && Math.abs(ov) > 3 && Math.sign(x - ox) === -Math.sign(ov)) g += .35; /* в противоход */ if (Math.abs(x) > 1) g += clamp(weak[x > 0 ? 1 : 0], -2, 3) * .07 * IQ;
      const bad = risk * (1 + 2.2 * (1 - c.q)) * (c.y < .6 && (type === 'flat') ? 2.4 : 1) * S.care * (p.stam < 25 ? 1.4 : 1); g += (S.b[type] || 0) + (E.b[type] || 0) + this.comboBias(type, x); if (Math.abs(x) > 1) g += Math.sign(x) === bhS ? wing : -wing; if (type === 'lob' && oz < 7) g += M.net * .9 * mk; if (type === 'slice' && M.net > .2) g -= .25 * mk; if (type === this.pt && Math.sign(x) === this.px) g -= .12; out.push({ type, x, d, g: clamp(g, -1.3, 1.6) - bad * lerp(1.1, .8, calm) + gauss() * lerp(.95, .13, IQ) });
    };
    for (const x of [-W, -W * .6, 0, W * .6, W]) { const w = Math.abs(x) > W * .9 ? .2 : 0; push('top', x, rnd(8.7, 10.3), 25, .04 + w); push('flat', x, inside ? rnd(7.4, 9.6) : rnd(9, 10.4), 29 + k.charge * 7, .24 + w); push('slice', x, rnd(8.6, 10.2), 22, .08 + w); if (lv > .7 && c.y > .8 && Math.abs(x) > 1) push('top', x * 1.08, rnd(5.6, 6.9), 23, .30 + w); if (oz < 7) push('lob', x * .8, rnd(9.6, 10.4), 13, .16); }
    if (lv > .2 && rnd() < (oz > COURT.L + 1.8 ? .42 : .2) + (S.b.drop || 0)) for (const x of [-2.8, 2.8]) push('drop', x, rnd(2.2, 3.1), 11.5, .46); if (oz >= 7 && S.b.lob > 0) push('lob', rnd(-2, 2), 10, 13, .1); if (c.vol) out.forEach(q => { if (q.type === 'lob' || q.type === 'slice') q.g -= .6; });
    out.sort((a, b) => b.g - a.g); const q = out[0], short = c.y > 1.25 && pz < COURT.L - .5; let ch = k.charge * rnd(.3, 1.35) * S.pow * (T1 === 'attack' ? 1.3 : T1 === 'defend' ? .55 : 1) * (p.stam < 25 ? .5 : 1) * (q.type === 'flat' ? 1.1 : .9); if (short && q.type === 'flat') ch = Math.max(ch, k.charge * 1.1); if (m.rally < S.wait) ch *= .8; ch = clamp(ch);
    this.pt = q.type; this.px = Math.sign(q.x); this.combo(q, o); p.stam = Math.max(0, p.stam - ch * 2); return { type: q.type, x: q.x + rnd(-.35, .35), z: -p.side * q.d, c: ch };
  }
}

/* Запись розыгрыша: кольцевой буфер на 25 секунд, выделяется один раз */
const REC_N = 1500, REC_S = 78, REC = new Float32Array(REC_N * REC_S), R_KIND = ['fh', 'bh', 'sv', 'oh'], R_MODE = ['idle', 'prep', 'fwd', 'follow', 'whiff'], R_TYPE = ['flat', 'top', 'slice', 'lob', 'drop', 'volley', 'smash'], R_MOOD = ['', 'win', 'lose', 'miss', 'relax'], REP_CAMS = ['Сбоку', 'Со стороны соперника', 'У сетки', 'За мячом'];

/* ============================ 9. МАТЧ ============================ */
class Match {
  /* o: mode 'match'|'demo'|'serve'|'machine'|'rally', court, fmt, level, two, players:[{ch,kit,racket,human,up}], onEnd */
  constructor(w, o) {
    this.w = w; this.o = o; this.mode = o.mode || 'match'; w.setCourt(o.court); w.ends(0); this.surf = w.court; this.t = 0; this.pl = []; this.paused = false; this.hitN = 0;
    this.train = ['serve', 'machine', 'rally', 'move'].includes(this.mode); const solo = this.train && this.mode !== 'rally';
    this.dbl = !solo && o.players.length === 4; this.RL = Object.assign({ alley: 1, let: 1, serves: 2, speed: 1, tire: 1 }, o.rules); this.HW = this.RL.alley || this.dbl ? COURT.D : COURT.W;
    this.pl[0] = new Player(this, 0, o.players[0]); if (!solo) for (let i = 1; i < (this.dbl ? 4 : 2); i++) this.pl[i] = new Player(this, i, o.players[i]); if (this.dbl) { this.pl[2].stats = this.pl[0].stats; this.pl[3].stats = this.pl[1].stats; } this.h2 = o.net ? -1 : this.pl.findIndex((p, i) => i && p.human); this.mir = 1;
    this.ai = this.pl.map((p) => p.human ? null : new AI(this, p, o.players[p.idx].lv !== undefined ? o.players[p.idx].lv : p.idx === 0 && this.mode === 'demo' ? 1.6 : o.level, { coop: this.mode === 'rally' })); this.ai.forEach(a => { if (a) a.pause = rnd(.8, 1.6); });
    this.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, last: -1, bounces: 0, hitId: 0, hidden: true }; const first = this.train ? 0 : o.first !== undefined ? o.first : rnd() < .5 ? 0 : 1;
    this.score = new Score(o.fmt || FORMATS[1], first); this.names = this.dbl ? [0, 1].map(t => this.pl[t].ch.short + ' / ' + this.pl[t + 2].ch.short) : this.pl.map(p => p.ch.short); this.longest = 0; this.log = 0; this.camP = null; this.tr = { n: 0, max: o.trainMax || (this.mode === 'serve' ? 12 : 20), pts: 0, streak: 0, best: 0, lives: 3 };
    if (this.mode === 'serve') this.newTargets(); if (this.mode === 'machine') this.newTargets();
    this.pl.forEach(p => { p.a.sw.mode = 'idle'; }); this.begin(true); this.hud(); if (this.mode === 'match') { Comm.start(this); if (o.show) Show.entry(this); }
  }
  dispose() { document.body.classList.remove('closeup'); if (this.rep) { this.w.hawk(null); this.rep = null; document.body.classList.remove('replay'); UI.repBar(null); } if (this.sc) Show.end(this, true); this.w.feet.forEach(f => { f.visible = false; }); this.pl.forEach(p => p.a.dispose()); this.w.setTargets([]); for (const k of ['aimM', 'standM', 'landM', 'goalM']) this.w[k].visible = false; this.dead = true; }
  hud() { if (this.mode !== 'demo') UI.hud(this); this.w.board(this.train || this.mode === 'demo' ? null : { names: this.names, sets: this.score.sets, pts: [this.score.label(0), this.score.label(1)], srv: this.score.server }); }
  set(s) { this.state = s; this.stT = 0; }
  get srvT() { return this.train ? 0 : this.score.server; }
  get srv() { return this.train ? 0 : this.dbl ? this.score.serverP : this.score.server; }
  /* --- пары --- */
  get rcv() { return 1 - this.srvT + (this.dbl && !this.score.deuceSide ? 2 : 0); } // кто принимает подачу
  mate(p) { return this.pl[(p.idx + 2) % 4]; }
  halfOf(p) { return Math.sign(p.x) || p.side; }
  /* Кому из пары отбивать этот мяч: решается один раз на каждый удар */
  mine(p) {
    const b = this.ball; if (!this.dbl) return true; if (this.rally < 2) return p.idx === this.rcv; if (this.tkId !== b.hitId) {
      this.tkId = b.hitId; const path = predict(b, this.surf); let bc = 1e9; for (const q of this.pl) { if (q.team === b.last) continue; const P = planIntercept(q, path, { volley: Math.abs(q.z) < 7.5 ? 2 : 0 }); let c = 50 + Math.abs(q.x - b.x); if (P) { const d = Math.hypot(P.x - q.x, P.z - q.z); c = Math.max(0, d / q.spd - P.t) * 9 + d * .3 - (P.vol ? .35 : 0) - (q.human ? .5 : 0); } if (c < bc) { bc = c; this.tk = q.idx; } }
    } return this.tk === p.idx;
  }
  get sgn() { return this.mode === 'serve' ? (this.tr.n % 2 ? -1 : 1) : this.score.deuceSide ? 1 : -1; } // сторона подачи
  spot(p) { const s = this.sgn; if (this.mode === 'machine') return { x: 0, z: COURT.L + .5 }; if (this.mode === 'rally') return { x: 0, z: p.side * (COURT.L + .6) }; if (this.dbl) { const S = this.srv; if (p.idx === S) return { x: p.side * s * 1.9, z: p.side * (COURT.L + .22) }; if (p.team === S % 2) return { x: -p.side * s * 2.5, z: p.side * 3.1 }; return p.idx === this.rcv ? { x: p.side * s * 3.7, z: p.side * (COURT.L + .9) } : { x: -p.side * s * 2.3, z: p.side * 5.6 }; } return p.idx === this.srv ? { x: p.side * s * (.95), z: p.side * (COURT.L + .22) } : { x: p.side * s * 3.35, z: p.side * (COURT.L + 1.0) }; }
  toSpot(p, dt) { const s = this.spot(p); return p.goto(dt, s.x, s.z, false); }
  place(p) { const s = this.spot(p); p.x = s.x; p.z = s.z; p.vx = p.vz = 0; }
  begin(first) { // выход на позиции
    this.hkAuto = false;    this.serveNo = 1; this.netLet = false; this.set('walk'); this.pl.forEach(p => { p.arm = null; if (first) { const s = this.spot(p); p.x = s.x; p.z = s.z; } }); if (first) this.stT = 1; this.changeEnds(first);
  }
  /* После нечётных геймов и каждых шести очков тай-брейка теннисисты меняются сторонами */
  changeEnds(first) {
    const S = this.score; let n = 0; if (this.mode === 'match' && S && !this.o.spec && !this.sideCam) { S.sets.forEach(s => { n += Math.ceil((s[0] + s[1]) / 2); }); if (S.tb) n += Math.floor((S.pts[0] + S.pts[1]) / 6); } const k = n % 2, w = this.w; if (k === (w.ek || 0)) return; if (first) { w.ends(k); return; }
    UI.note('Смена сторон', 'Солнце и трибуны теперь с другой стороны', ''); if (calmUI()) { w.ends(k); return; } let e = $('#endsf'); if (!e) { e = document.createElement('div'); e.id = 'endsf'; document.body.appendChild(e); } e.className = ''; void e.offsetWidth; e.className = 'on'; setTimeout(() => { if (App.match === this) w.ends(k); }, 330);
  }
  ready() {
    const b = this.ball; this.pl.forEach(p => { p.mood = ''; p.moodT = 0; p.a.sw.mode = 'idle'; p.arm = null; });
    if (this.mode === 'machine' || this.mode === 'rally') { this.set('feed'); b.hidden = true; return; }
    this.set('ready'); b.held = true; b.hidden = false; b.last = -1; b.bounces = 0; this.rally = 0; this.serveLive = true; this.tossT = 0; const p = this.pl[this.srv]; p.a.sw.kind = 'sv'; p.a.sw.type = 'flat';
    if (this.mode === 'match') { const pr = this.score.pressure(); if (!this.opened) { this.opened = true; Snd.say([this.vk('B', this.srv)], { gap: .3 }); } else if (pr && this.serveNo === 1) { Snd.say([{ 'Матчбол': 'mp', 'Сетбол': 'sp', 'Брейк-пойнт': 'bp' }[pr.text]], { gap: .1 }); } else if (this.serveNo === 1 && this.w.cheerT > .25 && rnd() < .3) Snd.say(['quiet'], { gap: .2 }); if (pr && this.serveNo === 1 && pr.text !== 'Брейк-пойнт' && !this.o.spec && save.set.feel) Snd.heart(3); if (pr && this.serveNo === 1) UI.note(pr.text, this.names[pr.who], ''); Comm.ready(this, pr); this.prs = !!pr; }
    UI.serveHint(this);
  }
  /* --- подача --- */
  serveKey(type) { if (this.state === 'ready') { if (this.stT > .15) this.toss(); } else if (this.state === 'toss' && this.tossT > .55) { const d = Math.abs(this.tossT - T_IDEAL); this.strikeServe(type || 'flat', clamp(1 - (d - .05) / .34, .12, 1)); } }
  toss() { this.drib = false; this.svAim = null; this.set('toss'); this.tossT = 0; const sw = this.pl[this.srv].a.sw; sw.kind = 'sv'; sw.mode = 'prep'; sw.s = -1; sw.toss = 0; }
  tossStep(dt) {
    const p = this.pl[this.srv], b = this.ball, sc = p.a.scale, t0 = this.tossT; this.tossT += dt; const t = this.tossT;
    if (t < .18) { this.hand(p); return; }
    if (t0 < .18) { b.held = false; b.cut = true; b.x = p.x - .16 * p.side; b.y = 1.75 * sc; b.z = p.z - .38 * p.side; b.vx = .30 * p.side; b.vz = -.14 * p.side; b.vy = TOSS_V; b.wx = b.wy = b.wz = 0; }
    fly(b, dt); if (b.y < 1.55) { this.set('ready'); b.held = true; this.tossT = 0; p.a.sw.mode = 'idle'; if (p.human && !p.net) UI.note('Ещё раз', 'Ударьте, когда шкала в зелёной зоне', ''); }
  }
  /* Перед подачей теннисист несколько раз стучит мячом о корт, как в жизни. Подавать можно в любой момент */
  ritual(p) {
    const T0 = .30, D = .56, n = this.serveNo === 2 ? 2 : 3, t = this.stT - T0; this.drib = this.mode === 'match' && t >= 0 && t < D * n; if (!this.drib) { this.dN = -1; return; } const k = Math.floor(t / D), u = t / D - k, v = Math.abs(2 * u - 1); this.dribH = Math.pow(v, 1.3); const b = this.ball, top = Math.min(b.y, .92 * p.a.scale); b.y = COURT.R + (top - COURT.R) * (1 - Math.pow(1 - v, 1.7));
    if (u > .5 && this.dN !== k) { this.dN = k; if (this.mode !== 'demo') Snd.bounce(.42); }
  }
  hand(p) { p.a.palm('L', _v); const b = this.ball; b.held = true; b.x = _v.x; b.y = _v.y; b.z = _v.z; b.vx = b.vy = b.vz = 0; }
  serveAimPoint(p) { // цель подачи внутри нужного квадрата
    const sg = -p.side * this.sgn; if (p.human && this.svAim) return { x: sg * clamp(this.svAim.x * sg, .30, 3.85), z: -p.side * clamp(Math.abs(this.svAim.z), 4.4, 5.85) }; if (!p.human) return this.ai[p.idx].serveAim(sg); const a = this.aim(p, true); let x, z;
    if (a.mouse) { x = a.x; z = a.z; } else { x = sg * 2.05 + a.kx * 1.55; z = -p.side * (5.35 + a.kz * .45); }
    return { x: sg * clamp(x * sg, .30, 3.85), z: -p.side * clamp(Math.abs(z), 3.8, 6.0) };
  }
  /* Прокачка ударов из академии: только у человека и только против компьютера */
  skl(p, k) { const q = p.human && !p.net && this.o.players[p.idx].sk; return q ? q[k] || 0 : 0; }
  strikeServe(type, q) {
    const p = this.pl[this.srv], b = this.ball, a = this.serveAimPoint(p), k = p.human ? null : this.ai[p.idx].k, base = p.human ? (this.svAim ? lerp(31, 51, q * .55 + this.svAim.c * .45) : lerp(31, 50, q)) : lerp(27, 53, k.serve) * lerp(1, this.ai[p.idx].sty.sv, clamp(this.ai[p.idx].lv + .4)) * lerp(.9, 1, q) * (this.serveNo === 2 ? .82 : 1);
    const sl = this.skl(p, 'sv'), o = { speed: (1 + sl * .012) * base * this.RL.speed * lerp(.86, 1.06, (p.st.pow - 4) / 6), top: 45, side: 0, margin: .10 }; if (type === 'top' || type === 'lob') { o.speed *= .76; o.top = 330; o.side = 90 * p.side; o.margin = .26; } if (type === 'slice') { o.speed *= .82; o.top = 60; o.side = 260; o.margin = .15; } if (this.svAim && this.svAim.curve) o.side += this.svAim.curve * 260;
    b.y = clamp(b.y, 2.2 * p.a.scale, 2.95 * p.a.scale); const e = (.45 + 1.15 * (1 - p.acc)) * (p.human ? 1 : k.err * .85 / this.ai[p.idx].sty.svA) * (1 + 2.6 * (1 - q)) * (this.serveNo === 2 && !p.human ? .55 : 1) * (type === 'top' ? .7 : 1) * (!p.human && this.serveNo === 1 && rnd() < .24 ? 3 : 1) * (1 - sl * .05);
    this.launch(p, solveShot(b, a.x, a.z, o), o, { az: gauss() * .015 * e, th: gauss() * .010 * e, v: 1 + gauss() * .012 * e }); this.svAim = null; this.serveLive = true; b.q = q; this.netLet = false; this.serveAt = p.idx; p.stats.fsTot += this.serveNo === 1 ? 1 : 0; p.stats.srv = Math.max(p.stats.srv, b.kmh); this.lastT = { x: a.x, z: a.z }; this.rally = 1; const sw = p.a.sw; sw.mode = 'follow'; sw.s = 0; sw.kind = 'sv'; sw.c.copy(V((b.x - p.x) * p.side, b.y, (b.z - p.z) * p.side).divideScalar(p.a.scale)); p.vy = 1.7;
    this.set('rally'); b.pow = b.kmh > 175; Snd.serve(b.kmh / 210, b.x, p.side < 0 ? 1 : 0); this.contact(p, 'serve', q, clamp((b.kmh - 90) / 110)); if (p.human && !p.net && this.mode !== 'demo') UI.note(q > .95 ? 'Идеальная подача!' : '', '', 'fast'); UI.serveHint(this);
  }
  launch(p, s, o, e) {
    const b = this.ball; setLaunch(b, b, s.v * e.v, s.th + e.th, s.az + e.az, o.top, o.side || 0); b.last = p.team !== undefined ? p.team : p.idx; b.who = p.idx; b.bounces = 0; b.hitId = ++this.hitN; b.held = false; b.hidden = false; b.net = false; b.hitT = this.t; b.kmh = Math.round(Math.hypot(b.vx, b.vy, b.vz) * 3.6);
    this.launched(p);
  }
  launched(p) {
    const b = this.ball; if (this.mode === 'match') { if (this.serveLive || !this.hits) this.hits = []; this.hits.push({ who: p.idx, y: this.serveLive ? 'serve' : b.type, q: this.serveLive ? 1 : b.q, v: b.kmh, x: b.x, c: 0, P: this.pl.map(q => [q.x, q.z]) }); } p.stats.max = Math.max(p.stats.max, b.kmh); if (this.mode !== 'demo') UI.speed(b.kmh); this.path = null; this.pl.forEach(q => { q.plan = null; if (q.team !== p.team && q.y === 0 && q.vy === 0 && this.state !== 'feed' && Math.hypot(q.vx, q.vz) < 2.2) q.vy = 1.05; /* разножка */ if (q.human && q.team !== b.last) { if (q.preSw && this.t - q.preSw.t < .5) { q.arm = q.preSw; q.arm.t = this.t; } q.preSw = null; const pre = q.pre; q.pre = null; if (pre && this.mode !== 'serve') q.arm = { type: pre.type, t: this.t, held: true, rel: 0 }; } });
  }
  /* Прицел человека: мышь (точка на корте) либо направление клавиш/джойстика */
  aim(p, serve) {
    const s = save.set.aim, I = Input, ms = save.set.msens || 1; const kx = clamp(p.inp.ax !== undefined ? p.inp.ax : p.inp.x, -1, 1), kz = clamp(-(p.inp.az !== undefined ? p.inp.az : p.inp.z) * p.side, -1, 1);
    if (p.idx === 0 && s !== 'keys' && I.mouse.on && !I.touchOn) return { mouse: true, x: clamp(I.mouse.x * ms, this.dbl ? -4.9 : -3.75, this.dbl ? 4.9 : 3.75), z: -clamp(7.5 + (-I.mouse.z - 7.5) * ms, 1.8, 11.1), kx, kz };
    return { mouse: false, kx, kz, x: kx * (this.dbl ? 4.4 : 3.4), z: -p.side * (9.2 + kz * 1.5) };
  }
  /* --- контакт ракетки с мячом --- */
  tryHit(p) {
    const b = this.ball, a = p.arm; if (!a || b.last === p.team || b.last < 0 || b.bounces > 1 || (this.serveLive && b.bounces === 0) || (this.dbl && this.rally < 2 && p.idx !== this.rcv)) return; if (b.z * p.side < -.12) return;
    const fr = (p.z - b.z) * p.side, lat = Math.abs(b.x - p.x), hMax = 2.62 * p.a.scale + p.y; if (fr > .55 || fr < -.95 || lat > 1.72 || b.y > hMax) return;
    const vol = b.bounces === 0, sp = Math.hypot(p.vx, p.vz) / 7; let q = 1 - clamp((Math.abs(lat - .75) - .28) / .75) * .65 - clamp((b.y < .4 ? .4 - b.y : b.y > 1.75 && b.y < 2.0 ? .2 : 0)) * .8 - sp * .16 - (fr < 0 ? .2 : 0); if (p.human) { const pre = this.t - a.t; if (a.sw) { q -= pre < .06 ? .24 : pre > .95 ? .16 : 0; this.timing = pre < .06 ? 'поздно' : pre > .95 ? 'рано' : pre < .55 ? 'идеально' : ''; } else { // настоящий тайминг: успел подготовиться, встал, ударил вовремя — мяч летит из центра струн
        q -= clamp((.24 - pre) / .20) * .34 + clamp((pre - 1.20) / .8) * .30 + clamp(sp - .25) * .16; this.timing = pre < .13 ? 'поздно' : pre > 1.42 ? 'рано замахнулись' : sp > .8 && q < CLEAN ? 'на бегу' : ''; } this.mis = { late: clamp((.24 - pre) / .22), early: a.sw ? 0 : clamp((pre - 1.25) / .8), hand: ((b.x - p.x) * p.side >= 0 ? 1 : -1) * p.side, sw: a.sw }; } if (p.human && !p.net && save.set.assist === 'auto') q *= .84; q = clamp(q, .08, 1);
    const smash = b.y > 1.98 * p.a.scale; let type = a.type, c = p.charge(), tx, tz;
    if (p.human) { const A = a.sw ? { x: a.tx, z: a.tz } : this.aim(p); if (a.sw) this.curve = a.curve; tx = A.x; tz = A.z; if (type === 'slice' && (Math.abs(tz) < 5.2 || (!A.mouse && !a.sw && A.kz < -.45))) type = 'drop'; if (type === 'drop') tz = -p.side * clamp(Math.abs(tz), 2.0, 3.4); else if (type === 'lob') tz = -p.side * clamp(Math.abs(tz), 9.3, 10.6); else tz = -p.side * clamp(Math.abs(tz), 4.6, 10.9); p.stam = Math.max(0, p.stam - c * 4.5); }
    else { const d = this.ai[p.idx].choose({ y: b.y, q, vol }); type = d.type; c = d.c; tx = d.x; tz = d.z; }
    if (smash && type !== 'lob' && type !== 'drop') type = 'smash'; else if (vol && (type === 'flat' || type === 'top')) type = 'volley';
    this.strike(p, type, tx, tz, c, q);
  }
  strike(p, type, tx, tz, c, q) {
    const b = this.ball, tired = clamp((30 - p.stam) / 30), k = p.human ? { pow: 1, err: (this.swipeMode || this.o.tag === 'duel') && !this.train ? lerp(.42, .72, clamp((this.o.level || 0) / 2)) : .72 } : this.ai[p.idx].k, dir = p.side; let o;
    switch (type) {
      case 'top': o = { speed: 22 + 9.5 * c, top: 290 + 140 * c, margin: .50 }; break;
      case 'slice': o = { speed: 22.5 + 4 * c, top: -185, side: 40 * dir, margin: .22 }; break;
      case 'lob': o = { speed: 14, top: 90, theta: .86, margin: 0 }; break;
      case 'drop': o = { speed: 10, top: -260, side: 30 * dir, margin: .20 }; break;
      case 'volley': o = { speed: 19 + 10 * c, top: -30, margin: .14 }; break;
      case 'smash': o = { speed: 33 + 13 * c, top: 40, margin: .12 }; break;
      default: o = { speed: 25 + 13.5 * c, top: 55, margin: .22 };
    }
    if (p.human && this.curve) { o.side = (o.side || 0) + this.curve * 300; } this.curve = 0;
    const sl = this.skl(p, type === 'smash' ? 'sm' : type === 'volley' || Math.abs(p.z) < 5.2 ? 'net' : (b.x - p.x) * p.side >= -.08 ? 'fh' : 'bh'), sv = type === 'drop' || type === 'lob' ? 1 : 1 + sl * (type === 'smash' ? .015 : .009); o.speed *= sv;
    const fl = p.human && !p.net && !this.train ? p.flow || 0 : 0; o.speed *= 1 + fl * .008; o.speed *= this.RL.speed * p.pow * k.pow * (.74 + .26 * q) * (1 - .12 * tired);
    // приём очень быстрой подачи даёт больше погрешности
    const inc = clamp((Math.hypot(b.vx, b.vz) - 26) / 30), e = (.50 + 1.35 * (1 - p.acc)) * (1 + .75 * c + 1.7 * (1 - q) + .7 * tired + .6 * inc) * (this.train ? 1 : 1 + Math.max(0, this.rally - 8) * .07) * k.err * (type === 'smash' || type === 'volley' ? .8 : 1) * (1 - fl * .035) * (1 - sl * .045);
    // невынужденная ошибка ИИ: в аут за линию, вбок или в сетку
    let net = false; if (!p.human && !this.ai[p.idx].o.coop && rnd() < k.miss * (this.ai[p.idx].tac === 'attack' ? 1.18 : this.ai[p.idx].tac === 'defend' ? .8 : 1) * this.ai[p.idx].sty.miss * (1 + lerp(2.4, 1.2, clamp((this.ai[p.idx].lv + 1) / 3.6)) * (1 - q) + inc + tired)) { const r = rnd(); if (r < .40) tz = -p.side * (COURT.L + rnd(.25, 1.9)); else if (r < .68) tx = (Math.sign(tx) || 1) * (this.HW + rnd(.2, 1.2)); else net = type !== 'lob' && type !== 'smash'; }
    let mA = 0, mT = 0, mV = 1; if (p.human && this.mis) { /* неточный удар человека: опоздал — мяч срывается в сторону ракетки, поторопился — уводит через корпус; совсем неудобный мяч летит с обода */
      const M = this.mis, ez = this.train ? .35 : lerp(.45, 1, clamp(((this.o.level === undefined ? 1 : this.o.level) + 1) / 3)) * (M.sw ? .6 : 1) * (save.set.assist === 'auto' ? .75 : 1), bad = Math.max(clamp((.66 - q) / .5), Math.max(M.late, M.early) * .5) * ez * (1 - sl * .05); this.mis = null;
      if (bad > 0) { mA = -M.hand * dir * (M.late - M.early) * bad * .21; mV = 1 - .10 * bad; if (rnd() < (bad - .30) * .85) { mT = rnd() < .5 ? -rnd(.03, .10) : rnd(.04, .16); mA += rnd(-.12, .12); mV *= rnd(.72, .95); this.timing = 'ободом'; this.frameHit = true; } } }
    const S = solveShot(b, tx, tz, o); S.az += mA; S.th += mT; S.v *= mV; if (net) for (let i = 0; i < 40; i++) { const f = flight(b, S.v, S.th, S.az, o.top, o.side || 0); if (f.net < netH(f.nx) - rnd(.05, .5)) break; S.th -= .008; }
    this.lastT = { x: tx, z: tz }; this.ai.forEach((A2, i) => { if (A2 && i % 2 !== p.team) { A2.watch(Math.sign(tx - b.x)); A2.note(p, type, tx, c, q); } }); if (type === 'drop') p.stats.drops++; if (type === 'smash') p.stats.smash++;
    this.launch(p, S, o, { az: gauss() * .021 * e, th: gauss() * .0125 * e, v: 1 + gauss() * .014 * e }); b.type = type; b.q = q; { const H = this.hits && this.hits[this.hits.length - 1]; if (H) { H.y = type; H.q = q; } } b.pow = c > .55 || type === 'smash'; this.rally++; this.longest = Math.max(this.longest, this.rally);
    const sw = p.a.sw; sw.mode = 'follow'; sw.s = 0; sw.c.set((b.x - p.x) * p.side / p.a.scale, b.y / p.a.scale, (b.z - p.z) * p.side / p.a.scale); sw.type = type; p.arm = null; if (b.y < (sw.kind === 'oh' ? 1.84 : 1.98) * p.a.scale) { if (sw.kind === 'oh' || sw.kind === 'sv') sw.kind = sw.c.x >= 0 ? 'fh' : 'bh'; } else sw.kind = 'oh';
    Snd.hit(clamp(b.kmh / 150), this.frameHit ? .12 : q, b.x, p.side < 0 ? 1 : 0); this.frameHit = false; this.contact(p, type, q, c); if (b.pow) { this.w.ring(b.x, b.y, b.z, .8 + c * .7, .2, type === 'smash' ? 0xffb35c : 0xfff2c0, .75, true); if (this.w.Q && this.w.Q.fx > 1) for (let i = 0; i < 6; i++) this.w.part(b.x, b.y, b.z, b.vx * .05 + rnd(-1.4, 1.4), rnd(-1, 1.6), b.vz * .05 + rnd(-1, 1), rnd(.12, .28), 0xfff0b0, 3); } if (this.w.courtId === 'clay') this.w.puff(p.x, p.z, 3, 0xd08a62);
    if (p.human && !p.net && this.mode !== 'demo') { const nm = c > .75 && type === 'flat' ? 'Силовой удар' : SHOT_NAMES[type]; UI.shot(nm, q <= CLEAN && this.timing && this.timing !== 'идеально' ? this.timing : p.flow > 2 && q > CLEAN ? `в потоке ×${p.flow}` : q > CLEAN ? 'ЧИСТО!' : q > .5 ? '' : 'неудобная позиция'); this.timing = ''; for (let i = 0; i < (q > .8 ? 12 : 5); i++) this.w.part(b.x, b.y, b.z, rnd(-2, 2), rnd(-1, 2), rnd(-2, .5), rnd(.15, .35), q > .8 ? 0xdcf047 : 0xffffff, 4); if (this.mode === 'rally') { this.tr.streak++; this.tr.best = Math.max(this.tr.best, this.tr.streak); UI.hud(this); } }
  }
  /* Ощущение удара: отдача камеры, миг остановки, вибрация телефона, выдох. Серия чистых ударов подряд — «поток» */
  contact(p, type, q, c) {
    if (this.mode === 'demo') return; const me = p.human && !p.net, hard = type === 'smash' || c > .55; if (hard && this.t - (p.puT || -9) > 1.2) { p.puT = this.t; Snd.puff(type === 'smash' ? 1 : .55 + c * .35, p.ch.f, p.side < 0 ? 1 : 0); }
    if (!me) return; if (type !== 'serve' && q > CLEAN) p.stats.clean = (p.stats.clean || 0) + 1; if (type !== 'serve') p.flow = q > CLEAN ? Math.min(6, (p.flow || 0) + 1) : q < .45 ? 0 : p.flow || 0; if (!save.set.feel || this.o.spec) return; const k = clamp(.25 + c * .6 + (type === 'smash' ? .4 : 0)) * (.55 + .45 * q);
    if (!this.o.two && !calmUI()) this.kick = { t: 0, k, x: this.ball.vx > 0 ? 1 : -1, big: type === 'smash' ? 1 : 0 }; if (!this.o.net && !this.o.two && (type === 'smash' || (q > CLEAN && c > .35))) this.hs = type === 'smash' ? .085 : .045; if (Input.touchOn && navigator.vibrate) try { navigator.vibrate(type === 'smash' ? 38 : q > CLEAN ? 20 : q > .5 ? 11 : [7, 26, 7]); } catch (e) { }
  }
  /* Живая реакция на очко: радость, смех над собой, аплодисменты сопернику, выкрики */
  react(w, kind, r) {
    const P = this.pl[w], Q = this.pl[1 - w], big = r.game || r.set || this.rally > 7 || kind === 'ace'; P.a.wv = big ? pick([0, 1, 2, 3]) : pick([0, 1, 1]); if (big && P.y === 0) P.vy = 2.3; if (!big) P.do(pick(['fist', 'spin', 'fist', 'hop']), 1.3, .8);
    if (r.game && !r.match && rnd() < .5) { P.mood = 'relax'; P.do(pick(['dance', 'flex', 'fist']), 2.4, 1.2); }
    if (this.rally >= 8) this.r8 = (this.r8 || 0) + 1; if (P.human && !P.net && P.gear.emo && !r.match && (big || r.game)) { const e = EMOTES2[P.gear.emo]; if (e.wv !== undefined) { P.mood = 'win'; P.actT = 0; P.a.wv = e.wv; } else { P.mood = 'relax'; P.do(e.a, 2.6, 1.2); } }
    if ((kind === 'win' || kind === 'ace') && (this.rally > 4 || kind === 'ace') && rnd() < .6) { Q.mood = 'relax'; Q.do('clapr', 1.7, .7); } else if (!r.game && rnd() < .55) { Q.mood = 'relax'; Q.do(pick(['shrug', 'laugh', 'laugh', 'watch']), 1.7, .8); }
    if (this.mode === 'demo') return; if ((r.game || r.set || kind === 'ace' || (this.wow && this.wow.big) || this.rally > 11) && !r.match && !this.o.two && !this.o.spec && !this.o.net && save.set.feel) this.cu = P;
    if (this.wow || !Talk.on || r.match) return; const n = this.shN = (this.shN || 0) + 1, quiet = n - (this.shL || -9), go = (p, k, at) => { if (p.net) return; const s = Talk.say(Talk.id(p.ch), k, { who: p, at, pan: p.x / 9, vol: p.side < 0 ? .72 : 1, hold: 1 }); if (s) this.shL = n; };
    if (kind === 'win' || kind === 'ace' || r.game) { if (r.game || (quiet > 1 && rnd() < .5)) go(P, 'win', .12); else if (Q.act === 'clapr' && Q.actT > 1 && rnd() < .6) go(Q, 'nice', .35); } else if (quiet > 2 && rnd() < .4) go(Q, 'oops', .75);
  }
  /* На экране счёта соперники иногда перебрасываются шуткой. За живого друга по сети игра не говорит */
  quip(r) {
    this.qh = 0; if (!Talk.on || this.wow || (!r.game && (rnd() > .22 || this.shN - (this.qL || -9) < 4))) return null; const w = this.cardD.w, L = this.pl.filter(p => !p.net && !(this.o.net && p.human)); if (!L.length) return null; const p = pick(L), s = Talk.say(Talk.id(p.ch), p.team === w ? 'up' : 'down', { who: p, wait: 1, pan: p.team ? .3 : -.3 }); if (!s) return null; this.qL = this.shN; this.qh = this.stT + s.at + s.dur + .25; return { p, t: s.t };
  }
  /* --- столкновения --- */
  physics(dt) {
    const b = this.ball; if (b.held || b.hidden) return; const oz = b.z, ox = b.x, oy = b.y; fly(b, dt);
    if (oz * b.z <= 0 && oz !== b.z) { // плоскость сетки
      const k = oz / (oz - b.z), y = lerp(oy, b.y, k), x = lerp(ox, b.x, k);
      if (Math.abs(x) < COURT.POST + .05) {
        const h = netH(x); if (y < h + R) {
          const v = Math.abs(b.vz); this.w.bumpNet(x, y, b.vz); Snd.net(clamp(v / 32) * (this.mode === 'demo' ? .35 : 1), y > h - .045); b.net = true; if (this.hits && this.hits.length) this.hits[this.hits.length - 1].c = 1; if (this.serveLive && b.bounces === 0) this.netLet = true;
          if (y > h - .045) { /* трос: чем глубже задел, тем больше теряет скорость; верхнее вращение помогает перевалиться */ const o = clamp((h + R - y) / (.045 + R)), roll = clamp((b.wx * Math.sign(-b.vz)) / 500, -.12, .16); b.vz *= lerp(.86, .34, o) + roll; b.vx = b.vx * lerp(.95, .6, o) + rnd(-.5, .5) * o * this.mir; b.vy = Math.abs(b.vy) * .3 + lerp(.5, 2.0, o) * rnd(.7, 1.15); b.y = h + R + .01; if (this.state === 'rally' && this.mode !== 'demo') Snd.ooh(); }
          else { b.z = Math.sign(oz) * .05; b.vz *= -lerp(.05, .14, clamp(y / h)); b.vx *= .25; b.vy *= .25; if (v > 25) b.vz *= .8; } b.wx *= .2; b.wy *= .2; b.wz *= .2;
        }
      }
    }
    if (b.y <= R && b.vy < 0) {
      const v = -b.vy; if (v < .45) { b.vy = 0; b.y = R; const f = Math.exp(-1.6 * dt); b.vx *= f; b.vz *= f; b.wx = b.vz / R; b.wz = -b.vx / R; if (this.state === 'rally' && !b.roll) { b.roll = true; this.bounce(); } return; }
      if (Math.hypot(b.vx, b.vz) > 9) this.w.mark(b); this.w.impact(b, v, Math.hypot(b.vx, b.vz)); bounceOn(b, this.surf.e, this.surf.mu); if (v > 2) { const q = this.surf.irr; b.vx += gauss() * q * this.mir; b.vy *= 1 + gauss() * q * .22; } Snd.bounce(clamp(v / 9)); if (this.w.courtId === 'clay') this.w.puff(b.x, b.z, v, 0xd9966e); else if (this.w.courtId === 'grass' && v > 6) this.w.puff(b.x, b.z, 2, 0x9db86a); this.bounce();
    }
    const WX = COURT.WX - .06, WZ = COURT.WZ - .06; if (Math.abs(b.x) > WX) { b.x = Math.sign(b.x) * WX; b.vx *= -.35; b.vz *= .7; b.wall = true; } if (Math.abs(b.z) > WZ) { b.z = Math.sign(b.z) * WZ; b.vz *= -.35; b.vx *= .7; b.wall = true; }
  }
  /* Мяч попал в теннисиста: по правилам он проигрывает очко */
  body(p) {
    const b = this.ball; if (b.last === p.team || b.last < 0 || b.held || ((p.a.sw.mode === 'fwd' || p.a.sw.mode === 'follow') && p.arm)) return false; const dx = b.x - p.x, dz = b.z - p.z; if (dx * dx + dz * dz > .05 || b.y > 1.68 * p.a.scale + p.y) return false;
    b.vx = b.vx * -.2 + rnd(-.8, .8); b.vz *= -.22; b.vy = Math.abs(b.vy) * .3 + .4; b.x += Math.sign(dx || 1) * .06; Snd.net(.25); if (this.train) this.trainEnd(false, 'Мяч упущен'); else this.point(b.last, 'Мяч попал в игрока', 'win'); return true;
  }
  bounce() {
    const b = this.ball; if (this.state !== 'rally') return; b.bounces++; const h = b.last, s = this.pl[h] ? this.pl[h].side : -1, opp = 1 - h, far = b.z * s < 0;
    if (this.mode === 'machine' || this.mode === 'serve' || this.mode === 'rally') { this.trainBounce(h, far); return; }
    if (this.serveLive) {
      const sg = -s * this.sgn, ok = far && b.x * sg > -R && Math.abs(b.x) <= COURT.W + R && Math.abs(b.z) <= COURT.S + R;
      if (ok && this.netLet && this.RL.let) { this.set('fault'); this.hk = null; this.isLet = true; if (this.serveNo === 1) this.pl[h].stats.fsTot--;  UI.note('Сетка — переподача', 'Let', ''); this.call('net'); Snd.say(['relet'], { gap: .5 }); return; }
      this.judge(far, Math.min(b.x * sg + R, COURT.W + R - Math.abs(b.x), COURT.S + R - Math.abs(b.z)), true); if (!ok) { this.fault(b.net && !far ? 'Сетка' : 'Аут'); return; } this.serveLive = false; b.bounces = 1; if (this.serveNo === 1) this.pl[h].stats.fsIn++; return;
    }
    if (b.bounces === 1) { /* коридор — в корте: так играть легче; подача — только в квадрат */ const ok = far && Math.abs(b.x) <= this.HW + R && Math.abs(b.z) <= COURT.L + R; this.judge(far, Math.min(this.HW + R - Math.abs(b.x), COURT.L + R - Math.abs(b.z))); if (!ok) this.point(opp, b.net && !far ? 'Сетка' : 'Аут', 'err'); }
    else this.point(h, this.rally === 1 ? 'Эйс!' : b.kmh > 0 && this.rally > 1 ? 'Навылет!' : '', this.rally === 1 ? 'ace' : 'win');
  }
  /* Запоминаем место первого касания: пригодится для видеоповтора спорного мяча */
  judge(far, d, sv) { const b = this.ball; this.hk = far ? { x: b.x, z: b.z, vx: b.vx, vz: b.vz, d, sv: !!sv, i: this.rn || 0 } : null; this.hkAuto = this.hk && Math.abs(d) < .05; }
  fault(why) { this.why = why; const p = this.pl[this.srv]; this.isLet = false; if (this.serveNo === 1 && this.RL.serves > 1) { this.serveNo = 2; this.set('fault'); this.call(why === 'Сетка' ? 'net' : 'out2'); Snd.say(['second'], { gap: .35 }); UI.note('Фолт', why + '. Вторая подача', ''); } else { p.stats.df++; this.point(1 - this.srvT, this.RL.serves > 1 ? 'Двойная ошибка' : 'Ошибка на подаче', 'df'); } }
  /* Крик линейного судьи */
  call(id) { if (this.mode !== 'demo') Snd.say([id], { now: true }); }
  /* Имя для судьи: если фамилии нет среди записанных, звучит фраза без неё */
  vk(k, i) { const id = k + '_' + this.pl[i].ch.short; return (!this.dbl || k === 'B') && People.d.voice && People.d.voice.t[id] ? id : k + '_x'; }
  /* Судья на вышке: счёт первым называет подающего */
  umpire(r, w, sv, kind) {
    const S = this.score, alt = S.fmt.alt, num = (a, b) => a === b ? 'eq' + a : `n${a}_${b}`; let L = [];
    if (alt && !r.match) sv = S.server; if (r.match) L = [this.vk(alt ? 'G' : 'M', w)]; else if (r.set) L = [this.vk('S', w)]; else if (r.game) { const g = S.sets[S.sets.length - 1]; L = [this.vk('G', w), num(Math.max(...g), Math.min(...g))]; if (r.tb) L.push('tb'); }
    else { const a = S.pts[sv], b = S.pts[1 - sv]; if (S.tb) { const s2 = S.server, x = S.pts[s2], y = S.pts[1 - s2]; if (Math.max(x, y) <= 15) L = [num(x, y)]; } else if (a >= 3 && b >= 3) L = [a === b || S.fmt.noad ? 'deuce' : this.vk('A', a > b ? sv : 1 - sv)]; else { const P = [0, 15, 30, 40]; L = [`s${P[a]}_${P[b]}`]; } }
    if (kind === 'ace') L.unshift('ace'); if (kind === 'df') L.unshift('df'); Snd.say(L, { gap: kind === 'err' || kind === 'df' ? .45 : .75 });
  }
  point(w, text, kind) {
    const l = 1 - w, P = this.pl[w], Q = this.pl[l], S = this.score, sv = S.server; if (kind === 'ace') P.stats.aces++; if (kind === 'win' || kind === 'ace') P.stats.win++; if (kind === 'win' && (this.ball.type === 'volley' || this.ball.type === 'smash')) P.stats.netpt++; if (kind === 'err' && (this.ball.q || 0) > .5) Q.stats.ue++; P.stats.pts++; if (this.mode === 'match' && Input.phone && !this.o.two && !this.o.spec && !this.o.net && w === 1 && rnd() < .16) UI.bubble(1, pick([1, 2, 4])); else if (this.mode === 'match' && Input.phone && !this.o.two && !this.o.spec && !this.o.net && w === 0 && this.rally > 5 && rnd() < .2) UI.bubble(1, pick([1, 3]));
    this.rN = (this.rN || 0) + 1; this.rS = (this.rS || 0) + this.rally; { const q = sv === w ? P : Q; q.stats.svt = (q.stats.svt || 0) + 1; if (sv === w) q.stats.svw = (q.stats.svw || 0) + 1; } const pr = S.pressure(), r = S.point(w); if (r.game) P.stats.games++; if (r.game && sv !== w && !this.last0tb && !S.fmt.alt) P.stats.bp++; this.last0tb = S.tb; if (this.lastT) { const by = this.ball.who, A2 = this.ai[by]; this.ai.forEach((a, i) => { if (a) { if (i === sv && this.rally <= 3 && a.sd !== undefined) a.svW[a.sd] = clamp(a.svW[a.sd] * .85 + (w === i ? .6 : -.5), -2, 2); } if (a) a.learn(i % 2 === w, A2 && by === i ? (this.lastT.x > 0 ? 1 : 0) : undefined); }); } this.last = r; this.set('point'); this.pl.forEach(p => { p.arm = null; });
    const big = r.set || r.match || this.rally > 7 || kind === 'ace'; P.mood = big || r.game ? 'win' : 'relax'; P.moodT = big ? 2.2 : 1.5; P.a.wv = rnd() < .5 ? 1 : 0; if (this.dbl) { const p2 = this.mate(P); p2.mood = P.mood; p2.moodT = P.moodT; p2.a.wv = P.a.wv ? 0 : 1; } Q.mood = r.game || r.set ? 'lose' : kind === 'win' || kind === 'ace' || rnd() < .6 ? 'miss' : 'relax'; Q.moodT = 1.8; if (this.dbl) { const q2 = this.mate(Q); q2.mood = Q.mood; q2.moodT = 1.8; } if (r.set) this.w.wave = 0; this.w.cheer(big ? 1 : clamp(.25 + this.rally * .07, 0, .8)); const demo = this.mode === 'demo'; this.cu = null; if (demo) this.react(w, kind, r); else if (kind === 'err') { const u = this.pl[this.ball.who]; if (u) u.flow = 0; }
    if (!demo) {
      if (kind === 'err' || kind === 'df') this.call(text === 'Сетка' || (kind === 'df' && this.why === 'Сетка') ? 'net' : 'out2'); const W = this.wow = Wow.judge(this, kind, text, r); if (W) Wow.cry(this, W); this.react(w, kind, r); this.umpire(r, w, sv, kind);
      Snd.applause(big ? 1 : clamp(.3 + this.rally * .06, 0, .8)); if (kind === 'err' || kind === 'df') Snd.ooh(); let head = text || 'Очко', sub = 'Очко: ' + this.names[w];
      if (r.match) { head = S.fmt.alt ? 'Гейм и матч' : 'Гейм, сет и матч'; sub = this.names[w]; } else if (r.set) { head = 'Сет'; sub = `${this.names[w]} · ${S.sets[S.sets.length - 2].join(':')}`; } else if (r.game) { head = 'Гейм'; sub = this.names[w] + (r.tb ? ' · дальше тай-брейк' : ''); } else { const c = S.call(this.names); if (c) sub += ' · ' + c; }
      W ? Wow.tale(this, W) : Comm.point(this, w, kind, text, r, pr); UI.note(head, sub, this.o.two || this.o.spec ? '' : w === 0 ? 'good' : 'bad'); this.cardD = { head, w, r, rally: this.rally, wow: W, show: this.worth(W, r, kind) }; if (!r.match && (r.set || (pr && r.game) || (W && W.big)) && !this.o.net && !this.o.two && save.set.feel && !calmUI()) this.slo = .5;
    } this.hud();
  }
  /* --- тренировка --- */
  newTargets() {
    const L = [], n = this.mode === 'serve' ? 2 : 3; if (this.mode === 'serve') { const sg = -this.sgn; L.push({ x: sg * .75, z: -5.35, r: .62, c: 0xdcf047 }, { x: sg * 3.3, z: -5.0, r: .72, c: 0xe0533a }); } else for (let i = 0; i < n; i++) L.push({ x: [-2.9, 0, 2.9][i] + rnd(-.4, .4), z: -rnd(7.6, 10.4), r: .95, c: i === 1 ? 0xe0533a : 0xdcf047 }); this.w.setTargets(L);
  }
  trainBounce(h, far) {
    const b = this.ball, t = this.tr; if (h !== 0) { if (b.bounces > 1) this.trainEnd(false, 'Мяч упущен'); else if (this.mode === 'rally' && !(far && Math.abs(b.x) <= COURT.D + R && Math.abs(b.z) <= COURT.L + R)) { this.set('point'); this.trainDone = false; UI.note('Мяч тренера', 'Повторим', ''); } return; }
    if (this.mode === 'rally') { if (b.bounces === 1 && !(far && Math.abs(b.x) <= COURT.D + R && Math.abs(b.z) <= COURT.L + R)) this.trainEnd(false, b.net && !far ? 'Сетка' : 'Аут'); else if (b.bounces === 2) { UI.note('Навылет!', 'Серия продолжается', 'good'); this.w.cheer(.5); this.set('point'); this.trainDone = false; } return; }
    if (b.bounces > 1) return; let ok; if (this.mode === 'serve') { const sg = -this.sgn; ok = far && !this.netLet && b.x * sg > -R && Math.abs(b.x) <= COURT.W + R && Math.abs(b.z) <= COURT.S + R; } else ok = far && Math.abs(b.x) <= COURT.D + R && Math.abs(b.z) <= COURT.L + R;
    if (!ok && this.netLet && far && Math.abs(b.x) <= COURT.W + R && Math.abs(b.z) <= COURT.S + R) { this.set('point'); this.trainDone = false; UI.note('Сетка — переподача', 'Попытка не засчитана', ''); this.call('net'); Snd.say(['relet'], { gap: .5 }); return; } if (!ok) { this.trainEnd(false, this.netLet && far ? 'Задел сетку' : b.net && !far ? 'Сетка' : 'Аут'); return; } let pts = 1, txt = 'В корте'; for (const g of this.w.targets) { const d = Math.hypot(b.x - g.x, b.z - g.z); if (d < g.r + .06) { pts = d < g.r * .5 ? 5 : 3; txt = pts === 5 ? 'В яблочко!' : 'Точно в цель!'; g.m.scale.setScalar(1.35); } }
    if (this.mode === 'serve') t.fast = Math.max(t.fast || 0, b.kmh); t.pts += pts; t.streak++; Snd.applause(pts > 1 ? .8 : .25); this.w.cheer(pts > 1 ? .8 : .2); this.trainEnd(true, txt, '+' + pts + (this.mode === 'serve' ? ' · ' + b.kmh + ' км/ч' : ''));
  }
  trainEnd(ok, a, s) { const t = this.tr; if (this.state !== 'rally') return; this.set('point'); this.trainDone = true; if (a === 'Аут') this.call('out2'); else if (a === 'Сетка' || a === 'Задел сетку') this.call('net'); if (!ok) { if (this.mode === 'rally') { t.lives--; s = `Попыток осталось: ${t.lives}`; } t.streak = 0; } UI.note(a, s || '', ok ? 'good' : 'bad'); }
  trainNext() {
    const t = this.tr; if (this.trainDone) t.n++; this.trainDone = false; this.w.targets.forEach(g => g.m.scale.setScalar(1)); if (this.mode === 'rally' ? t.lives <= 0 : t.n >= t.max) { this.finish(); return; } if (this.mode === 'serve') this.newTargets(); if (this.mode === 'machine' && t.n % 4 === 0) this.newTargets(); UI.hud(this); this.begin();
  }
  feed() { // тренажёр или тренер вводит мяч в игру
    const b = this.ball; b.hidden = false; b.held = false; b.cut = true; b.roll = false; this.serveLive = false; this.rally = 0; const hard = clamp(this.tr.n / 20); let src = { ch: 0, idx: 1, stats: { max: 0 } };
    if (this.mode === 'machine') { b.x = rnd(-.5, .5); b.y = 1.1; b.z = -COURT.L + .3; } else { const p = this.pl[1]; b.x = p.x - .7; b.y = 1; b.z = p.z + .5; src = p; const sw = p.a.sw; sw.mode = 'follow'; sw.s = 0; sw.kind = 'fh'; sw.c.set(.7, 1, -.5); }
    const o = { speed: this.mode === 'machine' ? rnd(18, 21 + hard * 7) : 18, top: rnd(90, 210), margin: .5 }, tx = this.mode === 'machine' ? rnd(-1, 1) * (1.6 + hard * 1.8) : rnd(-1.3, 1.3); this.launch(src, solveShot(b, tx, rnd(7.8, 9.6), o), o, { az: 0, th: 0, v: 1 }); Snd.hit(.3); this.set('rally');
  }
  finish() { this.set('over'); if (this.ended) return; this.ended = true; setTimeout(() => { if (!this.dead) this.o.onEnd(this); }, 0); }
  /* --- такт игры --- */
  record(dt) {
    const st = this.state, b = this.ball; if (this.mode !== 'match' || !(st === 'toss' || st === 'rally' || (st === 'point' && this.stT < 1.05 && !this.card))) return; if (st === 'toss' && this.tossT <= dt * 1.5) this.rn = 0;
    let o = (this.rn % REC_N) * REC_S; this.rn++; const A0 = REC; A0[o++] = dt; A0[o++] = b.x; A0[o++] = b.y; A0[o++] = b.z; A0[o++] = b.vx; A0[o++] = b.vy; A0[o++] = b.vz; A0[o++] = b.wx; A0[o++] = b.wy; A0[o++] = b.wz; A0[o++] = b.held ? 1 : 0; A0[o++] = b.last; A0[o++] = st === 'point' ? 1 : 0; A0[o++] = b.pow ? 1 : 0;
    for (const p of this.pl) { const s = p.a.sw; A0[o++] = p.x + (p.lunge || 0); A0[o++] = p.y; A0[o++] = p.z; A0[o++] = p.vx; A0[o++] = p.vz; A0[o++] = R_KIND.indexOf(s.kind); A0[o++] = R_MODE.indexOf(s.mode); A0[o++] = s.s; A0[o++] = s.c.x; A0[o++] = s.c.y; A0[o++] = s.c.z; A0[o++] = R_TYPE.indexOf(s.type); A0[o++] = s.toss || 0; A0[o++] = R_MOOD.indexOf(p.mood); A0[o++] = p.stam; A0[o++] = p.a.wv; }
  }
  /* Видеоповтор спорного мяча: последние мгновения полёта, след на корте и расстояние до линии */
  hawk(done) {
    const h = this.hk; if (this.rep || !h || !this.rn || h.i < 12 || h.i <= this.rn - REC_N + 60) return false; const end = Math.min(h.i, this.rn - 1); let i = end, t = 0; const lo = Math.max(0, this.rn - REC_N + 2), who = REC[(end % REC_N) * REC_S + 11];
    while (i > lo && t < 1.05) { const o = ((i - 1) % REC_N) * REC_S; if (REC[o + 11] !== who || REC[o + 10] > .5) break; i--; t += REC[o]; } if (end - i < 8) return false;
    const keep = this.rn; this.rn = Math.max(this.rn, 30); const ok = this.replay(done); this.rn = keep; if (!ok) return false; const pts = []; for (let k = i; k <= end; k += 2) { const o = (k % REC_N) * REC_S; pts.push(V(REC[o + 1], Math.max(R, REC[o + 2]), REC[o + 3])); } pts.push(V(h.x, R, h.z));
    Object.assign(this.rep, { hk: h, i, from: i, end, ev: end, hold: 0, cam: 0 }); this.w.hawk(pts, h); UI.repBar(this); return true;
  }
  replay(done) {
    if (this.rep || !this.rn || this.rn < 30) return false; const n = Math.min(this.rn, REC_N), from = this.rn - n; let ev = this.rn - 1; for (let i = from; i < this.rn; i++) if (REC[(i % REC_N) * REC_S + 12]) { ev = i; break; }
    this.rep = { i: from, from, end: this.rn - 1, ev, f: 0, cam: 0, done, last: -2, ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, held: false, cut: true }, sw: this.pl.map(p => { const s = p.a.sw; return { kind: s.kind, mode: s.mode, s: s.s, type: s.type, toss: s.toss, x: s.c.x, y: s.c.y, z: s.c.z }; }), c: V(), l: V(), on: false }; for (const k of ['aimM', 'standM', 'landM', 'goalM']) this.w[k].visible = false; document.body.classList.add('replay'); UI.repBar(this); return true;
  }
  stopReplay() { const r = this.rep; if (!r) return; this.pl.forEach((p, i) => { const s = p.a.sw, q = r.sw[i]; s.kind = q.kind; s.mode = q.mode; s.s = q.s; s.type = q.type; s.toss = q.toss; s.c.set(q.x, q.y, q.z); }); if (r.hk) { this.w.hawk(null); this.pl.forEach(p => { p.a.root.visible = true; }); } this.rep = null; this.camP = null; document.body.classList.remove('replay'); UI.repBar(null); if (r.done) r.done(); }
  stepReplay(dt) {
    const r = this.rep; if (r.hk && r.i >= r.end - 1) { const B = r.ball, h = r.hk; B.hidden = true; B.x = h.x; B.y = R; B.z = h.z; if (!r.hold) { r.hold = .001; this.pl.forEach(p => { p.a.root.visible = false; }); this.w.feet.forEach(f => { f.visible = false; }); UI.repBar(this); } r.hold += dt; if (r.hold > 2.6) this.stopReplay(); return; }
    const a = (r.i % REC_N) * REC_S, nx = Math.min(r.i + 1, r.end), b2 = (nx % REC_N) * REC_S; let left = 0; for (let i = r.i; i < r.ev && left < 1; i++) left += REC[(i % REC_N) * REC_S]; const slow = r.hk ? .42 : r.i > r.ev ? .5 : left < .8 ? .32 : 1, sd = dt * slow; r.f += sd / Math.max(.004, REC[a]);
    const k = Math.min(1, r.f), g = q => REC[a + q] + (REC[b2 + q] - REC[a + q]) * k, B = r.ball; B.x = g(1); B.y = g(2); B.z = g(3); B.vx = REC[a + 4]; B.vy = REC[a + 5]; B.vz = REC[a + 6]; B.wx = REC[a + 7]; B.wy = REC[a + 8]; B.wz = REC[a + 9]; B.held = REC[a + 10] > .5; B.pow = REC[a + 13] > .5; const ls = REC[a + 11]; if (r.last !== -2 && ls !== r.last && ls >= 0) Snd.hit(.35); r.last = ls;
    this.pl.forEach((p, i) => { const o = 14 + i * 16, s = p.a.sw, S = p.stO, same = REC[a + o + 6] === REC[b2 + o + 6], sd2 = p.side; s.kind = R_KIND[REC[a + o + 5]]; s.mode = R_MODE[REC[a + o + 6]]; s.s = same ? g(o + 7) : REC[a + o + 7]; s.c.set(g(o + 8), g(o + 9), g(o + 10)); s.type = R_TYPE[REC[a + o + 11]] || 'flat'; s.toss = g(o + 12); p.a.wv = REC[a + o + 15];
      const x = g(o), y = g(o + 1), z = g(o + 2); p.a.root.position.set(x, y, z); S.look.set((B.x - x) * sd2, B.y, (B.z - z) * sd2); S.fx = REC[a + o + 3] * sd2; S.fz = REC[a + o + 4] * sd2; S.ax = S.az = 0; S.slide = 0; S.jump = y; S.tired = clamp((55 - REC[a + o + 14]) / 55); S.hold = false; S.mood = s.mode === 'idle' ? R_MOOD[REC[a + o + 13]] || '' : ''; p.a.update(sd, S); this.w.foot(i, x, z, y, true); });
    while (r.f >= 1) { r.f -= 1; r.i++; if (r.i >= r.end) { this.stopReplay(); return; } } 
  }
  repCamera(dt) {
    const r = this.rep, c = this.w.cam, B = r.ball, por = c.aspect < 1; let f = 46; if (r.hk) { const h = r.hk, near = clamp((r.i - r.from) / Math.max(1, r.end - r.from)), sx = Math.sign(h.x) || 1, sz = Math.sign(h.z) || 1; _cp.set(h.x + sx * lerp(3.4, .5, near), lerp(3.0, .62, near), h.z + sz * lerp(4.4, .8, near)); _cl.set(h.x, .05, h.z); f = por ? 58 : 40; } else switch (r.cam) {
      case 1: _cp.set(B.x * .25, 4.6, -20.6); _cl.set(B.x * .3, .8, 4); f = por ? 66 : 44; break;
      case 2: _cp.set(7.4, 1.55, B.z > 0 ? 1.6 : -1.6); _cl.set(B.x * .7, Math.max(.7, B.y * .7), B.z * .8); f = por ? 74 : 58; break;
      case 3: { const s = B.vz > 0 ? -1 : 1; _cp.set(B.x * .9, Math.max(1.1, B.y + .75), B.z + s * 5.2); _cl.set(B.x, B.y * .8, B.z - s * 5); f = por ? 72 : 60; break; }
      default: _cp.set(10.2, 4.4, B.z * .22); _cl.set(-1.2 + B.x * .3, .5, B.z * .52); f = por ? 84 : 66;
    }
    const k = r.on ? (r.cam === 3 ? 7 : 5) : 1e3; r.c.x = damp(r.c.x, _cp.x, k, dt); r.c.y = damp(r.c.y, _cp.y, k, dt); r.c.z = damp(r.c.z, _cp.z, r.cam === 3 ? k : k * .7, dt); r.l.x = damp(r.l.x, _cl.x, k * 1.4, dt); r.l.y = damp(r.l.y, _cl.y, k, dt); r.l.z = damp(r.l.z, _cl.z, k * 1.4, dt); r.on = true; c.position.copy(r.c); c.lookAt(r.l); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
  }
  autoHawk() { if (!this.hkAuto || this.mode !== 'match' || save.set.hawk !== 'auto') return false; this.hkAuto = false; return this.hawk(null); }
  update(dt) {
    if (this.rep) { if (!this.paused) this.stepReplay(dt); return; }
    if (this.paused) return; if (this.sc) { Show.step(this, dt); return; } if (!this.RL.tire) this.pl.forEach(p => { p.stam = 100; }); this.t += dt; this.stT += dt; const b = this.ball, me = this.pl[0];
    this.pl.forEach((p, i) => { if (this.ai[i]) { if (['walk', 'fault', 'point', 'feed'].includes(this.state)) this.idleMove(p, dt); else this.ai[i].update(dt); } else this.human(p, dt); });
    if (this.dbl && this.state === 'rally') for (const t of [0, 1]) { // напарники расходятся: уступает тот, чей не мяч
      const p = this.pl[t], q = this.pl[t + 2], dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 1.1) { const y = q.idx === this.tk ? p : p.idx === this.tk ? q : p.human ? q : p, s = y === p ? 1 : -1, k = (1.1 - d) * Math.min(1, dt * 9), nx = d > .05 ? dx / d : 1, nz = d > .05 ? dz / d : 0; y.x += s * nx * k; y.z = y.side * Math.max(.7, y.side * (y.z + s * nz * k)); } }
    if (this.state === 'walk') { const far = this.pl.some(p => { const s = this.spot(p); return Math.hypot(p.x - s.x, p.z - s.z) > .3; }); if ((!far && this.stT > .5) || this.stT > 4.5) this.ready(); }
    else if (this.state === 'feed') { if (this.stT > (this.gap || .9)) this.feed(); }
    else if (this.state === 'ready') { this.hand(this.pl[this.srv]); this.ritual(this.pl[this.srv]); }
    else if (this.state === 'fault') { if (this.stT > .7 && this.autoHawk()) return; if (this.stT > 1.25 && !this.guest) { const n = this.serveNo; this.begin(); if (!this.isLet) this.serveNo = n; else this.serveNo = n; this.isLet = false; b.roll = false; } }
    else if (this.state === 'point') {
      const wait = this.train ? 1.15 : this.last.match ? 4.6 : this.last.set ? 3.2 : this.last.game ? 2.7 : this.o.tag === 'duel' ? 1.55 : 2.0;
      if (!this.train && this.last.match && !this.celebr) { this.celebr = true; this.pl.forEach(q => { q.mood = q.team === this.score.winner ? 'win' : 'lose'; q.moodT = 99; }); const p = this.pl[this.score.winner]; if (this.mode !== 'demo') { FXF.run(this.w, p.human && !p.net && !this.o.two ? (FX[p.gear.fx] || FX[0]).f : 'confetti', p.x, p.z); this.w.cheer(3); Snd.applause(1.5); Snd.jingle(this.o.two || this.o.spec || this.score.winner === 0); } }
      if (this.stT > .85 && !this.card && this.autoHawk()) return;
      if (this.mode === 'match' && !this.last.match) { // экран счёта: серый фон, под ним игроки сразу встают на места
        const t0 = this.t0 = this.cu ? 2.4 : this.last.game ? 1.5 : 1.15, hold = Math.max(this.last.set ? 3 : this.last.game ? 2.5 : 1.9, this.wow ? this.wow.t - t0 + .4 : 0, Math.min(8, (this.qh || 0) - t0));
        if (!this.card && this.stT > t0) { this.card = 1; this.cu = null; this.cardD.quip = this.quip(this.last); UI.card(this, this.cardD); }
        if (this.card === 1 && this.stT > t0 + .3) { this.card = 2; b.hidden = true; this.pl.forEach(p => { p.stam = Math.min(100, p.stam + 14 + p.st.sta * 1.4 + (this.last.game ? 25 : 0)); p.goal = null; p.mood = ''; p.moodT = 0; this.place(p); }); this.camP = null; }
        if (this.card === 2 && this.cardD.show && this.stT > t0 + .75 && !this.wantRep) { this.cardD.show = false; UI.card(null); if (this.autoRep(() => { UI.card(this, this.cardD); this.stT = Math.max(this.stT, t0 + hold - 1.1); })) return; UI.card(this, this.cardD); }
        if (this.card === 2 && this.wantRep) { const hk = this.wantRep === 'hawk'; this.wantRep = false; UI.card(null); if (this[hk ? 'hawk' : 'replay'](() => { UI.card(this, this.cardD); this.stT = Math.max(this.stT, t0 + hold - .9); })) return; UI.card(this, this.cardD); }
        if (this.card === 2 && !this.guest && (this.stT > t0 + hold || this.skip)) { if ((this.wow || this.qh) && this.skip) { Snd.hush(); Talk.stop(); } this.qh = 0; this.card = 0; b.roll = false; this.begin(true); UI.card(null); } this.skip = false;
      }
      else if (this.mode === 'match' && this.last.match && this.stT > 3 && !this.mpRep && save.set.rep !== 'off' && !this.o.net) { this.mpRep = true; if (this.autoRep(() => { this.stT = Math.max(this.stT, wait - .8); })) return; }
      else if (this.stT > wait) { b.roll = false; if (this.train) this.trainNext(); else if (this.last.match) { if (this.o.show && this.o.show.kind !== 'semi' && !this.cup) { this.cup = true; Show.cup(this); return; } this.finish(); } else { this.pl.forEach(p => { p.stam = Math.min(100, p.stam + 14 + p.st.sta * 1.4 + (this.last.game ? 25 : 0)); }); this.begin(); } }
    }
    // физика с мелким фиксированным шагом
    this.acc = (this.acc || 0) + dt; const h = 1 / 240; let n = 0; while (this.acc >= h && n++ < 40) { this.acc -= h; if (this.state === 'toss') this.tossStep(h); else { this.physics(h); if (this.state === 'rally') for (const p of this.pl) { this.tryHit(p); if (this.state === 'rally' && this.body(p)) break; } } }
    if (this.state === 'rally' && this.t - b.hitT > 9) this.train ? this.trainEnd(false, 'Мяч упущен') : this.serveLive ? this.fault('Мяч вне игры') : this.point(b.bounces ? b.last : 1 - b.last, b.bounces ? 'Навылет!' : 'Мяч вне игры', b.bounces ? 'win' : 'err');
    if (this.state === 'rally' && b.wall && b.bounces === 0) { b.bounces = 0; b.wall = false; const s = this.pl[b.last] ? b.last : 1; if (this.train) { s === 0 ? this.trainEnd(false, 'Аут') : 0; } else if (this.serveLive) this.fault('Аут'); else this.point(1 - s, 'Аут', 'err'); } b.wall = false;
    { const F = this.o.show && this.o.show.kind === 'final' ? .10 : 0, pr = (this.state === 'ready' || this.state === 'toss') && F ? this.prs : 0; this.w.tension = (this.state === 'rally' && this.rally > 5 ? Math.min(.34, (this.rally - 5) * .03) : 0) + (this.state === 'rally' ? F : pr ? .24 : F * .4); } this.pl.forEach(p => p.animate(dt)); if (this.mode !== 'demo') { this.guides(me); UI.tick(this); } this.record(dt);
  }
  idleMove(p, dt) { if (this.state === 'walk') this.toSpot(p, dt); else p.move(dt, 0, 0); }
  human(p, dt) {
    const st = this.state, i = p.inp, b = this.ball;
    if (st === 'walk' || st === 'fault') { st === 'walk' ? this.toSpot(p, dt) : p.move(dt, 0, 0); return; } if (st === 'point' || st === 'over') { p.move(dt, i.x * .5, i.z * .5, false); return; } if (st === 'toss' && this.srv === p.idx) { p.move(dt, 0, 0); return; }
    if (st === 'ready' && this.srv === p.idx) { const s = this.sgn * p.side; p.move(dt, i.x * .5, 0, false); p.x = s * clamp(p.x * s, .18, 3.7); return; }
    if (p.arm && !p.arm.held && this.t - p.arm.rel > (p.arm.sw ? 1.35 : .55)) p.whiff(); if (p.arm && p.arm.held && this.t - p.arm.t > 4) p.arm = null;
    let ix = i.x, iz = i.z, run = i.run; if (Math.hypot(ix, iz) > .15) p.goal = null; if (p.goal) { const gx = p.goal.x - p.x, gz = p.goal.z - p.z, gd = Math.hypot(gx, gz); if (gd < .22) p.goal = null; else { const k = Math.min(1, gd * 1.8) / gd; ix = gx * k; iz = gz * k; run = gd > 1; } } const hot = st === 'rally' && b.last !== p.team && b.last >= 0 && this.mine(p), asst = this.o.two && !this.dbl && save.set.assist === 'auto' ? 'help' : save.set.one && Input.touchOn && !this.o.two && p.idx === 0 ? 'auto' : save.set.assist; // вдвоём автобега нет
    if (hot) {
      if (!p.plan || (b.bounces && !p.plan.re)) { const path = predict(b, this.surf), near = Math.abs(p.z) < 7.5; const q = planIntercept(p, path, Object.assign({ volley: this.serveLive ? 0 : near ? 2 : 0, oh: near ? 1 : 0 }, this.want && p.idx === 0 ? this.want() : null)); p.plan = q ? Object.assign(q, { at: this.t + q.t, re: b.bounces }) : { none: 1, re: b.bounces }; if (path.first && !b.bounces) p.plan.land = path.first; }
      const P = p.plan; if (!P.none && asst !== 'off') { const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz), idle = Math.hypot(ix, iz) < .15, left = P.at - this.t;
        if (asst === 'auto' && idle) { p.goto(dt, P.x, P.z, d / p.spd > left * .85); return; }
        if (left < .85 && d < (this.swipeMode ? 2.5 : 1.9) && d > .08 && (idle || ix * dx + iz * dz > -.1)) { const k = idle ? .62 : .35; ix = ix * (1 - k * .5) + dx / Math.max(d, .5) * k; iz = iz * (1 - k * .5) + dz / Math.max(d, .5) * k; } }
    } else if (this.dbl) { p.plan = null; if (st === 'rally' && asst === 'auto' && Math.hypot(ix, iz) < .15) { if (!p.cov) { p.cov = new AI(this, p, 1); p.err = 1; } p.cov.cover(dt); return; } }
    p.move(dt, ix, iz, run);
  }
  get swipeMode() { return Input.swipes && !this.o.two && !this.o.net; }
  guides(p) { // подсказки на корте
    const w = this.w, b = this.ball, mk = save.set.marker && (!this.o.two || (this.dbl && this.h2 === 2)) && p.human, hot = this.state === 'rally' && b.last !== 0 && b.last >= 0, P = p.plan, srvMe = this.srv === 0 && (this.state === 'ready' || this.state === 'toss') && p.human;
    const s = w.standM; s.visible = !!(mk && hot && P && !P.none && P.at > this.t); if (s.visible) { s.position.x = P.x; s.position.z = P.z; const k = clamp(1 - (P.at - this.t) / 1.2); s.scale.setScalar(lerp(1.6, .9, k)); s.material.opacity = .35 + k * .5; const d = Math.hypot(P.x - p.x, P.z - p.z); s.material.color.set(d < .8 ? 0xdcf047 : 0xffffff); }
    const gm = w.goalM; gm.visible = !!p.goal; if (p.goal) { gm.position.x = p.goal.x; gm.position.z = p.goal.z; }
    const l = w.landM; l.visible = !!(mk && hot && P && P.land && b.bounces === 0); if (l.visible) { l.position.x = P.land.x; l.position.z = P.land.z; }
    const a = w.aimM; a.visible = !!(p.human && !this.o.two && (srvMe || this.state === 'rally' || this.state === 'feed')); if (a.visible) { const kb = !this.swipeMode || (Input.kbT && performance.now() - Input.kbT < 6000), sa = p.arm && p.arm.sw ? { x: p.arm.tx, z: p.arm.tz } : null; if (!sa && !kb) a.visible = false; let A = sa || (srvMe ? this.serveAimPoint(p) : this.aim(p)); if (sa) { a.position.x = A.x; a.position.z = A.z; } a.position.x = damp(a.position.x, A.x, 22, .016); a.position.z = damp(a.position.z, clamp(A.z, -11.1, -1.8), 22, .016); }
  }
  camera(dt) {
    if (this.rep) { this.repCamera(dt); return; } if (this.sc) { Show.camera(this, dt); return; } const c = this.w.cam, p = this.pl[0], b = this.ball, asp = c.aspect, por = asp < 1, spec = this.o.spec, tv = this.o.two || save.set.cam === 'tv', cl = save.set.cam === 'close', side = this.sideCam, top = !this.o.two && !spec && save.set.cam === 'top'; let f; const P = _cp, L = _cl;
    if (this.mode === 'demo') return; const over = this.state === 'point' && this.last && this.last.match && this.stT > .7;
    if (over) { const q = this.pl[this.score.winner], a = this.stT * .35 + (q.side > 0 ? Math.PI : 0) - .6; P.set(q.x + Math.sin(a) * 4.6, 1.75, q.z + Math.cos(a) * 4.6); L.set(q.x, 1.15, q.z); f = 42; }
    else if (this.cu && this.stT > .55 && !this.card && !this.hkAuto) { const q = this.cu, s = q.side, a = (q.x > 0 ? -1 : 1) * .42, d = por ? 4.4 : 3.5; P.set(q.x + Math.sin(a) * d, 1.62, q.z - s * Math.cos(a) * d); L.set(q.x + (por ? 0 : .35 * s), 1.28 * q.a.scale, q.z); f = por ? 52 : 38; if (!this.cuOn) { this.cuOn = true; this.camP = null; document.body.classList.add('closeup'); } }
    else if (spec) f = this.specCam(P, L, por, dt);
    else if (side) { P.set(17.5, 8.6, clamp(b.hidden ? 0 : b.z * .10 + p.z * .10, -1.4, 1.8)); L.set(-.6, .2, clamp(b.hidden ? 0 : b.z * .12 + p.z * .10, -1.4, 1.8)); f = clamp(2 * Math.atan(Math.tan(45 * Math.PI / 180) / asp) * 57.3, 38, 66); }
    else if (top) { const dz = clamp((p.z - 10.5) * .5, -1, 3) + (por && Input.touchOn ? 2.9 : 0); P.set(p.x * .10, por ? 39 : 27, 7.2 + dz); L.set(p.x * .10, 0, 1.4 + dz); f = por ? 0 : 64; }
    else if (tv) { const dz = this.o.two ? 0 : clamp((p.z - 10.8) * .8, 0, 4.6) + clamp((p.z - 14.5) * .9, 0, 3.2); P.set(0, por ? 19 : 12.3, por ? 23 : 23.6); L.set(0, 0, (por ? .6 : this.o.two ? .5 : 1.2) + dz); f = por ? 0 : this.o.two ? 43 : 49; if (this.o.two && Input.touchOn && por) { P.set(0, 32, 7); L.set(0, 0, .4); } }
    else if (cl) { const zc = Math.min(22, Math.max(p.z, 5) + (por ? 7.4 : 6.2)); P.set(p.x * .85, por ? 4.4 : 3.5, zc); L.set(p.x * .55 + b.x * .1, por ? .3 : .9, zc - (por ? 15 : 13.5)); f = 52; }
    else { P.set(p.x * (por ? .72 : .6), por ? 7.4 : 5.0, Math.min(por ? 23.4 : 22.2, Math.max(p.z, 9.5) + (por ? 9.6 : 8.9))); L.set(p.x * .32 + clamp(b.x, -6, 6) * .10, por ? -.4 : -.1, (por ? -1.5 : -2.6) + clamp(p.z - 12.2, 0, 5.8) * 2.3); f = asp > 1.9 ? 45 : 44; }
    if (por && !over && !spec) { const hf = top ? 30 : this.o.two || tv ? 34 : cl ? 40 : 33; f = clamp(2 * Math.atan(Math.tan(hf * Math.PI / 360) / asp) * 57.3, 40, 74); }
    if (!this.cu && this.cuOn) { this.cuOn = false; document.body.classList.remove('closeup'); this.camP = null; } const tense = save.set.feel && !calmUI() && p.human && p.arm && p.arm.held && !tv && !spec ? p.charge() : 0; if (!over && !this.cuOn) f -= tense * 1.6;
    if (!this.camP && !this.flew) { this.flew = true; if (this.mode !== 'demo' && !calmUI() && !this.o.net) { this.camP = P.clone().add(V(0, por ? 4 : 6.5, por ? 2 : 5)); this.camL = L.clone(); this.camF = f + 6; } } // первый кадр матча: камера плавно спускается с трибуны
    if (!this.camP) { this.camP = P.clone(); this.camL = L.clone(); this.camF = f; } const k = over ? 2.2 : 4.2; this.camP.set(damp(this.camP.x, P.x, k, dt), damp(this.camP.y, P.y, k, dt), damp(this.camP.z, P.z, k * .8, dt)); this.camL.set(damp(this.camL.x, L.x, k, dt), damp(this.camL.y, L.y, k, dt), damp(this.camL.z, L.z, k, dt)); this.camF = damp(this.camF, f, 4, dt);
    c.position.copy(this.camP); c.lookAt(this.camL); if (this.kick) { const q = this.kick; q.t += dt; const e = Math.exp(-q.t * 11), z = Math.sin(Math.min(1, q.t * 16) * 1.571) * e * q.k; if (q.t > .5) this.kick = null; else { c.translateZ(-.30 * z); c.rotateX(.006 * z * (q.big ? -2.4 : 1)); c.rotateZ(.007 * z * q.x); if (q.big) { c.rotateX(Math.sin(q.t * 74) * .0055 * e); c.rotateY(Math.sin(q.t * 61) * .004 * e); } } } if (Math.abs(c.fov - this.camF) > .02) { c.fov = this.camF; c.updateProjectionMatrix(); }
  }
  /* Вид сбоку нужен широкий экран; вдвоём и у зрителя камеры свои */
  get sideCam() { return save.set.cam === 'side' && !this.o.two && !this.o.spec && this.w.cam.aspect > 1.25; }
  /* Автоповтор: показываем красивое, но не чаще раза в четыре очка */
  worth(W, r, kind) { if (save.set.rep === 'off' || this.o.net || this.mode !== 'match' || r.match || this.rN - (this.arN === undefined ? -9 : this.arN) < 4) return false; return !!(W && W.big) || this.rally >= 12 || (kind === 'win' && this.rally >= 5 && (this.ball.type === 'smash' || this.ball.type === 'drop' || (this.hk && this.hk.d >= 0 && this.hk.d < .10))) || (r.set && kind !== 'df'); }
  autoRep(done) { this.arN = this.rN; if (!this.replay(done)) return false; const q = this.rep; q.auto = 1; q.cam = pick([0, 1, 2, 3]); let i = q.ev, t = 0; while (i > q.from && t < 4.2) { i--; t += REC[(i % REC_N) * REC_S]; } q.i = q.from = i; UI.repBar(this); return true; }
  /* Режим зрителя: семь камер */
  specCam(P, L, por, dt) {
    const b = this.ball, A = this.pl[0], B = this.pl[1]; switch (this.vc || 0) {
      case 1: P.set(A.x * .6, por ? 7 : 4.6, Math.max(A.z, 9.5) + 8.6); L.set(b.x * .15, 0, -2.6); return por ? 66 : 43;
      case 2: P.set(B.x * .6, por ? 7 : 4.6, Math.min(B.z, -9.5) - 8.6); L.set(b.x * .15, 0, 2.6); return por ? 66 : 43;
      case 3: P.set(-9.9, 5.2, b.z * .15); L.set(1.2, .3, b.z * .42); return por ? 88 : 68;
      case 4: P.set(7.2, 1.7, b.z > 0 ? -.6 : .6); L.set(b.x * .5, .9, b.z * .8); return por ? 76 : 58;
      case 5: { const s = b.vz > 0 ? -1 : 1; P.set(b.x * .8, Math.max(1.6, b.y + 1.1), clamp(b.z + s * 6, -19, 19)); L.set(b.x, 1, b.z - s * 4); return por ? 70 : 56; }
      case 6: { this.orb = (this.orb || 0) + dt * .09; P.set(Math.sin(this.orb) * 17, 9.5, Math.cos(this.orb) * 23); L.set(0, .4, 0); return por ? 62 : 44; }
      default: P.set(0, por ? 19 : 10.5, por ? 23 : 23); L.set(0, 0, -.6); return por ? 58 : 41;
    }
  }
}
const SPEC_CAMS = ['Общий план', 'За первым', 'За вторым', 'Сбоку', 'У сетки', 'За мячом', 'Облёт'];

const _cp = V(), _cl = V();
/* ============================ 9б. ПРЕДСТАВЛЕНИЕ МАТЧА И ЦЕРЕМОНИЯ ============================ */
const Show = {
  cap(h, s = '', c = '') { const e = $('#show'); e.innerHTML = `<div class="${c}">${h}${s ? `<p>${s}</p>` : ''}</div><button data-act="showskip">Пропустить</button>`; e.hidden = false; },
  /* o.show: {title, sub, kind:'final'|'semi'|'big'|'pair'|'rival', cup} */
  entry(m) {
    const w = m.o.show, S = m.sc = { k: 'entry', t: 0, i: -1, list: [], c: V(), l: V(), on: false }; m.ball.hidden = true; document.body.classList.add('showing');
    const info = p => { const a = m.o.info && m.o.info[p.idx]; return `${p.ch.cc} · ${p.ch.style}${a ? ' · ' + a : ''}`; };
    if (w.kind === 'mine') { // выход своего игрока: походка и эффект из раздевалки
      const p = m.pl[0], g = p.gear, e = ENTRIES[g.entry] || ENTRIES[0], s = m.spot(p); m.pl[1].x = m.spot(m.pl[1]).x; m.pl[1].z = m.spot(m.pl[1]).z; p.x = -5.2; p.z = s.z; S.list.push({ d: 3.3, p, f: () => { this.cap(`<i>${face(p.ch, 'giant')}</i><b>${esc(save.name || p.ch.name)}</b>`, `Уровень ${Prog.level} · ${esc(info(p))}`, 'who'); m.w.cheer(1); Snd.applause(.7); FXF.aura(m.w, AURAS[g.aura] || AURAS[0], () => [p.x, p.z]); setTimeout(() => { if (m.sc === S) p.do(e.a || 'wave', 2.2, 1.2); }, e.t || 900); } }); return;
    }
    S.path = this.lp = ((this.lp === undefined ? Math.floor(rnd(4)) : this.lp) + 1) % 4; if (w.kind !== 'rival') S.list.push({ st: 1, d: 3.4, f: () => { this.cap(`<b>${esc(w.title)}</b>`, esc(w.sub || ''), 'ttl'); Snd.say([{ final: 'an_final', semi: 'an_semi', pair: 'an_pair' }[w.kind] || 'an_big'], { gap: .3 }); m.w.cheer(1); Snd.applause(.7); } });
    for (const p of m.pl) S.list.push({ d: m.dbl ? 2.3 : w.kind === 'rival' ? 2.4 : 3.6, p, f: () => { const s = m.spot(p); if (w.kind !== 'rival') { p.x = -8.6; p.z = p.side * (m.dbl && p.idx > 1 ? 5 : 7); } else { p.x = s.x; p.z = s.z; } this.cap(`<i>${face(p.ch, 'giant')}</i><b>${esc(p.ch.name)}</b>`, esc(info(p)), 'who ' + (p.team ? 'r' : '')); if (!m.dbl && w.kind !== 'rival') Snd.say([p.idx ? (p.ch.f ? 'an_vsf' : 'an_vs') : 'an_out', 'I_' + p.ch.short], { gap: .1 }); m.w.cheer(.7); Snd.applause(.5); } });
    if (w.kind === 'final' || w.kind === 'semi' || w.kind === 'big') S.list.push({ coin: 1, d: 2.3, f: () => { const p = m.pl[m.score.server]; this.cap('<b>Жеребьёвка</b>', `Первым подаёт ${esc(m.names[m.score.server])}`, 'ttl low'); p.do('wave', 1.6, .9); m.w.cheer(.5); } });
    S.list.push({ d: 2.6, f: () => { const R = m.o.rival; this.cap(`<b>${esc(m.names[0])}</b><em>${R && R.n ? `${R.w} : ${R.l}` : 'против'}</em><b>${esc(m.names[1])}</b>`, R && R.n ? Rivals.line(R) : esc(w.sub || ''), 'duo'); Comm.say(R && R.n > 1 ? 'rival' : m.dbl ? 'pair' : w.kind === 'final' ? 'big' : 'start'); } });
  },
  /* Награждение победителя турнира */
  cup(m) {
    const w = m.score.winner, W = m.pl.filter(p => p.team === w), L = m.pl.filter(p => p.team !== w), S = m.sc = { k: 'cup', t: 0, i: -1, W, L, c: V(), l: V(), on: false, sd: W[0].side }; m.ball.hidden = true; document.body.classList.add('showing'); UI.card(null); S.cup = buildCup(m.o.show.gold || 0xe2b13c); S.cup.scale.setScalar(1.35); m.w.dyn.add(S.cup); S.ped = new T.Mesh(new T.BoxGeometry(.6, .95, .6), new T.MeshStandardMaterial({ color: 0x0e3d2f, roughness: .5 })); S.ped.castShadow = true; m.w.dyn.add(S.ped);
    const nm = W.map(p => esc(p.ch.name)).join(' и ');
    S.cv = this.lc = ((this.lc === undefined ? Math.floor(rnd(3)) : this.lc) + 1) % 3; const road = m.o.tag === 'tour' || m.o.tag === 'season' ? Story.road(m) : '';
    S.list = [{ d: 2.6, f: () => { this.cap(`<b>Церемония награждения</b>`, esc(m.o.show.title), 'ttl'); Snd.say(['an_cup'], { gap: .5 }); Snd.applause(.9); m.w.cheer(1); } }, { d: 7, f: () => { S.lift = true; m.w.confetti(0, S.sd * 6); m.w.cheer(3); m.w.wave = 0; Snd.applause(1.5); Snd.jingle(true); this.cap(`<b>${nm}</b>`, `${W.length > 1 ? 'Победители' : W[0].ch.f ? 'Победительница' : 'Победитель'}: ${esc(m.o.show.cup || m.o.show.title)}`, 'ttl low'); if (W.length === 1) Snd.say(['an_champ', 'I_' + W[0].ch.short], { gap: .6 }); Comm.say('cup'); } }]; if (road && w === 0) S.list.push({ d: 4.6, f: () => { this.cap('<b>Путь к титулу</b>', road, 'ttl low road'); m.w.cheer(1.4); Snd.applause(.8); m.w.confetti(0, S.sd * 6); } });
  },
  step(m, dt) {
    const S = m.sc; S.t += dt; if (S.i < 0 || S.t > S.list[S.i].d || S.skip) { if (S.skip || S.i + 1 >= S.list.length) { this.end(m); return; } S.i++; S.t = 0; S.on = false; S.list[S.i].f(); }
    if (S.k === 'entry') { m.t += dt; for (const p of m.pl) { const s = m.spot(p), shown = S.list.findIndex(q => q.p === p) <= S.i, en = m.o.show.kind === 'mine' && p.idx === 0 && ENTRIES[p.gear.entry]; if (shown) p.goto(dt, s.x, s.z, false, en ? en.v || 2.3 : 2.3); p.animate(dt); p.a.root.visible = shown || m.o.show.kind === 'rival' || m.o.show.kind === 'mine'; } return; }
    const sd = S.sd; S.ped.position.set(-1.1, .47, sd * 5.4); [...S.W, ...S.L].forEach((p, i) => { const win = S.W.includes(p), k = win ? S.W.indexOf(p) : S.L.indexOf(p), x = win ? (S.W.length > 1 ? (k ? .42 : -.42) : 0) : 2.3 + k * .9, z = sd * (win ? 6 : 6.5); p.x = x; p.z = z; p.a.root.position.set(x, 0, z); p.a.root.rotation.y = sd > 0 ? 0 : Math.PI; p.a.sw.mode = 'idle'; p.a.update(dt, { fx: 0, fz: 0, look: _sl.set(0, 1.7, -4), jump: 0, mood: win && S.lift ? 'win' : 'relax', lift: win && S.lift && (S.W.length < 2 ? 1 : k ? 2 : 3), clap: !win }); p.a.grip.visible = false; m.w.foot(p.idx, x, z, 0, true); });
    if (S.lift) { const a = S.W[0].a, b2 = (S.W[1] || S.W[0]).a; a.palm(S.W[1] ? (sd > 0 ? 'R' : 'R') : 'R', _sa); b2.palm('L', _sb); S.cup.position.copy(_sa).add(_sb).multiplyScalar(.5); S.cup.position.y -= .05; S.cup.rotation.y = sd > 0 ? 0 : Math.PI; if (rnd() < dt * 2.2) m.w.confetti(rnd(-2, 2), sd * rnd(4, 8)); } else S.cup.position.set(-1.1, 1.03, sd * 5.4);
  },
  camera(m, dt) {
    const S = m.sc, c = m.w.cam, por = c.aspect < 1, q = S.list[Math.max(0, S.i)] || {}, P = _sa, L = _sb; let f = 42;
    if (S.k === 'cup') { const a = (S.lift ? S.t * .10 - .35 : -.15), r = S.lift ? 4.3 : 5.2; P.set(Math.sin(a) * r, S.lift ? 1.5 : 1.8, S.sd * (6 - Math.cos(a) * r)); L.set(S.lift ? 0 : -.2, S.lift ? 1.55 : 1.1, S.sd * 6); f = por ? 58 : 38; if (S.lift && S.cv === 1) { const u = smooth(clamp(S.t / 5)); P.set(Math.sin(a) * 4.6, lerp(.7, 2.6, u), S.sd * (6 - Math.cos(a) * lerp(3.4, 6.2, u))); } else if (S.lift && S.cv === 2) { const u = clamp(S.t / 6); P.set(lerp(-2.6, 2.6, u), 1.7, S.sd * (6 - 3.9)); } if (S.i > 1) { const u = smooth(clamp(S.t / 4)); P.set(Math.sin(a) * 5, lerp(2, 7, u), S.sd * (6 - lerp(5, 13, u))); L.set(0, lerp(1.4, 2.4, u), S.sd * 7); f = por ? 62 : 46; } }
    else if (q.p) { const p = q.p; P.set(p.x + 2.2 - S.t * .25, 1.55, p.z - p.side * 3.4); L.set(p.x + (por ? 0 : .5), 1.25, p.z); f = por ? 52 : 36; } else if (q.coin) { const s = m.pl[m.score.server], k = s.side; P.set(s.x - 1.5 * k + S.t * .3 * k, 1.5, s.z - k * 3.7); L.set(s.x + (por ? 0 : .4 * k), 1.2, s.z); f = por ? 54 : 38; } else if (q.st && S.path === 1) { P.set(lerp(-9, 5, S.t / 3.4), 2.2 + S.t * .5, 14); L.set(0, 1.6, -9); f = por ? 66 : 50; } else if (q.st && S.path === 2) { P.set(0, 24 - S.t * 4.4, 9 + S.t * 3.4); L.set(0, 0, -1); f = por ? 66 : 52; } else if (q.st && S.path === 3) { const a = 2.5 - S.t * .15; P.set(Math.sin(a) * 15, 5.5, Math.cos(a) * 19); L.set(0, 3.2, 0); f = por ? 68 : 54; } else if (S.i === 0) { const a = S.t * .16 - .5; P.set(Math.sin(a) * 19, 11 - S.t * 1.1, Math.cos(a) * 24); L.set(0, 1, -2); f = por ? 66 : 48; } else { P.set(0, 7.5, 22 - S.t * .5); L.set(0, .4, -2); f = por ? 66 : 43; }
    if (!S.on) { S.c.copy(P); S.l.copy(L); S.on = true; } else { S.c.x = damp(S.c.x, P.x, 6, dt); S.c.y = damp(S.c.y, P.y, 6, dt); S.c.z = damp(S.c.z, P.z, 6, dt); S.l.x = damp(S.l.x, L.x, 6, dt); S.l.y = damp(S.l.y, L.y, 6, dt); S.l.z = damp(S.l.z, L.z, 6, dt); }
    c.position.copy(S.c); c.lookAt(S.l); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); }
  },
  end(m, dead) {
    const S = m.sc; if (!S) return; m.sc = null; document.body.classList.remove('showing'); $('#show').hidden = true; m.pl.forEach(p => { p.a.root.visible = true; p.a.grip.visible = true; }); m.camP = null; if (S.cup) { [S.cup, S.ped].forEach(g => { m.w.dyn.remove(g); g.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }); }
    if (dead) return; if (S.k === 'cup') { m.finish(); return; } if (S.skip) Snd.hush(); m.begin(true); m.hud();
  }
};
const _sa = V(), _sb = V(), _sl = V();

/* ============================ 10. УПРАВЛЕНИЕ ============================ */
const SHOT_OF = { hit: 'flat', top: 'top', slice: 'slice', lob: 'lob', drop: 'drop' };
const Input = {
  keys: {}, mouse: { x: 0, z: -8, on: false, nx: 0, ny: 0 }, touchOn: false, pads: [], ray: new T.Raycaster(), plane: new T.Plane(V(0, 1, 0), 0),
  /* swipes — управление взмахами, phone — телефонный вид матча (портреты, заставка, реплики) */
  get swipes() { return save.set.ctl === 'swipe'; },
  get phone() { return this.finger || save.set.ctl === 'swipe'; },
  setFinger(v) { if (this.finger === v) return; this.finger = v; this.g = null; this.layout(); const m = this.m; if (m) { UI.hud(m); UI.serveHint(m); } },
  get m() { return App.match && App.match.mode !== 'demo' ? App.match : null; },
  init() {
    addEventListener('keydown', e => {
      if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'text') return; if (UI.rebind) { e.preventDefault(); UI.finishRebind(e.code); return; }
      Snd.init(); const m = this.m; if (e.code === 'Escape' || (e.code === 'KeyP' && m)) { e.preventDefault(); if (!e.repeat) UI.escape(); return; }
      if (m && m.rep) { e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyV' || e.code === 'KeyC') UI.on('repcam'); else m.stopReplay(); return; } if (m && e.code === 'KeyB' && !e.repeat && !UI.cur && m.mode !== 'demo' && !m.o.two && !m.o.spec && !Object.values(save.set.keys).includes('KeyB')) { e.preventDefault(); nextCam(); UI.shot('Камера: ' + camName(), ''); return; } if (m && m.card && e.code === 'KeyR') { e.preventDefault(); m.wantRep = true; return; }
      if (!m || m.paused) { if (UI.cur === 'title' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); UI.go('menu'); } return; }
      if (/^(Space|Arrow|Slash|Enter|Tab|Quote)/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (m.sc) { if (/^(Space|Enter)/.test(e.code)) m.sc.skip = true; return; } this.kbT = performance.now(); this.keys[e.code] = true; this.act(e.code, true);
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; if (this.m) this.act(e.code, false); });
    addEventListener('blur', () => { this.keys = {}; this.pads.forEach(q => q.free()); }); for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, e => { if (!Pad.edit) this.pads.forEach(q => q.check(e.touches)); }, { capture: true, passive: true }); const cv = $('#game');
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { this.mouse.on = true; this.mouse.nx = e.clientX / innerWidth * 2 - 1; this.mouse.ny = 1 - e.clientY / innerHeight * 2; } });
    cv.addEventListener('pointerdown', e => { Snd.init(); this.setFinger(e.pointerType === 'mouse' ? this.coarse : true); if (this.m && this.m.swipeMode) { e.preventDefault(); window.focus(); if (this.m.sc) { this.m.sc.skip = true; return; } if (!this.m.paused && !this.g) this.gDown(e, cv); return; } if (e.pointerType !== 'mouse') return; e.preventDefault(); window.focus(); const m = this.m; if (m && m.sc) { m.sc.skip = true; return; } if (m && !m.paused) m.pl[0].press(e.button === 2 ? save.set.m3 : e.button === 1 ? save.set.m2 : 'flat'); });
    addEventListener('pointerup', e => { if (this.g && e.pointerId === this.g.id) { this.gUp(e); return; } if (e.pointerType === 'mouse' && this.m && !this.m.swipeMode) this.m.pl[0].release(); });
    addEventListener('pointercancel', e => { if (this.g && e.pointerId === this.g.id) this.g = null; }); addEventListener('pointermove', e => { if (this.g && e.pointerId === this.g.id) this.gMove(e); });
    addEventListener('contextmenu', e => { if (this.m) e.preventDefault(); });
    addEventListener('touchstart', () => { Snd.init(); if (save.set.touch === 'auto' && !this.touchSeen) { this.touchSeen = true; this.layout(); } }, { passive: true });
    document.addEventListener('gesturestart', e => e.preventDefault()); this.touchSeen = this.finger = this.coarse = matchMedia('(pointer:coarse)').matches; this.pads = [new Pad($('#pad1'), 0), new Pad($('#pad2'), 1)];
  },
  /* ===== Свайпы: касание — бег, взмах — удар ===== */
  gDown(e, cv) { const m = this.m, now = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } this.g = { id: e.pointerId, p: [[e.clientX, e.clientY, now]], t: now, x: e.clientX, y: e.clientY }; this.line(null); if (m.srv === 0 && m.pl[0].human && m.state === 'ready' && m.stT > .15) { m.toss(); this.g.tossed = true; } },
  gMove(e) {
    const g = this.g, now = performance.now(); if (g.done) return; for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : [])) g.p.push([q.clientX, q.clientY, now]); g.p.push([e.clientX, e.clientY, now]); while (g.p.length > 2 && now - g.p[0][2] > 380) g.p.shift();
    const d = this.gLen(g), th = Math.max(20, innerHeight * .035); if (!g.sw && d > th) { g.sw = now; g.toss = this.m && this.m.tossT; } if (g.sw) { this.line(g.p); if (now - g.sw > (this.m && this.m.state === 'toss' ? 130 : 260)) this.gFire(g); }
  },
  gUp(e) { const g = this.g; this.g = null; if (g.done) return; if (g.sw) { this.gFire(g); return; } const m = this.m; if (g.tossed || !m || m.paused || m.state === 'toss' || m.state === 'ready') return; const w = this.ground(e.clientX, e.clientY, 0); if (w && w.z > .2) { m.pl[0].goal = { x: clamp(w.x, -9.4, 9.4), z: clamp(w.z, 1.2, 17.8) }; Snd.click(); } },
  gLen(g) { const a = g.p[0], b = g.p[g.p.length - 1]; return Math.hypot(b[0] - a[0], b[1] - a[1]); },
  ground(px, py) { this.ray.setFromCamera({ x: px / innerWidth * 2 - 1, y: 1 - py / innerHeight * 2 }, W3.cam); const h = this.ray.ray.intersectPlane(this.plane, _v); return h ? { x: h.x, z: h.z } : null; },
  /* Точка корта на глубине z вдоль направления взмаха от теннисиста */
  target(dx, dy, z) {
    const p = this.m.pl[0]; _v2.set(p.x, .9, p.z).project(W3.cam); const sx = (_v2.x + 1) / 2 * innerWidth, sy = (1 - _v2.y) / 2 * innerHeight; _v2.set(0, 0, -z).project(W3.cam); const ty = (1 - _v2.y) / 2 * innerHeight, up = Math.max(-dy, Math.abs(dx) * .22, 1), k = Math.max(10, sy - ty) / up, w = this.ground(sx + dx * k, ty); let x = w ? w.x : 0;
    const ax = Math.abs(x); if (ax > 3.5) x = Math.sign(x) * (ax < 6.4 ? 3.5 : Math.min(4.8, 3.5 + (ax - 6.4) * .3)); return { x, z: -z };
  },
  gFire(g) {
    g.done = true; const m = this.m; if (!m || m.paused) return; const a = g.p[0], b = g.p[g.p.length - 1]; let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy), len = L / Math.min(innerHeight, 900), sp = len / Math.max(.04, (b[2] - a[2]) / 1000), c = clamp((sp - .75) / 2.6);
    let bow = 0; for (const q of g.p) { const s = ((q[0] - a[0]) * -dy + (q[1] - a[1]) * dx) / L; if (Math.abs(s) > Math.abs(bow)) bow = s; } const curve = Math.abs(bow) / L > .07 ? clamp(bow / L * 3.2, -1, 1) : 0, down = dy > Math.abs(dx) * .5;
    this.line(g.p, true); if (m.state === 'toss' && m.srv === 0) { if (down || m.tossT < .5) return; const t = this.target(dx, dy, 5.35), tt = (g.toss || m.tossT) + .03; m.svAim = { x: t.x, z: -5.3 - c * .3, c, curve }; m.strikeServe('flat', clamp(1 - (Math.abs(tt - T_IDEAL) - .06) / .36, .12, 1)); this.learn(); return; }
    let type = c > .5 ? 'flat' : 'top', z = clamp(lerp(5.4, 10.2, (len - .07) / .24), 5, 10.3); if (down) { type = 'slice'; dy = -dy; z = clamp(z, 7.5, 9.8); } else if (len < .085) { type = 'drop'; z = 2.8; } else if (len > .20 && sp < .85) { type = 'lob'; z = 10; }
    const t = this.target(dx, dy, z); if (m.pl[0].swipe({ tx: t.x, tz: t.z, c, curve, type })) this.learn();
  },
  learn() { if (save.swipes < 12) { save.swipes++; if (save.swipes === 12) persist(); } },
  line(p, end) { const s = $('#trace'), l = s.firstElementChild; if (!p) { s.classList.remove('on'); return; } l.setAttribute('points', p.map(q => q[0].toFixed(0) + ',' + q[1].toFixed(0)).join(' ')); s.classList.add('on'); clearTimeout(this.lT); this.lT = setTimeout(() => s.classList.remove('on'), end ? 120 : 400); },
  layout() {
    const on = !(this.m && this.m.swipeMode) && (save.set.touch === 'on' || (save.set.touch === 'auto' && this.touchSeen)); this.touchOn = on; const m = this.m, b = document.body; b.classList.toggle('touch', on); b.classList.toggle('duelhud', !!(m && !m.train && !m.o.two && this.phone)); $('#emo').hidden = !(m && !m.train && !m.o.two && !m.o.spec && this.phone); const co = !!(m && m.dbl && m.h2 === 2); b.classList.toggle('two', !!(m && m.o.two)); b.classList.toggle('coop', co); $('#pad2').classList.toggle('flip', !co); UI.specBar(m); if (!m || !m.o.spec) $('#sstat').hidden = true; b.classList.toggle('lefty', !!save.set.lefty); b.classList.toggle('one', !!save.set.one && !(m && m.o.two)); b.style.setProperty('--ts', save.set.tsize);
    const live = on && m && !UI.cur && !m.o.spec; $('#pad1').hidden = !live && !Pad.edit; this.pads.forEach(q => q.apply()); $('#pad2').hidden = !(live && m.o.two);
  },
  act(code, down) {
    const m = this.m; const run = (map, p) => { if (!p || !p.human) return; for (const k in SHOT_OF) if (map[k] === code) { down ? p.press(SHOT_OF[k]) : p.release(SHOT_OF[k]); } if (down && map.serve === code && m.srv === p.idx && !m.paused) m.serveKey('flat'); };
    run(save.set.keys, m.pl[0]); if (m.o.two) run(save.set.keys2, m.pl[m.h2]);
  },
  update() {
    const m = this.m; if (!m) return; const K = this.keys, rd = (map, i, p) => { if (!p || !p.human) return; let x = (K[map.right] ? 1 : 0) - (K[map.left] ? 1 : 0), z = (K[map.down] ? 1 : 0) - (K[map.up] ? 1 : 0), r = !!K[map.run]; const pad = this.pads[i]; if (pad.id !== null && Math.hypot(pad.x, pad.y) > .12) { x = pad.x; z = pad.y; } if (i === 0 && m.sideCam) { const t = x; x = z; z = -t; } /* вид сбоку: «вправо» на экране — это к сетке */ p.inp.x = x; p.inp.z = z; p.inp.run = r || pad.run; };
    rd(save.set.keys, 0, m.pl[0]); if (m.o.two) rd(save.set.keys2, 1, m.pl[m.h2]);
    if (this.mouse.on) { this.ray.setFromCamera({ x: this.mouse.nx, y: this.mouse.ny }, W3.cam); const o = this.ray.ray, h = o.intersectPlane(this.plane, _v); if (h) { this.mouse.x = h.x; this.mouse.z = h.z; } else { this.mouse.z = -11; this.mouse.x = o.origin.x + o.direction.x * 32; } }
  }
};
/* Сенсорная панель: плавающий джойстик + кнопки, каждая со своим касанием */
class Pad {
  constructor(el, idx) {
    this.el = el; this.idx = idx; this.id = null; this.x = this.y = 0; this.run = false;
    el.innerHTML = `<div class="zone"><div class="joy"><i></i></div></div><div class="btns"><button class="b-hit" data-b="flat">УДАР</button><button class="b-top" data-b="top">ТОП<br>СПИН</button><button class="b-sl" data-b="slice">РЕЗ</button><button class="b-lob" data-b="lob">СВЕЧА</button><button class="b-drop" data-b="drop">УКОР</button><button class="b-run" data-b="run">БЕГ</button></div>`;
    const z = el.querySelector('.zone'), j = this.joy = el.querySelector('.joy'), k = j.firstChild;
    const loc = e => { const r = z.getBoundingClientRect(); let x = e.clientX - r.left, y = e.clientY - r.top; if (this.flip) { x = r.width - x; y = r.height - y; } return [x, y, r]; };
    const mv = e => { const [x, y] = loc(e), R0 = 52 * save.set.tsize / (save.set.jsens || 1); let dx = (x - this.cx) / R0, dy = (y - this.cy) / R0; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } { const v = 52 * save.set.tsize; k.style.transform = `translate(${dx * v}px,${dy * v}px)`; } this.x = this.flip ? -dx : dx; this.y = this.flip ? -dy : dy; };
    z.addEventListener('pointerdown', e => { e.preventDefault(); if (Pad.edit) { this.grab(e, 'joy'); return; } if (this.id !== null) up({ pointerId: this.id }); /* прежний палец мог «потеряться»: новое касание всегда главнее */ this.id = e.pointerId; this.fin = e.pointerType !== 'mouse'; try { z.setPointerCapture(e.pointerId); } catch (_) { } const [x, y, r] = loc(e), s = 62 * save.set.tsize; this.cx = clamp(x, s, r.width - 20); this.cy = clamp(y, 20, r.height - s); j.style.left = this.cx + 'px'; j.style.top = this.cy + 'px'; j.classList.add('on'); mv(e); });
    z.addEventListener('pointermove', e => { if (e.pointerId === this.id) mv(e); }); const up = e => { if (e.pointerId !== this.id) return; this.id = null; this.x = this.y = 0; k.style.transform = ''; j.style.left = j.style.top = ''; j.classList.remove('on'); this.apply(); }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up); z.addEventListener('lostpointercapture', up); this.up = up; this.ups = new Map(); el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); /* без долгого нажатия iOS */
    el.querySelectorAll('button').forEach(b => {
      const t = b.dataset.b, down = e => { e.preventDefault(); if (Pad.edit) { this.grab(e, t); return; } Snd.init(); const m = Input.m; if (!m) return; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { } const p = this.who; if (!p) return; if (m.sc) { m.sc.skip = true; return; } if (t === 'run') this.run = true; else { p.press(t); if (save.set.one) { b._o = [e.clientX, e.clientY]; p.inp.ax = p.inp.az = 0; } } };
      b.addEventListener('pointermove', e => { const p = this.who; if (!b._o || !p) return; const f = this.flip ? -1 : 1; p.inp.ax = clamp((e.clientX - b._o[0]) / 44, -1, 1) * f; p.inp.az = clamp((e.clientY - b._o[1]) / 44, -1, 1) * f; });
      const upb = () => { if (b._o) { b._o = null; const p = this.who; if (p) setTimeout(() => { if (!b._o) p.inp.ax = p.inp.az = undefined; }, 700); } b.classList.remove('on'); const m = Input.m; if (t === 'run') this.run = false; else if (m) this.who && this.who.release(t); }; this.ups.set(b, upb); b.addEventListener('pointerdown', e => { b._f = e.pointerType !== 'mouse'; down(e); }); b.addEventListener('pointerup', upb); b.addEventListener('pointercancel', upb);
    });
  }
  /* iPhone иногда не присылает pointerup. Список пальцев на экране надёжнее: если на джойстике или кнопке пальца нет, отпускаем */
  check(T) { const has = q => { for (const t of T) if (q.contains(t.target)) return true; return false; }; if (this.id !== null && this.fin && !has(this.el.querySelector('.zone'))) this.up({ pointerId: this.id }); this.ups.forEach((f, b) => { if (b._f && b.classList.contains('on') && !has(b)) f(); }); }
  /* Поворот экрана или уход со страницы: ни одна кнопка не должна «залипнуть» */
  free() { this.id = null; this.x = this.y = 0; this.run = false; this.joy.classList.remove('on'); this.joy.firstChild.style.transform = ''; this.joy.style.left = this.joy.style.top = ''; this.el.querySelectorAll('button.on').forEach(b => { b.classList.remove('on'); b._o = null; }); const p = this.who; if (p) { p.inp.x = p.inp.z = 0; p.inp.ax = p.inp.az = undefined; if (p.arm && p.arm.held) p.release(); } this.apply(); }
  get coop() { const m = Input.m; return !!(m && m.dbl && m.h2 === 2); }
  get flip() { return this.idx === 1 && !this.coop; }
  get who() { const m = Input.m; return m && m.pl[this.idx ? m.h2 : 0]; }
  /* Своя раскладка игрока: доли экрана, отдельно для вертикального и горизонтального положения */
  static get key() { return innerWidth < innerHeight ? 'por' : 'lan'; }
  item(t) { return t === 'joy' ? this.joy : this.el.querySelector(`[data-b="${t}"]`); }
  apply() {
    if (this.idx) return; const P = this.coop ? {} : save.set.pos[Pad.key] || {}, z = this.el.querySelector('.zone');
    for (const t of Pad.ITEMS) {
      const b = this.item(t), q = P[t], S = b.style;
      if (t === 'joy') {
        if (q) { const left = q.x < .5, top = Math.min(innerHeight * .42, q.y * innerHeight - 100); z.style.cssText = `position:fixed;left:${left ? 0 : '54%'};right:auto;top:${top}px;bottom:0;height:auto;width:46%`; S.left = q.x * innerWidth - (left ? 0 : innerWidth * .54) + 'px'; S.top = q.y * innerHeight - top + 'px'; S.scale = q.s; } else { z.style.cssText = ''; S.left = S.top = S.scale = ''; }
        continue;
      }
      if (q) { S.position = 'fixed'; S.left = q.x * innerWidth + 'px'; S.top = q.y * innerHeight + 'px'; S.right = S.bottom = 'auto'; S.translate = '-50% -50%'; S.scale = q.s; } else S.position = S.left = S.top = S.right = S.bottom = S.translate = S.scale = '';
    }
  }
  grab(e, t) {
    const b = this.item(t), r = b.getBoundingClientRect(), P = save.set.pos[Pad.key] = save.set.pos[Pad.key] || {}, cur = P[t] || { s: 1 }, ox = e.clientX - (r.left + r.width / 2), oy = e.clientY - (r.top + r.height / 2); if (t === 'joy' && Math.hypot(ox, oy) > r.width * .75) return; UI.editPick(t);
    const mv = q => { if (q.pointerId !== e.pointerId) return; const hw = r.width / 2 / innerWidth, hh = r.height / 2 / innerHeight; P[t] = { x: clamp((q.clientX - ox) / innerWidth, hw + .01, .99 - hw), y: clamp((q.clientY - oy) / innerHeight, hh + .12, .99 - hh), s: cur.s }; this.apply(); };
    const up = q => { if (q.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); persist(); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
}

/* ============================ 11. ИНТЕРФЕЙС ============================ */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = c => '#' + c.toString(16).padStart(6, '0');
const keyLabel = c => ({ Space: 'Пробел', ShiftLeft: 'Shift', ShiftRight: 'Правый Shift', Enter: 'Enter', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Slash: '/', Period: '.', Comma: ',', ControlLeft: 'Ctrl', AltLeft: 'Alt', Tab: 'Tab' }[c] || c.replace(/^(Key|Digit)/, ''));
const plural = (n, a, b, c) => { const t = n % 100, o = n % 10; return t > 10 && t < 20 ? c : o === 1 ? a : o > 1 && o < 5 ? b : c; };
const btn = (act, label, cls = '', arg = '', at = '') => `<button ${at} class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const face = (c, k = '') => { if (c.pic) return `<img class="face ${k}" src="${c.pic}" alt="">`; const F = People.d.faces && People.d.faces.faces; return F && F[c.hd] ? `<img class="face ${k}" src="${F[c.hd]}" alt="">` : ''; };
const shot = (id, k = '') => { const F = People.d.courts && People.d.courts.courts, c = courtById(id); return F ? `<img class="cshot ${k}" src="${F[id]}" alt="">` : `<i class="mini" style="--in:${c.in};--out:${c.out}"></i>`; };
const seg = (act, items, cur) => `<div class="seg" role="group">${items.map(([v, n]) => `<button data-act="${act}" data-arg="${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${n}</button>`).join('')}</div>`;
const head = (t, back = 'menu', extra = '') => `<header class="top"><button class="back" data-act="back" data-arg="${back}" aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button><h2>${t}</h2>${extra}</header>`;
const statBars = (c, up = {}) => Object.keys(STAT_NAMES).map(k => { const v = c[k], u = Math.min((up[k] || 0) * .5, 10.5 - v); return `<div class="stat"><span>${STAT_NAMES[k]}</span><b><i style="width:${v * 9.4}%"></i>${u > 0 ? `<i class="u" style="width:${u * 9.4}%"></i>` : ''}</b><em>${v + (u > 0 ? u : 0)}</em></div>`; }).join('');
const unlockedChar = id => id === 'mine' ? !!save.mine : ADM.on || save.chars.includes(id), unlockedCourt = id => ADM.on || save.courts.includes(id);

const PREV = ['pick', 'creator', 'menu', 'item', 'locker']; // экраны, где стоит живой теннисист
const UI = {
  cur: '', ctx: {}, rebind: null,
  init() {
    const click = e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || performance.now() < (this.mute || 0)) return; Snd.init(); const a = b.dataset.act; if (a === 'back') Snd.back(); else Snd.click(); this.on(a, b.dataset.arg); };
    $('#emoList').innerHTML = EMOTES.map((t, i) => `<button data-act="say" data-arg="${i}">${t}</button>`).join('');
    $('#screen').addEventListener('pointerup', e => { if (!Pad.edit) return; const b = e.target.closest('[data-act]'); if (!b) return; e.preventDefault(); this.on(b.dataset.act, b.dataset.arg); this.mute = performance.now() + 400; });
    $('#screen').addEventListener('click', click); $('#hud').addEventListener('click', click); for (const q of ['#rep', '#spec', '#show', '#netmsg', '#reward']) $(q).addEventListener('click', click); $('#screen').addEventListener('input', newInput); $('#screen').addEventListener('change', newInput);
    $('#screen').addEventListener('input', e => { const k = e.target.dataset.set; if (e.target.id === 'pname') { save.name = e.target.value.replace(/[<>]/g, '').slice(0, 16); persist(); return; } if (e.target.id === 'esize') { this.editSize(+e.target.value); return; } if (!k) return; save.set[k] = +e.target.value; const o = e.target.parentNode.querySelector('output'); if (o) o.textContent = Math.round(e.target.value * 100) + '%'; Snd.volumes(); persist(); if (k === 'tsize') Input.layout(); });
  },
  show(name, html, cls = '') { if (Pad.edit && name !== 'edit') this.editOff(); this.cur = name; const s = $('#screen'); s.className = 'scr-' + name + ' ' + cls; const same = this.lastS === name; this.lastS = name; s.innerHTML = html; s.hidden = false; if (!same) s.classList.add('enter'); s.scrollTop = 0; s.querySelectorAll('.lkg .seg .on').forEach(e => { const q = e.parentElement; if (q.scrollWidth > q.clientWidth) q.scrollLeft = e.offsetLeft - q.offsetLeft - 40; }); $('#hud').hidden = !(App.match && App.match.mode !== 'demo' && (name === 'pause' || name === 'confirm')); App.preview(PREV.includes(name)); Input.layout(); },
  hide() { if (Pad.edit) this.editOff(); this.cur = ''; $('#screen').hidden = true; $('#screen').innerHTML = ''; $('#hud').hidden = false; App.preview(false); Input.layout(); document.activeElement && document.activeElement.blur && document.activeElement.blur(); },
  go(n, a) { this[n] ? this[n](a) : this.menu(); },
  /* --- экраны --- */
  title() { App.demo(); this.show('title', `<div class="logo"><span>TENNIS</span><strong>CHAMPIONS</strong><em>3D</em></div><button class="press" data-act="go" data-arg="menu">Нажмите, чтобы начать</button>`); },
  menu() {
    App.demo(); const n = save.wins + save.losses;
    this.show('menu', `<nav class="mainmenu"><div class="logo small"><span>TENNIS</span><strong>CHAMPIONS</strong><em>3D</em></div>
      ${btn('go', 'ИГРАТЬ', 'big main', 'play')}${btn('go', 'КАРЬЕРА', 'big', 'career')}${btn('go', 'ТУРНИРЫ', 'big', 'tours')}${btn('go', 'ТРЕНИРОВКА', 'big', 'training')}${btn('go', 'НАСТРОЙКИ', 'big', 'settings')}${btn('go', 'ВЫХОД В МЕНЮ', 'big quiet', 'title')}
      <div class="foot">${btn('go', 'Как играть', 'link', 'help')}<span>${n ? `Побед ${save.wins} · поражений ${save.losses}` : 'Первый матч ещё впереди'}</span></div></nav>`);
  },
  play() { const i = duelOf(save.cups), nx = DUEL[i + 1], c = courtById(DUEL[i].court); this.show('play', head('Играть') + `<button class="duelcard" data-act="duel"><b>Дуэль</b><span>До 7 очков, пара минут. Сначала ищем живого соперника, через 50 секунд выйдет бот вашей силы. Победа приносит кубки, с ними открываются новые арены.</span><em><i>${save.cups}</i> ${plural(save.cups, 'кубок', 'кубка', 'кубков')}</em><small>Арена ${i + 1}: ${c.n}${nx ? ` · до следующей ${nx.at - save.cups}` : ''}${save.streak > 1 ? ` · побед подряд: ${save.streak}` : ''}</small></button><div class="cards three plays"><button class="card c-game" data-act="onegame"><b>Один гейм</b><span>Счёт 15, 30, 40. Сначала ищем живого соперника, а если никого нет, играет бот.</span></button><button class="card c-quick" data-act="flow" data-arg="quick"><b>Быстрый матч</b><span>Выберите корт и длину матча. Если живой соперник не найдётся, сыграет выбранный бот.</span></button><button class="card c-bots" data-act="go" data-arg="bots"><b>Боты</b><span>Семь соперников: от супер слабого до легенды. Победите всех по порядку или выберите любого.</span></button><button class="card c-two" data-act="flow" data-arg="two"><b>Два игрока</b><span>На одном устройстве: две половины клавиатуры или две сенсорные панели с разных краёв экрана.</span></button><button class="card c-net" data-act="go" data-arg="net"><b>По сети</b><span>Позовите по ссылке до трёх друзей: один на один, вместе против ботов или пара на пару.</span></button><button class="card c-dbl" data-act="go" data-arg="dbl"><b>Пары</b><span>Два на два на этом устройстве: с напарником-компьютером или вдвоём.</span></button><button class="card c-own" data-act="go" data-arg="cmain"><b>Свой матч</b><span>Любые сеты, правила, погода и участники.</span></button><button class="card c-spec" data-act="go" data-arg="watch"><b>Смотреть</b><span>Матч компьютерных теннисистов: семь камер, счёт и статистика.</span></button></div>`); },
  training() { const r = save.records, c = (k, n, d, s) => `<button class="card" data-act="train" data-arg="${k}"><b>${n}</b><span>${d}</span><small>Рекорд: ${r[k] || 0} ${s}</small></button>`; this.show('training', head('Тренировка', 'menu', btn('pickme', 'Теннисист: ' + esc(charById(save.me.char).short), 'chip', 'training')) + `<div class="cards three">${c('serve', 'Подача', '12 подач по мишеням. Узкая жёлтая у центра, красная у боковой линии. Попадание — 3 очка, в центр — 5.', 'очк.')}${c('machine', 'Удары', '20 мячей от тренажёра, каждый следующий быстрее. Направляйте удары в мишени.', 'очк.')}${c('rally', 'Розыгрыш', 'Тренер начинает под удар и постепенно усложняет. Держите серию без ошибок, есть три попытки.', 'ударов')}</div>`); },
  /* выбор теннисиста */
  pick(c) {
    if (c) this.ctx = c; c = this.ctx; const who = c.who || save.me; if (!charById(who.char)) who.char = 'leo'; const ch = charById(who.char), ok = unlockedChar(ch.id); App.setPreview(ch, who.kit, who.racket, who.band);
    const list = (save.mine ? [mineChar()] : []).concat(CHARS).map(x => `<button data-act="char" data-arg="${x.id}" class="${x.id === ch.id ? 'on' : ''} ${unlockedChar(x.id) ? '' : 'lock'}" aria-label="${esc(x.name)}">${face(x)}${esc(x.short)}</button>`).join('');
    this.show('pick', head(c.title || 'Выбор теннисиста', c.back || 'menu') + `<div class="pickname"><h3>${esc(ch.name)}</h3><p>${ch.cc} · ${ch.style}</p></div><div class="panel pickpanel"><div class="chars">${list}</div>${statBars(ch, c.up && who === save.me ? save.up : {})}
      <div class="row"><span>Форма</span><div class="sw">${KITS.map((k, i) => k.mine && !save.mine ? '' : `<button data-act="kit" data-arg="${i}" ${Meta.has('kits', i) ? '' : 'disabled'} class="${who.kit === i ? 'on' : ''} ${Meta.has('kits', i) ? '' : 'lock'}" aria-label="${k.n}" title="${k.n}" style="background:linear-gradient(135deg,${hex(k.shirt)} 58%,${hex(k.acc)} 58% 72%,${hex(k.shorts)} 72%)"></button>`).join('')}</div></div>
      <div class="row"><span>Ракетка</span><div class="sw">${RACKETS.map((k, i) => `<button data-act="racket" data-arg="${i}" ${Meta.has('rackets', i) ? `title="${k.n}"` : `disabled title="${k.gold ? 'Награда за прохождение карьеры' : 'Продаётся в магазине'}"`} class="${who.racket === i ? 'on' : ''} ${Meta.has('rackets', i) ? '' : 'lock'}" aria-label="${k.n}" style="background:${hex(k.c)}"></button>`).join('')}</div></div>
      ${ok ? btn('pickok', 'ВЫБРАТЬ', 'main wide') : `<p class="locked">Откроется в карьере: победите соперника «${esc(ch.name)}», этап «${CAREER[ch.tier].n}».</p>`}</div>`);
  },
  options(f) {
    if (f) this.flowKind = f; const two = this.flowKind === 'two', L = save.last; if (L.opp === save.me.char) L.opp = CHARS.find(c => c.id !== save.me.char).id;
    this.show('options', head(two ? 'Матч на двоих' : 'Быстрый матч', two ? 'pick2' : 'pick1') + `<div class="opt"><h4>Корт</h4><div class="courts">${COURTS.map(c => { const u = unlockedCourt(c.id); return `<button data-act="court" data-arg="${c.id}" ${u ? '' : 'disabled'} class="${L.court === c.id ? 'on' : ''}">${shot(c.id)}<b>${c.n}</b><span>${u ? c.sub : `Откроется после этапа «${CAREER[c.tier].n}»`}</span></button>`; }).join('')}</div>
      ${two ? '' : `<h4>Соперник</h4><div class="seg wrap">${CHARS.filter(c => c.id !== save.me.char).map(c => `<button data-act="opp" data-arg="${c.id}" class="${L.opp === c.id ? 'on' : ''}">${face(c, 'mid')}${esc(c.short)}<small>${c.style}</small></button>`).join('')}</div><h4>Сила бота</h4>${seg('lv', LEVELS, nearLv(L.lv)).replace('"seg"', '"seg wrap"')}`}
      <h4>Продолжительность</h4><div class="seg wrap">${[FORMATS[5], ...FORMATS.slice(0, 5)].map(m => `<button data-act="fmt" data-arg="${m.id}" class="${L.fmt === m.id ? 'on' : ''}">${m.n}<small>${m.sub}</small></button>`).join('')}</div></div><footer class="go">${btn('start', 'НА КОРТ', 'main wide')}</footer>`);
  },
  /* Лестница ботов */
  bots() {
    App.demo(); const B = save.bots, nx = BOTS.findIndex((b, i) => !(B[i] && B[i].w)), L = save.last, n = BOTS.filter((b, i) => B[i] && B[i].w).length;
    this.show('bots', head('Боты', 'play', btn('pickme', 'Теннисист: ' + esc(charById(save.me.char).short), 'chip', 'bots')) + `<p class="botsum">${n === BOTS.length ? 'Все боты побеждены. Вы сильнее легенды!' : `Побеждено: ${n} из ${BOTS.length}. Можно играть с любым, начиная с самого слабого.`}</p><ol class="bots">${BOTS.map((b, i) => { const r = B[i] || { w: 0, l: 0 }, c = App.botChar(i); return `<li><button data-act="bot" data-arg="${i}" class="${r.w ? 'won' : i === nx ? 'next' : ''}"><em>${i + 1}</em>${face(c, 'mid')}<span><b>${b.n}</b><small>${b.d}</small><i class="pw" aria-hidden="true">${BOTS.map((_, k) => `<u class="${k <= i ? 'on' : ''}"></u>`).join('')}</i></span><strong>${r.w ? 'Побеждён' : i === nx ? 'Играть' : ''}${r.w || r.l ? `<small>${r.w} : ${r.l}</small>` : ''}</strong></button></li>`; }).join('')}</ol><div class="opt"><h4>Длина матча</h4><div class="seg wrap">${[FORMATS[5], ...FORMATS.slice(0, 4)].map(m => `<button data-act="bfmt" data-arg="${m.id}" class="${L.fmt === m.id ? 'on' : ''}">${m.n}<small>${m.sub}</small></button>`).join('')}</div></div>`);
  },
  career() {
    App.demo(); const C = save.career, done = C.tier >= CAREER.length, stage = i => { const s = CAREER[i], st = i < C.tier ? 'done' : i === C.tier ? 'now' : 'next'; return `<li class="${st}"><h4>${s.n}<small>${courtById(s.court).n}</small></h4><ol>${s.foes.map((f, k) => `<li class="${i < C.tier || (i === C.tier && k < C.foe) ? 'won' : i === C.tier && k === C.foe ? 'cur' : ''}">${esc(f.short)}</li>`).join('')}</ol><p>Награда: ${s.reward}</p></li>`; };
    const s = CAREER[C.tier], f = s && s.foes[C.foe];
    this.show('career', head('Карьера', 'menu', btn('pickme', 'Теннисист: ' + esc(charById(save.me.char).short), 'chip', 'career')) + `<div class="split"><div class="panel next">${done ? `<h3>Вы — чемпион мира</h3><p>Все соперники пройдены. Защищайте титул в турнирах или пройдите путь ещё раз: игроки, корты и навыки сохранятся.</p>${btn('newcareer', 'Начать карьеру заново', 'main wide')}` : `<p class="lbl">Следующий матч · ${s.n}</p><h3>${esc(f.name)}</h3><p>${f.cc} · ${f.style}</p>${statBars(f)}<p>${courtById(s.court).n}. Короткий сет до 3 геймов.</p>${btn('careerplay', 'ИГРАТЬ МАТЧ', 'main wide')}`}</div>
      <div class="panel skills"><h3>Навыки <em>${save.points}</em></h3><p>Очки дают победы в карьере и турнирах. Прибавка действует во всех матчах против компьютера.</p>${Object.keys(STAT_NAMES).map(k => `<div class="skill"><span>${STAT_NAMES[k]}</span><b>${Array.from({ length: 6 }, (_, i) => `<i class="${i < save.up[k] ? 'on' : ''}"></i>`).join('')}</b><button data-act="up" data-arg="${k}" ${save.points && save.up[k] < 6 ? '' : 'disabled'} aria-label="Улучшить: ${STAT_NAMES[k]}">+</button></div>`).join('')}</div></div><ul class="ladder">${CAREER.map((_, i) => stage(i)).join('')}</ul>`);
  },
  tours() {
    App.demo(); const cur = save.tour; this.show('tours', head('Турниры', 'menu', btn('pickme', 'Теннисист: ' + esc(charById(save.me.char).short), 'chip', 'tours')) + (cur ? `<div class="resume"><span>Идёт турнир «${TOURS.find(t => t.id === cur.id).n}»: ${ROUNDS[cur.round]}</span>${btn('go', 'Продолжить', 'main', 'bracket')}</div>` : '') + `<div class="cards four">${TOURS.map(t => { const r = save.tours[t.id] || {}, u = t.tier === undefined || save.career.max > t.tier || save.career.tier > t.tier, c = courtById(t.court); return `<button class="card tour" data-act="tourstart" data-arg="${t.id}" ${u ? '' : 'disabled'}>${shot(c.id)}<b>${t.n}</b><span>${u ? `${c.n}. Три матча до титула.` : `Откроется после этапа карьеры «${CAREER[t.tier].n}»`}</span><small>${r.won ? `Титулов: ${r.won}` : r.best !== undefined ? `Лучший результат: ${ROUNDS[r.best].toLowerCase()}` : 'Ещё не сыгран'}</small></button>`; }).join('')}</div><div class="opt"><h4>Матчи турнира</h4>${seg('tfmt', FORMATS.slice(0, 4).map(f => [f.id, f.n]), save.tfmt || 'short')}</div>`);
  },
  bracket() {
    App.demo(); const t = save.tour; if (!t) return this.tours(); const D = TOURS.find(x => x.id === t.id), nm = i => i === undefined ? '—' : i === 0 ? esc(charById(save.me.char).short) : esc(t.field[i].short);
    const cols = [0, 1, 2].map(r => { const a = t.rounds[r] || [], n = 4 >> r; return `<div class="col"><h4>${ROUNDS[r]}</h4>${Array.from({ length: n }, (_, i) => { const p = a[i * 2], q = a[i * 2 + 1], nx = t.rounds[r + 1], w = nx && nx[i]; const c = x => (x === 0 ? 'me ' : '') + (w === undefined || x === undefined ? '' : x === w ? 'w' : 'l'); return `<div class="tie"><span class="${c(p)}">${nm(p)}</span><span class="${c(q)}">${nm(q)}</span></div>`; }).join('')}</div>`; }).join('');
    const foe = t.field[t.rounds[t.round][1]]; this.show('bracket', head(D.n, 'tours') + `<div class="brk">${cols}</div><footer class="go"><p>${ROUNDS[t.round]}: ${esc(foe.name)}, ${foe.style.toLowerCase()}</p>${btn('tourplay', 'ИГРАТЬ МАТЧ', 'main wide')}${btn('tourquit', 'Сняться с турнира', 'link')}</footer>`);
  },
  settings(a) {
    const s = save.set, back = App.match && App.match.mode !== 'demo' ? 'pause' : 'menu', sl = (k, n, min = 0, max = 1) => `<label class="row"><span>${n}</span><input id="s-${k}" type="range" min="${min}" max="${max}" step=".05" value="${s[k]}" data-set="${k}"><output>${Math.round(s[k] * 100)}%</output></label>`, r = (n, h) => `<div class="row"><span>${n}</span>${h}</div>`; const top = this.cur === 'settings' ? $('#screen').scrollTop : 0;
    const MB = [['top', 'Топспин'], ['slice', 'Резаный'], ['lob', 'Свеча'], ['drop', 'Укор.']]; this.show('settings', head('Настройки', back) + `<div class="sets"><section class="panel"><h3>Звук</h3>${sl('vol', 'Общая громкость')}${sl('sfx', 'Эффекты и трибуны')}${sl('voice', 'Голос судьи')}${r('Судья', seg('set:umpire', [[1, 'Говорит'], [0, 'Молчит']], s.umpire))}${r('Комментатор', seg('set:comm', [['voice', 'Голос и текст'], ['text', 'Только текст'], ['off', 'Выключен']], s.comm))}${sl('cvol', 'Голос комментатора')}${r('Теннисисты', seg('set:talk', [['voice', 'Говорят и шутят'], ['text', 'Только текст'], ['off', 'Молчат']], s.talk))}${sl('tvol', 'Голоса теннисистов')}${sl('mus', 'Музыка')}${r('Музыка в меню', seg('set:music', [[1, 'Включена'], [0, 'Выключена']], s.music))}</section>
      <section class="panel"><h3>Игра</h3>${r('Управление', seg('set:ctl', [['auto', 'Джойстик или клавиатура'], ['swipe', 'Свайпы']], s.ctl === 'swipe' ? 'swipe' : 'auto'))}${r('Камера', seg('set:cam', CAMS, s.cam))}${r('Повтор красивых розыгрышей', seg('set:rep', [['auto', 'Сам'], ['off', 'По кнопке']], s.rep))}${r('Помощь в движении', seg('set:assist', [['off', 'Нет'], ['help', 'Подстройка'], ['auto', 'Автобег']], s.assist))}${r('Отдача удара и крупные планы', seg('set:feel', [[1, 'Есть'], [0, 'Нет']], s.feel))}${r('Подсказки на корте', seg('set:marker', [[1, 'Показывать'], [0, 'Скрыть']], s.marker))}${r('Видеоповтор спорных мячей', seg('set:hawk', [['auto', 'Сам'], ['btn', 'По кнопке']], s.hawk))}${r('Представления перед матчем', seg('set:intro', [['all', 'Все'], ['big', 'Важные матчи'], ['off', 'Нет']], s.intro))}${r('Погода', seg('set:wx', [['auto', 'Меняется'], ['sun', 'Всегда солнце']], s.wx))}${btn('fullscreen', 'Во весь экран', 'ghost')}</section>
      <section class="panel"><h3>Графика</h3>${r('Качество', seg('set:quality', [['auto', 'Авто'], ['low', 'Низкая'], ['medium', 'Средняя'], ['high', 'Высокая'], ['ultra', 'Ультра']], s.quality))}<p>${s.quality === 'auto' ? `Игра выбрала: ${Q_NAMES[Gfx.name].toLowerCase()}. ` : ''}${Gfx.fps ? `Сейчас ${Gfx.fps} кадров в секунду, разрешение ${Math.round(W3.res * 100)}%.` : ''}</p>${r('Экономия батареи', seg('set:eco', [[0, 'Нет'], [1, 'Да, 30 кадров']], s.eco))}${r('Разрешение под скорость', seg('set:dres', [[1, 'Подстраивать'], [0, 'Полное']], s.dres))}${r('Тени', seg('set:gshadow', Q_OPT.gshadow, s.gshadow))}${r('Зрители', seg('set:gcrowd', Q_OPT.gcrowd, s.gcrowd))}${r('Текстуры', seg('set:gtex', Q_OPT.gtex, s.gtex))}${r('Эффекты', seg('set:gfx', Q_OPT.gfx, s.gfx))}${r('Время суток', seg('set:tod', [['auto', 'Меняется'], ['day', 'День'], ['eve', 'Вечер']], s.tod))}${r('Счётчик кадров', seg('set:fps', [[0, 'Скрыть'], [1, 'Показать']], s.fps))}</section>
      <section class="panel"><h3>Удобство</h3>${r('Размер текста', seg('set:txt', [[1, 'Обычный'], [1.15, 'Крупный'], [1.3, 'Очень крупный']], s.txt))}${r('Контраст', seg('set:contrast', [[0, 'Обычный'], [1, 'Высокий']], s.contrast))}${r('Движение на экране', seg('set:motion', [['auto', 'Как в системе'], ['full', 'Полное'], ['less', 'Меньше']], s.motion))}</section>
      <section class="panel"><h3>Клавиатура и мышь</h3>${r('Направление удара', seg('set:aim', [['auto', 'Мышь'], ['keys', 'Клавиши движения']], s.aim))}<div class="keys">${Object.keys(KEY_NAMES).map(k => `<div><span>${KEY_NAMES[k]}</span><button data-act="rebind" data-arg="${k}">${this.rebind === k ? 'Нажмите клавишу…' : keyLabel(s.keys[k])}</button></div>`).join('')}</div>${r('Правая кнопка мыши', seg('set:m3', MB, s.m3))}${r('Средняя кнопка', seg('set:m2', MB, s.m2))}${sl('msens', 'Чувствительность прицела', .5, 1.6)}<h4>Второй игрок</h4><div class="keys">${Object.keys(KEY_NAMES).map(k => `<div><span>${KEY_NAMES[k]}</span><button data-act="rebind2" data-arg="${k}">${this.rebind === '2:' + k ? 'Нажмите клавишу…' : keyLabel(s.keys2[k])}</button></div>`).join('')}</div>${btn('resetkeys', 'Вернуть клавиши по умолчанию', 'ghost')}</section>
      <section class="panel"><h3>Сенсорный экран</h3>${btn('go', 'Настроить расположение кнопок', 'wide', 'edit')}${r('Кнопки на экране', seg('set:touch', [['auto', 'Авто'], ['on', 'Всегда'], ['off', 'Нет']], s.touch))}${sl('tsize', 'Размер кнопок', .75, 1.3)}${sl('jsens', 'Чувствительность джойстика', .5, 1.6)}${r('Одной рукой', seg('one', [[0, 'Нет'], [1, 'Правой'], [2, 'Левой']], s.one))}${s.one ? '<p>Теннисист бегает сам. Нажмите кнопку удара и потяните палец в ту сторону, куда бить.</p>' : ''}${r('Джойстик', seg('set:lefty', [[0, 'Слева'], [1, 'Справа']], s.lefty))}</section>
      <section class="panel"><h3>Прогресс</h3><p>Побед: ${save.wins}, поражений: ${save.losses}. Эйсов: ${save.aces}. Самый быстрый удар: ${save.maxSpeed} км/ч. Самый длинный розыгрыш: ${save.bestRally}.</p>${a === 'ask' ? `<p><b>Удалить весь прогресс? Вернуть его нельзя.</b></p><div class="pair">${btn('wipe', 'Удалить', 'danger')}${btn('go', 'Отмена', 'ghost', 'settings')}</div>` : btn('go2', 'Сбросить прогресс', 'ghost', 'settings:ask')}</section></div>`); $('#screen').scrollTop = top;
  },
  help(back) {
    const k = save.set.keys, K = c => `<kbd>${keyLabel(c)}</kbd>`; const inM = App.match && App.match.mode !== 'demo', t = Input.touchSeen || Input.touchOn;
    this.show('help', head('Как играть', inM ? 'pause' : 'menu') + `<div class="sets">${Input.swipes ? `<section class="panel"><h3>Свайпы</h3><p><b>Коснитесь корта</b> — теннисист побежит туда. <b>Проведите пальцем или мышью</b> к сетке — он ударит в эту сторону.</p><p>Длинный взмах бросает мяч дальше, быстрый — сильнее. Короткий даёт укороченный, длинный и медленный — свечу, взмах вниз — резаный. Проведите дугой, и мяч закрутится вбок.</p><p>Бейте, когда мяч уже подлетает: слишком ранний или поздний взмах теряет точность.</p></section>` : ''}<section class="panel"><h3>${Input.swipes ? 'Удар кнопкой или клавишей' : 'Удар'}</h3><p>Белое кольцо на корте показывает, где встретить мяч. Встаньте в него и <b>заранее</b> нажмите удар: теннисист ударит сам, когда мяч долетит.</p><p>Чем дольше держите кнопку до контакта, тем сильнее удар и тем выше риск ошибки. Жёлтое кольцо за сеткой — ваш прицел.</p><p>В розыгрыше <b>коридор по бокам корта — не аут</b>. Подача должна попасть в свой квадрат.</p></section>
      <section class="panel"><h3>Подача</h3><p>${Input.swipes ? 'Коснитесь экрана, чтобы подбросить мяч, и смахните к сетке. На клавиатуре: первое' : 'Первое'} нажатие подбрасывает, второе бьёт. Попадите в зелёную зону шкалы: подача будет быстрой и точной. Две ошибки подряд отдают очко.</p></section>
      ${t ? `<section class="panel"><h3>На телефоне</h3><p>Джойстик двигает игрока и задаёт направление: отклоните его влево или вправо в момент удара. «БЕГ» можно держать вместе с джойстиком. Подача — тоже «УДАР»: первое нажатие подбрасывает мяч, второе бьёт. «УКОР» — укороченный удар. Место и размер кнопок меняются в настройках: «Настроить расположение кнопок».</p></section>` : ''}
      <section class="panel"><h3>Клавиши</h3><p>${K(k.up)} ${K(k.left)} ${K(k.down)} ${K(k.right)} движение, ${K(k.run)} бег</p><p>${K(k.hit)} или левая кнопка мыши — удар</p><p>${K(k.serve)} подача, ${K(k.top)} топспин, ${K(k.slice)} резаный, ${K(k.lob)} свеча, ${K(k.drop)} укороченный</p><p>${K('Escape')} пауза</p></section>
      <section class="panel"><h3>Второй игрок</h3><p>${K('ArrowUp')} ${K('ArrowLeft')} ${K('ArrowDown')} ${K('ArrowRight')} движение, ${K('ShiftRight')} бег</p><p>${K('Enter')} удар, ${K('KeyL')} подача, ${K('Slash')} топспин, ${K('Period')} резаный, ${K('Comma')} свеча, ${K('KeyM')} укороченный</p></section>
      <section class="panel"><h3>Чистый удар</h3><p>Как в настоящем теннисе: заранее подойдите к мячу, остановитесь и замахнитесь. Нажмите удар, когда мяч уже летит к вам, а не в последний миг и не слишком рано. Тогда мяч ложится в центр струн, звучит плотно и летит точнее. Появится надпись «ЧИСТО!».</p><p>Несколько чистых ударов подряд — это «поток»: рука разогрета, удары чуть быстрее и надёжнее. Удар на бегу или с опозданием слабее, и слышно, что мяч задел обод.</p><h3>Виды ударов</h3><p><b>Топспин</b> безопаснее над сеткой и высоко отскакивает. <b>Резаный</b> летит низко и медленно; соперник бьёт с неудобной низкой точки. <b>Укороченный</b> падает сразу за сеткой: хорош, когда соперник далеко сзади. <b>Свеча</b> перебрасывает соперника у сетки.</p></section><section class="panel"><h3>Парная игра</h3><p>Подают все четверо по очереди, по гейму. Подачу принимает тот, в чей квадрат она летит. Белое кольцо горит, только когда мяч ваш: остальные отбивает напарник. Держитесь на своей половине.</p></section><section class="panel"><h3>Спорный мяч</h3><p>Если мяч упал у самой линии, игра покажет его замедленно: траекторию, след и сколько миллиметров до линии. На экране счёта есть кнопка «Проверить мяч».</p><p>Погода меняет только свет и небо. На полёт мяча она не влияет.</p></section><section class="panel"><h3>Повтор и магазин</h3><p>После розыгрыша на экране счёта нажмите «ПОВТОР», чтобы увидеть его с другой камеры. Камеру можно переключать.</p><p>За матчи, тренировки и достижения дают монеты. На них в магазине покупают форму, ракетки, напульсники и мячи.</p></section></div>${this.ctx.after ? `<footer class="go">${btn('helpok', 'ПОНЯТНО, НА КОРТ', 'main wide')}</footer>` : ''}`);
  },
  pause() { const m = App.match; m.paused = true; Input.pads.forEach(q => q.free()); Snd.hush(); this.show('pause', `<div class="panel modal"><h2>Пауза</h2>${btn('resume', 'ПРОДОЛЖИТЬ', 'main wide')}${m.o.two || m.o.spec ? '' : btn('camnext', 'Камера: ' + camName(), 'wide')}${btn('go', 'Как играть', 'wide', 'help')}${btn('go', 'Настройки', 'wide', 'settings')}${btn('go', 'ВЫХОД В МЕНЮ', 'wide', 'confirm')}</div>`); },
  confirm() { const m = App.match; this.show('confirm', `<div class="panel modal"><h2>Выйти в меню?</h2><p>${m.o.net ? 'Матч с другом прервётся. Комната останется.' : m.o.tag === 'tour' || m.o.tag === 'season' ? 'Матч придётся начать сначала, но место в турнире сохранится.' : m.o.spec ? 'Показ матча закончится.' : m.train ? 'Результат этой тренировки не сохранится.' : 'Матч прервётся, и его результат не запишется.'}</p>${btn('quit', 'ВЫЙТИ', 'main wide')}${btn('go', 'Остаться', 'wide', 'pause')}</div>`); },
  results(m, news) {
    m.news = news;    const P = m.pl, S = m.score, coop = m.dbl && m.h2 === 2, two = (m.o.two && !coop) || m.o.spec, w = S.winner, me = w === 0, dn = m.dbl ? m.pl.filter(p => p.team === w).map(p => p.ch.name).join(' и ') : P[w].ch.name, t = (n, f) => { const a = f(P[0]), b = f(P[1]), na = parseFloat(a), nb = parseFloat(b); return `<tr><td class="${na > nb ? 'hi' : ''}">${a}</td><th scope="row">${n}</th><td class="${nb > na ? 'hi' : ''}">${b}</td></tr>`; };
    this.show('results', `<div class="res ${two || me ? 'win' : 'lose'}"><div class="rface">${face(P[w].ch, 'huge')}${m.dbl ? face(P[w + 2].ch, 'huge') : ''}</div><p class="lbl">${two ? (m.dbl ? 'Победители матча' : 'Победитель матча') : me ? 'Победа' : 'Поражение'}</p><h1 class="${m.dbl ? 'long' : ''}">${esc(dn)}</h1><div class="sets-line">${(m.o.fmt.games > 1 ? S.sets : []).map(s => `<span><b class="${s[0] > s[1] ? 'w' : ''}">${s[0]}</b><b class="${s[1] > s[0] ? 'w' : ''}">${s[1]}</b></span>`).join('')}${m.o.fmt.games < 2 && S.lastTb ? `<span><b>${S.lastTb[0]}</b><b>${S.lastTb[1]}</b></span>` : ''}</div>${m.rw ? UI.rwPanel(m) : ''}${news.length ? `<ul class="news">${news.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}
      <table><thead><tr><th>${esc(m.names[0])}</th><td></td><th>${esc(m.names[1])}</th></tr></thead>${t('Выиграно очков', p => p.stats.pts)}${m.o.fmt.games > 1 ? t('Выиграно геймов', p => p.stats.games) : ''}${t('Эйсы', p => p.stats.aces)}${t('Двойные ошибки', p => p.stats.df)}${t('Первая подача в корте', p => (p.stats.fsTot ? Math.round(p.stats.fsIn / p.stats.fsTot * 100) : 0) + '%')}${t('Удары навылет', p => p.stats.win)}${t('Невынужденные ошибки', p => p.stats.ue)}${m.o.fmt.games > 1 ? t('Брейки', p => p.stats.bp) : ''}${t('Самая быстрая подача, км/ч', p => p.stats.srv)}${t('Самый быстрый удар, км/ч', p => p.stats.max)}${t('Пробежал, м', p => Math.round(p.stats.dist))}</table><p>Самый длинный розыгрыш: ${m.longest} уд.</p>
      <div class="pair stick">${m.rn > 30 ? btn('represult', 'ПОВТОР', '') : ''}${m.o.tag === 'duel' ? btn('duel', 'СЛЕДУЮЩИЙ СОПЕРНИК', 'main') : m.o.tag === 'career' ? btn('go', 'ПРОДОЛЖИТЬ', 'main', 'career') : m.o.tag === 'tour' ? btn('go', 'ПРОДОЛЖИТЬ', 'main', save.tour ? 'bracket' : 'tours') : m.o.tag === 'bot' ? (me && BOTS[m.o.bot + 1] ? btn('bot', 'СЛЕДУЮЩИЙ БОТ', 'main', m.o.bot + 1) + btn('rematch', 'РЕВАНШ', '') : btn('rematch', 'РЕВАНШ', 'main')) + btn('go', 'Все боты', '', 'bots') : m.o.net ? (Net.auto ? btn('findgo', 'НОВЫЙ СОПЕРНИК', 'main', Net.auto.key) + (Net.room && Net.foe ? btn('go', 'РЕВАНШ', '', 'room') : '') : btn('go', 'В КОМНАТУ', 'main', 'room')) : m.o.tag === 'surv' ? btn('surv', me ? 'СЛЕДУЮЩИЙ СОПЕРНИК' : 'НАЧАТЬ СНАЧАЛА', 'main') : m.o.tag === 'season' ? btn('go', 'ПРОДОЛЖИТЬ', 'main', Season.s.ev ? 'sevent' : 'season') : m.o.tag === 'event' ? btn('go', 'К СОБЫТИЮ', 'main', 'event') : btn('rematch', m.o.spec ? 'ЕЩЁ МАТЧ' : 'РЕВАНШ', 'main')}${m.o.tag === 'custom' ? btn('go', 'Изменить матч', '', 'custom') : ''}${m.o.tag === 'career' && !me ? btn('rematch', 'Переиграть', '') : ''}${btn('go', 'ВЫХОД В МЕНЮ', '', 'menu')}</div></div>`);
  },
  trainResults(m, val, rec) { const n = { serve: ['Подача', plural(val, 'очко', 'очка', 'очков')], machine: ['Удары', plural(val, 'очко', 'очка', 'очков')], rally: ['Розыгрыш', plural(val, 'удар', 'удара', 'ударов') + ' подряд'] }[m.mode]; this.show('results', `<div class="res win"><p class="lbl">Тренировка: ${n[0]}</p><h1>${val} ${n[1]}</h1><p>${rec ? 'Новый рекорд!' : `Ваш рекорд: ${save.records[m.mode]}`} · Монеты: +${m.cn || 0}</p><div class="pair">${btn('rematch', 'ЕЩЁ РАЗ', 'main')}${btn('go', 'Другое упражнение', '', 'training')}${btn('go', 'ВЫХОД В МЕНЮ', '', 'menu')}</div></div>`); },
  escape() { const m = Input.m; if (this.rebind) return; if (m && m.rep) { m.stopReplay(); return; } if (m && m.sc) { m.sc.skip = true; return; } if (m && !this.cur) { Snd.click(); this.pause(); } else if (this.cur === 'pause') this.on('resume'); else { const b = $('#screen .back'); if (b) b.click(); else if (this.cur === 'confirm') this.pause(); } },
  finishRebind(code) { const K = save.set.keys, a = this.rebind; this.rebind = null; if (code !== 'Escape') { for (const k in K) if (K[k] === code) K[k] = K[a]; K[a] = code; persist(); } this.settings(); },
  /* --- действия --- */
  on(a, v) {
    const L = save.last;
    if (a.startsWith('set:')) { const k = a.slice(4); if (!(k in save.set)) return; save.set[k] = /^\d+(\.\d+)?$/.test(v) ? +v : v; persist(); Snd.volumes(); if (k === 'ctl') { Input.layout(); if (Input.m) this.hud(Input.m); } if (['quality', 'gshadow', 'gcrowd', 'gtex', 'gfx', 'eco', 'dres'].includes(k)) { if (k === 'quality') { save.set.gauto = null; Gfx.detect(W3.r.getContext()); } W3.res = 1; Gfx.apply(); } if (k === 'fps') Gfx.show(); if (['txt', 'contrast', 'motion'].includes(k)) App.look(); if (k === 'tod') { W3.setTod(App.todOf({})); W3.setCourt(W3.courtId); } return this.settings(); }
    switch (a) {
      case 'go': return this.go(v); case 'go2': return this.settings('ask');
      case 'back': if (v === 'pick1') return this.on('flow', this.flowKind); if (v === 'pick2') return this.pickP2(); return this.go(v);
      case 'flow': this.flowKind = v; return this.pick({ title: v === 'two' ? 'Игрок 1' : 'Ваш теннисист', back: 'play', up: v === 'quick', who: save.me, ok: () => v === 'two' ? this.pickP2() : this.options() });
      case 'pickme': return this.pick({ title: 'Ваш теннисист', back: v, up: 1, who: save.me, ok: () => this.go(v) });
      case 'char': { const w = this.ctx.who; w.char = v; w.kit = charById(v).kit; if (w === save.me) Rank.note(); return this.pick(); } case 'kit': this.ctx.who.kit = +v; return this.pick(); case 'racket': this.ctx.who.racket = +v; return this.pick();
      case 'pickok': Buddy.bye(); if (this.ctx.who === save.me) save.meOk = save.me.char; persist(); return this.ctx.ok();
      case 'court': L.court = v; persist(); return this.keep(() => this.options()); case 'opp': L.opp = v; persist(); return this.keep(() => this.options()); case 'lv': L.lv = +v; persist(); return this.keep(() => this.options());
      case 'bot': return App.bot(+v); case 'bfmt': L.fmt = v; persist(); return this.keep(() => this.bots());
      case 'fmt': L.fmt = v; persist(); return this.keep(() => this.options());
      case 'tfmt': save.tfmt = v; persist(); return this.keep(() => this.tours());
      case 'duel': return App.duel(); case 'emo': { const e = $('#emoList'); e.hidden = !e.hidden; return; } case 'say': $('#emoList').hidden = true; return this.emote(+v); case 'onegame': return App.quick(false, 'game'); case 'start': return App.quick(this.flowKind === 'two'); case 'train': return App.train(v); case 'careerplay': return App.career(); case 'newcareer': save.career = { tier: 0, foe: 0, max: CAREER.length }; persist(); return this.career();
      case 'up': if (save.points > 0 && save.up[v] < 6) { save.points--; save.up[v]++; persist(); } return this.keep(() => this.career());
      case 'tourstart': if (save.tour && save.tour.id === v) return this.bracket(); App.newTour(v); return this.bracket(); case 'tourplay': return App.tour(); case 'tourquit': App.tourOut(); return this.tours();
      case 'pause': $('#vs').hidden = true; return this.pause(); case 'resume': App.match.paused = false; return this.hide(); case 'quit': return this.menu(); case 'rematch': App.lastOpts.again = 1; return App.play(App.lastOpts); case 'helpok': { const f = this.ctx.after; this.ctx.after = null; return f(); }
      case 'rebind': this.rebind = v; return this.settings(); case 'resetkeys': save.set.keys = Object.assign({}, DEF_KEYS); persist(); return this.settings();
      case 'wipe': { const s = save.set; save = defaults(); save.set = s; save.ctlAuto = 1; save.riv = {}; this.mk = null; Rank.init(); Prog.init(); Store.last = 0; persist(); return this.settings(); }
      case 'represult': { const m = App.match; if (!m) return; this.hide(); if (!m.replay(() => this.results(m, m.news || []))) this.results(m, m.news || []); return; }
      case 'camnext': nextCam(); return this.pause(); case 'repcam': { const m = App.match; if (m && m.rep) { m.rep.cam = (m.rep.cam + 1) % REP_CAMS.length; m.rep.on = false; this.repBar(m); } return; } case 'repstop': if (App.match) App.match.stopReplay(); return;
      case 'tab': this.shopTab = v; return this.shop(); case 'buy': Meta.buy(v); return this.keep(() => this.shop()); case 'wear': Meta.wear(v); return this.keep(() => this.shop());
      case 'editreset': delete save.set.pos[Pad.key]; persist(); Input.pads[0].apply(); return; case 'editdone': return this.editDone();
      case 'fullscreen': try { const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } return;
    }
  },
  keep(f) { const t = $('#screen').scrollTop; f(); $('#screen').scrollTop = t; },
  pickP2() { save.p2 = save.p2 || { char: 'nika', kit: 3, racket: 1 }; this.pick({ title: 'Игрок 2', back: 'play', who: save.p2, ok: () => this.options() }); },
  /* --- HUD --- */
  /* Экран счёта после розыгрыша */
  card(m, d) {
    const e = $('#card'); if (!m) { e.className = ''; return; } $('#note').className = ''; const S = m.score, g = m.o.fmt.games, sets = S.sets, done = d.r.set ? sets[sets.length - 2] : sets[sets.length - 1], big = d.r.game ? done : [S.label(0), S.label(1)], c = d.r.game ? '' : S.call(m.names), pr = S.pressure();
    const lbl = d.r.set ? `Сет ${sets.length - 1} завершён` : d.r.game ? 'Счёт по геймам' : m.o.fmt.alt ? 'Один гейм' : S.tb ? (g ? 'Тай-брейк' : `До ${m.o.fmt.tbTo || 7} очков`) : `Сет ${sets.length} · геймы ${sets[sets.length - 1].join(':')}`;
    const side = i => `<div class="cp ${d.w === i ? 'w' : ''}">${face(m.pl[i].ch, 'scf')}<b>${esc(m.names[i])}</b>${d.quip && d.quip.p.team === i ? `<q>${esc(d.quip.t)}</q>` : ''}</div>`;
    if (d.wow) Comm.hush(); e.innerHTML = `${d.wow ? Wow.html(d.wow) : `<h2>${esc(d.head)}</h2>`}<div class="cs">${side(0)}<p><span class="${d.w === 0 ? 'w' : ''}">${big[0]}</span><i>:</i><span class="${d.w === 1 ? 'w' : ''}">${big[1]}</span></p>${side(1)}</div><h3>${lbl}</h3><h4>${pr ? `${pr.text}: ${esc(m.names[pr.who])}` : /Deuce|Advantage/.test(c) ? esc(c) : `Подаёт ${esc(m.names[S.server])}`}</h4>${m.rn > 30 ? `<div class="cb"><button data-rep>Смотреть повтор</button>${m.hk ? '<button data-rep="hawk">Проверить мяч</button>' : ''}</div>` : ''}`; e.className = 'on' + (d.wow ? ' haswow' : '');
  },
  /* реплики */
  emote(i) { this.bubble(0, i); const m = App.match; if (m && m.o.net) { Net.cmd('em', { i }); return; } if (m && !m.o.two && rnd() < .6) setTimeout(() => { if (App.match === m) this.bubble(1, i === 0 ? 0 : i === 5 ? 5 : pick([1, 2, 4])); }, 900 + rnd(900)); },
  bubble(w, i) { if (App.match && App.match.mode === 'demo') return; const e = $(w ? '#bubOp' : '#bubMe'); e.textContent = EMOTES[i]; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2200); },
  duelHud(m) {
    const S = m.score, g = m.o.fmt.games, set = S.sets[S.sets.length - 1], side = i => { const c = m.pl[i].ch, won = S.won[i]; return `<div class="dp ${i ? 'op' : 'me'} ${S.server === i && !S.over ? 'srv' : ''}">${face(c, 'big')}<div><b>${esc(m.names[i])}</b><small>${m.o.cups ? `${m.o.cups[i]} ${plural(m.o.cups[i], 'кубок', 'кубка', 'кубков')}` : i === 0 && save.name ? esc(save.name) : c.cc}${m.o.fmt.sets > 1 ? ` · сеты ${won}` : ''}</small></div></div>`; };
    return `<div class="duel">${side(0)}<div class="dm"><p><span>${S.over && S.lastTb ? S.lastTb[0] : S.over ? set[0] : S.label(0)}</span><i>:</i><span>${S.over && S.lastTb ? S.lastTb[1] : S.over ? set[1] : S.label(1)}</span></p><small>${m.o.fmt.alt ? 'Один гейм' : g ? `Сет ${Math.min(S.sets.length, m.o.fmt.sets * 2 - 1)} · геймы ${set[0]}:${set[1]}${S.tb ? ' · тай-брейк' : ''}` : `До ${m.o.fmt.tbTo || 7} очков`}</small></div>${side(1)}</div>`;
  },
  /* Представление соперников перед матчем */
  versus(m, f) {
    const e = $('#vs'), side = i => { const p = m.pl[i], k = KITS[p.kit]; return `<div class="vp ${i ? 'op' : 'me'}" style="--k:${hex(k.shirt)};--a:${hex(k.acc)}">${face(p.ch, 'giant')}<div><b>${esc(p.ch.name)}</b><small>${p.ch.cc} · ${p.ch.style}${m.o.cups ? ` · ${m.o.cups[i]} ${plural(m.o.cups[i], 'кубок', 'кубка', 'кубков')}` : ''}</small></div></div>`; };
    e.innerHTML = side(1) + `<div class="vm"><b>${esc(m.o.title || 'Матч')}</b><small>${m.surf.n} · ${m.o.fmt.n}</small></div>` + side(0); e.hidden = false; e.className = ''; m.paused = true; let done = false; const go = () => { if (done) return; done = true; clearTimeout(t); e.className = 'out'; setTimeout(() => { e.hidden = true; }, 350); if (App.match === m && !this.cur) m.paused = false; f && f(); }; const t = setTimeout(go, 2600); e.onclick = go;
  },
  hud(m) {
    const S = m.score, el = $('#score'); if (!m.train && !m.o.two && Input.phone) { el.innerHTML = this.duelHud(m); return; } if (m.o.drill) { const t = m.tr, D = m.D, L = m.lg || []; el.innerHTML = `<div class="tr"><b>${D.n}</b><span>${m.mode === 'rally' ? `серия ${t.streak} из ${D.max} · попыток ${Math.max(0, t.lives)}` : `${Math.min(L.length + 1, D.max)} из ${D.max} · баллы ${t.pts}`}</span></div>`; return; } if (m.train) { const t = m.tr, nm = { serve: 'Подача', machine: 'Удары', rally: 'Розыгрыш' }[m.mode]; el.innerHTML = `<div class="tr"><b>${nm}</b><span>${m.mode === 'rally' ? `серия ${t.streak} · лучшая ${t.best} · попыток ${Math.max(0, t.lives)}` : `${Math.min(t.n + 1, t.max)} из ${t.max} · очки ${t.pts}`}</span></div>`; return; }
    el.innerHTML = `<table>${[0, 1].map(i => `<tr class="${S.server === i && !S.over ? 'srv' : ''}"><td class="dot"></td><th scope="row">${esc(m.names[i])}</th>${m.o.fmt.games > 1 ? S.sets.map(s => `<td class="g">${s[i]}</td>`).join('') : ''}<td class="p">${S.over ? '' : S.label(i)}</td></tr>`).join('')}</table><p>${m.o.fmt.alt ? 'Один гейм' : m.o.fmt.games ? `Сет ${Math.min(S.sets.length, m.o.fmt.sets * 2 - 1)}` : `До ${m.o.fmt.tbTo || 7} очков`}${S.tb && m.o.fmt.games ? ' · тай-брейк' : ''} · ${m.surf.n}${m.w.courtId === 'arena' ? '' : ' · ' + m.w.wxName.toLowerCase()}</p>`; if (m.o.spec && !$('#sstat').hidden) this.specFill(m);
  },
  speed(k) { const e = $('#speed'); e.innerHTML = `<b>${k}</b> км/ч`; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); },
  note(h, s, c) { const e = $('#note'); if (!h) return; if (c === 'fast') { this.shot(h, ''); return; } e.innerHTML = `<b>${esc(h)}</b>${s ? `<span>${esc(s).replace(/ : /g, '\u00a0:\u00a0')}</span>` : ''}`; e.className = 'on ' + c; clearTimeout(this.nT); this.nT = setTimeout(() => { e.className = c; }, 2100); },
  shot(n, s) { const e = $('#shot'); e.innerHTML = `${esc(n)}${s ? ` <i>${esc(s)}</i>` : ''}`; e.className = 'on'; clearTimeout(this.sT); this.sT = setTimeout(() => { e.className = ''; }, 900); },
  serveHint(m) {
    const p = m.pl[m.srv], on = (m.state === 'ready') && p.human && !p.net, sw = m.swipeMode, e = $('#hint'), k = p.idx && p.idx === m.h2 ? save.set.keys2 : save.set.keys, tc = Input.touchOn; e.hidden = !on; $('#pads').classList.toggle('serve1', on && p.idx === 0); $('#pads').classList.toggle('serve2', on && p.idx > 0);
    if (on && sw) e.innerHTML = 'Коснитесь, чтобы подбросить мяч, и смахните к сетке'; else if (on) e.innerHTML = tc ? (m.o.two ? `Подаёт ${esc(p.ch.short)}: дважды «УДАР»` : '«УДАР» — подброс, ещё раз — подача') : `${m.o.two ? esc(p.ch.short) + ': ' : ''}<kbd>${keyLabel(k.hit)}</kbd> подброс, ещё раз — подача`;
  },
  tick(m) {
    const p = m.pl[0], q = m.o.two ? m.pl[m.h2] : null; const st = $('#stam i'); st.style.width = p.stam + '%'; st.className = p.stam < 25 ? 'low' : ''; if (q) { const s2 = $('#stam2 i'); s2.style.width = q.stam + '%'; s2.className = q.stam < 25 ? 'low' : ''; } if (m.state !== 'ready' && !$('#hint').hidden && !(m.swipeMode && save.swipes < 6 && m.state === 'rally')) $('#hint').hidden = true;
    if (m.swipeMode && save.swipes < 6 && m.state === 'rally' && m.ball.last === 1 && !p.arm && p.plan && !p.plan.none) { const e = $('#hint'); e.hidden = false; const l = p.plan.at - m.t; e.innerHTML = l < .55 ? '<b>Смахните к сетке!</b>' : 'Бегите в белое кольцо: коснитесь его'; }
    const g = $('#gauge'), tz = m.state === 'toss' && m.pl[m.srv].human; const c = m.state === 'rally' && !m.swipeMode ? (p.arm && p.human ? p.charge() : q && q.arm ? q.charge() : 0) : 0; g.className = tz ? 'on toss' : c > .02 ? 'on pow' : ''; if (tz) g.style.setProperty('--v', clamp(m.tossT / T_GAUGE) * 100 + '%'); else if (c > .02) g.style.setProperty('--v', c * 100 + '%');
  }
};

/* ============================ 12. ПРИЛОЖЕНИЕ И ГЛАВНЫЙ ЦИКЛ ============================ */
let W3 = null;
const App = {
  match: null, prev: null, prevOn: false, last: 0, slow: 0, menuA: 0,
  /* Ждёт загрузки нужных людей; длинное ожидание показывает полоску */
  async ready(chs, f) {
    const t = this.tk = (this.tk || 0) + 1, w = $('#wait'), L = [...new Set(chs.flatMap(c => People.files(c)))], n = L.length; let k = 0; this.busy = performance.now(); const draw = () => { w.innerHTML = `<span>Игроки выходят на корт…</span><i class="wb"><u style="width:${Math.round(k / n * 100)}%"></u></i><small>Загружено ${k} из ${n}</small>`; }; draw(); const tm = setTimeout(() => { if (t === this.tk) w.hidden = false; }, 120);
    try { await Promise.all(L.map(x => People.one(x).then(() => { k++; if (t === this.tk) draw(); }))); } catch (e) { console.error(e); clearTimeout(tm); if (t !== this.tk) return; this.busy = 0; w.hidden = true; Sys.set('load', navigator.onLine === false ? 'Нет интернета: игрок не загрузился.' : 'Не удалось загрузить игрока. Проверьте соединение.', [['Повторить', () => this.ready(chs, f)], ['Закрыть', null]]); return; }
    clearTimeout(tm); if (t !== this.tk) return; this.busy = 0; w.hidden = true; Sys.set('load', ''); f();
  },
  play(o) { this.lastOpts = o; if (!save.seenHelp) { save.seenHelp = 1; persist(); UI.ctx.after = () => this.play(o); UI.help(); return; } if (!o.players.every(p => People.files(p.ch).every(n => People.d[n] && People.d[n].G))) { this.ready(o.players.map(p => p.ch), () => this.play(o)); return; } this.setup(o); this.kill(true); W3.setBall(save.me.ball); W3.setTod(this.todOf(o)); W3.weather(o.wx || save.set.wx); this.match = new (o.net ? NetMatch : o.drill ? Drill : Match)(W3, o); if (!o.spec || 1) o.players.forEach(p => Talk.load(Talk.id(p.ch))); Snd.duck = true; Snd.volumes(); UI.hide(); $('#stam2').hidden = !o.two; $('#stam').hidden = false; $('#stam b').textContent = this.match.pl[0].ch.short; if (o.two) $('#stam2 b').textContent = this.match.pl[this.match.h2].ch.short; if (o.spec) $('#stam').hidden = true; $('#note').className = ''; $('#shot').className = ''; $('#speed').innerHTML = '<b>0</b> км/ч'; $('#hint').hidden = true; this.setOffset(0); $('#emoList').hidden = true; $('#bubMe').className = $('#bubOp').className = 'bub'; if (!o.two && !o.spec && !o.show && !o.net && !this.match.dbl && !this.match.train && Input.phone && !this.noIntro) UI.versus(this.match); UI.specBar(this.match); People.trim(); Gfx.reset(); },
  /* Вечер или день: выбор игрока, иначе примерно каждый третий матч вечером */
  todOf(o) { const t = o.tod || save.set.tod; return t === 'eve' || t === 'day' ? t : o.mode === undefined ? '' : o.net ? (Net.gid % 3 === 0 ? 'eve' : '') : rnd() < .34 ? 'eve' : ''; },
  /* Размер текста, контраст, движение */
  look() { const r = document.documentElement, s = save.set; r.style.setProperty('--tz', s.txt || 1); r.classList.toggle('hc', !!s.contrast); r.classList.toggle('calm', calmUI()); r.classList.toggle('big', (s.txt || 1) > 1.05); },
  /* Кто с кем встречается: личный счёт, место в рейтинге, нужна ли заставка */
  setup(o) {
    if (o.mode !== 'match') return; if (o.net) { o.show = null; o.info = []; return; } const P = o.players, one = P.length === 2 && !o.two && !o.spec, I = save.set.intro, big = o.show && o.show.kind !== 'rival'; if (!big) o.show = null; o.info = P.map((p, i) => { const n = one && i === 0 ? Rank.me() : Rank.of(p.ch.id) || (p.ch.id === save.me.char ? Rank.me() : 0); return n ? `№ ${n} в мире` : ''; }); o.rival = one ? Rivals.info(P[1].ch) : null;
    if (this.noIntro || I === 'off' && !(o.tag === 'custom')) { o.show = null; return; } if (!o.show && I === 'all' && o.rival && o.rival.n > 0 && !o.again) o.show = { kind: 'rival', title: o.rival.k, sub: '' };
  },
  /* Дуэль: соперник подбирается по кубкам */
  duel() {
    const cup = save.cups, i = duelOf(cup), lv = duelLv(cup), power = c => c.spd + c.pow + c.acc + c.sta, pool = [...new Set(CHARS.concat(CAREER.flatMap(s => s.foes)))].filter(c => c.id !== save.me.char && c.short !== this.lastFoe).sort((a, b) => power(a) - power(b)), at = Math.round(clamp(cup / 6000) * (pool.length - 5)), f = pick(pool.slice(at, at + 5)); this.lastFoe = f.short;
    this.play({ mode: 'match', tag: 'duel', title: 'Арена ' + (i + 1), court: DUEL[i].court, fmt: fmtById('tb'), level: lv, cups: [cup, Math.max(0, cup + Math.round(rnd(-18, 24)))], players: [this.me(), this.foe(f)], onEnd: m => this.end(m) });
  },
  kill(k) { const sy = $('#say'); if (sy) sy.className = ''; if (!k) Net.quit(); UI.card(null); if (this.match) { this.match.dispose(); this.match = null; } },
  me(human = true, up = true) { const c = unlockedChar(save.me.char) ? save.me.char : 'leo'; return { ch: charById(c), kit: Meta.kitNow(), racket: save.me.racket, band: save.me.band, gear: Meta.gear(), human, up: up ? save.up : {} }; },
  foe(ch) { let kit = ch.kit; if (kit === save.me.kit) kit = (kit + 3) % 8; return { ch, kit, racket: Math.floor(rnd(5)), band: rnd() < .6 ? Math.floor(rnd(1, 6)) : 0 }; },
  quick(two, f) { const L = save.last; if (L.opp === save.me.char) L.opp = CHARS.find(c => c.id !== save.me.char).id; if (!unlockedCourt(L.court)) L.court = 'hard'; const p2 = save.p2 && unlockedChar(save.p2.char) ? save.p2 : { char: 'nika', kit: 3, racket: 1 }; this.play({ mode: 'match', tag: 'quick', title: f === 'game' ? 'Один гейм' : 'Быстрый матч', two, court: L.court, fmt: fmtById(f || L.fmt), level: L.lv, players: [this.me(true, !two), two ? { ch: charById(p2.char), kit: p2.kit, racket: p2.racket, band: 1, human: true } : this.foe(charById(L.opp))], onEnd: m => this.end(m) }); },
  botChar(i) { const c = CHARS.concat(CAREER.flatMap(s => s.foes)), f = n => c.find(x => x.short === n); let r = f(BOTS[i].who); if (r.id === save.me.char) r = f('Штальберг'); return r; },
  bot(i) { const L = save.last, b = BOTS[i]; if (!b) return; if (!unlockedCourt(L.court)) L.court = 'hard'; this.play({ mode: 'match', tag: 'bot', bot: i, title: `Бот ${i + 1}: ${b.n.toLowerCase()}`, court: L.court, fmt: fmtById(L.fmt), level: b.lv, players: [this.me(), this.foe(this.botChar(i))], onEnd: m => this.end(m) }); },
  train(k) { this.play({ mode: k, tag: 'train', court: unlockedCourt(save.last.court) ? save.last.court : 'hard', level: .4, players: [this.me(), this.foe(charById('sofia'))], onEnd: m => { const v = m.mode === 'rally' ? m.tr.best : m.tr.pts, rec = v > save.records[m.mode]; if (rec) save.records[m.mode] = v; m.cn = Math.min(60, Math.round(v * .6)); save.coins += m.cn; Prog.train(m, v); Meta.check(); persist(); Snd.jingle(true); this.menuMusic(); UI.trainResults(m, v, rec); } }); },
  career() { const C = save.career, s = CAREER[C.tier]; if (!s) return UI.career(); this.play({ mode: 'match', tag: 'career', title: s.n, court: s.court, fmt: fmtById('short'), level: clamp(s.lv * 1.05 - .85 + C.foe * .14, -.9, 1.6), show: C.foe === 2 ? { title: s.n, sub: 'Решающий матч этапа', kind: 'big' } : null, players: [this.me(), this.foe(s.foes[C.foe])], onEnd: m => this.end(m) }); },
  newTour(id) { const T0 = TOURS.find(t => t.id === id), pool = CHARS.filter(c => c.id !== save.me.char).concat(CAREER.flatMap(s => s.foes).filter(f => f.id.startsWith('x_'))).sort((a, b) => (a.spd + a.pow + a.acc) - (b.spd + b.pow + b.acc) + gauss() * 3), n = Math.round((pool.length - 7) * clamp(T0.lv / 2)), f = pool.slice(n, n + 7); save.tour = { id, round: 0, fmt: save.tfmt || 'short', field: [null].concat(f), rounds: [[0, 1, 2, 3, 4, 5, 6, 7]] }; persist(); },
  tour() { const t = save.tour, D = TOURS.find(x => x.id === t.id), f = t.field[t.rounds[t.round][1]]; this.play({ mode: 'match', tag: 'tour', title: D.n + ': ' + ROUNDS[t.round].toLowerCase(), court: D.court, fmt: fmtById(t.fmt), level: clamp(D.lv - .7 + t.round * .15, -.9, 1.7), show: t.round === 2 ? { title: 'Финал. ' + D.n, sub: courtById(D.court).n, kind: 'final', cup: D.n } : t.round === 1 ? { title: 'Полуфинал. ' + D.n, sub: courtById(D.court).n, kind: 'semi' } : null, players: [this.me(), this.foe(f)], onEnd: m => this.end(m) }); },
  tourOut() { const t = save.tour; if (!t) return; const r = save.tours[t.id] = save.tours[t.id] || {}; r.best = Math.max(r.best || 0, t.round); r.played = (r.played || 0) + 1; save.tour = null; persist(); },
  menuMusic() { Snd.duck = false; Snd.volumes(); },
  end(m) {
    if (m.o.net) return Net.ended(m);
    const win = m.score.winner === 0, news = [], p = m.pl[0].stats, S0 = m.score, sc = m.o.fmt.games > 1 ? S0.sets.map(q => q.join(':')).join(', ') : (S0.lastTb || [0, 0]).join(':'); if (m.o.spec) { /* зритель: прогресс не меняется */ } else if (m.dbl) { if (!m.o.two || m.h2 === 2) { win ? save.st.dw = (save.st.dw || 0) + 1 : save.st.dl = (save.st.dl || 0) + 1; if (m.longest > save.bestRally) save.bestRally = m.longest; Meta.match(m, win, news); persist(); } } else if (!m.o.two) {
      win ? save.wins++ : save.losses++; save.aces += p.aces; if (p.max > save.maxSpeed) save.maxSpeed = p.max; m.sc0 = sc; if (m.longest > save.bestRally) save.bestRally = m.longest;
      Rivals.add(m.pl[1].ch, win, sc, m.o.title || 'Матч'); if (m.o.tag !== 'custom') { const q = Rank.match(m.pl[1].ch, win, m.o.level || 0, clamp(Math.abs(m.pl[0].stats.pts - m.pl[1].stats.pts) / Math.max(1, m.pl[0].stats.pts + m.pl[1].stats.pts) * 2)); m.rk = q; }
      if (m.o.tag === 'bot') { const i = m.o.bot, B = save.bots, q = B[i] = B[i] || { w: 0, l: 0 }; win ? q.w++ : q.l++; if (win && q.w === 1) news.push(`Бот «${BOTS[i].n}» побеждён!` + (BOTS[i + 1] ? ` Следующий: «${BOTS[i + 1].n}»` : ' Это была вершина!')); }
      if (m.o.tag === 'surv') Surv.end(m, win, news); if (m.o.tag === 'season') Season.end(m, win, news); if (m.o.tag === 'event') Events.end(m, win, news);
      if (m.o.tag === 'duel') { const a = duelOf(save.cups), was = save.cups; if (win) { save.streak++; save.duelAdj = clamp(num(save.duelAdj, -.45, .15, 0) + .05, -.45, .15); const bonus = Math.min(10, (save.streak - 1) * 2); const ex = GE.x('cups'), cn = (25 + bonus) * ex; save.cups += cn; news.push(`Кубки: +${cn}${ex > 1 ? ` (ивент ×${ex})` : ''}${bonus ? ` (${bonus} за серию из ${save.streak} ${plural(save.streak, 'победы', 'побед', 'побед')})` : ''}, всего ${save.cups}`); } else { save.streak = 0; save.duelAdj = clamp(num(save.duelAdj, -.45, .15, 0) - .15, -.45, .15); save.cups = Math.max(DUEL[a].at, save.cups - 12); news.push(was === save.cups ? 'Кубки не потеряны: ниже своей арены вы не опуститесь' : `Кубки: −${was - save.cups}, всего ${save.cups}`); } save.cupsBest = Math.max(save.cupsBest, save.cups); if (duelOf(save.cups) > a) news.push(`Новая арена: ${courtById(DUEL[duelOf(save.cups)].court).n}`); if (win && save.streak % 3 === 0) { save.points++; news.push('Очко навыка: +1 за три победы подряд'); } }
      if (m.o.tag === 'career' && win) { const C = save.career; save.points++; C.foe++; news.push('Очко навыка: +1'); if (C.foe >= 3) { const t = C.tier; save.points++; for (const c of CHARS) if (c.tier === t && !save.chars.includes(c.id)) { save.chars.push(c.id); news.push('Открыт теннисист: ' + c.name); } for (const c of COURTS) if (c.tier === t && !save.courts.includes(c.id)) { save.courts.push(c.id); news.push('Открыт корт: ' + c.n); } for (const c of TOURS) if (c.tier === t && !(C.max > t)) news.push(`Открыт турнир: «${c.n}»`); if (t === 3 && !save.gold) { save.gold = 1; news.push('Получена золотая ракетка'); } C.tier++; C.foe = 0; C.max = Math.max(C.max || 0, C.tier); news.push(`Этап «${CAREER[t].n}» пройден`); } }
      if (m.o.tag === 'tour') { const t = save.tour, D = TOURS.find(x => x.id === t.id); if (!win) { news.push(`Вы выбыли: ${ROUNDS[t.round].toLowerCase()}`); this.tourOut(); } else if (t.round === 2) { const r = save.tours[t.id] = save.tours[t.id] || {}; r.won = (r.won || 0) + 1; r.best = 2; r.played = (r.played || 0) + 1; save.points += D.pts; save.st.tours++; save.tour = null; news.push(`Вы выиграли турнир «${D.n}»!`, `Очки навыка: +${D.pts}`); }
        else { const a = t.rounds[t.round], nx = []; for (let i = 0; i < a.length; i += 2) { if (a[i] === 0) { nx.push(0); continue; } const s = k => { const c = t.field[k]; return c.spd + c.pow + c.acc + c.sta; }; nx.push(rnd() < 1 / (1 + Math.exp((s(a[i + 1]) - s(a[i])) * .22)) ? a[i] : a[i + 1]); } t.rounds.push(nx); t.round++; news.push(`Вы в следующем круге: ${ROUNDS[t.round].toLowerCase()}`); } }
      Meta.match(m, win, news); persist();
    } this.menuMusic(); UI.results(m, news); if (!m.o.spec && !(m.o.two && !(m.dbl && m.h2 === 2))) setTimeout(() => { if (UI.cur === 'results' && App.match === m) { const s = Talk.say(Talk.id(m.pl[0].ch), win ? 'vic' : 'def', { who: 'res', wait: 1 }), e = $('.res h1'); if (s && e && !$('.res .said')) e.insertAdjacentHTML('afterend', `<p class="said">«${esc(s.t)}» <b>${esc(m.pl[0].ch.name.split(' ')[0])}</b></p>`); } }, 500);
  },
  /* Фон меню: настоящий матч ИИ против ИИ */
  demo() { if (this.match && this.match.mode === 'demo') return; this.kill(); this.menuMusic(); W3.setTod(save.set.tod === 'eve' || (save.set.tod !== 'day' && rnd() < .4) ? 'eve' : ''); const c = pick(save.courts.filter(x => x !== W3.courtId || save.courts.length < 2)), a0 = pick(CHARS); let a = a0, b = pick(CHARS.filter(x => x !== a0 && x.kit !== a0.kit)); if (![a, b].every(x => People.files(x).every(n => People.d[n] && People.d[n].G))) { const L = CHARS.filter(x => People.files(x).every(n => People.d[n] && People.d[n].G)); a = L[0]; b = L[1]; } this.match = new Match(W3, { mode: 'demo', court: W3.courtId ? c : 'hard', fmt: FORMATS[4], level: 1.6, players: [{ ch: a }, { ch: b, racket: 1 }], onEnd: () => { this.kill(); this.demo(); } }); },
  setPreview(ch, kit, racket, band, gear) { if (!gear) gear = UI.cur === 'pick' && UI.ctx.who !== save.me ? {} : Meta.gear(); if (kit === save.me.kit && UI.cur === 'pick' && UI.ctx.who === save.me) kit = Meta.kitNow(); Talk.load(Talk.id(ch)); const k = ch.id + kit + '_' + racket + '_' + band + JSON.stringify([gear, kit === 15 && [KITS[15].shirt, KITS[15].shorts, KITS[15].acc]]); if (this.prevK === k && this.prev) return; this.pvArgs = [ch, kit, racket, band, gear]; if (!People.files(ch).every(n => People.d[n] && People.d[n].G)) { this.ready([ch], () => { if (UI.cur === 'creator') this.creatorPreview(); else if (UI.cur === 'pick' && UI.ctx.who.char !== ch.id) return; else if (['menu', 'item', 'locker'].includes(UI.cur)) { if (this.pvArgs) this.setPreview(...this.pvArgs); } else if (UI.cur === 'pick') this.setPreview(ch, UI.ctx.who.kit, UI.ctx.who.racket, UI.ctx.who.band); }); return; } const r = this.prev ? this.prev.root.rotation.y : -.45; if (this.prev) this.prev.dispose(); this.prev = new Athlete(ch, kit, racket, Object.assign({}, gear, { band })); this.prev.root.position.set(0, 0, 8.4); this.prev.root.rotation.y = r; this.prevK = k; W3.dyn.add(this.prev.root); this.prevOn = true; People.trim(); if (ch.id === 'mine' && save.mine && save.mine.pv !== 3) this.rePic = .8; },
  /* Просмотр эмоций и эффектов: повторяются каждые несколько секунд */
  pvTick(dt, s) { const p = this.pv; if (!p) return null; p.t -= dt; if (p.t <= 0) { p.t = 4.6; p.on = 2.7; if (p.k === 'fx') FXF.run(W3, p.q.f, 0, 8.4); if (p.k === 'auras') FXF.aura(W3, p.q, () => [0, 8.4]); if (p.k === 'emotes' && p.q.wv !== undefined) s.wv = p.q.wv; } p.on -= dt; return p.on > 0 && (p.k === 'emotes' || (p.k === 'entries' && p.q.a)) ? { a: p.q.a, wv: p.k === 'emotes' ? p.q.wv : undefined } : null; },
  /* Мягкий свет на лицо в меню выбора */
  glow(on) { if (!W3) return; const g = W3.hemi.groundColor; if (on && !this.lit) { this.lit = g.getHex(); W3.glow = 1.8; g.set(0xc9c4b8); } else if (!on && this.lit) { g.setHex(this.lit); this.lit = 0; W3.glow = 1; } },
  preview(on) { if (!on) this.glow(false); if (!on && this.prev) { this.prev.dispose(); this.prev = null; this.prevK = ''; } this.prevOn = on; if (!on) { $('#wait').hidden = true; if (!$('#talk').hidden) Buddy.hide(); document.body.classList.remove('chat'); } const m = this.match; if (m) m.pl.forEach(p => { p.a.root.visible = !on; }); this.po = null; },
  setOffset(x, y = 0) { const c = W3.cam, w = innerWidth, h = innerHeight; if (x || y) c.setViewOffset(w, h, w * x, h * y, w, h); else if (c.view && c.view.enabled) c.clearViewOffset(); },
  frame(dt) {
    Net.tick(dt); const m = this.match, c = W3.cam, por = innerWidth < innerHeight; if (m && m.last && m.last.match && m.state === 'point' && m.stT < .45) dt *= .4; if (m && m.slo > 0 && !m.rep) { m.slo -= dt; dt *= .38; } if (m && m.hs > 0) { m.hs -= dt; dt *= .06; } Input.update(); if (m && !(this.prevOn && m.mode === 'demo')) for (let i = 0, n = m.o.spec && !m.sc && !m.rep ? m.vs || 1 : 1; i < n && !m.dead; i++) m.update(dt);
    if (this.prevOn && this.prev) {
      W3.ballM.visible = W3.blob.visible = W3.trail.visible = false; this.glow(true); const s = this.prev, bud = Buddy.frame(dt, s), chat = PREV.includes(UI.cur), hub = UI.cur === 'menu'; if (!chat && !this.drag) s.root.rotation.y += dt * .35; this.pk = (this.pk || 0) + dt; const sw = s.sw; if (chat && (bud || Buddy.busy || !$('#talk').hidden)) this.pk = Math.min(this.pk, 4); if (this.pk > (chat ? 7.5 : 4.2)) { this.pk = 0; sw.mode = 'prep'; sw.s = -1; sw.kind = pick(['fh', 'bh', 'sv']); sw.type = 'flat'; sw.c.set(sw.kind === 'bh' ? -.8 : sw.kind === 'sv' ? .15 : .85, sw.kind === 'sv' ? 2.7 : 1.05, -.5); this.ps = 0; } if (sw.mode !== 'idle') { this.ps += dt; const q = sw.kind === 'sv' ? .9 : .5; sw.toss = this.ps; if (this.ps > q) { sw.s = -1 + (this.ps - q) / .16; if (sw.s > 0) sw.s = (this.ps - q - .16) / .45; if (sw.s > 1.3) sw.mode = 'idle'; } }
      if (s.spinY) s.root.rotation.y += s.spinY; const lk = _t3.set(-Math.sin(-s.root.rotation.y) * 6, 1.62, -Math.cos(s.root.rotation.y) * 6); if (this.rePic > 0 && (this.rePic -= dt) <= 0 && save.mine) { const q = this.portrait(); if (q) { save.mine.pic = q; save.mine.pv = 3; syncMine(); persist(); } } const pv = this.pvTick(dt, s); s.update(dt, { look: lk, mood: pv && pv.wv !== undefined ? 'win' : chat && sw.mode === 'idle' ? 'relax' : '', act: pv && pv.a || bud, joy: .5, pep: 1, talk: Talk.mouth('buddy') }); if (s.spinY) s.root.rotation.y -= s.spinY; const z = Buddy.zoom || 0, f = por ? lerp(40, 25, z) : lerp(30, 19, z); c.fov = f; c.position.set(0, 1.45, por ? 2.6 : 3.6); c.lookAt(0, por ? lerp(.92, 1.25, z) : lerp(1.0, 1.25, z), 8.4); let oy = por ? .20 : 0;
      if (z > .002) { this.setOffset(0); c.updateProjectionMatrix(); c.updateMatrixWorld(); _t3.set(0, 1.89 * s.ch.h / 1.83, 8.4).project(c); oy = lerp(oy, .5 - _t3.y * .5 - (Buddy.bh || 100) / innerHeight, z); } // при разговоре камера подходит ближе, а место над головой остаётся для реплики
      if (hub || !Buddy.zoomed) { c.fov = hub ? por ? 60 : 33 : f; this.setOffset(0); c.updateProjectionMatrix(); c.updateMatrixWorld(); _t3.set(0, 1.89 * s.ch.h / 1.83, 8.4).project(c); const ft = !hub && UI.feetKind(), top0 = innerHeight < 480 ? hub ? 124 : 112 : por ? hub ? 176 : 160 : hub ? 192 : 168; let top = top0; if (ft) { c.fov = f * .52; c.updateProjectionMatrix(); _t3.set(0, .2, 8.4).project(c); top = innerHeight * (por ? .34 : .62); } else if (!hub && !por) { c.fov = Math.max(f, 22.5 * innerHeight / (innerHeight - top0 - 14)); c.updateProjectionMatrix(); _t3.set(0, 1.89 * s.ch.h / 1.83, 8.4).project(c); } oy = .5 - _t3.y * .5 - top / innerHeight; } // над головой всегда есть место для реплики
      this.setOffset(por ? 0 : hub ? UI.hubXf() : .17, oy); c.updateProjectionMatrix(); W3.update(dt, null);
    } else if (m) {
      if (m.mode === 'demo') { this.menuA += dt * .045; const a = Math.sin(this.menuA) * .85 + .42, r = por ? 27 : 20.5; c.fov = por ? 56 : 42; c.position.set(Math.sin(a) * r * .74, 4.6 + Math.sin(this.menuA * 1.7) * 1.3 + (por ? 4 : 0), Math.cos(a) * r); c.lookAt(0, .6, -1.5); const side = !por && ['menu', 'title'].includes(UI.cur); this.setOffset(side && UI.cur === 'menu' ? -.14 : 0, por ? -.10 : 0); c.updateProjectionMatrix(); }
      else { this.setOffset(0, por && Input.touchOn && !m.o.two && !m.o.spec && !m.rep && !m.sc && !m.cuOn ? save.set.one ? .22 : clamp(.08 + (2.05 - innerHeight / innerWidth) * .42, .06, .19) : 0); m.camera(m.paused ? 0 : dt); } /* на телефоне корт чуть выше, чтобы кнопки не закрывали теннисиста */ W3.update(m.paused ? 0 : dt, m.rep ? m.rep.ball : m.ball);
    }
  },
  loop(t) {
    requestAnimationFrame(x => App.loop(x)); if (App.stop) return; if (save.set.eco && t - App.last < 30) return; const raw = (t - App.last) / 1000; App.last = t; if (document.hidden || App.lostGL) return; App.frame(clamp(raw, 0, .05)); W3.render();
    Gfx.tick(raw); Gfx.calm();
  },
  async boot() {
    const bar = $('#load i'), step = async (v, t) => { bar.style.width = v + '%'; $('#load p').textContent = t; await new Promise(r => setTimeout(r, 20)); }, fail = (t, f) => { $('#load').classList.add('err'); $('#load p').innerHTML = `${esc(t)}<br><button class="btn main">${f ? 'Попробовать ещё раз' : 'Обновить страницу'}</button>`; $('#load button').onclick = () => { if (!f) return location.reload(); $('#load').classList.remove('err'); f(); }; };
    await step(8, 'Загружаем шрифты'); if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('800 40px "Sofia Sans Extra Condensed"', 'Аa'), document.fonts.load('500 16px "Sofia Sans"', 'Аa')]).catch(() => { }), new Promise(r => setTimeout(r, 1200))]);
    // сначала только то, без чего не открыть корт; судьи, голоса и остальные игроки приходят позже
    try { const A0 = [CHARS[0], CHARS[3]], L0 = [...new Set(A0.flatMap(c => People.files(c)).concat(['crowd', 'faces', 'courts']))]; let nl = 0; await step(12, 'Теннисисты разминаются'); await Promise.all(L0.map(n => People.one(n).then(() => { nl++; bar.style.width = 12 + nl / L0.length * 48 + '%'; $('#load p').textContent = `Загружаем игроков и трибуны: ${nl} из ${L0.length}`; }))); }
    catch (e) { console.error(e); fail(navigator.onLine === false ? 'Нет интернета. Подключитесь и попробуйте ещё раз.' : 'Не все файлы игры загрузились. Уже загруженное сохранилось, осталось докачать остальное.', () => this.boot()); return; }
    try {
      await step(64, 'Включаем прожекторы'); if (!W3) W3 = new World($('#game')); await step(72, 'Размечаем корт'); W3.setCourt('hard'); await step(88, 'Рассаживаем зрителей'); UI.init(); Sys.init(); Input.init(); this.look(); this.demo(); this.frame(.016); W3.render(); await step(100, 'Игроки выходят на корт');
    } catch (e) { console.error(e); fail('Не удалось запустить 3D-графику. Включите аппаратное ускорение (WebGL) в настройках браузера и обновите страницу.'); return; }
    // браузер может отобрать видеокарту (вкладка долго в фоне, мало памяти): ждём возврата и пересобираем корт
    $('#game').addEventListener('webglcontextlost', e => { e.preventDefault(); this.lostGL = true; const m = Input.m; if (m && !UI.cur) UI.pause(); Sys.set('gl', 'Видеокарта перезапускается. Подождите несколько секунд.', [['Обновить страницу', () => location.reload()]]); }); $('#game').addEventListener('webglcontextrestored', () => { this.lostGL = false; const id = W3.courtId; W3.courtId = ''; W3.setCourt(id); if (this.match) this.match.hud(); Sys.set('gl', ''); });
    Store.warn = w => Sys.set('save', !w ? '' : w === 'full' ? 'Прогресс не сохраняется: в браузере закончилось место. Освободите место или сохраните копию. Не закрывайте вкладку.' : 'Браузер не даёт сохранять прогресс. Возможно, включён приватный режим. После закрытия вкладки новое пропадёт.', w ? [['Сохранить копию', () => UI.on('pkfile')], ['Понятно', null]] : []); if (Store.fail) Store.warn(Store.fail);
    // игра открыта в двух вкладках: берём более свежий прогресс, чтобы одна вкладка не затёрла другую
    addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; const s = Store.parse(e.newValue); if (!s || (s.rev || 0) <= (save.rev || 0) || this.match && this.match.mode !== 'demo') return; Store.hold = true; try { const set = save.set; save = s; save.set = set; if (!save.riv) save.riv = {}; syncMine(); Rank.init(); Prog.init(); } finally { Store.hold = false; } if (UI.cur === 'menu') UI.menu(); }); addEventListener('pagehide', () => { if (Store.fail) Store.save(); Store.copy(); });
    let errN = 0; addEventListener('error', e => { if (!e.message || /ResizeObserver|Script error/.test(e.message)) return; if (++errN === 3) Sys.set('err', 'В игре что-то пошло не так. Прогресс сохранён.', [['Обновить страницу', () => location.reload()], ['Продолжить', null]]); });
    let por0 = innerWidth < innerHeight; addEventListener('resize', () => { W3.resize(); const p1 = innerWidth < innerHeight; Input.pads.forEach(q => p1 !== por0 ? q.free() : q.apply()); if (p1 !== por0 && App.match) App.match.camP = null; por0 = p1; if (this.match && Input.m) Input.layout(); }); $('#card').addEventListener('pointerdown', e => { const m = Input.m; const rb = e.target.closest('[data-rep]'); if (m && rb) { m.wantRep = rb.dataset.rep || true; return; } if (m && m.card === 2 && !m.paused) m.skip = true; }); document.addEventListener('visibilitychange', () => { const m = Input.m; if (document.hidden && m && !UI.cur) UI.pause(); if (Snd.ctx) document.hidden ? Snd.ctx.suspend() : Snd.ctx.resume(); });
    const cv = $('#game'); let dx = null; const st = e => { if (this.prevOn && !e.target.closest('button,.panel')) { dx = e.clientX; this.drag = true; } }; addEventListener('pointerdown', st); addEventListener('pointermove', e => { if (dx !== null && this.prev) { this.prev.root.rotation.y += (e.clientX - dx) * .01; dx = e.clientX; } }); let dn = null; addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY, e.target.closest && !!e.target.closest('button,.panel,input,select')]; }); addEventListener('pointerup', e => { dx = null; this.drag = false; if (dn && !dn[2] && Buddy.on && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 8) { _t3.set(0, 1.0, 8.4).project(W3.cam); if (Math.abs((_t3.x * .5 + .5) * innerWidth - e.clientX) < Math.min(170, innerWidth * .3)) Buddy.poke(); } dn = null; });
    const L = $('#load'); L.classList.add('done'); setTimeout(() => L.remove(), 600); UI.title(); Net.boot(); (async () => { const nap = ms => new Promise(r => setTimeout(r, ms)); await nap(400); if (save.me.char !== 'leo') await People.need(People.files(charById(save.me.char))).catch(() => { }); try { People.late = true; if (W3.Q.props) { await People.need(['b_tank', 'b_staff', 'h_ump', 'h_dronov', 'h_berg']); if (!W3.staff && W3.env) W3.crew(W3.env, -7.6); } } catch (e) { } for (const [n, f] of [['voice', 'loadVoice'], ['comm', 'loadComm'], ['wow', 'loadWow']]) { try { await People.one(n); Snd[f](); } catch (e) { } await nap(150); } })(); requestAnimationFrame(t => { this.last = t; this.loop(t); });
  }
};
/* ============================ 12б. КОММЕНТАТОР ============================ */
const COMM = {
  "start": [ "Добрый день, друзья! Мы начинаем.", "Корт готов, трибуны полны. Поехали!", "Приятного просмотра, матч начинается.", "Ну что же, посмотрим, кто сегодня сильнее.", "Соперники размялись, пора играть." ],
  "big": [ "Сегодня особенный день: на кону кубок.", "Вот ради таких матчей и приходят на теннис.", "Напряжение чувствуется уже сейчас." ],
  "rival": [ "Эти двое знают друг друга очень хорошо.", "Старые соперники снова на одном корте.", "Между ними давний спор, и сегодня новая глава." ],
  "pair": [ "Парный теннис: тут всё решает взаимопонимание.", "Четверо на корте, скучно точно не будет.", "В паре главное — не мешать друг другу." ],
  "ace": [ "Эйс! Мяч даже не задели.", "Какая подача! Без шансов.", "Навылет с подачи, великолепно.", "Вот это выстрел!", "Соперник только проводил мяч взглядом.", "Подача как по линейке." ],
  "fast": [ "Скорость просто сумасшедшая!", "Такую подачу и увидеть-то трудно.", "Мяч просвистел над сеткой." ],
  "df": [ "Двойная ошибка, обидный подарок.", "Рука дрогнула на второй подаче.", "Две ошибки подряд, очко отдано даром.", "Подача сегодня капризничает." ],
  "win": [ "Точно в свободный угол!", "Красивый удар навылет.", "Отлично сыграно, не дотянуться.", "Прекрасное завершение розыгрыша.", "Вот так и надо бить!", "Мяч лёг идеально.", "Соперник был совсем в другой стороне.", "Чистая работа." ],
  "smash": [ "Смэш! Мощно и без жалости.", "Сверху вниз, как гвоздь.", "Высокий мяч наказан сполна." ],
  "drop": [ "Какой тонкий укороченный!", "Мягкая рука, мяч умер сразу за сеткой.", "Хитро! Добежать было невозможно." ],
  "lob": [ "Свеча перелетела соперника, браво.", "Обвёл по воздуху, очень изящно." ],
  "volley": [ "Уверенно сыграно у сетки.", "С лёта, и сразу очко.", "Вовремя вышел к сетке." ],
  "net": [ "Сетка сегодня мешает.", "Не хватило пары сантиметров высоты.", "Мяч остался на своей стороне.", "Поторопился, и мяч в сетке.", "Ниже, чем нужно." ],
  "out": [ "Мяч уходит в аут.", "Чуть-чуть перестарался.", "Слишком сильно, мяч за линией.", "Хотел попасть под линию, не вышло.", "Ошибка, которой можно было избежать.", "Прицел немного сбился." ],
  "close": [ "Совсем рядом с линией! Миллиметры.", "Вот это точность, почти по самому краю." ],
  "long": [ "Какой розыгрыш! Трибуны в восторге.", "Оба бились до последнего удара.", "Вот это терпение и выносливость!", "После такого нужно отдышаться.", "Ради таких розыгрышей и любят теннис." ],
  "deuce": [ "Ровно. Никто не хочет уступать.", "Снова ровно, борьба продолжается.", "Опять всё сначала." ],
  "bp": [ "Брейк-пойнт, важнейший момент.", "Есть шанс взять чужую подачу.", "Подающий под давлением." ],
  "brk": [ "Есть брейк! Подача взята.", "Брейк, и ход матча меняется.", "Подающий не удержал свою подачу." ],
  "game": [ "Гейм остаётся за подающим.", "Свою подачу удержал уверенно.", "Ещё один гейм в копилку.", "Гейм завершён, идём дальше." ],
  "run": [ "Уже несколько очков подряд, вот это серия!", "Он поймал свою игру.", "Инициатива полностью на одной стороне." ],
  "turn": [ "Кажется, игра переворачивается!", "Рано его списали со счетов.", "Характер! Он возвращается в матч." ],
  "tb": [ "Тай-брейк. Здесь нужны крепкие нервы.", "Всё решится в тай-брейке." ],
  "sp": [ "Сетбол! Сейчас всё может решиться.", "Одно очко до победы в сете." ],
  "set": [ "Сет завершён, отличная работа.", "Сет в кармане, но матч продолжается.", "Этот сет запомнится надолго." ],
  "mp": [ "Матчбол! Затаили дыхание.", "Одно очко отделяет от победы.", "Вот он, решающий момент." ],
  "save": [ "Матчбол отыгран! Какая воля.", "Матч продолжается, соперник не сдался." ],
  "end": [ "Матч окончен! Поздравляем победителя.", "Заслуженная победа, браво!", "Вот и всё. Спасибо обоим за игру.", "Прекрасный матч, аплодисменты." ],
  "cup": [ "Кубок поднят над головой, трибуны стоя аплодируют!", "Вот он, момент славы. Чемпион с трофеем.", "Этот день он запомнит на всю жизнь." ],
  "tired": [ "Ноги уже тяжёлые, усталость берёт своё.", "Силы на исходе, но бороться нужно." ],
  "wind": [ "Сегодня ветрено, флаги так и рвутся.", "Ветер гуляет по трибунам." ],
  "sun": [ "Погода чудесная, солнце над кортом." ],
  "cloud": [ "Облака закрыли солнце, стало прохладнее." ],
  "rain": [ "Накрапывает дождик, но игра продолжается." ]
};
/* Каждая тема — «колода»: фраза не повторится, пока не прозвучат остальные; последние 30 фраз помним и между матчами */
const Comm = {
  bag: {}, hist: [], last: -9, n: 0,
  pickOne(k) {
    const L = COMM[k]; if (!L) return null; let b = this.bag[k]; if (!b || !b.length) { b = this.bag[k] = L.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1));[b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && this.hist.includes(k + b[b.length - 1])) b.unshift(b.pop()); }
    const i = b.pop(), id = k + i; this.hist.push(id); if (this.hist.length > 30) this.hist.shift(); return { id, t: L[i] };
  },
  on(m) { return save.set.comm !== 'off' && m && m.mode === 'match'; },
  show(t, id) { const e = $('#say'); e.textContent = t; e.className = 'on'; clearTimeout(this.tm); this.tm = setTimeout(() => { e.className = ''; }, 3600); this.log = this.log || []; this.log.push(id || t); if (this.log.length > 400) this.log.shift(); },
  say(k) { let f = this.pickOne(k); for (let i = 0; f && /Добрый день/.test(f.t) && i < 6 && (W3.tod === 'eve' || W3.courtId === 'arena'); i++) f = this.pickOne(k); if (!f || (/Добрый день/.test(f.t) && (W3.tod === 'eve' || W3.courtId === 'arena'))) return; this.show(f.t, f.id); this.last = this.n; if (save.set.comm === 'voice') Snd.comment(f.id); },
  text(t) { this.show(t); this.last = this.n; },
  hush() { const e = $('#say'); e.className = ''; clearTimeout(this.tm); },
  start(m) { this.hush(); this.n = 0; this.last = -9; this.run = [0, 0]; this.lead = 0; this.tiredN = 0; this.fst = 0; this.said = {}; if (!this.on(m)) return; if (!m.o.show) setTimeout(() => { if (App.match === m && !m.paused && !m.rep) this.say(m.dbl ? 'pair' : m.o.rival && m.o.rival.n > 1 ? 'rival' : 'start'); }, 900); },
  weather(w) { const m = Input.m; if (m) m.hud(); if (this.on(m) && !m.paused && !m.rep && !m.sc && COMM[w === 'grey' ? 'cloud' : w] && !Snd.talking) this.say(w === 'grey' ? 'cloud' : w); },
  ready(m, pr) {
    if (!this.on(m) || m.serveNo !== 1 || m.score.pts[0] + m.score.pts[1] === 0 && !m.score.tb) return; const k = pr && { 'Матчбол': 'mp', 'Сетбол': 'sp', 'Брейк-пойнт': 'bp' }[pr.text], key = k + m.score.gno + '_' + (pr && pr.who); if (k && !this.said[key] && (k !== 'bp' || rnd() < .6)) { this.said[key] = 1; this.say(k); }
  },
  /* Главное: из всего, что случилось в розыгрыше, выбираем самое интересное */
  point(m, w, kind, text, r, pr) {
    if (!this.on(m)) return; this.n++; const b = m.ball, C = [], add = (k, p) => C.push([k, p + rnd(.4)]), S = m.score, l = 1 - w; const was = this.run[l]; this.run[w]++; this.run[l] = 0;
    if (r.match) add('end', 9); else if (r.set) add('set', 7); else if (r.tb) add('tb', 6); else if (r.game) add(m.last0srv !== undefined && m.last0srv !== w && !S.fmt.alt ? 'brk' : 'game', m.last0srv !== w ? 5 : 1.4);
    if (!r.game && pr && pr.text === 'Матчбол' && pr.who !== w) add('save', 6); if (kind === 'ace') { add('ace', 3.4); if (b.kmh > 190) add('fast', 3.5); } if (kind === 'df') add('df', 3); if (m.rally >= 14) add('long', 4.2); else if (m.rally >= 10) add('long', 2.6);
    if (kind === 'win') { const t = { smash: 'smash', drop: 'drop', lob: 'lob', volley: 'volley' }[b.type]; if (t) add(t, 2.8); else add('win', 2); if (m.hk && m.hk.d >= 0 && m.hk.d < .10) add('close', 3); } if (kind === 'err') add(text === 'Сетка' ? 'net' : 'out', 1);
    if (!r.game && S.pts[0] === S.pts[1] && S.pts[0] >= 3 && !S.tb) add('deuce', 1.8); if (this.run[w] === 5 || this.run[w] === 8) add('run', 2.7); if (was >= 4) this.back = w; if (this.back === w && this.run[w] === 3) { this.back = -1; add('turn', 3.6); } if (this.n > 24 && m.pl.some(p => p.stam < 28) && !this.tiredN) { this.tiredN = 1; add('tired', 2.5); }
    if (!C.length) return; C.sort((x, y) => y[1] - x[1]); const [k, p] = C[0]; if (p < 2 && (this.n - this.last < 2 || rnd() < .45)) return; if (p < 3 && rnd() < .18) return;
    const P = m.names[w], facts = []; if (m.rally >= 12) facts.push(`Розыгрыш в ${m.rally} ${plural(m.rally, 'удар', 'удара', 'ударов')}!`); if (kind === 'ace' && m.pl[w].stats.aces > 1) facts.push(`${P}: уже ${m.pl[w].stats.aces} ${plural(m.pl[w].stats.aces, 'эйс', 'эйса', 'эйсов')} за матч.`); if (kind === 'ace' && b.kmh > 185) facts.push(`${b.kmh} километров в час, прямо в угол!`); if (r.game && !r.match && !r.set && S.sets[0] && m.o.fmt.games > 1) { const g = S.sets[S.sets.length - 1]; facts.push(g[0] === g[1] ? `По геймам снова поровну: ${g[0]}:${g[1]}.` : `${m.names[g[0] > g[1] ? 0 : 1]} впереди: ${Math.max(...g)}:${Math.min(...g)} по геймам.`); }
    if (facts.length && !r.match && rnd() < .3) this.text(pick(facts)); else this.say(k);
  }
};
/* ============================ 12в. ЯРКИЕ РОЗЫГРЫШИ ============================ */
/* Фразы озвучены заранее (people/wow.js). Описание собирается из того, что действительно случилось в розыгрыше. */
const WOW = {
  "oh": [ "Вау, красиво!", "Ого, вот это да!", "Ух ты, здорово сыграно!", "Ничего себе удар!", "Ай да молодцы!", "Вот это теннис!" ],
  "wow": [ "Вау! Вот это розыгрыш!", "Невероятно! Просто невероятно!", "Ух ты! Вы это видели?", "Ничего себе! Какая красота!", "Фантастика! Трибуны на ногах!", "Вот это да! Глазам не верю!", "Обалдеть! Что они творят!", "Браво! Это надо пересмотреть!" ],
  "smash": [ "Отбили даже мощнейший смэш!", "Смэш летел как из пушки, а его вернули!" ],
  "drop": [ "Укороченный мяч достали у самой сетки!", "Рывок вперёд, и короткий мяч спасён!" ],
  "run": [ "Какой рывок через весь корт!", "Мяч догнали там, где это казалось невозможным!" ],
  "last": [ "Мяч вытащили в самый последний момент!", "Еле дотянулись, но мяч остался в игре!" ],
  "volley": [ "Настоящая перестрелка у сетки!", "Удар за ударом с лёта, без передышки!" ],
  "cord": [ "Мяч задел трос и всё равно перевалился!", "Даже сетка не смогла остановить этот мяч!" ],
  "lob": [ "Высокая свеча, и её тоже отбили!", "Свеча под самое небо, но мяч вернули!" ],
  "power": [ "Удары были такие, что мяч просто свистел!", "Били изо всех сил!" ],
  "corner": [ "Мяч летал из угла в угол!", "Гоняли друг друга от края до края!" ],
  "mix": [ "Тут были и сильные удары, и хитрые!", "Показали почти все удары, какие есть!" ],
  "fwin": [ "И в конце точный удар навылет!", "И всё решил удар, до которого не дотянуться!" ],
  "fline": [ "И последний мяч прямо у линии!", "А закончилось всё попаданием в самый край!" ],
  "fsmash": [ "И точку поставил мощный смэш!", "И в конце удар сверху, без шансов!" ],
  "fdrop": [ "И в конце хитрый укороченный!", "А закончил всё мягкий удар за сетку!" ],
  "flob": [ "И в конце свеча через соперника!" ],
  "fvolley": [ "И точка с лёта у сетки!", "И быстрый удар с лёта решил дело!" ],
  "fout": [ "Жаль, что последний мяч ушёл в аут.", "И только последний удар оказался неточным." ],
  "fnet": [ "Остановила этот розыгрыш только сетка.", "Но последний мяч застрял в сетке." ],
  "cnt": [ "Девять ударов подряд!", "Десять ударов подряд!", "Одиннадцать ударов подряд!", "Двенадцать ударов подряд!", "Тринадцать ударов подряд!", "Четырнадцать ударов подряд!", "Пятнадцать ударов подряд!", "Шестнадцать ударов подряд!", "Семнадцать ударов подряд!", "Восемнадцать ударов подряд!", "Девятнадцать ударов подряд!", "Двадцать ударов подряд!", "Больше двадцати ударов подряд!", "Больше тридцати ударов подряд!", "Больше сорока ударов подряд!" ]
};
/* Разбор розыгрыша: что было ярким и насколько. m.hits — журнал ударов (см. launched) */
const Wow = {
  bag: {}, lastN: -9,
  one(k) { const L = WOW[k]; let b = this.bag[k]; if (!b || !b.length) { b = L.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1));[b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[b.length - 1] === this['l_' + k]) b.unshift(b.pop()); this.bag[k] = b; } const i = this['l_' + k] = b.pop(); return { id: k + i, t: L[i] }; },
  facts(m, kind, text) {
    const H = m.hits || [], n = H.length, F = {}, last = H[n - 1]; if (n < 2) return null; const add = (k, p) => { F[k] = Math.max(F[k] || 0, p); }; let vol = 0, cor = 0, px = 0, hard = 0; const kinds = new Set();
    for (let i = 1; i < n; i++) {
      const h = H[i], q = H[i - 1], back = i > 1, v = h.y === 'volley' || h.y === 'smash', P = q.P[h.who], N = h.P[h.who]; kinds.add(h.y);
      if (back && q.y === 'smash') add('smash', 2.6); if (back && q.y === 'drop') add('drop', 1.5); if (back && q.y === 'lob') add('lob', .7);
      if (P && N) { const d = Math.hypot(P[0] - N[0], P[1] - N[1]); if (d > 6.3) add('run', 1 + (d - 6.3) * .4); } if (h.q < .34 && (i < n - 1 || kind === 'win')) add('last', 1.1);
      vol = v ? vol + 1 : 0; if (vol >= 3) add('volley', 1.4 + (vol - 3) * .5); if (h.c && (i < n - 1 || kind === 'win')) add('cord', 1.3); if (h.v > 118) hard++;
      if (Math.abs(h.x) > 2) { const s = Math.sign(h.x); cor = s === -px ? cor + 1 : 1; px = s; if (cor >= 5) add('corner', 1.2 + (cor - 5) * .2); }
    }
    if (hard >= 3) add('power', 1); if (kinds.size >= 5) add('mix', 1); let fin = '', fp = 0; const near = m.hk && m.hk.d >= 0 && m.hk.d < .10;
    if (kind === 'win') { fin = { smash: 'fsmash', drop: 'fdrop', lob: 'flob', volley: 'fvolley' }[last.y] || (near ? 'fline' : 'fwin'); fp = near ? 1 : fin === 'fwin' ? .4 : .8; if (text !== 'Навылет!') { fin = ''; fp = 0; } } else fin = text === 'Сетка' ? 'fnet' : text === 'Аут' ? 'fout' : '';
    const top = Object.entries(F).sort((a, b) => b[1] - a[1]); return { n, F, fin, s: clamp((n - 6) * .24, 0, 4) + top.reduce((a, x, i) => a + x[1] * [1, .8, .5][i] || a, 0) + fp, top: top.map(x => x[0]) };
  },
  /* Вызывается сразу после розыгрыша: возвращает фразы для голоса и текст для экрана счёта */
  judge(m, kind, text, r) {
    m.wowH = (m.wowH || 0) * .8;     if (!Comm.on(m) || r.match || kind === 'ace' || kind === 'df') return null; const f = this.facts(m, kind, text); if (!f || f.n < 4) return null; /* чем чаще восторги, тем строже отбор: иначе у сильных игроков «вау» звучало бы после каждого очка */ const H = m.wowH || 0, big = f.s >= 5 + H; if (!big && (f.s < 3.6 + H || !f.top.length)) return null;
    m.wowH = H + (big ? 3 : 1.6); const L = [], put = k => L.push(this.one(k)); if (big && f.n >= 9) { const i = f.n <= 20 ? f.n - 9 : f.n <= 30 ? 12 : f.n <= 40 ? 13 : 14; L.push({ id: 'cnt' + i, t: WOW.cnt[i] }); } f.top.slice(0, big ? (L.length && f.fin ? 1 : 2) : 1).forEach(put); if (f.fin) put(f.fin); return { big, s: f.s, n: f.n, cry: this.one(big ? 'wow' : 'oh'), L };
  },
  cry(m, W) { Comm.show(W.cry.t, W.cry.id); if (save.set.comm === 'voice') Snd.tell([W.cry.id], .35); m.w.cheer(W.big ? 2.4 : 1.2); if (W.big) { Snd.applause(1.4); m.w.wave = 0; } },
  /* Описание звучит после счёта; экран счёта подождёт его, но щелчок всё пропускает */
  tale(m, W) { let t = 0; if (save.set.comm === 'voice') t = Snd.tell(W.L.map(x => x.id), .15); W.t = clamp(Math.max(t, 2.2 + W.L.reduce((a, x) => a + x.t.length, 0) * .035), 0, 13); Comm.last = Comm.n; Comm.n++; },
  html(W) { return `<div class="wow ${W.big ? 'big' : ''}"><b>${esc(W.cry.t)}</b><span>${W.L.map(x => esc(x.t)).join(' ')}</span></div>`; }
};
/* ============================ 12г. РАЗГОВОРЫ ТЕННИСИСТОВ ============================ */
/* У каждого свой характер и свой голос (people/t_*.js). Группы: hi — приветствие, idle — когда долго выбирают, kit/rk — новая форма и ракетка,
   poke — щекотка, ok — выбрали, win/oops/nice — на корте, up/down — на экране счёта, vic/def — после матча; hair, wear, tall, small, col, name, style — в редакторе */
const TALK = {
  "leo": {
    "hi": [ "Привет! Я Лео. Ну что, сыграем?", "О, это снова ты! А я как раз размялся." ],
    "idle": [ "Не торопись. Я просто стою тут красиво.", "Я успел выспаться, пока ты выбираешь. Два раза.", "Знаешь, почему мяч жёлтый? Чтобы я его видел. Но это не всегда помогает.", "Можем поговорить. Ты любишь бить справа или слева?", "Моя мама говорит, что я лучший. Она честный судья.", "Если что, я универсал. Умею всё, кроме тишины.", "Я уже придумал, как буду радоваться победе. Хочешь, покажу?", "Мяч круглый, корт прямой, а мы всё ещё в меню!" ],
    "kit": [ "Ух, какая форма! В ней я точно побегу быстрее.", "Мне идёт? Скажи, что идёт!" ], "rk": [ "Вот это ракетка! Дай ей мяч, дай ей мяч!" ], "poke": [ "Ай, щекотно!", "Эй! Я не кнопка!" ], "ok": [ "Погнали! Корт ждёт!" ],
    "win": [ "Давай!", "Да! Есть!", "Вот так вот!" ], "oops": [ "Ой! Ну бывает!", "Ха, это я для интриги!" ], "nice": [ "Ого! Красивый удар!", "Ну ты даёшь!" ],
    "up": [ "Мне сегодня так весело!", "Кажется, я поймал волну!", "Вот это игра! Давай ещё!" ], "down": [ "Ничего, сейчас разыграюсь!", "Ты в ударе! Но и я не сдаюсь!", "Так, пора доставать секретный план!" ], "vic": [ "Да! Какой матч! Давай ещё один!" ], "def": [ "Отличная игра! Но я требую реванш!" ]
  },
  "nika": {
    "hi": [ "Привет-привет! Я Ника. Догоняй!", "Ура, меня выбрали! Бежим?" ],
    "idle": [ "Я не могу стоять на месте! Можно, я побегаю?", "Пока ты думаешь, я мысленно пробежала марафон.", "Говорят, я быстрая. Просто мяч медленный.", "Спорим, я добегу до сетки раньше, чем ты нажмёшь кнопку?", "Тук-тук! Есть кто дома? Корт скучает!", "Мои кроссовки уже спрашивают, когда мы пойдём.", "Знаешь, какой мой любимый удар? Следующий!", "Ладно, ещё минутку. Одну. Маленькую." ],
    "kit": [ "Какой цвет! Меня будет видно из космоса!", "Мне нравится! Покрутиться?" ], "rk": [ "Лёгкая! Как раз для быстрых рук." ], "poke": [ "Хи-хи, перестань!", "Не поймаешь!" ], "ok": [ "Ура! Кто последний, тот собирает мячи!" ],
    "win": [ "Да! Да! Да!", "Есть!", "Успела!" ], "oops": [ "Ой-ой! Смешно вышло!", "Упс! Я слишком быстрая!" ], "nice": [ "Вау, здорово!", "Вот это да!" ],
    "up": [ "Ноги сами бегут!", "Мне так весело! Продолжаем!", "Поймай меня, если сможешь!" ], "down": [ "Ещё не вечер! Я только разогналась!", "Ну всё, включаю пятую скорость!", "Хорошо играешь! Мне нравится!" ], "vic": [ "Победа! Я сейчас улечу от радости!" ], "def": [ "Было так здорово! Ещё разок?" ]
  },
  "matteo": {
    "hi": [ "Чао! Я Маттео. Бью сильно, улыбаюсь ещё сильнее!", "О, мой друг! Пойдём, постучим по мячу!" ],
    "idle": [ "Пока ты думаешь, можно было приготовить пиццу. С сыром!", "Я тренируюсь каждый день. Особенно сильно тренирую обед.", "Мяч боится меня. А я боюсь пропустить ужин.", "Ты выбираешь, как моя бабушка выбирает помидоры. Долго, зато лучшие!", "Видишь эту руку? Она просит работу.", "Мой секрет? Паста, сон и удар справа.", "Я могу петь, пока ты выбираешь. Но лучше не надо.", "Мамма мия, корт остывает!" ],
    "kit": [ "Белиссимо! Я выгляжу как победитель!", "Вот теперь я красавец! Хотя я и был красавец." ], "rk": [ "О, эта ракетка понимает мою душу!" ], "poke": [ "Осторожно, тут мышцы!", "Ха-ха! Щекотно, перестань!" ], "ok": [ "Браво! Отличный выбор! Идём!" ],
    "win": [ "Браво!", "Да! Вот это сила!", "Андиамо!" ], "oops": [ "Мамма мия!", "Ха! Чуть-чуть перестарался!" ], "nice": [ "Браво! Как красиво!", "Вот это выстрел!" ],
    "up": [ "Рука горячая, как печь!", "Какой праздник! Продолжаем!", "Это вкуснее, чем десерт!" ], "down": [ "Спокойно! Сейчас будет вторая порция!", "Хорошо бьёшь! Кто тебя учил?", "Мне надо меньше пасты. Или больше!" ], "vic": [ "Победа! Всем пиццы, я угощаю!" ], "def": [ "Ты играешь как артист! Поздравляю!" ]
  },
  "sofia": {
    "hi": [ "Привет! Я София. Покажи точку, и я туда попаду.", "Рада тебя видеть! Я уже прицелилась." ],
    "idle": [ "Я посчитала всех зрителей. Дважды. Одного зовут Олег.", "Моё любимое место на корте? Самый край линии.", "Ты думаешь почти так же долго, как я целюсь.", "Однажды я попала мячом в яблоко на дереве. Было вкусно!", "Хочешь совет? Смотри на мяч. А сейчас смотри на меня!", "Я спокойна. Я очень спокойна. Ну пойдём уже!", "Говорят, терпение тоже удар. Тогда у меня эйс!", "Линия, угол, точка. А потом мороженое." ],
    "kit": [ "Точно в цель! Мне нравится.", "Красиво. Почти как мой удар по линии." ], "rk": [ "Баланс отличный. Беру!" ], "poke": [ "Эй, это не мишень!", "Ха! Точное попадание." ], "ok": [ "Отлично. Цель выбрана!" ],
    "win": [ "Точно!", "Да! В самую линию!", "Как задумано!" ], "oops": [ "Ой! Сантиметр! Один сантиметр!", "Ну вот, прицел сбился!" ], "nice": [ "Какая точность! Браво!", "Здорово сыграно!" ],
    "up": [ "Сегодня линии мои подруги!", "Всё идёт по плану. Я его даже записала!", "Как же приятно попадать!" ], "down": [ "Сейчас поправлю прицел, и держись!", "Ты меня удивляешь. И мне это нравится!", "Интересно! Становится жарко!" ], "vic": [ "Точно в цель! Спасибо за чудесный матч!" ], "def": [ "Ты попадаешь лучше меня. Научишь?" ]
  },
  "kenji": {
    "hi": [ "Привет! Я Кендзи. Верну любой мяч. Проверим?", "Здравствуй! Сегодня отличный день для тенниса." ],
    "idle": [ "Терпение тоже тренировка. Кажется, мы тренируемся уже час.", "Я могу ждать вечно. Но коленки уже нет.", "Однажды я отбивал мяч так долго, что он устал первым.", "Тихо. Слышишь? Это корт зовёт нас.", "Мудрый игрок не спешит. Но и не засыпает!", "Я отбил бы даже эту шутку. Но пропустил.", "Глубокий вдох. Выдох. И идём играть!", "Знаешь, что общего у меня и стены? Мы оба улыбаемся. Просто стена скромнее." ],
    "kit": [ "Новая форма, новая сила!", "О! Теперь я самый нарядный защитник." ], "rk": [ "Хорошая ракетка. Мы подружимся." ], "poke": [ "Защита пробита! Щекотно!", "Ха! Быстрые у тебя пальцы!" ], "ok": [ "Мудрый выбор! Вперёд!" ],
    "win": [ "Да! Терпение победило!", "Есть!", "Хорошо!" ], "oops": [ "Ого, стена дала трещину!", "Ой! Мяч оказался хитрее!" ], "nice": [ "Прекрасный удар! Уважаю!", "Вот это мастерство!" ],
    "up": [ "Я ещё даже не вспотел! Шучу, вспотел.", "Мяч сам ко мне приходит!", "Стена стоит крепко!" ], "down": [ "Дерево гнётся, но не ломается!", "Ты сегодня как ураган! Отлично!", "Хорошо. Теперь я проснулся!" ], "vic": [ "Какой прекрасный бой! Спасибо тебе!" ], "def": [ "Сегодня ученик я. Поздравляю!" ]
  },
  "amara": {
    "hi": [ "Хэй! Я Амара! Ближе к сетке, ближе к победе!", "Привет! Чувствуешь ритм?" ],
    "idle": [ "Тум, тум, та! Слышишь? Это моё сердце зовёт на корт!", "Пока ты выбираешь, я придумала танец. Смотри!", "Сетка мне как соседка. Я к ней всё время в гости хожу.", "Улыбнись! Вот, уже теплее стало!", "Если победим, танцуем вместе. Договорились?", "Я бы спела, но тогда улетят все птицы.", "Мяч у меня не отдыхает. И я не отдыхаю. Пойдём!", "Эй, ты ещё тут? Просыпайся, веселье начинается!" ],
    "kit": [ "Вау! Огонь, а не форма!", "В этом надо не играть, а танцевать! Хотя можно и то и другое." ], "rk": [ "Ммм, какая ракетка! Она поёт!" ], "poke": [ "Ха-ха-ха! Ещё раз, и я тоже начну!", "Эй, это мой танец!" ], "ok": [ "Да! Зажигаем!" ],
    "win": [ "Да! Вот это ритм!", "Вау! Давай!", "Красота!" ], "oops": [ "Ой! Сбилась с ритма!", "Ха-ха! Мяч решил погулять!" ], "nice": [ "Вау! Вот это красота!", "Потрясающе!" ],
    "up": [ "Музыка играет, а я танцую!", "Как хорошо жить! Как хорошо играть!", "Трибуны, хлопайте громче!" ], "down": [ "Ничего! Сейчас сменим музыку!", "Ух, как жарко на корте!", "Мне весело, даже когда трудно!" ], "vic": [ "Победа! Танцуют все!" ], "def": [ "Ты просто огонь! Обнимаю!" ]
  },
  "viktor": {
    "hi": [ "Добрый день. Я Виктор. Подаю быстро, шучу медленно.", "Привет! Не бойся, я добрый. Мяч нет." ],
    "idle": [ "Моя подача уже долетела. А мы ещё нет.", "Мне говорили: улыбайся. Вот. Я улыбаюсь.", "Я такой высокий, что погоду узнаю первым.", "Шутка. Приходит мяч к врачу, а врач говорит: следующий! Всё. Можно смеяться.", "По моим расчётам, ты выбираешь уже очень долго.", "Я однажды подал так сильно, что мяч попросил отпуск.", "Дома у меня есть кот. Он тоже отбивает лучше многих.", "Порядок такой: выбрать, выйти, победить. Мы застряли на первом." ],
    "kit": [ "Хорошая форма. Даже я почти затанцевал.", "Очень нарядно. Одобряю." ], "rk": [ "Крепкая ракетка. Мне очень нравится." ], "poke": [ "Это было неожиданно. И щекотно.", "Так. Я всё вижу." ], "ok": [ "Отлично. Начинаем веселье. Строго по плану." ],
    "win": [ "Да! Вот это подача судьбы!", "Есть!", "Отлично!" ], "oops": [ "Ошибка в расчётах!", "Хм! Мяч со мной не согласился!" ], "nice": [ "Очень сильно! Уважаю!", "Блестяще!" ],
    "up": [ "Я внутри очень радуюсь. Очень!", "Механизм работает отлично!", "Мой кот будет гордиться!" ], "down": [ "Хорошо. Включаю полную мощность!", "Ты молодец. Это даже немного обидно!", "План Б! Он тоже хороший!" ], "vic": [ "Победа! Смотри, я даже танцую! Почти!" ], "def": [ "Прекрасная работа! Жму руку!" ]
  },
  "isabel": {
    "hi": [ "Привет! Я Исабель. Начнём большой теннис?", "О, отличный вкус! Чемпионы выбирают чемпионов." ],
    "idle": [ "Мои кубки уже покрылись пылью, пока мы ждём.", "Хочешь секрет чемпионки? Я тоже боюсь. А потом улыбаюсь и бью.", "Я подписала автограф. Кому? Пока себе.", "Знаешь, что самое трудное в теннисе? Выбрать форму!", "Когда я была маленькой, я играла со стеной. Стена до сих пор ведёт.", "Главное, получать удовольствие. Остальное приложится!", "Арена полна, свет горит, а мы болтаем. Мне нравится!", "Оле! Ну что, выходим?" ],
    "kit": [ "В этом хоть сразу на финал!", "Королевский выбор!" ], "rk": [ "С такой ракеткой я бы и стену победила!" ], "poke": [ "Эй! Чемпионок не щекочут! Ладно, щекочут.", "Ха-ха! Ну хватит!" ], "ok": [ "Вперёд! За красивой игрой!" ],
    "win": [ "Вамос!", "Да! Вот так!", "Оле!" ], "oops": [ "Ай! Даже чемпионки ошибаются!", "Ха, вот это я выдала!" ], "nice": [ "Браво! Удар чемпиона!", "Какая красота!" ],
    "up": [ "Вот ради таких моментов я и играю!", "Слышишь трибуны? Это музыка!", "Ещё! Ещё! Не останавливайся!" ], "down": [ "Прекрасно! Люблю, когда трудно!", "Ты заставляешь меня играть лучше!", "Сейчас вспомню, за что мне дали кубок!" ], "vic": [ "Вамос! Какой матч! Спасибо, что играешь так здорово!" ], "def": [ "Сегодня чемпион ты. Но завтра я вернусь!" ]
  },
  "minem": {
    "hi": [ "О! Привет! А кем я сегодня буду?", "Привет, создатель! Только нос побольше не делай." ],
    "idle": [ "Можно мне суперсилу? Или хотя бы быстрые ноги?", "Ты рисуешь меня или пишешь картину для музея?", "Мне уже всё нравится. Честно! Ну почти всё.", "А зеркало тут есть? Я волнуюсь!", "Сделай меня красивым. Ещё красивее. Стоп! Хорошо.", "Кстати, я уже умею отбивать. В мечтах.", "Я тут подумал. Мы с тобой отличная команда!", "Ну как я? Только честно. Нет, лучше соври!" ],
    "kit": [ "Ого, какие цвета! Беру!", "В таком наряде только побеждать!" ], "rk": [ "Моя первая ракетка! Можно, я её назову?" ], "poke": [ "Эй, краска ещё не высохла!", "Ха-ха! Щекотно!" ], "ok": [ "Я готов! Веди меня на корт!" ],
    "hair": [ "Новая причёска! Ветер, дуй!", "Так, а расчёску мне дадут?", "Теперь меня и мама не узнает!" ], "wear": [ "Стильно! Солнце, выходи!", "На голове порядок. Теперь бы в голове!" ], "tall": [ "Ого, какой вид сверху!", "Я расту! Дотянусь до любого мяча!" ], "small": [ "Маленький, зато быстрый!", "Эй, а куда делся пол? А, вот он, близко!" ], "face": [ "О, новое лицо! Приятно познакомиться, я!", "Подожди, дай привыкнуть. Всё, привык!" ], "name": [ "Красивое имя! Так и вижу его на кубке!" ], "style": [ "Отличный стиль! Уже чувствую его в руках!" ],
    "win": [ "Да! Есть!", "Давай!", "Получилось!" ], "oops": [ "Ой! Я ещё учусь!", "Упс! Бывает!" ], "nice": [ "Вот это удар!", "Ого! Красиво!" ],
    "up": [ "Мы с тобой отличная команда!", "Вот это веселье!", "Кажется, у нас получается!" ], "down": [ "Не сдаёмся! Мы ещё покажем!", "Ничего, я в тебя верю!", "Сейчас разбегаюсь!" ], "vic": [ "Мы победили! Мы это сделали!" ], "def": [ "Хорошо сыграли! В следующий раз победим!" ]
  },
  "minef": {
    "hi": [ "О! Привет! А какой я сегодня буду?", "Привет, создатель! Сделай меня чемпионкой!" ],
    "idle": [ "Можно мне суперсилу? Или хотя бы быстрые ноги?", "Ты рисуешь меня или пишешь картину для музея?", "Мне уже всё нравится. Честно! Ну почти всё.", "А зеркало тут есть? Я волнуюсь!", "Сделай меня красивой. Ещё красивее. Стоп! Хорошо.", "Кстати, я уже умею отбивать. В мечтах.", "Я тут подумала. Мы с тобой отличная команда!", "Ну как я? Только честно. Нет, лучше соври!" ],
    "kit": [ "Ого, какие цвета! Беру!", "Вот это наряд! Хочу на обложку!" ], "rk": [ "Моя первая ракетка! Можно, я её назову?" ], "poke": [ "Эй, краска ещё не высохла!", "Ха-ха! Щекотно!" ], "ok": [ "Я готова! Веди меня на корт!" ],
    "hair": [ "Новая причёска! Ветер, дуй!", "Так, а расчёску мне дадут?", "Теперь меня и мама не узнает!" ], "wear": [ "Стильно! Солнце, выходи!", "На голове порядок. Теперь бы в голове!" ], "tall": [ "Ого, какой вид сверху!", "Я расту! Дотянусь до любого мяча!" ], "small": [ "Маленькая, зато быстрая!", "Эй, а куда делся пол? А, вот он, близко!" ], "face": [ "О, новое лицо! Приятно познакомиться, я!", "Подожди, дай привыкнуть. Всё, привыкла!" ], "name": [ "Красивое имя! Так и вижу его на кубке!" ], "style": [ "Отличный стиль! Уже чувствую его в руках!" ],
    "win": [ "Да! Есть!", "Давай!", "Получилось!" ], "oops": [ "Ой! Я ещё учусь!", "Упс! Бывает!" ], "nice": [ "Вот это удар!", "Ого! Красиво!" ],
    "up": [ "Мы с тобой отличная команда!", "Вот это веселье!", "Кажется, у нас получается!" ], "down": [ "Не сдаёмся! Мы ещё покажем!", "Ничего, я в тебя верю!", "Сейчас разбегаюсь!" ], "vic": [ "Мы победили! Мы это сделали!" ], "def": [ "Хорошо сыграли! В следующий раз победим!" ]
  }
};
const TALK_F = ['nika', 'sofia', 'amara', 'isabel'], TALK_M = ['leo', 'matteo', 'kenji', 'viktor'];
const Talk = {
  bag: {}, buf: {}, cur: null, last: -99,
  /* Чей голос: у восьми звёзд и своего игрока он собственный, остальным подбирается постоянный по имени */
  id(ch) { if (ch.id === 'mine') return ch.f ? 'minef' : 'minem'; if (TALK[ch.id]) return ch.id; const L = ch.f ? TALK_F : TALK_M; let h = 0; for (const c of ch.name || ch.short || '') h = (h * 31 + c.charCodeAt(0)) >>> 0; return L[h % L.length]; },
  get on() { return save.set.talk !== 'off'; },
  async load(id) { try { await People.one('t_' + id); } catch (e) { return; } const d = People.d['t_' + id]; if (!Snd.ctx || !d || this.buf[id]) return; this.buf[id] = 1; try { const s = atob(d.mp3), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); this.buf[id] = await Snd.ctx.decodeAudioData(u.buffer); this.lru = (this.lru || []).filter(x => x !== id).concat(id); while (this.lru.length > 5) this.buf[this.lru.shift()] = 0; } catch (e) { this.buf[id] = 0; } },
  line(id, k) { const L = TALK[id] && TALK[id][k]; if (!L) return null; const q = id + k; let b = this.bag[q]; if (!b || !b.length) { b = L.map((_, i) => i).sort(() => Math.random() - .5); if (b.length > 1 && b[b.length - 1] === this['l' + q]) b.unshift(b.pop()); this.bag[q] = b; } const i = this['l' + q] = b.pop(); return { k: k + i, t: L[i] }; },
  get now() { return performance.now() / 1000; },
  /* Сказать фразу. o.wait — после судьи и комментатора, o.pan — откуда слышно, o.vol. Возвращает { t, dur, at } */
  say(id, k, o = {}) {
    if (!this.on) return null; const L = this.line(id, k); if (!L) return null; const d = People.d['t_' + id], e = d && d.t[L.k], b = this.buf[id]; let at = o.at || 0, dur = 1.1 + L.t.length * .055, voiced = false; this.load(id);
    if (Snd.ctx && Snd.ctx.state === 'running' && b && b.duration && e && save.set.talk === 'voice') {
      const c = Snd.ctx, t0 = c.currentTime; if (o.wait) at = Math.max(at, (Snd.q || 0) - t0 + .2); if (at > 5) return null; if (!o.wait) this.stop(); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = (o.vol || 1) * 1.05; let out = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -.8, .8); g.connect(p); out = p; } s.connect(g); out.connect(Snd.pvox); s.start(t0 + at, Math.max(0, e[0] - .02), e[1] + .06); this.node = s; dur = e[1]; voiced = true; if (o.hold) Snd.q = Math.max(Snd.q || 0, t0 + at + dur + .08); if (Snd.nodes) Snd.nodes.push(s);
    }
    this.n = (this.n || 0) + 1; this.cur = { id, who: o.who, from: this.now + at, dur, voiced, e: voiced ? [d.e, e[0]] : null, t: L.t }; this.last = this.now; return { t: L.t, dur, at };
  },
  stop() { if (this.node) { try { this.node.stop(); } catch (e) { } this.node = null; } this.cur = null; },
  /* Насколько открыт рот у говорящего: 0 — молчит */
  mouth(who) { const c = this.cur; if (!c || c.who !== who) return 0; const t = this.now - c.from; if (t < 0 || t > c.dur) return 0; if (!c.e) return .25 + .5 * Math.abs(Math.sin(t * 11)); return .12 + (+c.e[0][Math.floor((c.e[1] + t) * 25)] || 0) / 9; }
};
/* Теннисист на экране выбора и в редакторе: здоровается, шутит, реагирует на каждую мелочь */
const Buddy = {
  t: 0, next: 9, act: '', actT: 0, cool: 0, key: '',
  get on() { return App.prevOn && App.prev && PREV.includes(UI.cur); }, get zoomed() { return UI.cur === 'pick' || UI.cur === 'creator'; },
  get id() { return UI.cur === 'creator' ? ((UI.mk || {}).f ? 'minef' : 'minem') : Talk.id(App.prev.ch); },
  do(a, sec) { this.act = a; this.actT = sec || 2.6; },
  say(k, act, force) { if (!this.on || (!force && (this.cool > 0 || this.busy))) return false; const r = Talk.say(this.id, k, { who: 'buddy' }); if (!r) { if (act) this.do(act); return false; } this.show(r.t, r.dur); if (act) this.do(act, Math.max(2, r.dur)); this.cool = r.dur + 1.2; this.next = this.t + r.dur + rnd(8, 12); return true; },
  get busy() { const c = Talk.cur; return !!c && c.who === 'buddy' && Talk.now < c.from + c.dur; },
  show(t, d) { const e = $('#talk'), n = UI.cur === 'creator' ? '' : App.prev.ch.name.split(' ')[0]; e.innerHTML = `${n ? `<b>${esc(n)}</b>` : ''}<p>${esc(t)}</p>`; e.hidden = false; void e.offsetWidth; e.classList.add('on'); this.hideT = Math.max(2.2, d + 1.1, t.length * .06); },
  hide() { const e = $('#talk'); if (!e.hidden) { e.classList.remove('on'); e.hidden = true; } this.hideT = 0; },
  touch() { if (!this.zoomed) { this.t = 0; this.next = rnd(22, 36); return; } this.t = 0; this.next = Math.max(8, this.cool + 7); },
  event(a, v) { // что изменил игрок
    this.touch(); const go = (k, act) => setTimeout(() => this.say(k, act), 260);
    if (a === 'kit' || (a.startsWith('mk') && a === 'mk:body')) { if (rnd() < .5) this.spin = 1; go('kit', this.spin ? '' : 'flex'); } else if (a === 'racket' || a === 'mkrack') go('rk', 'spin'); else if (a === 'mk:hair' || a === 'mk:hc') go('hair', 'hair'); else if (a === 'mk:wear' && +v) go('wear', 'five'); else if (a === 'mk:face' || a === 'mk:tone' || a === 'mk:f') go('face', 'watch'); else if (a === 'mk:style') go('style', 'fist');
  },
  poke() { this.touch(); this.say('poke', 'laugh', true); },
  bye() { if (!this.on) return; this.say('ok', 'fist', true); this.hide(); },
  frame(dt, s) {
    if (!this.on) { if (this.key) { this.key = ''; this.zoom = 0; document.body.classList.remove('chat'); this.hide(); } return ''; } this.t += dt; this.cool = Math.max(0, this.cool - dt); this.actT -= dt; if (this.actT <= 0) this.act = ''; if (this.hideT) { this.hideT -= dt; if (this.hideT <= 0) this.hide(); }
    const key = (UI.cur === 'creator' ? 'c' : UI.cur === 'pick' ? 'p' : 'h') + this.id; if (key !== this.key) { this.key = key; this.greet = .55; this.t = 0; this.cool = 0; this.hide(); if (Talk.cur && Talk.cur.who === 'buddy') Talk.stop(); Talk.load(this.id); } if (this.greet) { this.greet -= dt; const d = Talk.buf[this.id]; if (this.greet <= 0) { if (save.set.talk === 'voice' && Snd.ctx && !(d && d.duration) && this.greet > -2.5) this.greet -= 0; else { this.greet = 0; const hub = !this.zoomed; if (!hub || !this.met) this.say('hi', 'wave', true); if (hub) { this.met = 1; this.next = this.t + rnd(20, 34); } } } }
    if (!this.greet && this.t > this.next) { this.say('idle', pick(['think', 'shrug', 'stretch', 'dance', 'flex', 'watch', 'laugh', 'point', 'spin', 'hop'])); this.next = this.t + (this.zoomed ? rnd(11, 16) : rnd(26, 45)); }
    // стоит лицом к игроку, а не крутится как манекен; форму показывает со всех сторон сам
    const r = s.root.rotation; if (this.spin) { this.spin -= dt / 1.7; if (this.spin <= 0) this.spin = 0; } const want = -.26 + Math.sin(this.wob = (this.wob || 0) + dt * .5) * .10; if (App.drag) this.free = 2.6; else if (this.free > 0) this.free -= dt; else { let d = want - r.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.y += d * Math.min(1, dt * 4.5); } s.spinY = this.spin ? smooth(1 - this.spin) * 6.28319 : 0;
    this.zoom = damp(this.zoom || 0, $('#talk').hidden || this.spin || !this.zoomed ? 0 : 1, 3.6, dt); document.body.classList.toggle('chat', !$('#talk').hidden);
    const e = $('#talk'); if (!e.hidden) { const c = W3.cam; this.bh = 70 + e.offsetHeight + 26; _t2.set(0, 1.89 * s.ch.h / 1.83, 8.4).project(c); const w = e.offsetWidth, h = e.offsetHeight, por = innerWidth < innerHeight, x = (_t2.x * .5 + .5) * innerWidth, y = (.5 - _t2.y * .5) * innerHeight; e.style.left = clamp(x - w * .5, 10, innerWidth - w - 10) + 'px'; e.style.top = Math.max(por ? 74 : 70, y - h - 16) + 'px'; }
    return this.act;
  }
};

/* ============================ 13. МОНЕТЫ, ДОСТИЖЕНИЯ, МАГАЗИН, ПРОФИЛЬ ============================ */
const tourWins = id => ((save.tours[id] || {}).won || 0);
const ACH = [
  { id: 'win1', n: 'Первая победа', d: 'Выиграть матч', c: 50, p: () => [save.wins, 1] },
  { id: 'ace1', n: 'Первый эйс', d: 'Подать навылет', c: 50, p: () => [save.aces, 1] },
  { id: 'win10', n: 'Вошёл во вкус', d: '10 побед', c: 150, p: () => [save.wins, 10] },
  { id: 'win50', n: 'Ветеран корта', d: '50 побед', c: 600, p: () => [save.wins, 50] },
  { id: 'ace25', n: 'Пушка', d: '25 эйсов', c: 250, p: () => [save.aces, 25] },
  { id: 'srv200', n: 'Двести!', d: 'Подача от 200 км/ч', c: 200, p: () => [save.st.srvMax, 200] },
  { id: 'rally20', n: 'Железные нервы', d: 'Розыгрыш в 20 ударов', c: 120, p: () => [save.bestRally, 20] },
  { id: 'drop10', n: 'Мягкие руки', d: '10 укороченных ударов', c: 100, p: () => [save.st.drops, 10] },
  { id: 'smash10', n: 'Сверху вниз', d: '10 смэшей', c: 120, p: () => [save.st.smash, 10] },
  { id: 'dry', n: 'Всухую', d: 'Выиграть сет, не отдав ни гейма', c: 200, p: () => [save.st.dry, 1] },
  { id: 'streak5', n: 'Не остановить', d: '5 побед подряд в дуэлях', c: 250, p: () => [Math.max(save.streak, save.st.streak || 0), 5] },
  { id: 'cups300', n: 'Коллекционер', d: '300 кубков в дуэлях', c: 300, p: () => [save.cupsBest, 300] },
  { id: 'pro', n: 'Профессионал', d: 'Победа на профессиональной сложности', c: 400, p: () => [save.st.pro, 1] },
  { id: 't_club', n: 'Хозяин клуба', d: 'Выиграть «Кубок клуба»', c: 200, p: () => [tourWins('club'), 1] },
  { id: 't_clay', n: 'Король грунта', d: 'Выиграть «Грунтовую серию»', c: 250, p: () => [tourWins('clay'), 1] },
  { id: 't_grass', n: 'Травяной мастер', d: 'Выиграть «Травяной Мастерс»', c: 300, p: () => [tourWins('grass'), 1] },
  { id: 't_final', n: 'Чемпион чемпионов', d: 'Выиграть «Финал чемпионов»', c: 500, p: () => [tourWins('final'), 1] },
  { id: 't_all', n: 'Большой шлем', d: 'Победа в каждом турнире', c: 800, p: () => [TOURS.filter(t => tourWins(t.id)).length, TOURS.length] },
  { id: 'career', n: 'Вершина мира', d: 'Пройти карьеру до конца', c: 700, p: () => [Math.max(save.career.max || 0, save.career.tier), CAREER.length] },
  { id: 'shop', n: 'Модник', d: 'Купить 5 вещей в магазине', c: 100, p: () => [Meta.bought(), 5] }
];
const Meta = {
  LISTS: { rackets: RACKETS, kits: KITS, bands: BANDS, balls: BALLS }, SLOT: { rackets: 'racket', kits: 'kit', bands: 'band', balls: 'ball' },
  has(k, i) { const q = this.LISTS[k][i]; return !!q && (q.mine ? !!save.mine : q.gold ? !!save.gold : !q.price || save.own[k].includes(i)); },
  bought() { return Object.keys(this.LISTS).reduce((a, k) => a + this.LISTS[k].filter((q, i) => q.price && save.own[k].includes(i)).length, 0); },
  buy(v) {
    const [k, n] = v.split(':'), i = +n, q = this.LISTS[k][i]; if (!q || this.has(k, i) || save.coins < q.price) return false;
    save.coins -= q.price; save.st.spent += q.price; save.own[k].push(i); this.wear(v); Snd.jingle(true); this.check(); persist(); return true;
  },
  wear(v) { const [k, n] = v.split(':'), i = +n; if (!this.has(k, i)) return; save.me[this.SLOT[k]] = i; persist(); },
  /* Проверяет достижения, начисляет монеты, показывает уведомления */
  check(quiet) {
    const got = []; for (const a of ACH) { if (save.ach[a.id]) continue; const [x, y] = a.p(); if (x >= y) { save.ach[a.id] = 1; save.coins += a.c; got.push(a); } }
    if (got.length) { persist(); if (!quiet) got.forEach((a, i) => setTimeout(() => UI.toast(a), 500 + i * 2600)); } return got;
  },
  /* Итоги матча: накопленная статистика и заработок */
  match(m, win, news) {
    const p = m.pl[0].stats, s = save.st, S = m.score, g = m.o.fmt.alt ? 0 : m.o.fmt.games;
    s.matches++; s.pts += p.pts; s.games += p.games; s.df += p.df; s.winners += p.win; s.fsIn += p.fsIn; s.fsTot += p.fsTot; s.drops += p.drops; s.smash += p.smash; if (!m.o.fmt.alt) s.sets += S.won[0];
    s.srvMax = Math.max(s.srvMax, p.srv); s.streak = Math.max(s.streak || 0, save.streak); if (g && S.sets.some(q => q[0] >= g && q[1] === 0)) s.dry++; if (win && m.o.level >= 1.85) s.pro++;
    const long = g ? clamp(S.sets.reduce((a, q) => a + q[0] + q[1], 0) / 5, 1, 3) : 1, c = Math.round((win ? 35 + (m.o.level || 0) * 25 : 14) * long + p.aces * 3) * GE.x('coins');
    save.coins += c; news.push(`Монеты: +${c}${GE.x('coins') > 1 ? ` (ивент ×${GE.x('coins')})` : ''}`); for (const a of this.check()) news.push(`Достижение «${a.n}»: +${a.c} монет`);
  }
};
const coin = n => `<span class="coin"><i></i>${n}</span>`;
const ICON = {
  rackets: q => `<svg viewBox="0 0 80 80"><g transform="rotate(38 40 40)"><ellipse cx="40" cy="26" rx="16" ry="21" fill="#fff8" stroke="${hex(q.c)}" stroke-width="5"/><path d="M30 12v28M36 7v38M42 7v38M48 11v30M25 20h30M24 27h32M26 34h28" stroke="#8a968f"/><path d="M32 44l6 12M48 44l-6 12" stroke="${hex(q.c)}" stroke-width="4"/><path d="M40 55v22" stroke="#22282b" stroke-width="7"/></g></svg>`,
  kits: q => `<svg viewBox="0 0 80 80"><path d="M28 8l12 6 12-6 17 11-7 13-8-4v24H26V28l-8 4-7-13z" fill="${hex(q.shirt)}" stroke="#0003"/><path d="M28 8l12 6 12-6 3 2-15 9-15-9z" fill="${hex(q.acc)}"/><path d="M26 54h28l3 19H43l-3-11-3 11H23z" fill="${hex(q.shorts)}" stroke="#0003"/></svg>`,
  bands: q => q.c === null ? '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="22" fill="none" stroke="#9fb3aa" stroke-width="5"/><path d="M24 56l32-32" stroke="#9fb3aa" stroke-width="5"/></svg>' : `<svg viewBox="0 0 80 80"><rect x="10" y="25" width="28" height="30" rx="8" fill="${hex(q.c)}" stroke="#0004"/><rect x="42" y="25" width="28" height="30" rx="8" fill="${hex(q.c)}" stroke="#0004"/><path d="M10 40h28M42 40h28" stroke="#0002" stroke-width="3"/></svg>`,
  balls: q => `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="26" fill="${q.c}" stroke="#0003"/><path d="M20 24c14 8 14 24 0 32M60 24c-14 8-14 24 0 32" fill="none" stroke="#fff" stroke-width="4"/></svg>`
};
Object.assign(UI, {
  toast(a, h) { const e = $('#toast'); e.innerHTML = `<b>${h || 'Достижение'}: ${esc(a.n)}</b><span>${esc(a.d)}</span>${coin('+' + a.c)}`; e.className = 'on'; Snd.jingle(true); clearTimeout(this.tT); this.tT = setTimeout(() => { e.className = ''; }, 2400); },
  menu() {
    App.demo(); const n = save.wins + save.losses, s = CAREER[save.career.tier], done = ACH.filter(a => save.ach[a.id]).length, tw = TOURS.reduce((a, t) => a + tourWins(t.id), 0);
    const ti = (go, t, sub, cls = '') => `<button class="tile ${cls}" data-act="go" data-arg="${go}"><b>${t}</b><span>${sub}</span></button>`;
    this.show('menu', `<nav class="mainmenu"><div class="logo small"><span>TENNIS</span><strong>CHAMPIONS</strong><em>3D</em></div>
      <button class="mecard" data-act="go" data-arg="profile">${face(charById(save.me.char), 'mid')}<span><b>${esc(save.name || 'Игрок')}</b><small>${n ? `Побед ${save.wins} из ${n}` : 'Первый матч ещё впереди'}</small></span>${coin(save.coins)}</button>
      <div class="tiles">${ti('play', 'ИГРАТЬ', 'Дуэль, быстрый матч, вдвоём', 'play')}${ti('career', 'КАРЬЕРА', s ? s.n : 'Пройдена')}${ti('tours', 'ТУРНИРЫ', save.tour ? 'Идёт: ' + ROUNDS[save.tour.round].toLowerCase() : tw ? `Титулов: ${tw}` : '4 турнира')}${ti('training', 'ТРЕНИРОВКА', 'Подача и удары')}${ti('shop', 'МАГАЗИН', 'Форма и ракетки')}${ti('profile', 'ПРОФИЛЬ', 'Статистика')}${ti('achievements', 'ДОСТИЖЕНИЯ', `${done} из ${ACH.length}`)}${ti('settings', 'НАСТРОЙКИ', 'Графика, звук, кнопки')}${ti('title', 'ВЫХОД В МЕНЮ', 'На заставку', 'quiet')}</div>
      <div class="foot">${btn('go', 'Как играть', 'link', 'help')}</div></nav>`);
  },
  profile() {
    App.demo(); const s = save.st, n = save.wins + save.losses, pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—', ti = (v, t) => `<div class="num"><b>${v}</b><span>${t}</span></div>`, tw = TOURS.reduce((a, t) => a + tourWins(t.id), 0), A = ACH.filter(a => save.ach[a.id]), c = charById(save.me.char);
    this.show('profile', head('Профиль', 'menu', coin(save.coins)) + `<div class="prof"><section class="panel pcard">${face(c, 'huge')}<label for="pname">Имя игрока</label><input id="pname" type="text" maxlength="16" autocomplete="off" placeholder="Игрок" value="${esc(save.name)}"><p>${esc(c.name)} · ${c.style}</p>${btn('pickme', 'Сменить теннисиста', 'wide', 'profile')}</section>
      <section class="panel"><h3>Матчи</h3><div class="nums">${ti(save.wins, plural(save.wins, 'победа', 'победы', 'побед'))}${ti(save.losses, plural(save.losses, 'поражение', 'поражения', 'поражений'))}${ti(pc(save.wins, n), 'выигранных матчей')}${ti(tw, plural(tw, 'турнир выигран', 'турнира выиграно', 'турниров выиграно'))}${ti(save.cups, plural(save.cups, 'кубок', 'кубка', 'кубков') + ' в дуэлях')}${ti('№ ' + Rank.me(), 'в мировом рейтинге')}${ti(s.dw || 0, 'парных побед')}${ti((save.st.stl || 0), 'титулов в сезонах')}${ti(s.games, plural(s.games, 'гейм выигран', 'гейма выиграно', 'геймов выиграно'))}</div></section>
      <section class="panel"><h3>Лучшие результаты</h3><div class="nums">${ti(s.srvMax || '—', 'км/ч, подача')}${ti(save.maxSpeed || '—', 'км/ч, самый быстрый удар')}${ti(save.bestRally || '—', plural(save.bestRally, 'удар', 'удара', 'ударов') + ' в розыгрыше')}${ti(save.aces, plural(save.aces, 'эйс', 'эйса', 'эйсов'))}${ti(pc(s.fsIn, s.fsTot), 'первых подач в корте')}${ti(s.winners, plural(s.winners, 'удар', 'удара', 'ударов') + ' навылет')}</div><p>Рекорды тренировок: подача ${save.records.serve}, удары ${save.records.machine}, розыгрыш ${save.records.rally}.</p></section>
      <section class="panel"><h3>Достижения <em>${A.length} из ${ACH.length}</em></h3>${A.length ? `<ul class="alist">${A.slice(-4).reverse().map(a => `<li><b>${a.n}</b><span>${a.d}</span></li>`).join('')}</ul>` : '<p>Пока пусто. Начните с первой победы.</p>'}${btn('go', 'Все достижения', 'wide', 'achievements')}</section></div>`);
  },
  achievements() {
    App.demo(); const D = ACH.filter(a => save.ach[a.id]).length;
    this.show('achievements', head('Достижения', 'menu', `<span class="hinfo">${D} из ${ACH.length}</span>` + coin(save.coins)) + `<ul class="achs">${ACH.map(a => { const [x, y] = a.p(), ok = save.ach[a.id]; return `<li class="${ok ? 'ok' : ''}"><i>${ok ? '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4"/></svg>' : ''}</i><div><b>${a.n}</b><span>${a.d}</span><u><s style="width:${clamp(x / y) * 100}%"></s></u><small>${ok ? 'Получено' : `${Math.min(x, y)} из ${y}`}</small></div>${coin(a.c)}</li>`; }).join('')}</ul>`);
  },
  shop() {
    App.demo(); const T1 = { rackets: 'Ракетки', kits: 'Форма', bands: 'Напульсники', balls: 'Мячи' }, k = this.shopTab || 'rackets', L = Meta.LISTS[k], cur = save.me[Meta.SLOT[k]] || 0;
    this.show('shop', head('Магазин', 'menu', coin(save.coins)) + `<div class="shoptabs">${seg('tab', Object.entries(T1), k)}</div><div class="goods">${L.map((q, i) => {
      if (q.mine) return ''; const own = Meta.has(k, i), on = cur === i, id = k + ':' + i;
      return `<div class="good ${on ? 'on' : ''}">${ICON[k](q)}<b>${q.n}</b>${on ? '<span class="st">Выбрано</span>' : own ? btn('wear', 'Выбрать', 'wide', id) : q.gold ? '<span class="st">Награда за карьеру</span>' : `<button class="btn main wide" data-act="buy" data-arg="${id}" ${save.coins < q.price ? 'disabled' : ''}>${save.coins < q.price ? `Не хватает ${q.price - save.coins}` : `Купить ${coin(q.price)}`}</button>`}</div>`;
    }).join('')}</div><p class="shopnote">Монеты дают за матчи, тренировки и достижения. Настоящих денег в игре нет. Вещи меняют только внешний вид.</p>`);
  },
  repBar(m) { const e = $('#rep'); if (!m) { e.hidden = true; return; } e.hidden = false; const h = m.rep && m.rep.hk; if (h) { const mm = Math.max(1, Math.round(Math.abs(h.d) * 1000)), t = mm < 1000 ? mm + ' мм' : (mm / 1000).toFixed(1).replace('.', ',') + ' м'; e.innerHTML = `<b>ПРОВЕРКА МЯЧА</b>${m.rep.hold ? `<strong class="${h.d >= 0 ? 'in' : 'out'}">${h.d >= 0 ? 'В КОРТЕ' : 'АУТ'}</strong><span>${h.d >= 0 ? 'Запас' : 'Не хватило'}: ${t}</span>` : ''}<button data-act="repstop">Закрыть</button>`; return; } e.innerHTML = `<b>ПОВТОР</b><button data-act="repcam">Камера: ${REP_CAMS[m.rep.cam]}</button><button data-act="repstop">Закрыть</button>`; },
  /* --- редактор расположения кнопок --- */
  edit() {
    Pad.edit = true; this.eSel = null; document.body.classList.add('touch', 'editing');
    this.show('edit', `<div class="editbar"><h3>Перетащите кнопки пальцем</h3><p id="ename">Коснитесь кнопки, чтобы изменить её размер. Раскладка для ${Pad.key === 'por' ? 'вертикального' : 'горизонтального'} экрана.</p><input id="esize" type="range" min=".85" max="1.5" step=".05" value="1" disabled aria-label="Размер выбранной кнопки"><div class="pair">${btn('editdone', 'ГОТОВО', 'main')}${btn('editreset', 'Вернуть как было')}</div></div>`);
    document.body.classList.add('touch'); $('#pad1').hidden = false; Input.pads[0].apply();
  },
  editPick(t) {
    this.eSel = t; const q = (save.set.pos[Pad.key] || {})[t], r = $('#esize'); if (!r) return; r.disabled = false; r.value = q ? q.s : 1;
    $('#ename').textContent = 'Размер: ' + { joy: 'джойстик', flat: 'удар', top: 'топспин', slice: 'резаный', lob: 'свеча', drop: 'укороченный', run: 'бег' }[t];
    document.querySelectorAll('.pad .sel').forEach(x => x.classList.remove('sel')); Input.pads[0].item(t).classList.add('sel');
  },
  editSize(v) {
    const t = this.eSel; if (!t) return; const P = save.set.pos[Pad.key] = save.set.pos[Pad.key] || {};
    if (!P[t]) { const r = Input.pads[0].item(t).getBoundingClientRect(); P[t] = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight, s: 1 }; } P[t].s = v; Input.pads[0].apply(); persist();
  },
  editOff() { Pad.edit = false; document.body.classList.remove('editing'); document.querySelectorAll('.pad .sel').forEach(x => x.classList.remove('sel')); },
  editDone() { this.editOff(); this.settings(); }
});
Pad.ITEMS = ['joy', 'flat', 'top', 'slice', 'lob', 'drop', 'run'];
for (const k of ['kits', 'rackets', 'bands', 'balls']) if (!Array.isArray(save.own[k])) save.own[k] = [];
/* Игрокам со старыми сохранениями достижения засчитываются сразу */
Meta.check(true);

/* ============================ 14. МИРОВОЙ РЕЙТИНГ, СОПЕРНИКИ, СЕЗОНЫ ============================ */
const NAT = [['ИТА', 'Лука Энцо', 'Кьяра Элена', 'Ромальди Вентресси Каластри'], ['ФРА', 'Реми Тео', 'Люси Манон', 'Дюваллон Террасье Моренваль'], ['ИСП', 'Хавьер Альваро', 'Лусия Инес', 'Монтальбес Сорренья Агирральде'], ['ГЕР', 'Йонас Феликс', 'Лена Клара', 'Вайсбах Крюгерман Эберштайн'], ['США', 'Кайл Мейсон', 'Хейли Брук', 'Уитлок Харгрейв Стоунбридж'], ['БРА', 'Тьяго Рафаэл', 'Бьянка Лариса', 'Соузелли Перейрас Кампозо'], ['ЯПО', 'Рио Дайчи', 'Аои Мика', 'Курохаси Такамия Нодзава'], ['ПОЛ', 'Якуб Матеуш', 'Зофия Ола', 'Вильчек Жемойтель Гродзиц'], ['СЕР', 'Милош Стефан', 'Мила Йована', 'Радошич Влаинич Брканович'], ['АВС', 'Ноа Лиам', 'Руби Исла', 'Торнбери Маккалистер Уоррингтон'], ['РОМ', 'Раду Андрей', 'Иоана Дана', 'Чобану Ротару Мунтяну'], ['ШВЕ', 'Нильс Эмиль', 'Астрид Фрейя', 'Сьёгрен Хольмквист Далгорд']];
const Rank = {
  L: null, by: {},
  /* Сто теннисистов: 15 знакомых и 85 созданных по постоянному «зерну», поэтому список у всех одинаковый */
  init() {
    let q = 20260; const R1 = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, L = [], add = (c, r) => L.push({ c, r0: Math.round(r) }), pw = c => c.spd + c.pow + c.acc + c.sta;
    CHARS.concat(CAREER.flatMap(s => s.foes).filter(f => f.id.startsWith('x_'))).forEach(c => add(c, 1140 + (pw(c) - 20) * 62));
    for (let i = 0; i < 85; i++) {
      const b = Math.floor(i / 12), N = NAT[i % 12], f = (i + b) % 2, r = 1990 - i * 11.8 + (R1() - .5) * 60, fn = N[f ? 2 : 1].split(' ')[(b >> 1) % 2], sn = N[3].split(' ')[b % 3], sum = clamp(20 + (r - 1140) / 62, 18, 35), S = STYLES[Math.floor(R1() * 5)], w = S[2], hs = FACES[f ? 'f' : 'm'], v = k => clamp(Math.round(sum * w[k] / 28 + (R1() - .5) * 1.2), 3, 10);
      add({ id: 'g' + i, hd: hs[Math.floor(R1() * hs.length)], f: f ? 1 : undefined, name: fn + ' ' + sn, short: sn, cc: N[0], style: S[0], ai: S[1], spd: v('spd'), pow: v('pow'), acc: v('acc'), sta: v('sta'), h: Math.round((f ? 1.70 + R1() * .13 : 1.80 + R1() * .17) * 100) / 100, kit: Math.floor(R1() * 8) }, r);
    }
    this.L = L; L.forEach((e, i) => { e.i = i; this.by[e.c.id] = e; }); const W = save.world; if (!W || !Array.isArray(W.r) || W.r.length !== L.length) save.world = { r: L.map(e => e.r0), me: Math.round(1000 + save.career.tier * 110 + Math.min(save.wins, 40) * 5), peak: 0, best: 0, log: [], n: 0 }; this.note();
  },
  r(e) { return save.world.r[e.i]; },
  lv(r) { return clamp((r - 1400) / 430, -.85, 1.6); },
  /* Таблица: тот, за кого вы играете, представлен вашей строкой */
  table() { const L = this.L.filter(e => e.c.id !== save.me.char).map(e => ({ c: e.c, r: this.r(e) })); L.push({ me: 1, c: charById(save.me.char), r: save.world.me }); L.sort((a, b) => b.r - a.r || (a.me ? -1 : 1)); L.forEach((x, i) => { x.n = i + 1; }); return L; },
  me() { return this.table().find(x => x.me).n; },
  of(id) { const x = this.table().find(q => !q.me && q.c.id === id); return x ? x.n : 0; },
  note() { const W = save.world, n = this.me(); W.peak = Math.max(W.peak, W.me); W.best = W.best ? Math.min(W.best, n) : n; return n; },
  /* Пересчёт как в шахматах: победа над сильным даёт много, над слабым — мало */
  match(op, win, level, dom) {
    const W = save.world, e = this.by[op.id], or = Math.min(e ? this.r(e) : 1200, 1200 + level * 470), ex = 1 / (1 + Math.pow(10, (or - W.me) / 400)), d = Math.round(36 * (1 + .25 * dom) * ((win ? 1 : 0) - ex)) || (win ? 1 : -1), was = this.me(); W.me = Math.max(600, W.me + d); W.n++; if (e) W.r[e.i] = clamp(W.r[e.i] - Math.round(d * .6), 700, 2500);
    this.drift(14); const now = this.note(); W.h = (Array.isArray(W.h) ? W.h : []); W.h.push(W.me); if (W.h.length > 120) W.h.shift(); W.log.unshift([op.short, win ? 1 : 0, d, now]); W.log.length = Math.min(W.log.length, 20); return { d, was, now };
  },
  /* Остальные тоже играют между собой */
  drift(n) { const W = save.world, S = this.L.slice().sort((a, b) => this.r(b) - this.r(a)); for (let k = 0; k < n; k++) { const i = Math.floor(rnd(S.length - 9)), a = S[i], b = S[i + 1 + Math.floor(rnd(8))], ex = 1 / (1 + Math.pow(10, (this.r(b) - this.r(a)) / 400)), w = rnd() < ex ? 1 : 0, d = Math.round(16 * (w - ex)); W.r[a.i] = clamp(W.r[a.i] + d, 700, 2500); W.r[b.i] = clamp(W.r[b.i] - d, 700, 2500); } }
};
const Rivals = {
  get(id) { return save.riv[id]; },
  add(ch, win, sc, tag) { const q = save.riv[ch.id] = save.riv[ch.id] || { n: ch.name, s: ch.short, w: 0, l: 0, h: [] }; q.n = ch.name; q.s = ch.short; win ? q.w++ : q.l++; q.t = (save.rivT = (save.rivT || 0) + 1); q.h.unshift([win ? 1 : 0, sc, tag]); q.h.length = Math.min(q.h.length, 8); return q; },
  heat: q => (q.w + q.l) + 2 * Math.min(q.w, q.l),
  list() { return Object.entries(save.riv).map(([id, q]) => Object.assign({ id }, q)).sort((a, b) => this.heat(b) - this.heat(a) || b.t - a.t); },
  level(q) { const n = q.w + q.l; return n >= 6 && Math.min(q.w, q.l) >= 2 ? 'Главный соперник' : n >= 4 ? 'Давний соперник' : n >= 2 ? 'Знакомый соперник' : 'Одна встреча'; },
  line(R) { const l = R.last, s = `Встреча №${R.n + 1}. `; return s + (R.w === R.l ? 'Счёт встреч равный: сегодня кто-то выйдет вперёд.' : l === 0 && R.l > R.w ? 'Время реванша.' : l === 0 ? 'В прошлый раз удача отвернулась.' : R.w >= R.l + 3 ? 'Соперник очень хочет прервать вашу серию.' : l === 1 ? 'Прошлая встреча осталась за вами.' : 'Спор продолжается.'); },
  info(ch) { const q = this.get(ch.id); return q ? { n: q.w + q.l, w: q.w, l: q.l, last: q.h[0] && q.h[0][0], k: this.level(q) } : { n: 0, w: 0, l: 0 }; }
};
const SEASON = [
  { n: 'Кубок побережья', court: 'hard', p: 250, m: 'Январь' }, { n: 'Синий опен', court: 'hard', p: 500, m: 'Март' }, { n: 'Грунтовая неделя', court: 'clay', p: 250, m: 'Апрель' }, { n: 'Большой грунт', court: 'clay', p: 1000, m: 'Май' },
  { n: 'Садовый кубок', court: 'grass', p: 500, m: 'Июнь' }, { n: 'Большая трава', court: 'grass', p: 1000, m: 'Июль' }, { n: 'Осенний хард', court: 'hard', p: 500, m: 'Сентябрь' }, { n: 'Итоговый чемпионат', court: 'arena', p: 1500, m: 'Ноябрь', top: 8 }
];
const AWARD = [[1, 'Теннисист года', 1000, 5], [3, 'Призёр сезона', 500, 3], [8, 'Элита сезона', 300, 2], [20, 'Прорыв сезона', 150, 1], [999, 'Участник сезона', 60, 0]];
const SDIF = [['Легче', -.55], ['Обычная', -.15], ['Профи', .2]];
const newSeason = n => ({ n, i: 0, pts: 0, w: 0, l: 0, race: {}, ev: null, res: [], dif: 0 });
const Season = {
  get s() { return save.season || (save.season = newSeason(1)); },
  race() { const s = this.s, L = Rank.L.filter(e => e.c.id !== save.me.char).map(e => ({ c: e.c, p: s.race[e.c.id] || 0 })); L.push({ me: 1, c: charById(save.me.char), p: s.pts }); const rt = x => x.me ? save.world.me : Rank.r(Rank.by[x.c.id]); L.sort((a, b) => b.p - a.p || rt(b) - rt(a)); L.forEach((x, i) => { x.n = i + 1; }); return L; },
  place() { return this.race().find(x => x.me).n; },
  canPlay() { const E = SEASON[this.s.i]; return !!E && (!E.top || (this.s.pts > 0 && this.place() <= E.top)); },
  enter() { // сетка на 8 участников
    const s = this.s, E = SEASON[s.i]; if (!E || s.ev || !this.canPlay()) return; let P; if (E.top) P = this.race().filter(x => !x.me).slice(0, 7).map(x => x.c.id); else { const T1 = Rank.table().filter(x => !x.me), me = Rank.me(), [a, b] = E.p >= 1000 ? [0, 30] : E.p >= 500 ? [Math.max(0, Math.min(55, me - 45)), Math.max(40, me)] : [Math.max(0, Math.min(65, me - 28)), Math.min(T1.length, Math.max(35, me + 14))]; P = T1.slice(a, b); for (let i = P.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1));[P[i], P[j]] = [P[j], P[i]]; } P = P.slice(0, 7); if (E.p >= 1000) P.sort((x, y) => x.r - y.r + rnd(-160, 160)); P = P.map(x => x.c.id); }
    s.ev = { field: [null].concat(P), rounds: [[0, 1, 2, 3, 4, 5, 6, 7]], round: 0 }; persist();
  },
  ch(k) { const id = this.s.ev.field[k]; return (Rank.by[id] || Rank.L[0]).c; },
  foe() { const v = this.s.ev; return this.ch(v.rounds[v.round][1]); },
  level(c) { return clamp(Rank.lv(Rank.r(Rank.by[c.id])) * .92 + SDIF[this.s.dif][1] + this.s.ev.round * .06, -.95, 1.7); },
  sim(a, b) { const x = Rank.r(Rank.by[this.s.ev.field[a]]), y = Rank.r(Rank.by[this.s.ev.field[b]]); return rnd() < 1 / (1 + Math.pow(10, (y - x) / 400)) ? a : b; },
  give(id, p) { this.s.race[id] = (this.s.race[id] || 0) + Math.round(p); },
  /* Доигрываем турнир без вас и раздаём очки */
  close(res, meWon) {
    const s = this.s, E = SEASON[s.i], v = s.ev, K = [.12, .3, .6, 1]; let champ = '';
    if (v) { let cur = v.rounds[v.rounds.length - 1], r = v.rounds.length - 1; if (!meWon) { while (cur.length > 1) { const nx = []; for (let i = 0; i < cur.length; i += 2) { const a = cur[i], b = cur[i + 1], w = a === 0 ? b : b === 0 ? a : this.sim(a, b), l = w === a ? b : a; nx.push(w); if (l !== 0) this.give(v.field[l], E.p * K[r]); } cur = nx; r++; } this.give(v.field[cur[0]], E.p); champ = this.ch(cur[0]).short; } else { v.rounds.forEach((a, q) => { const nx = v.rounds[q + 1] || [0]; a.forEach(k => { if (k && !nx.includes(k)) this.give(v.field[k], E.p * K[q]); }); }); champ = 'Вы'; } }
    const inF = new Set(v ? v.field : []); Rank.table().filter(x => !x.me && !inF.has(x.c.id)).slice(0, E.top ? 0 : 45).forEach((x, i) => { if (rnd() < .62) this.give(x.c.id, E.p * K[0] * rnd(.3, 2.3) * (1 - i / 70)); }); if (!v) { const T1 = Rank.table().filter(x => !x.me).slice(0, 24), c = pick(E.top ? this.race().filter(x => !x.me).slice(0, 8) : T1); this.give(c.c.id, E.p); champ = c.c.short; }
    if (!E.top) { const A2 = Rank.table().filter(x => !x.me && !inF.has(x.c.id)).slice(0, 26).sort((a, b) => a.n * rnd(.2, 1) - b.n * rnd(.2, 1)); [.9, .55, .3, .3, .2, .2].forEach((k, i) => { if (A2[i]) this.give(A2[i].c.id, E.p * k); }); } // параллельный турнир той же недели
    s.res.push({ i: s.i, r: res, c: champ }); s.ev = null; s.i++; Rank.drift(50); Rank.note();
  },
  end(m, win, news) {
    const s = this.s, E = SEASON[s.i], v = s.ev, K = [.12, .3, .6, 1]; win ? s.w++ : s.l++; const r = v.round;
    if (!win) { const p = Math.round(E.p * K[r]); s.pts += p; news.push(`${E.n}: ${ROUNDS[r].toLowerCase()}. Очки тура: +${p}`); this.close(r, false); }
    else if (r === 2) { s.pts += E.p; save.points += E.p >= 1000 ? 3 : 1; const c = Math.round(E.p * .3); save.coins += c; save.st.stl = (save.st.stl || 0) + 1; news.push(`Вы выиграли «${E.n}»! Очки тура: +${E.p}`, `Призовые: +${c} монет, очки навыка: +${E.p >= 1000 ? 3 : 1}`); this.close(3, true); }
    else { const a = v.rounds[r], nx = []; for (let i = 0; i < a.length; i += 2) nx.push(a[i] === 0 ? 0 : this.sim(a[i], a[i + 1])); v.rounds.push(nx); v.round++; news.push(`Вы в следующем круге: ${ROUNDS[v.round].toLowerCase()}`); }
    if (s.i >= SEASON.length) news.push('Год тура завершён: заберите награду на экране «Мировой тур»');
  },
  skip() { if (this.s.i < SEASON.length && !this.s.ev) { this.close(-1, false); persist(); } },
  award() { return AWARD.find(a => this.place() <= a[0]); },
  finish() { const s = this.s; if (s.i < SEASON.length) return null; const pl = this.place(), A1 = this.award(); save.coins += A1[2]; save.points += A1[3]; save.shist = save.shist || []; save.shist.unshift({ n: s.n, pl, pts: s.pts, w: s.w, l: s.l, t: s.res.filter(r => r.r === 3).map(r => SEASON[r.i].n), a: A1[1], ch: this.race()[0].me ? 'Вы' : this.race()[0].c.short, res: s.res.map(r => r.r) }); save.shist.length = Math.min(save.shist.length, 12); const d = s.dif; save.season = newSeason(s.n + 1); save.season.dif = d; Meta.check(); persist(); return save.shist[0]; }
};
ACH.push(
  { id: 'dbl', n: 'Крепкая пара', d: 'Выиграть 3 парных матча', c: 200, p: () => [save.st.dw || 0, 3] },
  { id: 'r50', n: 'Первая полусотня', d: 'Войти в TOP 50 рейтинга', c: 250, p: () => [save.world && save.world.best && save.world.best <= 50 ? 1 : 0, 1] },
  { id: 'r10', n: 'Десятка лучших', d: 'Войти в TOP 10 рейтинга', c: 600, p: () => [save.world && save.world.best && save.world.best <= 10 ? 1 : 0, 1] },
  { id: 'r1', n: 'Первая ракетка мира', d: 'Стать первым в рейтинге', c: 1500, p: () => [save.world && save.world.best === 1 ? 1 : 0, 1] },
  { id: 'seas', n: 'Год в туре', d: 'Завершить год мирового тура', c: 200, p: () => [(save.shist || []).length, 1] },
  { id: 'stl3', n: 'Гроза тура', d: '3 титула в мировом туре', c: 500, p: () => [save.st.stl || 0, 3] },
  { id: 'riv', n: 'Заклятые соперники', d: 'Сыграть 6 раз с одним теннисистом', c: 150, p: () => [Math.max(0, ...Object.values(save.riv || {}).map(q => q.w + q.l)), 6] },
  { id: 'mine', n: 'Это я!', d: 'Создать своего теннисиста', c: 50, p: () => [save.mine ? 1 : 0, 1] }
);
const syncMine = () => { if (save.mine) Object.assign(KITS[14], save.mine.kit); };
if (!save.riv || typeof save.riv !== 'object') save.riv = {}; if (save.me.char === 'mine' && !save.mine) save.me.char = 'leo'; syncMine(); Rank.init(); Meta.check(true);
/* ============================ 15. ЭКРАНЫ: РЕЙТИНГ, СЕЗОН, СОПЕРНИКИ, РЕДАКТОР, СВОЙ МАТЧ ============================ */
const CM_TYPES = [['s1', 'Один на один', 'против компьютера'], ['s2', 'Вдвоём', 'друг против друга'], ['d1', 'Пара', 'ваш напарник — компьютер'], ['d2', 'Пара вдвоём', 'двое против компьютера'], ['d3', 'Пара на пару', 'у каждого напарник-компьютер'], ['v1', 'Смотреть', 'один на один'], ['v2', 'Смотреть пары', 'два на два']];
const CM_DEF = () => ({ type: 's1', sets: 1, games: 3, tb: 7, noad: 0, alley: 1, let: 1, serves: 2, speed: 1, tire: 1, court: 'hard', lv: 1, wx: 'auto', show: 0, p: ['me', 'matteo', 'nika', 'sofia'] });
const cmWho = id => id === 'me' ? charById(save.me.char) : id === 'mine' ? charById('mine') : (Rank.by[id] || { c: charById(id) }).c;
const CM = {
  get c() { const d = CM_DEF(); if (!save.cm) save.cm = d; for (const k in d) if (save.cm[k] === undefined) save.cm[k] = d[k]; return save.cm; },
  human: (t, i) => (i === 0 && t[0] !== 'v') || (t === 's2' && i === 1) || (t === 'd2' && i === 2) || (t === 'd3' && i === 1),
  slots: t => t[0] === 'd' || t === 'v2' ? [0, 2, 1, 3] : [0, 1],
  /* один и тот же теннисист не выходит на корт дважды */
  fix() { const c = this.c, used = new Set(), S = this.slots(c.type); for (const i of S) { let id = c.p[i]; const hum = this.human(c.type, i), real = id === 'me' ? save.me.char : id, bad = (hum && id !== 'me' && id !== 'mine' && !unlockedChar(id)) || (!hum && id === 'me') || used.has(real) || (id === 'mine' && !save.mine); if (bad) { const q = CHARS.find(x => !used.has(x.id) && x.id !== save.me.char && (!hum || unlockedChar(x.id))) || Rank.L.find(e => !used.has(e.c.id)).c; c.p[i] = q.id; used.add(q.id); } else used.add(real); } },
  play() {
    const c = this.c; this.fix(); if (!unlockedCourt(c.court)) c.court = 'hard'; persist(); const t = c.type, S = this.slots(t), P = []; for (const i of S) { const ch = cmWho(c.p[i]), hum = this.human(t, i); P[i] = i === 0 && c.p[0] === 'me' ? App.me(hum, t === 's1' || t[0] === 'd') : Object.assign(App.foe(ch), { human: hum }); }
    if (t === 'd1') P[2].lv = clamp(Math.max(.9, c.lv + .1), 0, 2); if (S.length === 4) { P[2].kit = P[0].kit; let k = P[1].kit; if (k === P[0].kit) k = (k + 3) % 8; P[1].kit = P[3].kit = k; }
    const fmt = c.sets === 0 ? Object.assign({}, FORMATS[0], { tbTo: c.tb }) : { id: 'cm', n: c.games === 1 ? 'Один гейм' : `${c.sets > 1 ? 'До ' + c.sets + ' побед в сетах' : 'Один сет'}, до ${c.games} геймов`, sets: c.sets, games: c.games, tbTo: c.tb, noad: c.noad, alt: c.games === 1 && c.sets === 1 ? 1 : undefined }; if (c.sets === 0) fmt.n = `Тай-брейк до ${c.tb}`;
    App.play({ mode: 'match', tag: 'custom', title: t[0] === 'v' ? 'Показательный матч' : S.length === 4 ? 'Парный матч' : 'Свой матч', two: t === 's2' || t === 'd2' || t === 'd3', spec: t[0] === 'v', court: c.court, fmt, level: c.lv, rules: { alley: c.alley, let: c.let, serves: c.serves, speed: c.speed, tire: c.tire }, wx: c.wx, show: c.show ? { title: S.length === 4 ? 'Парный матч' : 'Матч дня', sub: `${courtById(c.court).n}. ${fmt.n}`, kind: S.length === 4 ? 'pair' : 'big', cup: 'показательного матча' } : null, players: P, onEnd: m => App.end(m) });
  }
};
const medal = n => n === 1 ? 'g1' : n === 2 ? 'g2' : n === 3 ? 'g3' : '';
Object.assign(UI, {
  menu() {
    App.demo(); const n = save.wins + save.losses, s = CAREER[save.career.tier], done = ACH.filter(a => save.ach[a.id]).length, tw = TOURS.reduce((a, t) => a + tourWins(t.id), 0), S = Season.s, E = SEASON[S.i], rk = Rank.me(), nr = Object.keys(save.riv).length;
    const ti = (go, t, sub, cls = '') => `<button class="tile ${cls}" data-act="go" data-arg="${go}"><b>${t}</b><span>${sub}</span></button>`;
    this.show('menu', `<nav class="mainmenu"><div class="logo small"><span>TENNIS</span><strong>CHAMPIONS</strong><em>3D</em></div>
      <button class="mecard" data-act="go" data-arg="profile">${face(charById(save.me.char), 'mid')}<span><b>${esc(save.name || 'Игрок')}</b><small>№ ${rk} в мире${n ? ` · побед ${save.wins} из ${n}` : ''}</small></span>${coin(save.coins)}</button>
      <div class="tiles">${ti('play', 'ИГРАТЬ', 'Дуэль, пары, свой матч, вдвоём', 'play')}${ti('career', 'КАРЬЕРА', s ? s.n : 'Пройдена')}${ti('season', 'СЕЗОН', E ? `${S.n}-й: ${E.n}` : 'Итоги сезона')}${ti('tours', 'ТУРНИРЫ', save.tour ? 'Идёт: ' + ROUNDS[save.tour.round].toLowerCase() : tw ? `Титулов: ${tw}` : '4 турнира')}${ti('ranking', 'РЕЙТИНГ', 'TOP 100 мира')}${ti('rivals', 'СОПЕРНИКИ', nr ? `${nr} ${plural(nr, 'знакомый', 'знакомых', 'знакомых')}` : 'История встреч')}${ti('creator', 'МОЙ ТЕННИСИСТ', save.mine ? esc(mineChar().short) : 'Создать своего')}${ti('training', 'ТРЕНИРОВКА', 'Подача и удары')}${ti('shop', 'МАГАЗИН', 'Форма и ракетки')}${ti('achievements', 'ДОСТИЖЕНИЯ', `${done} из ${ACH.length}`)}${ti('settings', 'НАСТРОЙКИ', 'Графика, звук, кнопки')}</div>
      <div class="foot">${btn('go', 'Как играть', 'link', 'help')}${btn('go', 'ВЫХОД В МЕНЮ', 'link', 'title')}</div></nav>`);
  },
  ranking() {
    App.demo(); const T1 = Rank.table(), me = T1.find(x => x.me), W = save.world, row = x => { const nm = x.me ? (save.name || x.c.name) : x.c.name, h = !x.me && save.riv[x.c.id]; return `<li class="${x.me ? 'me' : ''}" ${x.me ? 'id="rkme"' : ''}><i class="${medal(x.n)}">${x.n}</i><b>${esc(nm)}${x.me ? ' <u>вы</u>' : ''}</b><span>${x.c.cc}</span><span class="st">${x.c.style}</span><span class="hh">${h ? `${h.w}:${h.l}` : ''}</span><em>${x.r}</em></li>`; };
    this.show('ranking', head('Мировой рейтинг', 'menu', `<span class="hinfo">Вы № ${me.n}</span>`) + `<div class="rkbox"><section class="panel rkside"><h3>Ваш рейтинг</h3><p class="huge">${W.me}</p><p>Место: ${me.n}. Лучшее место: ${W.best}. Лучший рейтинг: ${W.peak}.</p>${W.log.length ? `<h4>Последние матчи</h4><ul class="log">${W.log.slice(0, 8).map(l => `<li class="${l[1] ? 'w' : 'l'}"><span>${l[1] ? 'Победа' : 'Поражение'}, ${esc(l[0])}</span><b>${l[2] > 0 ? '+' : '−'}${Math.abs(l[2])}</b></li>`).join('')}</ul>` : '<p>Сыграйте матч один на один против компьютера, и рейтинг изменится. Победа над сильным соперником даёт больше.</p>'}${btn('rkjump', 'Найти себя в таблице', 'wide')}<p class="fine">Парные, зрительские и свои матчи рейтинг не меняют.</p></section><ol class="rk panel"><li class="hd"><i>№</i><b>Теннисист</b><span></span><span class="st">Стиль</span><span class="hh">Встречи</span><em>Рейтинг</em></li>${T1.slice(0, 100).map(row).join('')}${me.n > 100 ? row(me) : ''}</ol></div>`);
  },
  rivals(id) {
    App.demo(); const L = Rivals.list(), q = id ? L.find(x => x.id === id) : null;
    if (q) { const e = Rank.by[id], c = e ? e.c : charById(id); this.show('rivals', head(esc(q.n), 'rivals') + `<div class="split"><div class="panel next">${face(c, 'huge')}<p class="lbl">${Rivals.level(q)}</p><p>${c.cc} · ${c.style}${e ? ` · № ${Rank.of(id)} в мире` : ''}</p>${statBars(c)}</div><div class="panel"><h3>Личный счёт</h3><p class="huge">${q.w} : ${q.l}</p><ul class="log">${q.h.map(h => `<li class="${h[0] ? 'w' : 'l'}"><span>${h[0] ? 'Победа' : 'Поражение'} · ${esc(h[2])}</span><b>${esc(h[1])}</b></li>`).join('')}</ul>${btn('rivplay', 'БРОСИТЬ ВЫЗОВ', 'main wide', id)}</div></div>`); return; }
    this.show('rivals', head('Соперники', 'menu') + (L.length ? `<ul class="rivs">${L.slice(0, 40).map((x, i) => { const e = Rank.by[x.id], c = e ? e.c : charById(x.id); return `<li><button class="${i < 3 && x.w + x.l > 1 ? 'top3' : ''}" data-act="riv" data-arg="${x.id}">${face(c, 'mid')}<span><b>${esc(x.n)}</b><small>${Rivals.level(x)} · ${x.h[0][0] ? 'последняя встреча ваша' : 'последнюю встречу проиграли'}</small></span><em>${x.w} : ${x.l}</em></button></li>`; }).join('')}</ul>` : '<div class="panel"><p>Здесь появятся все, с кем вы играли один на один: счёт встреч, победы и поражения. Чем чаще и равнее вы играете, тем выше соперник в списке.</p></div>'));
  },
  season() {
    App.demo(); const s = Season.s, E = SEASON[s.i], R1 = Season.race(), me = R1.find(x => x.me), RN = { '-1': 'пропущен', 0: 'четвертьфинал', 1: 'полуфинал', 2: 'финал', 3: 'победа' }, H = save.shist || [], ok = Season.canPlay();
    const act = !E ? `<p class="lbl">Год тура завершён</p><h3>${Season.award()[1]}</h3><p>Ваше место: ${me.n}. Очки: ${s.pts}. Матчи: ${s.w}–${s.l}.</p><p>Награда: ${Season.award()[2]} монет${Season.award()[3] ? `, очки навыка: ${Season.award()[3]}` : ''}.</p>${btn('sfinish', 'ЗАБРАТЬ НАГРАДУ', 'main wide')}` : s.ev ? `<p class="lbl">Идёт турнир</p><h3>${E.n}</h3><p>${ROUNDS[s.ev.round]}, соперник: ${esc(Season.foe().name)}</p>${btn('go', 'К СЕТКЕ', 'main wide', 'sevent')}` : `<p class="lbl">${E.m} · ${E.p} очков</p><h3>${E.n}</h3><p>${courtById(E.court).n}. ${E.top ? 'Играют восемь лучших по очкам года.' : 'Три матча до титула.'}</p>${ok ? btn('senter', 'УЧАСТВОВАТЬ', 'main wide') : `<p><b>Вы не вошли в восьмёрку (место ${me.n}).</b></p>`}${btn('sskip', ok ? 'Пропустить турнир' : 'Завершить год', ok ? 'ghost' : 'main wide')}`;
    this.show('season', head(`Мировой тур, год ${s.n}`, 'menu', btn('pickme', 'Теннисист: ' + esc(charById(save.me.char).short), 'chip', 'season')) + `<div class="split"><div class="panel next">${act}<h4>Сложность соперников</h4>${seg('sdif', SDIF.map((d, i) => [i, d[0]]), s.dif)}</div><div class="panel"><h3>Гонка года <em>№ ${me.n}</em></h3><ol class="rk rkm">${R1.slice(0, 8).concat(me.n > 8 ? [me] : []).map(x => `<li class="${x.me ? 'me' : ''}"><i class="${medal(x.n)}">${x.n}</i><b>${esc(x.me ? save.name || x.c.name : x.c.name)}</b><em>${x.p}</em></li>`).join('')}</ol></div></div>
      <h3 class="sech">Календарь</h3><ol class="cal">${SEASON.map((q, i) => { const r = s.res.find(z => z.i === i); return `<li class="${r ? (r.r === 3 ? 'won' : 'past') : i === s.i ? 'now' : ''}">${shot(q.court)}<b>${q.n}</b><span>${q.m} · ${q.p} очков</span><small>${r ? `${RN[r.r]}${r.c && r.r !== 3 ? `. Чемпион: ${esc(r.c)}` : ''}` : i === s.i ? 'сейчас' : 'впереди'}</small></li>`; }).join('')}</ol>
      <h3 class="sech">Прошлые годы тура</h3>${H.length ? `<ul class="hist">${H.map(h => `<li class="panel"><b>Год ${h.n}: ${h.a}</b><span>Место ${h.pl}, очки ${h.pts}, матчи ${h.w}–${h.l}</span><span>${h.t.length ? 'Титулы: ' + h.t.join(', ') : 'Без титулов'}. Первый в гонке: ${esc(h.ch)}</span></li>`).join('')}</ul>` : '<p class="sech">Первый год тура ещё идёт. Итоги и награды появятся здесь.</p>'}`);
  },
  sevent() {
    App.demo(); const v = Season.s.ev; if (!v) return this.season(); const E = SEASON[Season.s.i], nm = i => i === undefined ? '—' : i === 0 ? esc(charById(save.me.char).short) : `${esc(Season.ch(i).short)} <small>${Rank.of(v.field[i]) || ''}</small>`;
    const cols = [0, 1, 2].map(r => { const a = v.rounds[r] || [], n = 4 >> r; return `<div class="col"><h4>${ROUNDS[r]}</h4>${Array.from({ length: n }, (_, i) => { const p = a[i * 2], q = a[i * 2 + 1], nx = v.rounds[r + 1], w = nx && nx[i], c = x => (x === 0 ? 'me ' : '') + (w === undefined || x === undefined ? '' : x === w ? 'w' : 'l'); return `<div class="tie"><span class="${c(p)}">${nm(p)}</span><span class="${c(q)}">${nm(q)}</span></div>`; }).join('')}</div>`; }).join(''), f = Season.foe();
    this.show('sevent', head(E.n, 'season') + `<div class="brk">${cols}</div><div class="opt"><h4>Длина матча</h4>${seg('sfmt', FORMATS.slice(0, 4).map(q => [q.id, q.n]), save.tfmt || 'short')}</div><footer class="go"><p>${ROUNDS[v.round]}: ${esc(f.name)}, ${f.style.toLowerCase()}, № ${Rank.of(f.id)} в мире</p>${btn('splay', 'ИГРАТЬ МАТЧ', 'main wide')}</footer>`);
  },
  /* --- редактор своего теннисиста --- */
  creator() {
    if (!this.mk) this.mk = JSON.parse(JSON.stringify(save.mine || newMine())); const m = this.mk, g = m.f ? 'f' : 'm', tab = this.mkTab || 'face', C = c => `background:${hex(c)}`; if (!save.mine) { /* редактор показывает заготовку, в сохранение она попадёт по кнопке */ }
    const sw = (act, L, cur, col) => `<div class="sw">${L.map((q, i) => `<button data-act="${act}" data-arg="${i}" class="${cur === i ? 'on' : ''}" title="${q[0]}" aria-label="${q[0]}" ${col(q) ? `style="${col(q)}"` : ''}>${col(q) ? '' : q[0]}</button>`).join('')}</div>`, F = People.d.faces.faces;
    const T1 = { face: `<div class="row"><span>Пол</span>${seg('mk:f', [[0, 'Мужчина'], [1, 'Женщина']], m.f)}</div><h4>Лицо</h4><div class="chars">${FACES[g].map(x => `<button data-act="mk:face" data-arg="${x}" class="${m.face === x ? 'on' : ''}" aria-label="Лицо"><img class="face" src="${F[x]}" alt=""></button>`).join('')}</div><h4>Кожа</h4>${sw('mk:tone', TONES, m.tone, q => q[1] && `background:rgb(${q[1]})`)}`,
      hair: `<h4>Причёска</h4><div class="seg wrap">${HAIRS[g].map(x => `<button data-act="mk:hair" data-arg="${x[0]}" class="${m.hair === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div><h4>Цвет волос</h4>${sw('mk:hc', HAIR_COL, m.hc, q => q[1] !== null && C(q[1]))}`,
      body: `<label class="row"><span>Рост</span><input type="range" min="1.6" max="2.05" step=".01" value="${m.h}" data-mk="h"><output>${m.h.toFixed(2)} м</output></label>${m.f ? '' : `<div class="row"><span>Одежда</span>${seg('mk:body', [[0, 'Футболка'], [1, 'Майка']], m.body)}</div>`}${[['shirt', 'Верх'], ['shorts', m.f ? 'Юбка' : 'Шорты'], ['acc', 'Полосы']].map(([k, n]) => `<label class="row"><span>${n}</span><input type="color" value="${hex(m.kit[k])}" data-mk="${k}"></label>`).join('')}`,
      extra: `<h4>На голове</h4>${seg('mk:wear', WEAR.map((w, i) => [i, w[0]]), m.wear)}<label class="row"><span>Цвет</span><input type="color" value="${hex(m.wc)}" data-mk="wc"></label><h4>Напульсники</h4>${sw('mkband', BANDS.map((b, i) => [b.n, b.c, i]).filter(b => Meta.has('bands', b[2])), BANDS.map((b, i) => i).filter(i => Meta.has('bands', i)).indexOf(save.me.band), q => q[1] !== null && C(q[1]))}<h4>Ракетка</h4>${sw('mkrack', RACKETS.map((b, i) => [b.n, b.c, i]).filter(b => Meta.has('rackets', b[2])), RACKETS.map((b, i) => i).filter(i => Meta.has('rackets', i)).indexOf(save.me.racket), q => C(q[1]))}`,
      who: `<label class="fld"><span>Имя</span><input type="text" maxlength="12" value="${esc(m.name)}" data-mk="name" autocomplete="off" placeholder="Имя"></label><label class="fld"><span>Фамилия</span><input type="text" maxlength="14" value="${esc(m.sn)}" data-mk="sn" autocomplete="off" placeholder="Фамилия"></label><label class="fld"><span>Страна</span><select data-mk="cc">${LANDS.map(c => `<option ${c === m.cc ? 'selected' : ''}>${c}</option>`).join('')}</select></label><h4>Стиль игры</h4><div class="seg wrap">${STYLES.map((s, i) => `<button data-act="mk:style" data-arg="${i}" class="${m.style === i ? 'on' : ''}">${s[0]}</button>`).join('')}</div>${statBars(STYLES[m.style][2])}` };
    this.show('creator', head('Мой теннисист', 'menu') + `<div class="panel pickpanel"><div class="mktabs">${seg('mktab', [['face', 'Лицо'], ['hair', 'Волосы'], ['body', 'Форма'], ['extra', 'Детали'], ['who', 'Имя и стиль']], tab)}</div><div class="mkbody">${T1[tab]}</div>${btn('mksave', save.mine ? 'СОХРАНИТЬ И ИГРАТЬ ИМ' : 'СОЗДАТЬ И ИГРАТЬ ИМ', 'main wide')}</div>`, 'scr-pick'); App.creatorPreview();
  },
  /* --- конструктор матча --- */
  custom(t) {
    App.demo(); const c = CM.c; if (t) c.type = t; CM.fix(); const T0 = c.type, spec = T0[0] === 'v', S = CM.slots(T0), four = S.length === 4, sec = (h, b) => `<div class="cmr"><h4>${h}</h4>${b}</div>`, L1 = Rank.table().filter(x => !x.me).slice(0, 100);
    const opt = (i) => { const hum = CM.human(T0, i), ids = hum ? CHARS.filter(x => unlockedChar(x.id)) : CHARS; const o = (id, n) => `<option value="${id}" ${c.p[i] === id ? 'selected' : ''}>${esc(n)}</option>`; return `<select data-cm="${i}" aria-label="Участник">${i === 0 && !spec ? o('me', 'Ваш: ' + charById(save.me.char).name) : ''}${save.mine && save.me.char !== 'mine' ? o('mine', mineChar().name) : ''}<optgroup label="Звёзды">${ids.filter(x => i !== 0 || spec || x.id !== save.me.char).map(x => o(x.id, x.name)).join('')}</optgroup>${hum ? '' : `<optgroup label="Мировой рейтинг">${L1.filter(x => !CHARS.includes(x.c)).map(x => o(x.c.id, `${x.n}. ${x.c.name}`)).join('')}</optgroup>`}</select>`; }, lab = i => (four ? (i % 2 ? 'Вторая пара' : 'Первая пара') : i ? 'Соперник' : 'Первый игрок') + (CM.human(T0, i) ? (i === 0 ? ': вы' : ': игрок 2') : four && i === 2 && T0 === 'd1' ? ': напарник' : ': компьютер');
    this.show('custom', head(spec ? 'Смотреть матч' : four ? 'Парный матч' : 'Свой матч', 'play') + `<div class="opt cm">${sec('Режим', `<div class="seg wrap">${CM_TYPES.map(q => `<button data-act="cm:type" data-arg="${q[0]}" class="${q[0] === T0 ? 'on' : ''}">${q[1]}<small>${q[2]}</small></button>`).join('')}</div>`)}${sec('Участники', `<div class="cmp ${four ? 'four' : ''}">${S.map(i => `<label>${face(cmWho(c.p[i]), 'mid')}<span>${lab(i)}</span>${opt(i)}</label>`).join('')}</div>`)}
      ${sec('Корт', `<div class="courts">${COURTS.map(q => { const u = unlockedCourt(q.id); return `<button data-act="cm:court" data-arg="${q.id}" ${u ? '' : 'disabled'} class="${c.court === q.id ? 'on' : ''}">${shot(q.id)}<b>${q.n}</b><span>${u ? q.sub : `Откроется после этапа «${CAREER[q.tier].n}»`}</span></button>`; }).join('')}</div>`)}
      ${sec('Сеты', seg('cm:sets', [[0, 'Только тай-брейк'], [1, 'Один'], [2, 'До двух побед'], [3, 'До трёх побед']], c.sets))}${c.sets ? sec('Геймов в сете', seg('cm:games', (c.sets === 1 ? [1] : []).concat([2, 3, 4, 6]).map(n => [n, n]), c.games)) : ''}${sec('Тай-брейк до', seg('cm:tb', [[5, 5], [7, 7], [10, 10]], c.tb))}${sec(spec ? 'Уровень игры' : 'Сложность', seg('cm:lv', LEVELS, nearLv(c.lv)).replace('"seg"', '"seg wrap"'))}
      <details class="cmr" ${this.cmOpen ? 'open' : ''}><summary>Дополнительные правила</summary>${sec('При счёте 40:40', seg('cm:noad', [[0, 'Больше и ровно'], [1, 'Одно решающее очко']], c.noad))}${four ? '' : sec('Боковой коридор', seg('cm:alley', [[1, 'В корте'], [0, 'Аут']], c.alley))}${sec('Подача задела сетку', seg('cm:let', [[1, 'Переподача'], [0, 'Играем дальше']], c.let))}${sec('Попыток на подачу', seg('cm:serves', [[2, 'Две'], [1, 'Одна']], c.serves))}${sec('Скорость ударов', seg('cm:speed', [[.85, 'Медленнее'], [1, 'Обычная'], [1.12, 'Быстрее']], c.speed))}${sec('Усталость', seg('cm:tire', [[1, 'Есть'], [0, 'Нет']], c.tire))}</details>
      ${sec('Погода', seg('cm:wx', [['auto', 'Меняется']].concat(Object.entries(WX).map(([k, w]) => [k, w.n])), c.wx))}${sec('Торжественный выход и награждение', seg('cm:show', [[0, 'Нет'], [1, 'Да']], c.show))}</div><footer class="go">${btn('cmplay', spec ? 'СМОТРЕТЬ' : 'НА КОРТ', 'main wide')}</footer>`);
  },
  specBar(m) { const e = $('#spec'), on = !!(m && m.o.spec); e.hidden = !on; document.body.classList.toggle('spec', on); if (on) e.innerHTML = `<button data-act="vcam">Камера: ${SPEC_CAMS[m.vc || 0]}</button><button data-act="vspeed">Скорость ×${m.vs || 1}</button><button data-act="vstat">Статистика</button>`; },
  specStat(m) { const e = $('#sstat'); if (!m || !e.hidden) { e.hidden = true; return; } e.hidden = false; this.specFill(m); },
  specFill(m) { const [a, b] = [m.pl[0].stats, m.pl[1].stats], pc = s => (s.fsTot ? Math.round(s.fsIn / s.fsTot * 100) : 0) + '%', R1 = [['Очки', a.pts, b.pts], ['Эйсы', a.aces, b.aces], ['Двойные ошибки', a.df, b.df], ['Первая подача', pc(a), pc(b)], ['Навылет', a.win, b.win], ['Ошибки', a.ue, b.ue], ['Подача, км/ч', a.srv, b.srv], ['Пробег, м', Math.round(a.dist), Math.round(b.dist)]]; $('#sstat').innerHTML = `<table><tr><th>${esc(m.names[0])}</th><td></td><th>${esc(m.names[1])}</th></tr>${R1.map(r => `<tr><td>${r[1]}</td><th>${r[0]}</th><td>${r[2]}</td></tr>`).join('')}</table>`; }
});
/* Действия новых экранов */
const baseOn = UI.on; UI.on = function (a, v) {
  const m = App.match; if (a.startsWith('cm:')) { const k = a.slice(3), c = CM.c; c[k] = ['type', 'court', 'wx'].includes(k) ? v : +v; const d = $('#screen details'); this.cmOpen = d && d.open; if (k === 'type' && v[0] !== 'v') c.p[0] = 'me'; if (c.sets !== 1 && c.games === 1) c.games = 3; persist(); return this.keep(() => this.custom()); }
  if (a.startsWith('mk:')) { const k = a.slice(3), q = this.mk; q[k] = ['face', 'hair'].includes(k) ? v : +v; if (k === 'f') { q.face = FACES[q.f ? 'f' : 'm'][0]; q.hair = HAIRS[q.f ? 'f' : 'm'][0][0]; q.h = q.f ? 1.75 : 1.85; } return this.keep(() => this.creator()); }
  switch (a) {
    case 'cmplay': return CM.play(); case 'mktab': this.mkTab = v; return this.creator(); case 'mkband': save.me.band = BANDS.map((b, i) => i).filter(i => Meta.has('bands', i))[+v]; persist(); return this.keep(() => this.creator()); case 'mkrack': save.me.racket = RACKETS.map((b, i) => i).filter(i => Meta.has('rackets', i))[+v]; persist(); return this.keep(() => this.creator());
    case 'mksave': Buddy.bye(); return App.saveMine(); case 'go': if (v !== 'creator') this.mk = null; if ((v === 'dbl' || v === 'cmain') && CM.c.type[0] === 'v') CM.c.p[0] = 'me'; if (v === 'dbl') return this.custom(CM.c.type[0] === 'd' ? undefined : 'd1'); if (v === 'watch') return this.custom(CM.c.type[0] === 'v' ? undefined : 'v1'); if (v === 'cmain') return this.custom(CM.c.type[0] === 's' ? undefined : 's1'); break;
    case 'back': if (v !== 'creator') this.mk = null; break;
    case 'riv': return this.rivals(v); case 'rivplay': { save.last.lv = nearLv(Rank.lv(Rank.by[v] ? Rank.r(Rank.by[v]) : 1300)); const c = (Rank.by[v] || { c: charById(v) }).c; return App.versusRival(c); } case 'rkjump': { const e = $('#rkme'); if (e) e.scrollIntoView({ block: 'center' }); return; }
    case 'senter': Season.enter(); return this.sevent(); case 'sskip': Season.skip(); return this.season(); case 'splay': return App.season(); case 'sfinish': { const h = Season.finish(); if (h) { Snd.jingle(true); this.toast({ n: h.a, d: `Мировой тур, год ${h.n}, место ${h.pl}`, c: AWARD.find(x => x[1] === h.a)[2] }, 'Награда года'); } return this.season(); } case 'sdif': Season.s.dif = +v; persist(); return this.keep(() => this.season()); case 'sfmt': save.tfmt = v; persist(); return this.keep(() => this.sevent());
    case 'vcam': if (m) { m.vc = ((m.vc || 0) + 1) % SPEC_CAMS.length; m.camP = null; this.specBar(m); } return; case 'vspeed': if (m) { m.vs = { 1: 2, 2: 4, 4: 1 }[m.vs || 1]; this.specBar(m); } return; case 'vstat': return this.specStat(m);
    case 'showskip': if (m && m.sc) m.sc.skip = true; return;
  } return baseOn.call(this, a, v);
};
Object.assign(App, {
  creatorPreview() { const k = UI.mk; if (!k) return; const was = save.mine; save.mine = k; const ch = mineChar(); save.mine = was; Object.assign(KITS[14], k.kit); ch.id = 'mk' + JSON.stringify([k.face, k.hair, k.hc, k.tone, k.wear, k.wc, k.h, k.body, k.kit]); this.setPreview(ch, 14, save.me.racket, save.me.band); this.preview(true); },
  saveMine() {
    const k = UI.mk; if (!k) return; k.pic = this.portrait() || k.pic; k.pv = 3; save.mine = JSON.parse(JSON.stringify(k)); syncMine(); save.me.char = 'mine'; save.me.kit = 14; save.meOk = 'mine'; UI.mk = null; Rank.note(); Meta.check(); persist(); Snd.jingle(true); return UI.profile();
  },
  /* Портрет для карточек снимается прямо с 3D-модели */
  portrait() { const a = this.prev; if (!a) return ''; try { const c = W3.cam, sv = [c.position.clone(), c.quaternion.clone(), c.fov, c.aspect], ry = a.root.rotation.y, cv = W3.r.domElement; a.root.rotation.y = -.25; a.root.updateMatrixWorld(true); const y = a.root.scale.x * (a.rg.P.eyeR.y - .01) + (a.hipY - a.rg.P.pelvis.y) * a.root.scale.x; if (c.view) c.clearViewOffset(); c.fov = cv.height > cv.width ? 2 * Math.atan(Math.tan(.244) * cv.height / cv.width) * 57.3 : 28; c.position.set(0, y + .02, 8.4 - 1.25); c.lookAt(0, y, 8.4); c.updateProjectionMatrix(); W3.render(); const s = Math.min(cv.width, cv.height) * .82, o = document.createElement('canvas'); o.width = o.height = 128; o.getContext('2d').drawImage(cv, (cv.width - s) / 2, (cv.height - s) / 2, s, s, 0, 0, 128, 128); a.root.rotation.y = ry; c.position.copy(sv[0]); c.quaternion.copy(sv[1]); c.fov = sv[2]; c.updateProjectionMatrix(); return o.toDataURL('image/jpeg', .82); } catch (e) { return ''; } },
  versusRival(ch) { const L = save.last; if (!unlockedCourt(L.court)) L.court = 'hard'; this.play({ mode: 'match', tag: 'quick', title: 'Вызов', court: L.court, fmt: fmtById(L.fmt), level: Rank.lv(Rank.by[ch.id] ? Rank.r(Rank.by[ch.id]) : 1300), players: [this.me(), this.foe(ch)], onEnd: m => this.end(m) }); },
  season() { const v = Season.s.ev, E = SEASON[Season.s.i]; if (!v) return UI.season(); const f = Season.foe(), fin = v.round === 2; this.play({ mode: 'match', tag: 'season', title: E.n + ': ' + ROUNDS[v.round].toLowerCase(), court: E.court, fmt: fmtById(save.tfmt || 'short'), level: Season.level(f), players: [this.me(), this.foe(f)], show: fin ? { title: 'Финал. ' + E.n, sub: `${courtById(E.court).n}, ${E.p} очков`, kind: 'final', cup: E.n, gold: E.p >= 1000 ? 0xe2b13c : E.p >= 500 ? 0xcfd6dc : 0xc98a4b } : v.round === 1 ? { title: 'Полуфинал. ' + E.n, sub: courtById(E.court).n, kind: 'semi' } : null, onEnd: m => this.end(m) }); }
});
/* Поля ввода новых экранов */
const newInput = e => { const t = e.target, k = t.dataset.mk; if (t.dataset.cm !== undefined && e.type === 'change') { CM.c.p[+t.dataset.cm] = t.value; persist(); UI.keep(() => UI.custom()); return; } if (!k || !UI.mk) return; const m = UI.mk; if (['shirt', 'shorts', 'acc'].includes(k)) m.kit[k] = parseInt(t.value.slice(1), 16); else if (k === 'wc') m.wc = parseInt(t.value.slice(1), 16); else if (k === 'h') { m.h = +t.value; const o = t.parentNode.querySelector('output'); if (o) o.textContent = m.h.toFixed(2) + ' м'; } else m[k] = t.value.replace(/[<>&"]/g, '').trim().slice(0, 14); if (e.type === 'change' && !['name', 'sn', 'cc'].includes(k)) App.creatorPreview(); if (e.type === 'change') { Buddy.touch(); const a = { h: m.h > (UI.h0 || 1.85) ? 'tall' : 'small', name: 'name', sn: 'name', shirt: 'kit', shorts: 'kit', acc: 'kit', wc: 'wear' }[k]; if (k === 'h') UI.h0 = m.h; if (a && (k !== 'name' && k !== 'sn' || m[k])) setTimeout(() => Buddy.say(a, a === 'tall' ? 'stretch' : a === 'small' ? 'shrug' : a === 'name' ? 'fist' : 'flex'), 250); } else Buddy.touch(); };
/* ============================ 16. ИГРА ПО СЕТИ ============================ */
/* В комнате до четырёх человек: хозяин и три гостя, свободные места в паре занимают боты. Матч ведёт компьютер пригласившего («хозяин»): счёт, ауты, боты, смена подач. У друга («гость»)
   идёт такой же матч, но решения он получает от хозяина в виде событий. Каждый сам двигает своего теннисиста и сам
   бьёт по мячу, поэтому управление не запаздывает. Задержку сети прячем: мяч, летящий к далёкому игроку, чуть медленнее. */
const NET_MODES = [['vs', 'Друг против друга', 'один на один'], ['duo', 'Вместе против ботов', 'вы в одной паре'], ['pair', 'Пара на пару', 'от 2 до 4 человек']];
/* Каждый видит себя игроком 0. По месту на корте получаем порядок остальных: напарник — 2, соперники — 1 и 3 */
const NSIZE = { vs: 2, duo: 4, pair: 4 }, seatMap = (g, n) => n === 2 ? [[0, 1], [1, 0]][g] : [[0, 1, 2, 3], [1, 0, 3, 2], [2, 1, 0, 3], [3, 0, 1, 2]][g], NET_V = 2;
const q5 = v => Math.round(v * 1e5) / 1e5, q2 = v => Math.round(v * 100) / 100, BK = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz'], MIRR = [-1, 1, -1, -1, 1, -1, -1, 1, -1];
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, word = (v, n = 14) => String(v === undefined || v === null ? '' : v).replace(/[^\p{L}\p{N} .\-№]/gu, '').trim().slice(0, n);

/* --- два способа связи с одинаковыми командами: join(комната), send(поля), on(список участников), leave() --- */
const RUDE = /ху[йеяё]|пизд|[её]ба[нлт]|ебл|бля|сук[аи]|мудак|гандон|пид[оа]р|шлюх|fuck|shit|bitch|nigg|cunt|dick|porn/i, nk = (v, n) => { const t = word(v, n); return RUDE.test(t.replace(/[ .\-№]/g, '')) ? 'Игрок' : t; }; // имена видят незнакомые люди
const clean = d => { const o = {}; for (const k in d) if (d[k] !== undefined) o[k] = d[k]; return JSON.parse(JSON.stringify(o)); };
const LinkClaude = {
  kind: 'claude', async open() { const c = window.claude; if (!c || !c.use) return null; const r = await Promise.race([c.use('room'), new Promise(q => setTimeout(() => q(null), 15000))]); if (!r) return null; this.r = r; return this; },
  wrap(r, own) {
    const L = { fn: null, me: null, err: null }, un = r.onPeers(c => { const P = c.peers.filter(p => p.kind !== 'agent'); const me = P.find(p => p.sameTab); if (me) L.me = me.peer; if (L.fn) L.fn(P.filter(p => !p.sameTab).map(p => ({ id: p.peer, d: p.presence || {}, own: p.isMe }))); }, e => { if (L.err) L.err(e.code); });
    return { get me() { return L.me; }, on(f) { L.fn = f; }, onErr(f) { L.err = f; }, send(d) { r.presence(clean(d)).catch(() => { }); }, leave() { un(); if (own) r.leave().catch(() => { }); else r.presence({ st: null, nm: null, inv: null }).catch(() => { }); } };
  },
  async join(n) { return n === 'lobby' ? this.wrap(this.r) : this.wrap(await this.r.join('tc-' + n), true); }
};
const LinkServer = {
  kind: 'server', async open() { if (!/^http/.test(location.protocol) || (window.claude && window.claude.use)) return null; // Бесплатный сервер засыпает без гостей и просыпается около минуты: ждём его, а не говорим «сети нет»
    const t0 = Date.now(); this.slow = false; for (;;) {
      let nap = false; try { const r = await fetch('net.json', { cache: 'no-store' }), s = await r.text(); let j = null; try { j = JSON.parse(s); } catch (e) { } if (r.ok && j && j.tennis) { this.lan = (j.lan || []).filter(x => /^http:\/\/[\d.]+:\d+$/.test(x)); return this; } nap = r.status >= 500 || r.status === 429 || (r.ok && !j && /render/i.test(s)); } catch (e) { nap = this.slow && navigator.onLine !== false; }
      if (!nap || Date.now() - t0 > 100000) return null; if (!this.slow) { this.slow = true; if (UI.cur === 'net') UI.net(true); } await new Promise(q => setTimeout(q, 3000));
    } },
  /* Соединение восстанавливается само: место в комнате сервер держит минуту, после возврата обе стороны получают полное состояние */
  join(n, key) {
    return new Promise((ok, no) => {
      const P = new Map(), away = new Set(), L = { fn: null, err: null, me: null, key: key || '', st: 'wait', ping: 0 }, mine = {}; let w = null, q = {}, q1 = {}, to = '', last = 0, tm = 0, dead = false, in1 = false, tries = 0, t0 = 0, rt = 0, seen = 0, pt = 0; const now = () => performance.now(), fire = () => { if (L.fn) L.fn([...P].map(([id, d]) => ({ id, d, away: away.has(id) }))); };
      const out = o => { if (w && w.readyState === 1) { w.send(JSON.stringify(o)); return true; } return false; }, flush = () => { tm = 0; if (dead || L.st !== 'on') return; last = now(); if (Object.keys(q).length && out({ t: 'p', d: q })) q = {}; if (to && out({ t: 'p', to, d: q1 })) { q1 = {}; to = ''; } }, bye = c => { if (dead) return; dead = true; clearInterval(pt); clearTimeout(rt); clearTimeout(tm); removeEventListener('online', wake); L.st = 'off'; P.clear(); if (w) { w.onclose = w.onmessage = w.onerror = null; try { w.close(1000); } catch (e) { } } in1 ? L.err && L.err(c) : no(new Error(c)); };
      const again = () => { if (dead || rt) return; if (!in1 && !key) return bye('closed'); if (!t0) t0 = now(); if (now() - t0 > 57000) return bye('closed'); L.st = 're'; if (Net.badge) Net.badge(); rt = setTimeout(() => { rt = 0; dial(); }, Math.min(4000, 300 * Math.pow(1.8, tries++)) * (.8 + Math.random() * .4)); }, wake = () => { if (L.st === 're' && !dead) { clearTimeout(rt); rt = 0; dial(); } };
      const dial = () => {
        if (w) { w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch (e) { } } let s; try { s = w = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); } catch (e) { return again(); } seen = now(); s.onopen = () => { seen = now(); s.send(JSON.stringify(L.key ? { t: 'join', room: n, k: L.key } : { t: 'join', room: n })); }; s.onclose = s.onerror = () => { if (s === w) again(); };
        s.onmessage = e => {
          seen = now(); if (typeof e.data !== 'string' || e.data.length > 65536) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || typeof m !== 'object') return; const id = typeof m.id === 'string' ? m.id : '';
          if (m.t === 'all' && Array.isArray(m.peers)) { L.me = id; L.key = String(m.k || ''); L.st = 'on'; tries = 0; t0 = 0; P.clear(); away.clear(); m.peers.forEach(x => { if (Array.isArray(x) && x[1] && typeof x[1] === 'object') { P.set(String(x[0]), x[1]); if (x[2] === 0) away.add(String(x[0])); } }); if (in1) { q = {}; q1 = {}; to = ''; out({ t: 'p', d: mine }); if (Net.badge) Net.badge(); fire(); } else { in1 = true; ok({ get me() { return L.me; }, get key() { return L.key; }, get st() { return L.st; }, get ping() { return L.ping; }, on(f) { L.fn = f; fire(); }, onErr(f) { L.err = f; if (dead) f('closed'); }, send(d, one) { const c = clean(d); for (const k in c) { if (c[k] === null) delete mine[k]; else mine[k] = c[k]; if (one) delete q[k]; else delete q1[k]; } if (one) { to = one; Object.assign(q1, c); } else Object.assign(q, c); if (!tm) tm = setTimeout(flush, Math.max(0, 30 - (now() - last))); }, leave() { out({ t: 'leave' }); in1 = false; bye('left'); }, cut() { if (w) w.close(); } }); } return; }
          if (m.t === 'g' || m.t === 'e') { if (n === 'lobby') GE.msg(m); return; } if (m.t === 'full') return bye('full'); if (m.t === 'gone' && in1 && n === 'lobby') { L.key = ''; out({ t: 'join', room: n }); return; } if (m.t === 'gone') return bye(in1 ? 'closed' : 'gone'); if (m.t === 'o') { L.ping = now() - num(m.n, 0, 1e12); return; } if (!id) return; if (m.t === 'j') P.set(id, {}); else if (m.t === 'l') { P.delete(id); away.delete(id); } else if (m.t === 'a') m.on ? away.delete(id) : away.add(id); else if (m.t === 'p' && m.d && typeof m.d === 'object' && !Array.isArray(m.d)) { const d = Object.assign({}, P.get(id), m.d); for (const k in d) if (d[k] === null) delete d[k]; P.set(id, d); } else return; fire();
        };
      };
      addEventListener('online', wake); pt = setInterval(() => { if (dead) return; if (L.st === 'on') { if (now() - seen > 6500) { try { w.onclose = null; w.close(); } catch (e) { } again(); } else out({ t: 'i', n: Math.round(now()) }); } }, 2000); dial();
    });
  }
};

const Net = {
  link: null, state: '', room: null, lobby: null, code: '', host: false, foe: null, here: [], crowd: [], C: new Map(), seat: {}, auto: null, people: [], q: [], n: 0, got: 0, in: [], wins: [0, 0],
  set: { mode: 'vs', court: 'hard', fmt: 'tb', lv: 1 }, now: () => performance.now(),
  get base() { const m = document.querySelector('meta[name="tc3d-link"]'); if (m && m.content) return m.content; if (this.link === LinkServer) { const l = /^(localhost|127\.)/.test(location.hostname) && this.link.lan[0]; return l || location.origin; } return ''; },
  get url() { return this.base ? this.base + '#play-' + this.code : ''; },
  boot() { $('#screen').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ncode') { e.preventDefault(); UI.on('netjoin'); } }); const h = () => { const m = /^#play-([a-z0-9]{4,8})$/.exec(location.hash); if (m) { this.inv = m[1]; if (UI.cur !== 'title' && !App.match.o.net) this.go(this.inv); } }; addEventListener('hashchange', h); h(); const bk = this.backInfo(); if (bk) { this.inv = null; this.bar('Матч с другом ещё идёт', 'Вернуться', 'netresume'); } addEventListener('pagehide', () => { if (this.room) this.room.send({ st: null, pz: 1 }); }); },
  nick() { return word(save.name || charById(save.me.char).short) || 'Игрок'; },
  /* описание теннисиста для второго компьютера: только нужное */
  def() { const c = charById(save.me.char), k = App.me().kit === 15 ? save.me.kit : App.me().kit, KT = KITS[App.me().kit], G9 = Meta.gear(), o = { k: k > 13 ? 0 : k, r: save.me.racket, b: save.me.band, gr: [G9.model || 0, G9.shoes || 0, G9.socks || 0, G9.hat || 0] }; if (k > 13 && KT) o.kc = [KT.shirt, KT.shorts, KT.acc]; if (c.id !== 'mine') return Object.assign(o, { c: c.id }); const m = save.mine; return Object.assign(o, { m: { name: m.name, sn: m.sn, f: m.f, face: m.face, hair: m.hair, hc: m.hc, tone: m.tone, wear: m.wear, wc: m.wc, h: m.h, body: m.body, style: m.style, cc: m.cc }, kc: k === 14 ? [m.kit.shirt, m.kit.shorts, m.kit.acc] : o.kc }); },
  /* чужим данным не верим: собираем игрока заново из проверенных полей */
  who(d, lv) {
    d = d && typeof d === 'object' ? d : {}; const I = (v, n) => Math.floor(num(v, 0, n - 1)); let ch; if (d.m && typeof d.m === 'object') { const s = d.m, f = s.f ? 1 : 0, G = f ? 'f' : 'm', S = STYLES[I(s.style, STYLES.length)], face = FACES[G].includes(s.face) ? s.face : FACES[G][0], hair = HAIRS[G].some(h => h[0] === s.hair) ? s.hair : HAIRS[G][0][0]; ch = Object.assign({ id: 'net', hd: hair, look: { face, hc: I(s.hc, HAIR_COL.length), tone: I(s.tone, TONES.length), wear: I(s.wear, WEAR.length), wc: I(s.wc, 16777216) }, bd: !f && s.body ? 'b_tank' : undefined, name: [word(s.name, 12), word(s.sn)].filter(Boolean).join(' ') || 'Игрок', short: word(s.sn) || word(s.name) || 'Игрок', cc: LANDS.includes(s.cc) ? s.cc : 'МДА', style: S[0], ai: S[1], f: f || undefined, h: num(s.h, 1.6, 2.05, 1.8), kit: 0 }, S[2]); } else ch = CHARS.find(c => c.id === d.c) || (Rank.by[d.c] || { c: CHARS[0] }).c;
    if (d.nm) { const n = nk(d.nm, 12); if (n) ch = Object.assign({}, ch, { short: n, name: n }); } const kit = Array.isArray(d.kc) ? { n: '', shirt: I(d.kc[0], 16777216), shorts: I(d.kc[1], 16777216), acc: I(d.kc[2], 16777216) } : I(d.k, 14); return { ch, kit, racket: I(d.r, RACKETS.length), band: I(d.b, BANDS.length), gear: Array.isArray(d.gr) ? { model: I(d.gr[0], MODELS.length), shoes: I(d.gr[1], SHOES.length), socks: I(d.gr[2], SOCKS.length), hat: I(d.gr[3], HATS.length) } : undefined, up: {}, lv: lv === undefined ? undefined : num(lv, 0, 2, 1) };
  },
  async connect() {
    if (this.link) return true; if (this.busy) return this.busy; this.state = 'wait'; return this.busy = (async () => { const l = await LinkServer.open() || await LinkClaude.open(); this.busy = null; if (!l) { this.state = 'off'; return false; } this.link = l; this.state = 'on'; try { this.lobby = await l.join('lobby'); this.lobby.on(P => { this.here = P.filter(p => p.d.nm && !p.own); this.crowd = P; const me = this.lobby && this.lobby.me; for (const p of P) { const v = p.d.inv; if (v && v.to === me && v.a) { Finder.called(v.code, p); continue; } if (v && v.to === me && v.code !== this.code && v.code !== this.seenInv && /^[a-z0-9]{4,8}$/.test(v.code)) { this.seenInv = v.code; this.offer(v.code, nk(p.d.nm)); } } Finder.look(); if (UI.cur === 'net') UI.net(true); }); this.lobby.onErr(() => { this.lobby = null; this.here = []; this.crowd = []; if (!this.room) { this.link = null; this.state = 'off'; } if (UI.cur === 'net') UI.net(true); }); this.say(); } catch (e) { this.lobby = null; } return true; })();
  },
  say() { if (this.lobby) this.lobby.send(Object.assign({ gv: 1, nm: this.nick(), pl: playing() ? 1 : null, st: this.room || Finder.busy ? 'busy' : Finder.on ? 'find' : 'free' }, Finder.tags())); },
  offer(code, nm) { this.offered = code; this.bar(`${nm} зовёт играть`, 'Принять', 'netyes'); Snd.click(); },
  /* --- комната --- */
  async create() { this.host = true; const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(6)); for (const v of r) s += A[v % A.length]; return this.enter(s); },
  async go(code) { this.inv = null; code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, ''); if (code.length < 4) { this.err = 'Введите код из приглашения.'; return UI.net(true); } this.host = false; if (UI.cur !== 'net') UI.net(); return this.enter(code); },
  async enter(code, back) {
    if (this.joining) return; this.joining = true; try { await this.enter2(code, back); } finally { this.joining = false; }
  },
  async enter2(code, back) {
    const A = this.auto; this.err = ''; this.leave(true); this.auto = A; const show = () => A ? 0 : UI.net(true); if (!await this.connect()) { show(); return; } this.code = code; this.foe = null; this.C.clear(); this.seat = {}; this.people = []; this.wins = [0, 0]; this.gone = false; this.old = false; this.gid = back ? back.gid : 0; this.t0 = this.now();
    try { this.room = await this.link.join(code, back && back.key); } catch (e) { this.room = null; this.err = back ? 'Матч уже закончился: вас слишком долго не было.' : e.message === 'full' ? 'Комната уже заполнена.' : 'Не получилось войти в комнату. Попробуйте ещё раз.'; show(); return; }
    this.bar(); this.room.onErr(() => { if (!this.room) return; this.room = null; this.lost('Связь с комнатой оборвалась.'); this.link = null; this.lobby = null; this.state = ''; }); this.reset(); this.room.on(P => this.peers(P)); this.room.send(Object.assign({ v: NET_V, nm: this.nick(), st: 'room', def: this.def(), h: this.host ? 1 : null, g: null, sl: null, A: null, go: null, e: null, p: null, a: null, r: null, gid: back ? back.gid : 0, rj: this.rjId = back ? Date.now() % 1e9 + 1 : null }, this.host ? { set: this.set } : {})); this.keepKey(); this.say(); if (back) { this.goId = 0; const g = back.gid; this.gid = 0; this.room.on(P => this.peers(P)); if (!App.match.o.net) { this.gid = g; UI.room(); } } else if (!A) UI.room();
  },
  /* Гость, обновивший страницу, может вернуться в тот же матч */
  keepKey() { try { if (this.room && this.room.key && !this.host) sessionStorage.setItem('tc3d-room', JSON.stringify({ code: this.code, key: this.room.key, gid: this.gid, t: Date.now() })); else sessionStorage.removeItem('tc3d-room'); } catch (e) { } },
  backInfo() { try { const o = JSON.parse(sessionStorage.getItem('tc3d-room') || 'null'); return o && /^[a-z0-9]{4,8}$/.test(o.code) && typeof o.key === 'string' && o.gid && Date.now() - o.t < 9e5 ? o : null; } catch (e) { return null; } },
  leave(quiet) { try { sessionStorage.removeItem('tc3d-room'); } catch (e) { } const m = App.match; if (this.room) { this.room.leave(); this.room = null; } this.foe = null; this.C.clear(); this.auto = null; this.code = ''; this.bar(); if (!quiet && m && m.o.net) UI.menu(); this.say(); },
  reset() { this.q = []; this.n = 0; for (const c of this.C.values()) Object.assign(c, { got: 0, in: [], ack: 0, S: null, echo: null, rtt: .1, pz: false, sync: false, rl: 0 }); this.off = undefined; this.pz = false; this.foePz = false; this.pzS = 0; },
  /* Связь с одним человеком: у хозяина таких до трёх, у гостя одна — с хозяином */
  conn(p) { return { id: p.id, d: p.d, away: false, heard: this.now(), got: 0, in: [], ack: 0, S: null, echo: null, rtt: .1, pz: false, sync: false, rl: 0, rj: 0, base: 0, slot: -1 }; },
  get hc() { return this.host ? null : this.C.values().next().value || null; },
  get S() { const c = this.hc; return c ? c.S : null; }, get in() { const c = this.hc; return c ? c.in : []; },
  get rtt() { const c = this.C.values().next().value; return c ? c.rtt : .1; }, get heard() { let t = this.now(); for (const c of this.C.values()) t = Math.min(t, c.heard); return t; },
  get many() { return this.C.size > 1 || this.mode === 'pair'; },
  by(i) { for (const c of this.C.values()) if (c.slot === i) return c; return null; },
  who1(id) { if (id === 'h') { const h = this.host ? { d: { nm: this.nick(), def: this.def(), st: 'room' } } : this.people.find(p => p.d.h); return h ? { nm: nk(h.d.nm, 12) || 'Игрок', def: h.d.def, me: this.host, st: h.d.st } : null; } const me = this.room && this.room.me; if (id === me) return { nm: this.nick(), def: this.def(), me: true, st: 'room' }; const p = this.people.find(x => x.id === id); return p ? { nm: nk(p.d.nm, 12) || 'Игрок', def: p.d.def, st: p.d.st } : null; },
  /* Кто где стоит: 0 и 2 — одна пара, 1 и 3 — другая. Пустые места займут боты */
  seats() {
    const ids = [...this.C.keys()], n = ids.length; if (n > 1 && this.set.mode !== 'pair') { this.set.mode = 'pair'; this.room.send({ set: Object.assign({}, this.set) }); } const L = this.set.mode === 'vs' ? ['h', ''] : ['h', '', '', '']; for (const id in this.seat) if (!this.C.has(id)) delete this.seat[id];
    if (this.set.mode === 'vs') { if (n) L[1] = ids[0]; } else if (this.set.mode === 'duo') { if (n) L[2] = ids[0]; } else { for (const id of ids) { let s = this.seat[id]; if (!s || L[s]) s = [1, 2, 3].find(i => !L[i] && !ids.some(x => x !== id && this.seat[x] === i)) || [1, 2, 3].find(i => !L[i]); this.seat[id] = s; L[s] = id; } } return L;
  },
  swap(id) { const s = this.seat[id]; if (!s) return; const L = this.seats(), to = (s % 2 ? [2] : [1, 3]), k = to.find(i => !L[i]) || to[0]; if (L[k]) this.seat[L[k]] = s; this.seat[id] = k; this.tell(); UI.room(true); },
  tell() { if (this.room && this.host) this.room.send({ g: [...this.C.keys()], sl: this.seats() }); },
  /* пришло состояние участников */
  peers(P) {
    if (!this.room) return; const m = App.match, live = m && m.o.net && !m.ended, me = this.room.me; this.people = P; if (P.some(p => p.d.v && p.d.v !== NET_V) && !this.old) { this.old = true; this.err = 'У друга открыта другая версия игры. Пусть оба закроют игру и откроют её снова.'; }
    if (this.host) {
      let ch = false; for (const p of P) { if (p.d.h || p.d.v !== NET_V) continue; let c = this.C.get(p.id); if (!c) { if (live || this.C.size >= (this.auto ? 1 : 3)) continue; this.C.set(p.id, c = this.conn(p)); ch = true; if (this.C.size === 1) this.wins = [0, 0]; if (!this.auto) { if (UI.cur !== 'room') this.bar(`${nk(p.d.nm)} в комнате`, 'Вернуться', 'netback'); Snd.click(); } } c.d = p.d; c.away = !!p.away; if (!c.away) c.heard = this.now(); this.data(p.d, c); if (live && p.d.rj && p.d.rj !== c.rj) { c.rj = p.d.rj; if (p.d.gid === this.gid) this.resync(m, c); } if (live && c.sync && p.d.gid !== this.gid) { this.out(c, 'больше не в матче'); ch = true; } }
      for (const c of [...this.C.values()]) if (!P.some(p => p.id === c.id)) { if (live) this.out(c, 'больше не в игре'); this.C.delete(c.id); ch = true; } if (!this.room) return; if (ch) this.tell(); const c = this.C.values().next().value; this.foe = c || null;
    } else {
      const f = P.find(p => p.d.h && p.d.v === NET_V), was = this.foe, G = f && Array.isArray(f.d.g) ? f.d.g : []; this.full = !!(f && G.length && !G.includes(me)); this.busyR = this.full && f.d.st === 'play'; let c = this.hc; if (c && (!f || c.id !== f.id)) { this.C.clear(); c = null; } if (f && !this.full) { if (!c) this.C.set(f.id, c = this.conn(f)); c.d = f.d; c.away = !!f.away; if (!c.away) c.heard = this.now(); this.data(f.d, c); } this.foe = f && !this.full ? c : null;
      if (was && !f && live) this.lost('Хозяин комнаты вышел из игры.'); if (this.room && f && !this.full && f.d.go && f.d.go.id !== this.gid && f.d.go.id !== this.goId) { this.goId = this.gid = f.d.go.id; this.startGuest(f.d.go); this.keepKey(); } else if (this.room && live && f && (!f.d.go || f.d.go.id !== this.gid)) this.lost(this.auto ? 'Соперник вышел из матча.' : 'Хозяин комнаты вышел из матча.');
    }
    if (!this.room) return; const k = JSON.stringify([P.map(p => [p.id, p.d.nm, p.d.st, p.d.set, p.d.def, p.d.g, p.d.sl]), this.full, this.err]); if (k !== this.rk) { this.rk = k; if (UI.cur === 'room') UI.room(true); } if (this.auto) Finder.met();
  },
  /* Человек вышел посреди матча: в паре его место занимает бот, один на один матч заканчивается */
  out(c, why) {
    const m = App.match, nm = nk(c.d.nm, 12) || 'Друг', s = c.slot; this.C.delete(c.id); if (!(m && m.o.net) || m.ended) return; if (this.mode !== 'pair' || !this.C.size || !(s > 0) || !m.botIn) { this.lost(this.auto ? 'Соперник вышел из матча.' : `${nm} ${why}.`); return; } m.botIn(s); this.cmd('bo', { i: s, m: nm }); this.tell(); this.bar(`${nm} ${why}. Дальше играет бот`, '', '', 4000);
  },
  data(d, c) {
    const t = this.now(); let r = d.r, a = d.a; if (!this.host) { const me = this.room.me, A = Array.isArray(d.A) ? d.A.find(x => Array.isArray(x) && x[0] === me) : null; if (!A) { r = null; a = 0; } else { a = A[1]; r = [A[2], A[3]]; if (this.rjId && A[4] === this.rjId) { this.rjId = 0; c.got = num(A[5], 0, 1e9); c.in = []; } } }
    if (Array.isArray(r) && r[0] && r[0] !== c.rl) { c.rl = r[0]; const x = (t - r[0] - num(r[1], 0, 5000)) / 1000; if (x > 0 && x < 3) c.rtt = lerp(c.rtt, x, .15); } if (typeof d.q === 'number' && (!c.echo || c.echo[0] !== d.q)) c.echo = [d.q, t]; c.pz = !!d.pz; this.foePz = [...this.C.values()].some(x => x.pz); if (this.rjId) return; /* хозяин ещё не начал отсчёт событий заново */ if (d.gid === this.gid) c.ack = Math.max(c.ack, num(a, 0, 1e9)); else if (this.host) return;
    let lo = 1e9; for (const x of this.C.values()) lo = Math.min(lo, x.ack); this.q = this.q.filter(e => e.n > lo); if (Array.isArray(d.e) && d.p && d.p.g === this.gid && !(this.host && d.rj && d.rj !== c.rj)) for (const e of d.e) if (e && e.n === c.got + 1) { c.got++; c.in.push(e); }
    if (d.p && d.p.g === this.gid && (!c.S || d.p.t !== c.S.t || d.p.i !== c.S.i)) { c.S = d.p; if (this.host) return; if (this.buf) { this.buf.push(d.p); if (this.buf.length > 40) this.buf.shift(); } if (typeof d.p.t === 'number') { const o = d.p.t - t / 1000; this.off = this.off === undefined || o > this.off || o < this.off - .6 ? o : lerp(this.off, o, .01); } }
  },
  /* Друг вернулся после обновления страницы: счёт отправляем целиком, текущее очко переигрываем */
  resync(m, c) { c.got = 0; c.in = []; c.base = c.ack = this.n; c.S = null; this.cmd('sy', { S: m.score2(), T: m.statA(), sn: 1 }); if (!m.ended && !(m.last && m.last.match)) { UI.card(null); m.card = 0; m.begin(true); } this.bar(`${nk(c.d.nm, 12)} снова в игре, очко переигрывается`, '', '', 3000); },
  /* Значок связи */
  badge() {
    const e = $('#netst'); if (!e) return; const R1 = this.room, m = App.match, live = m && m.o.net && !m.ended; if (!R1 || (!live && UI.cur !== 'room')) { e.hidden = true; e.k = ''; return; } const gone = [...this.C.values()].find(c => c.away), nm = gone ? nk(gone.d.nm) : '', quiet = this.now() - this.heard, ms = Math.round((live || !R1.ping ? this.rtt * 1000 : R1.ping) / 10) * 10; let c = 'ok', t = `Подключено · ${ms} мс`;
    if (R1.st === 're') { c = 're'; t = 'Переподключаемся…'; } else if (gone) { c = 'off'; t = `${nm} без связи, ждём`; } else if (!this.foe) t = 'Подключено'; else if (live && quiet > 1200 && !this.foePz) { c = 'bad'; t = quiet > 2500 ? 'Связь пропала, ждём…' : 'Плохое соединение'; } else if (ms > 280) { c = 'slow'; t = `Задержка · ${ms} мс`; } const k = c + t + live; if (e.k !== k) { e.k = k; e.className = c + (live ? '' : ' rm'); e.innerHTML = `<i></i><span>${esc(t).replace(' · ', '<s> · </s>')}</span>`; } e.hidden = false;
  },
  cmd(k, o) { this.q.push(Object.assign({ n: ++this.n, k }, o)); },
  /* --- начало матча --- */
  start() {
    if (!this.host || !this.C.size || App.match && App.match.o.net) return; const s = this.set, sl = this.seats(), used = new Set([save.me.char]), P = [...this.C.values()]; P.forEach(c => { if (c.d.def && c.d.def.c) used.add(c.d.def.c); }); if (P.some(c => c.d.st === 'play')) return;
    const bot = () => { const c = pick(CHARS.filter(x => !used.has(x.id))) || pick(CHARS); used.add(c.id); return { c: c.id, k: c.kit, r: Math.floor(rnd(5)), b: 0 }; }, names = new Set(), D = sl.map((id, i) => { if (!id) return bot(); const c = id === 'h' ? null : this.C.get(id), d = c ? JSON.parse(JSON.stringify(c.d.def || {})) : this.def(); let nm = c ? nk(c.d.nm, 12) || 'Друг' : this.nick(); for (let k = 2; names.has(nm); k++) nm = nm.slice(0, 10) + ' ' + k; names.add(nm); d.nm = nm; if (c) c.slot = i; return d; });
    if (s.mode === 'vs') { if (!D[0].kc && !D[1].kc && D[0].k === D[1].k) D[1].k = (D[1].k + 3) % 8; } else { D[2].k = D[0].k; D[2].kc = D[0].kc; let k = D[1].k; if (k === D[0].k) k = (k + 3) % 8; D[1].k = D[3].k = k; D[3].kc = D[1].kc; } this.gid = Date.now() % 1e9; const go = { id: this.gid, mode: s.mode, court: s.court, fmt: s.fmt, lv: s.lv, first: rnd() < .5 ? 0 : 1, wx: s.court === 'arena' ? 'sun' : pick(['sun', 'sun', 'cloud', 'wind']), sl, pl: D }; this.room.send({ go, st: 'play', gid: this.gid, e: [], p: null, A: null }); this.launch(go);
  },
  startGuest(go) { if (!go || !NSIZE[go.mode] || !Array.isArray(go.pl) || go.pl.length !== NSIZE[go.mode] || !Array.isArray(go.sl) || !go.pl.every(x => x && typeof x === 'object') || go.sl.indexOf(this.room.me) < 1) return; this.room.send({ st: 'play', gid: go.id, e: [], p: null, a: 0 }); this.launch(go); },
  launch(go) {
    this.reset(); this.gone = false; this.synced = false; this.bar(); Finder.stop(); this.mode = go.mode; const g = this.slot = this.host ? 0 : go.sl.indexOf(this.room.me); this.map = seatMap(g, go.pl.length); this.flip = g % 2 === 1; const lv = num(go.lv, LV_MIN, LV_MAX, 1), pl = this.map.map((h, i) => { const hum = !!go.sl[h], p = this.who(go.pl[h], hum ? undefined : go.mode === 'duo' ? lv : Math.max(.8, lv)); p.human = hum; p.net = i > 0 && (this.host ? hum : true); return p; }), F = num(go.first, 0, 1), court = COURTS.some(c => c.id === go.court) ? go.court : 'hard';
    save.seenHelp = 1; this.buf = []; const o = { mode: 'match', tag: 'net', net: this.host ? 'host' : 'guest', title: 'Матч по сети', court, fmt: fmtById(FORMATS.some(f => f.id === go.fmt) ? go.fmt : 'tb'), level: lv, first: this.flip ? 1 - F : F, wx: WX[go.wx] ? go.wx : 'sun', players: pl, onEnd: m => App.end(m) }; this.t1 = this.now(); this.wt = 0; App.play(o);
  },
  /* --- конец матча --- */
  ended(m) {
    const w = m.score.winner === 0, vs = this.mode === 'vs', news = []; w ? save.st.ow = (save.st.ow || 0) + 1 : save.st.ol = (save.st.ol || 0) + 1; if (vs) this.wins[w ? 0 : 1]++; if (this.auto && this.auto.key === 'duel' && w) { const cn = 25 * GE.x('cups'); save.cups += cn; save.cupsBest = Math.max(save.cupsBest, save.cups); news.push(`Кубки: +${cn}${GE.x('cups') > 1 ? ' (ивент ×' + GE.x('cups') + ')' : ''}, всего ${save.cups}`); } Prog.match(m, w); persist(); App.menuMusic(); const nm = this.foe ? nk(this.foe.d.nm) : 'Друг'; UI.results(m, vs ? [`Счёт с игроком ${esc(nm)}: ${this.wins[0]} : ${this.wins[1]}`, ...news] : this.mode === 'duo' ? [w ? 'Вы победили вместе!' : 'Боты оказались сильнее. Попробуйте ещё раз!'] : [w ? 'Ваша пара победила!' : 'Другая пара сегодня сильнее. Реванш?']); if (this.room) { this.fin = this.now(); this.room.send({ st: 'room' }); } if (!w) { const h = $('.res'); if (h) h.classList.add('lose'); }
  },
  quit() { const m = App.match; if (!m || !m.o.net) return; this.bar(); if (this.room) { this.gid = 0; this.room.send({ st: 'room', gid: 0, go: this.host ? null : undefined, e: null, p: null, A: null, pz: null }); } },
  lost(t) { const m = App.match; this.err = t; if (m && m.o.net) { if (m.ended || (m.last && m.last.match)) return; m.ended = true; App.demo(); if (this.auto) { this.leave(true); this.err = ''; UI.menu(); } else this.room ? UI.room() : UI.net(); this.bar(t, '', '', 5000); } else if (!this.room && UI.cur === 'room') UI.net(); },
  bar(t, b, act, ms) { const e = $('#netmsg'); clearTimeout(this.bt); if (!t) { e.hidden = true; e.k = ''; return; } const k = t + b; if (e.k !== k) { e.k = k; e.innerHTML = `<span>${esc(t)}</span>${b ? `<button data-act="${act}">${b}</button>` : ''}`; } e.hidden = false; if (ms) this.bt = setTimeout(() => this.bar(), ms); },
  /* --- каждый кадр --- */
  tick(dt) {
    Finder.tick(); if (!this.room) { if (!$('#netst').hidden) this.badge(); return; } this.bgT = (this.bgT || 0) + dt; if (this.bgT > .5) { this.bgT = 0; this.badge(); } const m = App.match, t = this.now(), live = m && m.o.net && !m.ended, C = [...this.C.values()], ec = c => c.echo ? [c.echo[0], Math.round(t - c.echo[1])] : [0, 0], A = () => C.map(c => [c.id, c.got, ...ec(c), c.rj || 0, c.base || 0]);
    if (!live) { if (t - (this.hb || 0) > 1000) { this.hb = t; this.room.send(this.host ? { q: Math.round(t), A: A() } : { q: Math.round(t), r: C[0] ? ec(C[0]) : null }); } return; }
    if (this.host) for (const c of C) { if (!c.sync && c.d.gid === this.gid && c.d.p && c.d.p.g === this.gid) c.sync = true; const q = t - c.heard, late = !c.sync && t - Math.max(this.t1, this.wt || 0) > 45000; if (q > (C.length > 1 ? 30000 : 63000) || late) { if (C.length > 1) { this.out(c, 'без связи'); return; } this.lost(this.auto ? 'Соперник потерял связь.' : 'Связь с другом потеряна.'); return; } }
    const quiet = t - this.heard, no = this.host ? C.find(c => !c.sync) : this.S ? null : C[0], wait = !!no || !C.length; if (!wait) this.synced = true; m.np = wait || this.foePz || quiet > 2500; if (m.last && m.last.match) m.np = false; const nm = no ? nk(no.d.nm, 12) || 'Друг' : '', pzn = C.find(c => c.pz);
    this.wt = wait ? this.wt || t : 0; /* 45 секунд на выход на корт — от начала ожидания, а не от начала матча */ if (!this.host && (quiet > 63000 || (wait && t - this.wt > 45000))) { this.lost('Связь с хозяином комнаты потеряна.'); return; } if (UI.cur !== '') this.bar(); else if (m.last && m.last.match) this.bar(); else if (wait) this.bar(`Ждём: ${nm} выходит на корт`); else if (this.foePz) this.bar(this.many && !this.host ? 'Пауза: ждём игроков' : `${nk(pzn.d.nm, 12)}: пауза`); else if (/^Ждём|пауза|^Пауза/.test($('#netmsg').k || '')) this.bar();
    if (t - (this.lt || 0) > (this.many && C.length > 1 ? 42 : 31)) { this.lt = t; let e = [], L = 0; for (const x of this.q) { L += JSON.stringify(x).length; if (L > (C.length > 1 ? 1400 : 2100) && e.length) break; e.push(x); } const o = { q: Math.round(t), pz: m.paused || (this.host && this.foePz && C.length > 1) ? 1 : null, gid: this.gid, e, p: m.pack() }; if (this.host) { o.A = A(); this.room.send(o); } else { o.r = C[0] ? ec(C[0]) : null; o.a = C[0] ? C[0].got : 0; this.room.send(o, C[0] && C[0].id); } }
  }
};

class NetMatch extends Match {
  constructor(w, o) { super(w, o); this.role = o.net; this.pl.forEach((p, i) => { p.net = !!o.players[i].net; }); if (o.net === 'guest') { this.ai = this.pl.map(() => null); this.mir = Net.flip ? -1 : 1; } this.bt = 0; this.anN = 0; this.ev0 = true; if (o.net === 'host') Net.cmd('bg', { f: 1, s: this.srv, c: this.rcv }); }
  get guest() { return this.o.net === 'guest'; }
  get srvT() { return this.nb ? this.nb.s % 2 : super.srvT; }
  get srv() { return this.nb ? this.nb.s : super.srv; }
  get rcv() { return this.nb ? this.nb.c : super.rcv; }
  /* кто из далёких игроков должен отбивать этот мяч (решает хозяин) */
  get remote() { if (this.guest) return null; const l = this.ball.last; return this.pl.find(p => p.net && p.human && p.team !== l && this.mine(p)); }
  /* Человек вышел из пары: дальше его теннисистом управляет компьютер */
  botIn(i) { const p = this.pl[i]; if (!p || !p.net) return; p.human = p.net = false; p.arm = null; p.vx = p.vz = 0; this.ai[i] = new AI(this, p, Math.max(.8, this.o.level || 1), {}); this.ai[i].pause = 1; if (this.state === 'toss' && this.srv === i) { this.ball.held = true; this.tossT = 0; p.a.sw.mode = 'idle'; this.set('ready'); } this.tkId = -1; }
  /* перевод координат и номеров между двумя сторонами корта */
  mi(v) { return Net.flip ? -v : v; }
  ix(i) { const k = Net.map.indexOf(num(i, 0, 3)); return k < 0 ? 0 : k; }
  bOut() { const b = this.ball; for (const k of BK) b[k] = q5(b[k]); return BK.map(k => b[k]); }
  bIn(a) { if (!Array.isArray(a) || a.length !== 9 || !a.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1000)) return false; const b = this.ball; BK.forEach((k, i) => { b[k] = Net.flip ? a[i] * MIRR[i] : a[i]; }); return Math.hypot(b.vx, b.vy, b.vz) < 90; }
  mirr(a) { return Net.flip ? a.map((v, i) => v * MIRR[i]) : a; }
  /* --- хозяин сообщает о событиях --- */
  begin(f) { if (this.guest && this.ev0 && !this.auth) return; super.begin(f); this.bgN = (this.bgN || 0) + 1; if (this.ev0 && !this.guest) Net.cmd('bg', { t: q5(this.t), f: f ? 1 : 0, s: this.srv, c: this.rcv }); }
  ready() { if (this.guest && !this.auth) return; super.ready(); if (!this.guest) Net.cmd('rd', { t: q5(this.t), sn: this.serveNo, s: this.srv, c: this.rcv }); }
  toss() { super.toss(); const p = this.pl[this.srv]; if (!this.guest) Net.cmd('ts', { t: q5(this.t) }); else if (!p.net && !this.auth) Net.cmd('ts'); }
  statA() { const T1 = p => { const s = p.stats; return [s.pts, s.aces, s.df, s.win, s.ue, s.fsIn, s.fsTot, s.srv, s.max, s.bp, s.games, Math.round(s.dist), s.netpt, s.svw || 0, s.svt || 0]; }; return [T1(this.pl[0]), T1(this.pl[1])]; }
  /* Гость ставит счёт хозяина */
  setScore(e) {
    const f = a => Net.flip ? [a[1], a[0]] : [a[0], a[1]], S = this.score, s = e.S; if (s && Array.isArray(s.s) && Array.isArray(s.p) && s.s.every(Array.isArray)) { const n = v => Math.floor(num(v, 0, 99)); S.sets = s.s.slice(0, 5).map(a => f([n(a[0]), n(a[1])])); S.pts = f([n(s.p[0]), n(s.p[1])]); S.gameServer = Net.flip ? 1 - (s.g ? 1 : 0) : s.g ? 1 : 0; S.gno = n(s.n); S.tb = !!s.b; const W2 = [0, 0]; S.sets.slice(0, S.over ? undefined : -1).forEach(q => { W2[q[0] > q[1] ? 0 : 1]++; }); if (!S.over) S.won = W2; }
    if (Array.isArray(e.T)) f(e.T).forEach((a, i) => { if (Array.isArray(a)) ['pts', 'aces', 'df', 'win', 'ue', 'fsIn', 'fsTot', 'srv', 'max', 'bp', 'games', 'dist', 'netpt', 'svw', 'svt'].forEach((k, j) => { this.pl[i].stats[k] = num(a[j], 0, 1e5); }); }); this.hud();
  }
  /* Короткая подпись счёта: гость сверяет её со своей */
  sig() { const S = this.score, f = a => this.guest && Net.flip ? [a[1], a[0]] : a; return S.sets.map(a => f(a).join('')).join('-') + '|' + f(S.pts).join('-'); }
  score2() { const S = this.score; return { s: S.sets.map(a => a.slice()), p: S.pts.slice(), g: S.gameServer, n: S.gno, b: S.tb ? 1 : 0 }; }
  sent(p, sv) { const b = this.ball, sw = p.a.sw; b.kmh = Math.round(b.kmh); this.bt = 0; let tk; if (this.dbl && !this.guest && !sv) { this.pl.forEach(q => q.team !== b.last && this.mine(q)); tk = this.tk; } const z = this.guest ? undefined : q2(this.slow()); Net.cmd('ht', { z, t: q5(this.t), i: p.idx, b: this.mirr(this.bOut()), h: b.hitId, sv: sv ? 1 : 0, y: b.type, q: q2(b.q || 0), w: b.pow ? 1 : 0, u: b.kmh, a: [sw.kind, q2(sw.c.x), q2(sw.c.y), q2(sw.c.z), sw.type], l: this.lastT ? [q2(this.mi(this.lastT.x)), q2(this.mi(this.lastT.z))] : 0, d: tk }); }
  strike(p, ...a) { super.strike(p, ...a); this.sent(p); }
  strikeServe(ty, q) { const p = this.pl[this.srv]; super.strikeServe(ty, q); this.ball.type = ty; this.sent(p, true); }
  fault(why) { if (this.guest && !this.auth) return; if (!this.guest) Net.cmd('ft', { t: q5(this.t), y: why, j: this.jOut() }); this.inFt = true; super.fault(why); this.inFt = false; }
  jOut() { const h = this.hk; return h ? [q5(this.mi(h.x)), q5(this.mi(h.z)), q2(this.mi(h.vx)), q2(this.mi(h.vz)), q5(h.d), h.sv ? 1 : 0] : 0; }
  jIn(j) { this.hk = Array.isArray(j) && j.length === 6 && j.every(v => typeof v === 'number') ? { x: this.mi(j[0]), z: this.mi(j[1]), vx: this.mi(j[2]), vz: this.mi(j[3]), d: j[4], sv: !!j[5], i: this.rn || 0 } : null; this.hkAuto = this.hk && Math.abs(this.hk.d) < .05; }
  point(w, x, k) {
    if (this.guest) { if (this.auth && !this.inFt) super.point(w, x, k); return; } const rl = this.rally, hk = this.jOut(), q = this.ball.q || 0; this.pend = 0; super.point(w, x, k); Net.cmd('pt', { t: q5(this.t), w, x, y: k, rl, j: hk, q: q2(q), s: this.srv, c: this.rcv, S: this.score2(), T: this.statA(), b: this.ball.who });
  }
  /* второй отскок у далёкого игрока: ждём мгновение, вдруг его удар ещё в пути */
  bounce() {
    const b = this.ball; if (this.state !== 'rally') return super.bounce(); if (this.guest) { b.bounces++; if (this.serveLive) { this.serveLive = false; b.bounces = 1; } return; }
    if (this.pend > 0) return; const r = this.remote; if (!this.serveLive && b.bounces === 1 && r && !this.force) { this.pend = .22; return; } super.bounce(); if (this.state === 'fault' && this.isLet) Net.cmd('lt', { t: q5(this.t) });
  }
  tryHit(p) { if (p.net && (this.guest || p.human)) return; super.tryHit(p); }
  body(p) { return p.net && (this.guest || p.human) ? false : this.guest ? false : super.body(p); }
  /* одинаковые «случайности» отскока у обоих: зерно берём из номера удара */
  physics(h) {
    const b = this.ball, k = this.slow(); this.phT = (this.phT || 0) + k; if (this.phT < 1) return; this.phT -= 1; this.bt += h; const R0 = Math.random; let s = (b.hitId * 7919 + b.bounces * 104729 + (b.net ? 31 : 0) + 17) % 2147483647; Math.random = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; const was = b.bounces, n = b.net; try { super.physics(h); } finally { Math.random = R0; } if (!this.guest && this.state === 'rally' && (b.bounces !== was || b.net !== n)) Net.cmd('bn', { t: q5(this.t), h: b.hitId, a: q5(this.bt), b: this.mirr(BK.map(q => q5(b[q]))), o: b.bounces, N: b.net ? 1 : 0, v: this.serveLive ? 1 : 0 });
  }
  slow() {
    const b = this.ball; if (this.state !== 'rally' || b.last < 0) return 1; const P = this.pl[b.who]; let far, tt = .125; if (this.guest) { far = P === this.pl[0]; if (!far) return this.zh === b.hitId && !(P.team === 1 && this.mine(this.pl[0])) ? this.zk : 1; const R9 = Net.S && Array.isArray(Net.S.R) ? Net.S.R : []; let x = 0; this.pl.forEach(p => { if (p.team === 1) x = Math.max(x, num(R9[Net.map[p.idx]], 0, 1)); }); tt += Net.rtt + (Net.many ? x : 0); } else { const r = this.remote; far = !!r; if (r) { const c = Net.by(r.idx); tt += c ? c.rtt : .1; } } if (!far) return 1; if (this.slH !== b.hitId) { this.slH = b.hitId; let F = 1.2; const q = predict(b, this.surf), sd = -P.side; for (const s of q) if (s.z * sd > COURT.L + .1) { F = s.t; break; } this.slK = clamp(F, .5, 2.2) / (clamp(F, .5, 2.2) + clamp(tt, 0, .6)); } return this.slK;
  }
  aim(p, s) { return p.net && p.na ? p.na : super.aim(p, s); }
  /* --- управление теннисистом, который сидит за другим компьютером --- */
  human(p, dt) { if (!p.net) return super.human(p, dt); return this.guest ? this.follow(p, dt) : this.drive(p, dt); }
  drive(p, dt) {
    const cn = Net.by(p.idx), S = cn && cn.S; if (this.state === 'walk') { this.toSpot(p, dt); return; } if (this.state === 'fault' || this.state === 'over' || !S || S.b !== this.bgN || !Array.isArray(S.m)) { p.move(dt, 0, 0); return; } const [x, z, vx, vz, st, ar] = S.m, age = clamp((Net.now() - cn.heard) / 1000, 0, .15); p.stam = num(st, 0, 100, 100); this.put(p, this.mi2(x) + this.mi2(vx) * age, this.mi2(z) + this.mi2(vz) * age, this.mi2(vx), this.mi2(vz), dt); if (this.state === 'rally') p.stats.dist += Math.hypot(p.vx, p.vz) * dt; if (this.state === 'rally' && this.ball.last !== p.team && ar && R_TYPE[ar[0]]) { if (!p.arm) p.arm = { type: R_TYPE[ar[0]], t: this.t, held: !!ar[1], rel: this.t }; p.arm.held = !!ar[1]; } else p.arm = null;
  }
  mi2(v) { v = num(v, -30, 30); return this.guest ? this.mi(v) : v; }
  put(p, x, z, vx, vz, dt) { const far = Math.hypot(x - p.x, z - p.z) > 2.5, k = far ? 1e3 : 22; p.x = clamp(damp(p.x, x, k, dt), -COURT.WX + .6, COURT.WX - .6); p.z = p.side * clamp(p.side * damp(p.z, z, k, dt), .7, COURT.WZ - 1.4); if (dt > 0) { p.aax = damp(p.aax, clamp((vx - p.vx) / dt, -30, 30), 9, dt); p.aaz = damp(p.aaz, clamp((vz - p.vz) / dt, -30, 30), 9, dt); } p.vx = clamp(vx, -9, 9); p.vz = clamp(vz, -9, 9); }
  follow(p, dt) {
    if (this.state === 'walk') { this.toSpot(p, dt); return; } const B = Net.buf, h = Net.map[p.idx], g = this.gt; let a = null, b = null; for (let i = B.length - 1; i >= 0; i--) { if (B[i].t <= g) { a = B[i]; b = B[i + 1] || a; break; } } if (!a) a = b = B[0]; if (!a || a.b !== this.hbN || !Array.isArray(a.P) || !a.P[h] || !b.P || !b.P[h] || b.b !== a.b) { p.move(dt, 0, 0); return; }
    const u = a.P[h], v = b.P[h], k = b.t > a.t ? clamp((g - a.t) / (b.t - a.t)) : 0, L = i => lerp(num(u[i], -30, 30), num(v[i], -30, 30), k), ex = a === b ? clamp(g - a.t, 0, .12) : 0; this.put(p, this.mi(L(0) + L(2) * ex), this.mi(L(1) + L(3) * ex), this.mi(L(2)), this.mi(L(3)), dt); p.stam = num(u[4], 0, 100, 100); const ar = u[5]; if (this.state === 'rally' && this.ball.last !== p.team && this.ball.last >= 0 && ar && R_TYPE[ar[0]]) { if (!p.arm) p.arm = { type: R_TYPE[ar[0]], t: this.t, held: true, rel: 0 }; p.arm.held = !!ar[1]; } else p.arm = null;
  }
  /* что отправляем 30 раз в секунду */
  pack() { this.pi = (this.pi || 0) + 1; const A = p => p.arm ? [R_TYPE.indexOf(p.arm.type), p.arm.held ? 1 : 0] : 0, o = { g: Net.gid, i: this.pi, t: q5(this.t), b: this.guest ? this.hbN : this.bgN }; if (this.guest) { const p = this.pl[0]; o.m = [q2(this.mi(p.x)), q2(this.mi(p.z)), q2(this.mi(p.vx)), q2(this.mi(p.vz)), Math.round(p.stam), A(p)]; delete o.t; } else o.k = this.sig(); if (!this.guest) o.P = this.pl.map(p => [q2(p.x), q2(p.z), q2(p.vx), q2(p.vz), Math.round(p.stam), A(p)]); if (!this.guest && Net.C.size > 1) { o.R = [0, 0, 0, 0]; for (const c of Net.C.values()) if (c.slot > 0) o.R[c.slot] = q2(c.rtt); } return o; }
  update(dt) {
    if (this.paused || this.np) { if (!this.guest || this.paused) return; } if (this.guest) { this.gt = Net.off === undefined ? 0 : Math.min(Net.now() / 1000 + Net.off - .07, Net.S ? Net.S.t + .12 : 0); if (this.rep && Net.in.length > 14) this.stopReplay(); if (!this.rep) { let e; while ((e = Net.in[0]) && (e.t === undefined || e.t <= this.gt || Net.in.length > 30)) { Net.in.shift(); this.auth = true; try { this.take(e); } finally { this.auth = false; } if (this.dead) return; } } if (this.np) return; { const s = Net.S; if (s && s.k && !Net.in.length && !Net.q.length && s.k !== this.sig() && !this.score.over) { this.bad = (this.bad || 0) + dt; if (this.bad > 2.5) { this.bad = -4; Net.cmd('rq'); } } else if (this.bad > 0) this.bad = 0; } }
    else { for (const c of [...Net.C.values()]) while (c.in.length) { this.hear(c.in.shift(), c); if (this.dead) return; } if (this.pend > 0 && (this.pend -= dt) <= 0) { this.pend = 0; if (this.state === 'rally' && this.ball.bounces === 1) { this.force = true; this.bounce(); this.force = false; } } } super.update(dt);
  }
  /* мяч после удара, сделанного за другим компьютером */
  adopt(p, e) {
    const b = this.ball, keep = BK.map(k => b[k]); if (!this.bIn(e.b)) { BK.forEach((k, i) => { b[k] = keep[i]; }); return false; } const ty = R_TYPE.includes(e.y) ? e.y : 'flat'; b.last = p.team; b.who = p.idx; b.bounces = 0; b.hitId = this.hitN = Math.max(this.hitN + (this.guest ? 0 : 1), this.guest ? num(e.h, 0, 1e6) : 0); b.held = b.hidden = b.net = false; b.roll = b.wall = false; b.hitT = this.t; b.kmh = Math.round(num(e.u, 0, 300)); b.type = ty; b.q = num(e.q, 0, 1); b.pow = !!e.w; this.bt = 0; this.phT = 0; this.pend = 0; this.lastT = Array.isArray(e.l) ? { x: this.mi2(e.l[0]), z: this.mi2(e.l[1]) } : null;
    const sw = p.a.sw, A = Array.isArray(e.a) ? e.a : []; sw.mode = 'follow'; sw.s = 0; sw.kind = R_KIND.includes(A[0]) ? A[0] : 'fh'; sw.c.set(num(A[1], -2, 2, .7), num(A[2], 0, 3, 1), num(A[3], -2, 2, -.5)); sw.type = R_TYPE.includes(A[4]) ? A[4] : 'flat';
    if (e.sv) { this.serveLive = true; this.netLet = false; this.rally = 1; if (this.serveNo === 1) p.stats.fsTot++; p.stats.srv = Math.max(p.stats.srv, b.kmh); p.vy = 1.7; this.set('rally'); this.launched(p); Snd.serve(b.kmh / 210); } else { this.serveLive = false; if (this.state !== 'rally') this.set('rally'); this.launched(p); this.rally++; this.longest = Math.max(this.longest, this.rally); if (ty === 'drop') p.stats.drops++; if (ty === 'smash') p.stats.smash++; Snd.hit(clamp(b.kmh / 150)); if (this.w.courtId === 'clay') this.w.puff(p.x, p.z, 3, 0xd08a62); }
    p.arm = null; this.ai.forEach((A2, i) => { if (A2 && i % 2 !== p.team && this.lastT) A2.watch(Math.sign(this.lastT.x - b.x)); }); UI.serveHint(this); return true;
  }
  /* хозяин слушает гостя */
  bub(i, h) { UI.bubble(1, Math.floor(num(i, 0, EMOTES.length - 1))); const p = this.pl[Net.map.indexOf(h)]; if (this.dbl && p) { const q = $('#bubOp'); q.textContent = p.ch.short + ': ' + q.textContent; } }
  hear(e, c) {
    const p = this.pl[c.slot], b = this.ball; if (e.k === 'em') { this.bub(e.i, c.slot); if (Net.C.size > 1) Net.cmd('em', { i: num(e.i, 0, 99), s: c.slot }); return; } if (e.k === 'sk') { if (this.card === 2) this.skip = true; return; } if (e.k === 'rq') { Net.cmd('sy', { S: this.score2(), T: this.statA() }); return; } if (!p || !p.net) return;
    if (e.k === 'ts') { if (this.srv === p.idx && this.state === 'ready') this.toss(); }
    else if (e.k === 'ht') {
      let ok = e.sv ? this.srv === p.idx && (this.state === 'ready' || this.state === 'toss') : this.state === 'rally' && b.last !== p.team && b.last >= 0 && e.h === b.hitId + 1 && !(this.dbl && this.rally < 2 && p.idx !== this.rcv); if (!ok) return; const fsv = this.serveLive && !e.sv; if (fsv) { /* приём подачи: наш мяч ещё не успел отскочить */ this.serveLive = false; if (this.serveNo === 1) this.pl[b.last].stats.fsIn++; } if (e.sv) { p.a.sw.toss = 1; } if (this.adopt(p, e)) this.relay(p, e);
    }
  }
  /* гостю возвращаем подтверждение его удара */
  relay(p, e) { let tk; if (this.dbl && !e.sv) { this.pl.forEach(q => q.team !== this.ball.last && this.mine(q)); tk = this.tk; } const L = v => Array.isArray(v) && v.length < 10 && v.every(x => typeof x === 'number' || typeof x === 'string') ? v : 0; Net.cmd('ht', { t: q5(this.t), i: p.idx, b: BK.map(k => q5(this.ball[k])), h: this.ball.hitId, sv: e.sv ? 1 : 0, y: this.ball.type, q: q2(this.ball.q || 0), w: this.ball.pow ? 1 : 0, u: this.ball.kmh, a: L(e.a), l: L(e.l), d: tk, z: q2(this.slow()) }); }
  /* гость выполняет решения хозяина */
  take(e) {
    const b = this.ball, nb = () => { if (e.s !== undefined) this.nb = { s: this.ix(e.s), c: this.ix(e.c) }; }; switch (e.k) {
      case 'bg': nb(); this.hbN = (this.hbN || 0) + 1; this.serveNo = 1; if (this.card) { this.card = 0; UI.card(null); } b.roll = false; this.camP = this.hbN > 1 && e.f ? null : this.camP; super.begin(!!e.f); break;
      case 'rd': nb(); if (this.card) { this.card = 0; UI.card(null); } if (this.state === 'walk') this.pl.forEach(p => { const s = this.spot(p); if (Math.hypot(p.x - s.x, p.z - s.z) > .6) this.place(p); }); this.serveNo = e.sn === 2 ? 2 : 1; super.ready(); this.hud(); break;
      case 'ts': if (!this.pl[this.srv].net) break; if (this.state !== 'ready') { this.serveNo = this.serveNo || 1; super.ready(); } super.toss(); break;
      case 'ht': { const p = this.pl[this.ix(e.i)]; if (!p.net) { if (e.d !== undefined && e.h === b.hitId) { this.tkId = b.hitId; this.tk = this.ix(e.d); } break; } this.zh = Math.floor(num(e.h, 0, 1e6)); this.zk = num(e.z, .3, 1, 1); if (this.adopt(p, e)) { if (e.d !== undefined) { this.tkId = b.hitId; this.tk = this.ix(e.d); } } break; }
      case 'bo': Net.bar(`${nk(e.m, 12)} больше не в матче. Дальше играет бот`, '', '', 4000); break; case 'sy': this.setScore(e); break;
      case 'bn': { if (e.h !== b.hitId || this.state !== 'rally' && this.state !== 'point') break; const d = this.bt - num(e.a, 0, 99); if (d < -.5 || d > 1.5) break; const o = BK.map(k => b[k]), pb = b.bounces; if (!this.bIn(e.b)) break; for (let i = 0, n = Math.min(120, Math.round(d * 240)); i < n; i++) { fly(b, 1 / 240); if (b.y < R) { b.y = R; if (b.vy < 0) b.vy *= -.75; } } if (Math.hypot(o[0] - b.x, o[1] - b.y, o[2] - b.z) < .06 || d > .45) BK.forEach((k, i) => { b[k] = o[i]; }); else Net.fix = (Net.fix || 0) + 1; if (b.bounces < e.o && b.bounces < 2) { b.bounces = e.o; if (pb < e.o && d < 0) Snd.bounce(.5); } if (e.N) b.net = true; if (!e.v) this.serveLive = false; break; }
      case 'ft': this.jIn(e.j); super.fault(e.y === 'Сетка' ? 'Сетка' : 'Аут'); break;
      case 'lt': this.set('fault'); this.hk = null; this.isLet = true; UI.note('Сетка — переподача', 'Let', ''); this.call('net'); Snd.say(['relet'], { gap: .5 }); break;
      case 'pt': {
        const w = Net.flip ? 1 - (e.w ? 1 : 0) : e.w ? 1 : 0, f = a => Net.flip ? [a[1], a[0]] : [a[0], a[1]]; this.rally = Math.floor(num(e.rl, 0, 9999)); this.longest = Math.max(this.longest, this.rally); b.q = num(e.q, 0, 1); b.who = this.ix(e.b); this.jIn(e.j); if (this.state !== 'point') super.point(w, word(e.x, 24) + (/[!]$/.test(e.x || '') ? '!' : ''), ['ace', 'win', 'err', 'df'].includes(e.y) ? e.y : 'win'); nb();
        this.setScore(e); break; }
      case 'em': if (e.s === Net.slot) break; this.bub(e.i, num(e.s, 0, 3));
    }
  }
}

/* --- экраны --- */
Object.assign(UI, {
  net(keep) {
    const inp = $('#ncode'), old = inp ? inp.value : ''; if (!keep) { App.demo(); Net.err = Net.err && this.cur !== 'net' ? Net.err : ''; if (!Net.link) Net.connect().then(() => { if (this.cur === 'net') this.net(true); }); else Net.say(); }
    const S = Net.state, L = Net.here.slice(0, 30), on = S === 'on', claude = window.claude && window.claude.use; this.show('net', head('Игра по сети', 'play') + `<div class="netbox">${Net.err ? `<p class="neterr" role="alert">${esc(Net.err)}</p>` : ''}
      ${S === 'off' ? `<section class="panel"><h3>Сеть сейчас недоступна</h3><p>${claude ? 'Нужно войти в Claude и открыть эту страницу по приглашению владельца. По общей ссылке без входа игра по сети не работает.' : location.protocol === 'file:' ? 'Игра открыта как файл с компьютера. Чтобы играть с другом, запустите сервер: команда «node server.js» в папке игры. Подробности в файле README.md.' : 'Эту страницу раздаёт обычный сайт без сервера игры. Запустите server.js из папки проекта.'}</p>${btn('netretry', 'Проверить ещё раз')}</section>` : `<section class="panel"><h3>Позвать друзей</h3><p>${S === 'wait' && LinkServer.slow ? 'Сервер просыпается, это занимает около минуты. Подождите, кнопка включится сама.' : 'Создайте комнату и отправьте ссылку или код. В комнате помещаются четверо.'}</p>${btn('netnew', on ? 'СОЗДАТЬ КОМНАТУ' : 'Подключаемся…', 'main wide', '', on ? '' : 'disabled')}</section>
      <section class="panel"><h3>Случайный соперник</h3><p>Найдём того, кто тоже сейчас ищет игру.</p>${btn('findgo', 'НАЙТИ СОПЕРНИКА', 'main wide', 'onegame')}</section>
      <section class="panel"><h3>Меня позвали</h3><p>Введите код из приглашения.</p><div class="codein"><input id="ncode" type="text" maxlength="8" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Код" aria-label="Код комнаты" value="${esc(old)}">${btn('netjoin', 'ВОЙТИ', 'main')}</div></section>
      <section class="panel"><h3>Сейчас здесь</h3>${L.length ? `<ul class="herel">${L.map(p => `<li><b>${esc(nk(p.d.nm))}</b><span>${p.d.st === 'busy' ? 'уже в комнате' : p.d.st === 'find' ? 'ищет соперника' : 'в игре'}</span>${p.d.st === 'busy' ? '' : btn('netcall', 'Позвать', '', p.id)}</li>`).join('')}</ul>` : '<p>Пока никого. Здесь появятся все, у кого сейчас открыта игра.</p>'}</section>`}
      <section class="panel"><h3>Друга нет рядом?</h3><p>Сыграйте с ботом: это компьютерный соперник, семь уровней силы на выбор.</p>${btn('go', 'ИГРАТЬ С БОТОМ', 'wide', 'bots')}</section></div>`); if (keep && inp && document.activeElement === document.body) { const e = $('#ncode'); if (e && inp === inp && old) { e.focus(); e.setSelectionRange(old.length, old.length); } }
  },
  room(keep) {
    if (!Net.room) return this.net(); if (!keep) { Net.auto = null; App.demo(); } const H = Net.host, h = Net.people.find(p => p.d.h), n = Net.C.size, s = H ? Net.set : Object.assign({}, Net.set, h && h.d.set && typeof h.d.set === 'object' ? h.d.set : {}), seg2 = (k, L, v) => H ? seg('nset:' + k, L, v) : `<p class="ro">${esc((L.find(x => String(x[0]) === String(v)) || L[0])[1])}</p>`, url = Net.url, me = Net.room.me;
    let L = H ? Net.seats() : h && Array.isArray(h.d.sl) ? h.d.sl.slice(0, 4) : ['h']; if (s.mode === 'vs') L = [L[0], L[1] || '']; else while (L.length < 4) L.push(''); const busy = [...Net.C.values()].filter(c => c.d.st === 'play'), F = !H && Net.full;
    const one = i => { const q = L[i] ? Net.who1(L[i]) : null; if (!q) return `<li class="free"><span class="noface">${s.mode === 'vs' ? '?' : 'Б'}</span><b>${s.mode === 'vs' ? 'Ждём друга' : 'Бот'}</b><small>${s.mode === 'vs' ? 'отправьте приглашение' : s.mode === 'pair' ? 'или ещё один друг' : 'компьютер'}</small></li>`; const c = Net.who(q.def); return `<li>${q.me ? face(charById(save.me.char), 'big') : face(c.ch, 'big')}<b>${esc(q.nm)}</b><small>${q.me ? 'вы' : q.st === 'play' ? 'ещё в матче' : i === 0 ? 'хозяин комнаты' : 'на месте'}</small>${H && i && s.mode === 'pair' ? btn('netswap', 'В другую пару', 'ghost', L[i]) : ''}</li>`; };
    const T = s.mode === 'vs' ? [[0], [1]] : [[0, 2], [1, 3]], tm = t => `<ul class="nteam n${t.length}">${t.map(one).join('')}</ul>`, more = H && n < 3;
    this.show('room', head('Комната', '', '').replace(/<button[^>]*back[^>]*>[\s\S]*?<\/button>/, `<button class="back" data-act="netleave" aria-label="Выйти из комнаты"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>`) + `<div class="netbox">${Net.err ? `<p class="neterr" role="alert">${esc(Net.err)}</p>` : ''}
      ${F ? `<section class="panel wide2"><h3>${Net.busyR ? 'Матч уже идёт' : 'Мест пока нет'}</h3><p>${Net.busyR ? 'Когда он закончится, вы попадёте в комнату сами. Не закрывайте игру.' : 'В комнате уже четыре человека. Если кто-то выйдет, вы займёте его место.'}</p></section>` : `<section class="panel nteams">${tm(T[0])}<em>${n === 1 && s.mode === 'vs' && Net.wins[0] + Net.wins[1] ? Net.wins.join(' : ') : 'против'}</em>${tm(T[1])}</section>`}
      ${more ? `<section class="panel invite"><h3>${n ? 'Позвать ещё' : 'Приглашение'}</h3><p class="code">${esc(Net.code)}</p>${url ? `<input id="nurl" type="text" readonly value="${esc(url)}" aria-label="Ссылка-приглашение">` : ''}<div class="pair">${btn('netcopy', 'СКОПИРОВАТЬ', 'main')}${navigator.share && url ? btn('netshare', 'ОТПРАВИТЬ', 'ghost') : ''}</div><p class="fine" id="copied">${Net.link === LinkClaude ? 'Друг должен войти в Claude и иметь доступ к этой странице: нажмите «Поделиться» вверху и пригласите его по почте.' : /^http:\/\/(\d|localhost)/.test(url) ? 'Эта ссылка работает, пока друзья в той же сети Wi-Fi.' : `Ссылка одна для всех. ${n ? `Можно позвать ещё ${3 - n === 1 ? 'одного' : 'двоих'}.` : 'Можно позвать до трёх друзей.'}`}</p></section>${n ? '' : `<section class="panel"><h3>Пока ждёте</h3><p>Сыграйте с ботом. Когда друг придёт, вверху появится кнопка возврата.</p>${btn('go', 'ИГРАТЬ С БОТОМ', 'wide', 'bots')}</section>`}` : ''}
      <section class="panel wide2"><h3>Матч${H ? '' : ' (выбирает хозяин)'}</h3>${H ? `<div class="seg wrap">${NET_MODES.map(q => `<button data-act="nset:mode" data-arg="${q[0]}" class="${q[0] === s.mode ? 'on' : ''}" ${n > 1 && q[0] !== 'pair' ? 'disabled' : ''}>${q[1]}<small>${n > 1 && q[0] !== 'pair' ? 'только для двоих' : q[2]}</small></button>`).join('')}</div>` : seg2('mode', NET_MODES, s.mode)}<h4>Длина</h4>${seg2('fmt', [FORMATS[5], ...FORMATS.slice(0, 4)].map(q => [q.id, q.n]), s.fmt)}<h4>Корт</h4>${seg2('court', COURTS.map(c => [c.id, c.n]), s.court)}${s.mode === 'vs' || !L.includes('') ? '' : `<h4>Сила ботов</h4>${seg2('lv', LEVELS, nearLv(+s.lv || 0))}`}</section></div><footer class="go" ${H && !n ? 'hidden' : ''}>${H ? btn('netstart', busy.length ? 'ЕЩЁ НЕ ВСЕ ВЕРНУЛИСЬ' : 'НАЧАТЬ МАТЧ', 'main wide', '', n && !busy.length ? '' : 'disabled') : `<p>${F ? 'Ждём.' : h ? 'Матч начнёт хозяин комнаты.' : 'Хозяина комнаты пока нет. Проверьте код или подождите.'}</p>`}</footer>`);
  }
});
const netOn = UI.on; UI.on = function (a, v) {
  if (a.startsWith('nset:')) { const k = a.slice(5); Net.set[k] = k === 'lv' ? +v : v; if (Net.room) { Net.room.send({ set: Object.assign({}, Net.set) }); Net.tell(); } return this.keep(() => this.room(true)); }
  switch (a) {
    case 'go': if (v === 'net' && Net.room) return this.room(); if (v === 'menu' && Net.inv) { const c = Net.inv; Net.inv = null; this.net(); Net.go(c); return; } break;
    case 'netnew': Net.err = ''; return Net.create(); case 'netjoin': return Net.go($('#ncode').value); case 'netretry': Net.state = ''; return this.net(); case 'netleave': Net.leave(true); Net.err = ''; return this.net();
    case 'netcall': return Net.create().then(() => { if (Net.room && Net.lobby) { Net.lobby.send({ inv: { to: v, code: Net.code } }); } }); case 'netyes': { const c = Net.offered; Net.bar(); if (c) { if (App.match && App.match.o.net) return; return Net.go(c); } return; }
    case 'netswap': return this.keep(() => Net.swap(v)); case 'netshare': navigator.share({ title: 'Tennis Champions 3D', text: `Сыграем в теннис? Код комнаты: ${Net.code}`, url: Net.url }).catch(() => { }); return;
    case 'netback': Net.bar(); return this.room(); case 'netresume': { const b = Net.backInfo(); Net.bar(); if (!b) return; Net.host = false; Net.enter(b.code, b); return; } case 'netstart': return Net.start();
    case 'netcopy': { const t = Net.url ? `Сыграем в теннис? ${Net.url} Код комнаты: ${Net.code}` : Net.code, ok = () => { const e = $('#copied'); if (e) e.textContent = 'Скопировано. Отправьте другу в любом мессенджере.'; }, no = () => { const e = $('#nurl'); if (e) { e.focus(); e.select(); } const c = $('#copied'); if (c) c.textContent = 'Скопируйте ссылку вручную или продиктуйте код.'; }; try { navigator.clipboard.writeText(t).then(ok, no); } catch (e) { no(); } return; }
  } return netOn.call(this, a, v);
};
/* ============================ 17. РАЗВИТИЕ: УРОВНИ, ПРОПУСК, ЗАДАНИЯ, СЕЗОНЫ, СОБЫТИЯ ============================ */
/* Все награды идут через Prog.give, весь опыт — через Prog.add. Монеты, достижения, рейтинг и магазин остались прежними (Meta, Rank) */
Object.assign(Meta.LISTS, { models: MODELS, shoes: SHOES, socks: SOCKS, hats: HATS, emotes: EMOTES2, entries: ENTRIES, auras: AURAS, fx: FX, banners: BANNERS, frames: FRAMES });
Object.assign(Meta.SLOT, { models: 'model', shoes: 'shoes', socks: 'socks', hats: 'hat', emotes: 'emo', entries: 'entry', auras: 'aura', fx: 'fx', banners: 'banner', frames: 'frame', shorts: 'bot', tops: 'kit' });
const KIND = { rackets: 'Цвет ракетки', models: 'Ракетка', kits: 'Форма', tops: 'Футболка', shorts: 'Шорты', shoes: 'Кроссовки', socks: 'Носки', hats: 'Головной убор', bands: 'Напульсники', balls: 'Мяч', emotes: 'Эмоция победы', entries: 'Выход на корт', auras: 'Эффект выхода', fx: 'Победный эффект', banners: 'Баннер', frames: 'Рамка профиля' };
const baseHas = Meta.has;
Object.assign(Meta, {
  real: k => k === 'tops' || k === 'shorts' ? 'kits' : k, list(k) { return this.LISTS[this.real(k)]; },
  has(k, i) { k = this.real(k); const q = this.LISTS[k][i]; if (!q || q.mix) return false; if (ADM.on && !ADM.raw && !q.mine) return true; return q.src ? save.own[k].includes(i) : baseHas.call(this, k, i); },
  cur(k) { if (k === 'shorts') return save.me.bot >= 0 ? save.me.bot : save.me.kit; return save.me[this.SLOT[k]] || 0; },
  /* Форма с учётом отдельных шорт */
  kitNow() { const M1 = save.me, a = M1.kit === 14 && !save.mine || !KITS[M1.kit] || KITS[M1.kit].mix ? 0 : M1.kit; if (!(M1.bot >= 0) || M1.bot === a || !this.has('kits', M1.bot)) return a; Object.assign(KITS[15], { shirt: KITS[a].shirt, acc: KITS[a].acc, shorts: KITS[M1.bot].shorts }); return 15; },
  gear() { const o = {}; for (const k of ['models', 'shoes', 'socks', 'hats', 'emotes', 'entries', 'auras', 'fx']) { const s = this.SLOT[k], i = save.me[s]; o[s] = this.has(k, i) ? i : 0; } return o; },
  wear(v) { const [k, n] = v.split(':'), i = +n; if (!this.has(k, i)) return; const M1 = save.me; if (k === 'tops') { if (!(M1.bot >= 0)) M1.bot = M1.kit; M1.kit = i; } else { if (k === 'kits') M1.bot = -1; M1[this.SLOT[k]] = i; } if (M1.bot === M1.kit) M1.bot = -1; persist(); },
  owned(k) { const L = this.LISTS[k]; ADM.raw = true; try { return L.map((q, i) => i).filter(i => (L[i].price || L[i].src || L[i].gold) && this.has(k, i)).length; } finally { ADM.raw = false; } },
  collection() { const K = Object.keys(this.LISTS); return [K.reduce((a, k) => a + this.owned(k), 0), K.reduce((a, k) => a + this.LISTS[k].filter((q, i) => (q.price || q.src || q.gold) && (PM.mode || q.src !== 'dn' || this.has(k, i))).length, 0)]; }
});
const DUP = [30, 50, 90, 160, 300]; // монеты вместо предмета, который уже есть
const srcText = q => { const s = q.src || ''; if (q.gold) return 'Награда за карьеру'; if (!s) return q.price ? 'Магазин' : 'Есть у всех'; if (s.startsWith('dn')) return 'Премиум-магазин'; if (s[0] === 's') return `Пропуск сезона «${THEMES[+s.slice(1) - 1].n}»`; if (s.startsWith('cup')) return `Победа в турнире «${THEMES[+s.slice(3) - 1].cup}»`; const [a, b] = s.split(':'); if (a === 'lv') return `Уровень ${b}`; if (a === 'ev') return `Событие «${EVENTS.find(e => e.id === b).n}»`; return `Достижение «${ACH.find(e => e.id === b).n}»`; };
const findSrc = s => { for (const k in Meta.LISTS) { const i = Meta.LISTS[k].findIndex(q => q.src === s); if (i >= 0) return { k, i }; } return null; };

/* --- календарь --- */
const DAY0 = Date.UTC(2026, 11, 30) / 864e5, SEASON_LEN = 30, WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const Cal = {
  shift: 0, now() { return new Date(Date.now() + this.shift); }, day() { const d = this.now(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }, dow: d => (d + 4) % 7, dom: d => new Date(d * 864e5).getUTCDate(), text(d) { const q = new Date(d * 864e5); return `${q.getUTCDate()} ${MON[q.getUTCMonth()]}`; },
  week: d => Math.floor((d + 3) / 7), // неделя начинается в понедельник
  left() { const d = this.now(); return Math.ceil((24 * 60 - d.getHours() * 60 - d.getMinutes()) / 60); }, days: n => `${n} ${plural(n, 'день', 'дня', 'дней')}`
};
const seeded = s => { let q = (s * 48271 + 11) % 2147483647 || 7; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; };
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return h; };

/* --- задания: k — что считаем, n — сколько; считаются только сыгранные матчи и тренировки --- */
const Q_DAY = [
  ['d_win2', 'Выиграть два матча', 'win', 2, 120, 40], ['d_ace3', 'Подать три эйса', 'ace', 3, 110, 35], ['d_rally', 'Провести розыгрыш в 12 ударов', 'rallyMax', 12, 110, 35, 1], ['d_clean', 'Сделать 25 чистых ударов', 'clean', 25, 110, 35], ['d_pts', 'Выиграть 30 очков', 'pts', 30, 100, 30], ['d_winners', 'Забить 8 ударов навылет', 'winner', 8, 110, 35], ['d_train', 'Пройти две тренировки', 'train', 2, 80, 25], ['d_duel', 'Победить в дуэли', 'w_duel', 1, 90, 30], ['d_grass', 'Выиграть матч на траве', 'w_grass', 1, 110, 35], ['d_hard', 'Выиграть матч на харде', 'w_hard', 1, 90, 30], ['d_play3', 'Сыграть три матча', 'play', 3, 100, 30], ['d_net', 'Выиграть 5 очков с лёта или смэшем', 'netpt', 5, 110, 35], ['d_bot', 'Победить бота из лестницы', 'w_bot', 1, 90, 30], ['d_clay', 'Выиграть матч на грунте', 'w_clay', 1, 120, 40, 0, 'clay'], ['d_long', 'Провести 6 розыгрышей от 8 ударов', 'long', 6, 110, 35]
];
const Q_WEEK = [
  ['w_win8', 'Выиграть восемь матчей', 'win', 8, 400, 140], ['w_ace', 'Подать 15 эйсов', 'ace', 15, 380, 130], ['w_notb', 'Выиграть три матча без тай-брейка', 'notb', 3, 420, 150], ['w_strong', 'Победить двух сильных соперников', 'strong', 2, 450, 160], ['w_tour', 'Выиграть три турнирных матча', 'w_tour', 3, 420, 150], ['w_dbl', 'Выиграть два парных матча', 'w_dbl', 2, 380, 130], ['w_clean', 'Сделать 150 чистых ударов', 'clean', 150, 400, 140], ['w_event', 'Завершить попытку в событии', 'event', 1, 360, 120], ['w_pts', 'Выиграть 180 очков', 'pts', 180, 400, 140], ['w_winners', 'Забить 45 ударов навылет', 'winner', 45, 400, 140], ['w_srv', 'Подать быстрее 165 км/ч', 'srvMax', 165, 380, 130, 1]
];
const Q_SEAS = t => [['s_win', 'Выиграть 25 матчей за сезон', 'win', 25, 900, 300], ['s_ace', 'Подать 40 эйсов за сезон', 'ace', 40, 800, 250], ['s_court', `Выиграть 5 матчей на покрытии «${courtById(t.court).n}»`, 'w_' + t.court, 5, 800, 250], ['s_cup', `Выиграть «${t.cup}»`, 'cup', 1, 1000, 350], ['s_event', 'Завершить 4 попытки в событиях', 'event', 4, 800, 250], ['s_clean', 'Сделать 500 чистых ударов', 'clean', 500, 900, 300]];
const Quests = {
  mk: a => ({ id: a[0], t: a[1], k: a[2], n: a[3], xp: a[4], c: a[5], max: a[6], need: a[7] }),
  pickSet(P, n, seed) { const L = P.map(this.mk).filter(q => !q.need || unlockedCourt(q.need)), r = seeded(seed), o = []; while (o.length < n && L.length) o.push(L.splice(Math.floor(r() * L.length), 1)[0].id); return o; },
  get b() { return save.prog.q; },
  /* Новый день и новая неделя: незавершённые задания сменяются, полученные награды остаются */
  roll() { const b = this.b, d = Cal.day(), w = Cal.week(d); if (b.d !== d) { b.d = d; b.dl = this.pickSet(Q_DAY, 3, d * 7 + 3); b.dv = {}; } if (b.w !== w) { b.w = w; b.wl = this.pickSet(Q_WEEK, 4, w * 13 + 5); b.wv = {}; } },
  day() { return this.b.dl.map(id => this.st(Q_DAY.find(q => q[0] === id), this.b.dv)).filter(Boolean); }, week() { return this.b.wl.map(id => this.st(Q_WEEK.find(q => q[0] === id), this.b.wv)).filter(Boolean); }, season() { return Q_SEAS(Prog.theme).map(q => this.st(q, Prog.s.qv)); },
  st(a, V1) { if (!a) return null; const q = this.mk(a); q.V = V1; q.v = V1[q.id] || 0; q.ok = q.v >= q.n; return q; },
  /* f — что произошло за матч */
  add(f) { this.roll(); const done = []; for (const [g, L] of [['Задание дня', this.day()], ['Задание недели', this.week()], ['Задание сезона', this.season()]]) for (const q of L) { if (q.ok || !f[q.k]) continue; const v = q.max ? Math.max(q.v, f[q.k]) : q.v + f[q.k]; q.V[q.id] = Math.min(v, q.n); if (v >= q.n) { q.g = g; done.push(q); save.st.quests = (save.st.quests || 0) + 1; save.coins += q.c; } } return done; }
};

/* --- уровни и пропуск --- */
const LV_CAP = 100, lvNeed = l => 80 + 12 * l, PASS_N = 50, PASS_XP = 250, PASS_PLUS_OPEN = true; // дополнительная дорожка пока открыта всем; покупок в игре нет
const LV_SUM = [0, 0]; for (let l = 1; l < LV_CAP; l++) LV_SUM[l + 1] = LV_SUM[l] + lvNeed(l);
const lvOf = xp => { let l = 1; while (l < LV_CAP && xp >= LV_SUM[l + 1]) l++; return l; };
const lvReward = l => { const o = [{ c: 30 + l * 2 }]; if (l % 10 === 0) { const q = findSrc('lv:' + l); if (q) o.push(q); } else if (l % 5 === 0) o.push({ pt: 1 }); return o; };
const passCache = {};
/* Награды пропуска темы: на каждом уровне бесплатная, на каждом втором ещё и дополнительная */
const passOf = t => {
  if (passCache[t]) return passCache[t]; const L = []; for (const k in Meta.LISTS) Meta.LISTS[k].forEach((q, i) => { if (q.src === 's' + (t + 1)) L.push({ k, i, r: q.r }); }); L.sort((a, b) => a.r - b.r || hash(a.k + t) - hash(b.k + t)); const A = [2, 5, 9, 14, 18, 23, 28, 33, 38, 44, 50], B2 = [2, 6, 10, 14, 18, 22, 26, 30, 36, 40, 46, 50], free = {}, plus = {}; let i = 0, j = 0;
  L.forEach((q, n) => { const it = { k: q.k, i: q.i }; if ((n % 2 === 0 && j < B2.length) || i >= A.length) plus[B2[j++]] = it; else free[A[i++]] = it; }); for (let l = 1; l <= PASS_N; l++) { if (!free[l]) free[l] = { c: 20 + Math.round(l * 1.2 / 5) * 5 }; if (l % 2 === 0 && !plus[l]) plus[l] = { c: 45 + Math.round(l * 1.6 / 5) * 5 }; } return passCache[t] = { free, plus };
};
const SEAS_AW = [[1, 600], [3, 400], [10, 250], [25, 120], [50, 50]];
const Prog = {
  queue: [],
  init() {
    const D = { v: 2, xp: 0, paid: 1, cur: 0, q: { d: 0, w: 0, dl: [], wl: [], dv: {}, wv: {} }, s: {}, arch: [], ev: {}, seen: {} }, P = save.prog && typeof save.prog === 'object' ? save.prog : (save.prog = {}), old = !P.v; for (const k in D) if (P[k] === undefined || P[k] === null || typeof P[k] !== typeof D[k] || Array.isArray(P[k]) !== Array.isArray(D[k])) P[k] = D[k]; for (const k in D.q) if (P.q[k] === undefined || Array.isArray(D.q[k]) !== Array.isArray(P.q[k])) P.q[k] = D.q[k]; if (!isFinite(P.xp) || P.xp < 0) P.xp = 0;
    for (const k in Meta.LISTS) save.own[k] = Array.isArray(save.own[k]) ? [...new Set(save.own[k].filter(i => Number.isInteger(i) && i >= 0 && i < Meta.LISTS[k].length))] : []; for (const k in Meta.SLOT) { const s = Meta.SLOT[k]; if (k !== 'shorts' && k !== 'tops' && !Meta.has(k, save.me[s])) save.me[s] = 0; } if (!Array.isArray(save.hist)) save.hist = [];
    if (old) { // перенос старого сохранения: прежние победы превращаются в опыт
      P.v = 2; const n = save.wins + save.losses; P.xp = Math.round(save.wins * 110 + save.losses * 45 + save.aces * 4 + Object.keys(save.ach).length * 50); P.mig = n ? lvOf(P.xp) : 0; this.levels();
    } this.roll(); this.queue = P.mig > 1 ? [{ h: 'Ваш опыт засчитан', s: `Прежние матчи и достижения дали ${P.mig}-й уровень. Монеты, вещи, карьера и рейтинг на месте.`, items: [], xp: 1 }] : []; if (P.mig) P.mig = 0; Meta.check(true); this.queue = this.queue.filter(q => q.xp); if (Store.note) { this.queue.push({ h: 'Сохранение восстановлено', s: Store.note, items: [] }); Store.note = ''; } persist();
  },
  get level() { return lvOf(save.prog.xp); },
  bar() { const x = save.prog.xp, l = this.level; return l >= LV_CAP ? { l, v: 1, n: 1, k: 1 } : { l, v: x - LV_SUM[l], n: lvNeed(l), k: (x - LV_SUM[l]) / lvNeed(l) }; },
  /* --- сезоны по 30 дней --- */
  seasonNo: d => Math.max(1, Math.floor((d - DAY0) / SEASON_LEN) + 1),
  blank: () => ({ xp: 0, f: [], p: [], pts: 0, m: 0, w: 0, ace: 0, rally: 0, qv: {}, cup: 0, ev: 0, done: 0 }),
  rec(n) { const S = save.prog.s, b = this.blank(); if (!S[n]) S[n] = b; for (const k in b) if (S[n][k] === undefined) S[n][k] = b[k]; return S[n]; },
  get n() { return save.prog.cur; }, get s() { return this.rec(this.n); }, get theme() { return THEMES[(this.n - 1) % THEMES.length]; }, get ti() { return (this.n - 1) % THEMES.length; },
  start(n) { return DAY0 + (n - 1) * SEASON_LEN; }, left() { return this.start(this.n) + SEASON_LEN - Cal.day(); },
  roll() { const P = save.prog, n = this.seasonNo(Cal.day()); if (P.cur !== n) { const was = P.cur; P.cur = n; for (const k of Object.keys(P.s)) if (+k < n && !P.s[k].done) this.close(+k); this.rec(n); if (was) this.queue.push({ h: `Новый сезон: «${this.theme.n}»`, s: 'Прошлый сезон сохранён в истории. Уровень, вещи и достижения остались с вами.', items: [] }); } Quests.roll(); const C = TOURS.find(t => t.id === 's30'); C.n = this.theme.cup; C.court = this.theme.court; },
  /* Конец сезона: незабранные награды выдаются сами, итог уходит в историю */
  close(n) {
    const s = this.rec(n), t = (n - 1) % THEMES.length, it = []; s.done = 1; for (const tr of ['f', 'p']) for (let l = 1; l <= this.tier(s); l++) { const q = passOf(t)[tr === 'f' ? 'free' : 'plus'][l]; if (q && !s[tr].includes(l)) { s[tr].push(l); it.push(this.give(q)); } } const pl = s.m ? this.board(n, SEASON_LEN).find(x => x.me).n : 0, a = pl ? SEAS_AW.find(x => pl <= x[0]) : null; if (a) it.push(this.give({ c: a[1] }));
    const co = it.reduce((x, q) => x + (q.c || 0), 0); for (let i = it.length - 1; i >= 0; i--) if (it[i].c) it.splice(i, 1); if (co) it.push({ c: co }); if (s.m || s.xp) { save.prog.arch.unshift({ n, t, pl, pts: s.pts, m: s.m, w: s.w, ace: s.ace, rally: s.rally, tier: this.tier(s), cup: s.cup }); save.prog.arch.length = Math.min(save.prog.arch.length, 40); this.queue.push({ h: `Сезон «${THEMES[t].n}» завершён`, s: pl ? `Место в таблице: ${pl}. Уровень пропуска: ${this.tier(s)}.` : `Уровень пропуска: ${this.tier(s)}.`, items: it }); }
  },
  tier: s => Math.min(PASS_N, Math.floor(s.xp / PASS_XP)),
  /* Таблица сезона: 49 компьютерных теннисистов набирают очки день за днём, у всех одинаково */
  board(n, day) { const d = clamp(day === undefined ? Cal.day() - this.start(n) + 1 : day, 1, SEASON_LEN), r = seeded(n * 977 + 13), L = Rank.L.filter(e => e.c.id !== save.me.char).slice().sort((a, b) => hash(a.c.id + n) - hash(b.c.id + n)).slice(0, 49).map((e, i) => { const rate = 4 + Math.pow(r(), 1.7) * 34, ph = r() * 6; return { c: e.c, p: Math.round(rate * d * (1 + .12 * Math.sin(ph + d * .7))) }; }); L.push({ me: 1, c: charById(save.me.char), p: this.rec(n).pts }); L.sort((a, b) => b.p - a.p || (a.me ? 1 : -1)); L.forEach((x, i) => { x.n = i + 1; }); return L; },
  /* --- выдача --- */
  give(q) {
    if (q.c) { save.coins += q.c; return q; } if (q.pt) { save.points += q.pt; return q; } const it = Meta.LISTS[q.k][q.i]; if (Meta.has(q.k, q.i)) { save.coins += DUP[it.r]; return { k: q.k, i: q.i, dup: DUP[it.r] }; } save.own[q.k].push(q.i); return { k: q.k, i: q.i };
  },
  levels() { const P = save.prog, up = []; while (P.paid < this.level) { P.paid++; const g = lvReward(P.paid).map(q => this.give(q)); up.push({ l: P.paid, items: g }); } if (up.length) { const it = []; let c = 0, pt = 0; up.forEach(u => u.items.forEach(q => { if (q.c) c += q.c; else if (q.pt) pt += q.pt; else it.push(q); })); if (pt) it.push({ pt }); if (c) it.push({ c }); let q = this.queue[this.queue.length - 1], n = up.length; if (q && q.lv) { n += q.up; for (const x of q.items) { const y = it.find(z => (z.c && x.c) || (z.pt && x.pt)); if (y) { if (x.c) y.c += x.c; else y.pt += x.pt; } else it.unshift(x); } } else this.queue.push(q = {}); Object.assign(q, { h: `Уровень ${P.paid}`, s: n > 1 ? `Пройдено уровней: ${n}` : 'Новый уровень игрока', items: it, lv: P.paid, up: n }); } return up; },
  add(n) { n = Math.round(n); if (n <= 0) return; save.prog.xp += n; const s = this.s, a = this.tier(s); s.xp += n; this.levels(); return this.tier(s) - a; },
  claim(tr, l) { const s = this.s, L = tr === 'f' ? s.f : s.p, q = passOf(this.ti)[tr === 'f' ? 'free' : 'plus'][l]; if (!q || l > this.tier(s) || L.includes(l) || (tr === 'p' && !PASS_PLUS_OPEN)) return null; L.push(l); const g = this.give(q); Meta.check(); persist(); return g; },
  ready() { const s = this.s, n = this.tier(s), P = passOf(this.ti); let k = 0; for (let l = 1; l <= n; l++) { if (!s.f.includes(l)) k++; if (P.plus[l] && PASS_PLUS_OPEN && !s.p.includes(l)) k++; } return k; },
  claimAll() { const s = this.s, n = this.tier(s), it = []; let c = 0; for (const tr of ['f', 'p']) for (let l = 1; l <= n; l++) { const g = this.claim(tr, l); if (g) g.c ? c += g.c : it.push(g); } if (c) it.push({ c }); return it; },
  /* --- итоги матча --- */
  facts(m, win) {
    const p = m.pl[0].stats, f = m.o.fmt, S = m.score, o = { play: 1, win: win ? 1 : 0, ace: p.aces, clean: p.clean || 0, pts: p.pts, winner: p.win, long: m.r8 || 0, rallyMax: m.longest, srvMax: p.srv, netpt: p.netpt || 0 }; if (win) { o['w_' + (m.o.court || 'hard')] = 1; const T1 = m.o.tag; if (T1 === 'duel') o.w_duel = 1; if (T1 === 'bot') o.w_bot = 1; if (T1 === 'tour' || T1 === 'season') o.w_tour = 1; if (m.dbl) o.w_dbl = 1; if (f.games > 1 && !S.sets.some(q => q[0] + q[1] > 2 && Math.abs(q[0] - q[1]) === 1 && Math.max(q[0], q[1]) > f.games)) o.notb = 1; if (!m.o.net && !m.dbl && (m.o.level || 0) >= 1) o.strong = 1; } return o;
  },
  xpOf(m, win) {
    const p = m.pl[0].stats, tot = p.pts + m.pl[1].stats.pts, k = clamp(tot / 12), len = clamp(tot / 40, 1, 2.6), L = [['Матч сыгран', 40 * k * len], ['Очки на корте', Math.min(110, p.pts * 1.5)]]; if (win) L.push(['Победа', (50 + (m.o.net ? 20 : Math.max(0, (m.o.level || 0) + 1) * 18)) * k * len]); if (p.aces) L.push([`Эйсы: ${p.aces}`, Math.min(60, p.aces * 6)]); if (p.clean) L.push([`Чистые удары: ${p.clean}`, Math.min(50, p.clean)]); if (m.r8) L.push([`Длинные розыгрыши: ${m.r8}`, Math.min(40, m.r8 * 5)]); return L.map(q => [q[0], Math.round(q[1])]).filter(q => q[1] > 0);
  },
  match(m, win, coins = 0) {
    this.roll(); const P = save.prog, s = this.s, R1 = m.rw = { x0: P.xp, t0: this.tier(s), px0: s.xp, xp: this.xpOf(m, win), coins, ach: [], quests: [], ev: null }, F = this.facts(m, win), p = m.pl[0].stats, T1 = m.o.tag;
    s.m++; if (win) s.w++; s.ace += p.aces; s.rally = Math.max(s.rally, m.longest); s.pts += Math.round((win ? 14 + Math.max(0, m.o.level || 0) * 6 : 5) * clamp((p.pts + m.pl[1].stats.pts) / 12)); save.st.clean = (save.st.clean || 0) + (p.clean || 0); save.st.ws = win ? (save.st.ws || 0) + 1 : 0; save.st.wsMax = Math.max(save.st.wsMax || 0, save.st.ws); if (win) { const b = save.st.court = save.st.court || {}; b[m.o.court] = (b[m.o.court] || 0) + 1; }
    if (m.cupWon) { s.cup = 1; F.cup = 1; R1.items = [this.give(findSrc('cup' + (this.ti + 1)))]; } if (m.evDone) F.event = 1; if (m.evItems) R1.items = (R1.items || []).concat(m.evItems);
    R1.quests = Quests.add(F); R1.quests.forEach(q => { R1.xp.push([q.t, q.xp, 1]); R1.coins += q.c; }); if (m.evXp) R1.xp.push([m.evL || 'Награда события', m.evXp, 1]); if (m.evC) R1.coins += m.evC;
    GE.xp(R1.xp); this.add(R1.xp.reduce((a, q) => a + q[1], 0)); this.ach(R1); R1.x1 = P.xp; R1.t1 = this.tier(s); R1.px1 = s.xp; if (R1.items && R1.items.length) this.queue.unshift({ h: 'Особая награда', s: m.cupWon ? `Вы выиграли «${this.theme.cup}»` : 'Событие', items: R1.items }); if (m.rk) R1.rk = m.rk;
    { save.hist.unshift({ q: statPack(m), t: Cal.now().getTime(), o: m.o.net || m.dbl ? m.names[1] : m.pl[1].ch.short, w: win ? 1 : 0, s: m.sc0 || (m.o.fmt.games > 1 ? m.score.sets.map(q => q.join(':')).join(', ') : (m.score.lastTb || [0, 0]).join(':')), c: m.o.court, g: m.o.title || 'Матч', x: R1.x1 - R1.x0, d: m.rk ? m.rk.d : 0 }); save.hist.length = Math.min(save.hist.length, 40); } Store.last = 0; return R1;
  },
  /* Достижения дают и опыт; новый уровень может открыть ещё одно, поэтому проверка идёт кругами */
  ach(R1) { for (let k = 0; k < 6; k++) { const g = Meta.check(true); if (!g.length) break; g.forEach(a => { R1.ach.push(a); R1.coins += a.c; }); } },
  train(m, v) { this.roll(); const s = this.s, x0 = save.prog.xp, t0 = this.tier(s), q = Quests.add({ train: 1, srvMax: m.tr.fast || 0 }), L = m.xpL || [['Тренировка', Math.min(60, 10 + Math.round(v * .7))]]; q.forEach(a => L.push([a.t, a.xp, 1])); const R1 = m.rw = { x0, t0, px0: s.xp, xp: L, coins: (m.cn || 0) + q.reduce((a, z) => a + z.c, 0), ach: [], quests: q }; if (m.evXp) L.push(['Награда события', m.evXp, 1]); GE.xp(L); this.add(L.reduce((a, z) => a + z[1], 0)); this.ach(R1); R1.x1 = save.prog.xp; R1.t1 = this.tier(s); R1.px1 = s.xp; }
};

/* --- события по местному календарю --- */
const EVENTS = [
  { id: 'weekend', n: 'Чемпионат выходных', d: 'Три матча подряд до победы. Соперники сильнее с каждым кругом, проигрыш завершает попытку.', rules: ['Тай-брейк до 7 очков', 'Три разных корта', 'Навыки действуют'], on: d => [6, 0].includes(Cal.dow(d)), c: ['#17705a', '#06281f', '#ffd24a'], p: 'rays', steps: 3, item: 'ev:weekend' },
  { id: 'golden', n: 'Турнир «Золотая ракетка»', d: 'Одна попытка на подачу и решающее очко при счёте 40:40. Ошибка стоит дорого.', rules: ['Сет до 2 геймов', 'Только одна подача', 'Навыки отключены: все равны'], on: d => [3, 4, 5].includes(Cal.dow(d)), c: ['#8a5a00', '#2a1a02', '#ffd24a'], p: 'sun', steps: 3, item: 'ev:golden' },
  { id: 'slam', n: 'Вызов четырёх кортов', d: 'Хард, трава, грунт и арена в одной серии. Нужны четыре победы подряд.', rules: ['Тай-брейк до 5 очков', 'Каждый матч на новом покрытии', 'Навыки действуют'], on: d => { const q = Cal.dom(d); return q <= 5 || (q >= 15 && q <= 20); }, c: ['#2a3f9c', '#0c1238', '#7df0ff'], p: 'court', steps: 4, item: 'ev:slam' },
  { id: 'champs', n: 'Кубок чемпионов', d: 'Три матча против лучших теннисистов мирового рейтинга. Мяч летит быстрее обычного.', rules: ['Тай-брейк до 7 очков', 'Удары на 12% быстрее', 'Центральная арена'], on: d => [4, 5, 6].includes(Cal.dow(d)), c: ['#7a1236', '#22030e', '#ff9ec4'], p: 'net', steps: 3, item: 'ev:champs' },
  { id: 'speed', n: 'Скорость подачи', d: 'Десять подач. Засчитывается самая быстрая из тех, что попали в квадрат.', rules: ['10 подач', 'Аут и сетка не считаются', 'Попыток сколько угодно'], on: d => [1, 2, 3].includes(Cal.dow(d)), c: ['#d0342c', '#4a0d12', '#ffffff'], p: 'speed', steps: 0, item: 'ev:speed' }
];
const EV_COURT = { weekend: ['hard', 'grass', 'clay'], golden: ['hard', 'hard', 'arena'], slam: ['hard', 'grass', 'clay', 'arena'], champs: ['arena', 'arena', 'arena'] };
const EV_GOAL = { speed: [[140, 60, 60], [155, 110, 100], [168, 180, 160]] };
const Events = {
  by: id => EVENTS.find(e => e.id === id), active(e, d = Cal.day()) { return e.on(d); },
  start(e, d = Cal.day()) { let k = d; while (e.on(k - 1)) k--; return k; }, end(m, win, news) { return this.after(m, win, news); }, last(e, d = Cal.day()) { let k = d; while (e.on(k + 1)) k++; return k; }, next(e, d = Cal.day()) { let k = d + 1; while (!e.on(k)) k++; return k; },
  key(e) { return e.id + this.start(e); }, st(e) { const E = save.prog.ev, k = this.key(e); if (!E[e.id] || E[e.id].k !== k) E[e.id] = { k, best: 0, tries: 0, got: [], run: null, won: (E[e.id] || {}).won || 0 }; return E[e.id]; },
  goals(e) { return e.steps ? Array.from({ length: e.steps }, (_, i) => [i + 1, 50 + i * 45, 50 + i * 50]) : EV_GOAL[e.id]; },
  when(e) { const d = Cal.day(); if (this.active(e)) { const n = this.last(e) - d; return n ? `Ещё ${Cal.days(n + 1)}` : `Последний день, осталось ${Cal.left()} ч`; } const s = this.next(e); return `Начнётся ${Cal.text(s)}, ${WD[Cal.dow(s)]}`; },
  level(e, i) { const b = clamp(Rank.lv(save.world.me), -.7, 1.4); return e.id === 'champs' ? .9 + i * .2 : clamp(b - .2 + i * .22, -.9, 1.7); },
  foe(e, i, seed) { const T1 = Rank.table().filter(x => !x.me), r = seeded(hash(e.id + seed + i)); return e.id === 'champs' ? T1[Math.floor(r() * 4) + (2 - i) * 4].c : T1[clamp(Math.floor(72 - this.level(e, i) * 32 + r() * 12), 0, 98)].c; },
  play(id) {
    const e = this.by(id); if (!e || !this.active(e)) return UI.events(); const s = this.st(e); if (!e.steps) { App.play({ mode: 'serve', tag: 'event', ev: id, evk: s.k, trainMax: 10, title: e.n, court: 'arena', level: .4, players: [App.me(), App.foe(charById('sofia'))], onEnd: m => this.speed(m) }); return; } if (!s.run) s.run = { i: 0, sc: 0, seed: s.tries + 1 }; persist(); const i = s.run.i, f = this.foe(e, i, s.run.seed), me = App.me(); if (id === 'golden') me.up = {};
    const fmt = id === 'golden' ? { id: 'ev', n: 'Сет до 2 геймов', sets: 1, games: 2, noad: 1 } : Object.assign({}, FORMATS[0], id === 'slam' ? { tbTo: 5, n: 'Тай-брейк до 5' } : {}); App.play({ mode: 'match', tag: 'event', ev: id, evk: s.k, title: `${e.n}: ${i + 1} из ${e.steps}`, court: EV_COURT[id][i], fmt, level: this.level(e, i), rules: id === 'golden' ? { serves: 1 } : id === 'champs' ? { speed: 1.12 } : undefined, players: [me, App.foe(f)], show: i === e.steps - 1 ? { title: e.n, sub: 'Последний матч', kind: 'big' } : null, onEnd: m => App.end(m) });
  },
  after(m, win, news) {
    const e = this.by(m.o.ev), s = this.st(e); if (s.k !== m.o.evk || !s.run) { news.push('Событие уже закончилось, но опыт и монеты за матч засчитаны.'); return; } const r = s.run, d = m.pl[0].stats.pts - m.pl[1].stats.pts; r.sc += (win ? 1000 : 0) + clamp(500 + d * 25, 0, 999) * (win ? 1 : .5); s.score = Math.max(s.score || 0, Math.round(r.sc)); if (win) { r.i++; s.best = Math.max(s.best, r.i); this.reward(e, s, r.i, m); news.push(r.i >= e.steps ? `${e.n}: вы прошли всю серию!` : `${e.n}: победа ${r.i} из ${e.steps}`); } else news.push(`${e.n}: попытка окончена, побед ${r.i}`);
    if (!win || r.i >= e.steps) { s.run = null; s.tries++; m.evDone = 1; Prog.s.ev++; if (win) { s.won++; save.st.evw = (save.st.evw || 0) + 1; } }
  },
  reward(e, s, v, m) { this.goals(e).forEach((g, i) => { if (v < g[0] || s.got.includes(i)) return; s.got.push(i); save.coins += g[1]; m.evC = (m.evC || 0) + g[1]; m.evXp = (m.evXp || 0) + g[2]; if (i === this.goals(e).length - 1) { const q = findSrc(e.item); if (q) m.evItems = [Prog.give(q)]; } }); },
  speed(m) {
    const e = this.by('speed'), s = this.st(e), v = m.tr.fast || 0; m.cn = 8; save.coins += 8; if (s.k === m.o.evk) { s.best = Math.max(s.best, v); s.score = s.best; s.tries++; Prog.s.ev++; const was = s.got.length; this.reward(e, s, v, m); if (s.got.length === 3 && was < 3) { s.won++; save.st.evw = (save.st.evw || 0) + 1; } } save.st.srvMax = Math.max(save.st.srvMax, v); const ev = Quests.add({ event: 1 }); Prog.train(m, 10); ev.forEach(q => { m.rw.quests.push(q); m.rw.xp.push([q.t, q.xp, 1]); m.rw.coins += q.c; Prog.add(q.xp); }); m.rw.x1 = save.prog.xp; m.rw.px1 = Prog.s.xp; m.rw.t1 = Prog.tier(Prog.s); m.rw.coins += m.evC || 0; if (m.evItems) Prog.queue.unshift({ h: 'Особая награда', s: e.n, items: m.evItems }); persist(); Snd.jingle(true); App.menuMusic(); UI.speedEnd(m, v);
  },
  /* Результаты: рядом с вами 15 компьютерных участников, у всех игроков они одинаковые */
  board(e) { const s = this.st(e), r = seeded(hash(s.k)), L = Rank.L.slice().sort((a, b) => hash(a.c.id + s.k) - hash(b.c.id + s.k)).filter(x => x.c.id !== save.me.char).slice(0, 15).map(x => { const q = r(); return { n: x.c.name, v: e.steps ? Math.round(q * q * e.steps * 1500 + 260 + r() * 200) : Math.round(128 + Math.pow(q, 1.3) * 52) }; }); if (s.score) L.push({ me: 1, n: save.name || charById(save.me.char).name, v: s.score }); return L.sort((a, b) => b.v - a.v); }
};
TOURS.push({ id: 's30', n: 'Кубок сезона', court: 'hard', lv: .7, pts: 2, seas: 1 });

/* --- достижения: значок, опыт и новые цели --- */
const tw4 = ACH.find(a => a.id === 't_all'); tw4.p = () => [TOURS.filter(t => !t.seas && tourWins(t.id)).length, TOURS.filter(t => !t.seas).length];
const A2 = (id, n, d, c, p, i) => ACH.push({ id, n, d, c, p, i });
A2('tour1', 'Первый трофей', 'Выиграть любой турнир', 150, () => [save.st.tours + (save.st.stl || 0), 1], 'cup'); A2('win25', 'Уверенный шаг', '25 побед', 300, () => [save.wins, 25], 'win'); A2('win100', 'Сто побед', '100 побед', 1000, () => [save.wins, 100], 'win'); A2('ace100', 'Сотня эйсов', '100 эйсов', 700, () => [save.aces, 100], 'ace'); A2('streak3', 'Разогрев', '3 победы подряд', 120, () => [save.st.wsMax || 0, 3], 'fire'); A2('streak10', 'Железная серия', '10 побед подряд', 900, () => [save.st.wsMax || 0, 10], 'fire');
A2('clean100', 'Чистая работа', '100 чистых ударов', 120, () => [save.st.clean || 0, 100], 'hit'); A2('clean1000', 'Центр струн', '1000 чистых ударов', 600, () => [save.st.clean || 0, 1000], 'hit'); A2('rally30', 'Марафон', 'Розыгрыш в 30 ударов', 300, () => [save.bestRally, 30], 'hit'); A2('win_pts', 'Тысяча очков', 'Выиграть 1000 очков', 500, () => [save.st.pts, 1000], 'hit'); A2('winners100', 'Навылет!', '100 ударов навылет', 350, () => [save.st.winners, 100], 'hit');
A2('bots4', 'Полпути', 'Победить четырёх ботов из лестницы', 200, () => [BOTS.filter((b, i) => save.bots[i] && save.bots[i].w).length, 4], 'bot'); A2('bots7', 'Сильнее легенды', 'Победить всех ботов из лестницы', 800, () => [BOTS.filter((b, i) => save.bots[i] && save.bots[i].w).length, 7], 'bot'); A2('courts', 'На любом покрытии', 'Победить на всех четырёх кортах', 400, () => [COURTS.filter(c => (save.st.court || {})[c.id]).length, 4], 'court');
A2('lv10', 'Десятый уровень', 'Достичь 10 уровня', 150, () => [Prog.level, 10], 'level'); A2('lv25', 'Четверть пути', 'Достичь 25 уровня', 350, () => [Prog.level, 25], 'level'); A2('lv50', 'Экватор', 'Достичь 50 уровня', 700, () => [Prog.level, 50], 'level'); A2('lv100', 'Сотый уровень', 'Достичь 100 уровня', 2000, () => [Prog.level, 100], 'level');
A2('q10', 'Исполнитель', 'Выполнить 10 заданий', 150, () => [save.st.quests || 0, 10], 'quest'); A2('q100', 'Дисциплина', 'Выполнить 100 заданий', 900, () => [save.st.quests || 0, 100], 'quest'); A2('pass10', 'В ритме сезона', 'Дойти до 10 уровня пропуска', 150, () => [Prog.best(), 10], 'pass'); A2('pass50', 'Весь пропуск', 'Дойти до 50 уровня пропуска', 900, () => [Prog.best(), 50], 'pass');
A2('ev1', 'Участник события', 'Завершить попытку в событии', 100, () => [Object.values(save.prog.s).reduce((a, s) => a + (s.ev || 0), 0), 1], 'event'); A2('evw', 'Победитель события', 'Пройти событие целиком', 400, () => [save.st.evw || 0, 1], 'event'); A2('evw5', 'Гроза событий', 'Пройти события целиком 5 раз', 900, () => [save.st.evw || 0, 5], 'event'); A2('coll20', 'Полный шкаф', 'Собрать 20 вещей', 250, () => [Meta.collection()[0], 20], 'item'); A2('coll60', 'Большая коллекция', 'Собрать 60 вещей', 900, () => [Meta.collection()[0], 60], 'item'); A2('leg', 'Легендарная вещь', 'Получить легендарный предмет', 300, () => [Object.keys(Meta.LISTS).some(k => save.own[k].some(i => Meta.LISTS[k][i] && Meta.LISTS[k][i].r === 4)) || save.gold ? 1 : 0, 1], 'item');
const ACH_IC = { win1: 'win', win10: 'win', win50: 'win', ace1: 'ace', ace25: 'ace', srv200: 'ace', rally20: 'hit', drop10: 'hit', smash10: 'hit', dry: 'win', streak5: 'fire', cups300: 'cup', pro: 'level', career: 'level', shop: 'item', dbl: 'pair', r50: 'rank', r10: 'rank', r1: 'rank', seas: 'event', stl3: 'cup', riv: 'pair', mine: 'me' }; ACH.forEach(a => { a.i = a.i || ACH_IC[a.id] || 'cup'; a.x = Math.round(clamp(a.c * .5, 30, 600)); a.it = findSrc('ach:' + a.id); });
Prog.best = () => Math.max(0, ...Object.values(save.prog.s || {}).map(s => Prog.tier(s)));
const passed = id => save.ach[id];
Meta.check = function (quiet) {
  if (!save.prog || !save.prog.v) return []; const got = []; for (const a of ACH) { if (save.ach[a.id]) continue; const [x, y] = a.p(); if (x >= y) { save.ach[a.id] = 1; save.coins += a.c; got.push(a); } }
  for (const a of ACH) if (a.it && save.ach[a.id] && !Meta.has(a.it.k, a.it.i)) Prog.queue.push({ h: a.n, s: 'Награда за достижение', items: [Prog.give(a.it)] });
  if (got.length) { Prog.add(got.reduce((s, a) => s + a.x, 0)); persist(); if (!quiet) got.forEach((a, i) => setTimeout(() => UI.toast(a), 500 + i * 2600)); } return got;
};
const oldMatch = Meta.match;
Meta.match = function (m, win, news) { const c0 = save.coins, chk = Meta.check, k = news.length; Meta.check = () => []; try { oldMatch.call(this, m, win, news); } finally { Meta.check = chk; } news.length = k; Prog.match(m, win, save.coins - c0); };
Prog.init();
/* ============================ 18. ГЛАВНЫЙ ЭКРАН, ПРОПУСК, РАЗДЕВАЛКА, СОБЫТИЯ, НАГРАДЫ ============================ */
const IC = {
  play: '<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5c4 3 4 10 0 13M18.5 5.5c-4 3-4 10 0 13"/>', career: '<path d="M3 20h4v-5h5v-5h5V5h4"/>', training: '<path d="M2 9l10-5 10 5-10 5zM6 11.500V17c4 3 8 3 12 0v-5.500M22 9v6"/>', tours: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H3c0 4 2 5 4 5M17 5h4c0 4-2 5-4 5M12 14v4M8 20h8"/>', events: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>', pass: '<path d="M4 5h16v5a2 2 0 0 0 0 4v5H4v-5a2 2 0 0 0 0-4zM14 5v14"/>', shop: '<path d="M5 8h14l1 12H4zM8.5 8a3.500 3.500 0 0 1 7 0"/>', locker: '<path d="M8 4l4 2 4-2 5 4-2.500 4L16 11v9H8v-9l-2.500 1L3 8z"/>', profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.500-7 8-7s8 2 8 7"/>', ranking: '<path d="M4 20V11h5v9M9.500 20V5h5v15M15 20v-7h5v7"/>', settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  win: '<path d="M4 13l5 5L20 6"/>', ace: '<path d="M4 20L15 9M9 4h11v11M4 12l3-3M12 20l3-3"/>', hit: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>', fire: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4z"/>', cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8"/>', level: '<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>', quest: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>', event: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>', item: '<path d="M8 4l4 2 4-2 5 4-2.500 4L16 11v9H8v-9l-2.500 1L3 8z"/>', court: '<path d="M4 4h16v16H4zM4 12h16M8 4v16M16 4v16"/>', bot: '<path d="M5 9h14v10H5zM12 9V5M9 13v2M15 13v2"/><circle cx="12" cy="4" r="1"/>', pair: '<circle cx="8" cy="8" r="3.500"/><circle cx="17" cy="9" r="2.800"/><path d="M2 20c0-5 2.500-6 6-6s6 1 6 6M15.500 14.500c4 0 6 1.500 6 5.500"/>', rank: '<path d="M4 20V11h5v9M9.500 20V5h5v15M15 20v-7h5v7"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.500-7 8-7s8 2 8 7"/>', lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', news: '<path d="M4 5h16v14H4zM7 9h6M7 13h10M7 16h10M16 8v2"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[n] || IC.cup}</svg>`;
let svgN = 0;
const bannerSvg = b => {
  const [a, d, h] = b.c, id = 'bg' + (++svgN), P = {
    court: `<g fill="none" stroke="${h}" stroke-width="3" opacity=".8" transform="translate(250 -20) rotate(16)"><path d="M0 0h190v230H0zM24 0v230M166 0v230M24 60h142M24 170h142M95 60v110M-10 115h210"/></g>`, waves: [0, 1, 2, 3, 4].map(i => `<path d="M-10 ${40 + i * 26}q50 -34 105 0t105 0 105 0 105 0" fill="none" stroke="${h}" stroke-width="${7 - i}" opacity="${.55 - i * .08}"/>`).join(''), arc: `<path d="M20 150Q190 -60 372 92" fill="none" stroke="${h}" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round"/><circle cx="372" cy="92" r="15" fill="${h}"/>`,
    net: `<g stroke="${h}" stroke-width="1.500" opacity=".5">${Array.from({ length: 28 }, (_, i) => `<path d="M${i * 16} 52V150"/>`).join('')}${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${60 + i * 14}H400"/>`).join('')}</g><path d="M0 48H400" stroke="${h}" stroke-width="9"/>`, sun: `<circle cx="318" cy="78" r="52" fill="${h}"/>${Array.from({ length: 16 }, (_, i) => { const q = i / 16 * 6.283; return `<path d="M${318 + Math.cos(q) * 64} ${78 + Math.sin(q) * 64}L${318 + Math.cos(q) * 210} ${78 + Math.sin(q) * 210}" stroke="${h}" stroke-width="5" opacity=".4"/>`; }).join('')}`,
    dots: Array.from({ length: 130 }, (_, i) => `<circle cx="${(i * 47) % 403}" cy="${(i * 29) % 143}" r="${1.500 + (i % 5)}" fill="${h}" opacity="${.18 + (i % 4) * .17}"/>`).join(''), rays: Array.from({ length: 9 }, (_, i) => `<path d="M400 150L${-40 + i * 52} -10h26z" fill="${h}" opacity="${.10 + (i % 3) * .13}"/>`).join(''), speed: Array.from({ length: 11 }, (_, i) => `<path d="M${(i * 71) % 230 + 30} ${8 + i * 13}h${90 + (i * 53) % 130}" stroke="${h}" stroke-width="${2 + i % 4 * 2}" opacity="${.25 + (i % 3) * .22}" transform="skewX(-24) translate(${i * 5} 0)"/>`).join(''),
    cup: `<g fill="${h}" transform="translate(300 18)"><path d="M0 0h64v26a32 32 0 0 1-64 0zM26 56h12v20H26zM8 78h48v12H8z"/><path d="M0 6h-18c0 20 8 28 20 28M64 6h18c0 20-8 28-20 28" fill="none" stroke="${h}" stroke-width="6"/></g>`
  }; return `<svg class="bnr" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs><rect width="400" height="140" fill="url(#${id})"/>${P[b.p] || ''}</svg>`;
};
/* Значки новых предметов */
const actFig = (d, c = '#dcf047') => `<svg viewBox="0 0 80 80"><rect width="80" height="80" rx="6" fill="#0e3d2f"/><g fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`, HEAD0 = '<circle cx="40" cy="20" r="6"/><path d="M40 30v20M40 50l-9 18M40 50l9 18"/>';
const FIG = { dance: '<path d="M40 34l-16-8M40 34l15 9"/>', hop: '<path d="M40 34l-12 8M40 34l12 8M26 74h28"/>', wave: '<path d="M40 34l-13-18M40 34l12 12"/>', bow: '', flex: '<path d="M40 34l-14 2-2-12M40 34l14 2 2-12"/>', five: '<path d="M40 34l16-14M40 34l-12 12M58 12v6"/>', clapr: '<path d="M40 34l10-8M40 34l12 2M56 18v18"/>', laugh: '<path d="M40 34l-8 12M40 34l8 12M22 14l-6-4M58 14l6-4"/>', spin: '<path d="M40 34l16-4M40 34l-12 10"/><circle cx="62" cy="28" r="6"/>', point: '<path d="M40 34h22M40 34l-12 12"/>', hair: '<path d="M40 34l-14-4 6-12M40 34l12 12"/>', fist: '<path d="M40 34l14-16M40 34l-12 12"/>' };
Object.assign(ICON, {
  models: q => ICON.rackets({ c: RACKETS[save.me.racket] ? RACKETS[save.me.racket].c : 0xd62f2a }).replace('</g></svg>', q.pat ? `<path d="M${q.pat === 'split' ? '24 26a16 21 0 0 1 32 0' : '30 9a16 21 0 0 1 20 0'}" fill="none" stroke="${hex(q.c2)}" stroke-width="5.500" ${q.pat === 'rings' ? 'stroke-dasharray="5 5"' : ''}/><path d="M24 26a16 21 0 0 0 32 0" fill="none" stroke="${hex(q.c2)}" stroke-width="5.500" stroke-dasharray="${q.pat === 'split' || q.pat === 'tip' ? '0 200' : '6 9'}"/></g></svg>` : '</g></svg>'),
  shoes: q => `<svg viewBox="0 0 80 80"><path d="M10 34l14-8 12 14 26 9c8 3 9 7 9 13H10z" fill="${hex(q.c === undefined ? 0xf2f2ee : q.c)}" stroke="#0003"/><path d="M8 60h64v8H12q-4 0-4-4z" fill="${hex(q.c2 === undefined ? 0xd8dedb : q.c2)}" stroke="#0003"/><path d="M34 44l7-6M41 47l7-6M48 50l7-5" stroke="#fff" stroke-width="3"/></svg>`,
  socks: q => `<svg viewBox="0 0 80 80"><path d="M28 ${(q.top || .24) > .3 ? 8 : 24}h22v30l14 10c6 5 2 14-6 14H42L28 50z" fill="${hex(q.c === undefined ? 0xf4f4f0 : q.c)}" stroke="#0003"/><path d="M28 ${(q.top || .24) > .3 ? 14 : 30}h22" stroke="${hex(q.c2 === undefined ? 0xc8d2cc : q.c2)}" stroke-width="6"/></svg>`,
  hats: q => !q.k ? ICON.bands({ c: null }) : `<svg viewBox="0 0 80 80">${q.k === 'band' ? `<path d="M12 36q28-12 56 0v12q-28-12-56 0z" fill="${hex(q.c)}" stroke="#0003"/>` : `<path d="M${q.k === 'cap' ? '14 48C14 14 62 14 62 48' : '14 48c0-10 48-10 48 0'}z" fill="${hex(q.c)}" stroke="#0003"/><path d="M36 48h38q-4 10-20 9t-18-9z" fill="${hex(q.c)}" stroke="#0004"/><path d="M14 48h48" stroke="#0003" stroke-width="3"/>`}</svg>`,
  emotes: q => actFig(q.a ? HEAD0 + (FIG[q.a] || '') : HEAD0 + ['<path d="M40 34l14-18M40 34l-12 12"/>', '<path d="M40 34l12 4 2-12M40 34l-12 12"/>', '<path d="M40 34L26 14M40 34l14-20"/>', '<path d="M40 34l-18-4M40 34l18-4M16 20v-6M64 20v-6"/>'][q.wv]), entries: q => actFig(`<g transform="translate(8 0)">${HEAD0}${FIG[q.a] || '<path d="M40 34l-10 10M40 34l10 10"/>'}</g><path d="M6 34h12M4 46h14M6 58h12" stroke-width="4"/>`, '#ffffff'),
  auras: q => `<svg viewBox="0 0 80 80"><rect width="80" height="80" rx="6" fill="#0a1f33"/>${q.c ? Array.from({ length: 22 }, (_, i) => `<circle cx="${40 + Math.cos(i * 2.4) * (8 + i * 1.300)}" cy="${40 + Math.sin(i * 2.4) * (8 + i * 1.300)}" r="${2 + i % 3}" fill="${hex(q.c[i % q.c.length])}"/>`).join('') : '<path d="M24 56l32-32" stroke="#7f9389" stroke-width="5"/>'}</svg>`, fx: q => `<svg viewBox="0 0 80 80"><rect width="80" height="80" rx="6" fill="#2a1033"/>${Array.from({ length: 14 }, (_, i) => { const C = q.f.c || [0xdcf047, 0xffffff, 0xe0533a, 0x3d8be0], a = i / 14 * 6.283; return `<path d="M${40 + Math.cos(a) * 11} ${40 + Math.sin(a) * 11}L${40 + Math.cos(a) * (24 + i % 3 * 5)} ${40 + Math.sin(a) * (24 + i % 3 * 5)}" stroke="${hex(C[i % C.length])}" stroke-width="5" stroke-linecap="round"/>`; }).join('')}</svg>`,
  banners: q => bannerSvg(q), frames: q => `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="25" fill="#a9c9bb" stroke="${q.c}" stroke-width="6"/>${q.d ? `<circle cx="40" cy="40" r="34" fill="none" stroke="${q.c}" stroke-width="3" ${q.d > 1 ? 'stroke-dasharray="14 6"' : ''}/>` : ''}<circle cx="40" cy="35" r="8" fill="#0e3d2f"/><path d="M24 57q16-20 32 0" fill="#0e3d2f"/></svg>`
}); ICON.tops = q => ICON.kits(q).replace(/<path d="M26 54[^>]*>/, ''); ICON.shorts = q => `<svg viewBox="0 0 80 80"><path d="M18 18h44l6 46H46l-6-24-6 24H12z" fill="${hex(q.shorts)}" stroke="#0003"/><path d="M18 18h44v7H18z" fill="${hex(q.acc)}"/></svg>`;
const rarTag = r => `<span class="rar" style="--rc:${RAR[r][1]}">${'<i></i>'.repeat(r + 1)}${RAR[r][0]}</span>`;
const itemCard = (k, i, o = {}) => { const q = Meta.list(k)[i], on = Meta.cur(k) === i; return `<button class="itm ${o.cls || ''} ${on && !o.noOn ? 'on' : ''} k-${k}" style="--rc:${RAR[q.r][1]}" data-act="${o.act || 'item'}" data-arg="${o.arg || `${k}:${i}:${o.back || 'shop'}`}"><span class="pic">${ICON[k](q)}</span><b>${esc(q.n)}</b>${rarTag(q.r)}${o.foot === undefined ? `<small>${Meta.has(k, i) ? on ? 'Надето' : 'Уже ваше' : coin(q.price)}</small>` : o.foot}</button>`; };
const rwCard = q => q.cup || q.xpn ? `<div class="itm rwd" style="--rc:${q.cup ? '#d9a400' : '#2a64b0'}"><span class="pic">${q.cup ? '<svg viewBox="0 0 80 80"><path d="M24 14h32v18a16 16 0 0 1-32 0zM36 48h8v10h-8zM26 58h28v8H26z" fill="#f0b92e"/><path d="M24 20H12c0 12 4 18 13 19M56 20h12c0 12-4 18-13 19" fill="none" stroke="#f0b92e" stroke-width="5"/></svg>' : '<svg viewBox="0 0 80 80"><path d="M14 44l26-26 26 26H52v18H28V44z" fill="#2a64b0"/></svg>'}</span><b>+${q.cup || q.xpn}</b><small>${q.cup ? plural(q.cup, 'кубок', 'кубка', 'кубков') : 'опыта'}</small></div>` : q.k ? `<div class="itm rwd" style="--rc:${RAR[Meta.LISTS[q.k][q.i].r][1]}"><span class="pic">${ICON[q.k](Meta.LISTS[q.k][q.i])}</span><b>${esc(Meta.LISTS[q.k][q.i].n)}</b>${rarTag(Meta.LISTS[q.k][q.i].r)}<small>${q.dup ? `Уже есть, вместо него ${coin(q.dup)}` : KIND[q.k]}</small></div>` : `<div class="itm rwd" style="--rc:${q.c ? '#c98a06' : '#c4532d'}"><span class="pic">${q.c ? '<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="26" fill="#f0b92e" stroke="#9c6a08" stroke-width="5"/><path d="M28 24c10 8 10 24 0 32M52 24c-10 8-10 24 0 32" fill="none" stroke="#9c6a08" stroke-width="4"/></svg>' : '<svg viewBox="0 0 80 80"><path d="M40 10l9 20 21 2-16 14 5 22-19-12-19 12 5-22L10 32l21-2z" fill="#c4532d"/></svg>'}</span><b>${q.c ? q.c : '+' + q.pt}</b><small>${q.c ? 'монет' : plural(q.pt, 'очко навыка', 'очка навыка', 'очков навыка')}</small></div>`;
const xpBar = (k, c = '') => `<span class="xb ${c}"><i style="width:${clamp(k) * 100}%"></i></span>`;
const lvBadge = (l, c = '') => `<span class="lvb ${c}"><b>${l}</b></span>`;
const myFace = (k = 'big') => { const f = FRAMES[save.me.frame] || FRAMES[0]; return `<span class="pf pf${f.d || 0} ${k}" style="--fc:${f.c}">${face(charById(save.me.char), k)}</span>`; };
const questRow = q => `<li class="${q.ok ? 'ok' : ''}"><i>${q.ok ? ic('win') : ''}</i><div><b>${q.t}</b>${xpBar(q.v / q.n)}<small>${q.ok ? 'Выполнено, награда получена' : `${Math.min(q.v, q.n)} из ${q.n}`}</small></div><em>+${q.xp} XP${coin(q.c)}</em></li>`;
const GROUPS = [['rack', 'Ракетки', ['models', 'rackets']], ['wear', 'Одежда', ['kits', 'tops', 'shorts']], ['feet', 'Обувь', ['shoes', 'socks']], ['acc', 'Аксессуары', ['hats', 'bands', 'balls']], ['emo', 'Эмоции', ['emotes', 'entries', 'auras', 'fx']], ['prof', 'Баннеры', ['banners', 'frames']]];
/* Новости собираются из того, что действительно происходит в игре */
const newsList = () => {
  const o = [], S = Prog, d = S.left(); o.push([`Сезон «${S.theme.n}»`, `${S.theme.d}. До конца ${Cal.days(d)}.`, 's30']); const A1 = EVENTS.filter(e => Events.active(e)); if (A1.length) o.push([A1.length > 1 ? `Сейчас открыто событий: ${A1.length}` : `Открыто: ${A1[0].n}`, A1.map(e => e.n).join(', '), 'events']); const W = save.world; if (W.log && W.log[0]) o.push([W.log[0][1] ? 'Рейтинг растёт' : 'Рейтинг ждёт реванша', `После матча с соперником ${W.log[0][0]}: ${W.log[0][2] > 0 ? '+' : '−'}${Math.abs(W.log[0][2])}, место ${W.log[0][3]}.`, 'ranking']);
  o.push(['Открылась академия', 'Девять упражнений, оценка тренера и звёзды за каждое.', 'training']); o.push(['Соперники поумнели', 'Шесть манер игры. Перед матчем видно, как играет соперник и что с этим делать.', 'bots']); return o;
};
const HUBNAV = [['play', 'Играть'], ['career', 'Карьера'], ['tours', 'Турниры'], ['training', 'Тренировка'], ['events', 'События'], ['pass', 'Пропуск'], ['shop', 'Магазин'], ['locker', 'Раздевалка'], ['profile', 'Профиль'], ['players', 'Игроки'], ['ranking', 'Рейтинг'], ['settings', 'Настройки']];
const oldUI = { results: UI.results, train: UI.trainResults, settings: UI.settings, play: UI.play, tours: UI.tours, show: UI.show, ranking: UI.ranking };
Object.assign(UI, {
  show(name, html, cls) { oldUI.show.call(this, name, html, cls); App.pv = null; document.body.classList.toggle('hubon', name === 'menu'); clearTimeout(this.rT); if (['menu', 'results', 'pass', 'event', 'events', 's30', 'profile'].includes(name) && Prog.queue.length) this.rT = setTimeout(() => this.reward(), name === 'results' ? 2300 : 500); },
  /* --- главный экран --- */
  menu() {
    Prog.roll(); App.demo(); const b = Prog.bar(), s = Prog.s, tr = Prog.tier(s), rd = Prog.ready(), Q = Quests.day(), qn = Q.filter(q => !q.ok).length, evA = EVENTS.filter(e => Events.active(e)), evN = EVENTS.filter(e => !Events.active(e)).sort((a, c) => Events.next(a) - Events.next(c)), me = App.me(), dot = { pass: rd, events: evA.length ? 0 : 0 }, nw = newsList(), C = CAREER[save.career.tier];
    const w = (go, h, body, c = '') => `<button class="wd ${c}" data-act="go" data-arg="${go}"><h3>${h}</h3>${body}</button>`;
    this.show('menu', `<div class="hub"><header class="hbar"><div class="logo"><span>TENNIS</span><strong>CHAMPIONS</strong><em>3D</em></div><button class="hme" data-act="go" data-arg="profile">${bannerSvg(BANNERS[save.me.banner] || BANNERS[0])}${myFace('mid')}<span><b>${esc(save.name || 'Игрок')}</b><small>№ ${Rank.me()} в мире</small>${xpBar(b.k)}</span>${lvBadge(b.l)}</button><button class="hcoin" data-act="go" data-arg="shop" aria-label="Монеты: ${save.coins}, магазин">${coin(save.coins)}</button></header>
      <nav class="hnav">${HUBNAV.map(([k, n]) => `<button data-act="go" data-arg="${k}">${ic(k)}<b>${n}</b>${dot[k] ? `<i>${dot[k]}</i>` : ''}</button>`).join('')}</nav>
      <div class="hmid"><button class="hplay" data-act="duel"><b>БЫСТРЫЙ МАТЧ</b><span>Дуэль до 7 очков, ищем живого соперника</span></button><div class="hsub">${btn('go', 'ПРОКАЧАТЬ УДАРЫ', 'htr', 'training')}${btn('go', 'Все режимы', '', 'play')}${btn('go', C ? 'Карьера: ' + C.n : 'Карьера', '', 'career')}</div></div>
      <aside class="hside">${w('pass', `Пропуск «${Prog.theme.n}»`, `<p class="big"><b>${tr}</b><span>из ${PASS_N}</span>${rd ? `<em>Забрать: ${rd}</em>` : ''}</p>${xpBar(tr >= PASS_N ? 1 : s.xp % PASS_XP / PASS_XP)}<small>${tr >= PASS_N ? 'Пропуск пройден' : `Ещё ${PASS_XP - s.xp % PASS_XP} XP до следующей награды`}</small>`, 'wpass')}
        ${w('quests', `Задания дня${qn ? '' : ' выполнены'}`, `<ul>${Q.map(q => `<li class="${q.ok ? 'ok' : ''}"><span>${q.t}</span><em>${Math.min(q.v, q.n)}/${q.n}</em>${xpBar(q.v / q.n)}</li>`).join('')}</ul>`)}
        ${w('events', 'События', `<ul class="evs">${evA.map(e => `<li style="--ec:${e.c[0]}"><b>${e.n}</b><small>${Events.when(e)}</small></li>`).join('')}${evN.slice(0, evA.length > 1 ? 1 : 2).map(e => `<li class="nx"><b>${e.n}</b><small>${Events.when(e)}</small></li>`).join('')}</ul>`)}
        <section class="wd news0"><h3>Новости игры</h3>${nw.map(n => `<button data-act="go" data-arg="${n[2]}"><b>${n[0]}</b><span>${esc(n[1])}</span></button>`).join('')}</section>
        <div class="hfoot">${btn('go', 'Как играть', 'link', 'help')}${btn('go', 'Достижения', 'link', 'achievements')}${btn('go', 'На заставку', 'link', 'title')}</div></aside></div>`);
    App.setPreview(me.ch, me.kit, me.racket, me.band, me.gear); App.preview(true);
  },
  hubXf() { const s = $('.hside'), n = $('.hnav'); if (!s || !n) return 0; const a = n.getBoundingClientRect().right, b = s.getBoundingClientRect().left; return .5 - (a + b) / 2 / innerWidth; },
  play() { oldUI.play.call(this); const e = $('.plays'); if (e) e.insertAdjacentHTML('beforeend', `<button class="card c-train" data-act="go" data-arg="training"><b>Академия</b><span>Девять упражнений с тренером: подача, вращение, свеча, точность, реакция. За звёзды дают опыт и монеты.</span></button>`); },
  tours() { oldUI.tours.call(this); const E = SEASON[Season.s.i], h = $('.scr-tours .top'); if (h) h.insertAdjacentHTML('afterend', `<button class="tourcard" data-act="go" data-arg="season">${bannerSvg({ c: ['#2a64b0', '#0c1f44', '#dcf047'], p: 'court' })}<span><b>Мировой тур, год ${Season.s.n}</b><small>${E ? `Сейчас: ${E.n}, ${courtById(E.court).n.toLowerCase()}` : 'Год завершён, заберите награду'}. Восемь турниров, очки и гонка года.</small></span></button>`); },
  /* --- пропуск --- */
  pass() {
    Prog.roll(); App.demo(); const s = Prog.s, n = Prog.tier(s), P = passOf(Prog.ti), rd = Prog.ready(), t = Prog.theme, cell = (tr, l) => { const q = P[tr === 'f' ? 'free' : 'plus'][l]; if (!q) return '<span class="pc none"></span>'; const got = (tr === 'f' ? s.f : s.p).includes(l), open = l <= n, it = q.k && Meta.LISTS[q.k][q.i]; return `<button class="pc ${got ? 'got' : open ? 'open' : ''} ${q.k ? 'pit' : ''}" style="--rc:${it ? RAR[it.r][1] : '#9fb3aa'}" data-act="${open && !got ? 'claim' : q.k ? 'item' : 'none'}" data-arg="${open && !got ? tr + ':' + l : q.k ? `${q.k}:${q.i}:pass` : ''}" aria-label="Уровень ${l}: ${it ? KIND[q.k] + ' ' + esc(it.n) : (q.c || 0) + ' монет'}${got ? ', получено' : open ? ', можно забрать' : ''}">${it ? `<span class="pic">${ICON[q.k](it)}</span><b>${esc(it.n)}</b>` : `<span class="cn">${coin(q.c)}</span>`}${got ? `<i>${ic('win')}</i>` : open ? '<u>Забрать</u>' : ''}</button>`; };
    this.show('pass', head('Пропуск чемпиона', 'menu', `${rd ? btn('claimall', `ЗАБРАТЬ ВСЁ: ${rd}`, 'main') : ''}${coin(save.coins)}`) + `<div class="passhd">${bannerSvg({ c: [t.c[0], t.c[1], t.c[2]], p: t.bp })}<div><p>Сезон ${Prog.n}</p><h3>${t.n}</h3><span>До конца ${Cal.days(Prog.left())}. Уровень пропуска ${n} из ${PASS_N}.</span>${xpBar(n >= PASS_N ? 1 : s.xp % PASS_XP / PASS_XP)}<small>${n >= PASS_N ? 'Все уровни пройдены' : `${s.xp % PASS_XP} из ${PASS_XP} XP. Опыт дают матчи, задания, тренировки и события.`}</small></div></div>
      <div class="ptrack" tabindex="0" aria-label="Награды пропуска"><div class="pside"><span></span><b>Бесплатная</b><b>Дополнительная<small>сейчас открыта всем</small></b></div>${Array.from({ length: PASS_N }, (_, i) => `<div class="pcol ${i + 1 <= n ? 'done' : ''} ${i === n ? 'cur' : ''}"><em>${i + 1}</em>${cell('f', i + 1)}${cell('p', i + 1)}</div>`).join('')}</div>
      <div class="pair mid">${btn('go', 'Задания', 'main', 'quests')}${btn('go', 'О сезоне', '', 's30')}</div><p class="shopnote">Покупок за деньги в игре нет: обе дорожки открываются игрой. Если сезон закончится, открытые, но не забранные награды придут сами.</p>`);
    const T0 = $('.ptrack'), c = T0 && T0.querySelector(this.pScroll === undefined ? '.pcol.cur' : '.pcol'); if (T0) { if (this.pScroll !== undefined) T0.scrollLeft = this.pScroll; else if (c) T0.scrollLeft = Math.max(0, c.offsetLeft - 260); this.pScroll = undefined; T0.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && T0.scrollWidth > T0.clientWidth) { T0.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); }
  },
  quests() {
    Prog.roll(); App.demo(); const D = Cal.day(), wl = 7 - ((D + 3) % 7), sec = (h, s, L) => `<section class="panel qsec"><h3>${h}<small>${s}</small></h3><ul class="ql">${L.map(questRow).join('')}</ul></section>`; this.show('quests', head('Задания', 'menu', btn('go', 'Пропуск', 'chip', 'pass') + coin(save.coins)) + `<div class="qgrid">${sec('На сегодня', `Обновятся через ${Cal.left()} ч`, Quests.day())}${sec('На неделю', `Обновятся через ${Cal.days(wl)}`, Quests.week())}${sec(`Сезон «${Prog.theme.n}»`, `До конца ${Cal.days(Prog.left())}`, Quests.season())}</div><p class="shopnote">Считаются матчи против компьютера, пары, игра по сети и тренировки. Матчи вдвоём на одном устройстве и показательные не засчитываются.</p>`);
  },
  /* --- сезон --- */
  s30() {
    Prog.roll(); App.demo(); const s = Prog.s, t = Prog.theme, B = Prog.board(Prog.n), me = B.find(x => x.me), H = save.prog.arch, aw = SEAS_AW, ti = (v, n) => `<div class="num"><b>${v}</b><span>${n}</span></div>`, row = x => `<li class="${x.me ? 'me' : ''}"><i class="${medal(x.n)}">${x.n}</i><b>${esc(x.me ? save.name || x.c.name : x.c.name)}</b><em>${x.p}</em></li>`, near = B.slice(Math.max(5, me.n - 3), me.n + 2);
    this.show('s30', head(`Сезон ${Prog.n}`, 'menu', btn('go', 'Пропуск', 'chip', 'pass')) + `<div class="passhd">${bannerSvg({ c: [t.c[0], t.c[1], t.c[2]], p: t.bp })}<div><h3>${t.n}</h3><span>${t.d}. С ${Cal.text(Prog.start(Prog.n))} до ${Cal.text(Prog.start(Prog.n) + SEASON_LEN - 1)}, осталось ${Cal.days(Prog.left())}.</span></div></div>
      <div class="qgrid two"><section class="panel"><h3>Таблица сезона <em>№ ${me.n}</em></h3><ol class="rk rkm">${B.slice(0, 5).map(row).join('')}${near.length && me.n > 5 ? '<li class="gap">…</li>' + near.map(row).join('') : ''}</ol><p class="fine">Таблица местная: соперники компьютерные. Очки дают матчи, за победу больше. Награды в конце сезона: ${aw.map(a => `${a[0] === 1 ? '1 место' : 'до ' + a[0] + '-го'} ${a[1]}`).join(', ')} монет.</p></section>
      <section class="panel"><h3>Ваш сезон</h3><div class="nums">${ti(s.m, plural(s.m, 'матч', 'матча', 'матчей'))}${ti(s.w, plural(s.w, 'победа', 'победы', 'побед'))}${ti(s.ace, plural(s.ace, 'эйс', 'эйса', 'эйсов'))}${ti(s.rally || '—', 'ударов в лучшем розыгрыше')}${ti(Prog.tier(s), 'уровень пропуска')}${ti(s.ev, 'попыток в событиях')}</div><h4>Турнир сезона</h4><p>${t.cup}, ${courtById(t.court).n.toLowerCase()}. ${s.cup ? 'Вы выиграли его в этом сезоне.' : 'Награда за победу: баннер сезона.'}</p>${btn('tourstart', save.tour && save.tour.id === 's30' ? 'ПРОДОЛЖИТЬ ТУРНИР' : 'УЧАСТВОВАТЬ', 'main wide', 's30')}</section>
      <section class="panel qsec"><h3>Задания сезона</h3><ul class="ql">${Quests.season().map(questRow).join('')}</ul></section><section class="panel"><h3>Прошлые сезоны</h3>${H.length ? `<ul class="alist">${H.map(h => `<li><b>${h.n}. ${THEMES[h.t].n}</b><span>${h.pl ? `Место ${h.pl}, ` : ''}матчи ${h.m}, победы ${h.w}, эйсы ${h.ace}, пропуск ${h.tier}${h.cup ? ', кубок сезона' : ''}</span></li>`).join('')}</ul>` : '<p>Первый сезон ещё идёт. Когда он закончится, здесь появятся место, статистика и награды.</p>'}</section></div>`);
  },
  /* --- события --- */
  events() {
    Prog.roll(); App.demo(); const L = EVENTS.slice().sort((a, b) => Events.active(b) - Events.active(a) || Events.next(a) - Events.next(b)); this.show('events', head('События', 'menu', coin(save.coins)) + `<div class="evgrid">${L.map(e => { const on = Events.active(e), s = on ? Events.st(e) : null, it = findSrc(e.item), q = Meta.LISTS[it.k][it.i]; return `<button class="evc ${on ? 'on' : ''}" data-act="ev" data-arg="${e.id}">${bannerSvg(e)}<div><em>${on ? 'Идёт сейчас' : 'Скоро'}</em><h3>${e.n}</h3><p>${e.d}</p><small>${Events.when(e)}${s && s.best ? ` · ваш результат: ${e.steps ? `${s.best} из ${e.steps}` : s.best + ' км/ч'}` : ''}</small></div><span class="evit" style="--rc:${RAR[q.r][1]}"><span class="pic">${ICON[it.k](q)}</span><small>${Meta.has(it.k, it.i) ? 'Получено' : 'Главная награда'}</small></span></button>`; }).join('')}</div><p class="shopnote">События идут по календарю вашего устройства. Результаты местные: рядом с вами компьютерные участники, это не мировая таблица игроков.</p>`);
  },
  event(id) {
    const e = Events.by(id || this.evId) || EVENTS[0]; this.evId = e.id; Prog.roll(); App.demo(); const on = Events.active(e), s = on ? Events.st(e) : { best: 0, got: [], tries: 0 }, it = findSrc(e.item), B = on ? Events.board(e) : [], G = Events.goals(e), run = s.run, foe = on && run && e.steps ? Events.foe(e, run.i, run.seed) : null;
    this.show('event', head(e.n, 'events') + `<div class="passhd ev">${bannerSvg(e)}<div><span class="lblw">${Events.when(e)}</span><h3>${e.n}</h3><span>${e.d}</span></div></div><div class="qgrid two"><section class="panel"><h3>Правила</h3><ul class="dotl">${e.rules.map(r => `<li>${r}</li>`).join('')}</ul>${on ? `<p>${e.steps ? run ? `Идёт попытка: побед ${run.i} из ${e.steps}. Следующий соперник: ${esc(foe.name)}, № ${Rank.of(foe.id)} в мире.` : `Попыток сыграно: ${s.tries}. Лучшая серия: ${s.best} из ${e.steps}.` : `Лучшая подача: ${s.best ? s.best + ' км/ч' : 'ещё не было'}. Попыток: ${s.tries}.`}</p>${btn('evplay', e.steps ? run ? 'СЛЕДУЮЩИЙ МАТЧ' : 'НАЧАТЬ ПОПЫТКУ' : 'ПОДАВАТЬ', 'main wide', e.id)}` : `<p><b>${Events.when(e)}.</b> Приходите в этот день.</p>`}</section>
      <section class="panel"><h3>Награды</h3><ul class="ql">${G.map((g, i) => `<li class="${s.got.includes(i) ? 'ok' : ''}"><i>${s.got.includes(i) ? ic('win') : ''}</i><div><b>${e.steps ? `${g[0]} ${plural(g[0], 'победа', 'победы', 'побед')} подряд` : `Подача от ${g[0]} км/ч`}</b>${i === G.length - 1 ? `<small>и «${esc(Meta.LISTS[it.k][it.i].n)}»</small>` : ''}</div><em>+${g[2]} XP${coin(g[1])}</em></li>`).join('')}</ul><div class="igrid one">${itemCard(it.k, it.i, { back: 'event', noOn: 1, foot: `<small>${Meta.has(it.k, it.i) ? 'Уже ваше' : KIND[it.k]}</small>` })}</div></section>
      ${on ? `<section class="panel wide2"><h3>Результаты</h3><ol class="rk rkm">${B.map((x, i) => `<li class="${x.me ? 'me' : ''}"><i class="${medal(i + 1)}">${i + 1}</i><b>${esc(x.n)}</b><em>${x.v}</em></li>`).join('')}</ol><p class="fine">Местная таблица с компьютерными участниками${e.steps ? '. Очки: 1000 за победу и до 999 за разницу в счёте' : ', скорость в км/ч'}.</p></section>` : ''}</div>`);
  },
  speedEnd(m, v) { m.score = m.score || {}; this.show('results', `<div class="res ${v ? 'win' : 'lose'}"><p class="lbl">Событие: скорость подачи</p><h1>${v ? v + ' км/ч' : 'Ни одной в квадрат'}</h1>${this.rwPanel(m)}<p>Лучший результат события: ${Events.st(Events.by('speed')).best || 0} км/ч.</p><div class="pair stick">${Events.active(Events.by('speed')) ? btn('evplay', 'ЕЩЁ РАЗ', 'main', 'speed') : ''}${btn('go', 'К событию', '', 'event')}${btn('go', 'ВЫХОД В МЕНЮ', '', 'menu')}</div></div>`); this.rwAnim(m); },
  /* --- магазин --- */
  shop() {
    Prog.roll(); App.demo(); const g = this.shopTab && (this.shopTab === 'top' || (this.shopTab === 'prem' && Prem.on) || GROUPS.some(x => x[0] === this.shopTab)) ? this.shopTab : (this.shopTab = 'top'), all = []; for (const k in Meta.LISTS) Meta.LISTS[k].forEach((q, i) => { if (q.price) all.push({ k, i, q }); }); const D = Cal.day(), free = all.filter(x => !Meta.has(x.k, x.i)), stars = free.slice().sort((a, b) => hash(a.k + a.i + 'd' + D) - hash(b.k + b.i + 'd' + D)).slice(0, 5), NEWK = ['models', 'shoes', 'socks', 'hats', 'emotes', 'entries', 'auras', 'fx', 'banners', 'frames'], fresh = free.filter(x => NEWK.includes(x.k) || (x.k === 'kits' && x.i > 15) || (x.k === 'rackets' && x.i > 11)).sort((a, b) => b.q.r - a.q.r || a.q.price - b.q.price).filter(x => !stars.includes(x)).slice(0, 10);
    const grid = L => `<div class="igrid">${L.map(x => itemCard(x.k, x.i)).join('')}</div>`, tabs = [['top', 'Витрина']].concat(Prem.on ? [['prem', 'Премиум']] : [], GROUPS.map(x => [x[0], x[1]])); this.show('shop', head('Магазин', 'menu', btn('go', 'Раздевалка', 'chip', 'locker') + coin(save.coins)) + `<div class="shoptabs">${seg('tab', tabs, g)}</div>${g === 'prem' ? Prem.page() : g === 'top' ? Prem.teaser() + (stars.length ? `<h3 class="sech">Выбор звёзд тура <small>меняется каждый день</small></h3>${grid(stars)}` : '<p class="sech">Вы купили всё, что есть в магазине.</p>') + (fresh.length ? `<h3 class="sech">Новинки</h3>${grid(fresh)}` : '') : GROUPS.find(x => x[0] === g)[2].filter(k => k !== 'tops' && k !== 'shorts').map(k => `<h3 class="sech">${KIND[k]}</h3>${grid(all.filter(x => x.k === k))}`).join('')}<p class="shopnote">Монеты дают за матчи, задания, уровни, события и достижения. ${Prem.on ? 'Премиум-вещи продаются за настоящие деньги, случайных наборов нет: вы всегда видите, что покупаете.' : 'Настоящих денег и случайных наборов в игре нет: вы всегда видите, что покупаете.'} Вещи меняют только внешний вид.</p>`);
  },
  /* Просмотр вещи на живом теннисисте */
  feetKind() { const k = this.cur === 'item' ? String(this.itV).split(':')[0] : this.cur === 'locker' ? this.lkKind : ''; return k === 'shoes' || k === 'socks'; },
  item(v) {
    if (v) this.itV = v; const [k, n, back] = this.itV.split(':'), i = +n, q = Meta.list(k)[i], own = Meta.has(k, i), on = Meta.cur(k) === i, c = save.coins, dflt = !(q.price || q.src || q.gold), flat = k === 'banners' || k === 'frames' || k === 'balls';
    this.show('item', head('', back || 'shop', coin(c)) + `<div class="panel pickpanel itp" style="--rc:${RAR[q.r][1]}"><p class="lbl">${KIND[k]}</p><h3>${esc(q.n)}</h3>${rarTag(q.r)}<div class="itpic k-${k}">${k === 'frames' ? `<span class="pf pf${q.d || 0} huge" style="--fc:${q.c}">${face(charById(save.me.char), 'huge')}</span>` : ICON[k](q)}</div>${own ? '' : `<p>${q.price ? 'Меняет только внешний вид.' : `Как получить: ${srcText(q)}.`}</p>`}${on ? `<p><b>Сейчас ${k === 'emotes' || k === 'entries' || k === 'auras' || k === 'fx' ? 'выбрано' : 'надето'}.</b></p>${dflt || k === 'kits' || k === 'rackets' || k === 'balls' ? '' : btn('unwear', 'СНЯТЬ', 'wide', k)}` : own ? btn('iwear', k === 'emotes' || k === 'entries' || k === 'auras' || k === 'fx' || flat ? 'ВЫБРАТЬ' : 'НАДЕТЬ', 'main wide', k + ':' + i) : q.price ? `<button class="btn main wide" data-act="ibuy" data-arg="${k}:${i}" ${c < q.price ? 'disabled' : ''}>${c < q.price ? `Не хватает ${q.price - c}` : `КУПИТЬ ${coin(q.price)}`}</button>` : ''}</div>`, 'scr-pick'); this.pv(k, i);
  },
  pv(k, i) { const m = App.me(), g = Object.assign({}, m.gear), s = Meta.SLOT[k], q = Meta.list(k)[i]; let kit = m.kit, rk = m.racket, bd = m.band; if (k === 'kits' || k === 'tops') kit = i; else if (k === 'shorts') { Object.assign(KITS[15], { shirt: KITS[save.me.kit].shirt, acc: KITS[save.me.kit].acc, shorts: q.shorts }); kit = 15; } else if (k === 'rackets') rk = i; else if (k === 'bands') bd = i; else if (g[s] !== undefined) g[s] = i; App.setPreview(m.ch, kit, rk, bd, g); App.preview(true); App.pv = { k, q, t: 0 }; },
  /* --- раздевалка --- */
  locker(tab) {
    Prog.roll(); App.demo(); if (tab) this.lkTab = tab; const G = GROUPS.find(g => g[0] === this.lkTab) || GROUPS[1]; this.lkTab = G[0]; if (!G[2].includes(this.lkKind)) this.lkKind = G[2][0]; const k = this.lkKind, L = Meta.list(k), own = L.map((q, i) => i).filter(i => Meta.has(k, i)).sort((a, b) => L[b].r - L[a].r || a - b), cur = Meta.cur(k), q = L[cur] || L[0], C = Meta.collection(), can = !['kits', 'tops', 'shorts', 'rackets', 'balls'].includes(k) && cur > 0, m = App.me();
    this.show('locker', head('Раздевалка', 'menu', btn('go', save.mine ? 'Изменить внешность' : 'Создать своего', 'chip', 'creator')) + `<div class="panel pickpanel lk"><div class="lkg">${seg('lktab', GROUPS.map(g => [g[0], g[1]]), G[0])}</div>${G[2].length > 1 ? `<div class="lkk">${seg('lkkind', G[2].map(x => [x, x === 'kits' ? 'Комплект' : KIND[x]]), k)}</div>` : ''}<div class="igrid small">${own.map(i => itemCard(k, i, { act: 'lkwear', arg: k + ':' + i, foot: '' })).join('')}</div><div class="lkf"><p><b>${esc(q.n)}</b>${rarTag(q.r)}</p>${can ? btn('unwear', 'Снять', '', k) : ''}${btn('pickme', 'Теннисист', '', 'locker')}${btn('go', 'Магазин', '', 'shop')}</div><p class="fine">Коллекция: ${C[0]} из ${C[1]} вещей. Новые вещи дают пропуск, события, уровни, достижения и магазин.</p></div>`, 'scr-pick');
    App.setPreview(m.ch, m.kit, m.racket, m.band, m.gear); App.preview(true); if (this.lkPv) { App.pv = { k, q, t: 0 }; this.lkPv = 0; }
  },
  /* --- профиль --- */
  profile() {
    Prog.roll(); App.demo(); const s = save.st, n = save.wins + save.losses, pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '—', ti = (v, t) => `<div class="num"><b>${v}</b><span>${t}</span></div>`, tw = TOURS.reduce((a, t) => a + tourWins(t.id), 0) + (s.stl || 0), c = charById(save.me.char), b = Prog.bar(), W = save.world, fc = Object.entries(s.court || {}).sort((x, y) => y[1] - x[1])[0], C = Meta.collection(), best = []; for (const k in Meta.LISTS) for (const i of save.own[k]) best.push({ k, i, r: Meta.LISTS[k][i].r }); best.sort((x, y) => y.r - x.r); const A = ACH.filter(a => save.ach[a.id]);
    const top = save.career.max >= 4 || save.career.tier >= 4 ? 'Карьера пройдена' : s.stl ? `Титулов в туре: ${s.stl}` : tw ? `Турниров выиграно: ${tw}` : save.world.best < 100 ? `Место ${save.world.best} в мире` : save.wins ? 'Первые победы' : 'Всё впереди';
    this.show('profile', head('Профиль', 'menu', coin(save.coins)) + `<section class="phero">${bannerSvg(BANNERS[save.me.banner] || BANNERS[0])}${myFace('huge')}<div><label for="pname">Имя игрока</label><input id="pname" type="text" maxlength="16" autocomplete="off" placeholder="Игрок" value="${esc(save.name)}"><p>${esc(c.name)} · ${c.style} · № ${Rank.me()} в мире</p>${xpBar(b.k)}<small>${b.l >= LV_CAP ? 'Высший уровень' : `${b.v} из ${b.n} XP до ${b.l + 1}-го уровня`}</small></div>${lvBadge(b.l, 'lg')}</section>
      <div class="pair mid pbtn">${btn('go', 'Баннер и рамка', '', 'locker:prof')}${btn('pickme', 'Сменить теннисиста', '', 'profile')}${btn('go', 'Достижения', '', 'achievements')}${btn('go', 'Соперники', '', 'rivals')}</div>
      <div class="qgrid two"><section class="panel"><h3>Матчи</h3><div class="nums">${ti(save.wins, plural(save.wins, 'победа', 'победы', 'побед'))}${ti(save.losses, plural(save.losses, 'поражение', 'поражения', 'поражений'))}${ti(pc(save.wins, n), 'процент побед')}${ti(W.me, 'рейтинг')}${ti(tw, plural(tw, 'турнир выигран', 'турнира выиграно', 'турниров выиграно'))}${ti(s.wsMax || 0, 'побед подряд, рекорд')}</div><p><b>Любимый корт:</b> ${fc ? `${courtById(fc[0]).n}, ${fc[1]} ${plural(fc[1], 'победа', 'победы', 'побед')}` : 'определится после первых побед'}</p><p><b>Лучший результат:</b> ${top}</p></section>
      <section class="panel"><h3>Рекорды</h3><div class="nums">${ti(s.srvMax || '—', 'км/ч, подача')}${ti(save.maxSpeed || '—', 'км/ч, удар')}${ti(save.bestRally || '—', 'ударов в розыгрыше')}${ti(save.aces, plural(save.aces, 'эйс', 'эйса', 'эйсов'))}${ti(s.clean || 0, plural(s.clean || 0, 'чистый удар', 'чистых удара', 'чистых ударов'))}${ti(pc(s.fsIn, s.fsTot), 'первых подач в корте')}</div></section>
      <section class="panel"><h3>Последние матчи</h3>${save.hist.length ? `<ul class="log">${save.hist.slice(0, 8).map(h => `<li class="${h.w ? 'w' : 'l'}"><span>${h.w ? 'Победа' : 'Поражение'}, ${esc(h.o)}<small>${esc(h.g)} · ${courtById(h.c).n}</small></span><b>${esc(h.s)}</b></li>`).join('')}</ul>` : '<p>Здесь появятся ваши следующие матчи: соперник, счёт и корт.</p>'}</section>
      <section class="panel"><h3>Коллекция <em>${C[0]} из ${C[1]}</em></h3>${best.length ? `<div class="igrid small">${best.slice(0, 6).map(x => itemCard(x.k, x.i, { back: 'profile', noOn: 1, foot: '' })).join('')}</div>` : '<p>Пока пусто. Первую вещь даёт второй уровень пропуска.</p>'}<h4>Достижения: ${A.length} из ${ACH.length}</h4><div class="achi">${A.slice(-8).reverse().map(a => `<span title="${a.n}">${ic(a.i)}</span>`).join('') || '<p>Начните с первой победы.</p>'}</div></section></div>`);
  },
  achievements() {
    App.demo(); Meta.check(); const D = ACH.filter(a => save.ach[a.id]).length, F = this.acF || 'all', L = ACH.filter(a => F === 'all' || (F === 'done') === !!save.ach[a.id]).sort((a, b) => { const p = q => { const [x, y] = q.p(); return save.ach[q.id] ? -1 : x / y; }; return p(b) - p(a); });
    this.show('achievements', head('Достижения', 'menu', `<span class="hinfo">${D} из ${ACH.length}</span>` + coin(save.coins)) + `<div class="shoptabs">${seg('acf', [['all', 'Все'], ['open', 'Впереди'], ['done', 'Получены']], F)}</div><ul class="achs a2">${L.map(a => { const [x, y] = a.p(), ok = save.ach[a.id], it = a.it && Meta.LISTS[a.it.k][a.it.i]; return `<li class="${ok ? 'ok' : ''}"><i>${ic(a.i)}</i><div><b>${a.n}</b><span>${a.d}</span>${xpBar(ok ? 1 : x / y)}<small>${ok ? 'Получено' : `${Math.min(x, y)} из ${y}`}${it ? ` · ${KIND[a.it.k].toLowerCase()} «${esc(it.n)}»` : ''}</small></div><em>${coin(a.c)}<small>+${a.x} XP</small></em></li>`; }).join('')}</ul>`);
  },
  /* --- рейтинг --- */
  ranking(tab) {
    Prog.roll(); if (tab && tab !== 'world') this.rkTab = tab; else if (tab) this.rkTab = 'world'; const k = this.rkTab || 'world', tabs = `<div class="shoptabs">${seg('rktab', [['world', 'Мировой рейтинг'], ['season', 'Сезон'], ['hist', 'История']], k)}</div>`, T1 = Rank.table(), me = T1.find(x => x.me), up = T1[me.n - 2], W = save.world;
    const wins = up ? (() => { let r = W.me, i = 0; while (r <= up.r && i < 99) { r += Math.max(1, Math.round(36 * 1.1 * (1 - 1 / (1 + Math.pow(10, (up.r - r) / 400))))); i++; } return i; })() : 0, goal = up ? `<div class="goalb"><p>До ${me.n - 1}-го места</p><b>${wins}</b><span>${plural(wins, 'победа', 'победы', 'побед')} над равным соперником, это ${up.r - W.me + 1} ${plural(up.r - W.me + 1, 'очко', 'очка', 'очков')} рейтинга</span></div>` : '<div class="goalb"><p>Вы первая ракетка мира</p><span>Осталось удержать это место.</span></div>';
    if (k === 'world') { oldUI.ranking.call(this); $('.scr-ranking .top').insertAdjacentHTML('afterend', tabs); $('.rkside .huge').insertAdjacentHTML('afterend', goal); const st = T1.slice(Math.max(0, me.n - 4), me.n - 1).filter(x => !x.me); if (st.length) $('.rkside [data-act=rkjump]').insertAdjacentHTML('beforebegin', `<h4>Кто впереди</h4><ul class="chl">${st.map(x => `<li><span><b>${esc(x.c.name)}</b><small>№ ${x.n}, рейтинг ${x.r}</small></span>${btn('rivplay', 'Вызов', '', x.c.id)}</li>`).join('')}</ul>`); return; }
    App.demo(); let body; if (k === 'season') { const B = Prog.board(Prog.n), m = B.find(x => x.me); body = `<div class="rkbox"><section class="panel rkside"><h3>Сезон «${Prog.theme.n}»</h3><p class="huge">${m.n}</p><p>Ваше место. Очки: ${m.p}. До конца ${Cal.days(Prog.left())}.</p><p class="fine">Таблица местная: соперники компьютерные и набирают очки каждый день.</p>${btn('go', 'О сезоне', 'wide', 's30')}</section><ol class="rk panel">${B.map(x => `<li class="${x.me ? 'me' : ''}"><i class="${medal(x.n)}">${x.n}</i><b>${esc(x.me ? save.name || x.c.name : x.c.name)}${x.me ? ' <u>вы</u>' : ''}</b><span>${x.c.cc}</span><span class="st">${x.c.style}</span><span class="hh"></span><em>${x.p}</em></li>`).join('')}</ol></div>`; }
    else { const h = (W.h || []).slice(-60), lo = Math.min(...h, W.me), hi = Math.max(...h, W.me), sp = Math.max(30, hi - lo), X = i => 50 + i / Math.max(1, h.length - 1) * 730, Y = v => 230 - (v - lo) / sp * 190; body = `<section class="panel hist1"><h3>Рейтинг после каждого матча</h3>${h.length > 1 ? `<svg viewBox="0 0 800 260" role="img" aria-label="Рейтинг от ${h[0]} до ${W.me}"><g font-size="15" fill="#51685f">${[lo, Math.round((lo + hi) / 2), hi].map(v => `<path d="M50 ${Y(v)}H780" stroke="#dbe6e0"/><text x="42" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')}</g><path d="M${h.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L')}" fill="none" stroke="#17543f" stroke-width="4" stroke-linejoin="round"/><circle cx="${X(h.length - 1)}" cy="${Y(h[h.length - 1])}" r="7" fill="#c4532d"/></svg>` : '<p>График появится после двух матчей один на один против компьютера.</p>'}<div class="nums"><div class="num"><b>${W.me}</b><span>сейчас</span></div><div class="num"><b>${W.peak}</b><span>лучший рейтинг</span></div><div class="num"><b>${W.best}</b><span>лучшее место</span></div></div>${goal}</section>`; }
    this.show('ranking', head('Рейтинг', 'menu', `<span class="hinfo">Вы № ${me.n}</span>`) + tabs + body);
  },
  /* --- итоги матча: опыт, монеты, рейтинг, задания --- */
  rwPanel(m) {
    const r = m.rw; if (!r) return ''; const tot = r.x1 - r.x0, k = r.rk, l0 = lvOf(r.x0), tag = r.t1 > r.t0;
    return `<section class="rw"><div class="rwt">${lvBadge(l0, 'lg')}<div><p class="rwx">+<b data-cnt="${tot}">${tot}</b> XP</p>${xpBar(0, 'rwb')}<small class="rwl"></small></div><div class="rwc">${coin(`+<b data-cnt="${r.coins}">${r.coins}</b>`)}</div></div><ul class="rwx1">${r.xp.map(q => `<li class="${q[2] ? 'q' : ''}"><span>${esc(q[0])}</span><b>+${q[1]}</b></li>`).join('')}${r.ach.map(a => `<li class="a"><span>${ic(a.i)}Достижение «${a.n}»</span><b>+${a.x}</b></li>`).join('')}</ul><div class="rwr">${k ? `<p class="${k.d > 0 ? 'up' : 'dn'}"><span>Рейтинг</span><b>${k.d > 0 ? '+' : '−'}${Math.abs(k.d)}</b><small>место ${k.now}${k.now !== k.was ? `, было ${k.was}` : ''}</small></p>` : ''}<p class="${tag ? 'up' : ''}"><span>Пропуск</span><b>${r.t1}</b><small>${tag ? `новых уровней: ${r.t1 - r.t0}` : r.t1 >= PASS_N ? 'пройден' : `ещё ${PASS_XP - r.px1 % PASS_XP} XP`}</small></p>${r.quests.length ? `<p class="up"><span>Задания</span><b>${r.quests.length}</b><small>выполнено</small></p>` : ''}</div></section>`;
  },
  rwAnim(m) {
    const r = m.rw, P = $('.rw'); if (!r || !P) return; const bar = P.querySelector('.rwb i'), lb = P.querySelector('.lvb b'), tx = P.querySelector('.rwl'), C = [...P.querySelectorAll('[data-cnt]')], set = x => { const l = lvOf(x), n = lvNeed(l), v = l >= LV_CAP ? n : x - LV_SUM[l]; if (lb.textContent !== String(l)) { lb.textContent = l; const q = lb.parentNode; q.classList.remove('up'); void q.offsetWidth; q.classList.add('up'); Snd.ctx && Snd.jingle(true); } bar.style.width = v / n * 100 + '%'; tx.textContent = l >= LV_CAP ? 'Высший уровень' : `${Math.round(v)} из ${n} до ${l + 1}-го уровня`; }; const end = () => { set(r.x1); C.forEach(e => { e.textContent = e.dataset.cnt; }); }; set(r.x0); lb.parentNode.classList.remove('up');
    if (calmUI()) return end(); C.forEach(e => { e.textContent = '0'; }); const t0 = performance.now(), f = t => { if (!P.isConnected) return; const k = clamp((t - t0 - 350) / 1500), e = 1 - Math.pow(1 - k, 3); set(lerp(r.x0, r.x1, e)); C.forEach(q => { q.textContent = Math.round(q.dataset.cnt * e); }); k < 1 ? requestAnimationFrame(f) : end(); }; requestAnimationFrame(f);
  },
  results(m, news) { oldUI.results.call(this, m, news); this.rwAnim(m); },
  trainResults(m, v, rec) { oldUI.train.call(this, m, v, rec); const e = $('.res .pair'); if (e && m.rw) { e.insertAdjacentHTML('beforebegin', this.rwPanel(m)); this.rwAnim(m); } },
  /* --- экран полученных наград --- */
  reward() {
    const e = $('#reward'); if (!e.hidden || !this.cur) return; // не во время игры: награда дождётся меню
    const q = Prog.queue.shift(); if (!q) return; const it = q.items || [], w = it.find(x => x.k && !x.dup); e.innerHTML = `<div class="rwo ${q.lv ? 'lv' : ''}">${q.lv ? lvBadge(q.lv, 'xl') : ''}<h2>${esc(q.h)}</h2><p>${esc(q.s || '')}</p>${it.length ? `<div class="rwg">${it.slice(0, 12).map((x, i) => `<div style="--d:${i * .09 + .2}s">${rwCard(x)}</div>`).join('')}</div>${it.length > 12 ? `<p>и ещё ${it.length - 12}, всё лежит в раздевалке</p>` : ''}` : ''}<div class="pair">${btn('rwok', Prog.queue.length ? 'ДАЛЬШЕ' : it.length ? 'ЗАБРАТЬ' : 'ПОНЯТНО', 'main')}${w && !['balls'].includes(w.k) ? btn('rwwear', 'Надеть сразу', '', w.k + ':' + w.i) : ''}</div></div>`; e.hidden = false; Snd.ctx && Snd.jingle(true); const b = e.querySelector('.btn.main'); b && b.focus({ preventScroll: true });
  },
  rewardOff() { const e = $('#reward'); e.hidden = true; e.innerHTML = ''; if (Prog.queue.length) setTimeout(() => this.reward(), 160); else if (this.cur === 'menu') this.keep(() => this.menu()); },
  settings(a) {
    oldUI.settings.call(this, a); const S = $('.sets'); if (!S) return; const p = this.pkOpen; S.insertAdjacentHTML('beforeend', `<section class="panel"><h3>Копия прогресса</h3><p>Прогресс хранится в этом браузере, рядом лежит запасная копия. Чтобы перенести его на другое устройство, скопируйте строку и вставьте её там.</p>${p ? `<textarea id="pktx" rows="4" spellcheck="false" aria-label="Строка с прогрессом">${p === 'out' ? Store.pack() : ''}</textarea>${this.pkMsg ? `<p><b>${this.pkMsg}</b></p>` : ''}<div class="pair">${p === 'out' ? btn('pkcopy', 'Скопировать', 'main') : btn('pkload', 'Загрузить', 'main')}${btn('pkoff', 'Закрыть', 'ghost')}</div>` : `<div class="pair">${btn('pkout', 'Получить строку', 'ghost')}${btn('pkin', 'Вставить строку', 'ghost')}</div>`}</section>`);
  }
});
const hubOn = UI.on; UI.on = function (a, v) {
  switch (a) {
    case 'none': return; case 'rwok': return this.rewardOff(); case 'rwwear': Meta.wear(v); return this.rewardOff();
    case 'go': if (v && v.startsWith('locker:')) return this.locker(v.slice(7)); if (v === 'shop') this.shopTab = this.shopTab || 'top'; break;
    case 'back': if (v === 'item') return this.item(); break;
    case 'item': return this.item(v); case 'ibuy': { const [k, i] = v.split(':'); if (Meta.buy(v)) { Buddy.do('fist', 2); Buddy.say('kit', '', true); this.keep(() => this.item()); } return; } case 'iwear': Meta.wear(v); return this.item(); case 'unwear': Meta.wear(v + ':0'); return this.cur === 'locker' ? this.locker() : this.item();
    case 'lktab': return this.locker(v); case 'lkkind': this.lkKind = v; return this.locker(); case 'lkwear': Meta.wear(v); this.lkPv = 1; { const t = $('.lk .igrid').scrollTop; this.locker(); $('.lk .igrid').scrollTop = t; } return;
    case 'claim': { const [t, l] = v.split(':'), T0 = $('.ptrack'), g = Prog.claim(t, +l); if (!g) return; this.pScroll = T0 ? T0.scrollLeft : 0; if (g.k) Prog.queue.push({ h: 'Награда пропуска', s: `Уровень ${l}`, items: [g] }); else Snd.jingle(true); return this.keep(() => this.pass()); } case 'claimall': { const it = Prog.claimAll(); this.pScroll = $('.ptrack') ? $('.ptrack').scrollLeft : 0; if (it.length) Prog.queue.push({ h: 'Награды пропуска', s: 'Всё открытое забрано', items: it }); return this.pass(); }
    case 'ev': return this.event(v); case 'evplay': return Events.play(v); case 'acf': this.acF = v; return this.achievements(); case 'rktab': return this.ranking(v);
    case 'pkout': this.pkOpen = 'out'; this.pkMsg = ''; return this.settings(); case 'pkin': this.pkOpen = 'in'; this.pkMsg = ''; return this.settings(); case 'pkoff': this.pkOpen = 0; return this.settings(); case 'pkcopy': { const t = $('#pktx'); t.select(); try { navigator.clipboard ? navigator.clipboard.writeText(t.value).catch(() => document.execCommand('copy')) : document.execCommand('copy'); } catch (e) { } this.pkMsg = 'Строка выделена и скопирована.'; $('#pktx').insertAdjacentHTML('afterend', `<p><b>${this.pkMsg}</b></p>`); return; }
    case 'pkload': { const s = Store.unpack($('#pktx').value); if (!s) { this.pkMsg = 'Строка повреждена или скопирована не целиком. Текущий прогресс не изменён.'; return this.settings(); } Store.copy(); const set = save.set; save = s; save.set = set; if (!save.riv) save.riv = {}; syncMine(); Rank.init(); Prog.queue = []; Prog.init(); persist(); this.pkOpen = 0; return this.profile(); }
    case 'kit': if (this.ctx.who === save.me) save.me.bot = -1; break; case 'mksave': save.me.bot = -1; break;
  } return hubOn.call(this, a, v);
};
/* Турнир сезона: победа приносит награду сезона */
const endBase = App.end; App.end = function (m) { if (m.o.tag === 'tour' && save.tour && save.tour.id === 's30' && save.tour.round === 2 && m.score.winner === 0 && !Prog.s.cup) m.cupWon = 1; return endBase.call(this, m); };
/* Выход из раздевалки: своя походка и эффект перед матчем */
const setupBase = App.setup; App.setup = function (o) { setupBase.call(this, o); if (o.mode === 'match' && !o.show && !o.net && !o.two && !o.spec && !o.again && o.players.length === 2 && !this.noIntro && save.set.intro !== 'off' && o.players[0].gear && (o.players[0].gear.entry || o.players[0].gear.aura)) o.show = { kind: 'mine', title: o.title || 'Матч', sub: '' }; };
/* ============================ 19. АКАДЕМИЯ ТЕННИСА ============================ */
/* Девять упражнений. За каждую попытку от 0 до 10 баллов, итог — процент от возможного; звёзды за 45, 65 и 85 процентов.
   Мяч летит по той же физике, что и в матче, поэтому навык переносится в игру. zone — что подсветить на схеме корта */
const AC_ST = [45, 65, 85];
const DRILLS = [
  { id: 'serve', n: 'Подача', mode: 'serve', max: 10, goal: 'Попадите 10 подачами в мишени квадрата', d: 'Подача начинает каждое второе очко, и здесь соперник вам не мешает. Первое нажатие подбрасывает мяч, второе бьёт.', tips: ['Бейте, когда шкала в зелёной зоне: мяч в верхней точке.', 'Жёлтая мишень у центра, красная у боковой линии.', 'Через раз подаёте с другой стороны.'], rule: 'В квадрат 5 баллов, в мишень 8, в яблочко 10', zone: 'box', key: 'serve' },
  { id: 'top', n: 'Топспин', mode: 'machine', max: 10, shot: 'top', goal: 'Отправьте 10 топспинов глубоко за линию подачи', d: 'Мяч крутится вперёд, поэтому проходит высоко над сеткой, а потом ныряет в корт. Самый надёжный удар с задней линии.', tips: ['Дайте мячу отскочить и подойдите заранее.', 'Удерживайте кнопку: чем дольше замах, тем сильнее вращение.', 'Цельтесь в заднюю треть корта.'], rule: 'За линию подачи 7 баллов, в последние 3,5 метра 10', zone: 'deep' },
  { id: 'slice', n: 'Резаный удар', mode: 'machine', max: 10, shot: 'slice', goal: 'Проведите 10 резаных низко над сеткой', d: 'Мяч крутится назад, летит медленно и почти не отскакивает. Сопернику приходится бить снизу.', tips: ['Не цельтесь слишком близко к сетке, иначе выйдет укороченный.', 'Долгий замах не нужен.', 'Хорош, когда вы не успеваете к мячу.'], rule: 'За линию подачи 6 баллов, если низко над сеткой, ещё 4', zone: 'deep' },
  { id: 'lob', n: 'Свеча', mode: 'machine', max: 8, shot: 'lob', wall: 1, goal: 'Перебросьте щиты у сетки 8 раз', d: 'Высокий мяч за спину сопернику, который вышел к сетке. У сетки стоят щиты: они перехватят всё, что летит низко.', tips: ['Свеча сама уходит глубоко, выберите только сторону.', 'Перед ударом остановитесь: на бегу мяч уходит в аут.'], rule: 'За щиты 5 баллов, глубоко 8, у задней линии 10', zone: 'back' },
  { id: 'drop', n: 'Укороченный удар', mode: 'machine', max: 10, shot: 'drop', goal: 'Положите 10 мячей сразу за сеткой', d: 'Мягкий мяч падает у самой сетки. Работает, когда соперник стоит далеко сзади.', tips: ['Чем ближе вы к корту, тем легче попасть.', 'Не бейте на бегу и не замахивайтесь долго.'], rule: 'До 3,2 метра от сетки 10 баллов, до 4,6 метра 7, в квадрате 4', zone: 'near' },
  { id: 'aim', n: 'Точность', mode: 'machine', max: 12, goal: 'Поразите 12 мишеней, каждая следующая меньше', d: 'Тренажёр бросает мяч, а вы отправляете его в круг. Удар любой.', tips: ['На компьютере наведите мышь на мишень.', 'На телефоне держите джойстик в сторону мишени в момент удара.', 'Слабый удар точнее сильного.'], rule: 'В мишень 8 баллов, в яблочко 10, рядом до 4', zone: 'spot' },
  { id: 'move', n: 'Передвижение', mode: 'move', max: 14, goal: 'Соберите 14 колец как можно быстрее', d: 'Без мяча. На корте загорается кольцо: добегите до него и сразу ищите следующее. Последние кольца возвращают в центр, как в настоящем розыгрыше.', tips: ['Бег расходует силы, берегите его для дальних колец.', 'Меняйте направление заранее: теннисист тормозит не сразу.'], rule: 'Баллы за время до каждого кольца', zone: 'own', key: 'run' },
  { id: 'react', n: 'Реакция', mode: 'machine', max: 10, goal: 'Верните 10 быстрых мячей', d: 'Пауза перед мячом каждый раз разная, сторона случайная, а мяч летит быстро. Игра измеряет, через сколько вы начали двигаться.', tips: ['Смотрите на мяч, а не на своего игрока.', 'Вернитесь в центр сразу после удара.'], rule: 'Мяч в корте 5 баллов, быстрое начало движения ещё до 5', zone: 'sides' },
  { id: 'long', n: 'Длинный розыгрыш', mode: 'rally', max: 25, goal: 'Удержите мяч 25 ударов подряд', d: 'Тренер играет с вами и постепенно усложняет. У вас три попытки, засчитывается лучшая.', tips: ['Не рискуйте: топспин в середину корта.', 'Следите за силами, не бегайте без нужды.', 'После удара возвращайтесь к центру.'], rule: 'Результат — самая длинная серия', zone: 'mid' }
];
const drillOf = id => DRILLS.find(d => d.id === id) || GYM.find(d => d.id === id) || DRILLS[0];
const AC_RANK = [[0, 'Новичок'], [4, 'Ученик'], [9, 'Игрок академии'], [15, 'Мастер ударов'], [21, 'Инструктор'], [27, 'Гордость академии']];

class Drill extends Match {
  get D() { return drillOf(this.o.drill); }
  constructor(w, o) {
    super(w, o); this.lg = []; if (this.D.wall) { // щиты у сетки
      const g = this.wall = new T.Group(), M = new T.MeshStandardMaterial({ color: 0x1b63d6, roughness: .6 }), M2 = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .6 }); for (const x of [-3, 0, 3]) { const a = new T.Mesh(new T.BoxGeometry(1.5, 2.3, .08), M), b = new T.Mesh(new T.BoxGeometry(1.1, .12, .1), M2); a.position.set(x, 1.2, -2.6); b.position.set(x, 1.9, -2.58); a.castShadow = true; g.add(a, b); } w.dyn.add(g);
    } this.hud();
  }
  dispose() { if (this.zn) { this.zn.geometry.dispose(); this.zn.material.dispose(); if (this.zn.parent) this.zn.parent.remove(this.zn); this.zn = null; } if (this.wall) { this.wall.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.w.dyn.remove(this.wall); this.wall = null; } super.dispose(); }
  spot(p) { return this.mode === 'move' ? { x: 0, z: COURT.L - 1.5 } : super.spot(p); }
  get pct() { return this.D.id === 'long' ? Math.round(Math.min(1, this.tr.best / this.D.max) * 100) : Math.round((this.lg || []).reduce((a, q) => a + q.p, 0) / (this.D.max * 10) * 100); }
  newTargets() {
    const D = this.D, L = []; if (this.mode === 'serve') return super.newTargets(); if (D.id === 'aim') { const r = lerp(1.15, .65, clamp((this.tr ? this.tr.n : 0) / (D.max - 1))); L.push({ x: rnd(-3.4, 3.4), z: -rnd(5.8, 10.2), r, c: 0xdcf047 }); } this.w.setTargets(L); this.zone();
  }
  /* Полупрозрачная зона, куда нужно попасть */
  zone() {
    const D = this.D, z = { deep: [-(COURT.L + COURT.S) / 2, COURT.L - COURT.S], back: [-(COURT.L + 7.2) / 2, COURT.L - 7.2], near: [-2.3, 4.6] }[D.zone]; if (this.zn || !z || this.mode === 'serve') return; const m = this.zn = new T.Mesh(new T.PlaneGeometry(COURT.D * 2, z[1]), new T.MeshBasicMaterial({ color: 0xdcf047, transparent: true, opacity: .20, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.x = -Math.PI / 2; m.position.set(0, .011, z[0]); this.w.env.add(m);
  }
  ready() { if (this.mode === 'move') { this.pl.forEach(p => { p.a.sw.mode = 'idle'; p.arm = null; }); this.ball.hidden = true; this.set('move'); this.nextRing(); UI.note('Бегите!', 'Кольцо на вашей половине', 'good'); return; } super.ready(); this.gap = this.D.id === 'react' ? rnd(.7, 2.4) : .9; this.tip(); }
  tip() { const D = this.D; if (!D.shot || this.tr.n > 2) return; const e = $('#hint'), k = save.set.keys; e.hidden = false; e.innerHTML = Input.touchOn && !this.swipeMode ? `Бейте кнопкой «${{ top: 'ТОПСПИН', slice: 'РЕЗ', lob: 'СВЕЧА', drop: 'УКОР' }[D.shot]}»` : this.swipeMode ? { top: 'Плавный взмах к сетке', slice: 'Взмах вниз', lob: 'Длинный медленный взмах', drop: 'Очень короткий взмах' }[D.shot] : `Бейте клавишей <kbd>${keyLabel(k[D.shot])}</kbd>`; }
  feed() {
    const D = this.D; if (this.mode !== 'machine') return super.feed(); if (this.stT < (this.gap || .9)) return; const b = this.ball, n = this.tr.n / D.max; b.hidden = false; b.held = false; b.cut = true; b.roll = false; this.serveLive = false; this.rally = 0; b.x = rnd(-.5, .5); b.y = 1.1; b.z = -COURT.L + .3; this.ht = null; this.rt = 0; this.p0 = [this.pl[0].x, this.pl[0].z];
    const o = D.id === 'react' ? { speed: rnd(24, 28 + n * 4), top: rnd(140, 240), margin: .3 } : { speed: rnd(17.5, 19.5), top: rnd(90, 170), margin: .5 }, tx = D.id === 'react' ? (rnd() < .5 ? -1 : 1) * rnd(2.3, 3.5 + n * .4) : D.id === 'drop' ? rnd(-1.4, 1.4) : rnd(-1.8, 1.8), tz = D.id === 'drop' ? rnd(5.6, 6.8) : rnd(7.6, 9.4); this.launch({ ch: 0, idx: 1, stats: { max: 0 } }, solveShot(b, tx, tz, o), o, { az: 0, th: 0, v: 1 }); Snd.hit(.4); this.set('rally');
  }
  strike(p, ...a) { super.strike(p, ...a); if (p.idx === 0) this.ht = { type: this.ball.type, y: 0, top: this.ball.y, q: this.ball.q }; }
  physics(h) {
    const b = this.ball, oz = b.z; super.physics(h); const q = this.ht; if (!q || b.last !== 0) return; q.top = Math.max(q.top, b.y); if (oz > 0 && b.z <= 0) q.y = b.y; if (this.wall && this.state === 'rally' && oz > -2.6 && b.z <= -2.6 && b.y < 2.36 && [-3, 0, 3].some(x => Math.abs(b.x - x) < .78)) { b.z = -2.5; b.vz *= -.3; b.vx *= .5; Snd.bounce(.8); this.give(0, 'Щит перехватил', 'Нужно выше', 'low'); }
  }
  /* Итог одной попытки: баллы и причина, из причин складывается совет тренера */
  give(p, h, s, why) { if (this.state !== 'rally') return; this.lg.push({ p, why }); this.tr.pts = this.lg.reduce((a, q) => a + q.p, 0); this.set('point'); this.trainDone = true; $('#hint').hidden = true; if (p > 6) { Snd.applause(p > 9 ? .8 : .35); this.w.cheer(p > 9 ? .8 : .3); } UI.note(h, `${p} из 10${s ? ' · ' + s : ''}`, p > 6 ? 'good' : p ? '' : 'bad'); UI.hud(this); }
  trainEnd(ok, a, s) { if (this.mode === 'rally') return super.trainEnd(ok, a, s); if (a === 'Аут') this.call('out2'); else if (a === 'Сетка' || a === 'Задел сетку') this.call('net'); this.give(0, a, '', a === 'Аут' ? 'out' : a === 'Мяч упущен' ? 'miss' : 'net'); }
  trainBounce(h, far) {
    const D = this.D, b = this.ball, q = this.ht; if (this.mode === 'rally') return super.trainBounce(h, far); if (h !== 0) { if (b.bounces > 1) this.trainEnd(false, 'Мяч упущен'); return; } if (b.bounces > 1) return; const z = Math.abs(b.z), sg = -this.sgn, ok = this.mode === 'serve' ? far && b.x * sg > -R && Math.abs(b.x) <= COURT.W + R && z <= COURT.S + R : far && Math.abs(b.x) <= COURT.D + R && z <= COURT.L + R;
    if (this.mode === 'serve' && this.netLet && ok) { this.set('point'); this.trainDone = false; UI.note('Сетка — переподача', 'Попытка не засчитана', ''); this.call('net'); return; } if (!ok) return this.trainEnd(false, b.net && !far ? 'Сетка' : 'Аут'); let hit = 0, near = 9; for (const g of this.w.targets) { const d = Math.hypot(b.x - g.x, b.z - g.z); near = Math.min(near, d - g.r); if (d < g.r + .06) { hit = Math.max(hit, d < g.r * .5 ? 2 : 1); g.m.scale.setScalar(1.35); } }
    if (this.mode === 'serve') { this.tr.fast = Math.max(this.tr.fast || 0, b.kmh); return this.give(hit === 2 ? 10 : hit ? 8 : 5, hit === 2 ? 'В яблочко!' : hit ? 'В мишень!' : 'В квадрате', b.kmh + ' км/ч', hit ? '' : 'wide'); }
    if (D.shot && q && q.type !== D.shot) return this.give(0, q.type === 'volley' || q.type === 'smash' ? 'Дайте мячу отскочить' : `Это ${SHOT_NAMES[q.type].toLowerCase()}`, `нужен ${SHOT_NAMES[D.shot].toLowerCase().replace('свеча', 'удар «свеча»')}`, q.type === 'volley' || q.type === 'smash' ? 'early' : 'type'); const m1 = z.toFixed(1).replace('.', ',') + ' м от сетки';
    switch (D.id) {
      case 'top': { const p = z > 8.4 ? 10 : z > COURT.S ? 7 : 3; return this.give(p, p === 10 ? 'Глубоко!' : p === 7 ? 'Хорошо' : 'Коротко', m1, p < 7 ? 'short' : ''); }
      case 'slice': { const lo = q && q.y < 1.75, p = z > COURT.S ? lo ? 10 : 6 : lo ? 5 : 3; return this.give(p, p === 10 ? 'Низко и глубоко!' : lo ? 'Коротковато' : 'Высоко над сеткой', m1, p === 10 ? '' : lo ? 'short' : 'high'); }
      case 'lob': { const p = z > 9.6 ? 10 : z > 7.6 ? 8 : 5; return this.give(p, p === 10 ? 'За спину!' : p === 8 ? 'Глубоко' : 'Перебросили', m1, p < 8 ? 'short' : ''); }
      case 'drop': { const p = z < 3.2 ? 10 : z < 4.6 ? 7 : z < COURT.S ? 4 : 1; return this.give(p, p === 10 ? 'Идеально коротко!' : p === 7 ? 'Хорошо' : 'Длинно', m1, p < 7 ? 'long' : ''); }
      case 'aim': return this.give(hit === 2 ? 10 : hit ? 8 : near < .6 ? 4 : near < 1.6 ? 2 : 1, hit === 2 ? 'В яблочко!' : hit ? 'В мишень!' : near < .6 ? 'Совсем рядом' : 'Мимо', hit ? '' : `мимо на ${Math.max(.1, near).toFixed(1).replace('.', ',')} м`, hit ? '' : 'wide');
      default: { const t = this.rt || 1, e = t < .32 ? 5 : t < .45 ? 4 : t < .6 ? 3 : t < .8 ? 2 : 0; (this.rs = this.rs || []).push(t); return this.give(5 + e, e > 3 ? 'Молния!' : 'Вернули', `реакция ${t.toFixed(2).replace('.', ',')} с`, e < 3 ? 'slow' : ''); }
    }
  }
  nextRing() {
    const n = this.lg.length, p = this.pl[0]; if (n >= this.D.max) return; let x, z; if (n % 3 === 2) { x = rnd(-.4, .4); z = COURT.L + .3; } else do { x = rnd(-4.6, 4.6); z = rnd(2.2, COURT.L + 2.4); } while (Math.hypot(x - p.x, z - p.z) < 3.4); this.rg = { x, z, t: this.t, d: Math.hypot(x - p.x, z - p.z) }; this.w.setTargets([{ x, z, r: .62, c: 0xe0533a }]);
  }
  update(dt) {
    super.update(dt); if (this.paused || this.dead) return; const p = this.pl[0]; if (this.D.id === 'react' && this.state === 'rally' && !this.rt && this.ball.last !== 0 && (Math.hypot(p.inp.x, p.inp.z) > .15 || p.goal || p.arm)) this.rt = Math.max(.12, this.t - this.ball.hitT);
    if (this.state === 'move' && this.rg) { const g = this.rg, t = this.t - g.t; if (Math.hypot(p.x - g.x, p.z - g.z) < .62) { const par = .30 + g.d / (p.spd * 1.12), k = t / par, s = k < 1.12 ? 10 : k < 1.3 ? 8 : k < 1.55 ? 6 : k < 2 ? 4 : 2; this.lg.push({ p: s, why: s < 6 ? 'slow' : '' }); this.tr.n = this.lg.length; this.tr.pts += s; Snd.click(); this.w.ring(g.x, .02, g.z, 1.4, .3, 0xdcf047, .8); UI.shot(`${t.toFixed(2).replace('.', ',')} с`, s === 10 ? 'отлично!' : ''); UI.hud(this); this.ms = (this.ms || 0) + t; if (this.lg.length >= this.D.max) { this.w.setTargets([]); this.finish(); } else this.nextRing(); } else if (t > 12) { this.lg.push({ p: 0, why: 'slow' }); this.tr.n = this.lg.length; this.lg.length >= this.D.max ? this.finish() : this.nextRing(); } }
  }
  trainNext() { if (this.D.id === 'long' && this.tr.best >= this.D.max) return this.finish(); super.trainNext(); if (this.D.id === 'aim' && this.state === 'walk') this.newTargets(); }
}
/* Длинный розыгрыш заканчивается, как только цель достигнута */
const strikeB = Drill.prototype.strike; Drill.prototype.strike = function (p, ...a) { strikeB.call(this, p, ...a); if (this.D.id === 'long' && this.tr.best >= this.D.max && !this.ended) { UI.note('Цель выполнена!', `${this.D.max} ударов подряд`, 'good'); this.finish(); } };

const Acad = {
  get(id) { return save.acad[id] || { b: 0, s: 0, n: 0 }; }, stars() { return DRILLS.reduce((a, d) => a + this.get(d.id).s, 0); }, rank() { const n = this.stars(); return AC_RANK.filter(r => n >= r[0]).pop()[1]; },
  play(id) { const D = drillOf(id); App.play({ mode: D.mode, drill: D.id, tag: 'drill', trainMax: D.max, title: D.n, court: 'hard', tod: 'day', wx: 'sun', level: .4, players: [App.me(), App.foe(charById('sofia'))], onEnd: m => this.done(m) }); },
  done(m) {
    const D = m.D, v = m.pct, s = AC_ST.filter(x => v >= x).length, q = save.acad[D.id] = Object.assign({ b: 0, s: 0, n: 0 }, save.acad[D.id]), was = q.s, rec = v > q.b, neu = Math.max(0, s - was); q.b = Math.max(q.b, v); q.s = Math.max(q.s, s); q.n++; m.cn = Math.round(v * .15) + neu * 25; save.coins += m.cn; m.xpL = [[`Упражнение «${D.n}»`, 15 + Math.round(v * .45)]]; if (neu) m.xpL.push([`Новые звёзды: ${neu}`, neu * 60, 1]); if (D.id === 'long' && m.tr.best > save.records.rally) save.records.rally = m.tr.best; save.st.drills = (save.st.drills || 0) + 1;
    Prog.train(m, 0); Meta.check(); persist(); Snd.jingle(s > 0); App.menuMusic(); UI.drillEnd(m, { v, s, was, rec });
  },
  /* Совет: самая частая причина потери баллов */
  advice(m, v) {
    const c = {}; m.lg.forEach(q => { if (q.why) c[q.why] = (c[q.why] || 0) + 1; }); const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0], D = m.D; if (D.id === 'long') return v >= 100 ? 'Цель выполнена. Попробуйте удержать серию без автобега.' : 'Чаще всего серию рвут удары на бегу. Возвращайтесь к центру сразу после удара и бейте топспином.'; if (v >= 95) return 'Почти безупречно. Можно переходить к следующему упражнению.'; if (!k) return 'Вы попадаете стабильно. Чтобы набрать больше, цельтесь точнее в зону.'; if (D.id === 'serve' && k === 'wide') return 'Подача надёжная. Теперь отводите прицел от середины квадрата к мишеням.'; if (D.id === 'react' && k === 'slow') return 'Начинайте двигаться, как только мяч вылетел. Смотрите на тренажёр, а не на своего игрока.';
    return { out: 'Чаще всего мяч уходил в аут. Замахивайтесь короче и цельтесь на метр внутрь корта.', net: 'Чаще всего мяч попадал в сетку. Подходите ближе и не бейте на бегу: мячу не хватает высоты.', miss: 'Мячи пролетали мимо. Ориентируйтесь на белое кольцо и нажимайте удар заранее, а не в последний миг.', short: 'Мяч падал коротко. Держите кнопку удара дольше и цельтесь глубже.', long: 'Мяч улетал далеко от сетки. Подойдите ближе и нажмите коротко.', high: 'Мяч шёл высоко над сеткой. Резаный лучше выходит, когда вы уже стоите на месте.', wide: 'Направление почти верное. Остановитесь перед ударом: в движении точность падает.', slow: 'Начинайте движение раньше. Смотрите на корт впереди, а не на своего игрока.', low: 'Щиты перехватывают низкие мячи. Бейте именно свечой.', type: 'Проверьте кнопку: засчитывается только нужный удар.', early: 'Не торопитесь: дайте мячу отскочить от корта.' }[k];
  }
};
const starRow = (n, c = '') => `<span class="stars ${c}" role="img" aria-label="Звёзд: ${n} из 3">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2.500l2.900 6.300 6.800.8-5 4.700 1.300 6.800L12 17.700 6 21.100l1.300-6.800-5-4.700 6.800-.8z"/></svg>`).join('')}</span>`;
/* Схема корта сверху: зелёным — куда попасть, кружок — где стоите вы */
const drillMap = D => {
  const Z = { deep: '<rect x="20" y="12" width="110" height="54" class="z"/>', back: '<rect x="20" y="12" width="110" height="46" class="z"/>', near: '<rect x="20" y="74" width="110" height="46" class="z"/>', box: '<rect x="75" y="66" width="41" height="54" class="z"/><circle cx="82" cy="74" r="6" class="t"/><circle cx="108" cy="77" r="7" class="t2"/>', spot: '<circle cx="104" cy="38" r="10" class="t"/><circle cx="44" cy="52" r="7" class="t"/><circle cx="66" cy="28" r="5" class="t2"/>', own: '<circle cx="36" cy="160" r="8" class="t"/><circle cx="112" cy="196" r="8" class="t"/><circle cx="75" cy="226" r="8" class="t2"/><path d="M75 222L38 164M40 160L106 192M106 200L80 222" class="p"/>', sides: '<path d="M75 16L34 196M75 16L116 196" class="p"/><circle cx="34" cy="196" r="6" class="t2"/><circle cx="116" cy="196" r="6" class="t2"/>', mid: '<ellipse cx="75" cy="42" rx="36" ry="20" class="z"/><path d="M75 222C40 150 40 90 72 44" class="p"/>' }[D.zone];
  return `<svg class="dmap" viewBox="0 0 150 244" aria-hidden="true"><rect width="150" height="244" rx="5" fill="#3f8a68"/><rect x="20" y="12" width="110" height="216" fill="#2a64b0"/>${Z}<g fill="none" stroke="#fff" stroke-width="1.800"><rect x="20" y="12" width="110" height="216"/><path d="M34 12v216M116 12v216M34 66h82M34 174h82M75 66v108"/></g><path d="M12 120h126" stroke="#fff" stroke-width="4"/>${D.wall ? '<path d="M38 98h16M67 98h16M96 98h16" stroke="#ffb03a" stroke-width="6"/>' : ''}<circle cx="${D.zone === 'box' ? 66 : 75}" cy="${D.id === 'drop' ? 186 : 230}" r="7" fill="#fff" stroke="#0c211a" stroke-width="2"/></svg>`;
};
const freeTrain = UI.training;
Object.assign(UI, {
  training() {
    App.demo(); freeTrain.call(this); const old = $('.scr-training .cards').innerHTML, n = Acad.stars(), nx = DRILLS.find(d => !Acad.get(d.id).s) || DRILLS.find(d => Acad.get(d.id).s < 3) || DRILLS[0];
    this.show('training', head('Тренировка', 'menu', btn('pickme', 'Теннисист: ' + esc(charById(save.me.char).short), 'chip', 'training')) + `<section class="achead"><div><p>${Acad.rank()}</p><h3>${n} из ${DRILLS.length * 3}</h3><span>звёзд собрано. ${n === 27 ? 'Все упражнения пройдены на отлично.' : `Дальше: ${nx.n.toLowerCase()}.`}</span>${xpBar(n / 27)}</div>${btn('drill', n ? 'ПРОДОЛЖИТЬ' : 'НАЧАТЬ ОБУЧЕНИЕ', 'main', nx.id)}</section><ol class="drills">${DRILLS.map((d, i) => { const q = Acad.get(d.id); return `<li><button data-act="drill" data-arg="${d.id}">${drillMap(d)}<span><em>${i + 1}</em><b>${d.n}</b><small>${d.goal}</small>${starRow(q.s)}<i>${q.n ? `Лучший результат ${q.b}%` : 'Ещё не пройдено'}</i></span></button></li>`; }).join('')}</ol><h3 class="sech">Свободная тренировка <small>без звёзд, на рекорд</small></h3><div class="cards three free">${old}</div>`);
  },
  drill(id) {
    if (id) this.drId = id; const D = drillOf(this.drId), q = Acad.get(D.id), i = DRILLS.indexOf(D); App.demo(); this.show('drill', head(D.n, 'training', `<span class="hinfo">${i + 1} из ${DRILLS.length}</span>`) + `<div class="drill"><div class="panel dm1">${drillMap(D)}</div><div class="panel dt1"><p class="lbl">Цель</p><h3>${D.goal}</h3><p>${D.d}</p><h4>Подсказки тренера</h4><ul class="dotl">${D.tips.map(t => `<li>${t}</li>`).join('')}</ul>${D.shot || D.key ? `<p class="dkey">${Input.touchOn || Input.touchSeen ? `Кнопка на экране: <b>${{ top: 'ТОПСПИН', slice: 'РЕЗ', lob: 'СВЕЧА', drop: 'УКОР', serve: 'УДАР', run: 'БЕГ' }[D.shot || D.key]}</b>` : `Клавиша: <kbd>${keyLabel(save.set.keys[D.key === 'serve' ? 'hit' : D.shot || D.key])}</kbd>`}</p>` : ''}</div>
      <div class="panel ds1"><h3>Оценка</h3><p>${D.rule}.</p><ul class="stl">${AC_ST.map((v, k) => `<li class="${q.s > k ? 'ok' : ''}">${starRow(k + 1)}<b>${D.id === 'long' ? (n => `${n} ${plural(n, 'удар', 'удара', 'ударов')}`)(Math.ceil(D.max * v / 100)) : `${v}%`}</b><span>${q.s > k ? 'получено' : `+60 XP${coin(25)}`}</span></li>`).join('')}</ul><p>${q.n ? `Ваш лучший результат: ${q.b}%. Попыток: ${q.n}.` : 'Опыт и монеты дают за каждую попытку, даже без звёзд.'}</p>${btn('drplay', 'НА КОРТ', 'main wide', D.id)}</div></div>`);
  },
  drillEnd(m, r) {
    const D = m.D, i = DRILLS.indexOf(D), nx = DRILLS[i + 1], word1 = r.s === 3 ? 'Отлично' : r.s === 2 ? 'Хорошо' : r.s === 1 ? 'Зачёт' : 'Пока не вышло', big = D.id === 'long' ? `${m.tr.best} ${plural(m.tr.best, 'удар', 'удара', 'ударов')}` : `${r.v}%`, ex = D.id === 'move' ? `Время: ${m.ms.toFixed(1).replace('.', ',')} с` : D.id === 'react' && m.rs ? `Средняя реакция: ${(m.rs.reduce((a, b) => a + b, 0) / m.rs.length).toFixed(2).replace('.', ',')} с` : D.id === 'serve' && m.tr.fast ? `Самая быстрая подача: ${m.tr.fast} км/ч` : `Попаданий: ${m.lg.filter(q => q.p > 4).length} из ${D.max}`;
    this.show('results', `<div class="res ${r.s ? 'win' : 'lose'} dres"><p class="lbl">Академия: ${D.n.toLowerCase()}</p>${starRow(r.s, 'xl')}<h1>${word1}: ${big}</h1><p>${D.id === 'long' ? 'Лучшая серия из трёх попыток' : ex}${r.rec ? '. <b>Новый рекорд!</b>' : `. Ваш рекорд: ${Acad.get(D.id).b}%`}</p>${m.lg.length ? `<ol class="shots" aria-label="Баллы по попыткам">${m.lg.map(q => `<li class="s${q.p > 7 ? 3 : q.p > 4 ? 2 : q.p ? 1 : 0}">${q.p}</li>`).join('')}</ol>` : ''}<p class="advice"><b>Тренер:</b> ${Acad.advice(m, r.v)}</p>${this.rwPanel(m)}<div class="pair stick">${btn('rematch', 'ЕЩЁ РАЗ', r.s ? '' : 'main')}${nx ? btn('drill', 'ДАЛЬШЕ: ' + nx.n.toUpperCase(), r.s ? 'main' : '', nx.id) : ''}${btn('go', 'К ТРЕНИРОВКАМ', !nx && r.s ? 'main' : '', 'training')}</div></div>`); this.rwAnim(m);
  }
});
const acOn = UI.on; UI.on = function (a, v) { if (a === 'drill') return this.drill(v); if (a === 'drplay') return Acad.play(v); return acOn.call(this, a, v); };
ACH.push(
  { id: 'ac1', n: 'Первый урок', d: 'Получить звезду в академии', c: 40, x: 40, i: 'court', p: () => [Acad.stars(), 1] },
  { id: 'ac9', n: 'Весь курс', d: 'Получить хотя бы одну звезду в каждом упражнении', c: 250, x: 200, i: 'court', p: () => [DRILLS.filter(d => Acad.get(d.id).s).length, DRILLS.length] },
  { id: 'ac27', n: 'Гордость академии', d: 'Собрать все 27 звёзд академии', c: 700, x: 500, i: 'cup', p: () => [Acad.stars(), 27] }
);
/* ============================ 20. СТАТИСТИКА, ИСТОРИЯ, КАРЬЕРА, ТУРНИРЫ, НАСТРОЙКИ ============================ */
/* --- сравнение двух игроков --- */
const ST_K = ['pts', 'games', 'aces', 'df', 'win', 'ue', 'fsIn', 'fsTot', 'srv', 'max', 'bp', 'netpt', 'dist', 'svw', 'svt'];
const statPack = m => ({ a: [0, 1].map(i => ST_K.map(k => Math.round(m.pl[i].stats[k] || 0))), n: m.rN || 0, r: m.rS || 0, l: m.longest, s: m.o.fmt.games > 1 ? m.score.sets.map(q => q.slice()) : [], t: m.score.lastTb ? m.score.lastTb.slice() : null, g: m.o.fmt.games });
const statTable = (q, nm) => {
  const S = q.a.map(a => { const o = {}; ST_K.forEach((k, i) => { o[k] = a[i] || 0; }); return o; }), pc = (a, b) => b ? Math.round(a / b * 100) : 0, less = 1;
  const row = (n, a, b, u = '', low = 0) => { const t = a + b, w = t ? a / t : .5, hiA = low ? a < b : a > b, hiB = low ? b < a : b > a; return `<div class="cr"><b class="${hiA ? 'hi' : ''}">${a}${u}</b><span>${n}<i aria-hidden="true"><u class="${hiA ? 'hi' : ''}" style="width:${t ? w * 100 : 0}%"></u><u class="${hiB ? 'hi' : ''}" style="width:${t ? (1 - w) * 100 : 0}%"></u></i></span><b class="${hiB ? 'hi' : ''}">${b}${u}</b></div>`; }, [A, B] = S;
  return `<div class="mcmp" aria-label="Статистика матча"><div class="ch"><b>${esc(nm[0])}</b><span></span><b>${esc(nm[1])}</b></div>
    <h4>Счёт</h4>${q.s.length ? q.s.map((s, i) => row(`${i + 1}-й сет`, s[0], s[1])).join('') : q.t ? row('Очки тай-брейка', q.t[0], q.t[1]) : ''}${row('Выиграно очков', A.pts, B.pts)}${q.g > 0 ? row('Выиграно геймов', A.games, B.games) : ''}${q.g > 1 ? row('Брейки', A.bp, B.bp) : ''}
    <h4>Подача</h4>${row('Эйсы', A.aces, B.aces)}${row('Двойные ошибки', A.df, B.df, '', less)}${row('Первая подача в корте', pc(A.fsIn, A.fsTot), pc(B.fsIn, B.fsTot), '%')}${A.svt + B.svt ? row('Очки на своей подаче', pc(A.svw, A.svt), pc(B.svw, B.svt), '%') : ''}${row('Самая быстрая подача, км/ч', A.srv, B.srv)}
    <h4>Розыгрыши</h4>${row('Победные удары', A.win, B.win)}${row('Невынужденные ошибки', A.ue, B.ue, '', less)}${row('Очки у сетки', A.netpt, B.netpt)}${row('Самый быстрый удар, км/ч', A.max, B.max)}${row('Пробежал, м', A.dist, B.dist)}
    <div class="ctot"><p><b>${q.n}</b>${plural(q.n, 'розыгрыш', 'розыгрыша', 'розыгрышей')}</p><p><b>${q.n ? (q.r / q.n).toFixed(1).replace('.', ',') : 0}</b>средняя длина, ударов</p><p><b>${q.l}</b>самый длинный</p></div></div>`;
};
const histRow = (h, i) => `<li class="${h.w ? 'w' : 'l'}">${h.q ? `<button data-act="mstat" data-arg="${i}">` : '<div>'}<span>${h.w ? 'Победа' : 'Поражение'}, ${esc(h.o)}<small>${esc(h.g)} · ${courtById(h.c).n} · ${Cal.text(Math.floor((h.t - new Date(h.t).getTimezoneOffset() * 6e4) / 864e5))}</small></span><b>${esc(h.s)}</b>${h.q ? '</button>' : '</div>'}</li>`;

/* --- соперники растут: проиграл вам — тренируется к следующей встрече --- */
const Foes = {
  get(id) { return save.foes[id] || { l: 0, g: 0 }; }, grow(id, won) { const f = save.foes[id] = Object.assign({ l: 0, g: 0 }, save.foes[id]); if (won) { f.l++; f.g = Math.min(.45, f.g + .08); } else f.g = Math.max(0, f.g - .05); },
  boost(id) { const g = this.get(id).g; return isFinite(g) ? g : 0; }, note(id) { const f = this.get(id); return !f.g ? '' : f.g > .3 ? 'Серьёзно прибавил после ваших встреч.' : f.g > .12 ? 'Готовился к реваншу и стал сильнее.' : 'Немного прибавил с прошлой встречи.'; }
};
const foeCard = (c, x = '') => {
  const P = playOf(c), K = Object.keys(STAT_NAMES).sort((a, b) => c[b] - c[a]), R0 = Rivals.info(c), n = Rank.of(c.id), g = Foes.note(c.id); return `<div class="foec">${face(c, 'huge')}<div><h3>${esc(c.name)}</h3><p>${[c.cc, n ? `№ ${n} в мире` : '', P.n].filter(Boolean).join(' · ')}</p></div></div><p><b>Как играет:</b> ${P.d}</p><p><b>Что делать:</b> ${P.tip}</p><p class="fsw"><span>Сильнее всего: ${STAT_NAMES[K[0]].toLowerCase()}, ${c[K[0]]}</span><span>Слабее всего: ${STAT_NAMES[K[3]].toLowerCase()}, ${c[K[3]]}</span></p><p>${R0.n ? `<b>Личные встречи ${R0.w} : ${R0.l}.</b> ${g}` : 'Раньше вы не встречались.'}</p>${x}`;
};

/* --- цели на турнир --- */
const T_GOAL = {
  ace: ['Подать 4 эйса за турнир', 4, 60, 50, (o, p) => o + p.aces], win: ['Забить 15 ударов навылет за турнир', 15, 60, 50, (o, p) => o + p.win], clean: ['Сделать 40 чистых ударов за турнир', 40, 60, 50, (o, p) => o + (p.clean || 0)], long: ['Провести розыгрыш в 15 ударов', 15, 50, 40, (o, p, m) => Math.max(o, m.longest)],
  dry: ['Выиграть матч без двойных ошибок', 1, 40, 30, (o, p, m, w) => Math.max(o, w && !p.df ? 1 : 0)], big: ['Выиграть матч, взяв вдвое больше очков', 1, 60, 50, (o, p, m, w) => Math.max(o, w && p.pts >= m.pl[1].stats.pts * 2 ? 1 : 0)], net: ['Выиграть 5 очков у сетки', 5, 60, 50, (o, p) => o + (p.netpt || 0)], srv: ['Подать быстрее 160 км/ч', 160, 50, 40, (o, p) => Math.max(o, p.srv)]
};
const TGoals = {
  make(t) { if (t.gs) return; const K = Object.keys(T_GOAL), r = seeded(Date.now() % 1e6 + t.id.length); t.gs = []; while (t.gs.length < 3) { const k = K.splice(Math.floor(r() * K.length), 1)[0]; t.gs.push(k); } t.gv = {}; t.res = t.res || []; t.sc = t.sc || {}; },
  list(t) { this.make(t); return t.gs.filter(k => T_GOAL[k]).map(k => { const g = T_GOAL[k], v = t.gv[k] || 0; return { k, t: g[0], n: g[1], xp: g[2], c: g[3], v, ok: v >= g[1] }; }); },
  play(t, m, win) { let c = 0, xp = 0; for (const g of this.list(t)) { if (g.ok) continue; t.gv[g.k] = T_GOAL[g.k][4](g.v, m.pl[0].stats, m, win); if (t.gv[g.k] >= g.n) { c += g.c; xp += g.xp; } } if (c) { save.coins += c; m.evC = (m.evC || 0) + c; m.evXp = (m.evXp || 0) + xp; m.evL = 'Цели турнира'; } }
};
/* Правдоподобный счёт матча, который сыграли без вас */
const simScore = f => { const F0 = fmtById(f), one = () => { if (!F0.games) return [7, Math.floor(rnd(6))]; if (F0.alt) return [4, Math.floor(rnd(3))]; const g = F0.games, l = Math.floor(rnd(g)); return l === g - 1 ? rnd() < .5 ? [g + 1, g - 1] : [g + 1, g] : [g, l]; }, S = []; let a = 0, b = 0; while (a < F0.sets) { if (b < F0.sets - 1 && rnd() < .3) { b++; S.push(one().reverse()); } else { a++; S.push(one()); } } return S.map(q => q.join(':')).join(', '); };

/* --- итог матча: цели, история, развитие соперника --- */
const endPlus = App.end; App.end = function (m) {
  const one = !m.o.net && !m.o.spec && !m.o.two && !m.dbl, win = m.score && m.score.winner === 0, tag = m.o.tag, t = tag === 'tour' ? save.tour : null, C = tag === 'career' ? Object.assign({}, save.career) : null, foe = m.pl[1] && m.pl[1].ch, r = t && t.round, sc = m.score ? m.o.fmt.games > 1 ? m.score.sets.map(q => q.join(':')).join(', ') : (m.score.lastTb || [0, 0]).join(':') : ''; if (t) { TGoals.play(t, m, win); t.res.push([foe.short, win ? 1 : 0, sc]); t.sc[r + '_0'] = sc; }
  if (one && foe && tag !== 'custom') Foes.grow(foe.id, win); if (C) { save.career.log = [[foe.short, win ? 1 : 0, sc, C.tier]].concat(Array.isArray(save.career.log) ? save.career.log : []).slice(0, 24); const q = save.career.st = Object.assign({ w: 0, l: 0, aces: 0, win: 0, long: 0 }, save.career.st); win ? q.w++ : q.l++; q.aces += m.pl[0].stats.aces; q.win += m.pl[0].stats.win; q.long = Math.max(q.long, m.longest); }
  const out = endPlus.call(this, m); if (t) { if (save.tour === t) { const a = t.rounds[r]; for (let i = 1; i < a.length / 2; i++) t.sc[r + '_' + i] = simScore(t.fmt); } else { const D = TOURS.find(x => x.id === t.id); save.thist.unshift({ id: t.id, n: D.n, r: win ? 3 : r, res: t.res, g: this.tg = TGoals.list(t).filter(g => g.ok).length, d: Cal.day() }); save.thist.length = Math.min(save.thist.length, 30); } persist(); } return out;
};
const playPlus = App.play; App.play = function (o) { if (o.mode === 'match' && ['career', 'tour', 'season'].includes(o.tag) && o.players[1] && o.lv0 === undefined) { o.lv0 = o.level; o.level = clamp(o.level + Foes.boost(o.players[1].ch.id) * .5, LV_MIN, 1.8); } return playPlus.call(this, o); };
const newTourB = App.newTour; App.newTour = function (id) { newTourB.call(this, id); TGoals.make(save.tour); persist(); };

const oldP = { results: UI.results, profile: UI.profile, tours: UI.tours, career: UI.career, sevent: UI.sevent, bots: UI.bots, settings: UI.settings, show: UI.show, finish: UI.finishRebind };
const goalList = L => `<ul class="ql">${L.map(q => `<li class="${q.ok ? 'ok' : ''}"><i>${q.ok ? ic('win') : ''}</i><div><b>${q.t}</b>${xpBar(q.v / q.n)}<small>${q.ok ? 'Выполнено' : `${Math.min(q.v, q.n)} из ${q.n}`}</small></div><em>+${q.xp} XP${coin(q.c)}</em></li>`).join('')}</ul>`;
let kbNav = false; addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') kbNav = true; }, true); addEventListener('pointerdown', () => { kbNav = false; }, true);
Object.assign(UI, {
  /* При управлении с клавиатуры фокус остаётся на той же кнопке после перерисовки экрана */
  show(name, html, cls) { const a = document.activeElement, k = kbNav && a && a.dataset && a.dataset.act ? [a.dataset.act, a.dataset.arg || ''] : null, same = this.cur === name; oldP.show.call(this, name, html, cls); if (!kbNav) return; const L = [...document.querySelectorAll('#screen button:not(:disabled), #screen input')], e = same && k ? L.find(b => b.dataset.act === k[0] && (b.dataset.arg || '') === k[1]) || L.find(b => b.dataset.act === k[0]) : null; (e || L.find(b => b.matches('.btn.main, .hplay')) || L[0] || { focus() { } }).focus({ preventScroll: !e }); },
  results(m, news) { oldP.results.call(this, m, news); const T0 = $('.res table'); if (T0) { const n = T0.nextElementSibling; T0.outerHTML = statTable(statPack(m), m.names); if (n && n.tagName === 'P') n.remove(); } if (m.o.tag === 'tour' && this.res0 !== m) { this.res0 = m; } },
  mstat(i) { const h = save.hist[+i]; if (!h || !h.q) return this.profile(); this.show('mstat', head('Матч', 'history') + `<div class="res ${h.w ? 'win' : 'lose'}"><p class="lbl">${h.w ? 'Победа' : 'Поражение'}</p><h1>${esc(h.s)}</h1><p>${esc(h.g)}. ${courtById(h.c).n}. Опыт: +${h.x}${h.d ? `, рейтинг: ${h.d > 0 ? '+' : '−'}${Math.abs(h.d)}` : ''}</p>${statTable(h.q, [save.name || charById(save.me.char).short, h.o])}</div>`); },
  history() { App.demo(); const L = save.hist, w = L.filter(h => h.w).length; this.show('history', head('История матчей', 'profile') + (L.length ? `<p class="botsum">Последние ${L.length}: побед ${w}, поражений ${L.length - w}. Нажмите на матч, чтобы открыть статистику.</p><ul class="log big">${L.map(histRow).join('')}</ul>` : '<div class="panel"><p>Сыграйте первый матч, и он появится здесь со всей статистикой.</p></div>')); },
  profile() { oldP.profile.call(this); const u = $('.scr-profile .log'); if (u) { u.innerHTML = save.hist.slice(0, 6).map(histRow).join(''); u.insertAdjacentHTML('afterend', btn('go', 'Вся история', 'wide', 'history')); } const n = $('.scr-profile .pbtn'); if (n) n.insertAdjacentHTML('beforeend', btn('go', `Академия: ${Acad.stars()} из 27`, '', 'training')); },
  bots() { oldP.bots.call(this); document.querySelectorAll('.scr-bots .bots li').forEach((li, i) => { const s = li.querySelector('small'); if (s) s.insertAdjacentHTML('afterend', `<small class="sty">Стиль: ${playOf(App.botChar(i)).n.toLowerCase()}</small>`); }); },
  /* --- карьера --- */
  career() {
    oldP.career.call(this); const C = save.career, s = CAREER[C.tier], f = s && s.foes[C.foe], nx = $('.scr-career .next'), q = Object.assign({ w: 0, l: 0, aces: 0, win: 0, long: 0 }, C.st), L = Array.isArray(C.log) ? C.log : [], done = Math.min(12, C.tier * 3 + (C.tier < 4 ? C.foe : 0)), ti = (v, t) => `<div class="num"><b>${v}</b><span>${t}</span></div>`;
    if (nx && f) nx.innerHTML = `<p class="lbl">Следующий матч · ${s.n}, ${C.foe + 1} из 3</p>${foeCard(f)}<p>${courtById(s.court).n}. Короткий сет до 3 геймов. Победа даёт очко навыка${C.foe === 2 ? ' и открывает: ' + s.reward : ' и следующего соперника'}.</p>${btn('careerplay', 'ИГРАТЬ МАТЧ', 'main wide')}`;
    const top = $('.scr-career .top'); if (top) top.insertAdjacentHTML('afterend', `<section class="cprog"><p><b>${done}</b> из 12 соперников пройдено</p>${xpBar(done / 12)}</section>`); const lad = $('.scr-career .ladder'); if (lad) lad.insertAdjacentHTML('afterend', `<div class="split cst"><section class="panel"><h3>Ваша карьера</h3><div class="nums">${ti(q.w, plural(q.w, 'победа', 'победы', 'побед'))}${ti(q.l, plural(q.l, 'поражение', 'поражения', 'поражений'))}${ti(q.w + q.l ? Math.round(q.w / (q.w + q.l) * 100) + '%' : '—', 'побед')}${ti(q.aces, plural(q.aces, 'эйс', 'эйса', 'эйсов'))}${ti(q.win, 'победных ударов')}${ti(q.long || '—', 'лучший розыгрыш')}</div><p>${C.tier >= 4 ? 'Титул чемпиона мира ваш.' : C.tier ? `Пройдено этапов: ${C.tier}. ${CAREER.slice(0, C.tier).map(x => x.n).join(', ')}.` : 'Первый этап ещё впереди.'}</p></section><section class="panel"><h3>Матчи карьеры</h3>${L.length ? `<ul class="log">${L.slice(0, 8).map(h => `<li class="${h[1] ? 'w' : 'l'}"><span>${h[1] ? 'Победа' : 'Поражение'}, ${esc(h[0])}<small>${CAREER[h[3]] ? CAREER[h[3]].n : ''}</small></span><b>${esc(h[2])}</b></li>`).join('')}</ul>` : '<p>Здесь появятся победы и поражения карьеры.</p>'}</section></div>`);
  },
  /* --- турниры --- */
  tours() { oldP.tours.call(this); const L = save.thist, o = $('.scr-tours .opt'); if (o && L.length) o.insertAdjacentHTML('beforebegin', `<section class="panel thist"><h3>Ваши турниры</h3><ul class="log">${L.slice(0, 6).map(h => `<li class="${h.r === 3 ? 'w' : 'l'}"><span>${esc(h.n)}: ${h.r === 3 ? 'титул' : (ROUNDS[h.r] || '').toLowerCase()}<small>${(h.res || []).map(x => `${esc(x[0])} ${esc(x[2])}`).join(' · ')}${h.g ? ` · целей ${h.g} из 3` : ''}</small></span><b>${Cal.text(h.d)}</b></li>`).join('')}</ul></section>`); },
  bracket() {
    App.demo(); const t = save.tour; if (!t) return this.tours(); TGoals.make(t); const D = TOURS.find(x => x.id === t.id), c = courtById(D.court), foe = t.field[t.rounds[t.round][1]], th = D.id === 's30' ? Prog.theme : null, nm = i => i === undefined ? '<em>ждём</em>' : `${i === 0 ? face(charById(save.me.char)) : face(t.field[i])}<b>${i === 0 ? esc(charById(save.me.char).short) : esc(t.field[i].short)}</b>`;
    const col = r => { const a = t.rounds[r] || [], n = 4 >> r, nx = t.rounds[r + 1]; return `<div class="col ${r === t.round ? 'now' : ''}"><h4>${ROUNDS[r]}</h4><div class="ts">${Array.from({ length: n }, (_, i) => { const P = [a[i * 2], a[i * 2 + 1]], w = nx && nx[i], sc = t.sc[r + '_' + i], k = x => (x === 0 ? 'me ' : '') + (w === undefined || x === undefined ? '' : x === w ? 'w' : 'l'); return `<div class="tie">${P.map(x => `<span class="${k(x)}">${nm(x)}</span>`).join('')}${sc && w !== undefined ? `<small>${esc(sc)}</small>` : ''}</div>`; }).join('')}</div></div>`; };
    this.show('bracket', head(D.n, 'tours') + `<section class="tpres">${shot(c.id, 'big')}<div><p>${c.n}, ${fmtById(t.fmt).n.toLowerCase()}</p><h3>${ROUNDS[t.round]}</h3><ol>${ROUNDS.map((r, i) => `<li class="${i < t.round ? 'ok' : i === t.round ? 'now' : ''}">${r}</li>`).join('')}<li>Титул: ${D.pts} ${plural(D.pts, 'очко', 'очка', 'очков')} навыка${th ? ' и баннер сезона' : ''}</li></ol></div></section>
      <div class="brk b2">${[0, 1, 2].map(col).join('')}<div class="col champ"><h4>Чемпион</h4><div class="ts"><div class="tie">${ic('cup')}<span>?</span></div></div></div></div>
      <div class="split"><section class="panel next"><p class="lbl">Следующий соперник</p>${foeCard(foe, btn('tourplay', 'ИГРАТЬ МАТЧ', 'main wide'))}</section><section class="panel"><h3>Цели на турнир</h3>${goalList(TGoals.list(t))}${t.res.length ? `<h4>Ваш путь</h4><ul class="log">${t.res.map((x, i) => `<li class="${x[1] ? 'w' : 'l'}"><span>${ROUNDS[i]}, ${esc(x[0])}</span><b>${esc(x[2])}</b></li>`).join('')}</ul>` : ''}</section></div><div class="tq">${btn('tourquit', 'Сняться с турнира', 'link')}</div>`);
  },
  sevent() { oldP.sevent.call(this); const b = $('.scr-sevent .brk'); if (b && Season.s.ev) b.insertAdjacentHTML('afterend', `<section class="panel next sfoe"><p class="lbl">Следующий соперник</p>${foeCard(Season.foe())}</section>`); },
  /* --- настройки --- */
  settings(a) {
    oldP.settings.call(this, a); const P = $('#pktx'), S = [...document.querySelectorAll('.sets .panel')].pop(); if (!S) return; S.insertAdjacentHTML('beforeend', `<div class="pair">${btn('pkfile', 'Сохранить в файл', 'ghost')}${btn('pkopen', 'Открыть файл', 'ghost')}</div>${this.spAsk ? `<p><b>Вернуть запасную копию? Текущий прогресс заменится: в копии ${this.spAsk} .</b></p><div class="pair">${btn('pkspare2', 'Вернуть', 'danger')}${btn('pkspareno', 'Отмена', 'ghost')}</div>` : btn('pkspare', 'Вернуть запасную копию', 'link')}${this.pkNote ? `<p><b>${esc(this.pkNote)}</b></p>` : ''}`); this.pkNote = '';
  },
  finishRebind(code) {
    const a = this.rebind, two = String(a).startsWith('2:'), k = two ? a.slice(2) : a, A = save.set[two ? 'keys2' : 'keys'], B = save.set[two ? 'keys' : 'keys2']; this.rebind = null; if (code !== 'Escape' && code !== 'KeyP' && !/^F\d+$/.test(code)) { const was = A[k]; for (const q in A) if (A[q] === code) A[q] = was; for (const q in B) if (B[q] === code) B[q] = was; A[k] = code; persist(); } this.settings();
  }
});
const loadSave = s => { Store.copy(); const set = save.set; save = s; save.set = set; if (!save.riv) save.riv = {}; syncMine(); Rank.init(); Prog.queue = []; Prog.init(); persist(); };
const START = /^(start|duel|onegame|bot|train|careerplay|tourplay|rematch|evplay|drplay|splay|rivplay|spstart|dstart|cstart|cmplay|netstart|netnew)$/;
const plusOn = UI.on; UI.on = function (a, v) {
  if (START.test(a) && App.busy && performance.now() - App.busy < 20000) return; // корт уже готовится: второе нажатие не запускает второй матч
  switch (a) {
    case 'mstat': return this.mstat(v); case 'rebind2': this.rebind = '2:' + v; return this.settings(); case 'resetkeys': save.set.keys2 = Object.assign({}, DEF_KEYS2); save.set.m2 = 'slice'; save.set.m3 = 'top'; break;
    case 'one': save.set.one = +v; save.set.lefty = v === '2' ? 1 : v === '1' ? 0 : save.set.lefty; delete save.set.pos.por; persist(); Input.layout(); return this.settings();
    case 'pkfile': { const t = Store.pack(); try { const u = URL.createObjectURL(new Blob([t], { type: 'text/plain' })), e = document.createElement('a'); e.href = u; e.download = 'tennis-champions-progress.txt'; document.body.appendChild(e); e.click(); e.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); this.pkNote = 'Файл с прогрессом скачан. Если его нет в загрузках, возьмите строку: «Получить строку».'; } catch (e) { this.pkNote = 'Скачать файл не получилось. Возьмите строку: «Получить строку».'; } if (!Input.m) return this.settings(); return; }
    case 'pkopen': { const e = document.createElement('input'); e.type = 'file'; e.accept = '.txt,text/plain'; e.onchange = async () => { const f = e.files[0]; if (!f) return; if (f.size > 3e6) this.pkNote = 'Файл слишком большой, это не сохранение игры.'; else { const s = Store.unpack(await f.text()); if (s) { loadSave(s); this.pkNote = 'Прогресс из файла загружен. Прежний лежит в запасной копии.'; } else this.pkNote = 'Файл повреждён или создан другой программой. Текущий прогресс не изменён.'; } this.settings(); }; e.click(); return; }
    case 'pkspare': { const s = Store.spare(); if (s) this.spAsk = `побед ${s.wins}, монет ${s.coins}`; else this.pkNote = 'Запасной копии пока нет.'; return this.settings(); } case 'pkspareno': this.spAsk = ''; return this.settings(); case 'pkspare2': { const s = Store.spare(); this.spAsk = ''; if (s) { const set = save.set; save = s; save.set = set; if (!save.riv) save.riv = {}; syncMine(); Rank.init(); Prog.queue = []; Prog.init(); persist(); this.pkNote = 'Запасная копия возвращена.'; } return this.settings(); }
  } return plusOn.call(this, a, v);
};
/* ============================ 21. ИСТОРИЯ ТУРНИРА, ЦЕЛИ КАРЬЕРЫ, ПАМЯТЬ СОПЕРНИКОВ ============================ */
/* Всё собирается из настоящих событий матчей: придуманных «новостей» здесь нет */
const evRow = m => (m.o.fmt.games > 1 ? m.score.sets.map(q => q.join(':')).join(', ') : (m.score.lastTb || [0, 0]).join(':'));
const Story = {
  /* Перед матчем: что стоит на кону и что известно о сопернике */
  before(c, ctx = {}) {
    const L = [], R0 = Rivals.info(c), me = Rank.me(), n = Rank.of(c.id), P = playOf(c), k = Object.keys(AT_COURT).includes(ctx.court) ? ctx.court : '', last = R0.h && R0.h[0];
    if (R0.n && last) L.push(last[0] ? `В прошлый раз вы победили ${last[1]}, и ${c.short} ждёт реванша.` : `В прошлый раз ${c.short} ${c.f ? 'выиграла' : 'выиграл'} ${String(last[1]).split(', ').map(s => s.split(':').reverse().join(':')).join(', ')}. Самое время ответить.`);
    else if (n && n < me) L.push(`${c.short} ${me - n > 40 ? 'намного ' : ''}выше вас в рейтинге: № ${n} против № ${me}. Терять вам нечего.`); else if (n && n - me > 8) L.push(`По рейтингу вы сильнее: № ${me} против № ${n}. Но это надо ещё показать.`);
    if (k === 'clay' && (P === PLAY.rally || P === PLAY.def)) L.push('Грунт подходит этому сопернику: розыгрыши будут длинными.'); else if (k === 'grass' && (P === PLAY.net || P === PLAY.srv)) L.push('На траве такой стиль особенно опасен: ждите подач и выходов к сетке.'); else if (k === 'clay' && P === PLAY.srv) L.push('На грунте сильная подача теряет часть скорости, это ваш шанс.'); else if (k === 'grass' && P === PLAY.def) L.push('На траве мяч отскакивает низко и быстро, защищаться тут трудно.');
    if (ctx.prev) L.push(ctx.prev); const M = (save.foes[c.id] || {}).m; if (M && M.t) L.push(`Помнит прошлый матч: ${M.t}.`); return L.length ? `<p class="stry">${L.slice(0, 3).map(esc).join(' ')}</p>` : '';
  },
  /* Одна строка летописи после матча турнира */
  line(m, win, foe) {
    const a = m.pl[0].stats, b = m.pl[1].stats, S = m.score, sets = m.o.fmt.sets > 1 ? S.sets : [], F = [], back = win && sets.length > 1 && sets[0][0] < sets[0][1], pc = a.pts / Math.max(1, a.pts + b.pts);
    if (back) F.push('проиграли первый сет, но перевернули матч'); if (win && pc < .5) F.push('взяли меньше очков, чем соперник, и всё равно победили'); else if (win && pc > .66) F.push('без вопросов'); else if (!win && pc > .47) F.push('проиграли в шаге от победы');
    if (a.aces >= 3) F.push(`${a.aces} ${plural(a.aces, 'эйс', 'эйса', 'эйсов')}`); if (m.longest >= 14) F.push(`розыгрыш в ${m.longest} ${plural(m.longest, 'удар', 'удара', 'ударов')}`); if (a.srv >= 170) F.push(`подача ${a.srv} км/ч`); if (a.win >= 10) F.push(`${a.win} ${plural(a.win, 'удар', 'удара', 'ударов')} навылет`); if (a.netpt >= 4) F.push(`${a.netpt} ${plural(a.netpt, 'очко', 'очка', 'очков')} у сетки`); if (a.df >= 4) F.push(`${a.df} ${plural(a.df, 'двойная ошибка', 'двойные ошибки', 'двойных ошибок')}`);
    return `${win ? 'Победа' : 'Поражение'}, ${foe.short} ${evRow(m)}${F.length ? ': ' + F.slice(0, 3).join(', ') : ''}.`;
  },
  /* Путь к финалу для экрана награждения */
  road(m) {
    const t = m.o.tag === 'tour' ? save.tour : null, v = m.o.tag === 'season' ? Season.s.ev : null, L = t ? t.res.slice() : v && Array.isArray(v.res) ? v.res.slice() : []; if (!t && !v) return ''; if (L.length < 3) L.push([m.pl[1].ch.short, 1, evRow(m)]); return L.length < 2 ? '' : L.map((x, i) => `<span><small>${ROUNDS[i] || ''}</small>${esc(x[0])} <b>${esc(x[2])}</b></span>`).join('');
  }
};

/* --- цели карьеры: большие, с прогрессом и наградой --- */
const CGOALS = [
  { id: 'c1', n: 'Первый титул', d: 'Выиграйте любой турнир или этап сезона', c: 150, s: 1, p: g => [Math.max(TOURS.reduce((a, t) => a + tourWins(t.id), 0), g.ttl || 0), 1] },
  { id: 'c2', n: 'Мастер любых кортов', d: 'Победите на харде, траве, грунте и арене', c: 200, s: 1, p: g => [Object.keys(g.co || {}).length, 4] },
  { id: 'c3', n: 'Гроза фаворитов', d: 'Победите восьмерых, кто выше вас в рейтинге', c: 200, s: 1, p: g => [g.up || 0, 8] },
  { id: 'c4', n: 'Характер', d: 'Выиграйте матч, проиграв первый сет', c: 250, s: 1, p: g => [g.back || 0, 1] },
  { id: 'c5', n: 'Реванш', d: 'Трижды победите того, кому проиграли в прошлый раз', c: 200, s: 1, p: g => [g.rev || 0, 3] },
  { id: 'c6', n: 'Шесть манер', d: 'Обыграйте соперников всех шести манер игры', c: 250, s: 1, p: g => [Object.keys(g.sty || {}).length, 6] },
  { id: 'c7', n: 'На своей подаче', d: 'Выиграйте пять матчей без единого брейка против вас', c: 250, s: 1, p: g => [g.hold || 0, 5] },
  { id: 'c8', n: 'Десятка лучших', d: 'Поднимитесь в первую десятку рейтинга', c: 400, s: 2, p: () => [Math.max(0, 101 - save.world.best), 91], t: () => `лучшее место: ${save.world.best}` },
  { id: 'c9', n: 'Династия', d: 'Соберите десять титулов', c: 600, s: 2, p: g => [Math.max(TOURS.reduce((a, t) => a + tourWins(t.id), 0), g.ttl || 0), 10] }
];
const Goals = {
  get g() { const q = save.cg; if (!q || typeof q !== 'object' || Array.isArray(q)) save.cg = {}; if (!save.cg.got || typeof save.cg.got !== 'object') save.cg.got = {}; return save.cg; },
  list() { const g = this.g; return CGOALS.map(q => { const [v, n] = q.p(g); return { id: q.id, t: q.n, d: q.d, v: Math.min(+v || 0, n), n, c: q.c, s: q.s, ok: !!g.got[q.id], x: q.t ? q.t() : '' }; }); },
  /* Событие матча один на один с компьютером */
  match(m, win, pre) {
    const g = this.g, foe = m.pl[1].ch, S = m.score; if (win) {
      g.co = Object.assign({}, g.co, { [m.o.court]: 1 }); if (pre.foeN && pre.meN && pre.foeN < pre.meN) g.up = (g.up || 0) + 1; if (pre.lost) g.rev = (g.rev || 0) + 1; g.sty = Object.assign({}, g.sty, { [PLAY_BY[foe.style] || (PLAY[foe.ai] ? foe.ai : 'all')]: 1 });
      if (m.o.fmt.sets > 1 && S.sets[0][0] < S.sets[0][1]) g.back = (g.back || 0) + 1; if (m.o.fmt.games > 1 && !m.pl[1].stats.bp) g.hold = (g.hold || 0) + 1;
    }
  },
  check(news) { const g = this.g; for (const q of this.list()) if (!q.ok && q.v >= q.n) { g.got[q.id] = 1; save.coins += q.c; save.points += q.s; if (news) news.push(`Цель карьеры «${q.t}» выполнена: +${q.c} монет, очков навыка: +${q.s}`); } }
};

/* --- соперник помнит прошлый матч: привычки переносятся в следующую встречу --- */
const Memo = {
  keep(id, a) { const M = a.mem; if (M.n < 14 || a.lv < .15) return; const r = v => Math.round(v * 100) / 100, t = M.drop > .10 ? 'ждёт ваши укороченные' : M.net > .26 ? 'готовится к вашим выходам к сетке' : M.pow > .42 ? 'встанет глубже против сильных ударов' : Math.abs(a.hab) > .45 ? 'знает, в какую сторону вы бьёте чаще' : ''; const f = save.foes[id] = Object.assign({ l: 0, g: 0 }, save.foes[id]); f.m = { d: r(M.drop), n: r(M.net), p: r(M.pow), l: r(M.lob), f: r(M.fh), b: r(M.bh), h: r(a.hab), t }; },
  load(id, a) { const q = (save.foes[id] || {}).m; if (!q || typeof q !== 'object') return; const v = (x, d) => typeof x === 'number' && isFinite(x) ? clamp(x, -1, 1) : d, M = a.mem; M.n = 6; M.nf = M.nb = 3; M.drop = v(q.d, 0); M.net = v(q.n, 0); M.pow = v(q.p, 0); M.lob = v(q.l, 0); M.fh = v(q.f, .8); M.bh = v(q.b, .8); a.hab = v(q.h, 0) * .5; }
};
const playMemo = App.play; App.play = function (o) { const r = playMemo.call(this, o), m = this.match; if (m && m.o === o && o.mode === 'match' && !o.net && !o.spec && !o.two && !m.dbl && m.ai[1] && !m.memo) { m.memo = 1; Memo.load(m.pl[1].ch.id, m.ai[1]); } return r; };

const endStory = App.end; App.end = function (m) {
  const one = m.mode === 'match' && !m.o.net && !m.o.spec && !m.o.two && !m.dbl && m.pl[1] && m.ai[1], win = m.score && m.score.winner === 0, tag = m.o.tag; if (!one) return endStory.call(this, m);
  const foe = m.pl[1].ch, R0 = Rivals.info(foe), pre = { foeN: Rank.of(foe.id), meN: Rank.me(), lost: !!(R0.h && R0.h[0] && !R0.h[0][0]) }, t = tag === 'tour' ? save.tour : null, v = tag === 'season' ? Season.s.ev : null, line = t || v ? Story.line(m, win, foe) : '', last = t ? t.round === 2 : v ? v.round === 2 : false; m.learned = m.ai[1].learned();
  if (t) t.log = (Array.isArray(t.log) ? t.log : []).concat(line).slice(-3); if (v) { v.log = (Array.isArray(v.log) ? v.log : []).concat(line).slice(-3); v.res = (Array.isArray(v.res) ? v.res : []).concat([[foe.short, win ? 1 : 0, evRow(m)]]).slice(-3); }
  if (tag !== 'custom') { Memo.keep(foe.id, m.ai[1]); Goals.match(m, win, pre); if (v && win && last) Goals.g.ttl = Math.max(Goals.g.ttl || 0, TOURS.reduce((a, q) => a + tourWins(q.id), 0)) + 1; else if (t && win && last && Goals.g.ttl) Goals.g.ttl++; }
  const out = endStory.call(this, m); if (t && save.tour !== t && save.thist[0] && save.thist[0].id === t.id) save.thist[0].log = t.log;
  const news = []; Goals.check(news); if (news.length) { m.news = (m.news || []).concat(news); if (UI.cur === 'results') UI.results(m, m.news); } persist(); return out;
};

const stUI = { results: UI.results, bracket: UI.bracket, career: UI.career, sevent: UI.sevent, tours: UI.tours };
Object.assign(UI, {
  results(m, news) { stUI.results.call(this, m, news); const L = m.learned, q = $('.res .mcmp'); if (L && L.length && q) q.insertAdjacentHTML('beforebegin', `<section class="lrn"><h4>Что заметил соперник</h4><ul class="dotl">${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p>Меняйте удары, и он снова начнёт ошибаться в догадках.</p></section>`); },
  bracket() { stUI.bracket.call(this); const t = save.tour, e = $('.scr-bracket .next .foec'); if (!t || !e) return; const D = TOURS.find(x => x.id === t.id), i = t.rounds[t.round][1], prev = t.round ? t.sc[(t.round - 1) + '_' + t.rounds[t.round - 1].reduce((a, x, k) => x === i ? k >> 1 : a, 0)] : ''; e.insertAdjacentHTML('afterend', Story.before(t.field[i], { court: D.court, prev: prev ? `Прошлый круг ${t.field[i].f ? 'выиграла' : 'выиграл'} ${prev}.` : '' })); if (Array.isArray(t.log) && t.log.length) { const p = $('.scr-bracket .split'); if (p) p.insertAdjacentHTML('afterend', `<section class="panel chron"><h3>История турнира</h3>${t.log.map((x, k) => `<p><b>${ROUNDS[k] || ''}.</b> ${esc(x)}</p>`).join('')}</section>`); } },
  sevent() { stUI.sevent.call(this); const v = Season.s.ev, e = $('.scr-sevent .sfoe .foec'); if (!v || !e) return; e.insertAdjacentHTML('afterend', Story.before(Season.foe(), { court: SEASON[Season.s.i].court })); const p = $('.scr-sevent .sfoe'); if (Array.isArray(v.log) && v.log.length) p.insertAdjacentHTML('afterend', `<section class="panel chron"><h3>История этапа</h3>${v.log.map((x, k) => `<p><b>${ROUNDS[k] || ''}.</b> ${esc(x)}</p>`).join('')}</section>`); },
  tours() { stUI.tours.call(this); document.querySelectorAll('.scr-tours .thist li').forEach((li, i) => { const h = save.thist[i], s = li.querySelector('small'); if (h && Array.isArray(h.log) && h.log.length && s) s.textContent = h.log[h.log.length - 1]; }); },
  career() {
    stUI.career.call(this); const C = save.career, s = CAREER[C.tier], f = s && s.foes[C.foe], e = $('.scr-career .next .foec'); if (f && e) e.insertAdjacentHTML('afterend', Story.before(f, { court: s.court })); const g = Goals.list(), done = g.filter(q => q.ok).length, at = $('.scr-career .cst') || $('.scr-career .ladder') || $('.scr-career .cprog');
    if (at) at.insertAdjacentHTML('afterend', `<section class="panel cgl"><h3>Цели карьеры</h3><p>Выполнено ${done} из ${g.length}. Засчитываются матчи один на один против компьютера, кроме «Своего матча».</p><ul class="ql">${g.sort((a, b) => a.ok - b.ok || b.v / b.n - a.v / a.n).map(q => `<li class="${q.ok ? 'ok' : ''}"><i>${q.ok ? ic('win') : ''}</i><div><b>${q.t}</b><small>${q.d}</small>${xpBar(q.v / q.n)}<small>${q.ok ? 'Выполнено' : q.x || `${q.v} из ${q.n}`}</small></div><em>${coin(q.c)}<br>+${q.s} ${plural(q.s, 'очко', 'очка', 'очков')} навыка</em></li>`).join('')}</ul></section>`);
  }
});
Goals.check();
/* Экран телефона не гаснет посреди матча; в меню и при сворачивании всё как обычно */
const Awake = {
  l: null, async on() { try { if (!navigator.wakeLock || this.l || document.hidden) return; const q = await navigator.wakeLock.request('screen'); if (!App.match || App.match.mode === 'demo') { q.release(); return; } this.l = q; q.addEventListener('release', () => { if (this.l === q) this.l = null; }); } catch (e) { this.l = null; } },
  off() { if (this.l) { const q = this.l; this.l = null; q.release().catch(() => { }); } }
};
const playAwake = App.play; App.play = function (o) { const r = playAwake.call(this, o); if (this.match && this.match.mode !== 'demo') Awake.on(); return r; };
const demoAwake = App.demo; App.demo = function () { Awake.off(); return demoAwake.apply(this, arguments); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && App.match && App.match.mode !== 'demo') Awake.on(); });
/* Приложение на телефоне и компьютере: установка, игра без интернета, обновления.
   Работает, только когда игра открыта со своего сайта (есть manifest) */
const Shell = {
  ask: null, reg: null, done: false, ready: false, tip: false,
  get on() { return /^https?:$/.test(location.protocol) && !!document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator && window.isSecureContext; },
  get alone() { return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; },
  get ios() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  boot() {
    if (!this.on) return;
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ask = e; this.paint(); });
    addEventListener('appinstalled', () => { this.ask = null; this.done = true; this.paint(); });
    const had = !!navigator.serviceWorker.controller; let once = false;
    /* Новая версия включается с заставки или когда игрок вернулся в меню игры из другого приложения: посреди матча страница не перезагрузится */
    let back = false, seen = Date.now(); const calm = () => this.force || UI.cur === 'title' || UI.cur === 'menu' && performance.now() < 60000 && !Net.room && !Finder.on || back && UI.cur === 'menu' && !Net.room && !Finder.on && (!App.match || App.match.mode === 'demo');
    const swap = this.swap = () => { const w = this.reg && this.reg.waiting; if (!w || !had) return; if (calm()) w.postMessage('go'); else this.news(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { back = false; return; } back = true; setTimeout(() => { back = false; }, 20000); swap(); if (this.reg && Date.now() - seen > 60000) { seen = Date.now(); this.reg.update().catch(() => { }); } });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || once || !calm()) return; once = true; location.reload(); });
    navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'full') { this.ready = true; if (UI.cur === 'settings') this.paint(); } });
    navigator.serviceWorker.register('sw.js').then(r => {
      this.reg = r; swap(); if (had) r.update().catch(() => { }); r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') swap(); }); });
      return navigator.serviceWorker.ready;
    }).then(r => setTimeout(() => { if (r.active) r.active.postMessage('fill'); }, 9000)).catch(() => { });
  },
  /* Новая версия скачана, а игрок уже в меню: плашка с кнопкой */
  news() { const w = this.reg && this.reg.waiting, h = UI.cur === 'menu' && $('.hplay'); if (!w || !h || $('.hup')) return; h.insertAdjacentHTML('beforebegin', '<button class="hup" data-act="appnew"><b>Вышла новая версия</b><span>Нажмите, чтобы обновить</span></button>'); },
  get can() { return this.on && !this.alone && !this.done && (!!this.ask || this.ios); },
  html() {
    if (!this.on) return ''; const off = this.ready ? 'Игра сохранена на устройстве и работает без интернета. Для матча с другом интернет нужен.' : 'Игра сохраняется на устройство, чтобы работать без интернета.';
    const how = this.ios ? '<p>На iPhone и iPad: откройте меню «Поделиться» в Safari и выберите «На экран “Домой”».</p>' : btn('appadd', 'Установить', 'main');
    return `<section class="panel" id="appbox"><h3>Приложение</h3><p>${off}</p>${this.alone || this.done ? '<p><b>Игра установлена.</b></p>' : this.can ? how : '<p>Установить игру можно и через меню браузера: «Установить приложение» или «Добавить на главный экран».</p>'}</section>`;
  },
  paint() {
    const b = $('#appbox'); if (b) b.outerHTML = this.html(); const t = $('.scr-title'), o = $('#apptop'); if (o) o.remove();
    if (UI.cur === 'title' && t && this.can) t.insertAdjacentHTML('beforeend', `<div id="apptop">${this.tip ? '<p>Меню «Поделиться» в Safari → «На экран “Домой”»</p>' : btn('appadd', 'Установить как приложение', 'ghost')}</div>`);
  },
  async add() { if (!this.ask) { if (this.ios) { this.tip = true; this.paint(); } return; } const e = this.ask; this.ask = null; try { e.prompt(); await e.userChoice; } catch (x) { } this.paint(); }
};
const shellUI = { settings: UI.settings, title: UI.title, on: UI.on };
UI.settings = function (a) { const r = shellUI.settings.call(this, a), S = $('.sets'); if (S && Shell.on && !Input.m) S.insertAdjacentHTML('beforeend', Shell.html()); if (S) S.insertAdjacentHTML('beforeend', `<p class="bver">Версия игры: ${BUILD}</p>`); return r; };
const shellMenu = UI.menu; UI.menu = function () { const r = shellMenu.apply(this, arguments); if (Shell.swap) Shell.swap(); return r; };
UI.title = function () { const r = shellUI.title.apply(this, arguments); Shell.paint(); if (Shell.swap) Shell.swap(); return r; };
UI.on = function (a, v) { if (a === 'appadd') return Shell.add(); if (a === 'appnew') { const w = Shell.reg && Shell.reg.waiting; Shell.force = true; if (w) w.postMessage('go'); else location.reload(); return; } return shellUI.on.call(this, a, v); };
Shell.boot();
/* Счётчик «сейчас в игре»: случайный номер вкладки, телефон или компьютер, первый ли раз. Имён и адресов нет */
const Here = {
  id: '', tm: 0, first: 0,
  hit(end) { if (this.mine) return; try { localStorage.setItem('tc3d-tab', JSON.stringify({ id: this.id, t: Date.now(), n: this.first })); } catch (e) { } const u = `hit?i=${this.id}&d=${Input.touch || matchMedia('(pointer: coarse)').matches ? 'p' : 'c'}&n=${this.first}${end ? '&e=1' : ''}`; try { if (end && navigator.sendBeacon) navigator.sendBeacon(u); else fetch(u, { method: 'POST', keepalive: true }).catch(() => { }); } catch (e) { } },
  go() { clearInterval(this.tm); if (document.hidden) return this.hit(1); this.hit(); this.tm = setInterval(() => this.hit(), 25000); },
  /* Пять быстрых нажатий на слово «Настройки» открывают экран автора игры */
  tap(e) { const h = e.target.closest && e.target.closest('h2'); if (!h || UI.cur !== 'settings') return; const t = Date.now(); this.taps = (this.taps || []).filter(x => t - x < 3000); this.taps.push(t); if (this.taps.length < 5) return; this.taps = []; UI.admin(); },
  skip(v) { if (v && !this.mine) this.hit(1); this.mine = !!v; try { localStorage.setItem('tc3d-mine', v ? '1' : ''); } catch (x) { } if (!v) this.go(); },
  boot() {
    if (!Shell.on) return; $('#screen').addEventListener('click', e => this.tap(e)); this.id = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
    try { this.first = localStorage.getItem('tc3d-was') ? 0 : 1; localStorage.setItem('tc3d-was', '1'); const l = JSON.parse(localStorage.getItem('tc3d-tab') || 'null'); if (l && /^[a-f0-9]{16}$/.test(l.id) && Date.now() - l.t < 18e5) { this.id = l.id; this.first = l.n ? 1 : 0; } this.mine = localStorage.getItem('tc3d-mine') === '1'; } catch (e) { }
    this.go(); document.addEventListener('visibilitychange', () => this.go()); addEventListener('pagehide', () => { clearInterval(this.tm); this.hit(1); });
  }
};
Here.boot();
/* ============================ ПОИСК СОПЕРНИКА ============================ */
/* Все, у кого открыта игра, стоят в общем зале (lobby). Кто нажал «играть», получает метку «ищу». Пары складываются
   одинаково у всех: ищущих сортируем по номеру и берём по двое. Первый открывает комнату и зовёт второго.
   Сначала ищем такой же режим, через 15 секунд — любой. За 50 секунд никого не нашли — выходит бот. */
const Finder = {
  on: false, busy: false, t0: 0, o: null, ban: {}, WAIT: 50, ANY: 15, seen: '', seenT: 0, foeN: '', msg: '',
  tags() { return this.on && !this.busy ? { fk: this.o.key, fa: this.any ? 1 : null } : { fk: null, fa: null }; },
  get left() { return Math.max(0, Math.ceil(this.WAIT - (Net.now() - this.t0) / 1000)); },
  /* Где людей искать негде (игра открыта файлом или без интернета), сразу играем с ботом */
  get able() { return (/^http/.test(location.protocol) || !!(window.claude && window.claude.use)) && navigator.onLine !== false; },
  start(o) {
    if (this.on) return; if (!this.able) return o.bot(); if (!save.seenHelp) { save.seenHelp = 1; persist(); UI.ctx.after = () => this.start(o); UI.help(); return; }
    Net.leave(true); Net.bar(); this.on = true; this.busy = false; this.any = false; this.o = o; this.t0 = Net.now(); this.ban = {}; this.seen = ''; this.foeN = ''; App.demo(); UI.find();
    Net.connect().then(ok => { if (!this.on || this.o !== o) return; if (!ok) { this.bot('Сеть сейчас недоступна, выходит бот'); return; } Net.say(); this.look(); });
  },
  stop() { const was = this.on; this.on = this.busy = false; this.any = false; if (was) Net.say(); },
  cancel() { this.stop(); if (Net.auto) Net.leave(true); UI.play(); },
  bot(t) { const o = this.o; this.stop(); if (Net.auto) Net.leave(true); if (!o) return; if (t) Net.bar(t, '', '', 4000); o.bot(); },
  tick() {
    if (!this.on) return; const t = Net.now(); if (UI.cur !== 'find') { /* ушёл на другой экран */ if (!App.busy) { this.stop(); if (Net.auto) Net.leave(true); } return; } if (this.busy) { if (t - this.bt > 11000) this.fail(); else return; }
    if (t - (this.pt || 0) < 250) return; this.pt = t; if (document.hidden) { if (!this.hid) this.hid = t; if (t - this.hid > 4000) { this.cancel(); return; } } else this.hid = 0;
    if (!this.any && t - this.t0 > this.ANY * 1000) { this.any = true; Net.say(); } const e = $('#fleft'); if (e) e.textContent = this.left; if (this.left <= 0) { this.bot('Соперник не нашёлся, выходит бот'); return; } this.look();
  },
  /* Кто с кем в паре: у всех получается один и тот же ответ */
  mate() {
    const L = Net.lobby, me = L && L.me; if (!me) return null; const A = Net.crowd.filter(p => p.d.st === 'find' && typeof p.d.fk === 'string' && p.id !== me && !(this.ban[p.id] > Net.now())).map(p => ({ id: p.id, k: p.d.fk, a: !!p.d.fa, p })).concat({ id: me, k: this.o.key, a: this.any }).sort((a, b) => a.id < b.id ? -1 : 1), used = new Set();
    for (const strict of [1, 0]) for (const x of A) { if (used.has(x.id)) continue; const y = A.find(q => q.id > x.id && !used.has(q.id) && (strict ? q.k === x.k : q.a && x.a)); if (!y) continue; used.add(x.id); used.add(y.id); if (x.id === me) return { p: y.p, first: true }; if (y.id === me) return { p: x.p, first: false }; } return null;
  },
  look() {
    const e = $('#fcrowd'); if (e && this.on) { const n = Net.here.length; e.textContent = n ? `Сейчас в игре ещё ${n} ${plural(n, 'человек', 'человека', 'человек')}` : 'Сейчас в игре больше никого нет, но кто-то может зайти'; } if (!this.on) return this.hint(); if (this.busy || !Net.lobby) return;
    const m = this.mate(), k = m ? m.p.id + m.first : ''; if (k !== this.seen) { this.seen = k; this.seenT = Net.now(); return; } if (!m || !m.first || Net.now() - this.seenT < 500) return; this.host(m.p);
  },
  async host(p) {
    this.lock(p); Net.auto = { key: this.o.key, to: p.id }; Net.set = { mode: 'vs', court: this.o.court, fmt: this.o.fmt, lv: 1 }; await Net.create(); if (!this.on || !Net.room || !Net.lobby) { if (this.on) this.fail(); return; } Net.lobby.send({ inv: { to: p.id, code: Net.code, a: 1 } });
  },
  async called(code, p) {
    if (!this.on || this.busy || this.last === code || !/^[a-z0-9]{4,8}$/.test(code)) return; this.last = code; this.lock(p); Net.auto = { key: this.o.key, to: p.id }; Net.host = false; await Net.enter(code); if (this.on && !Net.room) this.fail();
  },
  lock(p) { this.busy = true; this.bt = Net.now(); this.bid = p.id; this.foeN = nk(p.d.nm, 12) || 'Игрок'; if (UI.cur === 'find') UI.find(true); },
  fail() { this.ban[this.bid] = Net.now() + 8000; this.busy = false; this.seen = ''; this.foeN = ''; Net.leave(true); if (Net.lobby) Net.lobby.send({ inv: null }); if (!Net.link) Net.connect().then(() => Net.say()); Net.say(); if (UI.cur === 'find') UI.find(true); },
  /* Второй пришёл в комнату: хозяин сразу начинает */
  met() { if (this.on && this.busy && Net.host && Net.C.size && !(App.match && App.match.o.net)) { Net.start(); if (Net.lobby) Net.lobby.send({ inv: null }); } },
  /* Кто-то ищет игру, а этот человек просто в меню: предложим сыграть */
  hint() {
    const p = Net.crowd.find(x => x.d.st === 'find' && FIND[x.d.fk] && !x.own), idle = !Net.room && ['menu', 'play', 'net', 'bots'].includes(UI.cur) && !(App.match && App.match.mode !== 'demo'); if (p && idle) { if (this.hk !== p.id) { this.hk = p.id; this.hj = p.d.fk; Net.bar(`${nk(p.d.nm, 12)} ищет соперника`, 'Сыграть', 'findjoin'); Snd.click(); } } else if (this.hk) { this.hk = ''; if ($('#netmsg [data-act=findjoin]')) Net.bar(); }
  }
};
/* Режимы, где сначала ищем человека: что играть с человеком и что делать, если никого нет */
const FIND = {
  duel: () => ({ n: 'Дуэль', d: 'до 7 очков', fmt: 'tb', court: DUEL[duelOf(save.cups)].court, bot: () => findOn.call(UI, 'duel') }),
  onegame: () => ({ n: 'Один гейм', d: 'счёт 15, 30, 40', fmt: 'game', court: unlockedCourt(save.last.court) ? save.last.court : 'hard', bot: () => findOn.call(UI, 'onegame') }),
  start: () => ({ n: 'Быстрый матч', d: fmtById(save.last.fmt).n, fmt: save.last.fmt, court: unlockedCourt(save.last.court) ? save.last.court : 'hard', bot: () => findOn.call(UI, 'start') })
};
const findOn = UI.on; UI.on = function (a, v) {
  const go = k => Net.room && !Net.auto && a !== 'findgo' && a !== 'findjoin' ? FIND[k]().bot() : /* ждёт друзей в комнате: играет с ботом и не теряет её */ Finder.start(Object.assign({ key: k }, FIND[k]()));
  if (FIND[a] && !(a === 'start' && this.flowKind === 'two')) return go(a);
  switch (a) { case 'findgo': return go(FIND[v] ? v : 'onegame'); case 'findjoin': Net.bar(); return go(FIND[Finder.hj] ? Finder.hj : 'onegame'); case 'findbot': return Finder.bot(''); case 'findoff': return Finder.cancel(); }
  return findOn.call(this, a, v);
};
Object.assign(UI, {
  find(keep) {
    const o = Finder.o, nm = Finder.foeN; this.show('find', `<div class="findbox"><p class="fmode">${esc(o.n)}<small>${esc(o.d)}</small></p>${nm ? `<h2>Соперник найден!</h2><p class="fname">${esc(nm)}</p><p>Выходим на корт…</p>` : `<h2>Ищем соперника</h2><p class="fclock"><b id="fleft">${Finder.left}</b><span>секунд</span></p><p id="fcrowd">Подключаемся…</p><p>Если никто не найдётся, выйдет бот.</p>`}<div class="pair">${nm ? '' : btn('findbot', 'Играть с ботом сейчас', 'main')}${btn('findoff', 'Отмена', 'ghost')}</div></div>`); if (!nm) Finder.look();
  }
});
/* Зал открываем сразу после запуска: так видно, кто в игре, и заодно просыпается сервер */
const bootFind = App.boot; App.boot = async function () { const r = await bootFind.apply(this, arguments); if (/^http/.test(location.protocol) && !(window.claude && window.claude.use) && !Net.link) setTimeout(() => { if (!Net.link) Net.connect(); }, 1500); return r; };
const menuFind = UI.menu; UI.menu = function () { const r = menuFind.apply(this, arguments); if (Net.lobby && !Finder.on) { Net.say(); Finder.hk = ''; Finder.hint(); } return r; };
/* Премиум-магазин. Открыт, только когда подключена оплата. Режим demo (страница автора): всё выдаётся без денег, чтобы проверить вещи */
const Prem = {
  get mode() { return PM.mode; }, set mode(v) { PM.mode = v; }, get on() { return !!this.mode; },
  by: id => PREM.find(x => x.id === id), money: p => p.toFixed(2).replace('.', ',') + ' $', own: x => x.it.every(([k, i]) => Meta.has(k, i)),
  sum: x => PREM.filter(q => q.set === x.set && !q.all).reduce((a, q) => a + q.p, 0), off(x) { return Math.round((1 - x.p / this.sum(x)) * 100); },
  pic(x) { const S = x.all ? ['kits', 'rackets', 'balls'] : [x.it[0][0]].concat(x.it.length > 4 ? ['shoes'] : []); return S.map(k => { const i = x.it.find(q => q[0] === k)[1]; return `<span>${k === 'rackets' ? ICON.models(MODELS[x.it.find(q => q[0] === 'models')[1]]).replace(/#[0-9a-f]{6}/i, m => m) : ICON[k](Meta.LISTS[k][i])}</span>`; }).join(''); },
  card(x) { const own = this.own(x); return `<button class="prm ${x.all ? 'big' : ''}" style="--a:${x.c[0]};--b:${x.c[1]};--t:${x.c[2]}" data-act="prem" data-arg="${x.id}"><span class="ppic">${this.pic(x)}</span><span class="ptx"><b>${x.n}</b><small>${x.d}</small></span><span class="ppr">${own ? '<em>Уже ваше</em>' : `${x.all ? `<s>${this.money(this.sum(x))}</s><i>−${this.off(x)}%</i>` : ''}<em>${this.money(x.p)}</em>`}</span></button>`; },
  note() { return this.mode === 'demo' ? '<p class="pdemo"><b>Проверка магазина.</b> Деньги не списываются: вещи выдаются сразу, чтобы автор посмотрел на них.</p>' : ''; },
  page() { return `${this.note()}<h3 class="sech">Наборы со скидкой <small>выгоднее, чем по отдельности</small></h3><div class="prems two">${PREM.filter(x => x.all).map(x => this.card(x)).join('')}</div>${['bolt', 'dragon'].map(s => `<h3 class="sech">Коллекция «${PREM.find(x => x.set === s && x.all).n.replace(/[^«]*«|»/g, '')}»</h3><div class="prems">${PREM.filter(x => x.set === s && !x.all).map(x => this.card(x)).join('')}</div>`).join('')}<p class="shopnote">Если вам нет 18 лет, покупку делают родители. Премиум-вещи не делают сильнее.</p>`; },
  teaser() { if (!this.on) return ''; const x = PREM.filter(q => q.all && !this.own(q)); return x.length ? `<h3 class="sech">Премиум-набор</h3><div class="prems two">${x.map(q => this.card(q)).join('')}</div>` : ''; },
  give(x) { for (const [k, i] of x.it) if (!save.own[k].includes(i)) save.own[k].push(i); for (const [k, i] of x.it) Meta.wear(k + ':' + i); Meta.check(); persist(); Snd.jingle(true); }
};
/* Цвет ракетки на значке берём свой, а не надетый */
ICON.premRacket = (r, m) => { const was = RACKETS[save.me.racket], w = save.me.racket; save.me.racket = r; try { return ICON.models(m); } finally { save.me.racket = w; } };
Prem.pic = function (x) { const f = k => (x.it.find(q => q[0] === k) || [0, 0])[1], S = x.all ? ['kits', 'rackets', 'balls'] : x.it[0][0] === 'kits' ? ['kits', 'shoes'] : x.it[0][0] === 'balls' ? ['balls', 'fx'] : ['rackets']; return S.map(k => `<span>${k === 'rackets' ? ICON.premRacket(f('rackets'), MODELS[f('models')]) : ICON[k](Meta.LISTS[k][f(k)])}</span>`).join(''); };
const premOn = UI.on; UI.on = function (a, v) {
  if (a === 'prem') return Prem.on ? this.prem(v) : undefined; if (a === 'prembuy') { const x = Prem.by(v); if (!x || Prem.mode !== 'demo' || Prem.own(x)) return; Prem.give(x); Buddy.do('fist', 2); return this.prem(v); } return premOn.call(this, a, v);
};
UI.prem = function (id) {
  const x = Prem.by(id || this.pmId); if (!x) return this.shop(); this.pmId = x.id; this.shopTab = 'prem'; const own = Prem.own(x), F = {}; x.it.forEach(([k, i]) => { F[k] = i; }); App.demo();
  this.show('item', head('', 'shop') + `<div class="panel pickpanel itp pmi" style="--rc:${x.c[0]}"><p class="lbl">Премиум${x.all ? ` · скидка ${Prem.off(x)}%` : ''}</p><h3>${x.n}</h3><ul class="pml">${x.it.map(([k, i]) => `<li><span class="pic">${k === 'models' ? ICON.premRacket(F.rackets, MODELS[i]) : ICON[k](Meta.LISTS[k][i])}</span><small>${k === 'models' ? 'Узор и струны' : KIND[k]}</small></li>`).join('')}</ul>${own ? '<p><b>Уже ваше и надето. Поменять можно в раздевалке.</b></p>' : `<p class="pmp">${x.all ? `<s>${Prem.money(Prem.sum(x))}</s>` : ''}<b>${Prem.money(x.p)}</b></p><p>Меняет только внешний вид. Если вам нет 18 лет, покупку делают родители.</p>${Prem.note()}${btn('prembuy', Prem.mode === 'demo' ? 'ПОЛУЧИТЬ ДЛЯ ПРОВЕРКИ' : 'КУПИТЬ', 'main wide', x.id)}`}</div>`, 'scr-pick');
  const m = App.me(), g = Object.assign({}, m.gear); for (const [k, s] of [['models', 'model'], ['shoes', 'shoes'], ['socks', 'socks'], ['hats', 'hat'], ['fx', 'fx'], ['auras', 'aura']]) if (F[k] !== undefined) g[s] = F[k]; App.setPreview(m.ch, F.kits === undefined ? m.kit : F.kits, F.rackets === undefined ? m.racket : F.rackets, F.bands === undefined ? m.band : F.bands, g); App.preview(true); const k = F.fx !== undefined ? 'fx' : F.auras !== undefined ? 'auras' : ''; if (k) App.pv = { k, q: Meta.LISTS[k][F[k]], t: 1 };
};
/* ============================ РЕЖИМ АВТОРА ============================ */
/* Вход по ключу, который проверяет сервер. Открывает все вещи, теннисистов и корты на этом устройстве и показывает,
   кто сейчас в игре. К тому, кто ищет соперника, можно подключиться сразу, остальным уходит приглашение: человек сам решает */
const playing = () => { const m = App.match; return !!(m && m.o && m.mode !== 'demo' && !m.o.net && !m.ended && !m.o.demo); };
/* Подарки и ивенты от автора: приходят с сервера, у каждого игрока применяются на его устройстве */
const EVN = { cups: 'Кубки', coins: 'Монеты', xp: 'Опыт', all: 'Кубки, монеты и опыт', gift: 'Подарок каждому' };
const GE = {
  e: null, to: 0,
  get on() { return this.e && Date.now() < this.to ? this.e : null; },
  x(k) { const e = this.on; return e && (e.k === k || e.k === 'all') ? e.x : 1; },
  xp(L) { const x = this.x('xp'), n = L.reduce((a, q) => a + q[1], 0); if (x > 1 && n) L.push(['Ивент ×' + x, n * (x - 1), 1]); },
  name(e) { return e.h || (e.k === 'gift' ? 'Подарок каждому' : `${EVN[e.k]} ×${e.x}`); },
  left() { const m = Math.max(1, Math.ceil((this.to - Date.now()) / 6e4)); return m >= 2880 ? `ещё ${Math.floor(m / 1440)} ${plural(Math.floor(m / 1440), 'день', 'дня', 'дней')}` : m >= 60 ? `ещё ${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ''}` : `ещё ${m} мин`; },
  items(v) { if (typeof v !== 'string') return []; const [k, n] = v.split(':'); if (k === 'set') { const q = PREM.find(x => x.id === n); return q ? q.it.map(([k, i]) => ({ k, i })) : []; } const q = Object.hasOwn(Meta.LISTS, k) && Meta.LISTS[k][+n]; return q && !q.mix && !q.mine && (q.price || q.src) ? [{ k, i: +n }] : []; },
  set(e, left) { const was = this.on ? this.e.id : '', ok = e && EVN[e.k] && e.k !== undefined; this.e = ok ? { id: String(e.id), k: e.k, x: e.x === 3 ? 3 : 2, h: String(e.h || '').slice(0, 40), g: e.g } : null; this.to = ok ? Date.now() + num(left, 0, 2592e5) : 0; if (this.on && this.e.k === 'gift') this.take(Object.assign({}, this.e.g, { id: this.e.id }), this.name(this.e)); if ((this.on ? this.e.id : '') !== was) this.paint(); },
  paint() { if (UI.cur === 'menu' && $('#reward').hidden) UI.keep(() => UI.menu()); },
  msg(m) { if (m.t === 'e') return this.set(m.e, m.e && m.e.left); if (m.g && typeof m.g === 'object') this.take(m.g, 'Подарок от автора игры'); },
  /* Один подарок засчитывается один раз */
  take(g, h) { const id = String(g.id || ''); save.gid = Array.isArray(save.gid) ? save.gid : []; if (!id || save.gid.includes(id)) return; save.gid.unshift(id); save.gid.length = Math.min(save.gid.length, 60); this.give({ c: num(g.c, 0, 5000), m: num(g.m, 0, 50000), x: num(g.x, 0, 20000), it: g.it, t: g.t }, h); },
  give(g, h) {
    const it = [], raw = ADM.raw, N = k => Math.round(g[k] || 0), c = N('c'), m = N('m'), x = N('x'); ADM.raw = true; try {
      if (c) { save.cups = Math.max(0, save.cups + c); save.cupsBest = Math.max(save.cupsBest, save.cups); if (c > 0) it.push({ cup: c }); } if (m) { save.coins = Math.max(0, save.coins + m); if (m > 0) it.push({ c: m }); } for (const q of this.items(g.it)) it.push(Prog.give(q)); if (x > 0) { it.push({ xpn: x }); Prog.add(x); }
    } finally { ADM.raw = raw; } const t = String(g.t || '').slice(0, 80); if (it.length || t) Prog.queue.unshift({ h, s: t, items: it }); Meta.check(); persist(); if (['menu', 'play', 'profile', 'shop', 'events', 'pass', 'quests', 'settings', 'admin'].includes(UI.cur)) UI.reward();
  }
};
setInterval(() => { const on = !!GE.on; if (on !== GE.was) { GE.was = on; GE.paint(); } const e = on && $('.hev small'); if (e) { const s = GE.left(); if (e.textContent !== s) e.textContent = s; } }, 5000);
const Adm = {
  s: null, err: '', wait: false, sent: {}, ask: 0,
  state(p) { const d = p.d; return d.st === 'find' ? ['find', 'ищет соперника'] : d.st === 'busy' || d.st === 'room' ? ['busy', 'играет с человеком'] : d.pl ? ['bot', 'играет с ботом'] : ['menu', 'в меню']; },
  get list() { const o = { find: 0, menu: 1, bot: 2, busy: 3 }; return Net.here.map(p => ({ p, s: this.state(p) })).sort((a, b) => o[a.s[0]] - o[b.s[0]]); },
  code: '',
  /* Секрет этого телефона: создаётся, когда автор открыл экран входа. Серверу известен только его отпечаток */
  get dev() { let s = ''; try { s = localStorage.getItem('tc3d-dev') || ''; if (!/^[a-f0-9]{48}$/.test(s)) { s = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('tc3d-dev', s); } } catch (e) { } return s; },
  F: {}, E: { k: 'cups', x: 2, h: 3 }, say: '',
  /* Действие автора: сервер проверяет ключ или телефон при каждом запросе */
  async post(o) { const k = ADM.key, a = k.startsWith('dev:') ? { dev: k.slice(4) } : { key: k }; try { const r = await fetch('admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign(a, o)), cache: 'no-store' }); const j = await r.json(); if (r.status === 200 && j.ok) { this.s = j.s; this.ev = j.ev; return j; } } catch (e) { } return null; },
  read() { for (const k of ['c', 'm', 'x', 'it', 't', 'h']) { const e = $('#af-' + k); if (e) this.F[k] = k.length < 2 && k !== 't' && k !== 'h' ? Math.round(+e.value) || 0 : e.value.trim(); } return this.F; },
  get full() { const f = this.F; return !!(f.c || f.m || f.x || f.it || f.t); },
  async gift() {
    const f = this.read(), to = this.to; if (this.busy) return; if (!this.full) { this.err = 'Выбери, что подарить.'; return UI.admgift(); } this.err = '';
    if (to === 'me') { this.F = {}; this.say = 'Готово, начислено тебе.'; UI.admin(true); return GE.give(f, 'Подарок самому себе'); }
    this.busy = true; const j = await this.post({ a: 'gift', to, no: Net.lobby && Net.lobby.me, g: { c: f.c, m: f.m, x: f.x, it: f.it, t: f.t } }); this.busy = false; if (UI.cur !== 'admgift') return; if (!j) this.err = 'Сервер не ответил. Попробуй ещё раз.'; else if (!j.n) this.err = to === 'all' ? 'Сейчас некому: в игре никого нет.' : 'Не дошло: игрок вышел или у него старая версия игры.'; else { this.F = {}; this.say = to === 'all' ? `Подарок получили: ${j.n}.` : `${this.nm}: подарок отправлен.`; return UI.admin(true); } UI.admgift();
  },
  async start() {
    const f = this.read(), E = this.E; if (this.busy) return; if (E.k === 'gift' && !this.full) { this.err = 'Выбери, что подарить.'; return UI.admev(); } this.err = ''; this.busy = true; const o = { k: E.k, x: E.x, h: f.h || '', g: E.k === 'gift' ? { c: f.c, m: f.m, x: f.x, it: f.it, t: f.t } : null }, j = await this.post(Object.assign({ a: 'event', left: E.h * 36e5 }, o)); this.busy = false;
    if (!j || !j.n) { this.err = 'Сервер не ответил. Попробуй ещё раз.'; if (UI.cur === 'admev') UI.admev(); return; } this.F = {}; this.say = 'Ивент запущен.'; this.hold(Object.assign(o, { id: j.ev.id, to: Date.now() + j.ev.left })); GE.set(j.ev, j.ev.left); if (UI.cur === 'admev') UI.admin(true);
  },
  async stop() { const j = await this.post({ a: 'stop' }); this.say = j ? 'Ивент остановлен.' : 'Сервер не ответил. Попробуй ещё раз.'; if (j) { this.hold(null); GE.set(null); } if (UI.cur === 'admin') UI.admin(true); },
  hold(o) { try { o ? localStorage.setItem('tc3d-ev', JSON.stringify(o)) : localStorage.removeItem('tc3d-ev'); } catch (e) { } },
  /* Сервер перезапустился и забыл ивент, а он ещё идёт: телефон автора напоминает */
  async back() { let o = null; try { o = JSON.parse(localStorage.getItem('tc3d-ev') || 'null'); } catch (e) { } if (!o) return; if (!(o.to - Date.now() > 6e4)) return this.hold(null); await this.post({ a: 'event', id: o.id, k: o.k, x: o.x, h: o.h, g: o.g, left: o.to - Date.now() }); },
  async login(key) {
    key = String(key || '').trim(); const dv = key.startsWith('dev:'); if (this.wait || !key) return; this.wait = true; this.err = ''; let c = 0, j = null; try { const r = await fetch('admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dv ? { dev: key.slice(4) } : { key }), cache: 'no-store' }); c = r.status; j = await r.json(); } catch (e) { } this.wait = false; this.ask = Date.now();
    if (c === 200 && j && j.ok) { const first = !ADM.on; this.s = j.s; this.ev = j.ev; ADM.on = true; ADM.key = key; if (!j.ev) this.back(); PM.mode = 'demo'; try { localStorage.setItem('tc3d-adm', key); } catch (e) { } if (first) { Here.skip(true); Snd.jingle(true); } }
    else if (dv && c === 403) { this.code = j && j.code || ''; this.err = this.chk ? 'Этот телефон ещё не подключён.' : ''; if (ADM.on) this.out(); }
    else { this.err = dv && c === 404 ? '' : c === 403 ? 'Ключ не подошёл.' : c === 429 ? 'Слишком много попыток. Подожди минуту.' : c === 404 ? 'На сервере ещё не задан ключ автора.' : 'Сервер не отвечает. Попробуй ещё раз.'; if (c === 403 && ADM.on) this.out(); } this.chk = false; if (UI.cur === 'admin') UI.admin(true); else if (ADM.on && UI.cur === 'menu' && !$('.admb')) UI.menu();
  },
  out() { ADM.on = false; ADM.key = ''; this.s = null; const m = document.querySelector('meta[name="tc3d-shop"]'); PM.mode = m && m.content === 'demo' ? 'demo' : ''; try { localStorage.removeItem('tc3d-adm'); } catch (e) { } if (!unlockedChar(save.me.char)) save.me.char = 'leo'; for (const k in Meta.SLOT) { const s = Meta.SLOT[k]; if (k !== 'shorts' && k !== 'tops' && !Meta.has(k, save.me[s])) save.me[s] = 0; } persist(); },
  call(id) { const t = Date.now(), p = Net.here.find(x => x.id === id); if (!p) return UI.admin(true); const s = this.state(p)[0]; if (s === 'busy') return; if (s === 'find') return UI.on('findgo', FIND[p.d.fk] ? p.d.fk : 'onegame'); if (t - (this.sent[id] || 0) < 60000) return; this.sent[id] = t; return UI.on('netcall', id); },
  any() { const L = this.list.filter(x => x.s[0] !== 'busy'); if (!L.length) return; const f = L.filter(x => x.s[0] === 'find'), q = f.length ? f : L; return this.call(q[Math.floor(Math.random() * q.length)].p.id); },
  tick() {
    const k = playing() ? 1 : 0; if (k !== this.pk) { this.pk = k; if (Net.lobby) Net.say(); } if (UI.cur !== 'admin' || !ADM.on) return; if (Date.now() - this.ask > 20000) this.login(ADM.key); const z = JSON.stringify(this.list.map(x => [x.p.id, x.p.d.nm, x.s[0], Date.now() - (this.sent[x.p.id] || 0) < 60000])); if (z !== this.z) { this.z = z; UI.admin(true); }
  }
};
setInterval(() => Adm.tick(), 1000);
/* Сервер перезапустился: возвращаемся в общий зал сами, чтобы игрок снова был виден и получал подарки */
setInterval(() => { if (Net.lobby) { Net.was1 = 1; return; } if (!Net.was1 || document.hidden || Net.room || Net.busy || Net.joining || Net.link && Net.link !== LinkServer) return; Net.link = null; Net.connect(); }, 15000);
/* Автор уже показывал код: при запуске проверяем, не подключили ли телефон */
setTimeout(() => { let s = ''; try { s = localStorage.getItem('tc3d-dev') || ''; } catch (e) { } if (s && !ADM.on && Shell.on) Adm.login('dev:' + s); }, 4000);
UI.admin = function (keep) {
  if (!keep) { App.demo(); Adm.err = Adm.say = ''; if (!Net.link) Net.connect(); Adm.login(ADM.on ? ADM.key : 'dev:' + Adm.dev); } const sc = keep && $('.adm'), top = sc ? sc.scrollTop : 0, skip = `<button class="btn ghost" data-act="admskip">${Here.mine ? 'Этот телефон не считается. Считать снова' : 'Не считать этот телефон'}</button>`;
  if (!ADM.on) { if (keep && $('#admkey') && document.activeElement === $('#admkey') && !Adm.err) return; const v = $('#admkey') ? $('#admkey').value : ''; this.show('admin', head('Вход автора', 'settings') + `<div class="panel adm"><h3>Код этого телефона</h3><p class="acode">${Adm.code || 'Спрашиваем сервер…'}</p><p>Сервер впустит этот телефон, когда код добавят в его настройки.</p><div class="pair">${btn('admcopy', 'Скопировать код', 'main', '', Adm.code ? '' : 'disabled')}${btn('admchk', 'Проверить')}</div><h3>Или войти по ключу</h3><label for="admkey">Ключ ADMIN_KEY</label><input id="admkey" type="password" maxlength="200" autocomplete="off" autocapitalize="off" spellcheck="false">${Adm.err ? `<p class="aerr" role="alert">${Adm.err}</p>` : ''}<div class="pair">${navigator.clipboard && navigator.clipboard.readText ? btn('admpaste', 'Вставить ключ') : ''}${btn('admin', 'Войти')}</div>${skip}</div>`); $('#admkey').value = v; return; }
  const L = Adm.list, S = Adm.s, n = x => L.filter(q => q.s[0] === x).length, num1 = (v, t) => `<div class="num"><b>${v}</b><span>${t}</span></div>`;
  this.show('admin', head('Панель автора') + `<div class="adm"><section class="panel"><div class="nums">${num1(L.length, 'сейчас в игре, кроме тебя')}${num1(n('find'), 'ищут соперника')}${num1(n('bot') + n('busy'), 'играют матч')}${S ? num1(S.today.visits, 'посещений сегодня') + num1(S.today.fresh, 'новых сегодня') : ''}</div>${Adm.say ? `<p class="asay" role="status">${esc(Adm.say)}</p>` : ''}${btn('admany', 'Сыграть со случайным игроком', 'main wide', '', L.some(x => x.s[0] !== 'busy') ? '' : 'disabled')}</section>
    <section class="panel"><h3>Подарки</h3><p>Кубки, монеты, опыт и вещи.</p><div class="pair">${btn('admg', 'Себе', 'main', 'me')}${btn('admg', 'Всем, кто в игре', '', 'all', L.length ? '' : 'disabled')}</div></section>
    <section class="panel"><h3>Ивент</h3>${GE.on ? `<p><b>${esc(GE.name(GE.on))}</b>, ${GE.left()}</p>${btn('admevoff', 'Остановить ивент', 'wide')}` : `<p>Удвой награды на время или раздай подарок всем, кто зайдёт.</p>${btn('admevo', 'Запустить ивент', 'main wide')}`}</section>
    <section class="panel"><h3>Кто сейчас в игре</h3>${L.length ? `<ul class="herel">${L.map(x => { const b = x.s[0], w = Date.now() - (Adm.sent[x.p.id] || 0) < 60000; return `<li><b>${esc(nk(x.p.d.nm, 12) || 'Игрок')}</b><span class="a-${b}">${x.s[1]}</span>${b === 'busy' ? '' : b !== 'find' && w ? '<em>Позвали</em>' : btn('admcall', b === 'find' ? 'Сыграть' : 'Позвать', b === 'find' ? 'main' : '', x.p.id)}${x.p.d.gv ? btn('admg', 'Подарить', '', x.p.id) : ''}</li>`; }).join('')}</ul>` : '<p>Пока никого. Как только кто-то откроет игру, он появится здесь.</p>'}</section>
    ${S && S.last.length ? `<section class="panel"><h3>Последние посещения</h3><ul class="log">${S.last.slice(0, 12).map(v => `<li><span>${esc(v.came)}<small>${v.device}${v.first ? ' · впервые' : ''}</small></span><b>${v.left ? 'до ' + esc(v.left.split(', ').pop()) : 'в игре'}</b></li>`).join('')}</ul></section>` : ''}<div class="pair">${skip}${btn('admout', 'Выйти из режима автора', 'ghost')}</div></div>`);
  const e = $('.adm'); if (e) e.scrollTop = top;
};
/* --- счётчики подарка --- */
const AF = { c: ['Кубки', 25], m: ['Монеты', 100], x: ['Опыт', 100] };
const admForm = self => { const f = Adm.F, o = (v, t) => `<option value="${v}"${f.it === v ? ' selected' : ''}>${esc(t)}</option>`; return Object.keys(AF).map(k => `<div class="acnt"><label for="af-${k}">${AF[k][0]}</label><button class="btn" data-act="admstep" data-arg="${k}:-1" aria-label="${AF[k][0]}: меньше">−</button><input id="af-${k}" type="number" inputmode="numeric" value="${f[k] || 0}"${self ? '' : ' min="0"'}><button class="btn" data-act="admstep" data-arg="${k}:1" aria-label="${AF[k][0]}: больше">+</button></div>`).join('') + `<label for="af-it">Вещь</label><select id="af-it">${o('', 'Без вещи')}<optgroup label="Наборы">${PREM.filter(q => q.all).map(q => o('set:' + q.id, q.n)).join('')}</optgroup>${Object.keys(Meta.LISTS).map(k => { const L = Meta.LISTS[k].map((q, i) => [q, i]).filter(([q]) => q.price > 0 && !q.mix && !q.mine); return L.length ? `<optgroup label="${KIND[k]}">${L.map(([q, i]) => o(k + ':' + i, q.n)).join('')}</optgroup>` : ''; }).join('')}</select><label for="af-t">Сообщение игроку</label><input id="af-t" maxlength="80" autocomplete="off" value="${esc(f.t || '')}" placeholder="Например: спасибо за игру!">`; };
const admErr = () => Adm.err ? `<p class="aerr" role="alert">${esc(Adm.err)}</p>` : '';
UI.admgift = function () { const me = Adm.to === 'me'; this.show('admgift', head('Подарок', 'admin') + `<div class="adm"><section class="panel"><h3>${me ? 'Себе' : Adm.to === 'all' ? 'Всем, кто в игре' : esc(Adm.nm)}</h3>${me ? `<p>Сейчас кубков: ${save.cups}, монет: ${save.coins}. Чтобы убрать лишнее, поставь число с минусом.</p>` : ''}${admForm(me)}${admErr()}${btn('admsend', me ? 'Начислить' : 'Отправить подарок', 'main wide')}</section></div>`); };
UI.admev = function () { const E = Adm.E, ch = (a, L, v) => `<div class="achs">${L.map(([k, n]) => `<button class="btn${k === v ? ' main' : ''}" data-act="${a}" data-arg="${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>`; this.show('admev', head('Новый ивент', 'admin') + `<div class="adm"><section class="panel"><h3>Что будет</h3>${ch('admek', Object.entries(EVN), E.k)}${E.k === 'gift' ? '<p>Каждый, кто зайдёт в игру за это время, получит подарок один раз.</p>' + admForm(false) : `<h3>Во сколько раз больше</h3>${ch('admex', [[2, '×2'], [3, '×3']], E.x)}`}<h3>Сколько идёт</h3>${ch('admeh', [[1, '1 час'], [3, '3 часа'], [24, '1 день'], [71, '3 дня']], E.h)}<label for="af-h">Название, если хочешь своё</label><input id="af-h" maxlength="40" autocomplete="off" value="${esc(Adm.F.h || '')}" placeholder="Например: Новогодний ивент">${admErr()}${btn('admego', 'Запустить ивент', 'main wide')}</section></div>`); };
const admRe = () => { const e = $('.adm'), t = e ? e.scrollTop : 0; UI.admev(); const n = $('.adm'); if (n) n.scrollTop = t; };
const admOn = UI.on; UI.on = function (a, v) { if (ADM.on) switch (a) {
  case 'admg': { const p = Net.here.find(x => x.id === v); if (v !== 'me' && v !== 'all' && !p) return this.admin(true); Adm.to = v; Adm.nm = p ? nk(p.d.nm, 12) || 'Игрок' : ''; Adm.F = {}; Adm.err = Adm.say = ''; return this.admgift(); }
  case 'admstep': { const [k, d] = v.split(':'), e = $('#af-' + k); if (e) e.value = Math.max(Adm.to === 'me' && this.cur === 'admgift' ? -1e5 : 0, (Math.round(+e.value) || 0) + d * AF[k][1]); return; }
  case 'admsend': return Adm.gift(); case 'admevo': Adm.F = {}; Adm.err = Adm.say = ''; return this.admev(); case 'admevoff': return Adm.stop(); case 'admego': return Adm.start();
  case 'admek': Adm.read(); Adm.E.k = v; Adm.err = ''; return admRe(); case 'admex': Adm.read(); Adm.E.x = +v; return admRe(); case 'admeh': Adm.read(); Adm.E.h = +v; return admRe();
} switch (a) { case 'admin': return Adm.login($('#admkey') && $('#admkey').value); case 'admopen': return this.admin(); case 'admcopy': { const b = $('[data-act=admcopy]'), ok = () => { if (b) b.textContent = 'Скопировано'; }; try { return navigator.clipboard.writeText(Adm.code).then(ok, () => { }); } catch (e) { return; } } case 'admchk': Adm.chk = true; Adm.err = ''; return Adm.login('dev:' + Adm.dev); case 'admpaste': return navigator.clipboard.readText().then(t => { const e = $('#admkey'); if (e) e.value = String(t || '').trim().slice(0, 200); }, () => { }); case 'admcall': return Adm.call(v); case 'admany': return Adm.any(); case 'admskip': Here.skip(!Here.mine); return this.admin(true); case 'admout': Adm.out(); return this.menu(); } return admOn.call(this, a, v); };
const admMenu = UI.menu; UI.menu = function () { const r = admMenu.apply(this, arguments); const ge = UI.cur === 'menu' && GE.on, hp = ge && $('.hplay'); if (hp) hp.insertAdjacentHTML('beforebegin', `<div class="hev"><b>${esc(GE.name(ge))}</b><small>${GE.left()}</small></div>`); const nv = ADM.on && UI.cur === 'menu' && $('.hnav'); if (nv) nv.insertAdjacentHTML('beforeend', `<button class="admb" data-act="admopen"><svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.700 5.800 6.300.800-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.800z"/></svg><b>Автор</b></button>`); return r; };
$('#screen').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'admkey') { e.preventDefault(); UI.on('admin'); } });
/* ============================ ИГРОКИ И «НА ВЫЛЕТ» ============================ */
IC.players = '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-5 3-7 7-7s7 2 7 7M16 4.800a3.500 3.500 0 0 1 0 6.400M18 13.600c2.600.8 4 2.800 4 6.400"/>';
/* Все теннисисты игры: свои и соперники из карьеры, по силе */
const Roster = {
  get list() { const s = new Set(); return CHARS.concat(CAREER.flatMap(t => t.foes)).filter(c => c.id !== 'mine' && !s.has(c.id) && s.add(c.id)).sort((a, b) => this.pow(b) - this.pow(a)); },
  pow: c => c.spd + c.pow + c.acc + c.sta,
  by(id) { return this.list.find(c => c.id === id); },
  met(c) { return Rivals.list().find(x => x.id === c.id); }
};
/* «На вылет»: соперники всё сильнее, одно поражение заканчивает серию */
const Surv = {
  get s() { const d = { n: 0, best: 0, runs: 0 }, v = save.surv; if (!v || typeof v !== 'object' || Array.isArray(v)) save.surv = d; for (const k in d) { const q = Math.floor(+save.surv[k]); save.surv[k] = q >= 0 && isFinite(q) ? Math.min(q, 9999) : 0; } return save.surv; },
  lv: n => clamp(-.95 + n * .17, LV_MIN, LV_MAX),
  foe(n) { const L = Roster.list.filter(c => c.id !== save.me.char).reverse(); return n < L.length ? L[n] : L[L.length - 1 - (n * 5) % Math.min(6, L.length)]; },
  court(n) { const L = COURTS.filter(c => unlockedCourt(c.id)); return L[n % L.length].id; },
  prize: n => 15 + Math.min(n, 15) * 5,
  play() { const n = this.s.n, f = this.foe(n); App.play({ mode: 'match', tag: 'surv', title: `На вылет: соперник ${n + 1}`, court: this.court(n), fmt: fmtById('tb'), level: this.lv(n), players: [App.me(), App.foe(f)], onEnd: m => App.end(m) }); },
  end(m, win, news) {
    const s = this.s; if (win) { const c = this.prize(s.n); s.n++; save.coins += c; news.push(`Серия: ${s.n} ${plural(s.n, 'победа', 'победы', 'побед')} подряд`, `За серию: +${c} ${plural(c, 'монета', 'монеты', 'монет')}`); if (s.n > s.best) { s.best = s.n; news.push('Новый рекорд!'); } return; }
    news.push(s.n ? `Серия закончилась: ${s.n} ${plural(s.n, 'победа', 'победы', 'побед')}. Рекорд: ${s.best}` : 'Серия не началась. Попробуйте ещё раз!'); s.n = 0; s.runs++;
  }
};
const moreUI = { play: UI.play, on: UI.on, show: UI.show };
Object.assign(UI, {
  play() { moreUI.play.call(this); const e = $('.plays'), s = Surv.s; if (e) e.insertAdjacentHTML('afterbegin', `<button class="card c-surv" data-act="surv"><b>На вылет</b><span>Соперники всё сильнее, одно поражение заканчивает серию. ${s.n ? `Серия идёт: ${s.n}.` : ''} ${s.best ? `Рекорд: ${s.best}.` : 'Сколько победите подряд?'}</span></button>`); },
  players(id) {
    App.demo(); const c = id && Roster.by(id);
    if (c) {
      const P = playOf(c), q = Roster.met(c), n = Rank.of(c.id), own = CHARS.some(x => x.id === c.id) && unlockedChar(c.id);
      this.show('players', head(esc(c.name), 'players') + `<div class="split"><div class="panel next">${face(c, 'huge')}<p class="lbl">${c.cc}${n ? ` · № ${n} в мире` : ''} · рост ${c.h.toFixed(2)} м</p>${statBars(c)}${btn('plplay', 'СЫГРАТЬ ПРОТИВ', 'main wide', c.id)}${own && save.me.char !== c.id ? btn('plme', 'Играть этим теннисистом', 'wide', c.id) : ''}</div><div class="panel"><h3>${P.n}</h3><p>${P.d}</p><h4>Как играть против</h4><p>${P.tip}</p><h4>Ваши встречи</h4>${q ? `<p class="huge">${q.w} : ${q.l}</p><ul class="log">${q.h.slice(0, 6).map(h => `<li class="${h[0] ? 'w' : 'l'}"><span>${h[0] ? 'Победа' : 'Поражение'} · ${esc(h[2])}</span><b>${esc(h[1])}</b></li>`).join('')}</ul>` : '<p>Вы ещё не играли.</p>'}</div></div>`); return;
    }
    this.show('players', head('Игроки', 'menu', btn('go', save.mine ? 'Мой теннисист' : 'Создать своего', 'chip', 'creator')) + `<ul class="rivs">${Roster.list.map(x => { const q = Roster.met(x); return `<li><button data-act="player" data-arg="${x.id}">${face(x, 'mid')}<span><b>${esc(x.name)}</b><small>${x.cc} · ${playOf(x).n}${save.me.char === x.id ? ' · вы играете им' : CHARS.some(c => c.id === x.id) && !unlockedChar(x.id) ? ' · откроется в карьере' : ''}</small></span><em>${q ? `${q.w} : ${q.l}` : ''}</em></button></li>`; }).join('')}</ul>`);
  },
  on(a, v) {
    switch (a) {
      case 'surv': return Surv.play();
      case 'player': return this.players(v);
      case 'plplay': { const c = Roster.by(v); if (!c) return; if (c.id === save.me.char) return App.play({ mode: 'match', tag: 'custom', title: 'Против двойника', court: unlockedCourt(save.last.court) ? save.last.court : 'hard', fmt: fmtById(save.last.fmt), level: 1, players: [App.me(), App.foe(c)], onEnd: m => App.end(m) }); save.last.lv = nearLv(Rank.lv(Rank.by[c.id] ? Rank.r(Rank.by[c.id]) : 1300)); return App.versusRival(c); }
      case 'plme': if (CHARS.some(c => c.id === v) && unlockedChar(v)) { save.me.char = v; Rank.note(); persist(); } return this.players(v);
    }
    return moreUI.on.call(this, a, v);
  }
});
/* ============================ ПРОКАЧКА УДАРОВ ============================ */
/* Пять тренировок. Баллы тренировки поднимают уровень удара (0–10), уровень меняет скорость и точность этого удара в матчах против компьютера */
const GYM = [
  { id: 'sv', gym: 1, n: 'Подача', mode: 'serve', max: 10, goal: 'Подайте 10 раз в квадрат', d: 'Тренер стоит рядом с корзиной мячей и не мешает. Целые серии подач, как на настоящей тренировке.', tips: ['Бейте, когда шкала в зелёной зоне.', 'Сначала попадайте, потом цельтесь в мишени.', 'Ведите джойстик вбок, чтобы подать в угол.'], rule: 'В квадрат 5 баллов, в мишень 8, в яблочко 10', zone: 'box', key: 'serve', sp: .012, er: .05 },
  { id: 'sm', gym: 1, n: 'Смэш', mode: 'machine', max: 10, need: 'smash', goal: 'Забейте 10 высоких мячей сверху', d: 'Вы у сетки, а тренер бросает свечи. Мяч нужно бить над головой, пока он не упал.', tips: ['Встаньте под мяч, он должен быть чуть впереди.', 'Нажмите «УДАР» заранее и отпустите: ракетка сама встретит мяч.', 'Ведите джойстик вбок, чтобы забить в угол.'], rule: 'Смэш в корт 6 баллов, в угол 8, глубоко в угол 10', zone: 'deep', key: 'hit', sp: .015, er: .045 },
  { id: 'fh', gym: 1, n: 'Удар справа', mode: 'machine', max: 12, need: 'fh', goal: 'Проведите 12 ударов справа', d: 'Тренер раз за разом бросает мяч вам под правую руку. Это главный удар в теннисе.', tips: ['Мяч должен оказаться справа от вас, на расстоянии руки.', 'Остановитесь перед ударом.', 'Держите кнопку дольше, чтобы ударить глубже и сильнее.'], rule: 'В корт 4 балла, за линию подачи 7, в последние 3,5 метра 10', zone: 'deep', key: 'hit', sp: .009, er: .045 },
  { id: 'bh', gym: 1, n: 'Удар слева', mode: 'machine', max: 12, need: 'bh', goal: 'Проведите 12 ударов слева', d: 'Тренер бросает мяч под левую сторону. Соперники любят играть сюда, поэтому удар слева спасает матчи.', tips: ['Не обегайте мяч: пусть он будет слева от вас.', 'Начинайте замах раньше, чем справа.', 'Тяжело? Бейте топспином, он надёжнее.'], rule: 'В корт 4 балла, за линию подачи 7, в последние 3,5 метра 10', zone: 'deep', key: 'hit', sp: .009, er: .045 },
  { id: 'net', gym: 1, n: 'Игра у сетки', mode: 'machine', max: 12, need: 'volley', goal: 'Отбейте 12 мячей с лёта', d: 'Вы стоите у сетки, мячи летят прямо в вас и по сторонам. Бить нужно сразу, без отскока.', tips: ['Не отходите назад, играйте с лёта.', 'Нажимайте коротко: замах здесь не нужен.', 'Ведите джойстик вбок, подальше от середины.'], rule: 'С лёта в корт 6 баллов, в сторону 8, далеко в угол 10', zone: 'deep', key: 'hit', sp: .009, er: .045 }
];
const Gym = {
  get s() { if (!save.gym || typeof save.gym !== 'object' || Array.isArray(save.gym)) save.gym = {}; for (const g of GYM) { const v = save.gym[g.id]; save.gym[g.id] = num(v, 0, 99999, 0); } return save.gym; },
  cost: l => 70 + l * 35, MAX: 10,
  at(v) { let l = 0; while (l < this.MAX && v >= this.cost(l)) { v -= this.cost(l); l++; } return { l, v: l >= this.MAX ? 0 : Math.floor(v), n: l >= this.MAX ? 0 : this.cost(l) }; },
  of(id) { return this.at(this.s[id]); }, lv() { const o = {}; GYM.forEach(g => { o[g.id] = this.of(g.id).l; }); return o; },
  txt(g, l) { return l ? `Скорость +${Math.round(g.sp * l * 100)}%, ошибки −${Math.round(g.er * l * 100)}%` : 'Пока без прибавки'; },
  done(m) {
    const g = m.D, v = m.pct, a = this.of(g.id), pt = 10 + Math.round(v * .9); this.s[g.id] += pt; const b = this.of(g.id); m.cn = Math.round(v * .15) + (b.l - a.l) * 30; save.coins += m.cn; m.xpL = [[`Тренировка «${g.n}»`, 15 + Math.round(v * .4)]]; if (b.l > a.l) m.xpL.push([`${g.n}: уровень ${b.l}`, 40, 1]); save.st.drills = (save.st.drills || 0) + 1;
    Prog.train(m, 0); Meta.check(); persist(); Snd.jingle(v >= 45); App.menuMusic(); UI.gymEnd(m, { v, pt, a, b });
  }
};
const gymBar = q => `<div class="gbar"><i style="width:${q.n ? q.v / q.n * 100 : 100}%"></i></div>`;
const gymB = { done: Acad.done, spot: Drill.prototype.spot, feed: Drill.prototype.feed, tb: Drill.prototype.trainBounce, strike: Drill.prototype.strike, tip: Drill.prototype.tip, adv: Acad.advice };
Acad.done = function (m) { return m.D.gym ? Gym.done(m) : gymB.done.call(this, m); };
Acad.advice = function (m, v) { const c = {}; if (m.D.gym) { m.lg.forEach(q => { c[q.why] = (c[q.why] || 0) + 1; }); if (c.side > 2) return m.D.id === 'fh' ? 'Мяч часто оказывался слева. Сдвигайтесь левее, чтобы он был справа от вас.' : 'Мяч часто оказывался справа. Сдвигайтесь правее, чтобы он был слева от вас.'; if (c.kind > 2) return m.D.id === 'sm' ? 'Мяч успевал опуститься. Нажимайте «УДАР» раньше, пока мяч высоко.' : 'Мяч успевал отскочить. Идите вперёд и бейте с лёта.'; if (m.D.id === 'sv' && c.wide) return 'Подача надёжная. Теперь отводите прицел к мишеням.'; } return gymB.adv.call(this, m, v); };
Object.assign(Drill.prototype, {
  /* Автобег подводит под нужный удар */
  want() { return { net: { oh: 0 }, fh: { hand: 1 }, bh: { hand: -1 }, sm: this.ball.bounces ? {} : { oh: 2 } }[this.D.id] || {}; },
  spot(p) { const id = this.D.id; return id === 'sm' ? { x: 0, z: 4.4 } : id === 'net' ? { x: 0, z: 3.1 } : gymB.spot.call(this, p); },
  tip() { if (!this.D.gym || this.mode === 'serve') return gymB.tip.call(this); if (this.tr.n > 2) return; const e = $('#hint'); e.hidden = false; e.textContent = { sm: 'Бейте над головой, пока мяч не упал', fh: 'Пусть мяч будет справа от вас', bh: 'Пусть мяч будет слева от вас', net: 'Бейте с лёта, без отскока' }[this.D.id]; },
  feed() {
    const D = this.D; if (!D.gym || this.mode !== 'machine') return gymB.feed.call(this); if (this.stT < (this.gap || .9)) return; const b = this.ball, n = this.tr.n / D.max; b.hidden = false; b.held = false; b.cut = true; b.roll = false; this.serveLive = false; this.rally = 0; b.x = rnd(-.5, .5); b.y = 1.1; b.z = -COURT.L + .3; this.ht = null;
    const o = D.id === 'sm' ? { speed: 14, top: 20, theta: 1.02, margin: 0 } : D.id === 'net' ? { speed: rnd(16, 17.5 + n * 3), top: 40, margin: .45 } : { speed: rnd(17, 18.5 + n * 2), top: rnd(90, 160), margin: .5 }, sd = D.id === 'fh' ? 1 : -1;
    const tx = D.id === 'sm' ? rnd(-.5 - n * 1.3, .5 + n * 1.3) : D.id === 'net' ? (rnd() < .5 ? -1 : 1) * rnd(.5, 1.1 + n * .9) : sd * rnd(1.5, 2.2 + n * .9), tz = D.id === 'sm' ? rnd(5.6, 6.6) : D.id === 'net' ? rnd(8.5, 10) : rnd(7.8, 9.2); this.launch({ ch: 0, idx: 1, stats: { max: 0 } }, solveShot(b, tx, tz, o), o, { az: 0, th: 0, v: 1 }); Snd.hit(.4); this.set('rally');
  },
  strike(p, type, ...a) { const d = (this.ball.x - p.x) * p.side; gymB.strike.call(this, p, type, ...a); if (this.D.gym && p.idx === 0 && this.ht) this.ht.hand = d >= -.08 ? 'fh' : 'bh'; },
  trainBounce(h, far) {
    const D = this.D, b = this.ball, q = this.ht; if (!D.gym || this.mode !== 'machine' || h !== 0 || b.bounces > 1) return gymB.tb.call(this, h, far); const z = Math.abs(b.z), x = Math.abs(b.x); if (!(far && x <= COURT.D + R && z <= COURT.L + R)) return this.trainEnd(false, b.net && !far ? 'Сетка' : 'Аут');
    if (D.need === 'fh' || D.need === 'bh') { if (q && q.hand !== D.need) return this.give(1, D.need === 'fh' ? 'Это удар слева' : 'Это удар справа', 'нужна другая сторона', 'side'); const p = z > 8.4 ? 10 : z > COURT.S ? 7 : 4; return this.give(p, p === 10 ? 'Глубоко!' : p === 7 ? 'Хорошо' : 'Коротко', b.kmh ? z.toFixed(1).replace('.', ',') + ' м от сетки' : '', p < 7 ? 'short' : ''); }
    if (q && q.type !== D.need && !(D.id === 'net' && q.type === 'smash')) return this.give(2, D.need === 'smash' ? 'Это не смэш' : q.type === 'smash' ? 'Это смэш' : 'Нужно с лёта', D.need === 'smash' ? 'бейте, пока мяч высоко' : 'без отскока', 'kind'); const w = x > 2.2, p = w ? z > COURT.S ? 10 : 8 : 6; return this.give(p, p === 10 ? 'В угол!' : p === 8 ? 'В сторону!' : 'В корте', p === 6 ? 'цельтесь в сторону' : '', '');
  }
});
const gymP = { play: App.play, tr: UI.training, drill: UI.drill, prof: UI.profile };
App.play = function (o) { const h = o.players && o.players[0]; if (h) { if (h.human && !o.two && !o.net && !o.spec) h.sk = Gym.lv(); else delete h.sk; } return gymP.play.call(this, o); };
Object.assign(UI, {
  training() {
    gymP.tr.call(this); const e = $('.achead'); if (!e) return; e.insertAdjacentHTML('beforebegin', `<section class="gymsec"><h3 class="sech">Прокачка ударов <small>работает в матчах против компьютера</small></h3><ol class="gym">${GYM.map(g => { const q = Gym.of(g.id); return `<li><button data-act="drill" data-arg="${g.id}"><em>${q.l}</em><span><b>${g.n}</b>${gymBar(q)}<small>${q.n ? `${q.v} из ${q.n} до уровня ${q.l + 1}` : 'Максимум!'}</small></span></button></li>`; }).join('')}</ol></section><h3 class="sech">Уроки <small>на звёзды</small></h3>`);
  },
  drill(id) {
    if (id) this.drId = id; const g = drillOf(this.drId); if (!g.gym) return gymP.drill.call(this, id); const q = Gym.of(g.id); App.demo();
    this.show('drill', head(g.n, 'training', `<span class="hinfo">Уровень ${q.l}</span>`) + `<div class="drill"><div class="panel dm1">${drillMap(g)}</div><div class="panel dt1"><p class="lbl">Тренировка</p><h3>${g.goal}</h3><p>${g.d}</p><h4>Подсказки тренера</h4><ul class="dotl">${g.tips.map(t => `<li>${t}</li>`).join('')}</ul></div>
      <div class="panel ds1"><h3>Уровень ${q.l} <small>из ${Gym.MAX}</small></h3>${gymBar(q)}<p>${q.n ? `${q.v} из ${q.n} очков до уровня ${q.l + 1}` : 'Удар прокачан полностью.'}</p><p><b>Сейчас:</b> ${Gym.txt(g, q.l)}.${q.n ? `<br><b>Уровень ${q.l + 1}:</b> ${Gym.txt(g, q.l + 1)}.` : ''}</p><p>${g.rule}.</p>${btn('drplay', 'НА КОРТ', 'main wide', g.id)}</div></div>`);
  },
  gymEnd(m, r) {
    const g = m.D, up = r.b.l > r.a.l; this.show('results', `<div class="res ${r.v >= 45 || up ? 'win' : 'lose'} dres"><p class="lbl">Тренировка: ${g.n.toLowerCase()}</p><h1>${up ? `Уровень ${r.b.l}!` : `${r.v}%`}</h1><p>+${r.pt} ${plural(r.pt, 'очко', 'очка', 'очков')} к удару. ${Gym.txt(g, r.b.l)}.</p><div class="gres">${gymBar(r.b)}<p>${r.b.n ? `${r.b.v} из ${r.b.n} до уровня ${r.b.l + 1}` : 'Прокачано полностью!'}</p></div><ol class="shots" aria-label="Баллы по попыткам">${m.lg.map(q => `<li class="s${q.p > 7 ? 3 : q.p > 4 ? 2 : q.p ? 1 : 0}">${q.p}</li>`).join('')}</ol><p class="advice"><b>Тренер:</b> ${Acad.advice(m, r.v)}</p>${this.rwPanel(m)}<div class="pair stick">${btn('rematch', 'ЕЩЁ РАЗ', 'main')}${btn('go', 'К ТРЕНИРОВКАМ', '', 'training')}</div></div>`); this.rwAnim(m);
  }
});
window.TC3D = { duelLv, Gym, GYM, GE, Adm, ADM, Foes, TGoals, statPack, statTable, Acad, DRILLS, Drill, PLAY, playOf, AI, Gfx, Sys, QUAL, Prog, Quests, Events, EVENTS, Cal, Store, THEMES, passOf, lvOf, LV_SUM, Q_DAY, Q_WEEK, EMOTES2, ENTRIES, AURAS, FX, MODELS, SHOES, SOCKS, HATS, BANNERS, FRAMES, TOURS, findSrc, srcText, FXF, Athlete, Talk, TALK, Buddy, Wow, WOW, BOTS, aiParams, Net, Finder, Prem, PREM, NetMatch, Rank, Rivals, Season, SEASON, CM, Comm, COMM, Show, WX, FACES, HAIRS, HAIR_COL, TONES, WEAR, mineChar, newMine, syncMine, CAREER, ACH, Meta, KITS, RACKETS, BANDS, BALLS, Pad, People, Athlete, App, UI, Input, Score, Snd, solveShot, predict, flight, bounceOn, fly, FORMATS, COURTS, CHARS, get save() { return save; }, set save(v) { save = v; }, get world() { return W3; }, Match };
/* любое действие на экране выбора теннисист замечает */
const talkOn = UI.on; UI.on = function (a, v) { const r = talkOn.call(this, a, v); if (Buddy.on) Buddy.event(a, v); return r; };
App.boot();
})();
