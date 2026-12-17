// 版本號：dev 每一輪修改 +0.1（1.1、1.2…），Victor 驗收後合進 main 升大版號（2.0…）
export const VERSION = '1.15';
export const IS_BETA = /\/beta\//.test(location.pathname) || ['localhost', '127.0.0.1'].includes(location.hostname);
// 大版本更新說明（圖文卡）：大版號進 main 時填寫，玩家更新後第一次打開會跳出一次
// 格式：'2.0': { title: '…', items: [{ art: 'sprout', text: '…' }], img: '可選的圖片路徑' }
export const WHATS_NEW = {};
