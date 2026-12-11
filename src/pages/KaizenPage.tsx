import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  GitBranch,
  Lightbulb,
  Newspaper,
  Plus,
  Share2,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { DepartmentHeader, KpiEditorialBox } from '../components/EditorialPrimitives';
import { DEPT_LABELS_I18N, trKaizen } from '../i18n/translations';
import {
  DepartmentId,
  KaizenCategory,
  KaizenProposal,
  KaizenReplication,
  KaizenStage,
  VendorId,
} from '../types/platform';

const CATEGORY_OPTIONS: KaizenCategory[] = [
  'Cycle Time',
  'Quality / Yield',
  'Jig & EQM',
  'Material & Cost',
  'Manpower / Ergonomics',
];

const STAGE_OPTIONS: KaizenStage[] = [
  'Idea',
  'Pilot Test',
  'Verified',
  'Standardized',
  'Best Practice',
];

export const KaizenPage: React.FC = () => {
  const {
    vendors,
    lines,
    kaizens,
    selectedVendorFilter,
    isVendorLocked,
    currentUser,
    language,
    addKaizen,
    updateKaizen,
    scoreAndCertifyKaizen,
    assignKaizenReplication,
    updateKaizenReplication,
    deleteKaizen,
    openNewsComposer,
    setInspectVendorId,
    setSelectedVendorFilter,
    uploadEvidenceFile,
  } = usePlatform();

  const isKo = language === 'ko';
  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;

  const canCreateProposal = currentUser.canCreate && currentUser.canEdit;
  const canEditOwnMetrics = currentUser.canEdit;
  const canApproveGroupKaizen =
    currentUser.vendorScope === 'ALL' &&
    (currentUser.canApproveAI || currentUser.role === 'Central Group Admin');

  const KAIZEN_TABS = [
    { id: 'overview', label: isKo ? '개요 및 벤더 스코어카드' : 'Overview & Scorecard' },
    { id: 'before-after', label: isKo ? '라인별 Before–After 개선' : 'Before–After Theo Dây Chuyền' },
    { id: 'best-practice', label: isKo ? 'Best Practice 수평 전개' : 'Best Practice & Nhân Rộng' },
  ];

  const [subTab, setSubTab] = useState<'overview' | 'before-after' | 'best-practice'>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<KaizenCategory | 'ALL'>('ALL');
  const [stageFilter, setStageFilter] = useState<KaizenStage | 'ALL'>('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  // Create Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newVendor, setNewVendor] = useState<VendorId>(
    currentUser.vendorScope === 'ALL' ? 'KHV' : currentUser.vendorScope
  );
  const [newLineCode, setNewLineCode] = useState('KHV-L01');
  const [newDept, setNewDept] = useState<DepartmentId>('Production');
  const [newCategory, setNewCategory] = useState<KaizenCategory>('Cycle Time');
  const [newTitle, setNewTitle] = useState('');
  const [newBeforeDesc, setNewBeforeDesc] = useState('');
  const [newAfterDesc, setNewAfterDesc] = useState('');
  const [newMetricName, setNewMetricName] = useState('Cycle Time');
  const [newMetricUnit, setNewMetricUnit] = useState('giây/pcs');
  const [newLowerIsBetter, setNewLowerIsBetter] = useState(true);
  const [newBeforeVal, setNewBeforeVal] = useState(20);
  const [newAfterVal, setNewAfterVal] = useState(14);
  const [newSavingsUsd, setNewSavingsUsd] = useState(3200);
  const [newManhours, setNewManhours] = useState(80);
  const [newOwner, setNewOwner] = useState(currentUser.name);
  const [newTargetDate, setNewTargetDate] = useState('2026-12-20');

  // Edit Before-After Detail Modal
  const [editingKaizenId, setEditingKaizenId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBeforeDesc, setEditBeforeDesc] = useState('');
  const [editAfterDesc, setEditAfterDesc] = useState('');
  const [editBeforeVal, setEditBeforeVal] = useState(0);
  const [editAfterVal, setEditAfterVal] = useState(0);
  const [editSavingsUsd, setEditSavingsUsd] = useState(0);
  const [editManhours, setEditManhours] = useState(0);
  const [editStage, setEditStage] = useState<KaizenStage>('Pilot Test');
  const [uploadingEvidence, setUploadingEvidence] = useState(false);

  // Scoring & Best Practice Certification Modal (Group Approvers only)
  const [scoringKaizenId, setScoringKaizenId] = useState<string | null>(null);
  const [scoreImpact, setScoreImpact] = useState(8);
  const [scoreFeasibility, setScoreFeasibility] = useState(8);
  const [scoreCost, setScoreCost] = useState(8);
  const [scoreScale, setScoreScale] = useState(8);
  const [promoteBp, setPromoteBp] = useState(true);

  // Assign Horizontal Replication Modal (Group Approvers only)
  const [assignRepKaizenId, setAssignRepKaizenId] = useState<string | null>(null);
  const [repTargetVendor, setRepTargetVendor] = useState<VendorId>('KTECH');
  const [repTargetLine, setRepTargetLine] = useState('KTC-L01');
  const [repAssignedOwner, setRepAssignedOwner] = useState('');
  const [repInitialStatus, setRepInitialStatus] = useState<'Recommended' | 'In Rollout'>('Recommended');

  // Update Own Replication Modal
  const [editRepTarget, setEditRepTarget] = useState<{
    kaizenId: string;
    vendorId: VendorId;
  } | null>(null);
  const [editRepLine, setEditRepLine] = useState('');
  const [editRepStatus, setEditRepStatus] = useState<KaizenReplication['status']>('In Rollout');
  const [editRepSavings, setEditRepSavings] = useState(0);

  const filteredVendors = useMemo(
    () =>
      effectiveVendorFilter === 'ALL'
        ? vendors
        : vendors.filter((v) => v.id === effectiveVendorFilter),
    [vendors, effectiveVendorFilter]
  );

  // Line proposals: scoped strictly to effectiveVendorFilter (when vendor-locked, only own factory)
  const scopedLineKaizens = useMemo(() => {
    return kaizens.filter(
      (k) => effectiveVendorFilter === 'ALL' || k.vendorId === effectiveVendorFilter
    );
  }, [kaizens, effectiveVendorFilter]);

  // Certified Best Practices: shared library across Group (approved best practices only)
  const certifiedBestPractices = useMemo(
    () => kaizens.filter((k) => k.isBestPractice || k.stage === 'Best Practice'),
    [kaizens]
  );

  const filteredLineProposals = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return scopedLineKaizens.filter((raw) => {
      const k = trKaizen(raw, language);
      if (categoryFilter !== 'ALL' && raw.category !== categoryFilter) return false;
      if (stageFilter !== 'ALL' && raw.stage !== stageFilter) return false;
      if (q) {
        return (
          raw.id.toLowerCase().includes(q) ||
          k.title.toLowerCase().includes(q) ||
          raw.lineCode.toLowerCase().includes(q) ||
          raw.vendorId.toLowerCase().includes(q) ||
          k.metricName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [scopedLineKaizens, categoryFilter, stageFilter, searchTerm, language]);

  // KPI Aggregates (live computed from kaizens)
  const totalProposals = scopedLineKaizens.length;
  const standardizedCount = scopedLineKaizens.filter(
    (k) => k.stage === 'Standardized' || k.stage === 'Best Practice'
  ).length;
  const bestPracticeOriginCount = scopedLineKaizens.filter((k) => k.isBestPractice).length;

  const directMonthlySavings = scopedLineKaizens.reduce((s, k) => s + k.monthlySavingsUsd, 0);
  const replicationVerifiedSavings = useMemo(() => {
    let total = 0;
    for (const bp of certifiedBestPractices) {
      for (const r of bp.replications) {
        if (effectiveVendorFilter === 'ALL' || r.vendorId === effectiveVendorFilter) {
          total += r.verifiedSavingsUsd || 0;
        }
      }
    }
    return total;
  }, [certifiedBestPractices, effectiveVendorFilter]);

  const totalMonthlySavings = directMonthlySavings + replicationVerifiedSavings;
  const totalManhoursSaved = scopedLineKaizens.reduce((s, k) => s + k.manhoursSavedMonth, 0);

  const scopedRepTargets = useMemo(() => {
    const list: KaizenReplication[] = [];
    for (const bp of certifiedBestPractices) {
      for (const r of bp.replications) {
        if (effectiveVendorFilter === 'ALL' || r.vendorId === effectiveVendorFilter) {
          list.push(r);
        }
      }
    }
    return list;
  }, [certifiedBestPractices, effectiveVendorFilter]);

  const adoptedRepCount = scopedRepTargets.filter((r) => r.status === 'Adopted').length;
  const replicationAdoptionPct =
    scopedRepTargets.length > 0
      ? Math.round((adoptedRepCount / scopedRepTargets.length) * 100)
      : 0;

  // Vendor Scorecard data
  const scorecardRows = useMemo(() => {
    return filteredVendors
      .map((v) => {
        const owned = kaizens.filter((k) => k.vendorId === v.id);
        const standardized = owned.filter(
          (k) => k.stage === 'Standardized' || k.stage === 'Best Practice'
        ).length;
        const bestPractices = owned.filter((k) => k.isBestPractice).length;
        const avgScore =
          owned.length > 0
            ? Math.round(owned.reduce((s, k) => s + k.scores.totalScore, 0) / owned.length)
            : 0;
        const ownedSavings = owned.reduce((s, k) => s + k.monthlySavingsUsd, 0);
        const repAdopted = kaizens.reduce(
          (acc, bp) =>
            acc +
            bp.replications.filter((r) => r.vendorId === v.id && r.status === 'Adopted').length,
          0
        );
        const repAssigned = kaizens.reduce(
          (acc, bp) => acc + bp.replications.filter((r) => r.vendorId === v.id).length,
          0
        );
        const repSavings = kaizens.reduce(
          (acc, bp) =>
            acc +
            bp.replications
              .filter((r) => r.vendorId === v.id)
              .reduce((rs, r) => rs + (r.verifiedSavingsUsd || 0), 0),
          0
        );
        const manhours = owned.reduce((s, k) => s + k.manhoursSavedMonth, 0);

        return {
          vendorId: v.id,
          name: v.name,
          proposalsCount: owned.length,
          standardized,
          bestPractices,
          avgScore,
          repAdopted,
          repAssigned,
          totalSavingsUsd: ownedSavings + repSavings,
          manhours,
        };
      })
      .sort((a, b) => b.avgScore - a.avgScore || b.totalSavingsUsd - a.totalSavingsUsd);
  }, [filteredVendors, kaizens]);

  const stagePipelineData = useMemo(() => {
    const stageLabelMap: Record<KaizenStage, string> = isKo
      ? {
          Idea: '제안',
          'Pilot Test': '시범 적용',
          Verified: '효과 검증',
          Standardized: '표준화',
          'Best Practice': 'Best Practice',
        }
      : {
          Idea: 'Đề xuất',
          'Pilot Test': 'Thử nghiệm',
          Verified: 'Đã kiểm chứng',
          Standardized: 'Chuẩn hóa',
          'Best Practice': 'Best Practice',
        };
    return STAGE_OPTIONS.map((st) => ({
      stage: stageLabelMap[st],
      count: scopedLineKaizens.filter((k) => k.stage === st).length,
    }));
  }, [scopedLineKaizens, isKo]);

  const computeDeltaPct = (k: KaizenProposal) => {
    if (k.beforeValue === 0) return 0;
    const diff = k.lowerIsBetter ? k.beforeValue - k.afterValue : k.afterValue - k.beforeValue;
    return Math.round((diff / Math.abs(k.beforeValue)) * 100);
  };

  const openEditModal = (k: KaizenProposal) => {
    setEditingKaizenId(k.id);
    setEditTitle(k.title);
    setEditBeforeDesc(k.problemBefore);
    setEditAfterDesc(k.solutionAfter);
    setEditBeforeVal(k.beforeValue);
    setEditAfterVal(k.afterValue);
    setEditSavingsUsd(k.monthlySavingsUsd);
    setEditManhours(k.manhoursSavedMonth);
    setEditStage(k.stage);
  };

  const openScoringModal = (k: KaizenProposal) => {
    setScoringKaizenId(k.id);
    setScoreImpact(k.scores.impact);
    setScoreFeasibility(k.scores.feasibility);
    setScoreCost(k.scores.costEfficiency);
    setScoreScale(k.scores.scalability);
    setPromoteBp(k.isBestPractice || k.scores.totalScore >= 85);
  };

  const openAssignRepModal = (bp: KaizenProposal) => {
    const candidate = vendors.find((v) => v.id !== bp.vendorId)?.id || 'KTECH';
    const candidateLine = lines.find((l) => l.vendorId === candidate)?.lineCode || `${candidate}-L01`;
    setAssignRepKaizenId(bp.id);
    setRepTargetVendor(candidate);
    setRepTargetLine(candidateLine);
    setRepAssignedOwner(vendors.find((v) => v.id === candidate)?.director || '');
    setRepInitialStatus('Recommended');
  };

  const openEditRepModal = (kaizenId: string, rep: KaizenReplication) => {
    setEditRepTarget({ kaizenId, vendorId: rep.vendorId });
    setEditRepLine(rep.targetLine);
    setEditRepStatus(rep.status);
    setEditRepSavings(rep.verifiedSavingsUsd || 0);
  };

  const exportKaizenCsv = () => {
    const header = [
      'ID',
      'Vendor',
      'Line',
      'Department',
      'Category',
      'Stage',
      'Title',
      'Metric',
      'Before',
      'After',
      'Unit',
      'MonthlySavingsUSD',
      'ManhoursSaved',
      'Score',
      'BestPractice',
    ].join(',');
    const rows = scopedLineKaizens.map((k) =>
      [
        k.id,
        k.vendorId,
        k.lineCode,
        k.department,
        k.category,
        k.stage,
        `"${k.title.replace(/"/g, '""')}"`,
        `"${k.metricName.replace(/"/g, '""')}"`,
        k.beforeValue,
        k.afterValue,
        k.metricUnit,
        k.monthlySavingsUsd,
        k.manhoursSavedMonth,
        k.scores.totalScore,
        k.isBestPractice ? 'YES' : 'NO',
      ].join(',')
    );
    const blob = new Blob([`\uFEFF${[header, ...rows].join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VENDOR360_Kaizen_${effectiveVendorFilter}_2026-12-08.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(isKo ? 'Kaizen CSV 내보내기 완료' : 'Đã xuất báo cáo Kaizen CSV thành công.');
  };

  const editingKaizen = editingKaizenId
    ? kaizens.find((k) => k.id === editingKaizenId) || null
    : null;
  const scoringKaizen = scoringKaizenId
    ? kaizens.find((k) => k.id === scoringKaizenId) || null
    : null;
  const assignRepKaizen = assignRepKaizenId
    ? kaizens.find((k) => k.id === assignRepKaizenId) || null
    : null;

  const liveWeightedPreview = Math.round(
    scoreImpact * 3 + scoreFeasibility * 2 + scoreCost * 3 + scoreScale * 2
  );

  const stageLabel = (st: KaizenStage) => {
    if (!isKo) {
      if (st === 'Idea') return 'Đề xuất mới';
      if (st === 'Pilot Test') return 'Đang thử nghiệm';
      if (st === 'Verified') return 'Đã kiểm chứng';
      if (st === 'Standardized') return 'Đã chuẩn hóa';
      return 'Best Practice';
    }
    if (st === 'Idea') return '신규 제안';
    if (st === 'Pilot Test') return '시범 적용';
    if (st === 'Verified') return '효과 검증';
    if (st === 'Standardized') return '표준화';
    return 'Best Practice';
  };

  const stageToneClass = (st: KaizenStage) => {
    if (st === 'Best Practice') return 'text-[#15803D] font-bold';
    if (st === 'Standardized' || st === 'Verified') return 'text-[#0B192C] font-bold';
    if (st === 'Pilot Test') return 'text-[#B45309] font-bold';
    return 'text-[#475569] font-semibold';
  };

  const repStatusLabel = (st: KaizenReplication['status']) => {
    if (isKo) {
      if (st === 'Adopted') return '적용 완료 ✓';
      if (st === 'In Rollout') return '적용 진행 중';
      if (st === 'Recommended') return '권장 배정';
      return '해당 없음';
    }
    if (st === 'Adopted') return 'Đã nhân rộng ✓';
    if (st === 'In Rollout') return 'Đang triển khai';
    if (st === 'Recommended') return 'Đề xuất áp dụng';
    return 'Không áp dụng';
  };

  const topScorecard = scorecardRows[0];
  const topSavingsKaizen = [...scopedLineKaizens].sort(
    (a, b) => b.monthlySavingsUsd - a.monthlySavingsUsd
  )[0];

  return (
    <div className="space-y-6">
      <DepartmentHeader
        editionTitle={
          isKo ? 'KAIZEN · 지속적 개선 및 수평 전개' : 'CẢI TIẾN (KAIZEN) · BEFORE–AFTER & YOKOTEN'
        }
        headline={
          isKo
            ? '라인별 Before–After 개선 추적 및 7개 벤더 Best Practice 수평 전개'
            : 'Theo Dõi Cải Tiến Before–After Theo Dây Chuyền & Nhân Rộng Best Practice Liên Vendor'
        }
        subtitle={
          isKo
            ? '공정 개선 제안 등록, 정량 효과 검증, 4대 기준 점수 평가 및 우수 사례 전사 확산 현황'
            : 'Quản trị sáng kiến cải tiến dây chuyền, đo lường hiệu quả Trước–Sau, chấm điểm ROI và điều phối nhân rộng chuẩn mực giữa 7 nhà máy'
        }
        subTabs={KAIZEN_TABS}
        activeSubTab={subTab}
        onSubTabChange={(id) => setSubTab(id as typeof subTab)}
        rightActions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportKaizenCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-[#D4CCB8] text-[#14181F] text-xs font-bold hover:border-[#0B192C] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {isKo ? 'CSV 내보내기' : 'Xuất CSV'}
            </button>
            {canCreateProposal && (
              <button
                type="button"
                onClick={() => {
                  const targetV =
                    currentUser.vendorScope === 'ALL' ? 'KHV' : currentUser.vendorScope;
                  setNewVendor(targetV);
                  setNewLineCode(
                    lines.find((l) => l.vendorId === targetV)?.lineCode || `${targetV}-L01`
                  );
                  setShowCreateModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                {isKo ? '개선 제안 등록' : 'Gửi đề xuất Kaizen'}
              </button>
            )}
          </div>
        }
      />

      {notice && (
        <div className="bg-[#DCFCE7] border border-[#15803D] text-[#15803D] px-4 py-2 text-xs font-bold flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 5-Box Editorial KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiEditorialBox
          label={isKo ? '등록 개선 과제' : 'Tổng đề xuất Kaizen'}
          value={totalProposals}
          sublabel={
            isKo
              ? `${standardizedCount}건 표준화 / Best Practice`
              : `${standardizedCount} đã chuẩn hóa / Best Practice`
          }
          onClick={() => setSubTab('before-after')}
        />
        <KpiEditorialBox
          label={isKo ? '월간 누적 절감액' : 'Tiết kiệm ước tính / tháng'}
          value={`$${totalMonthlySavings.toLocaleString()}`}
          sublabel={
            replicationVerifiedSavings > 0
              ? isKo
                ? `수평전개 검증 +$${replicationVerifiedSavings.toLocaleString()}`
                : `Gồm +$${replicationVerifiedSavings.toLocaleString()} từ nhân rộng`
              : isKo
                ? '직접 공정 절감 기준'
                : 'Từ cải tiến trực tiếp tại line'
          }
          tone="good"
        />
        <KpiEditorialBox
          label={isKo ? '월간 절감 공수' : 'Giờ công tiết kiệm / tháng'}
          value={`${totalManhoursSaved.toLocaleString()}h`}
          sublabel={isKo ? '인력 효율 향상 합계' : 'Tối ưu thao tác & thời gian chờ'}
          tone="good"
        />
        <KpiEditorialBox
          label={isKo ? 'Best Practice 인증' : 'Best Practice chứng nhận'}
          value={
            effectiveVendorFilter === 'ALL'
              ? certifiedBestPractices.length
              : bestPracticeOriginCount
          }
          sublabel={
            effectiveVendorFilter === 'ALL'
              ? isKo
                ? '그룹 표준 확산 대상'
                : 'Đủ chuẩn nhân rộng liên Vendor'
              : isKo
                ? `그룹 전체 ${certifiedBestPractices.length}건 공유`
                : `Toàn Group có ${certifiedBestPractices.length} chuẩn chung`
          }
          tone="default"
          onClick={() => setSubTab('best-practice')}
        />
        <KpiEditorialBox
          label={isKo ? '수평 전개 이행률' : 'Tỷ lệ nhân rộng (Yokoten)'}
          value={`${replicationAdoptionPct}%`}
          sublabel={`${adoptedRepCount}/${scopedRepTargets.length} ${isKo ? '건 적용 완료' : 'lượt đã áp dụng'}`}
          tone={replicationAdoptionPct >= 50 ? 'good' : 'warn'}
          onClick={() => setSubTab('best-practice')}
        />
      </div>

      {/* TAB 1: OVERVIEW & SCORECARD */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Vendor Kaizen Score & Savings Chart */}
            <div className="lg:col-span-7 bg-white border border-[#D4CCB8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2 mb-3">
                <h2 className="font-serif-editorial text-lg font-extrabold text-[#14181F]">
                  {isKo
                    ? `벤더별 월간 절감액(USD) 및 Kaizen 점수 (${filteredVendors.length}개사)`
                    : `Hiệu quả tiết kiệm ($/tháng) theo Vendor (${filteredVendors.length} Vendor)`}
                </h2>
                <span className="text-[11px] font-mono-data text-[#64748B]">
                  {isKo ? '실시간 데이터 연동' : 'Tổng hợp trực tiếp + nhân rộng'}
                </span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scorecardRows} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis dataKey="vendorId" tick={{ fontSize: 11, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#334155' }} />
                    <Tooltip
                      formatter={(val, name) =>
                        name === 'totalSavingsUsd'
                          ? [
                              `$${Number(val ?? 0).toLocaleString()}`,
                              isKo ? '월간 절감' : 'Tiết kiệm/tháng',
                            ]
                          : [String(val ?? ''), String(name ?? '')]
                      }
                    />
                    <Bar dataKey="totalSavingsUsd" name="totalSavingsUsd">
                      {scorecardRows.map((row) => (
                        <Cell
                          key={row.vendorId}
                          fill={
                            row.avgScore >= 90
                              ? '#15803D'
                              : row.avgScore >= 82
                                ? '#0B192C'
                                : '#D97706'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Stage Funnel & Dynamic Executive Insight */}
            <div className="lg:col-span-5 bg-white border border-[#D4CCB8] p-4 flex flex-col justify-between">
              <div>
                <h2 className="font-serif-editorial text-lg font-extrabold text-[#14181F] border-b border-[#E5DEC9] pb-2 mb-3">
                  {isKo ? '개선 단계별 파이프라인' : 'Phễu tiến độ Kaizen hiện tại'}
                </h2>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={stagePipelineData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="stage"
                        width={96}
                        tick={{ fontSize: 11, fill: '#14181F' }}
                      />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0B192C" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-[#E5DEC9] text-xs text-[#334155] leading-relaxed">
                {topScorecard && topSavingsKaizen ? (
                  isKo ? (
                    <>
                      <strong>{topScorecard.vendorId}</strong>가 평균{' '}
                      <strong className="font-mono-data">{topScorecard.avgScore}/100점</strong>·월{' '}
                      <strong className="font-mono-data">
                        ${topScorecard.totalSavingsUsd.toLocaleString()}
                      </strong>{' '}
                      절감으로 선두를 기록 중이며, 최다 절감 과제는{' '}
                      <strong>{topSavingsKaizen.id}</strong> (
                      {trKaizen(topSavingsKaizen, language).lineCode})입니다.
                    </>
                  ) : (
                    <>
                      Đơn vị dẫn đầu: <strong>{topScorecard.vendorId}</strong> đạt điểm trung bình{' '}
                      <strong className="font-mono-data">{topScorecard.avgScore}/100</strong> và tiết
                      kiệm{' '}
                      <strong className="font-mono-data">
                        ${topScorecard.totalSavingsUsd.toLocaleString()}/tháng
                      </strong>
                      . Sáng kiến hiệu quả cao nhất: <strong>{topSavingsKaizen.id}</strong> trên
                      chuyền <strong>{topSavingsKaizen.lineCode}</strong>.
                    </>
                  )
                ) : isKo ? (
                  '등록된 개선 과제가 없습니다.'
                ) : (
                  'Chưa có đề xuất Kaizen nào trong phạm vi đang chọn.'
                )}
              </div>
            </div>
          </div>

          {/* Vendor Kaizen Scorecard Table */}
          <div className="bg-white border border-[#D4CCB8]">
            <div className="px-4 py-3 border-b border-[#D4CCB8] flex flex-wrap items-center justify-between gap-2 bg-[#F7F3E9]">
              <h2 className="font-serif-editorial text-lg font-extrabold text-[#14181F]">
                {isKo
                  ? `벤더 Kaizen 성과 스코어카드 (${scorecardRows.length}개사)`
                  : `Bảng Xếp Hạng & Chấm Điểm Kaizen Theo Vendor (${scorecardRows.length} Vendor)`}
              </h2>
              <button
                type="button"
                onClick={() => setSubTab('best-practice')}
                className="text-xs font-bold text-[#B91C1C] hover:underline cursor-pointer"
              >
                {isKo ? '수평 전개 매트릭스 보기 →' : 'Mở Ma trận Nhân rộng Best Practice →'}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#FAF7F0] border-b border-[#D4CCB8] text-[11px] uppercase tracking-wider text-[#475569]">
                    <th className="py-2.5 px-3 text-left">{isKo ? '순위' : 'Hạng'}</th>
                    <th className="py-2.5 px-3 text-left">Vendor</th>
                    <th className="py-2.5 px-3 text-right">{isKo ? '제안 수' : 'Đề xuất'}</th>
                    <th className="py-2.5 px-3 text-right">{isKo ? '표준화' : 'Chuẩn hóa'}</th>
                    <th className="py-2.5 px-3 text-right">Best Practice</th>
                    <th className="py-2.5 px-3 text-right">
                      {isKo ? '인수 적용 (Yokoten)' : 'Đã nhận nhân rộng'}
                    </th>
                    <th className="py-2.5 px-3 text-right">{isKo ? '평균 점수' : 'Điểm TB (/100)'}</th>
                    <th className="py-2.5 px-3 text-right">{isKo ? '절감 공수' : 'Giờ công'}</th>
                    <th className="py-2.5 px-3 text-right">{isKo ? '월간 절감' : 'Tiết kiệm/tháng'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {scorecardRows.map((row, idx) => (
                    <tr
                      key={row.vendorId}
                      onClick={() => {
                        if (!isVendorLocked) setSelectedVendorFilter(row.vendorId);
                        setInspectVendorId(row.vendorId);
                      }}
                      className="hover:bg-[#FAF7F0] cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono-data font-bold text-[#475569]">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-[#0B192C]">
                        {row.vendorId}
                        <span className="ml-2 font-normal text-[#64748B]">{row.name}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.proposalsCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{row.standardized}</td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold text-[#15803D]">
                        {row.bestPractices}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {row.repAdopted}/{row.repAssigned}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold">
                        <span
                          className={
                            row.avgScore >= 88
                              ? 'text-[#15803D]'
                              : row.avgScore >= 80
                                ? 'text-[#0B192C]'
                                : 'text-[#B45309]'
                          }
                        >
                          {row.avgScore}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">
                        {row.manhours.toLocaleString()}h
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data font-bold text-[#15803D]">
                        ${row.totalSavingsUsd.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LINE-BY-LINE BEFORE-AFTER PROPOSALS */}
      {subTab === 'before-after' && (
        <div className="space-y-4">
          {/* Filter Controls */}
          <div className="bg-[#F2EDE1] border border-[#D4CCB8] p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isKo
                    ? 'ID, 라인 코드(DRM-L01), 제목, 지표 검색...'
                    : 'Tìm mã Kaizen, mã chuyền (DRM-L01), tiêu đề, chỉ số...'
                }
                className="bg-white border border-[#D4CCB8] px-3 py-1.5 text-xs w-full sm:w-72 focus:outline-none focus:border-[#0B192C]"
              />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as KaizenCategory | 'ALL')}
                className="bg-white border border-[#D4CCB8] px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">{isKo ? '전체 개선 영역' : 'Tất cả hạng mục'}</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value as KaizenStage | 'ALL')}
                className="bg-white border border-[#D4CCB8] px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">{isKo ? '전체 단계' : 'Tất cả giai đoạn'}</option>
                {STAGE_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {stageLabel(st)}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs font-mono-data text-[#475569]">
              {filteredLineProposals.length} / {scopedLineKaizens.length}{' '}
              {isKo ? '건 표시' : 'đề xuất'}
            </span>
          </div>

          {filteredLineProposals.length === 0 ? (
            <div className="bg-white border border-[#D4CCB8] p-8 text-center space-y-3">
              <Lightbulb className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <div className="text-sm font-bold text-[#14181F]">
                {isKo
                  ? '조건에 해당하는 개선 제안이 없습니다.'
                  : 'Không tìm thấy đề xuất cải tiến nào phù hợp bộ lọc.'}
              </div>
              <p className="text-xs text-[#64748B]">
                {isKo
                  ? '필터를 초기화하거나 현장의 첫 번째 Before–After 개선 과제를 등록하세요.'
                  : 'Hãy đặt lại bộ lọc hoặc tạo đề xuất Before–After mới cho dây chuyền.'}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                {(searchTerm || categoryFilter !== 'ALL' || stageFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setCategoryFilter('ALL');
                      setStageFilter('ALL');
                    }}
                    className="px-3 py-1.5 border border-[#D4CCB8] bg-[#FAF7F0] text-xs font-bold cursor-pointer"
                  >
                    {isKo ? '필터 초기화' : 'Xóa bộ lọc'}
                  </button>
                )}
                {canCreateProposal && (
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="px-3 py-1.5 bg-[#0B192C] text-white text-xs font-bold cursor-pointer"
                  >
                    {isKo ? '+ 첫 개선 제안 등록' : '+ Gửi đề xuất Kaizen'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLineProposals.map((raw) => {
                const k = trKaizen(raw, language);
                const deltaPct = computeDeltaPct(raw);
                const canEditThis =
                  canEditOwnMetrics &&
                  (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === raw.vendorId);

                return (
                  <article key={raw.id} className="bg-white border border-[#D4CCB8] p-4 space-y-3">
                    {/* Unboxed Clean Editorial Metadata Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                        <span className="font-mono-data font-bold text-[#0B192C]">{raw.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#14181F]">{raw.vendorId}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-data">{raw.lineCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{DEPT_LABELS_I18N[language][raw.department]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{raw.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={stageToneClass(raw.stage)}>{stageLabel(raw.stage)}</span>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono-data">
                        <span>
                          {isKo ? '평가점수:' : 'Điểm Kaizen:'}{' '}
                          <strong
                            className={
                              raw.scores.totalScore >= 85 ? 'text-[#15803D]' : 'text-[#0B192C]'
                            }
                          >
                            {raw.scores.totalScore}/100
                          </strong>
                        </span>
                        {raw.isBestPractice && (
                          <span className="inline-flex items-center gap-1 text-[#15803D] font-bold">
                            <Award className="w-3.5 h-3.5" />
                            Best Practice
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif-editorial text-lg font-extrabold text-[#14181F]">
                        {k.title}
                      </h3>
                      <div className="text-[11px] text-[#64748B]">
                        {isKo ? '제안/담당:' : 'Đề xuất / Phụ trách:'}{' '}
                        <strong className="text-[#14181F]">{raw.owner}</strong> ·{' '}
                        <span className="font-mono-data">{raw.targetDate}</span>
                      </div>
                    </div>

                    {/* Side-by-Side Before -> Impact -> After Comparison Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-12 border border-[#D4CCB8] divide-y md:divide-y-0 md:divide-x divide-[#D4CCB8]">
                      <div className="md:col-span-5 p-3 bg-[#FAF7F0]">
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#B91C1C] mb-1">
                          <span>{isKo ? '개선 전 (BEFORE)' : 'TRƯỚC CẢI TIẾN (BEFORE)'}</span>
                          <span className="font-mono-data">
                            {raw.beforeValue} {k.metricUnit}
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] leading-relaxed">{k.problemBefore}</p>
                      </div>

                      <div className="md:col-span-2 p-3 bg-white flex flex-col items-center justify-center text-center">
                        <div className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">
                          {k.metricName}
                        </div>
                        <div
                          className={`mt-1 text-xl font-black font-mono-data flex items-center gap-1 ${
                            deltaPct >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          <ArrowRight className="w-4 h-4 shrink-0" />
                          <span>
                            {deltaPct >= 0
                              ? raw.lowerIsBetter
                                ? `-${deltaPct}%`
                                : `+${deltaPct}%`
                              : `${deltaPct}%`}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] font-mono-data font-bold text-[#0B192C]">
                          ${raw.monthlySavingsUsd.toLocaleString()}/{isKo ? '월' : 'th'}
                        </div>
                        <div className="text-[10px] font-mono-data text-[#64748B]">
                          {raw.manhoursSavedMonth}h / {isKo ? '월' : 'th'}
                        </div>
                      </div>

                      <div className="md:col-span-5 p-3 bg-[#F4FBF6]">
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#15803D] mb-1">
                          <span>{isKo ? '개선 후 (AFTER)' : 'SAU CẢI TIẾN (AFTER)'}</span>
                          <span className="font-mono-data">
                            {raw.afterValue} {k.metricUnit}
                          </span>
                        </div>
                        <p className="text-xs text-[#14181F] leading-relaxed">{k.solutionAfter}</p>
                      </div>
                    </div>

                    {/* Evidence thumbnails if uploaded */}
                    {raw.evidenceFiles && raw.evidenceFiles.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                        <span className="font-semibold">
                          {isKo ? '현장 증빙:' : 'Ảnh / Chứng từ hiện trường:'}
                        </span>
                        {raw.evidenceFiles.map((ev) => (
                          <a
                            key={ev.id}
                            href={ev.url}
                            target="_blank"
                            rel="noreferrer"
                            className="underline font-mono-data text-[#0B192C] hover:text-[#B91C1C]"
                          >
                            {ev.name}
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="text-[11px] text-[#64748B]">
                        {raw.approvedBy ? (
                          <span>
                            {isKo ? '인증 승인:' : 'Hội đồng duyệt:'}{' '}
                            <strong className="text-[#14181F]">{raw.approvedBy}</strong> (
                            {raw.approvedAt})
                          </span>
                        ) : (
                          <span>
                            {isKo ? '제출일:' : 'Ngày gửi:'}{' '}
                            <span className="font-mono-data">{raw.submittedDate}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canEditThis && (
                          <button
                            type="button"
                            onClick={() => openEditModal(raw)}
                            className="px-2.5 py-1 border border-[#D4CCB8] bg-[#FAF7F0] hover:border-[#0B192C] text-xs font-semibold cursor-pointer"
                          >
                            {isKo ? 'Before–After 수정' : 'Cập nhật Before–After'}
                          </button>
                        )}
                        {canApproveGroupKaizen && (
                          <button
                            type="button"
                            onClick={() => openScoringModal(raw)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] hover:bg-[#1E3A5F] text-white text-xs font-bold cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            {isKo ? '평가 및 Best Practice 인증' : 'Chấm điểm & Best Practice'}
                          </button>
                        )}
                        {currentUser.canCreate && (
                          <button
                            type="button"
                            onClick={() =>
                              openNewsComposer({
                                category: 'TÍCH CỰC',
                                department: raw.department,
                                vendorId: raw.vendorId,
                                linkedPage: 'kaizen',
                                headline: `Kaizen (${raw.vendorId}): ${raw.title}`,
                                summary: `${raw.metricName}: ${raw.beforeValue} → ${raw.afterValue} ${raw.metricUnit} (Tiết kiệm $${raw.monthlySavingsUsd.toLocaleString()}/tháng).`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D4CCB8] bg-white hover:border-[#B91C1C] text-xs font-semibold cursor-pointer"
                          >
                            <Newspaper className="w-3 h-3 text-[#B91C1C]" />
                            {isKo ? '뉴스 발행' : 'Đưa tin'}
                          </button>
                        )}
                        {currentUser.canDelete && (
                          <button
                            type="button"
                            onClick={() => {
                              if (deleteKaizen(raw.id)) {
                                notify(isKo ? `삭제 완료: ${raw.id}` : `Đã xóa đề xuất ${raw.id}.`);
                              }
                            }}
                            className="p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                            title={isKo ? '삭제' : 'Xóa đề xuất'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BEST PRACTICE LIBRARY & CROSS-VENDOR REPLICATION */}
      {subTab === 'best-practice' && (
        <div className="space-y-6">
          {/* Matrix Section */}
          <div className="bg-white border border-[#D4CCB8]">
            <div className="px-4 py-3 border-b border-[#D4CCB8] bg-[#F7F3E9] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-editorial text-lg font-extrabold text-[#14181F]">
                  {isVendorLocked
                    ? isKo
                      ? `${currentUser.vendorScope} 공장 Best Practice 수평 전개 현황`
                      : `Tình hình Tiếp nhận Best Practice tại ${currentUser.vendorScope}`
                    : isKo
                      ? '그룹 Best Practice 수평 전개 (Yokoten) 매트릭스'
                      : 'Ma Trận Nhân Rộng Best Practice Liên Vendor (Yokoten)'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {isKo
                    ? '인증된 우수 개선 사례의 각 벤더별 적용 및 절감 검증 추적'
                    : 'Theo dõi các chuẩn mực cải tiến đã được Hội đồng Group phê duyệt và trạng thái triển khai sang từng nhà máy'}
                </p>
              </div>
              <span className="text-xs font-mono-data font-bold text-[#0B192C]">
                {certifiedBestPractices.length}{' '}
                {isKo ? '건 그룹 표준 인증' : 'Best Practices chuẩn hóa'}
              </span>
            </div>

            {certifiedBestPractices.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                {isKo
                  ? '아직 그룹 Best Practice로 인증된 과제가 없습니다.'
                  : 'Chưa có sáng kiến nào được chứng nhận Group Best Practice.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#FAF7F0] border-b border-[#D4CCB8] text-[11px] uppercase tracking-wider text-[#475569]">
                      <th className="py-2.5 px-3 text-left">Best Practice</th>
                      <th className="py-2.5 px-3 text-left">{isKo ? '원천 벤더' : 'Đơn vị gốc'}</th>
                      <th className="py-2.5 px-3 text-right">{isKo ? '점수' : 'Điểm'}</th>
                      {filteredVendors.map((v) => (
                        <th key={v.id} className="py-2.5 px-2.5 text-center">
                          {v.id}
                        </th>
                      ))}
                      {canApproveGroupKaizen && (
                        <th className="py-2.5 px-3 text-right">{isKo ? '배포' : 'Điều phối'}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {certifiedBestPractices.map((raw) => {
                      const bp = trKaizen(raw, language);
                      return (
                        <tr key={raw.id} className="hover:bg-[#FAF7F0]">
                          <td className="py-2.5 px-3 max-w-xs">
                            <div className="font-mono-data font-bold text-[#0B192C]">{raw.id}</div>
                            <div className="font-semibold text-[#14181F] line-clamp-2">{bp.title}</div>
                            <div className="text-[11px] font-mono-data text-[#15803D]">
                              {bp.metricName}: {raw.beforeValue} → {raw.afterValue} {bp.metricUnit}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#14181F]">
                            {raw.vendorId}
                            <div className="text-[11px] font-normal font-mono-data text-[#64748B]">
                              {raw.lineCode}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-data font-bold text-[#15803D]">
                            {raw.scores.totalScore}/100
                          </td>
                          {filteredVendors.map((v) => {
                            if (v.id === raw.vendorId) {
                              return (
                                <td
                                  key={v.id}
                                  className="py-2.5 px-2.5 text-center text-[11px] font-bold text-[#0B192C] bg-[#F1F5F9]"
                                >
                                  {isKo ? '표준 원천' : 'Chuẩn gốc'}
                                </td>
                              );
                            }
                            const rep = raw.replications.find((r) => r.vendorId === v.id);
                            const canUpdateRep =
                              canCreateProposal &&
                              (currentUser.vendorScope === 'ALL' ||
                                currentUser.vendorScope === v.id);

                            if (!rep) {
                              return (
                                <td key={v.id} className="py-2.5 px-2.5 text-center text-[#94A3B8]">
                                  —
                                </td>
                              );
                            }

                            const tone =
                              rep.status === 'Adopted'
                                ? 'text-[#15803D] bg-[#F0FDF4]'
                                : rep.status === 'In Rollout'
                                  ? 'text-[#B45309] bg-[#FFFBEB]'
                                  : 'text-[#0B192C] bg-white';

                            return (
                              <td key={v.id} className={`py-2 px-2 text-center ${tone}`}>
                                <div className="text-[11px] font-bold">{repStatusLabel(rep.status)}</div>
                                <div className="text-[10px] font-mono-data text-[#475569]">
                                  {rep.targetLine}
                                </div>
                                {rep.verifiedSavingsUsd ? (
                                  <div className="text-[10px] font-mono-data font-bold text-[#15803D]">
                                    +${rep.verifiedSavingsUsd.toLocaleString()}
                                  </div>
                                ) : null}
                                {canUpdateRep && (
                                  <button
                                    type="button"
                                    onClick={() => openEditRepModal(raw.id, rep)}
                                    className="mt-1 underline text-[10px] font-semibold text-[#0B192C] cursor-pointer"
                                  >
                                    {isKo ? '진행 업데이트' : 'Cập nhật'}
                                  </button>
                                )}
                              </td>
                            );
                          })}
                          {canApproveGroupKaizen && (
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => openAssignRepModal(raw)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B192C] hover:bg-[#1E3A5F] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                <Share2 className="w-3 h-3" />
                                {isKo ? '전개 배정' : 'Giao nhân rộng'}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Certified Best Practice Detailed Library Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certifiedBestPractices.map((raw) => {
              const bp = trKaizen(raw, language);
              const myRep =
                effectiveVendorFilter !== 'ALL'
                  ? raw.replications.find((r) => r.vendorId === effectiveVendorFilter)
                  : null;
              const visibleReps =
                effectiveVendorFilter === 'ALL'
                  ? raw.replications
                  : myRep
                    ? [myRep]
                    : [];

              return (
                <div key={raw.id} className="bg-white border border-[#D4CCB8] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs border-b border-[#E5DEC9] pb-2">
                    <div className="flex items-center gap-2 text-[#475569]">
                      <Award className="w-4 h-4 text-[#15803D]" />
                      <span className="font-mono-data font-bold text-[#0B192C]">{raw.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-bold text-[#14181F]">{raw.vendorId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-data">{raw.lineCode}</span>
                    </div>
                    <span className="font-mono-data font-bold text-[#15803D]">
                      {raw.scores.totalScore}/100
                    </span>
                  </div>

                  <h3 className="font-serif-editorial text-base font-extrabold text-[#14181F]">
                    {bp.title}
                  </h3>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#FAF7F0] border border-[#E5DEC9] p-2.5">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#B91C1C]">Before</div>
                      <div className="font-mono-data font-bold text-[#14181F]">
                        {raw.beforeValue} {bp.metricUnit}
                      </div>
                      <p className="text-[11px] text-[#475569] mt-0.5 line-clamp-2">
                        {bp.problemBefore}
                      </p>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#15803D]">After</div>
                      <div className="font-mono-data font-bold text-[#15803D]">
                        {raw.afterValue} {bp.metricUnit}
                      </div>
                      <p className="text-[11px] text-[#14181F] mt-0.5 line-clamp-2">
                        {bp.solutionAfter}
                      </p>
                    </div>
                  </div>

                  {/* Rubric Breakdown */}
                  <div className="grid grid-cols-4 gap-2 text-center text-[11px] border-t border-b border-[#E5DEC9] py-2 font-mono-data">
                    <div>
                      <div className="text-[#64748B]">{isKo ? '효과(30%)' : 'Tác động'}</div>
                      <div className="font-bold">{raw.scores.impact}/10</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">{isKo ? '실현(20%)' : 'Khả thi'}</div>
                      <div className="font-bold">{raw.scores.feasibility}/10</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">ROI (30%)</div>
                      <div className="font-bold">{raw.scores.costEfficiency}/10</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">{isKo ? '확산(20%)' : 'Nhân rộng'}</div>
                      <div className="font-bold">{raw.scores.scalability}/10</div>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-[#0B192C] flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5" />
                      {effectiveVendorFilter === 'ALL'
                        ? isKo
                          ? `타 벤더 수평 전개 (${visibleReps.length})`
                          : `Danh sách nhà máy nhận nhân rộng (${visibleReps.length})`
                        : isKo
                          ? `${effectiveVendorFilter} 적용 상태`
                          : `Trạng thái tiếp nhận tại ${effectiveVendorFilter}`}
                    </div>
                    {visibleReps.length === 0 ? (
                      <div className="text-[11px] text-[#64748B]">
                        {raw.vendorId === effectiveVendorFilter
                          ? isKo
                            ? '본 공장이 표준 원천입니다.'
                            : 'Nhà máy của bạn là đơn vị khởi tạo chuẩn gốc.'
                          : isKo
                            ? '배정된 전개 대상이 없습니다.'
                            : 'Chưa có lệnh triển khai cho phạm vi này.'}
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E5DEC9] border border-[#E5DEC9]">
                        {visibleReps.map((r) => (
                          <div
                            key={r.vendorId}
                            className="px-2.5 py-1.5 flex items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-bold">{r.vendorId}</span>
                              <span className="text-[#64748B] mx-1.5">·</span>
                              <span className="font-mono-data">{r.targetLine}</span>
                              <span className="text-[#64748B] mx-1.5">·</span>
                              <span className="text-[11px]">{r.assignedOwner}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[11px]">{repStatusLabel(r.status)}</span>
                              {canCreateProposal &&
                                (currentUser.vendorScope === 'ALL' ||
                                  currentUser.vendorScope === r.vendorId) && (
                                  <button
                                    type="button"
                                    onClick={() => openEditRepModal(raw.id, r)}
                                    className="text-[11px] font-semibold underline text-[#0B192C] cursor-pointer"
                                  >
                                    {isKo ? '수정' : 'Cập nhật'}
                                  </button>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE NEW KAIZEN PROPOSAL */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim() || !newBeforeDesc.trim() || !newAfterDesc.trim()) return;
              addKaizen({
                vendorId: newVendor,
                lineCode: newLineCode.trim() || `${newVendor}-L01`,
                department: newDept,
                category: newCategory,
                title: newTitle.trim(),
                problemBefore: newBeforeDesc.trim(),
                solutionAfter: newAfterDesc.trim(),
                metricName: newMetricName.trim() || 'Cycle Time',
                metricUnit: newMetricUnit.trim() || 'pcs',
                beforeValue: Number(newBeforeVal) || 0,
                afterValue: Number(newAfterVal) || 0,
                lowerIsBetter: newLowerIsBetter,
                monthlySavingsUsd: Number(newSavingsUsd) || 0,
                manhoursSavedMonth: Number(newManhours) || 0,
                proposer: currentUser.name,
                owner: newOwner.trim() || currentUser.name,
                targetDate: newTargetDate || '2026-12-20',
                stage: 'Idea',
              });
              setShowCreateModal(false);
              setNewTitle('');
              setNewBeforeDesc('');
              setNewAfterDesc('');
              setSubTab('before-after');
              notify(
                isKo
                  ? '새 Kaizen 제안이 등록되었습니다.'
                  : 'Đã gửi đề xuất Kaizen mới theo dây chuyền.'
              );
            }}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between sticky top-0">
              <h3 className="font-serif-editorial font-bold text-base">
                {isKo ? '신규 라인 Kaizen 제안 등록' : 'Gửi Đề Xuất Cải Tiến Before–After Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Vendor</label>
                  <select
                    disabled={isVendorLocked}
                    value={newVendor}
                    onChange={(e) => {
                      const vId = e.target.value as VendorId;
                      setNewVendor(vId);
                      const firstLine = lines.find((l) => l.vendorId === vId)?.lineCode;
                      if (firstLine) setNewLineCode(firstLine);
                    }}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold disabled:bg-[#F1F5F9]"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '라인 코드' : 'Mã dây chuyền (Line)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newLineCode}
                    onChange={(e) => setNewLineCode(e.target.value)}
                    placeholder="KHV-L01"
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '개선 영역' : 'Hạng mục'}</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as KaizenCategory)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">{isKo ? '관련 부서' : 'Bộ phận'}</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as DepartmentId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {(Object.keys(DEPT_LABELS_I18N.vi) as DepartmentId[]).map((d) => (
                      <option key={d} value={d}>
                        {DEPT_LABELS_I18N[language][d]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '완료 목표일' : 'Ngày mục tiêu'}
                  </label>
                  <input
                    type="date"
                    value={newTargetDate}
                    onChange={(e) => setNewTargetDate(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '개선 과제명' : 'Tên sáng kiến cải tiến'}
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    isKo
                      ? '예: 지그 원터치 클램프 도입을 통한 모델 전환 시간 단축'
                      : 'VD: Thiết kế đồ gá kẹp nhanh giảm thời gian chuyển đổi Model'
                  }
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-[#B91C1C]">
                    {isKo ? '개선 전 현황 (Before)' : 'Hiện trạng TRƯỚC cải tiến (Before)'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={newBeforeDesc}
                    onChange={(e) => setNewBeforeDesc(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[#15803D]">
                    {isKo ? '개선 방안 (After)' : 'Giải pháp SAU cải tiến (After)'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={newAfterDesc}
                    onChange={(e) => setNewAfterDesc(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-white border border-[#D4CCB8] p-3">
                <div className="col-span-2 sm:col-span-2">
                  <label className="block font-bold mb-1">
                    {isKo ? '측정 지표명' : 'Tên chỉ số đo'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newMetricName}
                    onChange={(e) => setNewMetricName(e.target.value)}
                    className="w-full border border-[#D4CCB8] px-2 py-1"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Before</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newBeforeVal}
                    onChange={(e) => setNewBeforeVal(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">After</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={newAfterVal}
                    onChange={(e) => setNewAfterVal(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '단위' : 'Đơn vị'}</label>
                  <input
                    type="text"
                    required
                    value={newMetricUnit}
                    onChange={(e) => setNewMetricUnit(e.target.value)}
                    className="w-full border border-[#D4CCB8] px-2 py-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '예상 월간 절감 (USD)' : 'Tiết kiệm dự kiến ($/tháng)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newSavingsUsd}
                    onChange={(e) => setNewSavingsUsd(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '절감 공수 (시간/월)' : 'Giờ công tiết kiệm (h/tháng)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newManhours}
                    onChange={(e) => setNewManhours(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '추진 담당자' : 'Người phụ trách'}
                  </label>
                  <input
                    type="text"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 font-semibold text-[#334155]">
                <input
                  type="checkbox"
                  checked={newLowerIsBetter}
                  onChange={(e) => setNewLowerIsBetter(e.target.checked)}
                />
                {isKo
                  ? '수치가 낮을수록 개선 (예: 불량률, 사이클 타임, PPM)'
                  : 'Chỉ số càng giảm càng tốt (VD: Cycle Time, PPM, Tỷ lệ lỗi)'}
              </label>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#D4CCB8]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#B91C1C] text-white font-bold cursor-pointer"
                >
                  {isKo ? '제안 저장' : 'Lưu đề xuất Kaizen'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: EDIT BEFORE-AFTER & UPLOAD EVIDENCE */}
      {editingKaizen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingKaizenId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-serif-editorial font-bold text-base">
                {editingKaizen.id} · {editingKaizen.vendorId} ({editingKaizen.lineCode})
              </h3>
              <button
                type="button"
                onClick={() => setEditingKaizenId(null)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">{isKo ? '과제명' : 'Tiêu đề'}</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-[#B91C1C]">Before</label>
                  <textarea
                    rows={3}
                    value={editBeforeDesc}
                    onChange={(e) => setEditBeforeDesc(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-[#15803D]">After</label>
                  <textarea
                    rows={3}
                    value={editAfterDesc}
                    onChange={(e) => setEditAfterDesc(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-[#D4CCB8] p-3">
                <div>
                  <label className="block font-bold mb-1">Before ({editingKaizen.metricUnit})</label>
                  <input
                    type="number"
                    step="any"
                    value={editBeforeVal}
                    onChange={(e) => setEditBeforeVal(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">After ({editingKaizen.metricUnit})</label>
                  <input
                    type="number"
                    step="any"
                    value={editAfterVal}
                    onChange={(e) => setEditAfterVal(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '월간 절감 ($)' : 'Tiết kiệm ($/tháng)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editSavingsUsd}
                    onChange={(e) => setEditSavingsUsd(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">{isKo ? '절감 공수 (h)' : 'Giờ công (h)'}</label>
                  <input
                    type="number"
                    min={0}
                    value={editManhours}
                    onChange={(e) => setEditManhours(Number(e.target.value))}
                    className="w-full border border-[#D4CCB8] px-2 py-1 font-mono-data"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">{isKo ? '진행 단계' : 'Giai đoạn'}</label>
                <select
                  value={editStage}
                  onChange={(e) => setEditStage(e.target.value as KaizenStage)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                >
                  {STAGE_OPTIONS.filter((st) => {
                    if (st === 'Best Practice' && !canApproveGroupKaizen) return false;
                    if (!canCreateProposal && (st === 'Verified' || st === 'Standardized')) {
                      return st === editingKaizen.stage;
                    }
                    return true;
                  }).map((st) => (
                    <option key={st} value={st}>
                      {stageLabel(st)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Field Photo / Evidence Upload */}
              <div className="bg-white border border-[#D4CCB8] p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#14181F]">
                    {isKo ? 'Before/After 현장 사진 첨부' : 'Đính kèm ảnh hiện trường Before/After'}
                  </div>
                  <div className="text-[11px] text-[#64748B]">PNG, JPG, WEBP, PDF (max 3MB)</div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF7F0] border border-[#0B192C] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingEvidence ? '...' : isKo ? '파일 업로드' : 'Tải ảnh chứng minh'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingEvidence(true);
                      try {
                        const uploaded = await uploadEvidenceFile(file);
                        updateKaizen(editingKaizen.id, {
                          evidenceFiles: [...(editingKaizen.evidenceFiles || []), uploaded],
                        });
                        notify(isKo ? '증빙 파일이 첨부되었습니다.' : 'Đã đính kèm chứng từ.');
                      } finally {
                        setUploadingEvidence(false);
                      }
                    }}
                  />
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#D4CCB8]">
                <button
                  type="button"
                  onClick={() => setEditingKaizenId(null)}
                  className="px-4 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '닫기' : 'Đóng'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateKaizen(editingKaizen.id, {
                      title: editTitle.trim() || editingKaizen.title,
                      problemBefore: editBeforeDesc.trim() || editingKaizen.problemBefore,
                      solutionAfter: editAfterDesc.trim() || editingKaizen.solutionAfter,
                      beforeValue: editBeforeVal,
                      afterValue: editAfterVal,
                      monthlySavingsUsd: editSavingsUsd,
                      manhoursSavedMonth: editManhours,
                      stage: editStage,
                    });
                    setEditingKaizenId(null);
                    notify(isKo ? '개선 내용이 저장되었습니다.' : 'Đã cập nhật hồ sơ Kaizen.');
                  }}
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer"
                >
                  {isKo ? '변경사항 저장' : 'Lưu cập nhật'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: SCORE RUBRIC & CERTIFY BEST PRACTICE (GROUP APPROVERS ONLY) */}
      {scoringKaizen && canApproveGroupKaizen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setScoringKaizenId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-serif-editorial font-bold text-base">
                {isKo
                  ? `Kaizen 평가 및 Best Practice 인증 (${scoringKaizen.id})`
                  : `Chấm Điểm & Chứng Nhận Best Practice (${scoringKaizen.id})`}
              </h3>
              <button
                type="button"
                onClick={() => setScoringKaizenId(null)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold text-[#14181F]">{scoringKaizen.title}</div>
                <div className="text-[#64748B] mt-0.5 font-mono-data">
                  {scoringKaizen.vendorId} · {scoringKaizen.lineCode} · $
                  {scoringKaizen.monthlySavingsUsd.toLocaleString()}/mo
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    label: isKo ? '1. 공정·품질 개선 임팩트 (가중치 30%)' : '1. Tác động hiệu suất / chất lượng (30%)',
                    val: scoreImpact,
                    set: setScoreImpact,
                  },
                  {
                    label: isKo ? '2. 현장 적용 용이성 (가중치 20%)' : '2. Tính khả thi triển khai (20%)',
                    val: scoreFeasibility,
                    set: setScoreFeasibility,
                  },
                  {
                    label: isKo ? '3. 비용 대비 효과 / ROI (가중치 30%)' : '3. Hiệu quả chi phí / ROI (30%)',
                    val: scoreCost,
                    set: setScoreCost,
                  },
                  {
                    label: isKo ? '4. 타 벤더 수평 전개 적합성 (가중치 20%)' : '4. Khả năng nhân rộng liên Vendor (20%)',
                    val: scoreScale,
                    set: setScoreScale,
                  },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-[#14181F]">{item.label}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={item.val}
                        onChange={(e) => item.set(Number(e.target.value))}
                      />
                      <span className="w-9 text-right font-mono-data font-bold text-[#0B192C]">
                        {item.val}/10
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-[#D4CCB8] p-3 flex items-center justify-between">
                <span className="font-bold uppercase tracking-wider text-[#475569]">
                  {isKo ? '가중 합산 점수' : 'Tổng điểm quy đổi'}
                </span>
                <span
                  className={`text-2xl font-black font-mono-data ${
                    liveWeightedPreview >= 85 ? 'text-[#15803D]' : 'text-[#0B192C]'
                  }`}
                >
                  {liveWeightedPreview}/100
                </span>
              </div>

              <label className="flex items-start gap-2 bg-[#F0FDF4] border border-[#BBF7D0] p-3 font-semibold text-[#14181F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoteBp}
                  onChange={(e) => setPromoteBp(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  {isKo
                    ? '그룹 Best Practice로 인증하고 VENDOR DAILY에 우수 사례로 공표 (7개 벤더 수평 전개 대상 등록)'
                    : 'Chứng nhận Group Best Practice & công bố trên VENDOR DAILY (mở khóa điều phối nhân rộng liên Vendor)'}
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#D4CCB8]">
                <button
                  type="button"
                  onClick={() => setScoringKaizenId(null)}
                  className="px-4 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    scoreAndCertifyKaizen(
                      scoringKaizen.id,
                      {
                        impact: scoreImpact,
                        feasibility: scoreFeasibility,
                        costEfficiency: scoreCost,
                        scalability: scoreScale,
                      },
                      promoteBp
                    );
                    setScoringKaizenId(null);
                    notify(
                      promoteBp
                        ? isKo
                          ? `${scoringKaizen.id} Best Practice 인증 완료`
                          : `Đã chứng nhận ${scoringKaizen.id} đạt Group Best Practice.`
                        : isKo
                          ? '평가 점수가 반영되었습니다.'
                          : `Đã cập nhật điểm đánh giá cho ${scoringKaizen.id}.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#15803D] text-white font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isKo ? '평가 확정' : 'Xác nhận chấm điểm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: ASSIGN HORIZONTAL REPLICATION (GROUP APPROVERS ONLY) */}
      {assignRepKaizen && canApproveGroupKaizen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setAssignRepKaizenId(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              assignKaizenReplication(assignRepKaizen.id, {
                vendorId: repTargetVendor,
                targetLine: repTargetLine.trim() || `${repTargetVendor}-L01`,
                status: repInitialStatus,
                assignedOwner: repAssignedOwner.trim() || 'Vendor Ops Lead',
              });
              setAssignRepKaizenId(null);
              notify(
                isKo
                  ? `${assignRepKaizen.id} → ${repTargetVendor} 전개 배정 완료`
                  : `Đã giao nhân rộng ${assignRepKaizen.id} sang ${repTargetVendor}.`
              );
            }}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-serif-editorial font-bold text-base">
                {isKo ? '타 벤더 수평 전개 배정' : 'Giao Nhân Rộng Best Practice'}
              </h3>
              <button
                type="button"
                onClick={() => setAssignRepKaizenId(null)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="bg-white border border-[#D4CCB8] p-2.5 font-semibold">
                {assignRepKaizen.id} ({assignRepKaizen.vendorId}) — {assignRepKaizen.title}
              </div>
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '대상 Vendor' : 'Nhà máy nhận triển khai'}
                </label>
                <select
                  value={repTargetVendor}
                  onChange={(e) => {
                    const vId = e.target.value as VendorId;
                    setRepTargetVendor(vId);
                    const vLine = lines.find((l) => l.vendorId === vId)?.lineCode || `${vId}-L01`;
                    setRepTargetLine(vLine);
                    setRepAssignedOwner(vendors.find((v) => v.id === vId)?.director || '');
                  }}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                >
                  {vendors
                    .filter((v) => v.id !== assignRepKaizen.vendorId)
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id} — {v.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '적용 라인' : 'Chuyền áp dụng'}
                  </label>
                  <input
                    type="text"
                    required
                    value={repTargetLine}
                    onChange={(e) => setRepTargetLine(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">
                    {isKo ? '초기 상태' : 'Trạng thái ban đầu'}
                  </label>
                  <select
                    value={repInitialStatus}
                    onChange={(e) =>
                      setRepInitialStatus(e.target.value as 'Recommended' | 'In Rollout')
                    }
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                  >
                    <option value="Recommended">{repStatusLabel('Recommended')}</option>
                    <option value="In Rollout">{repStatusLabel('In Rollout')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '벤더 담당자' : 'Quản lý phụ trách tại nhà máy'}
                </label>
                <input
                  type="text"
                  required
                  value={repAssignedOwner}
                  onChange={(e) => setRepAssignedOwner(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[#D4CCB8]">
                <button
                  type="button"
                  onClick={() => setAssignRepKaizenId(null)}
                  className="px-4 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer"
                >
                  {isKo ? '전개 지시 확정' : 'Giao triển khai'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 5: UPDATE FACTORY ADOPTION PROGRESS */}
      {editRepTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditRepTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              updateKaizenReplication(editRepTarget.kaizenId, editRepTarget.vendorId, {
                targetLine: editRepLine.trim(),
                status: editRepStatus,
                verifiedSavingsUsd: Number(editRepSavings) || 0,
              });
              setEditRepTarget(null);
              notify(
                isKo
                  ? `${editRepTarget.vendorId} 수평 전개 상태가 업데이트되었습니다.`
                  : `Đã cập nhật tiến độ nhân rộng tại ${editRepTarget.vendorId}.`
              );
            }}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-md w-full shadow-2xl"
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-serif-editorial font-bold text-base">
                {editRepTarget.kaizenId} → {editRepTarget.vendorId}
              </h3>
              <button
                type="button"
                onClick={() => setEditRepTarget(null)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '적용 라인' : 'Chuyền áp dụng tại nhà máy'}
                </label>
                <input
                  type="text"
                  required
                  value={editRepLine}
                  onChange={(e) => setEditRepLine(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">{isKo ? '진행 상태' : 'Trạng thái'}</label>
                <select
                  value={editRepStatus}
                  onChange={(e) => setEditRepStatus(e.target.value as KaizenReplication['status'])}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                >
                  <option value="Recommended">{repStatusLabel('Recommended')}</option>
                  <option value="In Rollout">{repStatusLabel('In Rollout')}</option>
                  <option value="Adopted">{repStatusLabel('Adopted')}</option>
                  <option value="N/A">{repStatusLabel('N/A')}</option>
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">
                  {isKo ? '검증된 월간 절감액 (USD)' : 'Tiết kiệm thực tế xác nhận ($/tháng)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={editRepSavings}
                  onChange={(e) => setEditRepSavings(Number(e.target.value))}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[#D4CCB8]">
                <button
                  type="button"
                  onClick={() => setEditRepTarget(null)}
                  className="px-4 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#15803D] text-white font-bold cursor-pointer"
                >
                  {isKo ? '저장' : 'Lưu tiến độ'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
