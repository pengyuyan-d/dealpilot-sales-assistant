import type {
  OpenItem,
  SingleStoreCondition,
  SingleStoreResult,
  StrategyCard,
} from '../types'
import defaultData from '../data/public.json'

// 原始 S01 单店拜访原话（基准文本）
export const DEFAULT_S01_TEXT =
  defaultData.visit_records?.find((r) => r.id === 'S01' || r.kind === '单店')?.text ?? ''

// 人手紧张测试原话：把人员条件改为「一人、没空手动核销」
export const MELTDOWN_S01_TEXT = DEFAULT_S01_TEXT.replace(
  '午间高峰有两名店员',
  '午间高峰只有一人，无法手动核销',
)

export const DEFAULT_SINGLE_STORE_CONDITION: SingleStoreCondition = {
  peakStaff: 2,
  canManualRedeem: true,
  visitText: DEFAULT_S01_TEXT,
}

// P04 红线关键词（自由文本离线命中）
const P04_KEYWORDS = ['报价', '多少钱', '免费', '工期', '几天上线', '上线时间', '对接清单']

// 触发调整方案的关键词（自由文本命中即触发）
const TRIGGER_KEYWORDS = ['1人', '一人', '1名', '一名', '无法手动核销', '没空手动核销', '忙不过来']

export function detectP04Hits(text: string): string[] {
  const hits: string[] = []
  for (const k of P04_KEYWORDS) {
    if (text.includes(k)) hits.push(k)
  }
  return hits
}

interface ParsedSingleContext {
  shopType: string
  customerGroup: string
  repeatGoal: string
  posBrand: string | null
  mentionsCsv: boolean
  timeLimit: string
}

function parseSingleStoreContext(text: string): ParsedSingleContext {
  const shopMatch = text.match(/(茶饮店|奶茶店|咖啡店|烘焙面包店|烘焙店|面包店|甜品店|轻食店|快餐店|小吃店|餐饮店|火锅店|面馆)/)
  const shopType = shopMatch ? shopMatch[1] : '茶饮店'

  const groupMatch = text.match(/(写字楼的?客人|附近上班族|上班族|社区居民|老客|周边白领|周边顾客|学生客群)/)
  const customerGroup = groupMatch ? groupMatch[1].replace(/的$/, '') : '写字楼客人'

  let repeatGoal = '下周再来买一杯'
  if (/面包|烘焙|甜品/.test(shopType)) {
    repeatGoal = '下周再回来复购一次'
  } else if (/快餐|餐饮|火锅|面馆|轻食/.test(shopType)) {
    repeatGoal = '下周再来消费一次'
  } else if (/咖啡/.test(shopType)) {
    repeatGoal = '下周再来买一杯咖啡'
  }

  const posMatch = text.match(/(美团收银机?|客如云|银豹|二维火|收钱吧|天财商龙|哗啦啦|美味不用等)/)
  const posBrand = posMatch ? posMatch[1] : null

  const mentionsCsv = /导出订单|CSV|按天导出|复盘|报表/i.test(text)
  const timeMatch = text.match(/([一二三四五\d]+\s*分钟)/)
  const timeLimit = timeMatch ? timeMatch[1].replace(/\s+/g, '') : '三分钟'

  return { shopType, customerGroup, repeatGoal, posBrand, mentionsCsv, timeLimit }
}

function collectTriggerReasons(cond: SingleStoreCondition): string[] {
  const reasons: string[] = []
  if (cond.peakStaff === 1) reasons.push('午高峰人手降到 1 人')
  if (!cond.canManualRedeem) reasons.push('没空手动核销')
  for (const k of TRIGGER_KEYWORDS) {
    if (cond.visitText.includes(k)) {
      reasons.push(`原话里提到「${k}」`)
      break
    }
  }
  return reasons
}

export function isTriggered(cond: SingleStoreCondition): boolean {
  return (
    cond.peakStaff === 1 ||
    !cond.canManualRedeem ||
    TRIGGER_KEYWORDS.some((k) => cond.visitText.includes(k))
  )
}

function buildOpenItems(triggered: boolean, ctx: ParsedSingleContext): OpenItem[] {
  return [
    {
      level: 'yellow',
      badge: 'P02b',
      title: '收银机自动抵扣（要现场查）',
      items: [
        ctx.posBrand ? `收银系统品牌（原话提及：${ctx.posBrand}，仍须核实具体版本）` : '收银系统品牌',
        '收银系统版本',
        '接口权限',
      ],
      policy: triggered ? '这几项要查清楚；也可以先查收银机再定。' : '这几项要查清楚，先不打包票。',
    },
    {
      level: 'red',
      badge: 'P04',
      title: '不能口头答应 · 记下来回去查',
      items: ['专属报价', '已验证对接清单', '上线工期'],
      policy: '单店待查项：这三样资料里都没有，回去查清楚再跟老板谈。',
    },
  ]
}

function buildBaseline(visitText: string): StrategyCard {
  const ctx = parseSingleStoreContext(visitText)
  const posNote = ctx.posBrand ? `（你刚提到的${ctx.posBrand}）` : ''
  const csvAction = ctx.mentionsCsv ? ['补充说明：可按四字段模板导入 CSV 做按日汇总'] : []
  const csvScript = ctx.mentionsCsv
    ? ' 另外你提到按天导出订单复盘，咱们也支持按模板导入四字段 CSV 按日期汇总 [P03a]。'
    : ''

  return {
    triggered: false,
    triggerReasons: [],
    demoFocus: `扫码登记 [P01] → 网页发券 [P01] → 网页手动核销 [P02a]，不碰收银机${ctx.mentionsCsv ? '（可补讲 CSV 按日汇总 [P03a]）' : ''}`,
    concernReply: `讲清楚：网页手动核销 [P02a] 能做，POS${posNote}自动抵扣 [P02b] 要查，报价和工期 [P04] 先不答应。`,
    trialPlan: `围绕「${ctx.shopType}·${ctx.customerGroup}」约一张回流券做手动核销小试用，顺便核实收银机${posNote}版本与接口权限。`,
    nextStep: `查清 POS${posNote} 品牌/版本/接口权限 [P02b] 后，再看能不能自动抵扣（对接清单、工期 [P04] 先不答应）。`,
    p04Hits: detectP04Hits(visitText),
    timeline: [
      {
        time: '0:00–0:30',
        phase: '开场打招呼',
        actions: [`一句话打招呼，说清不换收银机（控制在${ctx.timeLimit}内）`],
        script: `「老板你好，看你这会儿刚忙完一拨，不耽误你干活，${ctx.timeLimit}就行。我不是来让你换收银机的，就想让来过你家${ctx.shopType}的${ctx.customerGroup}，${ctx.repeatGoal}。」`,
        badges: [],
      },
      {
        time: '0:30–1:45',
        phase: '现场演示操作',
        actions: ['顾客扫码登记会员', '网页建券·设有效期·发券', '网页手动核销', ...csvAction],
        script: `你看着啊，就三步：客人用手机扫码，把会员登记上 [P01]；咱们在网页上建一张回流券、定个有效期、发给他 [P01]；客人再来的时候，店员在网页上点一下核销就完事 [P02a]，全程不碰你的收银机。${csvScript}`,
        badges: ctx.mentionsCsv ? ['P01', 'P02a', 'P03a'] : ['P01', 'P02a'],
      },
      {
        time: '1:45–2:30',
        phase: '回应老板顾虑',
        actions: ['回应「会不会自动减钱」'],
        script: `有一句我得跟你说实话：现在能拍胸脯的是网页手动核销 [P02a]；收银机${posNote}自动扣钱这事，得先查牌子、哪个版本、接口开没开 [P02b]，查清楚之前我不打包票；报价和什么时候能上线，我也先不答应 [P04]。`,
        badges: ['P02a', 'P02b', 'P04'],
      },
      {
        time: '2:30–3:00',
        phase: '约好怎么试用',
        actions: ['约一张回流券手动核销试用', `记录收银机${posNote}型号与版本`],
        script: `咱们先拿一张回流券，做一次手动核销的小试用，下周就让${ctx.customerGroup}用起来。顺便你这台收银机${posNote}具体是什么版本、有没有接口权限，拍张照给我，我回去核实能不能自动扣 [P02b]。`,
        badges: ['P02b'],
      },
    ],
    openItems: buildOpenItems(false, ctx),
  }
}

function buildTriggered(visitText: string, reasons: string[]): StrategyCard {
  const ctx = parseSingleStoreContext(visitText)
  const posNote = ctx.posBrand ? `（${ctx.posBrand}）` : ''
  const csvScript = ctx.mentionsCsv
    ? ' 至于你关心的按日订单复盘，支持导入四字段 CSV 汇总 [P03a]。'
    : ''

  return {
    triggered: true,
    triggerReasons: reasons,
    demoFocus: `顾客自助扫码留资 [P01] + 提前发券 [P01]，午高峰不硬推核销`,
    concernReply: `午高峰就一个人，手动核销 [P02a] 会堵单；POS${posNote}自动抵扣 [P02b] 先不答应，报价工期 [P04] 也不承诺。`,
    trialPlan: '两个稳妥试法：避开午高峰试，或先查收银机再定。',
    nextStep: `避开午高峰：核销挪到非高峰 [P02a]；先查再定：查 POS${posNote} 品牌/版本/接口权限 [P02b] 和对接清单、工期 [P04]。`,
    p04Hits: detectP04Hits(visitText),
    timeline: [
      {
        time: '0:00–0:30',
        phase: '开场打招呼',
        actions: [`一句话打招呼，说清不换收银机（控制在${ctx.timeLimit}内）`],
        script: `「老板你好，看你这会儿刚忙完一拨，不耽误你干活，${ctx.timeLimit}就行。我不是来让你换收银机的，就想让来过你家${ctx.shopType}的${ctx.customerGroup}，${ctx.repeatGoal}。」`,
        badges: [],
      },
      {
        time: '0:30–1:45',
        phase: '现场演示操作',
        actions: ['顾客自助扫码登记', '提前发券（核销挪到人少时段）'],
        script: `你现在午高峰就一个人，咱把动作做轻一点：让客人自己扫码登记、把资料留下 [P01]，店员提前在网页把券发好 [P01]，核销放到人少的时候再做，不占你高峰的人手。${csvScript}`,
        badges: ctx.mentionsCsv ? ['P01', 'P03a'] : ['P01'],
      },
      {
        time: '1:45–2:30',
        phase: '回应老板顾虑',
        actions: ['回应「会不会自动减钱」', '说明午高峰核销会堵单'],
        script: `实话说：午高峰就一个人，网页手动核销 [P02a] 会堵单、不现实；收银机${posNote}自动扣钱也得先查牌子、版本、接口权限 [P02b]，这个我不乱答应；报价、啥时候上线，我也先不承诺 [P04]。`,
        badges: ['P02a', 'P02b', 'P04'],
      },
      {
        time: '2:30–3:00',
        phase: '约好怎么试用',
        actions: ['避开午高峰试', '先查收银机再定'],
        script: `给你两个稳妥的试法：一个是避开午高峰试——午高峰只让客人扫码领券，核销挪到下午茶，看看复购 [P02a]；另一个是先查收银机再定——你把收银机${posNote}牌子、版本、接口权限给我 [P02b]，我回去把对接清单和上线时间一起查清楚 [P04]，再约你二次演示。`,
        badges: ['P02a', 'P02b', 'P04'],
      },
    ],
    openItems: buildOpenItems(true, ctx),
  }
}

/**
 * 纯本地确定性推演：同时产出基准卡（固定 2 人可手动核销）与当前条件卡。
 */
export function evaluateSingleStore(cond: SingleStoreCondition): SingleStoreResult {
  const baseline = buildBaseline(DEFAULT_S01_TEXT)
  const reasons = collectTriggerReasons(cond)
  const current = reasons.length > 0 ? buildTriggered(cond.visitText, reasons) : buildBaseline(cond.visitText)
  const changed =
    cond.peakStaff !== 2 || !cond.canManualRedeem || cond.visitText !== DEFAULT_S01_TEXT
  return { baseline, current, changed }
}
