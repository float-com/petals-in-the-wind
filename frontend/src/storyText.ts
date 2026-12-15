import type { Language } from './copy'
import type { Line, Paths } from './letterBook'

export function storyText(language: Language) {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  return {
    featured: t('璃月外传', 'A Liyue side story'),
    teaser: t('总务司门前，一只从不眨眼的猫守着一封旧信。收信人是胡桃，寄信人呢？', 'A cat who never blinks has been guarding a letter for Hu Tao. There’s just one thing missing. Who sent it?'),
    start: t('去取信', 'Pick up the letter'), resume: t('接着读', 'Continue'),
    side: t('信中的故事', 'Inside the letter'), main: t('往生堂旧事', 'Tales from Wangsheng'),
    episodes: [t('第一话', 'Part I'), t('第二话', 'Part II'), t('第三话', 'Part III'), t('尾声', 'Epilogue')],
    routes: t('分支', 'Paths'), notes: t('见闻', 'Notes'),
    places: [
      t('往生堂门前', 'Wangsheng’s doorstep'), t('璃月港集市', 'Harbor market'),
      t('檐下听雨', 'Under the eaves'), t('落梅池畔', 'By the plum pond'),
      t('梅树下', 'Beneath the plum tree'), t('璃月港 · 总务司', 'Ministry of Civil Affairs'),
      t('往生堂 · 灯下', 'Wangsheng by lamplight'), t('无妄坡 · 溪边', 'Wuwang Hill'),
      t('往生堂 · 清晨', 'Wangsheng at dawn'),
    ],
    locked: t('读完上一话解锁', 'Read the previous part'),
    previous: t('上一句', 'Back'), next: t('下一句', 'Next'),
    nextChapter: t('下一章', 'Next chapter'), nextEpisode: t('下一话', 'Next part'),
    choose: t('你会怎么做？', 'What will you do?'), rechoose: t('换个选择', 'Try another path'),
    skip: t('跳到选择', 'To choices'), toEnd: t('跳到结尾', 'To the end'), transcript: t('回顾', 'Read back'),
    autoPlay: t('自动播放', 'Auto-play'), pause: t('暂停', 'Pause'), speed: t('播放速度', 'Playback speed'),
    scene: t('旁白', 'Narrator'), inspect: t('查看画中线索', 'Inspect the glimmer'),
    note: t('璃月见闻', 'Notes from Liyue'), close: t('合上', 'Close'),
    chat: (word: string) => t('问问小胡桃「' + word + '」', 'Ask Hu Tao about ' + word),
    all: t('信中附言已开启', 'Postscript unlocked'),
    missing: t('找齐三处画中闪光，再读尾声，看看信里还藏了什么。', 'Find a glimmer in each of the three paintings, then reread the epilogue for a postscript.'),
    finish: t('收好这封信', 'Keep the letter'), saved: t('信已收好', 'Letter kept'),
    choices: t('重读时改选，尾声也会跟着变。', 'Choose differently on a reread to change the epilogue.'),
    memories: t('随信寄回', 'Enclosed with the letter'),
    revisit: (name: string) => t('重选「' + name + '」', 'Revisit the choice for ' + name),
    tip: t('点画中闪光，收集璃月见闻。', 'Tap the glimmer in the painting to collect a note.'),
    art: t('插画', 'illustration'),
  }
}

// These exchanges sit between the fourth and fifth lines of the original chapters.
export function interludes(language: Language): Record<number, Paths> {
  const t = (zh: string, en: string) => language === 'zh' ? zh : en
  const h = (zh: string, en: string): Line => ({ speaker: 'hutao', text: t(zh, en) })
  const y = (zh: string, en: string): Line => ({ speaker: 'you', text: t(zh, en) })
  return {
    1: {
      a: { label: t('替门槛回一声好', 'Say hello for the doorstep'), lines: [
        y('咳咳，门槛说，今天脚步轻一点，它刚睡醒。', 'Ahem. The doorstep asks that you tread softly. It just woke up.'),
        h('原来你也听得懂！怪不得那天我们两个都踮着脚走路。', 'You speak doorstep too! So that’s why we were both tiptoeing that day.'),
      ] },
      b: { label: t('给小幽灵倒杯茶', 'Pour tea for the little ghost'), lines: [
        y('小幽灵喝茶，是不是只要闻闻热气？', 'When a ghost drinks tea, does it just breathe in the steam?'),
        h('它把热气吹成了一个圈，套中了我的鼻子。害我端着两只杯子，连个坐的地方都没有。', 'It blew a steam ring right around my nose. There I was with both cups and nowhere to sit!'),
      ] },
    },
    2: {
      a: { label: t('检查小幽灵的嘴角', 'Check the ghost for crumbs'), lines: [
        y('小幽灵嘴角怎么沾着糖粉？', 'Why is there powdered sugar on the ghost’s cheek?'),
        h('破案啦！我那一小块只剩下梅花的花心了。', 'Case closed! All that’s left of mine is the tiny middle of the flower.'),
      ] },
      b: { label: t('猜猜她补的是哪一笔', 'Guess what she painted'), lines: [
        y('旗子上那朵少了一瓣。是照你手里那块画的吧？', 'That flower on the flag is missing a petal. Did you paint the cake in your hand?'),
        h('好眼力！我画到一半饿了，咬掉一口。今天这块也小得可怜。', 'Good eye! Halfway through painting I got hungry and took a bite. Today’s piece is tiny too.'),
      ] },
    },
    3: {
      a: { label: t('陪小幽灵捞月亮', 'Fish for the moon'), lines: [
        y('我用茶碗盛了一小碗月亮。', 'I scooped up a teacup full of moon.'),
        h('小幽灵怕它夜里着凉，非要把碗挪到灯旁边去。', 'The little ghost insisted we put it next to the lantern so it wouldn’t catch cold.'),
      ] },
      b: { label: t('也给那滴雨鼓掌', 'Applaud the raindrop'), lines: [
        y('我拍了一下手，屋檐上又掉下来两滴。', 'I clapped once. Two more drops fell from the eaves.'),
        h('一来一回，倒像咱俩的暗号。要不要把灯留着，等它们谢幕？', 'A secret signal, just for us. Shall we leave the light on for their curtain call?'),
      ] },
    },
  }
}
