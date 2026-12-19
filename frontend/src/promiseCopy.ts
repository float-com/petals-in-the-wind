import type { Language } from './copy'

export const promiseKinds = ['cake', 'rain', 'walk', 'poem'] as const
export type PromiseKind = typeof promiseKinds[number]

export function promiseCopy(language: Language) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  return {
    title: t('下次回来', 'When you return'),
    open: t('和胡桃立个约定', 'Make a promise with Hu Tao'),
    question: t('下次见面，咱俩做点什么好呢？', 'What shall we do next time we meet?'),
    confirm: t('拉钩，约好了', 'Pinky promise'),
    pending: t('约好了', 'It’s a promise'),
    saving: t('正在写约定笺…', 'Writing our note…'),
    retry: t('再写一次', 'Try again'),
    close: t('收起约定笺', 'Close the note'),
    hint: t('离开房间满 30 分钟再回来，她会来赴约。一次约一件事就好。',
      'Stay out of the room for 30 minutes and she’ll keep her promise when you return. One promise at a time.'),
    quiet: t('已关闭回家迎接。离开房间满 30 分钟再回来，约定会写进回忆册。',
      'Greetings are off. Return after 30 minutes away from the room to find your promise in the scrapbook.'),
    kept: t('上次赴约', 'Last promise kept'),
    choices: {
      cake: t('留梅花糕', 'Save a plum cake'),
      rain: t('一起听雨', 'Listen to the rain'),
      walk: t('去吃虎岩散步', 'Walk through Chihu Rock'),
      poem: t('对一首诗', 'Trade verses'),
    },
    replies: {
      cake: t('我把最圆的那块藏起来，等你回来，一人一半！',
        'I’ll hide the roundest one. Half for you and half for me!'),
      rain: t('我去搬两把椅子。要是天晴，咱们就听我藏在茶杯里的雨。',
        'I’ll pull up two chairs. If it’s sunny, we’ll listen to the rain I hid in a teacup.'),
      walk: t('你挑小吃，我来带路。吃虎岩那条小巷，闭着眼我都认得！',
        'You pick the snacks, I’ll lead the way. I know that little lane in Chihu Rock by heart!'),
      poem: t('你先来一句「风吹一树梅」，等你回来，我就把下句念给你听。',
        'Your first line goes “A gust shakes petals free.” I’ll have the next one ready when you’re back.'),
    },
  }
}
