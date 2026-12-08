import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  DepartmentHeader,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { AiInsight, DepartmentId, VendorId } from '../types/platform';

const AI_TABS = [
  { id: 'insights', label: 'Trung tâm Phân tích' },
  { id: 'capabilities', label: '8 Năng lực Giám sát' },
  { id: 'governance', label: 'Phê duyệt Con người (Human-in-the-Loop)' },
];

const CAPABILITY_PRESETS = [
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
    addAiInsight,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('insights');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredInsights =
    selectedVendorFilter === 'ALL'
      ? aiInsights
      : aiInsights.filter((a) => a.affectedVendor === selectedVendorFilter);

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
      const riskLevel: AiInsight['riskLevel'] = riskStr.includes('Cao')
        ? 'Cao'
        : riskStr.includes('Thấp')
          ? 'Thấp'
          : 'Trung bình';

      const newInsight: AiInsight = {
        id: `AI-${String(aiInsights.length + 1).padStart(2, '0')}`,
        capabilityTag: raw.capabilityTag || 'Gemini Live Executive Analysis',
        title: raw.title || 'Phân tích AI tổng hợp 7 Vendor',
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
        err instanceof Error ? err.message : 'Không thể kết nối máy chủ phân tích AI.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="AI EXECUTIVE ADVISOR"
        headline="AI EXECUTIVE ADVISOR – TRUNG TÂM PHÂN TÍCH ĐIỀU HÀNH"
        subtitle="Phân tích đa chiều 7 Vendor: tách bạch rõ Dữ liệu xác thực (Verified Facts) với Dự báo/Giả thuyết (Predictions). Mọi hành động đều cần Human Approval trước khi thực thi."
        subTabs={AI_TABS}
        activeSubTab={subTab}
        onSubTabChange={setSubTab}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiEditorialBox label="Tổng khuyến nghị AI" value={filteredInsights.length} />
        <KpiEditorialBox label="Chờ con người duyệt" value={pendingCount} tone="warn" sublabel="Human-in-the-Loop" />
        <KpiEditorialBox label="Đã phê duyệt thực thi" value={approvedCount} tone="good" />
        <KpiEditorialBox label="Từ chối / Lưu trữ" value={rejectedCount} />
      </div>

      {/* LIVE AI QUERY BAR */}
      <div className="bg-white border-2 border-[#0B192C] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B192C]">
            <Cpu className="w-4 h-4 text-[#B91C1C]" />
            <span>Yêu cầu AI Advisor phân tích trực tiếp dữ liệu vận hành hiện tại</span>
          </div>
          <span className="text-[11px] font-mono-data text-[#64748B]">
            Server-side Gemini Intelligence · Cần phê duyệt con người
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
            placeholder="Ví dụ: Đánh giá rủi ro dây chuyền KTC-L03 ảnh hưởng đến tiến độ CNC ON3 và đề xuất phương án..."
            className="flex-1 border border-[#D4CCB8] px-3 py-2 text-xs bg-[#FAF7F0] focus:outline-none focus:border-[#0B192C]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-[#0B192C] text-white text-xs font-bold hover:bg-[#1E3A5F] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {loading ? 'Đang phân tích...' : 'Chạy phân tích AI'}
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
            <strong>Thông báo hệ thống:</strong> {errorMsg}
          </div>
        )}
      </div>

      {/* 8 CAPABILITIES OVERVIEW */}
      {subTab === 'capabilities' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            '1. Phân tích hiệu suất toàn diện across 7 Vendors',
            '2. Phát hiện biến động KPI bất thường theo thời gian thực',
            '3. Nhận diện nguy cơ chậm tiến độ sản xuất sớm',
            '4. Tương quan sự cố thiết bị (EQM) với tổn thất sản lượng',
            '5. Phát hiện thiếu hụt nhân lực & độ phủ kỹ năng',
            '6. Phân tích các lỗi chất lượng (NCR/CAPA) tái diễn',
            '7. Dự báo rủi ro trễ hạn các dự án New Model',
            '8. Đề xuất hành động khắc phục có kiểm soát phê duyệt',
          ].map((cap) => (
            <div key={cap} className="bg-white border border-[#D4CCB8] p-3.5 text-xs font-semibold text-[#14181F]">
              {cap}
            </div>
          ))}
        </div>
      )}

      {/* STRUCTURED INSIGHT CARDS WITH VERIFIED FACTS VS PREDICTIONS + HUMAN APPROVAL */}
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
                  Rủi ro: {ins.riskLevel}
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
              Dữ liệu hỗ trợ: {ins.supportingData}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-[#FAF7F0] border border-[#D4CCB8] p-3.5 space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Dữ liệu đã xác thực (Verified Facts)
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#14181F] leading-relaxed">
                  {ins.verifiedFacts.map((fact, idx) => (
                    <li key={idx}>{fact}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#FAF7F0] border border-[#D4CCB8] p-3.5 space-y-2">
                <div className="font-bold uppercase tracking-wider text-[#B45309]">
                  Dự báo & Giả thuyết (AI Prediction / Hypothesis)
                </div>
                <p className="text-[#14181F] leading-relaxed">{ins.predictionOrHypothesis}</p>
                <div className="pt-2 border-t border-[#D4CCB8]">
                  <div className="font-bold uppercase text-[#0B192C] mb-0.5">
                    Hành động khuyến nghị (Chờ con người duyệt)
                  </div>
                  <p className="text-[#334155] leading-relaxed">{ins.recommendedAction}</p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-[#475569] font-mono-data">
                Phụ trách: <strong className="text-[#14181F]">{ins.responsiblePerson}</strong> · Hạn:{' '}
                <strong className="text-[#14181F]">{ins.deadline}</strong>
                {ins.reviewedBy && (
                  <span className="ml-2 text-[#15803D]">
                    · Đã duyệt bởi {ins.reviewedBy} ({ins.reviewedAt})
                  </span>
                )}
              </div>

              {currentUser.canApproveAI ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={ins.approvalStatus === 'Approved' || ins.approvalStatus === 'Executed after Approval'}
                    onClick={() => reviewAiInsight(ins.id, 'Approved')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#15803D] text-white font-semibold hover:bg-[#166534] disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Phê duyệt (Approve)
                  </button>
                  <button
                    type="button"
                    disabled={ins.approvalStatus === 'Executed after Approval'}
                    onClick={() => reviewAiInsight(ins.id, 'Executed after Approval')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0B192C] text-white font-semibold hover:bg-[#1E3A5F] disabled:opacity-40 cursor-pointer"
                  >
                    Xác nhận thực thi
                  </button>
                  <button
                    type="button"
                    disabled={ins.approvalStatus === 'Rejected'}
                    onClick={() => reviewAiInsight(ins.id, 'Rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C] font-semibold hover:bg-[#FECACA] disabled:opacity-40 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Từ chối
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-[#B45309] font-semibold">
                  Chỉ Group Admin / Dept Lead có quyền phê duyệt thực thi AI
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
