import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { IMAGE_ASSETS } from '../data/demoData';
import {
  DepartmentHeader,
  EditorialImage,
  KpiEditorialBox,
  SeverityStamp,
} from '../components/EditorialPrimitives';
import { DepartmentId, IssueRecord, SeverityLevel, VendorId } from '../types/platform';

const ISSUE_TABS = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'all', label: 'Danh sách vấn đề' },
  { id: 'actions', label: 'Hành động (Action)' },
  { id: 'overdue', label: 'Quá hạn' },
  { id: 'reports', label: 'Báo cáo' },
];

export const IssueCenterPage: React.FC = () => {
  const {
    vendors,
    issues,
    selectedVendorFilter,
    addIssue,
    updateIssue,
    deleteIssue,
    addIssueComment,
    escalateIssue,
    setActivePage,
    currentUser,
  } = usePlatform();

  const [subTab, setSubTab] = useState('overview');
  const [deptFilter, setDeptFilter] = useState<DepartmentId | 'ALL'>('ALL');
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  // Create issue form state
  const [newVendor, setNewVendor] = useState<VendorId>('KTECH');
  const [newDept, setNewDept] = useState<DepartmentId>('Production');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCause, setNewCause] = useState('');
  const [newAction, setNewAction] = useState('');
  const [newSeverity, setNewSeverity] = useState<SeverityLevel>('Trung bình');
  const [newOwner, setNewOwner] = useState('Planner');
  const [newDeadline, setNewDeadline] = useState('14 Dec');

  const filteredIssues = issues.filter((i) => {
    if (selectedVendorFilter !== 'ALL' && i.vendorId !== selectedVendorFilter) return false;
    if (deptFilter !== 'ALL' && i.department !== deptFilter) return false;
    if (subTab === 'overdue' && i.status !== 'Quá hạn') return false;
    return true;
  });

  const openCount = filteredIssues.filter((i) => i.status !== 'Đã giải quyết').length;
  const criticalCount = filteredIssues.filter(
    (i) => i.severity === 'Cao' && i.status !== 'Đã giải quyết'
  ).length;
  const overdueCount = filteredIssues.filter((i) => i.status === 'Quá hạn').length;
  const resolvedCount = filteredIssues.filter((i) => i.status === 'Đã giải quyết').length;
  const mediumCount = filteredIssues.filter((i) => i.severity === 'Trung bình').length;
  const lowCount = filteredIssues.filter((i) => i.severity === 'Thấp').length;

  const activeIssue: IssueRecord | null = selectedIssueId
    ? issues.find((i) => i.id === selectedIssueId) || null
    : null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addIssue({
      vendorId: newVendor,
      department: newDept,
      title: newTitle.trim(),
      description: newDesc.trim() || newTitle.trim(),
      severity: newSeverity,
      rootCause: newCause.trim() || 'Đang điều tra nguyên nhân',
      action: newAction.trim() || 'Triển khai hành động khắc phục',
      owner: newOwner.trim(),
      deadline: newDeadline.trim(),
      status: 'Đang xử lý',
    });
    setNewTitle('');
    setNewDesc('');
    setNewCause('');
    setNewAction('');
    setShowNewModal(false);
  };

  return (
    <div className="space-y-5">
      <DepartmentHeader
        editionTitle="ISSUE & ACTION | CONTROL TOWER"
        headline="ISSUE TRACKER – NHỮNG VẤN ĐỀ CẦN GIẢI QUYẾT"
        subtitle="Trung tâm điều phối sự cố liên phòng ban across 7 Vendors: phân tích nguyên nhân gốc, chuyển cấp (Escalation), theo dõi Action và xác nhận đóng vấn đề."
        subTabs={ISSUE_TABS}
        activeSubTab={subTab}
        onSubTabChange={(t) => {
          if (t === 'reports') setActivePage('reports');
          else setSubTab(t);
        }}
        rightActions={
          <div className="flex items-center gap-2">
            <select
              aria-label="Lọc theo bộ phận"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value as DepartmentId | 'ALL')}
              className="text-xs font-semibold bg-[#FAF7F0] border border-[#D4CCB8] px-2 py-1 text-[#14181F] cursor-pointer"
            >
              <option value="ALL">Tất cả bộ phận</option>
              <option value="Production">Production</option>
              <option value="EQM">EQM</option>
              <option value="Quality">Quality</option>
              <option value="Manpower">Manpower</option>
              <option value="Material">Material</option>
              <option value="New Model">New Model</option>
            </select>
            {currentUser.canCreate && (
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tạo vấn đề mới
              </button>
            )}
          </div>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiEditorialBox label="Tổng vấn đề đang mở" value={openCount} sublabel={`${resolvedCount} đã giải quyết`} />
        <KpiEditorialBox label="Mức độ Cao (Critical)" value={criticalCount} tone="risk" />
        <KpiEditorialBox label="Quá hạn (Overdue)" value={overdueCount} tone={overdueCount > 0 ? 'risk' : 'good'} />
        <KpiEditorialBox label="Đã giải quyết (Resolved)" value={resolvedCount} tone="good" />
      </div>

      {/* Editorial Summary Strip matching reference */}
      {subTab === 'overview' && (
        <div className="bg-white border border-[#D4CCB8] p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4">
            <EditorialImage
              src={IMAGE_ASSETS.manpowerTeam}
              alt="Cuộc họp điều hành xử lý sự cố liên phòng ban"
              caption="Giao ban Control Tower xử lý các vấn đề mức Cao (DEMO DATA)"
              className="w-full h-36 object-cover"
            />
          </div>
          <div className="lg:col-span-8 space-y-3">
            <h2 className="font-serif-editorial text-xl font-bold text-[#14181F]">
              Cập nhật {openCount} vấn đề đang mở, {criticalCount} vấn đề mức độ Cao cần ưu tiên
            </h2>
            <p className="text-xs text-[#475569]">
              Trọng tâm điều hành hôm nay: I-003 (Chậm Setup Line CNC ON3 tại KTECH), I-006 (NCR-408
              vượt ngưỡng 1.48%) và I-004 (Thiếu 8% nhân lực tại DAAL). Nhấp từng dòng bên dưới để
              mở hồ sơ chi tiết, chuyển cấp hoặc xác nhận hoàn thành.
            </p>
            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="border border-[#D4CCB8] bg-[#FAF7F0] py-2">
                <div className="text-[11px] font-semibold text-[#475569]">Tổng vấn đề</div>
                <div className="text-xl font-black font-mono-data">{filteredIssues.length}</div>
              </div>
              <div className="border border-[#FECACA] bg-[#FEE2E2]/40 py-2">
                <div className="text-[11px] font-semibold text-[#B91C1C]">Cao</div>
                <div className="text-xl font-black font-mono-data text-[#B91C1C]">{criticalCount}</div>
              </div>
              <div className="border border-[#FDE68A] bg-[#FEF3C7]/40 py-2">
                <div className="text-[11px] font-semibold text-[#B45309]">Trung bình</div>
                <div className="text-xl font-black font-mono-data text-[#B45309]">{mediumCount}</div>
              </div>
              <div className="border border-[#BBF7D0] bg-[#DCFCE7]/40 py-2">
                <div className="text-[11px] font-semibold text-[#15803D]">Thấp</div>
                <div className="text-xl font-black font-mono-data text-[#15803D]">{lowCount}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ISSUE MANAGEMENT TABLE */}
      <div className="bg-white border border-[#D4CCB8]">
        <div className="px-4 py-3 bg-[#F2EDE1] border-b border-[#D4CCB8] flex items-center justify-between">
          <h3 className="font-serif-editorial text-base font-bold">
            Bảng quản lý Vấn đề & Hành động khắc phục (Nhấp vào dòng để mở Issue Detail Drawer)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#D4CCB8] bg-[#FAF7F0] text-[#475569] uppercase text-[11px]">
                <th className="py-2 px-3 text-left">ID</th>
                <th className="py-2 px-3 text-left">Vendor / Bộ phận</th>
                <th className="py-2 px-3 text-left">Vấn đề & Nguyên nhân gốc</th>
                <th className="py-2 px-3 text-left">Hành động</th>
                <th className="py-2 px-3 text-left">Mức độ</th>
                <th className="py-2 px-3 text-left">Phụ trách / Hạn</th>
                <th className="py-2 px-3 text-left">Trạng thái</th>
                <th className="py-2 px-3 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredIssues.map((iss) => (
                <tr
                  key={iss.id}
                  onClick={() => setSelectedIssueId(iss.id)}
                  className="hover:bg-[#FAF7F0] cursor-pointer"
                >
                  <td className="py-2.5 px-3 font-mono-data font-bold text-[#0B192C]">
                    {iss.id}
                    {iss.escalated && (
                      <div className="text-[10px] text-[#B91C1C] font-bold uppercase">Escalated</div>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold">{iss.vendorId}</div>
                    <div className="text-[11px] text-[#64748B]">{iss.department}</div>
                  </td>
                  <td className="py-2.5 px-3 max-w-xs">
                    <div className="font-semibold text-[#14181F]">{iss.title}</div>
                    <div className="text-[11px] text-[#475569] line-clamp-1">{iss.rootCause}</div>
                  </td>
                  <td className="py-2.5 px-3 max-w-xs text-[#334155]">
                    <span className="line-clamp-2">{iss.action}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <SeverityStamp severity={iss.severity} />
                  </td>
                  <td className="py-2.5 px-3 font-mono-data text-[11px]">
                    <div>{iss.owner}</div>
                    <div className="text-[#64748B]">{iss.deadline}</div>
                  </td>
                  <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Trạng thái ${iss.id}`}
                      disabled={!currentUser.canEdit}
                      value={iss.status}
                      onChange={(e) =>
                        updateIssue(iss.id, { status: e.target.value as IssueRecord['status'] })
                      }
                      className={`border border-[#D4CCB8] px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                        iss.status === 'Quá hạn'
                          ? 'bg-[#FEE2E2] text-[#B91C1C]'
                          : iss.status === 'Đã giải quyết'
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FAF7F0]'
                      }`}
                    >
                      <option value="Đang xử lý">Đang xử lý</option>
                      <option value="Quá hạn">Quá hạn</option>
                      <option value="Kế hoạch">Kế hoạch</option>
                      <option value="Đã giải quyết">Đã giải quyết</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {currentUser.canDelete && (
                      <button
                        type="button"
                        onClick={() => deleteIssue(iss.id)}
                        className="text-[#B91C1C] hover:text-[#7F1D1D] p-1 cursor-pointer"
                        title="Xóa vấn đề"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ISSUE DETAIL DRAWER */}
      {activeIssue && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setSelectedIssueId(null)}
        >
          <aside
            className="bg-[#FAF7F0] w-full max-w-xl h-full overflow-y-auto border-l-2 border-[#14181F] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B192C] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono-data uppercase text-[#94A3B8]">
                  {activeIssue.id} · {activeIssue.vendorId} · {activeIssue.department}
                </div>
                <h3 className="font-serif-editorial text-lg font-bold mt-0.5">
                  {activeIssue.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIssueId(null)}
                className="text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs flex-1">
              <div className="bg-white border border-[#D4CCB8] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <SeverityStamp severity={activeIssue.severity} />
                  <span className="font-mono-data font-bold">
                    Owner: {activeIssue.owner} · Deadline: {activeIssue.deadline}
                  </span>
                </div>
                <p className="text-sm text-[#14181F] leading-relaxed">{activeIssue.description}</p>
                <div className="pt-2 border-t border-[#E5DEC9]">
                  <strong>Nguyên nhân gốc:</strong> {activeIssue.rootCause}
                </div>
                <div>
                  <strong>Hành động khắc phục:</strong> {activeIssue.action}
                </div>
              </div>

              {/* Escalation & Resolution Confirmation */}
              {currentUser.canEdit && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={activeIssue.escalated}
                    onClick={() => escalateIssue(activeIssue.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer ${
                      activeIssue.escalated
                        ? 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
                        : 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {activeIssue.escalated ? 'Đã chuyển cấp Group' : 'Chuyển cấp khẩn (Escalate)'}
                  </button>
                  <button
                    type="button"
                    disabled={activeIssue.status === 'Đã giải quyết'}
                    onClick={() => updateIssue(activeIssue.id, { status: 'Đã giải quyết' })}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold cursor-pointer ${
                      activeIssue.status === 'Đã giải quyết'
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#15803D] text-white hover:bg-[#166534]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {activeIssue.status === 'Đã giải quyết'
                      ? 'Đã xác nhận hoàn thành'
                      : 'Xác nhận đã giải quyết'}
                  </button>
                </div>
              )}

              {/* Attachments */}
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="flex items-center gap-1.5 font-bold uppercase text-[#475569] mb-2">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Tài liệu đính kèm ({activeIssue.attachments.length})</span>
                </div>
                {activeIssue.attachments.length === 0 ? (
                  <div className="text-[#64748B]">Chưa có tệp đính kèm.</div>
                ) : (
                  <ul className="space-y-1 font-mono-data text-[#0B192C]">
                    {activeIssue.attachments.map((att, idx) => (
                      <li key={idx} className="underline">
                        {att}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Action History */}
              <div className="bg-white border border-[#D4CCB8] p-3">
                <div className="font-bold uppercase text-[#475569] mb-2">
                  Lịch sử hành động (Action History)
                </div>
                <div className="space-y-2">
                  {activeIssue.history.map((h, i) => (
                    <div key={i} className="border-b border-[#F2EDE1] pb-1.5 last:border-0">
                      <div className="font-mono-data text-[10px] text-[#64748B]">
                        {h.timestamp} · {h.actor}
                      </div>
                      <div className="text-[#14181F]">{h.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comments Thread */}
              <div className="bg-white border border-[#D4CCB8] p-3 space-y-3">
                <div className="flex items-center gap-1.5 font-bold uppercase text-[#475569]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Trao đổi điều phối ({activeIssue.comments.length})</span>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {activeIssue.comments.map((c) => (
                    <div key={c.id} className="bg-[#FAF7F0] border border-[#E5DEC9] p-2">
                      <div className="flex justify-between text-[10px] text-[#64748B]">
                        <strong className="text-[#14181F]">
                          {c.author} ({c.role})
                        </strong>
                        <span className="font-mono-data">{c.timestamp}</span>
                      </div>
                      <p className="mt-1 text-[#14181F]">{c.text}</p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addIssueComment(activeIssue.id, commentText);
                    setCommentText('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Nhập ghi chú phối hợp xử lý..."
                    className="flex-1 border border-[#D4CCB8] px-2.5 py-1.5 text-xs bg-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-[#0B192C] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    Gửi
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* CREATE NEW ISSUE MODAL */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreate}
            className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#B91C1C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">Khởi tạo Vấn đề & Hành động mới</span>
              <button type="button" onClick={() => setShowNewModal(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">Vendor</label>
                  <select
                    value={newVendor}
                    onChange={(e) => setNewVendor(e.target.value as VendorId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Bộ phận</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as DepartmentId)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    <option value="Production">Production</option>
                    <option value="EQM">EQM</option>
                    <option value="Quality">Quality</option>
                    <option value="Manpower">Manpower</option>
                    <option value="Material">Material</option>
                    <option value="New Model">New Model</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Mức độ</label>
                  <select
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as SeverityLevel)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  >
                    <option value="Cao">Cao</option>
                    <option value="Trung bình">Trung bình</option>
                    <option value="Thấp">Thấp</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold mb-1">Tiêu đề vấn đề</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ví dụ: Dừng chuyền SMT do lỗi feeder cấp liệu..."
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Mô tả chi tiết</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full border border-[#D4CCB8] bg-white px-2.5 py-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Nguyên nhân gốc</label>
                  <input
                    type="text"
                    value={newCause}
                    onChange={(e) => setNewCause(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Hành động đề xuất</label>
                  <input
                    type="text"
                    value={newAction}
                    onChange={(e) => setNewAction(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold mb-1">Người phụ trách</label>
                  <input
                    type="text"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Deadline</label>
                  <input
                    type="text"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="w-full border border-[#D4CCB8] bg-white px-2 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-3 py-1.5 border border-[#D4CCB8] bg-white font-semibold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0B192C] text-white font-semibold cursor-pointer"
                >
                  Tạo vấn đề
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
