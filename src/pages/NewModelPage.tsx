import React, { useState } from 'react';
import { CheckCircle2, ChevronRight, Newspaper, X } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { NewModelProject } from '../types/platform';

export const NewModelPage: React.FC = () => {
  const {
    newModels,
    selectedVendorFilter,
    updateNewModelStage,
    openNewsComposer,
    setActivePage,
    currentUser,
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

  const filteredProjects =
    selectedVendorFilter === 'ALL'
      ? newModels
      : newModels.filter((p) => p.vendorId === selectedVendorFilter);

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

  // Keep selectedProject synced with live context updates
  const liveSelected = selectedProjectId
    ? newModels.find((p) => p.id === selectedProjectId) || null
    : null;

  const trOverallStatus = (s: NewModelProject['overallStatus']) => {
    if (!isKo) return s;
    if (s === 'On Schedule') return '정상 진행';
    if (s === 'Acceleration Required') return '가속 필요';
    if (s === 'Delayed') return '지연';
    return '완료';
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
      />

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
          sublabel={isKo ? '양산 이관 대기' : 'Chờ bàn giao Mass Prod'}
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
                  ? `신모델 현황: ${filteredProjects.length}개 중 ${onScheduleCount}개 정상 진행, ${accelCount}개 가속 필요`
                  : `Tiến độ Model mới: ${onScheduleCount}/${filteredProjects.length} dự án đúng kế hoạch, ${accelCount} dự án cần tăng tốc`}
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
                {isKo
                  ? 'CNC ON1(KHV)과 OPT LENS-X(DREAM TECH) 프로젝트가 계획보다 앞서 설비·JIG 준비를 마쳤습니다. 현재 만회 대책의 중심은 CNC ON3(KTECH)와 BAT-FRAME V3(HOJEONG)입니다.'
                  : 'Dự án CNC ON1 (KHV) và OPT LENS-X (DREAM TECH) hoàn thành chuẩn bị máy & JIG vượt tiến độ. Trọng tâm giải cứu đang đặt tại CNC ON3 (KTECH) và BAT-FRAME V3 (HOJEONG).'}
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
                const isRisk = proj.overallStatus === 'Acceleration Required';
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
            </div>
          ))}
        </div>
      )}

      {/* DEDICATED ASSEMBLY & DEADLINE RISK CARDS */}
      {(subTab === 'assembly' || subTab === 'deadline') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredProjects
            .filter((p) => (subTab === 'deadline' ? p.overallStatus !== 'On Schedule' : true))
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
                    className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                      p.overallStatus === 'On Schedule'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                    }`}
                  >
                    {trOverallStatus(p.overallStatus)}
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* PORTFOLIO & STAGE MATRIX TABLE */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            {isKo
              ? '신모델 프로젝트 포트폴리오 (Project → Vendor → Line → Block)'
              : 'Danh mục Dự án Model mới (Project → Vendor → Line → Block)'}
          </h3>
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
              {filteredProjects.map((p) => (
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
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase ${
                        p.overallStatus === 'On Schedule'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {trOverallStatus(p.overallStatus)}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <ChevronRight className="w-4 h-4 inline text-[#475569]" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
                <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                  {liveSelected.vendorId} · {liveSelected.lineCode} · {liveSelected.blockName} · Deadline:{' '}
                  {liveSelected.deadline}
                </div>
                <h3 className="font-serif-editorial text-lg font-bold">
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
                      <th className="py-2 px-3 text-right">{isKo ? '빠른 승인' : 'Xác nhận'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {liveSelected.stages.map((st, idx) => (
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
                            max={100}
                            disabled={!currentUser.canEdit}
                            value={st.progressPct}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(100, Number(e.target.value)));
                              updateNewModelStage(
                                liveSelected.id,
                                idx,
                                val,
                                val === 100 ? 'Completed' : st.status
                              );
                            }}
                            className="w-16 border border-[#D4CCB8] px-1.5 py-0.5 text-right font-mono-data font-bold"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            aria-label={`Status for ${st.stage}`}
                            disabled={!currentUser.canEdit}
                            value={st.status}
                            onChange={(e) =>
                              updateNewModelStage(
                                liveSelected.id,
                                idx,
                                st.progressPct,
                                e.target.value as typeof st.status
                              )
                            }
                            className="border border-[#D4CCB8] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold cursor-pointer"
                          >
                            <option value="Completed">{isKo ? '완료 (Completed)' : 'Completed'}</option>
                            <option value="On Track">{isKo ? '정상 (On Track)' : 'On Track'}</option>
                            <option value="Delayed">{isKo ? '지연 (Delayed)' : 'Delayed'}</option>
                            <option value="At Risk">{isKo ? '위험 (At Risk)' : 'At Risk'}</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {currentUser.canEdit && st.progressPct < 100 && (
                            <button
                              type="button"
                              onClick={() => updateNewModelStage(liveSelected.id, idx, 100, 'Completed')}
                              className="px-2 py-0.5 bg-[#15803D] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              100%
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
