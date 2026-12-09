export type OpdPhase = 'rollout' | 'forward' | 'loss' | 'backward' | 'step';

export const OPD_PHASES: OpdPhase[] = ['rollout', 'forward', 'loss', 'backward', 'step'];

export interface PhaseState {
  phase: OpdPhase;
  label: string;
  loopScope: string;
  studentRole: string;
  teacherRole: string;
  w0Grad: string;
  bGrad: string;
  aGrad: string;
  directionNote: string;
  summary: string;
}

export function getPhaseState(phase: OpdPhase, stepNumber: 1 | 2): PhaseState {
  const isStepOne = stepNumber === 1;
  switch (phase) {
    case 'rollout':
      return {
        phase,
        label: '1. Student Rollout',
        loopScope: '内层自回归循环 t = 1..T（仅此处有逐词循环）',
        studentRole: '开启 generate() 逐词采样完整回答 y',
        teacherRole: '静默驻留显存，不做自回归解码',
        w0Grad: '无（纯推理，不建图）',
        bGrad: '无',
        aGrad: '无',
        directionNote: '↓ 仅 Student 逐 token 生成完整序列 y = (y_1, …, y_T)',
        summary:
          '当前处于阶段 1：仅 Student 逐词生成完整回答，Teacher 不吐字，也不计算梯度。',
      };
    case 'forward':
      return {
        phase,
        label: '2. 并行 Forward',
        loopScope: '无逐词循环：整条 seq = x + y 一次并行前向',
        studentRole: '前向计算图开启，输出回答区 Top-128 概率 p_t',
        teacherRole: 'torch.no_grad() 并行前向，截取 Top-128 分布 q_t',
        w0Grad: 'None（requires_grad = False）',
        bGrad: '等待反向传播',
        aGrad: '等待反向传播',
        directionNote: '↓ 同一条 (x, y) 分别送入冻结 Teacher 与带 LoRA 的 Student',
        summary:
          '当前处于阶段 2：Teacher 与 Student 对整条学生回答并行前向一次，各自归一化 Top-128 候选。',
      };
    case 'loss':
      return {
        phase,
        label: '3. 聚合 KL Loss',
        loopScope: '向量化聚合：T 个位置的 KL 平均成 1 个标量',
        studentRole: '保留计算图，等待标量 loss.backward()',
        teacherRole: 'q_t 与 H(q_t) 视为常数，不产生梯度',
        w0Grad: 'None（冻结）',
        bGrad: '尚未计算',
        aGrad: '尚未计算',
        directionNote: '· loss = (1/T) ∑ D_KL(q_t ∥ p_t) 聚合成单一标量',
        summary:
          '当前处于阶段 3：所有回答位置的 Forward KL 平均成单一标量 loss，准备一次反向传播。',
      };
    case 'backward':
      return {
        phase,
        label: '4. 一次 Backward',
        loopScope: '整条序列只调用 1 次 loss.backward()，自动累加全部位置梯度',
        studentRole: '梯度流过 W_0^T 传给前层，外积更新旁路 A, B',
        teacherRole: '无梯度',
        w0Grad: 'None（跳过自身权重梯度，但仍做 W_0^T g_h 回传激活梯度）',
        bGrad: 's · g_h (A z)^T ≠ 0（立即获得非零梯度）',
        aGrad: isStepOne
          ? '0（Step 1 初始化 B = 0，故 B^T g_h = 0，A 暂不动）'
          : '(s B^T g_h) z^T ≠ 0（B 已非零，A 开始正常收到梯度）',
        directionNote: '↑ 梯度穿透冻结 W_0^T，用外积公式把 T 个位置贡献累加到 B 和 A',
        summary: isStepOne
          ? '当前处于阶段 4（Step 1，B=0）：W_0.grad 仍为 None，B 拿到非零梯度破冰，A 梯度暂为 0。'
          : '当前处于阶段 4（Step 2+，B≠0）：W_0.grad 为 None 但负责回传 W_0^T g_h，A 与 B 同时获得非零梯度。',
      };
    case 'step':
      return {
        phase,
        label: '5. AdamW 更新',
        loopScope: '每题更新 1 次（OPD 共 160 步 = 1.0 epoch）',
        studentRole: 'AdamW 用 FP32 状态只更新 A, B；评测前 merge_and_unload',
        teacherRole: '权重始终冻结在 BF16',
        w0Grad: 'None（基座权重全程不变）',
        bGrad: '已由 AdamW 更新并准备 zero_grad()',
        aGrad: isStepOne
          ? 'Step 1 仍为初始值，Step 2 起开始更新'
          : '已由 AdamW 更新并准备 zero_grad()',
        directionNote: '✓ 仅更新 LoRA 矩阵 A, B（占 21.99 GiB 峰值显存中的极小部分）',
        summary: isStepOne
          ? '当前处于阶段 5（Step 1）：AdamW 只更新矩阵 B，打破 B=0 对称性；基座 W_0 不变。'
          : '当前处于阶段 5（Step 2+）：AdamW 同时更新矩阵 A 与 B，进入下一道题 rollout。',
      };
  }
}
