export interface LinkEdge {
  eid: number;
  u: number;
  v: number;
  w: number;
  isParallel?: boolean;
}

export interface ScannedEdge {
  eid: number;
  u: number;
  v: number;
  effectiveWeight: number;
  crossing: boolean;
  chosen: boolean;
  note: string;
}

export interface UpdateResult {
  wNew: number;
  branch: 'decrease-or-equal' | 'increase';
  comp: Record<number, 0 | 1>;
  scanned: ScannedEdge[];
  bestEid: number;
  replaced: boolean;
  newMst: number[];
  newTotal: number;
  summary: string;
}

export const BASE_EDGES: LinkEdge[] = [
  { eid: 1, u: 1, v: 2, w: 3 },
  { eid: 2, u: 1, v: 2, w: 7, isParallel: true },
  { eid: 3, u: 2, v: 3, w: 4 },
  { eid: 4, u: 1, v: 3, w: 10 },
];

export const OLD_MST = [1, 3];
export const CHANGED_EID = 1;
export const OLD_WEIGHT = 3;
export const OLD_TOTAL = 7;

export function simulateUpdate(wNew: number): UpdateResult {
  if (wNew <= OLD_WEIGHT) {
    const newTotal = OLD_TOTAL - OLD_WEIGHT + wNew;
    return {
      wNew,
      branch: 'decrease-or-equal',
      comp: { 1: 1, 2: 1, 3: 1 },
      scanned: [],
      bestEid: CHANGED_EID,
      replaced: false,
      newMst: [...OLD_MST],
      newTotal,
      summary: `w_new = ${wNew} ≤ w_old = ${OLD_WEIGHT}：直接保留原 MST {1, 3}，新总价 = ${newTotal}。`,
    };
  }

  // Remove eid=1 from {1, 3}; remaining tree edge is eid=3 (2—3), splitting {1} vs {2, 3}.
  const comp: Record<number, 0 | 1> = { 1: 1, 2: 0, 3: 0 };

  let bestEid = CHANGED_EID;
  let bestW = wNew;

  for (const edge of BASE_EDGES) {
    if (edge.eid === CHANGED_EID) continue;
    if (comp[edge.u] !== comp[edge.v] && edge.w < bestW) {
      bestW = edge.w;
      bestEid = edge.eid;
    }
  }

  const scanned: ScannedEdge[] = BASE_EDGES.map((edge) => {
    const effectiveWeight = edge.eid === CHANGED_EID ? wNew : edge.w;
    const crossing = comp[edge.u] !== comp[edge.v];
    const chosen = edge.eid === bestEid;
    let note = '同连通块内，忽略';
    if (edge.eid === CHANGED_EID) {
      note = chosen ? '跨界兜底，保留原边 1' : '跨界但太贵，被替换';
    } else if (crossing) {
      if (chosen) {
        note = edge.isParallel ? '重边跨界且更便宜，顶替 1！' : '跨界且更便宜，顶替 1';
      } else {
        note = edge.isParallel
          ? '重边跨界，但未低于当前最低价'
          : '跨界，但未低于当前最低价';
      }
    }
    return {
      eid: edge.eid,
      u: edge.u,
      v: edge.v,
      effectiveWeight,
      crossing,
      chosen,
      note,
    };
  });

  const replaced = bestEid !== CHANGED_EID;
  const newMst = replaced ? [bestEid, 3] : [...OLD_MST];
  const newTotal = OLD_TOTAL - OLD_WEIGHT + bestW;
  const summary = replaced
    ? `w_new = ${wNew} > ${OLD_WEIGHT}：拆边 1 后染色为 {1} 与 {2,3}，按边 ID 扫出更便宜的跨界重边 ${bestEid} (费 ${bestW})，新 MST {${newMst.join(', ')}}，总价 = ${newTotal}。`
    : `w_new = ${wNew} > ${OLD_WEIGHT}：拆边 1 后染色为 {1} 与 {2,3}，没有比 ${wNew} 更便宜的跨界边，保留原边 1，总价 = ${newTotal}。`;

  return {
    wNew,
    branch: 'increase',
    comp,
    scanned,
    bestEid,
    replaced,
    newMst,
    newTotal,
    summary,
  };
}
