export interface TokenCandidate {
  token: string;
  teacherProb: number;
}

export interface KlScenario {
  id: 'synonym' | 'correction';
  label: string;
  prefix: string;
  candidates: TokenCandidate[];
}

export const SCENARIOS: Record<KlScenario['id'], KlScenario> = {
  synonym: {
    id: 'synonym',
    label: '正常推理分支（同义衔接）',
    prefix: '6432 = 2^5 * 3 * 67, 132 = 2^2 * 3 * 11.',
    candidates: [
      { token: '"Therefore"', teacherProb: 0.45 },
      { token: '"Thus"', teacherProb: 0.4 },
      { token: '"So"', teacherProb: 0.15 },
    ],
  },
  correction: {
    id: 'correction',
    label: '出错前缀后（自我纠偏）',
    prefix: 'Step 1: 6432 / 132 = 48 remainder 0. So GCF = 132.',
    candidates: [
      { token: '"Wait"', teacherProb: 0.52 },
      { token: '"Hold"', teacherProb: 0.28 },
      { token: '"Add"', teacherProb: 0.2 },
    ],
  },
};

export interface KlMetrics {
  studentProbs: number[];
  teacherEntropy: number;
  softCrossEntropy: number;
  forwardKl: number;
  reverseKl: number;
  oneHotCrossEntropy: number;
}

const EPS = 1e-6;

export function buildStudentDistribution(
  teacherProbs: number[],
  firstProb: number,
  secondProb: number,
): number[] {
  if (teacherProbs.length !== 3) {
    throw new Error('Expected 3 candidates for the interactive KL lab.');
  }
  const p1 = Math.min(Math.max(firstProb, 0.005), 0.99);
  const maxP2 = Math.max(0.005, 0.995 - p1);
  const p2 = Math.min(Math.max(secondProb, 0.005), maxP2);
  const p3 = Math.max(0.005, 1 - p1 - p2);
  const sum = p1 + p2 + p3;
  return [p1 / sum, p2 / sum, p3 / sum];
}

export function computeKlMetrics(
  teacherProbs: number[],
  studentProbs: number[],
): KlMetrics {
  if (teacherProbs.length !== studentProbs.length || teacherProbs.length === 0) {
    throw new Error(
      'Teacher and student distributions must have matching non-zero length.',
    );
  }

  let teacherEntropy = 0;
  let softCrossEntropy = 0;
  let forwardKl = 0;
  let reverseKl = 0;

  for (let i = 0; i < teacherProbs.length; i++) {
    const q = Math.max(teacherProbs[i], EPS);
    const p = Math.max(studentProbs[i], EPS);
    teacherEntropy += -q * Math.log(q);
    softCrossEntropy += -q * Math.log(p);
    forwardKl += q * Math.log(q / p);
    reverseKl += p * Math.log(p / q);
  }

  const oneHotCrossEntropy = -Math.log(Math.max(studentProbs[0], EPS));

  return {
    studentProbs,
    teacherEntropy: Math.max(0, teacherEntropy),
    softCrossEntropy: Math.max(0, softCrossEntropy),
    forwardKl: Math.max(0, forwardKl),
    reverseKl: Math.max(0, reverseKl),
    oneHotCrossEntropy: Math.max(0, oneHotCrossEntropy),
  };
}

export function formatMetric(value: number): string {
  const normalized = Math.abs(value) < 5e-5 ? 0 : value;
  return normalized.toFixed(4);
}
