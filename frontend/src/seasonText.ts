import type { Atmosphere } from './api'
import type { Language } from './copy'

function pair(en: string, zh: string) { return { en, zh } }
type Line = Record<Language, string>

export const seasonText = {
  book: pair('Season book', '节令簿'),
  due: pair('A gift is ready!', '有礼物可领'),
  gift: pair('Open gift', '拆开小礼'),
  claimed: pair('Gift received', '已收下礼物'),
  dates: pair('The 24 solar terms use fixed game dates. Visit on the day for 30 coins, or 77 on July 15.', '游戏里的二十四节气采用固定日期。当天可领 30 金币，七月十五生辰可领 77 金币。'),
  collect: pair('Visit each season to keep its ornament. Tap it again to put it away.', '每季来访都能留下一件摆件。再点一次就能收起。'),
  fortune: pair('Red lantern fortune', '红灯笼运势签'),
  how: pair('Hang a red lantern in the room. Tap it from 6 pm until just before 6 am for your daily fortune.', '把红灯笼挂进小屋，傍晚六点到清晨六点前点它，每天能摇一次签。'),
  waiting: pair('One moment…', '让我掐指一算…'),
  forecast: pair('Tomorrow’s weather', '明日天气占卜'),
  lucky: pair('Try', '宜'),
  avoid: pair('Avoid', '忌'),
  encounter: pair('A secret between us', '藏在衣角的小秘密'),
  next: pair('Go on', '接着听'),
  today: pair('Today', '今天'),
  off: pair('On the shelf', '已收起'),
  on: pair('On display', '摆放中'),
  locked: pair('Not collected', '未解锁'),
}

export const ornamentNames = {
  spring: pair('Plum vase', '春梅瓶'), summer: pair('Firefly jar', '夏萤瓶'),
  autumn: pair('Ginkgo spray', '秋银杏'), winter: pair('Hand warmer', '冬暖炉'),
}

export const forecasts: Record<Atmosphere['weather'], Line> = {
  sun: pair('Sunshine! Put on your sailor cap and water the plum sprouts before the sun gets high.', '明儿有太阳！换上海风来信，趁日头还低，给梅芽浇点水吧。'),
  cloud: pair('Soft clouds. A detective cape is just right for hunting down the first bud.', '云层软绵绵的。披上侦探斗篷，去花圃查一查哪朵花苞最先开。'),
  rain: pair('Patter, patter! Bring the jade umbrella to the greenhouse. I’ll keep our seeds dry.', '滴答滴答，穿碧荷听雨来温室吧。我来收好梅种，可别淋湿啦。'),
  snow: pair('Snow by morning! Bring the bunny slippers. Let’s pick the blossoms before they wilt.', '一觉醒来就有雪！换上月兔拖鞋，趁梅花没蔫儿赶紧收进篮子里。'),
  petals: pair('A petal shower! Wear the parlor hat and catch a few blossoms for our tea.', '明天要下花瓣雨啦！戴上往生堂的帽子，接几片梅花回来泡茶。'),
}

export const fortunes = [
  [pair('A guest at the gate', '贵客敲门'), pair('Sharing the last cake', '分半块梅花糕'), pair('Counting Wisp as a paying guest', '向阿飘收茶钱')],
  [pair('A pocket full of spring', '袖里藏春'), pair('Planting a seed', '种下一颗梅种'), pair('Digging it up to check', '挖出来看发没发芽')],
  [pair('A bright little detour', '绕路逢灯'), pair('An evening walk', '沿河散步'), pair('Racing paper boats', '跟纸船赛跑')],
  [pair('A rhyme finds its twin', '诗有知音'), pair('Writing a silly couplet', '续两句打油诗'), pair('Rhyming moon with moon', '拿月亮押月亮')],
  [pair('Tea for two', '双杯暖手'), pair('Saving a seat', '给朋友留座'), pair('Sipping too soon', '一口闷热茶')],
  [pair('A little extra luck', '锦上添花'), pair('Wearing plum blossoms', '戴梅花发卡'), pair('Hiding pins in the quilt', '把发卡藏进被窝')],
  [pair('The quiet hour', '书灯正好'), pair('Reading by lamplight', '点灯夜读'), pair('Folding page corners', '折书角')],
  [pair('A sweet surprise', '糖衣有喜'), pair('Making tanghulu', '串糖葫芦'), pair('Letting Wisp guard the sugar', '托阿飘看守糖罐')],
]

const neonEnd = pair('Wisp caught the last pixel. It’s purring in my headphones!', '阿飘叼走了最后一颗像素。听，耳机里有呼噜声！')
export const scenes: Record<string, Line[]> = {
  jade_leaves: [pair('My sleeve just sprouted a bamboo leaf.', '快看，袖口长出了一片竹叶。'), pair('It swims away when I fold the parasol!', '伞一收，它又游到窗外啦！')],
  moon_path: [pair('The moon left a path along the bamboo.', '月亮在竹枝上铺了条小路。'), pair('A rabbit with long ears could hop all the way home.', '长耳朵兔子能沿着它蹦回家。')],
  harbor_mail: [pair('A gull delivered my letter to the pier.', '海鸥把我的信送到了栈桥。'), pair('The captain signed with an anchor.', '船长用一只小船锚签了名。')],
  cargo: [pair('One crate on the pier keeps glowing.', '码头有一只箱子在发光。'), pair('Case closed. A lantern caught in a net!', '破案啦，渔网里兜了盏霄灯！')],
  pines: [pair('My sleigh bells woke the snowy pines.', '鹿铃把雪松摇醒啦。'), pair('They shook a little snow onto my nose.', '它们抖了点雪，还落到了我鼻尖。')],
  cocoa: [pair('I warmed our mugs by the fire.', '两只杯子都在炉边烘暖了。'), pair('The cocoa has a little blanket of foam.', '瞧，可可也盖上了奶泡小被子。')],
  lotus: [pair('Rain on the greenhouse roof, rain on my jade umbrella. Two different tunes!', '温室顶上一阵雨，碧荷伞上一阵雨，居然是两个调儿！'), pair('Lean closer. The tiny third beat is a bud opening.', '耳朵凑过来。第三声轻轻的，是花苞开啦。')],
  rabbit: [pair('A little snow rabbit followed me into the parlor.', '一只小雪兔跟着我跑进了往生堂。'), pair('Oh! That’s my other slipper. No wonder one foot is cold.', '哎呀，是我另一只拖鞋。难怪一只脚凉飕飕的。')],
  sail: [pair('The sun made a whole sea of green under this glass roof.', '阳光把温室里的叶子连成了一大片海。'), pair('Sailor’s orders! Our first port is the plum garden.', '听水手号令！第一站，梅花园。')],
  petals: [pair('A petal slipped under the brim of my parlor hat.', '一片梅花偷偷钻进了堂主的帽檐。'), pair('There’s a tiny message on it. “Welcome home.”', '上面居然还有一行小字，写的是「欢迎回家」。')],
  neon_sun: [pair('The last ray of sun turned to pixels inside my neon ears.', '城市的最后一缕阳光，在猫耳里碎成了像素。'), neonEnd],
  neon_cloud: [pair('The city clouds turned into pixel cats above my headphones.', '街灯一亮，云朵就变成了耳机上的像素猫。'), neonEnd],
  neon_rain: [pair('The city rain is dropping pixels on my neon ears!', '城市的夜雨，一粒粒像素落在我的霓虹猫耳上！'), neonEnd],
  neon_snow: [pair('Snowflakes turned into tiny pixels on my neon ears.', '霓虹猫耳上的雪花，落地就变成了小像素。'), neonEnd],
  neon_petals: [pair('Even the petals are pixelated under the neon signs tonight.', '今晚在霓虹招牌底下，连花瓣都成了像素。'), neonEnd],
}
