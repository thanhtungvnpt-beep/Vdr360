import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Play,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  DepartmentHeader,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { trAiInsight, trSeverity } from '../i18n/translations';
import { AiInsight, DepartmentId, VendorId } from '../types/platform';

export const AiAdvisorPage: React.FC = () => {
  const {
    vendors,
    issues,
    equipment,
    ncrs,
    newModels,
    materials,
    aiInsights,
    selectedVendorFilter,
    reviewAiInsight,
    executeAiInsightAction,
    addAiInsight,
    currentUser,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const AI_TABS = [
    { id: 'insights', label: isKo ? '분석 센터' : 'Trung tâm Phân tích' },
    { id: 'capabilities', label: isKo ? '8대 모니터링 역량' : '8 Năng lực Giám sát' },
    { id: 'governance', label: isKo ? '인간 승인 거버넌스' : 'Phê duyệt Con người (Human-in-the-Loop)' },
  ];

  const CAPABILITY_PRESETS = isKo
    ? [
        {
          label: '설비(EQM) ↔ 생산량(OEE) 상관관계',
          prompt: '7개 벤더의 설비 고장(CM/PM)과 OEE 생산 손실 간의 상관관계를 분석해 주세요.',
        },
        {
          label: '신모델 마감 지연 리스크 예측',
          prompt: '현재 8개 신모델 프로젝트의 마감 지연 확률을 평가하고 가속화 방안을 제시해 주세요.',
        },
        {
          label: '인력 부족 및 반복 품질 이슈 분석',
          prompt: 'DAAL의 인력 부족이 라인에 미치는 영향과 HOJEONG/KTECH의 반복 품질 결함을 분석해 주세요.',
        },
      ]
    : [
        {
          label: 'Tương quan Thiết bị ↔ Sản lượng (EQM)',
          prompt: 'Phân tích mối tương quan giữa các sự cố thiết bị (CM/PM) và tổn thất sản lượng OEE trên 7 Vendor.',
        },
        {
          label: 'Dự báo rủi ro trễ hạn Model mới',
          prompt: 'Đánh giá xác suất trễ deadline của 8 dự án New Model hiện tại và đề xuất giải pháp tăng tốc.',
        },
        {
          label: 'Phân tích thiếu hụt nhân lực & chất lượng',
          prompt: 'Kiểm tra ảnh hưởng của thiếu hụt nhân lực tại DAAL và các lỗi NCR lặp lại tại HOJEONG/KTECH.',
        },
      ];

  const [subTab, setSubTab] = useState('insights');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [executionNotice, setExecutionNotice] = useState<string | null>(null);

  const filteredInsights = (
    selectedVendorFilter === 'ALL'
      ? aiInsights
      : aiInsights.filter((a) => a.affectedVendor === selectedVendorFilter)
  ).map((a) => trAiInsight(a, language));

  const pendingCount = filteredInsights.filter((a) => a.approvalStatus === 'Pending Approval').length;
  const approvedCount = filteredInsights.filter(
    (a) => a.approvalStatus === 'Approved' || a.approvalStatus === 'Executed after Approval'
  ).length;
  const rejectedCount = filteredInsights.filter((a) => a.approvalStatus === 'Rejected').length;

  const runLiveAnalysis = async (customPrompt?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const operationalSnapshot = {
        vendors: vendors.map((v) => ({
          id: v.id,
          health: v.healthScore,
          status: v.status,
          oee: v.oee,
          defectRate: v.defectRate,
          manpower: `${v.manpowerActual}/${v.manpowerPlanned}`,
          materialReadiness: v.materialReadiness,
          newModelProgress: v.newModelProgress,
        })),
        openIssues: issues
          .filter((i) => i.status !== 'Đã giải quyết')
          .map((i) => ({ id: i.id, vendor: i.vendorId, dept: i.department, title: i.title, severity: i.severity })),
        breakdowns: equipment.filter((e) => e.status !== 'Running').map((e) => ({ code: e.machineCode, vendor: e.vendorId, status: e.status })),
        openNcrs: ncrs.filter((n) => n.status !== 'Closed').map((n) => ({ id: n.id, vendor: n.vendorId, defect: n.defectType })),
        materialShortages: materials.filter((m) => m.shortageQty > 0).map((m) => ({ code: m.materialCode, vendor: m.vendorId, shortage: m.shortageQty })),
        atRiskModels: newModels.filter((nm) => nm.overallStatus !== 'On Schedule').map((nm) => ({ code: nm.projectCode, vendor: nm.vendorId, deadline: nm.deadline })),
      };

      const res = await fetch('/api/ai-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: customPrompt ?? query,
          focusVendor: selectedVendorFilter,
          operationalSnapshot,
          language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      const raw = data.insight;
      const validVendorIds: VendorId[] = [
        'KHV',
        'DAAL',
        'DREAM TECH',
        'KTECH',
        'HSTEC',
        'HOJEONG',
        'HOJEONG VINA',
      ];
      const matchedVendor =
        validVendorIds.find((v) => String(raw.affectedVendor || '').toUpperCase().includes(v)) ||
        (selectedVendorFilter !== 'ALL' ? selectedVendorFilter : 'KTECH');

      const validDepts: DepartmentId[] = [
        'Production',
        'EQM',
        'Quality',
        'Manpower',
        'Material',
        'New Model',
      ];
      const matchedDept =
        validDepts.find((d) => String(raw.department || '').toLowerCase().includes(d.toLowerCase())) ||
        'Production';

      const riskStr = String(raw.riskLevel || '');
      const riskLevel: AiInsight['riskLevel'] =
        riskStr.includes('Cao') || riskStr.includes('높') || riskStr.toLowerCase().includes('high')
          ? 'Cao'
          : riskStr.includes('Thấp') || riskStr.includes('낮') || riskStr.toLowerCase().includes('low')
            ? 'Thấp'
            : 'Trung bình';

      const newInsight: AiInsight = {
        id: `AI-${String(aiInsights.length + 1).padStart(2, '0')}`,
        capabilityTag: raw.capabilityTag || 'Gemini Live Executive Analysis',
        title: raw.title || (isKo ? '7개 벤더 AI 종합 분석' : 'Phân tích AI tổng hợp 7 Vendor'),
        affectedVendor: matchedVendor,
        department: matchedDept,
        riskLevel,
        verifiedFacts: Array.isArray(raw.verifiedFacts) ? raw.verifiedFacts : [],
        supportingData: raw.supportingData || 'DEMO DATA Snapshot',
        predictionOrHypothesis: raw.predictionOrHypothesis || '',
        recommendedAction: raw.recommendedAction || '',
        responsiblePerson: raw.responsiblePerson || 'Group Operations Lead',
        deadline: raw.deadline || '12 Dec 2026',
        approvalStatus: 'Pending Approval',
      };

      addAiInsight(newInsight);
      setQuery('');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isKo
            ? 'AI 분석 서버에 연결할 수 없습니다.'
            : 'Không thể kết nối máy chủ phân tích AI.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'AI 어드바이저 | 경영 지능 센터' : 'AI EXECUTIVE ADVISOR'}
        headline={
          isKo
            ? 'AI EXECUTIVE ADVISOR – 경영 지능 분석 센터'
            : 'AI EXECUTIVE ADVISOR – TRUNG TÂM PHÂN TÍCH ĐIỀU HÀNH'
        }
        subtitle={
          isKo
            ? '7개 벤더 다차원 분석: 검증된 사실(Verified Facts)과 예측/가설을 명확히 구분하며, 모든 조치는 담당자 승인 후에만 실행됩니다.'
            : 'Phân tích đa chiều 7 Vendor: tách bạch rõ Dữ liệu xác thực (Verified Facts) với Dự báo/Giả thuyết (Predictions). Mọi hành động đều cần Human Approval trước khi thực thi.'
        }
        subTabs={AI_TABS}
        activeSubTab={subTab}
        onSubTabChange={setSubTab}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiEditorialBox label={isKo ? '총 AI 권고안' : 'Tổng khuyến nghị AI'} value={filteredInsights.length} />
        <KpiEditorialBox
          label={isKo ? '승인 대기 중' : 'Chờ con người duyệt'}
          value={pendingCount}
          tone="warn"
          sublabel="Human-in-the-Loop"
        />
        <KpiEditorialBox label={isKo ? '승인 및 실행' : 'Đã phê duyệt thực thi'} value={approvedCount} tone="good" />
        <KpiEditorialBox label={isKo ? '반려 / 보관' : 'Từ chối / Lưu trữ'} value={rejectedCount} />
      </div>

      {executionNotice && (
        <div className="bg-[#DCFCE7] border-2 border-[#15803D] text-[#15803D] px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{executionNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setExecutionNotice(null)}
            className="text-[11px] underline cursor-pointer"
          >
            {isKo ? '닫기' : 'Đóng'}
          </button>
        </div>
      )}

      {/* LIVE AI QUERY BAR */}
      <div className="bg-white border-2 border-[#0B192C] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B192C]">
            <Cpu className="w-4 h-4 text-[#B91C1C]" />
            <span>
              {isKo
                ? '현재 7개 벤더 운영 데이터 기반 실시간 AI 분석 요청'
                : 'Yêu cầu AI Advisor phân tích trực tiếp dữ liệu vận hành hiện tại'}
            </span>
          </div>
          <span className="text-[11px] font-mono-data text-[#64748B]">
            {isKo ? '서버 사이드 Gemini 분석 · 인간 승인 필수' : 'Server-side Gemini Intelligence · Cần phê duyệt con người'}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLiveAnalysis();
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isKo
                ? '예: KTC-L03 라인 정지가 CNC ON3 일정에 미치는 리스크와 대응 방안을 분석해 주세요...'
                : 'Ví dụ: Đánh giá rủi ro dây chuyền KTC-L03 ảnh hưởng đến tiến độ CNC ON3 và đề xuất phương án...'
            }
            className="flex-1 border border-[#D4CCB8] px-3 py-2 text-xs bg-[#FAF7F0] focus:outline-none focus:border-[#0B192C]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {loading
              ? isKo
                ? '분석 중...'
                : 'Đang phân tích...'
              : isKo
                ? 'AI 분석 실행'
                : 'Chạy phân tích AI'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {CAPABILITY_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              disabled={loading}
              onClick={() => runLiveAnalysis(p.prompt)}
              className="px-2.5 py-1 bg-[#F2EDE1] border border-[#D4CCB8] hover:border-[#0B192C] text-[11px] font-semibold text-[#14181F] cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] px-3 py-2 text-xs">
            <strong>{isKo ? '시스템 안내:' : 'Thông báo hệ thống:'}</strong> {errorMsg}
          </div>
        )}
      </div>

      {subTab === 'capabilities' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(isKo
            ? [
                '1. 7개 벤더 종합 운영 성과 분석',
                '2. 실시간 이상 KPI 변동 탐지',
                '3. 잠재적 생산 지연 리스크 조기 식별',
                '4. 설비(EQM) 결함과 생산 손실 상관분석',
                '5. 현장 인력 및 숙련도 부족 탐지',
                '6. 반복 발생 품질 불량(NCR/CAPA) 분석',
                '7. 신모델 마감 기한 지연 리스크 예측',
                '8. 승인 기반 시정 조치 권고안 도출',
              ]
            : [
                '1. Phân tích hiệu suất toàn diện across 7 Vendors',
                '2. Phát hiện biến động KPI bất thường theo thời gian thực',
                '3. Nhận diện nguy cơ chậm tiến độ sản xuất sớm',
                '4. Tương quan sự cố thiết bị (EQM) với tổn thất sản lượng',
                '5. Phát hiện thiếu hụt nhân lực & độ phủ kỹ năng',
                '6. Phân tích các lỗi chất lượng (NCR/CAPA) tái diễn',
                '7. Dự báo rủi ro trễ hạn các dự án New Model',
                '8. Đề xuất hành động khắc phục có kiểm soát phê duyệt',
              ]
          ).map((cap) => (
            <div key={cap} className="bg-white border border-[#D4CCB8] p-3.5 text-xs font-semibold text-[#14181F]">
              {cap}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-4">
        {filteredInsights.map((ins) => (
          <article key={ins.id} className="bg-white border border-[#D4CCB8] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DEC9] pb-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono-data font-bold text-[#0B192C]">{ins.id}</span>
                <span>·</span>
                <span className="font-bold text-[#14181F]">{ins.affectedVendor}</span>
                <span>·</span>
                <span className="text-[#475569]">{ins.capabilityTag}</span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold uppercase ${
                    ins.riskLevel === 'Cao'
                      ? 'bg-[#B91C1C] text-white'
                      : ins.riskLevel === 'Trung bình'
                        ? 'bg-[#D97706] text-white'
                        : 'bg-[#15803D] text-white'
                  }`}
                >
                  {ins.riskLevel === 'Cao' ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <AlertCircle className="w-3 h-3" />
                  )}
                  {isKo ? '위험도:' : 'Rủi ro:'} {trSeverity(ins.riskLevel, language)}
                </span>

                <span
                  className={`px-2 py-0.5 text-[11px] font-bold border ${
                    ins.approvalStatus === 'Pending Approval'
                      ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                      : ins.approvalStatus === 'Rejected'
                        ? 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]'
                        : 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                  }`}
                >
                  {ins.approvalStatus}
                </span>
              </div>
            </div>

            <h3 className="font-serif-editorial text-xl font-bold text-[#14181F]">{ins.title}</h3>
            <div className="text-xs font-mono-data text-[#475569] bg-[#FAF7F0] border border-[#E5DEC9] px-3 py-1.5">
              {isKo ? '근거 데이터:' : 'Dữ liệu hỗ trợ:'} {ins.supportingData}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-[#FAF7F0] border border-[#D4CCB8] p-3.5 space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  {isKo ? '검증된 사실 (Verified Facts)' : 'Dữ liệu đã xác thực (Verified Facts)'}
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#14181F] leading-relaxed">
                  {ins.verifiedFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#FAF7F0] border border-[#D4CCB8] p-3.5 space-y-2">
                <div className="font-bold uppercase tracking-wider text-[#B45309]">
                  {isKo ? '예측 및 가설 (AI Prediction / Hypothesis)' : 'Dự báo & Giả thuyết (AI Prediction / Hypothesis)'}
                </div>
                <p className="text-[#14181F] leading-relaxed">{ins.predictionOrHypothesis}</p>
                <div className="pt-2 border-t border-[#D4CCB8]">
                  <div className="font-bold uppercase text-[#0B192C] mb-0.5">
                    {isKo ? '권고 조치 (담당자 승인 대기)' : 'Hành động khuyến nghị (Chờ con người duyệt)'}
                  </div>
                  <p className="text-[#334155] leading-relaxed">{ins.recommendedAction}</p>
                </div>
              </div>
            </div>

            {ins.executionSummary && (
              <div className="bg-[#DCFCE7] border border-[#BBF7D0] px-3 py-2 text-xs text-[#15803D] font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{ins.executionSummary}</span>
              </div>
            )}

            <div className="pt-2 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-[#475569] font-mono-data">
                {isKo ? '담당:' : 'Phụ trách:'}{' '}
                <strong className="text-[#14181F]">{ins.responsiblePerson}</strong> ·{' '}
                {isKo ? '기한:' : 'Hạn:'} <strong className="text-[#14181F]">{ins.deadline}</strong>
                {ins.reviewedBy && (
                  <span className="ml-2 text-[#15803D]">
                    · {isKo ? '승인자:' : 'Đã duyệt bởi'} {ins.reviewedBy} ({ins.reviewedAt})
                  </span>
                )}
              </div>

              {currentUser.canApproveAI ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={ins.approvalStatus === 'Approved' || ins.approvalStatus === 'Executed after Approval'}
                    onClick={() => reviewAiInsight(ins.id, 'Approved')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#15803D] text-white font-semibold hover:bg-[#166534] disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isKo ? '승인만' : 'Phê duyệt'}
                  </button>
                  <button
                    type="button"
                    disabled={ins.approvalStatus === 'Executed after Approval'}
                    onClick={() => {
                      const summary = executeAiInsightAction(ins.id);
                      setExecutionNotice(summary);
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#0B192C] text-white font-bold hover:bg-[#1E3A5F] disabled:opacity-40 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-[#FDE68A]" />
                    {isKo ? '승인 및 자동 실행 (1-Click)' : 'Phê duyệt & Thực thi tự động'}
                  </button>
                  <button
                    type="button"
                    disabled={ins.approvalStatus === 'Rejected'}
                    onClick={() => reviewAiInsight(ins.id, 'Rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C] font-semibold hover:bg-[#FECACA] disabled:opacity-40 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {isKo ? '반려' : 'Từ chối'}
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-[#B45309] font-semibold">
                  {isKo
                    ? '그룹 관리자 또는 부서장만 AI 실행을 승인할 수 있습니다.'
                    : 'Chỉ Group Admin / Dept Lead có quyền phê duyệt thực thi AI'}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
