import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Database,
  RefreshCw,
  Search,
  Trash2,
  Edit3,
  Eye,
  LogOut,
  BarChart3,
  ClipboardList,
  HardDrive,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  X,
  Save,
  ShieldAlert,
  Camera,
  Hand,
  Activity,
  Clock,
} from 'lucide-react';
import {
  layTongQuanAdmin,
  layDanhSachHoSoAdmin,
  layChiTietHoSoAdmin,
  suaHoSoAdmin,
  xoaHoSoAdmin,
  xoaQueAdmin,
  layNhatKyAdmin,
  TongQuanAdmin,
  HoSoAdminTomTat,
  ChiTietHoSoAdmin,
  PatchHoSoAdmin,
  NhatKyAdmin,
} from '../services/adminApiService';
import { getAdminSessionExpiresAt, logoutUser } from '../services/authService';
import { exportFullBackupJSON, importFullBackupJSON } from '../services/cloudStorageService';
import {
  tenLoaiHoSoTiengViet,
  tachMucNoiDungSo,
  locChuHanKhoiVanBan,
} from '../services/formatNoiDungSo';

interface AdminScreenProps {
  onPreviewAsGuest: () => void;
  onLogout: () => void;
  onRequireRelogin: () => void;
}

type AdminTab = 'dossiers' | 'overview' | 'audit' | 'backup';

const GIO_SINH_OPTIONS = [
  '',
  'Tý (23h00 - 01h00)',
  'Sửu (01h00 - 03h00)',
  'Dần (03h00 - 05h00)',
  'Mão (05h00 - 07h00)',
  'Thìn (07h00 - 09h00)',
  'Tỵ (09h00 - 11h00)',
  'Ngọ (11h00 - 13h00)',
  'Mùi (13h00 - 15h00)',
  'Thân (15h00 - 17h00)',
  'Dậu (17h00 - 19h00)',
  'Tuất (19h00 - 21h00)',
  'Hợi (21h00 - 23h00)',
];

const QUAN_HE_OPTIONS = ['Bản thân', 'Bố mẹ', 'Vợ chồng', 'Con cái', 'Người yêu', 'Bạn bè', 'Đối tác', 'Khác'];

function dinhDangThoiGian(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function tenHanhDong(hanhDong: NhatKyAdmin['hanhDong']): string {
  switch (hanhDong) {
    case 'sua_ho_so':
      return 'Sửa hồ sơ';
    case 'xoa_ho_so':
      return 'Xóa hồ sơ';
    case 'xoa_que':
      return 'Xóa quẻ';
    default:
      return hanhDong;
  }
}

export const AdminScreen: React.FC<AdminScreenProps> = ({
  onPreviewAsGuest,
  onLogout,
  onRequireRelogin,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dossiers');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ loai: 'ok' | 'loi'; noiDung: string } | null>(null);
  const [loiHeThong, setLoiHeThong] = useState<{
    loai: 'het_phien' | 'chua_cau_hinh' | 'khac';
    thongBao: string;
  } | null>(null);

  // Dữ liệu từng tab
  const [dossiers, setDossiers] = useState<HoSoAdminTomTat[]>([]);
  const [tongQuan, setTongQuan] = useState<TongQuanAdmin | null>(null);
  const [nhatKy, setNhatKy] = useState<NhatKyAdmin[]>([]);

  // Lọc hồ sơ
  const [searchText, setSearchText] = useState('');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [relationFilter, setRelationFilter] = useState('all');

  // Chi tiết hồ sơ đang mở
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<ChiTietHoSoAdmin | null>(null);
  const [zoomImage, setZoomImage] = useState<{ url: string; title: string } | null>(null);

  // Sửa hồ sơ
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState<PatchHoSoAdmin>({});

  // Xác nhận 2 lần khi xóa
  const [confirmDeleteDossier, setConfirmDeleteDossier] = useState(false);
  const [deletingDossier, setDeletingDossier] = useState(false);
  const [confirmDeleteQueId, setConfirmDeleteQueId] = useState<string | null>(null);
  const [deletingQueId, setDeletingQueId] = useState<string | null>(null);

  const hienToast = (loai: 'ok' | 'loi', noiDung: string) => {
    setToast({ loai, noiDung });
    window.setTimeout(() => setToast(null), 3500);
  };

  const xuLyLoiApi = useCallback((res: { ok: false; loi: string; thongBao: string; chuaCauHinh?: boolean }) => {
    if (res.loi === 'het_phien') {
      setLoiHeThong({ loai: 'het_phien', thongBao: res.thongBao });
    } else if (res.chuaCauHinh || res.loi === 'chua_cau_hinh') {
      setLoiHeThong({ loai: 'chua_cau_hinh', thongBao: res.thongBao });
    } else {
      setLoiHeThong({ loai: 'khac', thongBao: res.thongBao });
    }
  }, []);

  const taiDuLieuTab = useCallback(async (tab: AdminTab) => {
    if (tab === 'backup') {
      setLoiHeThong(null);
      return;
    }
    setLoading(true);
    setLoiHeThong(null);
    if (tab === 'dossiers') {
      const res = await layDanhSachHoSoAdmin();
      if (res.ok) setDossiers(res.data);
      else xuLyLoiApi(res);
    } else if (tab === 'overview') {
      const res = await layTongQuanAdmin();
      if (res.ok) setTongQuan(res.data);
      else xuLyLoiApi(res);
    } else if (tab === 'audit') {
      const res = await layNhatKyAdmin(50);
      if (res.ok) setNhatKy(res.data);
      else xuLyLoiApi(res);
    }
    setLoading(false);
  }, [xuLyLoiApi]);

  useEffect(() => {
    taiDuLieuTab(activeTab);
  }, [activeTab, taiDuLieuTab]);

  const moChiTietHoSo = async (id: string) => {
    setSelectedId(id);
    setDetailData(null);
    setEditing(false);
    setConfirmDeleteDossier(false);
    setConfirmDeleteQueId(null);
    setDetailLoading(true);
    const res = await layChiTietHoSoAdmin(id);
    setDetailLoading(false);
    if (res.ok) {
      setDetailData(res.data);
      const h = res.data.hoSo;
      setEditForm({
        fullName: h.fullName || '',
        relation: h.relation || 'Bản thân',
        gender: h.gender || 'nam',
        birthDate: h.birthDate || '',
        birthHour: h.birthHour || '',
        notes: h.notes || '',
      });
    } else {
      xuLyLoiApi(res);
      setSelectedId(null);
    }
  };

  const dongChiTiet = () => {
    setSelectedId(null);
    setDetailData(null);
    setEditing(false);
    setConfirmDeleteDossier(false);
    setConfirmDeleteQueId(null);
  };

  const luuSuaHoSo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailData) return;
    if (!editForm.fullName || !editForm.fullName.trim()) {
      hienToast('loi', 'Họ tên không được để trống.');
      return;
    }
    setSavingEdit(true);
    const res = await suaHoSoAdmin(detailData.hoSo.id, editForm);
    setSavingEdit(false);
    if (res.ok) {
      hienToast('ok', res.data.khongDoi ? 'Không có thay đổi nào.' : 'Đã cập nhật hồ sơ và ghi nhật ký.');
      setEditing(false);
      // Cập nhật lại cả chi tiết lẫn danh sách
      setDetailData((prev) =>
        prev ? { ...prev, hoSo: { ...prev.hoSo, ...res.data.hoSo } } : prev
      );
      setDossiers((prev) =>
        prev.map((d) => (d.id === res.data.hoSo.id ? res.data.hoSo : d))
      );
    } else {
      if (res.loi === 'het_phien') xuLyLoiApi(res);
      else hienToast('loi', res.thongBao);
    }
  };

  const thucHienXoaHoSo = async () => {
    if (!detailData) return;
    setDeletingDossier(true);
    const res = await xoaHoSoAdmin(detailData.hoSo.id);
    setDeletingDossier(false);
    if (res.ok) {
      const deletedId = detailData.hoSo.id;
      setDossiers((prev) => prev.filter((d) => d.id !== deletedId));
      dongChiTiet();
      hienToast('ok', 'Đã xóa hồ sơ khỏi kho và ghi nhật ký.');
    } else {
      if (res.loi === 'het_phien') xuLyLoiApi(res);
      else hienToast('loi', res.thongBao);
    }
  };

  const thucHienXoaQue = async (recordId: string) => {
    setDeletingQueId(recordId);
    const res = await xoaQueAdmin(recordId);
    setDeletingQueId(null);
    if (res.ok) {
      setConfirmDeleteQueId(null);
      setDetailData((prev) =>
        prev ? { ...prev, cacQue: prev.cacQue.filter((q) => q.id !== recordId) } : prev
      );
      hienToast('ok', 'Đã xóa quẻ khỏi kho và ghi nhật ký.');
    } else {
      if (res.loi === 'het_phien') xuLyLoiApi(res);
      else hienToast('loi', res.thongBao);
    }
  };

  const handleExportCSV = () => {
    if (dossiers.length === 0) {
      hienToast('loi', 'Chưa có danh sách hồ sơ để xuất CSV.');
      return;
    }
    const headers = ['ID', 'Họ tên', 'Quan hệ', 'Giới tính', 'Ngày sinh', 'Giờ sinh', 'Can Chi', 'Mã máy', 'Số quẻ'];
    const rows = dossiers.map((d) => [
      d.id,
      `"${(d.fullName || '').replace(/"/g, '""')}"`,
      `"${d.relation || 'Bản thân'}"`,
      d.gender === 'nu' ? 'Nữ' : 'Nam',
      d.birthDate || '',
      `"${d.birthHour || ''}"`,
      `"${d.canChiYear || ''}"`,
      d.deviceId || '',
      d.recordsCount || 0,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thien_co_cac_ho_so_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportBackup = () => {
    const jsonStr = exportFullBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thien_co_cac_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    hienToast('ok', 'Đã tải tệp sao lưu về máy.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const res = importFullBackupJSON(String(evt.target?.result || ''));
      hienToast(res.success ? 'ok' : 'loi', res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const uniqueDevices = useMemo(() => {
    const set = new Set<string>();
    for (const d of dossiers) {
      if (d.deviceId) set.add(d.deviceId);
    }
    return Array.from(set);
  }, [dossiers]);

  const filteredDossiers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return dossiers.filter((d) => {
      if (deviceFilter !== 'all' && (d.deviceId || '') !== deviceFilter) return false;
      if (relationFilter !== 'all') {
        const rel = d.relation || 'Bản thân';
        if (relationFilter === 'self' && rel !== 'Bản thân') return false;
        if (relationFilter === 'family' && !['Bố mẹ', 'Vợ chồng', 'Con cái'].includes(rel)) return false;
        if (relationFilter === 'friends' && !['Bạn bè', 'Người yêu'].includes(rel)) return false;
        if (relationFilter === 'work' && !['Đối tác', 'Khác'].includes(rel)) return false;
      }
      if (!q) return true;
      return (
        (d.fullName || '').toLowerCase().includes(q) ||
        (d.birthDate || '').toLowerCase().includes(q) ||
        (d.canChiYear || '').toLowerCase().includes(q) ||
        (d.deviceId || '').toLowerCase().includes(q)
      );
    });
  }, [dossiers, searchText, deviceFilter, relationFilter]);

  const expiresAt = getAdminSessionExpiresAt();
  const gioHetHan = expiresAt
    ? new Date(expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* ĐẦU TRANG QUẢN TRỊ CỐ ĐỊNH */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border-b border-amber-500/35 px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center text-lg shrink-0">
              👑
            </div>
            <div className="min-w-0">
              <h1 className="font-mystic font-bold text-amber-300 text-sm sm:text-base truncate">
                Quản Trị Thiên Cơ Các
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                {gioHetHan ? `Phiên an toàn đến ${gioHetHan}` : 'Chế độ quản trị viên'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => taiDuLieuTab(activeTab)}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-amber-300 transition active:scale-95"
              title="Tải lại dữ liệu"
              aria-label="Tải lại dữ liệu"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onPreviewAsGuest}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/50 text-indigo-200 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem thử như khách</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logoutUser();
                onLogout();
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Thoát</span>
            </button>
          </div>
        </div>
      </header>

      {/* THANH 4 TAB ĐIỀU HƯỚNG */}
      <nav className="sticky top-[61px] z-20 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-6 py-2">
        <div className="max-w-5xl mx-auto flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => {
              dongChiTiet();
              setActiveTab('dossiers');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'dossiers'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Hồ sơ ({dossiers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              dongChiTiet();
              setActiveTab('overview');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'overview'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Tổng quan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              dongChiTiet();
              setActiveTab('audit');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'audit'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Nhật ký</span>
          </button>

          <button
            type="button"
            onClick={() => {
              dongChiTiet();
              setActiveTab('backup');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
              activeTab === 'backup'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 border border-slate-800'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>Sao lưu</span>
          </button>
        </div>
      </nav>

      {/* THÔNG BÁO NHANH (TOAST) */}
      {toast && (
        <div
          className={`px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 border-b ${
            toast.loai === 'ok'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.loai === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{toast.noiDung}</span>
        </div>
      )}

      {/* NỘI DUNG CHÍNH */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-4">
        {/* CẢNH BÁO HẾT PHIÊN HOẶC CHƯA CẤU HÌNH FIREBASE SERVICE ACCOUNT */}
        {loiHeThong && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-950/35 border border-amber-400/50 space-y-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="font-bold text-amber-200 text-sm">
                  {loiHeThong.loai === 'het_phien'
                    ? 'Phiên quản trị đã hết hạn'
                    : loiHeThong.loai === 'chua_cau_hinh'
                    ? 'Máy chủ chưa gắn khóa Firebase Admin'
                    : 'Chưa tải được dữ liệu từ máy chủ'}
                </h2>
                <p className="text-xs text-slate-200 leading-relaxed">{loiHeThong.thongBao}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {loiHeThong.loai === 'het_phien' ? (
                <button
                  type="button"
                  onClick={onRequireRelogin}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs active:scale-95 transition"
                >
                  Đăng nhập lại Admin
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => taiDuLieuTab(activeTab)}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs active:scale-95 transition"
                >
                  Thử tải lại
                </button>
              )}
            </div>
          </div>
        )}

        {/* MÀN CHI TIẾT HỒ SƠ (KHI BẤM VÀO 1 HỒ SƠ) */}
        {selectedId ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={dongChiTiet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-200 active:scale-95 transition"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Quay lại danh sách hồ sơ</span>
            </button>

            {detailLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-amber-300">
                <RefreshCw className="w-7 h-7 animate-spin" />
                <span className="text-xs">Đang tải ảnh và toàn bộ quẻ của hồ sơ...</span>
              </div>
            ) : detailData ? (
              <div className="space-y-4">
                {/* THẺ THÔNG TIN CHÍNH + SỬA / XÓA */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-amber-500/35 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                          {detailData.hoSo.relation || 'Bản thân'}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                          {detailData.hoSo.gender === 'nu' ? 'Nữ' : 'Nam'}
                        </span>
                        {detailData.hoSo.canChiYear && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200">
                            {detailData.hoSo.canChiYear}
                          </span>
                        )}
                      </div>
                      <h2 className="font-mystic text-lg sm:text-xl font-bold text-amber-200">
                        {detailData.hoSo.fullName}
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Ngày sinh: <strong className="text-slate-200">{detailData.hoSo.birthDate || 'Chưa có'}</strong>
                        {' • '}Giờ sinh: <strong className="text-slate-200">{detailData.hoSo.birthHour || 'Chưa rõ'}</strong>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                        Mã máy: {detailData.hoSo.deviceId || '—'} • Cập nhật: {dinhDangThoiGian(detailData.hoSo.capNhatLuc)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing((v) => !v);
                          setConfirmDeleteDossier(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{editing ? 'Đóng sửa' : 'Sửa hồ sơ'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteDossier((v) => !v);
                          setEditing(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>

                  {/* KHUNG XÁC NHẬN XÓA LẦN 2 */}
                  {confirmDeleteDossier && (
                    <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/60 space-y-2.5">
                      <p className="text-xs text-rose-200 leading-relaxed">
                        ⚠️ <strong>Xác nhận lần 2:</strong> Anh chắc chắn muốn xóa vĩnh viễn hồ sơ của{' '}
                        <strong>{detailData.hoSo.fullName}</strong> khỏi kho Cloud không? (Các quẻ bên dưới vẫn giữ nếu anh không xóa riêng.)
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={thucHienXoaHoSo}
                          disabled={deletingDossier}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs active:scale-95 transition"
                        >
                          {deletingDossier ? 'Đang xóa...' : 'Xác nhận xóa vĩnh viễn'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDossier(false)}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}

                  {/* FORM SỬA HỒ SƠ */}
                  {editing && (
                    <form onSubmit={luuSuaHoSo} className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-400/40 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Họ và tên</label>
                          <input
                            type="text"
                            value={editForm.fullName || ''}
                            onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Quan hệ</label>
                          <select
                            value={editForm.relation || 'Bản thân'}
                            onChange={(e) => setEditForm({ ...editForm, relation: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                          >
                            {QUAN_HE_OPTIONS.map((q) => (
                              <option key={q} value={q}>{q}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Giới tính</label>
                          <select
                            value={editForm.gender || 'nam'}
                            onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as 'nam' | 'nu' })}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                          >
                            <option value="nam">Nam</option>
                            <option value="nu">Nữ</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Ngày sinh (YYYY-MM-DD)</label>
                          <input
                            type="date"
                            value={editForm.birthDate || ''}
                            onChange={(e) => setEditForm({ ...editForm, birthDate: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Giờ sinh</label>
                          <select
                            value={editForm.birthHour || ''}
                            onChange={(e) => setEditForm({ ...editForm, birthHour: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                          >
                            <option value="">Chưa rõ giờ sinh</option>
                            {GIO_SINH_OPTIONS.filter(Boolean).map((g) => (
                              <option key={g} value={g}>{g}</option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">Ghi chú của Admin</label>
                          <textarea
                            rows={2}
                            value={editForm.notes || ''}
                            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                            placeholder="Ghi chú thêm cho hồ sơ này..."
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 active:scale-95 transition"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  )}

                  {detailData.hoSo.notes && !editing && (
                    <p className="text-xs text-amber-100/90 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                      <strong className="text-amber-300">Ghi chú:</strong> {detailData.hoSo.notes}
                    </p>
                  )}

                  {/* 3 ẢNH TƯỚNG PHÁP */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Tướng mặt', img: detailData.hoSo.faceImage, icon: Camera },
                      { label: 'Chỉ tay', img: detailData.hoSo.palmImage, icon: Hand },
                      { label: 'Toàn thân', img: detailData.hoSo.bodyImage, icon: Activity },
                    ].map(({ label, img, icon: Icon }) => (
                      <div
                        key={label}
                        className="rounded-xl bg-slate-950 border border-slate-800 p-2 flex flex-col items-center gap-1.5"
                      >
                        <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                          <Icon className="w-3 h-3 text-amber-400" />
                          {label}
                        </span>
                        {img ? (
                          <button
                            type="button"
                            onClick={() => setZoomImage({ url: img, title: `${label} — ${detailData.hoSo.fullName}` })}
                            className="w-full aspect-square rounded-lg overflow-hidden border border-amber-400/50 bg-slate-900"
                          >
                            <img src={img} alt={label} className="w-full h-full object-cover" />
                          </button>
                        ) : (
                          <div className="w-full aspect-square rounded-lg border border-dashed border-slate-800 flex items-center justify-center text-[11px] text-slate-500">
                            Chưa có
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* DANH SÁCH QUẺ CỦA HỒ SƠ NÀY */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                  <h3 className="font-bold text-amber-300 text-sm">
                    Các quẻ & bài xem đã lưu ({detailData.cacQue.length})
                  </h3>

                  {detailData.cacQue.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">Hồ sơ này chưa có quẻ nào lưu trên Cloud.</p>
                  ) : (
                    <div className="space-y-3">
                      {detailData.cacQue.map((q) => {
                        const cacMuc = tachMucNoiDungSo(q.fullContent);
                        return (
                          <div
                            key={q.id}
                            className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-700/60">
                                    {tenLoaiHoSoTiengViet(q.type)}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    {q.date || dinhDangThoiGian(q.taoLuc)}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm font-bold text-amber-200 mt-1">{q.title}</p>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteQueId(confirmDeleteQueId === q.id ? null : q.id)
                                }
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/50 transition shrink-0"
                                title="Xóa quẻ này"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            {confirmDeleteQueId === q.id && (
                              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/50 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11.5px] text-rose-200">Xác nhận lần 2: Xóa vĩnh viễn quẻ này?</span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => thucHienXoaQue(q.id)}
                                    disabled={deletingQueId === q.id}
                                    className="px-3 py-1 rounded-lg bg-rose-500 text-white font-bold text-[11px]"
                                  >
                                    {deletingQueId === q.id ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteQueId(null)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px]"
                                  >
                                    Hủy
                                  </button>
                                </div>
                              </div>
                            )}

                            {q.summary && (
                              <p className="text-xs text-purple-200/90">{locChuHanKhoiVanBan(q.summary)}</p>
                            )}

                            {cacMuc ? (
                              <div className="text-xs text-slate-300 bg-slate-900/70 p-3 rounded-xl border border-slate-800/80 max-h-48 overflow-y-auto space-y-2">
                                {cacMuc.map((m, i) => (
                                  <div key={i}>
                                    <p className="text-[11px] font-bold text-amber-300">{m.tieuDe}</p>
                                    <p className="whitespace-pre-line">{m.noiDung}</p>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-xs text-slate-300 bg-slate-900/70 p-3 rounded-xl border border-slate-800/80 max-h-48 overflow-y-auto whitespace-pre-line leading-relaxed">
                                {locChuHanKhoiVanBan(q.fullContent)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <>
            {/* TAB 1: DANH SÁCH HỒ SƠ */}
            {activeTab === 'dossiers' && !loiHeThong && (
              <div className="space-y-3">
                {/* Thanh tìm kiếm & lọc */}
                <div className="p-3 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Tìm theo tên, ngày sinh, Can Chi, mã máy..."
                        className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
                      />
                    </div>

                    <select
                      value={deviceFilter}
                      onChange={(e) => setDeviceFilter(e.target.value)}
                      className="bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none"
                    >
                      <option value="all">Tất cả máy ({uniqueDevices.length})</option>
                      {uniqueDevices.map((dev) => (
                        <option key={dev} value={dev}>Máy: {dev}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                    {[
                      { id: 'all', label: `Tất cả (${dossiers.length})` },
                      { id: 'self', label: 'Bản thân' },
                      { id: 'family', label: 'Gia đình' },
                      { id: 'friends', label: 'Bạn bè / Người yêu' },
                      { id: 'work', label: 'Đối tác / Khác' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRelationFilter(f.id)}
                        className={`px-3 py-1 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition ${
                          relationFilter === f.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-950 text-slate-400 border border-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loading ? (
                  <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-amber-300">
                    <RefreshCw className="w-6 h-6 animate-spin" />
                    <span className="text-xs">Đang tải danh sách hồ sơ từ Cloud...</span>
                  </div>
                ) : filteredDossiers.length === 0 ? (
                  <div className="py-14 text-center text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800">
                    <Users className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                    <p className="text-sm font-semibold">Không có hồ sơ nào khớp bộ lọc.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredDossiers.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => moChiTietHoSo(d.id)}
                        className="text-left p-4 rounded-2xl bg-slate-900/85 hover:bg-slate-900 border border-slate-800 hover:border-amber-400/60 transition active:scale-[0.99] space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-amber-200 text-sm truncate">{d.fullName}</p>
                            <p className="text-[11.5px] text-slate-300 mt-0.5">
                              {d.gender === 'nu' ? 'Nữ' : 'Nam'} • {d.birthDate || 'Chưa có ngày sinh'}
                              {d.canChiYear ? ` • ${d.canChiYear}` : ''}
                            </p>
                          </div>
                          <span className="shrink-0 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                            {d.relation || 'Bản thân'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-md ${d.hasFace ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                              Mặt {d.hasFace ? '✓' : '—'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md ${d.hasPalm ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                              Tay {d.hasPalm ? '✓' : '—'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md ${d.hasBody ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                              Thân {d.hasBody ? '✓' : '—'}
                            </span>
                          </div>
                          <span className="text-amber-300 font-semibold">Xem chi tiết →</span>
                        </div>

                        <p className="text-[10.5px] text-slate-500 font-mono truncate">
                          Máy: {d.deviceId || '—'} • {d.recordsCount || 0} quẻ
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: TỔNG QUAN */}
            {activeTab === 'overview' && !loiHeThong && (
              loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-amber-300">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <span className="text-xs">Đang tổng hợp số liệu 7 ngày...</span>
                </div>
              ) : tongQuan ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { label: 'Tổng hồ sơ', value: tongQuan.tongHoSo, color: 'text-amber-300' },
                      { label: 'Tổng lượt xem', value: tongQuan.tongQue, color: 'text-emerald-300' },
                      { label: 'Số thiết bị', value: tongQuan.soMay, color: 'text-sky-300' },
                      { label: 'Tài khoản', value: tongQuan.soNguoiDung, color: 'text-purple-300' },
                    ].map((s) => (
                      <div key={s.label} className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800">
                        <p className="text-[11px] text-slate-400">{s.label}</p>
                        <p className={`text-2xl font-black mt-1 ${s.color}`}>{s.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Biểu đồ 7 ngày gần nhất */}
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                    <h3 className="font-bold text-amber-300 text-sm">Hoạt động 7 ngày gần nhất</h3>
                    <div className="space-y-2">
                      {tongQuan.thongKe7Ngay.map((ng) => {
                        const maxVal = Math.max(1, ...tongQuan.thongKe7Ngay.map((x) => x.soQue + x.soHoSoCapNhat));
                        const pct = Math.round(((ng.soQue + ng.soHoSoCapNhat) / maxVal) * 100);
                        return (
                          <div key={ng.ngay} className="space-y-1">
                            <div className="flex justify-between text-[11.5px]">
                              <span className="text-slate-300 font-mono">{ng.ngay}</span>
                              <span className="text-slate-400">
                                {ng.soQue} quẻ • {ng.soHoSoCapNhat} hồ sơ cập nhật
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                                style={{ width: `${Math.max(pct, ng.soQue + ng.soHoSoCapNhat > 0 ? 6 : 0)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quẻ theo từng môn */}
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                    <h3 className="font-bold text-amber-300 text-sm">Phân bố theo môn xem</h3>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(tongQuan.queTheoLoai).map(([loai, dem]) => (
                        <span
                          key={loai}
                          className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
                        >
                          {tenLoaiHoSoTiengViet(loai)}: <strong className="text-amber-300">{dem}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null
            )}

            {/* TAB 3: NHẬT KÝ THAO TÁC */}
            {activeTab === 'audit' && !loiHeThong && (
              loading ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2.5 text-amber-300">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <span className="text-xs">Đang tải nhật ký quản trị...</span>
                </div>
              ) : nhatKy.length === 0 ? (
                <div className="py-14 text-center text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800">
                  <ClipboardList className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                  <p className="text-sm font-semibold">Chưa có thao tác sửa hoặc xóa nào được ghi lại.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {nhatKy.map((nk) => (
                    <div
                      key={nk.id}
                      className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            nk.hanhDong === 'sua_ho_so'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {tenHanhDong(nk.hanhDong)}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {dinhDangThoiGian(nk.thoiGian)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200">
                        Đối tượng: <strong className="text-amber-200">{nk.tenHoSo || nk.doiTuongId}</strong>
                      </p>
                      {nk.thayDoi && (
                        <div className="text-[11px] text-slate-400 bg-slate-950/70 rounded-xl p-2 space-y-0.5">
                          {Object.entries(nk.thayDoi).map(([k, v]) => (
                            <p key={k}>
                              • <span className="text-slate-300">{k}</span>: {String(v?.truoc ?? '—')} →{' '}
                              <span className="text-amber-200">{String(v?.sau ?? '—')}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            )}

            {/* TAB 4: SAO LƯU & XUẤT DỮ LIỆU */}
            {activeTab === 'backup' && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
                <h3 className="font-bold text-amber-300 text-sm">Xuất dữ liệu & Sao lưu</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Anh có thể xuất danh sách hồ sơ trên Cloud ra tệp bảng tính CSV, hoặc tải / mở lại bản sao lưu JSON trên máy này.
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Xuất CSV danh sách hồ sơ ({dossiers.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Download className="w-4 h-4 text-amber-400" />
                    <span>Tải bản sao JSON trên máy</span>
                  </button>

                  <label className="px-4 py-2.5 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/40 text-purple-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 transition">
                    <Upload className="w-4 h-4" />
                    <span>Khôi phục tệp JSON</span>
                    <input type="file" accept=".json" className="hidden" onChange={handleImportBackup} />
                  </label>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* PHÓNG TO ẢNH */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-slate-900 border border-amber-400/60 rounded-2xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300">{zoomImage.title}</span>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={zoomImage.url} alt={zoomImage.title} className="w-full max-h-[75vh] object-contain rounded-xl bg-slate-950" />
          </div>
        </div>
      )}
    </div>
  );
};
