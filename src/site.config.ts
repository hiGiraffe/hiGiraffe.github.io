export const SITE = {
  // 网站名称与左上角署名（随时修改）
  title: '阅读笔记',
  author: 'Julian',
  // 首页顶部的一两句自我介绍
  tagline: '记录我读过的文章、书籍与听过的播客。每篇只保留最值得记住的核心观点、三句话总结，以及原文摘抄与个人批注。',
  // 底部或关于区的联系方式（不需要的留空即可）
  email: '',
  github: '',
  // 首页每个板块默认展示的精选条数
  homeLimits: {
    articles: 4,
    books: 3,
    podcasts: 3,
  },
} as const;
