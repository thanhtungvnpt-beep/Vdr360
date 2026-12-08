import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Database,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { EditorialImage, PAGE_LABELS, SeverityStamp, StatusLabel } from './EditorialPrimitives';
import { PageId } from '../types/platform';

export const ArticleModal: React.FC = () => {
  const { activeArticle, setActiveArticle, setActivePage, setSelectedVendorFilter } = usePlatform();
  if (!activeArticle) return null;

  const openDepartment = () => {
    setSelectedVendorFilter(activeArticle.vendorId);
    setActivePage(activeArticle.linkedPage);
    setActiveArticle(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={() => setActiveArticle(null)}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
            <span>VENDOR DAILY</span>
            <span className="text-[#94A3B8]">·</span>
            <span>{activeArticle.department}</span>
            <span className="text-[#94A3B8]">·</span>
            <span>{activeArticle.vendorId}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveArticle(null)}
            className="p-1 text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-3 text-xs font-semibold text-[#475569] mb-2">
            <span className="px-2 py-0.5 bg-[#14181F] text-white uppercase tracking-wider">
              {activeArticle.category}
            </span>
            <span>{activeArticle.date}</span>
            <span>·</span>
            <span>{activeArticle.author}</span>
          </div>

          <h2 className="editorial-headline text-2xl md:text-3xl font-extrabold text-[#14181F] leading-tight">
            {activeArticle.headline}
          </h2>
          <p className="mt-2 text-base font-medium text-[#334155] border-b border-[#D4CCB8] pb-4">
            {activeArticle.summary}
          </p>

          {activeArticle.imageUrl && (
            <div className="my-4">
              <EditorialImage
                src={activeArticle.imageUrl}
                alt={activeArticle.headline}
                caption={`Ảnh hiện trường tại ${activeArticle.vendorId} — Dữ liệu minh họa (DEMO DATA)`}
                className="w-full h-60 object-cover"
              />
            </div>
          )}

          <div className="space-y-3 text-[15px] leading-relaxed text-[#1E293B] font-serif-editorial">
            {activeArticle.fullText.map((para, idx) => (
              <p
                key={idx}
                className={
                  idx === 0
                    ? 'first-letter:text-4xl first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none'
                    : ''
                }
              >
                {para}
              </p>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-[#D4CCB8] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#64748B]">
              Liên kết chuyên mục: {PAGE_LABELS[activeArticle.linkedPage]} ({activeArticle.vendorId})
            </span>
            <button
              type="button"
              onClick={openDepartment}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#1E3A5F] cursor-pointer"
            >
              Mở chuyên trang {PAGE_LABELS[activeArticle.linkedPage]}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const VendorDossierDrawer: React.FC = () => {
  const {
    inspectVendorId,
    setInspectVendorId,
    vendors,
    issues,
    lines,
    newModels,
    setActivePage,
    setSelectedVendorFilter,
  } = usePlatform();

  if (!inspectVendorId) return null;
  const vendor = vendors.find((v) => v.id === inspectVendorId);
  if (!vendor) return null;

  const vendorIssues = issues.filter(
    (i) => i.vendorId === vendor.id && i.status !== 'Đã giải quyết'
  );
  const vendorLines = lines.filter((l) => l.vendorId === vendor.id);
  const vendorProjects = newModels.filter((p) => p.vendorId === vendor.id);

  const jumpToDept = (page: PageId) => {
    setSelectedVendorFilter(vendor.id);
    setActivePage(page);
    setInspectVendorId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
      onClick={() => setInspectVendorId(null)}
    >
      <aside
        className="bg-[#FAF7F0] w-full max-w-xl h-full overflow-y-auto border-l-2 border-[#14181F] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#94A3B8]">
              Vendor 360° Executive Dossier · DEMO DATA
            </div>
            <h2 className="font-serif-editorial text-xl font-bold mt-0.5">{vendor.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => setInspectVendorId(null)}
            className="p-1.5 text-[#CBD5E1] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 flex-1">
          <div className="bg-white border border-[#D4CCB8] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#475569]">
                {vendor.factoryName} · {vendor.location}
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                Giám đốc nhà máy: <strong className="text-[#14181F]">{vendor.director}</strong> · Nguồn:{' '}
                <span className="font-mono-data">{vendor.integrationSource}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-[11px] uppercase text-[#64748B]">Health Score</div>
                <div className="text-2xl font-bold font-mono-data text-[#14181F]">
                  {vendor.healthScore}%
                </div>
              </div>
              <StatusLabel status={vendor.status} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => jumpToDept('production')}
              className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
            >
              <div className="text-[11px] uppercase text-[#475569]">Sản xuất (OEE)</div>
              <div className="text-xl font-bold font-mono-data mt-0.5">{vendor.oee}%</div>
              <div className="text-[11px] text-[#64748B]">
                {vendor.activeLines}/{vendor.linesCount} Lines chạy
              </div>
            </button>
            <button
              type="button"
              onClick={() => jumpToDept('eqm')}
              className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
            >
              <div className="text-[11px] uppercase text-[#475569]">Thiết bị</div>
              <div className="text-xl font-bold font-mono-data mt-0.5">
                {Math.round((vendor.runningEquipment / vendor.totalEquipment) * 100)}%
              </div>
              <div className="text-[11px] text-[#64748B]">
                {vendor.breakdownEquipment} hỏng · {vendor.maintenanceEquipment} PM
              </div>
            </button>
            <button
              type="button"
              onClick={() => jumpToDept('quality')}
              className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
            >
              <div className="text-[11px] uppercase text-[#475569]">Chất lượng</div>
              <div className="text-xl font-bold font-mono-data mt-0.5">{vendor.defectRate}%</div>
              <div className="text-[11px] text-[#64748B]">{vendor.ppm} PPM</div>
            </button>
            <button
              type="button"
              onClick={() => jumpToDept('manpower')}
              className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
            >
              <div className="text-[11px] uppercase text-[#475569]">Nhân lực</div>
              <div className="text-xl font-bold font-mono-data mt-0.5">
                {Math.round((vendor.manpowerActual / vendor.manpowerPlanned) * 100)}%
              </div>
              <div className="text-[11px] text-[#64748B]">
                {vendor.manpowerActual}/{vendor.manpowerPlanned} người
              </div>
            </button>
            <button
              type="button"
              onClick={() => jumpToDept('material')}
              className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
            >
              <div className="text-[11px] uppercase text-[#475569]">Vật tư</div>
              <div className="text-xl font-bold font-mono-data mt-0.5">
                {vendor.materialReadiness}%
              </div>
              <div className="text-[11px] text-[#64748B]">Sẵn sàng kho</div>
            </button>
            <button
              type="button"
              onClick={() => jumpToDept('new-model')}
              className="bg-white border border-[#D4CCB8] p-3 text-left hover:border-[#0B192C] cursor-pointer"
            >
              <div className="text-[11px] uppercase text-[#475569]">Model mới</div>
              <div className="text-xl font-bold font-mono-data mt-0.5">
                {vendor.newModelProgress}%
              </div>
              <div className="text-[11px] text-[#64748B]">{vendorProjects.length} dự án</div>
            </button>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F] border-b border-[#D4CCB8] pb-1.5 mb-2">
              Dây chuyền sản xuất ({vendorLines.length})
            </h3>
            <div className="space-y-1.5">
              {vendorLines.map((line) => (
                <div
                  key={line.id}
                  className="bg-white border border-[#D4CCB8] px-3 py-2 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-mono-data font-bold">{line.lineCode}</span>
                    <span className="text-[#64748B] mx-2">·</span>
                    <span>{line.modelName}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-data font-semibold">OEE {line.oee}%</span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        line.status === 'Running'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : line.status === 'Stopped'
                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                      }`}
                    >
                      {line.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between border-b border-[#D4CCB8] pb-1.5 mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#14181F]">
                Vấn đề đang mở ({vendorIssues.length})
              </h3>
              <button
                type="button"
                onClick={() => jumpToDept('control-tower')}
                className="text-xs font-semibold text-[#0B192C] hover:underline cursor-pointer"
              >
                Mở Control Tower →
              </button>
            </div>
            {vendorIssues.length === 0 ? (
              <div className="text-xs text-[#475569] bg-white border border-[#D4CCB8] p-3">
                Không có vấn đề tồn đọng.
              </div>
            ) : (
              <div className="space-y-2">
                {vendorIssues.map((iss) => (
                  <div key={iss.id} className="bg-white border border-[#D4CCB8] p-3 text-xs">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono-data font-bold">
                        {iss.id} · {iss.department}
                      </span>
                      <SeverityStamp severity={iss.severity} />
                    </div>
                    <div className="font-semibold text-[#14181F]">{iss.title}</div>
                    <div className="text-[#475569] mt-1">
                      Phụ trách: {iss.owner} · Hạn: {iss.deadline}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export const GlobalSearchModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const {
    vendors,
    issues,
    equipment,
    ncrs,
    newModels,
    articles,
    setActivePage,
    setSelectedVendorFilter,
    setActiveArticle,
    setInspectVendorId,
  } = usePlatform();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list: { type: string; title: string; subtitle: string; onSelect: () => void }[] = [];

    vendors.forEach((v) => {
      if (v.id.toLowerCase().includes(q) || v.name.toLowerCase().includes(q)) {
        list.push({
          type: 'Vendor',
          title: `${v.id} — ${v.name}`,
          subtitle: `Health ${v.healthScore}% · ${v.status}`,
          onSelect: () => {
            setInspectVendorId(v.id);
            onClose();
          },
        });
      }
    });

    issues.forEach((i) => {
      if (
        i.id.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        i.vendorId.toLowerCase().includes(q)
      ) {
        list.push({
          type: 'Issue',
          title: `${i.id}: ${i.title}`,
          subtitle: `${i.vendorId} · ${i.department} · ${i.status}`,
          onSelect: () => {
            setSelectedVendorFilter(i.vendorId);
            setActivePage('control-tower');
            onClose();
          },
        });
      }
    });

    equipment.forEach((eq) => {
      if (eq.machineCode.toLowerCase().includes(q) || eq.name.toLowerCase().includes(q)) {
        list.push({
          type: 'Equipment',
          title: `${eq.machineCode} — ${eq.name}`,
          subtitle: `${eq.vendorId} · ${eq.lineCode} · ${eq.status}`,
          onSelect: () => {
            setSelectedVendorFilter(eq.vendorId);
            setActivePage('eqm');
            onClose();
          },
        });
      }
    });

    ncrs.forEach((n) => {
      if (n.id.toLowerCase().includes(q) || n.defectType.toLowerCase().includes(q)) {
        list.push({
          type: 'NCR',
          title: `${n.id}: ${n.defectType}`,
          subtitle: `${n.vendorId} · ${n.status}`,
          onSelect: () => {
            setSelectedVendorFilter(n.vendorId);
            setActivePage('quality');
            onClose();
          },
        });
      }
    });

    newModels.forEach((nm) => {
      if (nm.projectCode.toLowerCase().includes(q) || nm.projectName.toLowerCase().includes(q)) {
        list.push({
          type: 'New Model',
          title: `${nm.projectCode} — ${nm.projectName}`,
          subtitle: `${nm.vendorId} · ${nm.overallStatus}`,
          onSelect: () => {
            setSelectedVendorFilter(nm.vendorId);
            setActivePage('new-model');
            onClose();
          },
        });
      }
    });

    articles.forEach((a) => {
      if (a.headline.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)) {
        list.push({
          type: 'Bản tin',
          title: a.headline,
          subtitle: `${a.vendorId} · ${a.date}`,
          onSelect: () => {
            setActiveArticle(a);
            onClose();
          },
        });
      }
    });

    return list.slice(0, 12);
  }, [
    query,
    vendors,
    issues,
    equipment,
    ncrs,
    newModels,
    articles,
    onClose,
    setActiveArticle,
    setActivePage,
    setInspectVendorId,
    setSelectedVendorFilter,
  ]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center pt-16 p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#D4CCB8] bg-white">
          <Search className="w-4 h-4 text-[#475569]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm kiếm Vendor, mã máy (CNC-KTC-014), NCR, Issue (I-003), Model mới..."
            className="flex-1 text-sm bg-transparent focus:outline-none text-[#14181F]"
          />
          <button type="button" onClick={onClose} className="text-[#475569] hover:text-[#14181F] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-[#E5DEC9]">
          {!query.trim() ? (
            <div className="p-5 text-xs text-[#64748B]">
              Gợi ý tìm kiếm: <strong className="text-[#14181F]">KTECH</strong>,{' '}
              <strong className="text-[#14181F]">CNC ON3</strong>,{' '}
              <strong className="text-[#14181F]">NCR-408</strong>,{' '}
              <strong className="text-[#14181F]">DAAL</strong>,{' '}
              <strong className="text-[#14181F]">I-003</strong>
            </div>
          ) : results.length === 0 ? (
            <div className="p-5 text-xs text-[#64748B]">Không tìm thấy dữ liệu khớp với "{query}".</div>
          ) : (
            results.map((r, idx) => (
              <button
                key={idx}
                type="button"
                onClick={r.onSelect}
                className="w-full px-4 py-3 text-left hover:bg-[#EFE9DA] flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-[#0B192C] uppercase">{r.type}</div>
                  <div className="text-sm font-semibold text-[#14181F]">{r.title}</div>
                  <div className="text-xs text-[#475569]">{r.subtitle}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#475569] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const NotificationsDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { notifications, markNotificationRead, markAllNotificationsRead, setActivePage, setSelectedVendorFilter } =
    usePlatform();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={onClose}>
      <div
        className="bg-[#FAF7F0] w-full max-w-md h-full border-l-2 border-[#14181F] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span className="text-sm font-bold uppercase tracking-wider">Thông báo điều hành</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs text-[#CBD5E1] hover:text-white underline cursor-pointer"
            >
              Đọc tất cả
            </button>
            <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-[#D4CCB8]">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markNotificationRead(n.id);
                setSelectedVendorFilter(n.vendorId);
                setActivePage(n.targetPage);
                onClose();
              }}
              className={`w-full text-left p-4 hover:bg-[#EFE9DA] transition-colors cursor-pointer ${
                n.read ? 'opacity-75' : 'bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase text-[#0B192C]">
                  {n.vendorId} · {n.department}
                </span>
                <SeverityStamp severity={n.severity} />
              </div>
              <div className="text-sm font-semibold text-[#14181F]">{n.title}</div>
              <div className="text-[11px] text-[#64748B] mt-1">
                {n.timestamp} · {n.read ? 'Đã đọc' : 'Chưa đọc'}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ProfileAndRbacModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { currentUser, users, switchUser, auditLogs } = usePlatform();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Shield className="w-4 h-4" />
            <span>Hồ sơ Người dùng, Phân quyền (RBAC) & Nhật ký hệ thống</span>
          </div>
          <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="bg-white border border-[#D4CCB8] p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#475569] mb-2">
              Tài khoản đang hoạt động
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold text-[#14181F]">{currentUser.name}</div>
                <div className="text-xs text-[#475569]">{currentUser.email}</div>
              </div>
              <div className="text-xs font-mono-data bg-[#F2EDE1] border border-[#D4CCB8] px-3 py-1.5">
                Phạm vi: Vendor <strong>{currentUser.vendorScope}</strong> · Dept{' '}
                <strong>{currentUser.departmentScope}</strong>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="px-2 py-0.5 bg-[#FAF7F0] border border-[#D4CCB8]">
                Tạo mới: {currentUser.canCreate ? 'Có' : 'Không'}
              </span>
              <span className="px-2 py-0.5 bg-[#FAF7F0] border border-[#D4CCB8]">
                Chỉnh sửa: {currentUser.canEdit ? 'Có' : 'Không'}
              </span>
              <span className="px-2 py-0.5 bg-[#FAF7F0] border border-[#D4CCB8]">
                Xóa bản ghi: {currentUser.canDelete ? 'Có' : 'Chỉ Group Admin'}
              </span>
              <span className="px-2 py-0.5 bg-[#FAF7F0] border border-[#D4CCB8]">
                Phê duyệt AI: {currentUser.canApproveAI ? 'Có' : 'Không'}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#475569] mb-2">
              Chuyển đổi vai trò kiểm thử RBAC (DEMO)
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => switchUser(u.id)}
                  className={`p-3 text-left border transition-colors cursor-pointer ${
                    u.id === currentUser.id
                      ? 'bg-[#0B192C] text-white border-[#0B192C]'
                      : 'bg-white text-[#14181F] border-[#D4CCB8] hover:border-[#0B192C]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{u.role}</span>
                    {u.id === currentUser.id && <UserCheck className="w-3.5 h-3.5" />}
                  </div>
                  <div className="text-xs opacity-80 mt-0.5">
                    {u.name} · Scope: {u.vendorScope} / {u.departmentScope}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#475569] mb-2">
              Audit Logs (Nhật ký thao tác gần nhất)
            </div>
            <div className="bg-white border border-[#D4CCB8] divide-y divide-[#E5DEC9] max-h-48 overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-3 py-2 text-xs flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-[#14181F]">{log.action}</span>
                    <span className="text-[#64748B] ml-2">({log.target})</span>
                  </div>
                  <div className="text-right text-[11px] text-[#475569] font-mono-data shrink-0">
                    {log.user} · {log.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { resetDemoData } = usePlatform();
  const [resetDone, setResetDone] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#FAF7F0] border-2 border-[#14181F] max-w-lg w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0B192C] text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Database className="w-4 h-4" />
            <span>Cấu hình Tích hợp & Dữ liệu Mẫu (DEMO DATA)</span>
          </div>
          <button type="button" onClick={onClose} className="text-[#CBD5E1] hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-white border border-[#D4CCB8] p-4 space-y-2.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-[#475569]">
              Kiến trúc sẵn sàng kết nối hệ thống vận hành
            </div>
            {[
              { sys: 'VOMS PRO', desc: 'Vendor Operations & Manpower Sync API', state: 'API Adapter Ready (Demo Mode)' },
              { sys: 'ETMS PRO', desc: 'Equipment Tracking & PM/CM Telemetry', state: 'API Adapter Ready (Demo Mode)' },
              { sys: 'GMES', desc: 'Global Manufacturing Execution & Quality Gate', state: 'API Adapter Ready (Demo Mode)' },
            ].map((item) => (
              <div
                key={item.sys}
                className="flex items-center justify-between border-t border-[#E5DEC9] pt-2"
              >
                <div>
                  <div className="font-bold text-[#14181F]">{item.sys}</div>
                  <div className="text-[#64748B]">{item.desc}</div>
                </div>
                <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {item.state}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-[#FEF3C7] border border-[#FDE68A] p-3 text-xs text-[#92400E]">
            <strong>Lưu ý DEMO DATA:</strong> Toàn bộ số liệu hiển thị là dữ liệu mô phỏng phục vụ
            kiểm thử quy trình điều hành 7 Vendor. Mọi chỉnh sửa của bạn được lưu cục bộ trên trình duyệt.
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setResetDone(true);
                setTimeout(() => setResetDone(false), 2500);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Khôi phục dữ liệu DEMO mặc định
            </button>
            {resetDone && <span className="text-xs font-semibold text-[#15803D]">Đã khôi phục!</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
