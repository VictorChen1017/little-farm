// 版本號：dev 每一輪修改 +0.1（1.1、1.2…），Victor 驗收後合進 main 升大版號（2.0…）
export const VERSION = '3.16';
export const IS_BETA = /\/beta\//.test(location.pathname) || ['localhost', '127.0.0.1'].includes(location.hostname);
// 大版本更新說明（圖文卡）：大版號進 main 時填寫，玩家更新後第一次打開會跳出一次
// 格式：'2.0': { title: '…', items: [{ art: 'sprout', text: '…' }], img: '可選的圖片路徑' }
export const WHATS_NEW = {
  '3.0': { title: '3.0 版更新了！', items: [
    { art: 'camera', text: '拍貼機開放啦！現在可以拉著動物一起拍拍貼照。' },
    { art: 'tree', text: '畫越多朋友，農場就會一區一區長出新地圖。' },
    { art: 'medal', text: '新增成就獎勵，跟著成就章去發現農場的新玩法。' },
    { art: 'gift', text: '雜貨攤上架了季節飾品，快去逛逛！' },
  ] },
  '2.0': { title: '2.0 版更新了！', items: [
    { art: 'snowflake', text: '更多生態區：雪白冰原、寒帶針葉林、霧霧沼澤、清清河川、金黃莽原，從左邊的冰原一路走到右邊的沙漠，共十個地方。點上方名牌可以打開農場地圖。' },
    { art: 'gift', text: '更多物品：新的動物底稿（鹿、熊、企鵝、斑馬、河馬…）、山產肉類、新食物和飾品，還有一堆讓動物有奇怪反應的彩蛋道具。' },
    { art: 'rod', text: '新的遊戲機制：池塘釣魚、河邊淘金、雜貨攤買賣、各區採集點，動物圖紙改成像技能樹一樣一步步解鎖。背包上方會提醒哪些小遊戲可以玩了。' },
  ] },
};
