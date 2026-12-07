export type TraceMode = 'counterexample' | 'pass1-from-3' | 'pass1-from-1' | 'pass2';

export interface TraceStep {
  title: string;
  description: string;
  reversed: boolean;
  curr: number | null;
  stack: number[];
  posts: Record<number, number>;
  sealed: number[];
  activeGroup: number[];
  blockedEdge: boolean;
}

export const MODES: { id: TraceMode; label: string }[] = [
  { id: 'counterexample', label: '1. 原图反例：min post 会错' },
  { id: 'pass1-from-3', label: '2. 反图第 1 遍（从 3 跑）' },
  { id: 'pass1-from-1', label: '3. 反图第 1 遍（从 1 跑）' },
  { id: 'pass2', label: '4. 回原图第 2 遍剥 SCC' },
];

export const TRACE_STEPS: Record<TraceMode, TraceStep[]> = {
  counterexample: [
    {
      title: '在原图 1↔2→3 从节点 2 开跑 DFS',
      description:
        '从 2 先走到 1，1 没新路可走率先退出（post=3）；再走 3 退出（post=5）；最后 2 退出（post=6）。1 的 post 最小，但 {1,2} 有边指去 3，根本不是死胡同！真正永远成立的是：post 最大的 2 一定在 Source SCC 里。',
      reversed: false,
      curr: 2,
      stack: [],
      posts: { 1: 3, 3: 5, 2: 6 },
      sealed: [],
      activeGroup: [2],
      blockedEdge: false,
    },
  ],
  'pass1-from-3': [
    {
      title: '反图 Gᴿ：从 3 出发一路往里走',
      description: '把箭头全翻反成 1↔2←3。第 1 遍不怕串门：从 3 出发走 3→2→1。',
      reversed: true,
      curr: 1,
      stack: [3, 2, 1],
      posts: {},
      sealed: [],
      activeGroup: [],
      blockedEdge: false,
    },
    {
      title: '1 走到底，第 1 个退出（post=1）',
      description: '反图里 1 只指回已访问的 2，无路可走，退出记 post(1)=1，退回 2。',
      reversed: true,
      curr: 2,
      stack: [3, 2],
      posts: { 1: 1 },
      sealed: [],
      activeGroup: [],
      blockedEdge: false,
    },
    {
      title: '2 退出（post=2），最后 3 退出（post=3）',
      description:
        '所有下游都退完，最先走进来的 3 最后退出并拿到最大 post=3！于是原图的死胡同 3 被标成了老大。',
      reversed: true,
      curr: 3,
      stack: [],
      posts: { 1: 1, 2: 2, 3: 3 },
      sealed: [],
      activeGroup: [3],
      blockedEdge: false,
    },
  ],
  'pass1-from-1': [
    {
      title: '反图 Gᴿ：改按 1→2→3 顺序开跑',
      description: '如果不从 3 开始，先走 1→2，反图里 1 和 2 出不去，先退出拿 post=1, 2。',
      reversed: true,
      curr: 1,
      stack: [],
      posts: { 2: 1, 1: 2 },
      sealed: [],
      activeGroup: [],
      blockedEdge: false,
    },
    {
      title: '外层循环最后挑中 3（post=3 最大）',
      description:
        '3 指向 2，但 2 早访问过了，3 直接退出拿 post=3。无论从哪开跑，3 永远拿最大 post！',
      reversed: true,
      curr: 3,
      stack: [],
      posts: { 2: 1, 1: 2, 3: 3 },
      sealed: [],
      activeGroup: [3],
      blockedEdge: false,
    },
  ],
  pass2: [
    {
      title: '切回原图 G，按反图 post 降序先抓 3',
      description:
        '扔掉反图，箭头恢复 1↔2→3。排第一的 3 在原图没有出边，零串门抓出 SCC {3}，打上 visited 封条。',
      reversed: false,
      curr: 3,
      stack: [],
      posts: { 1: 1, 2: 2, 3: 3 },
      sealed: [3],
      activeGroup: [3],
      blockedEdge: false,
    },
    {
      title: '接着抓排第二的 2（2→3 被封条挡住）',
      description:
        '从 2 走到 1；当 2 沿虚线 2→3 尝试往外走时，3 早就标了 visited 进不去，刚好抓出 SCC {1, 2}！',
      reversed: false,
      curr: 2,
      stack: [],
      posts: { 1: 1, 2: 2, 3: 3 },
      sealed: [3, 1, 2],
      activeGroup: [1, 2],
      blockedEdge: true,
    },
  ],
};

export function getStep(mode: TraceMode, index: number): TraceStep {
  const list = TRACE_STEPS[mode];
  const clamped = Math.max(0, Math.min(index, list.length - 1));
  return list[clamped];
}
