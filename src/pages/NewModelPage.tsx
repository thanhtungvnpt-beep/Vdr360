import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Lock,
  Newspaper,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  IngestionModeBanner,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { EvidenceFile, NewModelProject, VendorId } from '../types/platform';

export const NewModelPage: React.FC = () => {
  const {
    vendors,
    newModels,
    selectedVendorFilter,
    addNewModelProject,
    updateNewModelStage,
    updateNewModelDocuments,
    uploadEvidenceFile,
    openNewsComposer,
    setActivePage,
    currentUser,
    isVendorLocked,
    canManualInputForModule,
    language,
  } = usePlatform();

  const isKo = language === 'ko';

  const NM_TABS = [
    { id: 'overview', label: isKo ? '개요 (Overview)' : 'Overview' },
    { id: 'portfolio', label: isKo ? '프로젝트 현황' : 'Project Portfolio' },
    { id: 'line-progress', label: isKo ? '라인 진척도' : 'Line Progress' },
    { id: 'preparation', label: isKo ? '사전 준비' : 'Preparation' },
    { id: 'assembly', label: isKo ? '조립 및 테스트' : 'Assembly & Test' },
    { id: 'deadline', label: isKo ? '일정 관리' : 'Deadline Control' },
    { id: 'reports', label: isKo ? '보고서' : 'Reports' },
  ];

  const [subTab, setSubTab] = useState('overview');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [newProjectCode, setNewProjectCode] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newVendorId, setNewVendorId] = useState<VendorId>(
    currentUser.vendorScope === 'ALL' ? (vendors[0]?.id || 'KHV') : currentUser.vendorScope
  );
  const [newLineCode, setNewLineCode] = useState('');
  const [newBlockName, setNewBlockName] = useState('Block A1');
  const [newDeadline, setNewDeadline] = useState('2027-01-20');
  const [newOwner, setNewOwner] = useState(currentUser.name);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const handleOpenOrDownloadDoc = (proj: NewModelProject, file: EvidenceFile) => {
    if (file.url.startsWith('demo://')) {
      const content = [
        `NEW MODEL TECHNICAL DOCUMENT (DEMO)`,
        `=====================================`,
        `Project  : ${proj.projectCode} - ${proj.projectName}`,
        `Vendor   : ${proj.vendorId} (${proj.lineCode} / ${proj.blockName})`,
        `File     : ${file.name} (${file.mimeType})`,
        `Uploaded : ${file.uploadedAt} by ${file.uploadedBy}`,
      ].join('\n');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.[^.]+$/, '')}_INFO.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }
    const a = document.createElement('a');
    a.href = file.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const canManualNewModel = canManualInputForModule('new-model');
  const canUpdateProgress = currentUser.canEdit && canManualNewModel;
  const canCreateOrApprove = currentUser.canCreate && currentUser.canEdit && canManualNewModel;

  const canEditProject = (proj: NewModelProject) =>
    canUpdateProgress &&
    (currentUser.vendorScope === 'ALL' || currentUser.vendorScope === proj.vendorId);

  const effectiveVendorFilter: VendorId | 'ALL' =
    isVendorLocked && currentUser.vendorScope !== 'ALL'
      ? currentUser.vendorScope
      : selectedVendorFilter;

  const filteredProjects =
    effectiveVendorFilter === 'ALL'
      ? newModels
      : newModels.filter((p) => p.vendorId === effectiveVendorFilter);

  const onScheduleCount = filteredProjects.filter((p) => p.overallStatus === 'On Schedule').length;
  const accelCount = filteredProjects.filter(
    (p) => p.overallStatus === 'Acceleration Required'
  ).length;
  const delayedCount = filteredProjects.filter((p) => p.overallStatus === 'Delayed').length;
  const completedCount = filteredProjects.filter((p) => p.overallStatus === 'Completed').length;

  const avgMachine = Math.round(
    filteredProjects.reduce((a, p) => a + p.prepSummary.machinePct, 0) /
      Math.max(1, filteredProjects.length)
  );
  const avgJig = Math.round(
    filteredProjects.reduce((a, p) => a + p.prepSummary.jigPct, 0) /
      Math.max(1, filteredProjects.length)
  );
  const avgMro = Math.round(
    filteredProjects.reduce((a, p) => a + p.prepSummary.mroPct, 0) /
      Math.max(1, filteredProjects.length)
  );
  const avgSet = Math.round(
    filteredProjects.reduce((a, p) => a + p.prepSummary.setPbaPct, 0) /
      Math.max(1, filteredProjects.length)
  );
  const overallPrep = Math.round((avgMachine + avgJig + avgMro + avgSet) / 4);

  const readinessPie = [
    { name: 'Ready', value: overallPrep, color: '#16A34A' },
    { name: 'Remaining', value: 100 - overallPrep, color: '#E2E8F0' },
  ];

  const liveSelected = selectedProjectId
    ? newModels.find((p) => p.id === selectedProjectId) || null
    : null;

  const trOverallStatus = (s: NewModelProject['overallStatus']) => {
    if (!isKo) {
      if (s === 'Completed') return 'Completed (Mass Prod)';
      return s;
    }
    if (s === 'On Schedule') return '정상 진행';
    if (s === 'Acceleration Required') return '가속 필요';
    if (s === 'Delayed') return '지연';
    return '완료 (양산 이관)';
  };

  const getStatusBadgeClass = (s: NewModelProject['overallStatus']) => {
    if (s === 'Completed') return 'bg-[#0B192C] text-white';
    if (s === 'On Schedule') return 'bg-[#DCFCE7] text-[#15803D]';
    if (s === 'Acceleration Required') return 'bg-[#FEF3C7] text-[#B45309]';
    return 'bg-[#FEE2E2] text-[#B91C1C]';
  };

  const handleOpenCreateModal = () => {
    const defaultVendor =
      currentUser.vendorScope === 'ALL'
        ? effectiveVendorFilter === 'ALL'
          ? vendors[0]?.id || 'KHV'
          : effectiveVendorFilter
        : currentUser.vendorScope;
    setNewVendorId(defaultVendor);
    setNewProjectCode('');
    setNewProjectName('');
    setNewLineCode('');
    setNewBlockName('Block A1');
    setNewDeadline('2027-01-20');
    setNewOwner(currentUser.name);
    setIsCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetVendor = currentUser.vendorScope === 'ALL' ? newVendorId : currentUser.vendorScope;
    if (
      !canCreateOrApprove ||
      !newProjectCode.trim() ||
      !newProjectName.trim() ||
      !newLineCode.trim()
    ) {
      return;
    }
    addNewModelProject({
      projectCode: newProjectCode,
      projectName: newProjectName,
      vendorId: targetVendor,
      lineCode: newLineCode,
      blockName: newBlockName,
      deadline: newDeadline,
      owner: newOwner,
    });
    setIsCreateOpen(false);
    setSaveNotice(
      isKo
        ? `신규 프로젝트 ${newProjectCode.trim().toUpperCase()} 등록 완료 (감사 로그 기록됨)`
        : `Đã khởi tạo dự án Model mới ${newProjectCode.trim().toUpperCase()} (đã ghi Audit Log).`
    );
    setTimeout(() => setSaveNotice(null), 3500);
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle={isKo ? 'NEW MODEL – 신모델 개발' : 'NEW MODEL – PHÁT TRIỂN MODEL MỚI'}
        headline={isKo ? 'NEW MODEL CHRONICLE – 신모델 양산 준비' : 'NEW MODEL CHRONICLE – PHÁT TRIỂN MODEL MỚI'}
        subtitle={
          isKo
            ? 'Project → Vendor → Line → Block 구조로 6단계 라인 준비(설비, JIG, MRO, SET/PBA, 라인 조립, 테스트 런) 로드맵을 추적합니다.'
            : 'Theo dõi lộ trình 6 giai đoạn chuẩn bị dây chuyền (Machine, JIG, MRO, SET/PBA, Line Assembly, Test Run) theo cấu trúc Project → Vendor → Line → Block.'
        }
        subTabs={NM_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          canCreateOrApprove ? (
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-3 py-1.5 bg-[#0B192C] hover:bg-[#142947] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isKo ? '신규 프로젝트 등록' : 'Tạo dự án Model mới'}
            </button>
          ) : undefined
        }
      />

      <IngestionModeBanner
        moduleId="new-model"
        departmentNoteVi="Tiến độ 6 giai đoạn chuẩn bị dây chuyền Model mới đang nhận từ MES/PLM Local. Chuyển sang Song song hoặc Nhập tay nếu cần cập nhật trực tiếp."
        departmentNoteKo="신모델 6단계 라인 준비 진척도는 로컬 MES/PLM API에서 자동 수신 중입니다."
      />

      {/* Governance & Permission Guard Notice */}
      <div className="bg-[#F2EDE1] border border-[#D4CCB8] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#14181F]">
          {!canCreateOrApprove && <Lock className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />}
          <span>
            {canCreateOrApprove
              ? isKo
                ? `권한 확인 (${currentUser.role}): 신규 프로젝트 등록, 6단계 진척 수정 및 100% 완료 승인 가능.`
                : `Phân quyền (${currentUser.role}): Được tạo dự án mới, cập nhật tiến độ và ký chốt 100% Completed từng giai đoạn.`
              : isKo
                ? `권한 제한 (${currentUser.role}): 일일 진척률(0~99%) 및 지연 위험 보고만 가능하며, 100% 완료 확정·신규 등록은 Vendor Manager / Group Admin 전용입니다.`
                : `Phân quyền (${currentUser.role}): Chỉ cập nhật tiến độ thực tế (0–99%) và cảnh báo chậm; chốt 100% Completed & tạo dự án mới khóa cho Vendor Manager / Group Admin.`}
          </span>
        </div>
        {saveNotice && (
          <span className="font-semibold text-[#15803D] bg-[#DCFCE7] px-2.5 py-0.5">
            {saveNotice}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiEditorialBox
          label={isKo ? '총 프로젝트' : 'Tổng dự án'}
          value={filteredProjects.length}
          sublabel={isKo ? '2026년 4분기' : 'Quý IV / 2026'}
        />
        <KpiEditorialBox
          label={isKo ? '정상 일정' : 'Đúng kế hoạch'}
          value={`${onScheduleCount} (${Math.round((onScheduleCount / Math.max(1, filteredProjects.length)) * 100)}%)`}
          tone="good"
        />
        <KpiEditorialBox
          label={isKo ? '일정 지연 (Delayed)' : 'Trễ hạn (Delayed)'}
          value={delayedCount}
          tone={delayedCount > 0 ? 'risk' : 'good'}
        />
        <KpiEditorialBox
          label={isKo ? '가속 필요' : 'Cần tăng tốc'}
          value={accelCount}
          tone={accelCount > 0 ? 'risk' : 'good'}
        />
        <KpiEditorialBox
          label={isKo ? '셋업 완료 라인' : 'Line hoàn thành'}
          value={completedCount}
          sublabel={isKo ? '양산 이관 대기' : 'Sẵn sàng Mass Prod'}
        />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Editorial Summary + Readiness Donut */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#0B192C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                {isKo ? '신모델 전개 브리핑' : 'BẢN TIN TRIỂN KHAI MODEL MỚI'}
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                {isKo
                  ? `신모델 현황: ${filteredProjects.length}개 중 ${onScheduleCount}개 정상 진행, ${accelCount + delayedCount}개 집중 관리`
                  : `Tiến độ Model mới: ${onScheduleCount}/${filteredProjects.length} dự án đúng kế hoạch, ${accelCount + delayedCount} dự án cần bám sát`}
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.newModelSetup}
                alt={isKo ? '신모델용 정밀 JIG 및 자동화 조립 테스트 스테이션' : 'Trạm JIG và đồ gá hiệu chuẩn tự động cho dây chuyền Model mới'}
                caption={
                  isKo
                    ? '라인 조립 단계 전 JIG MOD-420 정밀 교정 스테이션 (DEMO DATA)'
                    : 'Hiệu chuẩn JIG MOD-420 trước khi vào giai đoạn Line Assembly (DEMO DATA)'
                }
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                {(() => {
                  const leadingProjects = filteredProjects
                    .filter((p) => p.overallStatus === 'On Schedule' || p.overallStatus === 'Completed')
                    .slice(0, 2);
                  const riskProjects = filteredProjects
                    .filter((p) => p.overallStatus === 'Delayed' || p.overallStatus === 'Acceleration Required')
                    .slice(0, 2);
                  if (filteredProjects.length === 0) {
                    return isKo
                      ? '선택한 벤더 범위에 진행 중인 신모델 프로젝트가 없습니다.'
                      : 'Hiện chưa có dự án Model mới nào trong phạm vi đang lọc.';
                  }
                  const leadText =
                    leadingProjects.length > 0
                      ? leadingProjects.map((p) => `${p.projectCode} (${p.vendorId})`).join(', ')
                      : isKo
                        ? '진행 중'
                        : 'đang theo dõi';
                  const riskText =
                    riskProjects.length > 0
                      ? riskProjects.map((p) => `${p.projectCode} (${p.vendorId})`).join(', ')
                      : null;
                  return isKo
                    ? `${leadText} 프로젝트가 계획에 맞춰 순조롭게 진행 중입니다(${overallPrep}% 준비율).${riskText ? ` 현재 집중 만회 관리 대상: ${riskText}.` : ' 전체 프로젝트 지연 리스크 없음.'}`
                    : `${leadText} đang giữ tiến độ chuẩn bị tốt (${overallPrep}%).${riskText ? ` Trọng tâm bám sát & tăng tốc: ${riskText}.` : ' Không ghi nhận dự án rủi ro trễ hạn trong phạm vi.'}`;
                })()}
              </p>
            </div>

            <div className="bg-white border border-[#D4CCB8] p-4 flex items-center gap-4">
              <div className="relative w-28 h-28 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={readinessPie} dataKey="value" innerRadius={34} outerRadius={48}>
                      {readinessPie.map((d) => (
                        <Cell key={d.name} fill={d.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black font-mono-data">{overallPrep}%</span>
                  <span className="text-[10px] text-[#64748B]">{isKo ? '준비율' : 'Chuẩn bị'}</span>
                </div>
              </div>
              <div className="flex-1 text-xs space-y-1.5">
                <div className="font-bold uppercase text-[#14181F] mb-1">
                  {isKo ? '라인 준비 현황 (종합)' : 'Chuẩn bị Line (Tổng hợp)'}
                </div>
                <div className="flex justify-between">
                  <span>Machine</span>
                  <span className="font-mono-data font-bold">{avgMachine}%</span>
                </div>
                <div className="flex justify-between">
                  <span>JIG</span>
                  <span className="font-mono-data font-bold">{avgJig}%</span>
                </div>
                <div className="flex justify-between">
                  <span>MRO</span>
                  <span className="font-mono-data font-bold">{avgMro}%</span>
                </div>
                <div className="flex justify-between">
                  <span>SET / PBA</span>
                  <span className="font-mono-data font-bold">{avgSet}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Gantt Timeline Chart */}
          <div className="lg:col-span-7 bg-white border border-[#D4CCB8] p-4">
            <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-2 mb-3">
              <h3 className="font-serif-editorial text-base font-bold">
                {isKo
                  ? '프로젝트별 간트 차트 (프로젝트 클릭 시 6단계 수정)'
                  : 'Tiến độ theo Dự án — Biểu đồ Gantt (Nhấp dự án để chỉnh sửa 6 giai đoạn)'}
              </h3>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-12 text-[11px] font-bold uppercase text-[#475569] border-b border-[#E5DEC9] pb-1.5">
                <div className="col-span-3">{isKo ? '프로젝트 / 벤더' : 'Dự án / Vendor'}</div>
                <div className="col-span-3">{isKo ? '사전 준비 (M/J/MRO/SET)' : 'Chuẩn bị (M/J/MRO/SET)'}</div>
                <div className="col-span-2">{isKo ? '라인 조립' : 'Lắp Line'}</div>
                <div className="col-span-2">{isKo ? '테스트 런' : 'Test Run'}</div>
                <div className="col-span-2 text-right">{isKo ? '마감일' : 'Deadline'}</div>
              </div>
              {filteredProjects.length === 0 && (
                <div className="py-6 text-center text-xs text-[#64748B] italic">
                  {isKo ? '선택 범위 내 신모델 프로젝트가 없습니다.' : 'Chưa có dự án Model mới trong phạm vi đang lọc.'}
                </div>
              )}
              {filteredProjects.map((proj) => {
                const prepAvg = Math.round(
                  (proj.prepSummary.machinePct +
                    proj.prepSummary.jigPct +
                    proj.prepSummary.mroPct +
                    proj.prepSummary.setPbaPct) /
                    4
                );
                const assemblyPct = proj.stages[4]?.progressPct ?? 0;
                const testPct = proj.stages[5]?.progressPct ?? 0;
                const isRisk =
                  proj.overallStatus === 'Acceleration Required' || proj.overallStatus === 'Delayed';
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setSelectedProjectId(proj.id)}
                    className="w-full grid grid-cols-12 items-center gap-2 py-2 px-1 text-left hover:bg-[#FAF7F0] border-b border-[#F2EDE1] cursor-pointer"
                  >
                    <div className="col-span-3 pr-1">
                      <div className="text-xs font-bold text-[#14181F]">{proj.projectCode}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {proj.vendorId} · {proj.lineCode}
                      </div>
                    </div>
                    <div className="col-span-3">
                      <div className="h-3 bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${prepAvg}%`,
                            backgroundColor: isRisk ? '#D97706' : '#16A34A',
                          }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-data text-[#64748B] mt-0.5">
                        {prepAvg}%
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="h-3 bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${assemblyPct}%`,
                            backgroundColor: isRisk ? '#DC2626' : '#0B192C',
                          }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-data text-[#64748B] mt-0.5">
                        {assemblyPct}%
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="h-3 bg-[#E2E8F0] overflow-hidden">
                        <div
                          className="h-full"
                          style={{ width: `${testPct}%`, backgroundColor: '#64748B' }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-data text-[#64748B] mt-0.5">
                        {testPct}%
                      </div>
                    </div>
                    <div className="col-span-2 text-right font-mono-data text-xs">
                      <div className={isRisk ? 'text-[#B91C1C] font-bold' : 'text-[#14181F]'}>
                        {proj.deadline.slice(5)}
                      </div>
                      <div className="text-[10px] text-[#64748B]">{proj.blockName}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED 6-STAGE LINE PROGRESS MATRIX */}
      {subTab === 'line-progress' && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? '라인별 6단계 종합 진척 매트릭스 (행 클릭 시 수정)'
                : 'Ma trận tiến độ đủ 6 giai đoạn theo từng Line (Nhấp dòng để cập nhật)'}
            </h3>
            <span className="text-[11px] font-mono-data text-[#64748B]">
              {filteredProjects.length} {isKo ? '개 라인' : 'dây chuyền'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '프로젝트 / 라인' : 'Dự án / Line'}</th>
                  <th className="py-2 px-2 text-center">1. Machine</th>
                  <th className="py-2 px-2 text-center">2. JIG</th>
                  <th className="py-2 px-2 text-center">3. MRO</th>
                  <th className="py-2 px-2 text-center">4. SET/PBA</th>
                  <th className="py-2 px-2 text-center">5. Assembly</th>
                  <th className="py-2 px-2 text-center">6. Test Run</th>
                  <th className="py-2 px-3 text-right">{isKo ? '평균' : 'TB 6 bước'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredProjects.map((p) => {
                  const overallAvg = Math.round(
                    p.stages.reduce((acc, st) => acc + st.progressPct, 0) / Math.max(1, p.stages.length)
                  );
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[#0B192C]">{p.projectCode}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {p.vendorId} · {p.lineCode}
                        </div>
                      </td>
                      {p.stages.map((st) => (
                        <td key={st.stage} className="py-2.5 px-2 min-w-[84px]">
                          <div className="text-center font-mono-data font-bold text-[11px]">
                            {st.progressPct}%
                          </div>
                          <div className="h-1.5 bg-[#E2E8F0] mt-1">
                            <div
                              className="h-full"
                              style={{
                                width: `${st.progressPct}%`,
                                backgroundColor:
                                  st.status === 'Completed'
                                    ? '#15803D'
                                    : st.status === 'Delayed' || st.status === 'At Risk'
                                      ? '#DC2626'
                                      : '#0B192C',
                              }}
                            />
                          </div>
                        </td>
                      ))}
                      <td className="py-2.5 px-3 text-right font-mono-data font-black text-[#0B192C]">
                        {overallAvg}%
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${getStatusBadgeClass(p.overallStatus)}`}
                        >
                          {trOverallStatus(p.overallStatus)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEDICATED 4-QUADRANT PREPARATION MATRIX */}
      {subTab === 'preparation' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {filteredProjects.map((p) => (
            <div
              key={p.id}
              onClick={() => setSelectedProjectId(p.id)}
              className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-3.5 space-y-2 text-xs cursor-pointer"
            >
              <div className="flex items-center justify-between border-b border-[#E5DEC9] pb-1.5">
                <span className="font-bold text-[#0B192C]">{p.projectCode}</span>
                <span className="font-mono-data text-[11px] text-[#64748B]">{p.vendorId}</span>
              </div>
              <div className="font-medium text-[#14181F] truncate">{p.projectName}</div>
              {[
                { name: 'Machine', val: p.prepSummary.machinePct },
                { name: 'JIG', val: p.prepSummary.jigPct },
                { name: 'MRO', val: p.prepSummary.mroPct },
                { name: 'SET / PBA', val: p.prepSummary.setPbaPct },
              ].map((bar) => (
                <div key={bar.name}>
                  <div className="flex justify-between text-[11px] font-mono-data">
                    <span>{bar.name}</span>
                    <strong>{bar.val}%</strong>
                  </div>
                  <div className="h-1.5 bg-[#E2E8F0] mt-0.5">
                    <div
                      className="h-full"
                      style={{
                        width: `${bar.val}%`,
                        backgroundColor: bar.val < 70 ? '#DC2626' : bar.val < 90 ? '#D97706' : '#16A34A',
                      }}
                    />
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-[#E5DEC9] flex items-center justify-between text-[11px] text-[#475569]">
                <span className="inline-flex items-center gap-1">
                  <Paperclip className="w-3 h-3 text-[#0B192C]" />
                  {(p.documents?.length ?? 0)} {isKo ? '개 기술 문서' : 'tài liệu Layout/FAI'}
                </span>
                <span className="font-semibold text-[#0B192C]">
                  {isKo ? '수정 →' : 'Chi tiết →'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DEDICATED ASSEMBLY & DEADLINE RISK CARDS */}
      {(subTab === 'assembly' || subTab === 'deadline') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredProjects
            .filter((p) =>
              subTab === 'deadline'
                ? p.overallStatus === 'Delayed' || p.overallStatus === 'Acceleration Required'
                : true
            )
            .map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedProjectId(p.id)}
                className="bg-white border border-[#D4CCB8] hover:border-[#0B192C] p-4 flex items-center justify-between gap-4 cursor-pointer text-xs"
              >
                <div className="space-y-1">
                  <div className="font-mono-data font-bold text-[#0B192C]">
                    {p.projectCode} · {p.vendorId} · {p.lineCode}
                  </div>
                  <div className="font-serif-editorial text-base font-bold text-[#14181F]">
                    {p.projectName}
                  </div>
                  <div className="text-[#475569]">
                    Line Assembly: <strong>{p.stages[4]?.progressPct ?? 0}%</strong> · Test Run:{' '}
                    <strong>{p.stages[5]?.progressPct ?? 0}%</strong>
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="font-mono-data font-bold text-[#B91C1C]">Deadline: {p.deadline}</div>
                  <span
                    className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${getStatusBadgeClass(p.overallStatus)}`}
                  >
                    {trOverallStatus(p.overallStatus)}
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* PORTFOLIO & STAGE MATRIX TABLE (Shown on Overview and Project Portfolio) */}
      {(subTab === 'overview' || subTab === 'portfolio') && (
        <div className="bg-white border border-[#D4CCB8]">
          <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between gap-2">
            <h3 className="font-serif-editorial text-base font-bold">
              {isKo
                ? '신모델 프로젝트 포트폴리오 (Project → Vendor → Line → Block)'
                : 'Danh mục Dự án Model mới (Project → Vendor → Line → Block)'}
            </h3>
            {canCreateOrApprove && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="px-2.5 py-1 bg-[#0B192C] hover:bg-[#142947] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                {isKo ? '신규 등록' : 'Tạo dự án mới'}
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                  <th className="py-2 px-3 text-left">{isKo ? '프로젝트' : 'Dự án'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '벤더 / 라인 / 블록' : 'Vendor / Line / Block'}</th>
                  <th className="py-2 px-3 text-right">Machine</th>
                  <th className="py-2 px-3 text-right">JIG</th>
                  <th className="py-2 px-3 text-right">MRO</th>
                  <th className="py-2 px-3 text-right">SET/PBA</th>
                  <th className="py-2 px-3 text-left">{isKo ? '마감일' : 'Deadline'}</th>
                  <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                  <th className="py-2 px-3 text-right">{isKo ? '6단계 상세' : '6 Giai đoạn'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-[#64748B] italic">
                      {isKo ? '선택 범위 내 신모델 프로젝트가 없습니다.' : 'Chưa có dự án Model mới trong phạm vi đang lọc.'}
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className="hover:bg-[#FAF7F0] cursor-pointer"
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[#0B192C]">{p.projectCode}</div>
                        <div className="text-[11px] text-[#475569]">{p.projectName}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <strong>{p.vendorId}</strong> · {p.lineCode} · {p.blockName}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{p.prepSummary.machinePct}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{p.prepSummary.jigPct}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{p.prepSummary.mroPct}%</td>
                      <td className="py-2.5 px-3 text-right font-mono-data">{p.prepSummary.setPbaPct}%</td>
                      <td className="py-2.5 px-3 font-mono-data">{p.deadline}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase ${getStatusBadgeClass(p.overallStatus)}`}
                        >
                          {trOverallStatus(p.overallStatus)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <ChevronRight className="w-4 h-4 inline text-[#475569]" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE NEW MODEL PROJECT MODAL */}
      {isCreateOpen && canCreateOrApprove && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setIsCreateOpen(false)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
              <h3 className="font-serif-editorial text-lg font-bold">
                {isKo ? '신규 신모델 프로젝트 등록' : 'Khởi tạo Dự án Model Mới'}
              </h3>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-[#475569] mb-1">
                    {isKo ? '프로젝트 코드 *' : 'Mã dự án *'}
                  </label>
                  <input
                    required
                    value={newProjectCode}
                    onChange={(e) => setNewProjectCode(e.target.value)}
                    placeholder="VD: CNC ON5"
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-[#475569] mb-1">
                    {isKo ? '벤더 (Vendor) *' : 'Vendor *'}
                  </label>
                  <select
                    value={vendors.some((v) => v.id === newVendorId) ? newVendorId : (vendors[0]?.id || '')}
                    disabled={currentUser.vendorScope !== 'ALL'}
                    onChange={(e) => setNewVendorId(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold uppercase text-[#475569] mb-1">
                  {isKo ? '프로젝트명 *' : 'Tên dự án Model *'}
                </label>
                <input
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="VD: Titanium Housing Gen-5"
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold uppercase text-[#475569] mb-1">
                    {isKo ? '라인 코드 *' : 'Mã Line *'}
                  </label>
                  <input
                    required
                    value={newLineCode}
                    onChange={(e) => setNewLineCode(e.target.value)}
                    placeholder="VD: KHV-L06"
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-[#475569] mb-1">Block</label>
                  <input
                    value={newBlockName}
                    onChange={(e) => setNewBlockName(e.target.value)}
                    placeholder="Block A1"
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-[#475569] mb-1">Deadline</label>
                  <input
                    type="date"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5 font-mono-data"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold uppercase text-[#475569] mb-1">
                  {isKo ? '총괄 담당자 (PIC)' : 'Phụ trách chính (PIC)'}
                </label>
                <input
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[#D4CCB8]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  {isKo ? '취소' : 'Hủy'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-bold cursor-pointer"
                >
                  {isKo ? '프로젝트 생성' : 'Khởi tạo 6 giai đoạn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEEP 6-STAGE LINE DRILL-DOWN MODAL WITH VISUAL PIPELINE */}
      {liveSelected && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setSelectedProjectId(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3.5 flex items-center justify-between sticky top-0 z-10">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#94A3B8] flex items-center gap-2 flex-wrap">
                  <span>
                    {liveSelected.vendorId} · {liveSelected.lineCode} · {liveSelected.blockName} · Deadline:{' '}
                    {liveSelected.deadline}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase ${getStatusBadgeClass(liveSelected.overallStatus)}`}
                  >
                    {trOverallStatus(liveSelected.overallStatus)}
                  </span>
                </div>
                <h3 className="font-serif-editorial text-lg font-bold mt-0.5">
                  {liveSelected.projectCode} — {liveSelected.projectName}
                </h3>
              </div>
              <div className="flex items-center gap-2.5">
                {currentUser.canCreate && (
                  <button
                    type="button"
                    onClick={() => {
                      const avgPct = Math.round(
                        liveSelected.stages.reduce((a, s) => a + s.progressPct, 0) /
                          liveSelected.stages.length
                      );
                      openNewsComposer({
                        category: 'MODEL MỚI',
                        vendorId: liveSelected.vendorId,
                        department: 'New Model',
                        linkedPage: 'new-model',
                        imageUrl: IMAGE_ASSETS.newModelSetup,
                        sourceType: 'Editorial',
                        headline: `New Model (${liveSelected.vendorId}): ${liveSelected.projectCode} đạt ${avgPct}% tiến độ`,
                        summary: `Dự án ${liveSelected.projectName} trên Line ${liveSelected.lineCode} (${liveSelected.overallStatus}) — Deadline ${liveSelected.deadline}.`,
                        fullText: liveSelected.stages.map(
                          (s) => `${s.stage}: ${s.progressPct}% (${s.status}) — Phụ trách: ${s.responsiblePerson}`
                        ),
                      });
                      setSelectedProjectId(null);
                    }}
                    className="px-2.5 py-1 bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Newspaper className="w-3.5 h-3.5" />
                    {isKo ? '진척 뉴스 발행' : 'Phát hành bản tin Model'}
                  </button>
                )}
                <button type="button" onClick={() => setSelectedProjectId(null)} className="cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {!canCreateOrApprove && (
                <div className="bg-[#FEF3C7] border border-[#F59E0B] px-3 py-2 text-xs text-[#92400E] flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isKo
                      ? '현재 계정은 진척률 0~99% 및 지연 보고만 입력할 수 있습니다. 100% 완료 승인(Completed)은 Vendor Manager 이상 권한이 필요합니다.'
                      : 'Tài khoản hiện tại chỉ cập nhật được tiến độ 0–99% và báo trạng thái rủi ro. Quyền chốt 100% Completed thuộc về Vendor Manager / Group Admin.'}
                  </span>
                </div>
              )}

              {/* 6-Stage Visual Pipeline Bar */}
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] mb-2">
                  {isKo ? '신모델 6단계 준비 파이프라인' : 'Chuỗi 6 giai đoạn chuẩn bị dây chuyền'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px]">
                  {liveSelected.stages.map((st) => (
                    <div key={st.stage} className="border border-[#E5DEC9] bg-[#FAF7F0] p-2">
                      <div className="font-semibold text-[#14181F] truncate">{st.stage}</div>
                      <div className="font-mono-data font-black text-sm mt-0.5">{st.progressPct}%</div>
                      <div className="h-1.5 bg-[#E2E8F0] mt-1">
                        <div
                          className="h-full"
                          style={{
                            width: `${st.progressPct}%`,
                            backgroundColor:
                              st.status === 'Completed'
                                ? '#15803D'
                                : st.status === 'At Risk' || st.status === 'Delayed'
                                  ? '#DC2626'
                                  : '#0B192C',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs bg-white border border-[#D4CCB8]">
                  <thead>
                    <tr className="bg-[#F2EDE1] border-b border-[#D4CCB8] text-[#475569] uppercase text-[11px]">
                      <th className="py-2 px-3 text-left">{isKo ? '단계 (6 Stages)' : 'Giai đoạn (6 Stages)'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '계획일' : 'Kế hoạch'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '완료 실적' : 'Thực tế'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '담당자' : 'Phụ trách'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '진척률 %' : 'Tiến độ %'}</th>
                      <th className="py-2 px-3 text-left">{isKo ? '상태' : 'Trạng thái'}</th>
                      <th className="py-2 px-3 text-right">{isKo ? '완료 승인' : 'Chốt 100%'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {liveSelected.stages.map((st, idx) => {
                      const editable = canEditProject(liveSelected);
                      return (
                        <tr key={st.stage}>
                          <td className="py-2.5 px-3 font-semibold text-[#14181F]">{st.stage}</td>
                          <td className="py-2.5 px-3 font-mono-data">{st.plannedDeadline}</td>
                          <td className="py-2.5 px-3 font-mono-data text-[#475569]">{st.actualCompletion}</td>
                          <td className="py-2.5 px-3">{st.responsiblePerson}</td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              aria-label={`Progress for ${st.stage}`}
                              type="number"
                              min={0}
                              max={canCreateOrApprove ? 100 : 99}
                              disabled={!editable}
                              value={st.progressPct}
                              onChange={(e) => {
                                const raw = Number(e.target.value);
                                if (Number.isNaN(raw)) return;
                                const maxAllowed = canCreateOrApprove ? 100 : 99;
                                const val = Math.max(0, Math.min(maxAllowed, Math.round(raw)));
                                updateNewModelStage(
                                  liveSelected.id,
                                  idx,
                                  val,
                                  val === 100 && canCreateOrApprove
                                    ? 'Completed'
                                    : st.status === 'Completed'
                                      ? 'On Track'
                                      : st.status
                                );
                              }}
                              className="w-16 border border-[#D4CCB8] px-1.5 py-0.5 text-right font-mono-data font-bold disabled:bg-[#F2EDE1]"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              aria-label={`Status for ${st.stage}`}
                              disabled={!editable}
                              value={st.status}
                              onChange={(e) =>
                                updateNewModelStage(
                                  liveSelected.id,
                                  idx,
                                  st.progressPct,
                                  e.target.value as typeof st.status
                                )
                              }
                              className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              <option value="Completed" disabled={!canCreateOrApprove}>
                                {isKo ? '완료 (Completed)' : 'Completed'}
                              </option>
                              <option value="On Track">{isKo ? '정상 (On Track)' : 'On Track'}</option>
                              <option value="Delayed">{isKo ? '지연 (Delayed)' : 'Delayed'}</option>
                              <option value="At Risk">{isKo ? '위험 (At Risk)' : 'At Risk'}</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {editable && canCreateOrApprove && st.progressPct < 100 && (
                              <button
                                type="button"
                                onClick={() => updateNewModelStage(liveSelected.id, idx, 100, 'Completed')}
                                className="px-2 py-0.5 bg-[#15803D] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                100%
                              </button>
                            )}
                            {editable && !canCreateOrApprove && st.progressPct < 100 && (
                              <span className="text-[10px] text-[#64748B] inline-flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                {isKo ? '관리자 승인' : 'Chờ QL chốt'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Technical Documents Section (Line Layout, JIG Drawings, FAI Reports) */}
              <div className="bg-white border border-[#D4CCB8] p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#14181F] inline-flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#0B192C]" />
                      {isKo
                        ? '신모델 기술 문서 (Layout · JIG 도면 · FAI 성적서)'
                        : 'Tài liệu Kỹ thuật Chuẩn bị Line (Layout · Bản vẽ JIG · Báo cáo FAI)'}
                    </div>
                  </div>
                  {canEditProject(liveSelected) && (
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0B192C] text-white font-semibold hover:bg-[#1E3A5F] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingDoc
                        ? isKo
                          ? '업로드 중...'
                          : 'Đang tải...'
                        : isKo
                          ? '문서 첨부'
                          : 'Đính kèm tài liệu'}
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.doc,.docx"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingDoc(true);
                          try {
                            const uploaded = await uploadEvidenceFile(file);
                            const nextDocs = [...(liveSelected.documents || []), uploaded];
                            updateNewModelDocuments(liveSelected.id, nextDocs);
                            setSaveNotice(
                              isKo
                                ? `기술 문서 ${uploaded.name} 첨부 완료`
                                : `Đã đính kèm tài liệu ${uploaded.name}.`
                            );
                            setTimeout(() => setSaveNotice(null), 3500);
                          } finally {
                            setUploadingDoc(false);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
                {(liveSelected.documents || []).length === 0 ? (
                  <div className="text-[#64748B] italic py-1">
                    {isKo
                      ? '등록된 Layout / JIG / FAI 파일이 없습니다.'
                      : 'Chưa có file Layout / JIG / FAI đính kèm.'}
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5DEC9] border border-[#E5DEC9]">
                    {(liveSelected.documents || []).map((doc) => (
                      <div
                        key={doc.id}
                        className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-[#FAF7F0]"
                      >
                        <div>
                          <div className="font-mono-data font-bold text-[#0B192C]">{doc.name}</div>
                          <div className="text-[11px] text-[#64748B]">
                            {doc.uploadedAt} · {doc.uploadedBy}
                          </div>
                        </div>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenOrDownloadDoc(liveSelected, doc)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-[#D4CCB8] hover:border-[#0B192C] font-semibold cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            {isKo ? '열기' : 'Tải/Xem'}
                          </button>
                          {canCreateOrApprove && canEditProject(liveSelected) && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextDocs = (liveSelected.documents || []).filter(
                                  (d) => d.id !== doc.id
                                );
                                updateNewModelDocuments(liveSelected.id, nextDocs);
                              }}
                              className="text-[#B91C1C] hover:text-[#7F1D1D] p-1 cursor-pointer"
                              title={isKo ? '문서 삭제' : 'Xóa tài liệu'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
