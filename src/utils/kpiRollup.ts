import {
  DateRangePreset,
  EquipmentItem,
  IssueRecord,
  ManpowerDeptBreakdown,
  MaterialRecord,
  NcrRecord,
  NewModelProject,
  OperationalStatus,
  ProductionLine,
  Vendor,
  VendorId,
} from '../types/platform';

/**
 * Calibration baseline counts from INITIAL state so live deltas from
 * Production, EQM, Quality, Manpower, Material, and New Model immediately
 * roll up into each vendor's Health Score, OEE, and Status.
 */
const BASE_TRACKED_BREAKDOWNS: Partial<Record<string, number>> = {
  KHV: 0,
  DAAL: 0,
  'DREAM TECH': 0,
  KTECH: 1,
  HSTEC: 0,
  HOJEONG: 0,
  'HOJEONG VINA': 0,
};

const BASE_TRACKED_MAINT: Partial<Record<string, number>> = {
  KHV: 0,
  DAAL: 1,
  'DREAM TECH': 0,
  KTECH: 0,
  HSTEC: 1,
  HOJEONG: 0,
  'HOJEONG VINA': 0,
};

export function recomputeVendorsFromOperations(
  baseVendors: Vendor[],
  params: {
    lines: ProductionLine[];
    equipment: EquipmentItem[];
    ncrs: NcrRecord[];
    manpowerDepts: ManpowerDeptBreakdown[];
    materials: MaterialRecord[];
    newModels: NewModelProject[];
    issues: IssueRecord[];
  }
): Vendor[] {
  const { lines, equipment, ncrs, manpowerDepts, materials, newModels, issues } = params;

  return baseVendors.map((base) => {
    const vLines = lines.filter((l) => l.vendorId === base.id);
    const vEqm = equipment.filter((e) => e.vendorId === base.id);
    const vNcrs = ncrs.filter((n) => n.vendorId === base.id);
    const vManpower = manpowerDepts.find((m) => m.vendorId === base.id);
    const vMats = materials.filter((m) => m.vendorId === base.id);
    const vModels = newModels.filter((nm) => nm.vendorId === base.id);
    const vOpenHighIssues = issues.filter(
      (i) => i.vendorId === base.id && i.severity === 'Cao' && i.status !== 'Đã giải quyết'
    ).length;

    // 1. Production rollup
    const plannedOutput =
      vLines.length > 0 ? vLines.reduce((s, l) => s + l.plannedQty, 0) : base.plannedOutput;
    const actualOutput =
      vLines.length > 0 ? vLines.reduce((s, l) => s + l.actualQty, 0) : base.actualOutput;
    const activeLines = vLines.filter((l) => l.status === 'Running').length;
    const stoppedLines = vLines.filter((l) => l.status === 'Stopped').length;
    const testLines = vLines.filter((l) => l.status === 'Test / Setup').length;
    const oee =
      vLines.length > 0
        ? Math.max(40, Math.min(99, Math.round(vLines.reduce((s, l) => s + l.oee, 0) / vLines.length)))
        : base.oee;

    // 2. Equipment delta rollup
    const currentBreakdowns = vEqm.filter((e) => e.status === 'Breakdown').length;
    const currentMaint = vEqm.filter((e) => e.status === 'Maintenance').length;
    const breakdownDelta = currentBreakdowns - (BASE_TRACKED_BREAKDOWNS[base.id] ?? 0);
    const maintDelta = currentMaint - (BASE_TRACKED_MAINT[base.id] ?? 0);

    const breakdownEquipment = Math.max(0, base.breakdownEquipment + breakdownDelta);
    const maintenanceEquipment = Math.max(0, base.maintenanceEquipment + maintDelta);
    const runningEquipment = Math.max(
      0,
      Math.min(base.totalEquipment, base.totalEquipment - breakdownEquipment - maintenanceEquipment - base.setupEquipment)
    );
    const eqmAvail = Math.round((runningEquipment / Math.max(1, base.totalEquipment)) * 100);

    // 3. Quality defect & PPM rollup
    const activeNcrs = vNcrs.filter((n) => n.status !== 'Closed');
    const totalNcrDefects = activeNcrs.reduce((s, n) => s + n.defectQty, 0);
    const defectRate =
      vNcrs.length > 0
        ? Number(
            Math.max(
              0.25,
              Math.min(
                4.5,
                base.defectRate + (totalNcrDefects - activeNcrs.length * 400) * 0.00015
              )
            ).toFixed(2)
          )
        : base.defectRate;
    const ppm = Math.round(defectRate * 1000);
    const qualityScore = Math.max(45, Math.min(99, Math.round(100 - defectRate * 12)));

    // 4. Manpower rollup
    const manpowerPlanned = vManpower ? vManpower.planned : base.manpowerPlanned;
    const manpowerActual = vManpower ? vManpower.actual : base.manpowerActual;
    const manpowerScore = Math.max(
      50,
      Math.min(100, Math.round((manpowerActual / Math.max(1, manpowerPlanned)) * 100))
    );

    // 5. Material rollup
    const materialReadiness =
      vMats.length > 0
        ? Math.max(
            45,
            Math.min(
              100,
              Math.round(
                (vMats.reduce((s, m) => s + Math.min(m.demandQty, m.availableQty), 0) /
                  Math.max(1, vMats.reduce((s, m) => s + m.demandQty, 0))) *
                  100
              )
            )
          )
        : base.materialReadiness;

    // 6. New Model rollup
    const newModelProgress =
      vModels.length > 0
        ? Math.round(
            vModels.reduce((s, nm) => {
              const avg = nm.stages.reduce((acc, st) => acc + st.progressPct, 0) / Math.max(1, nm.stages.length);
              return s + avg;
            }, 0) / vModels.length
          )
        : base.newModelProgress;

    // 7. Composite Health Score
    const rawComposite =
      0.28 * oee +
      0.22 * eqmAvail +
      0.22 * qualityScore +
      0.1 * manpowerScore +
      0.1 * materialReadiness +
      0.08 * newModelProgress -
      vOpenHighIssues * 2.5 -
      stoppedLines * 3;

    const healthScore = Math.max(35, Math.min(99, Math.round(rawComposite)));
    const status: OperationalStatus =
      healthScore >= 85 ? 'ỔN ĐỊNH' : healthScore >= 72 ? 'CẢNH BÁO' : 'RỦI RO';

    return {
      ...base,
      healthScore,
      status,
      linesCount: vLines.length || base.linesCount,
      activeLines,
      stoppedLines,
      testLines,
      oee,
      plannedOutput,
      actualOutput,
      runningEquipment,
      maintenanceEquipment,
      breakdownEquipment,
      defectRate,
      ppm,
      manpowerPlanned,
      manpowerActual,
      materialReadiness,
      newModelProgress,
    };
  });
}

export function getTrendSeriesByRange(
  range: DateRangePreset,
  currentAvgHealth: number,
  currentAvgOee: number,
  isKo: boolean
): { label: string; health: number; oee: number }[] {
  if (range === 'today') {
    return [
      { label: '08:00', health: Math.max(60, currentAvgHealth - 2), oee: Math.max(60, currentAvgOee - 3) },
      { label: '10:00', health: Math.max(60, currentAvgHealth - 1), oee: Math.max(60, currentAvgOee - 1) },
      { label: '12:00', health: currentAvgHealth, oee: currentAvgOee },
      { label: '14:00', health: Math.max(60, currentAvgHealth - 1), oee: currentAvgOee },
      { label: isKo ? '현재' : 'Hiện tại', health: currentAvgHealth, oee: currentAvgOee },
    ];
  }
  if (range === '7d') {
    return [
      { label: 'W-4', health: 80, oee: 81 },
      { label: 'W-3', health: 82, oee: 83 },
      { label: 'W-2', health: 83, oee: 84 },
      { label: 'W-1', health: 85, oee: 85 },
      { label: isKo ? '금주' : 'Tuần này', health: currentAvgHealth, oee: currentAvgOee },
    ];
  }
  if (range === '30d') {
    return [
      { label: isKo ? '1주차' : 'Tuần 1', health: 78, oee: 79 },
      { label: isKo ? '2주차' : 'Tuần 2', health: 81, oee: 82 },
      { label: isKo ? '3주차' : 'Tuần 3', health: 84, oee: 84 },
      { label: isKo ? '4주차' : 'Tuần 4', health: currentAvgHealth, oee: currentAvgOee },
    ];
  }
  return [
    { label: 'Oct 2026', health: 79, oee: 80 },
    { label: 'Nov 2026', health: 83, oee: 84 },
    { label: 'Dec 2026', health: currentAvgHealth, oee: currentAvgOee },
  ];
}

export function getDateRangeMultiplier(range: DateRangePreset): number {
  if (range === '7d') return 6;
  if (range === '30d') return 26;
  if (range === 'q4') return 72;
  return 1;
}

export function getDateRangeLabel(range: DateRangePreset, isKo: boolean): string {
  if (range === 'today') return '08 Dec 2026';
  if (range === '7d') return isKo ? '최근 7일 (W49)' : '7 ngày qua (W49)';
  if (range === '30d') return isKo ? '최근 30일 (11~12월)' : '30 ngày qua (T11–T12)';
  return isKo ? '2026년 4분기 누적' : 'Lũy kế Quý IV 2026';
}
