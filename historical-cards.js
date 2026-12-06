(function (root) {
  'use strict';

  const cards = [
    {
      key: 'li-bing', name: '李冰', sex: '男',
      base: [5, 7, 6, 12, 10, 9], caps: [10, 13, 11, 16, 15, 14],
      skills: ['治水营田', '渠田传习'],
      temper: ['沉着', '勤勉'],
      history: '秦蜀郡太守。史籍记载他在蜀地治水，现存都江堰水利系统与其主持修建的工程有关。',
      source: 'https://ctext.org/text.pl?if=gb&node=5819&remap=gb&show=parallel'
    },
    {
      key: 'huang-daopo', name: '黄道婆', sex: '女',
      base: [4, 8, 9, 11, 12, 8], caps: [9, 13, 14, 16, 16, 13],
      skills: ['纺具改良', '巧居'],
      temper: ['勤勉', '宽厚'],
      history: '元代棉纺织技艺传播者。王逢与陶宗仪的记载将她与崖州、乌泥泾，以及当地棉纺织工具和技艺的传播联系起来。',
      source: 'https://www.xinhuanet.com/politics/20240411/06f28fba111d4bc88548893eba4e834e/c.html'
    }
  ];

  root.ShanheHistoricalCards = cards;
  if (typeof module !== 'undefined' && module.exports) module.exports = cards;
})(globalThis);
