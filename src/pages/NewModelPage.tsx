import React, { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  KpiEditorialBox,
} from '../components/EditorialPrimitives';
import { NewModelProject } from '../types/platform';

const NM_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'portfolio', label: 'Project Portfolio' },
  { id: 'line-progress', label: 'Line Progress' },
  { id: 'preparation', label: 'Preparation' },
  { id: 'assembly', label: 'Assembly & Test' },
  { id: 'deadline', label: 'Deadline Control' },
  { id: 'reports', label: 'Reports' },
];

export const NewModelPage: React.FC = () => {
  const { newModels, selectedVendorFilter, updateNewModelStage, setActivePage, currentUser } =
    usePlatform();

  const [subTab, setSubTab] = useState('overview');
  const [selectedProject, setSelectedProject] = useState<NewModelProject | null>(null);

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
  const liveSelected = selectedProject
    ? newModels.find((p) => p.id === selectedProject.id) || null
    : null;

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="NEW MODEL – PHÁT TRIỂN MODEL MỚI"
        headline="NEW MODEL CHRONICLE – PHÁT TRIỂN MODEL MỚI"
        subtitle="Theo dõi lộ trình 6 giai đoạn chuẩn bị dây chuyền (Machine, JIG, MRO, SET/PBA, Line Assembly, Test Run) theo cấu trúc Project → Vendor → Line → Block."
        subTabs={NM_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiEditorialBox label="Tổng dự án" value={filteredProjects.length} sublabel="Quý IV / 2026" />
        <KpiEditorialBox
          label="Đúng kế hoạch"
          value={`${onScheduleCount} (${Math.round((onScheduleCount / Math.max(1, filteredProjects.length)) * 100)}%)`}
          tone="good"
        />
        <KpiEditorialBox label="Trễ hạn (Delayed)" value={delayedCount} tone={delayedCount > 0 ? 'risk' : 'good'} />
        <KpiEditorialBox label="Cần tăng tốc" value={accelCount} tone={accelCount > 0 ? 'risk' : 'good'} />
        <KpiEditorialBox label="Line hoàn thành" value={completedCount} sublabel="Chờ bàn giao Mass Prod" />
      </div>

      {subTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Editorial Summary + Readiness Donut */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#D4CCB8] p-4 space-y-3">
              <span className="inline-block bg-[#0B192C] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                BẢN TIN TRIỂN KHAI MODEL MỚI
              </span>
              <h2 className="font-serif-editorial text-xl font-bold text-[#14181F] leading-snug">
                Tiến độ Model mới: {onScheduleCount}/{filteredProjects.length} dự án đúng kế hoạch,{' '}
                {accelCount} dự án cần tăng tốc
              </h2>
              <EditorialImage
                src={IMAGE_ASSETS.newModelSetup}
                alt="Kỹ sư hiệu chuẩn JIG và đồ gá cho dây chuyền Model mới"
                caption="Hiệu chuẩn JIG MOD-420 trước khi vào giai đoạn Line Assembly (DEMO DATA)"
                className="w-full h-44 object-cover"
              />
              <p className="text-xs text-[#475569] leading-relaxed">
                Dự án CNC ON1 (KHV) và OPT LENS-X (DREAM TECH) hoàn thành chuẩn bị máy & JIG vượt tiến
                độ. Trọng tâm giải cứu đang đặt tại CNC ON3 (KTECH) và BAT-FRAME V3 (HOJEONG).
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
                  <span className="text-[10px] text-[#64748B]">Chuẩn bị</span>
                </div>
              </div>
              <div className="flex-1 text-xs space-y-1.5">
                <div className="font-bold uppercase text-[#14181F] mb-1">
                  Chuẩn bị Line (Tổng hợp)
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
                Tiến độ theo Dự án — Biểu đồ Gantt (Nhấp dự án để chỉnh sửa 6 giai đoạn)
              </h3>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-12 text-[11px] font-bold uppercase text-[#475569] border-b border-[#E5DEC9] pb-1.5">
                <div className="col-span-3">Dự án / Vendor</div>
                <div className="col-span-3">Chuẩn bị (M/J/MRO/SET)</div>
                <div className="col-span-2">Lắp Line</div>
                <div className="col-span-2">Test Run</div>
                <div className="col-span-2 text-right">Deadline</div>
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
                    onClick={() => setSelectedProject(proj)}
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

      {/* PORTFOLIO & STAGE MATRIX TABLE */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            Danh mục Dự án Model mới (Project → Vendor → Line → Block)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">Dự án</th>
                <th className="py-2 px-3 text-left">Vendor / Line / Block</th>
                <th className="py-2 px-3 text-right">Machine</th>
                <th className="py-2 px-3 text-right">JIG</th>
                <th className="py-2 px-3 text-right">MRO</th>
                <th className="py-2 px-3 text-right">SET/PBA</th>
                <th className="py-2 px-3 text-left">Deadline</th>
                <th className="py-2 px-3 text-left">Trạng thái</th>
                <th className="py-2 px-3 text-right">6 Giai đoạn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredProjects.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedProject(p)}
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
                      {p.overallStatus}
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

      {/* 6-STAGE LINE DRILL-DOWN MODAL */}
      {liveSelected && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-3.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
                  {liveSelected.vendorId} · {liveSelected.lineCode} · {liveSelected.blockName}
                </div>
                <h3 className="font-serif-editorial text-lg font-bold">
                  {liveSelected.projectCode} — {liveSelected.projectName}
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedProject(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              <table className="w-full text-xs bg-white border border-[#D4CCB8]">
                <thead>
                  <tr className="bg-[#F2EDE1] border-b border-[#D4CCB8] text-[#475569] uppercase text-[11px]">
                    <th className="py-2 px-3 text-left">Giai đoạn (6 Stages)</th>
                    <th className="py-2 px-3 text-left">Kế hoạch</th>
                    <th className="py-2 px-3 text-left">Thực tế</th>
                    <th className="py-2 px-3 text-left">Phụ trách</th>
                    <th className="py-2 px-3 text-right">Tiến độ %</th>
                    <th className="py-2 px-3 text-left">Trạng thái</th>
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
                          <option value="Completed">Completed</option>
                          <option value="On Track">On Track</option>
                          <option value="Delayed">Delayed</option>
                          <option value="At Risk">At Risk</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
