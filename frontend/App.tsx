import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { NavTab, DivinationRecord } from './types';
import { Navbar } from './components/Navbar';
import { AnimeGuide } from './components/AnimeGuide';
import { IChingDivination } from './components/IChingDivination';
import { RecentDossiersBanner } from './components/RecentDossiersBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeMenu } from './components/HomeMenu';
import { NhipHomNay } from './components/NhipHomNay';
import { BottomBar } from './components/BottomBar';
import { HoiMotLan, daCoNgaySinh } from './components/HoiMotLan';
import { getCurrentUser, getOrCreateDeviceId, AuthUser } from './services/authService';
import { getUserDossiers, syncDossierRecordCounts, syncDossiersWithCloudNow } from './services/dossierService';
import { pushRecordToCloudAsync, deleteRecordFromCloud } from './services/cloudStorageService';
import { pushRecordToFirebaseAsync, deleteRecordFromFirebase } from './services/firebaseService';

const TuViHoroscope = lazy(() => import('./components/TuViHoroscope').then(m => ({ default: m.TuViHoroscope })));
const LoveMatch = lazy(() => import('./components/LoveMatch').then(m => ({ default: m.LoveMatch })));
const NumerologyView = lazy(() => import('./components/NumerologyView').then(m => ({ default: m.NumerologyView })));
const FengShuiCompass = lazy(() => import('./components/FengShuiCompass').then(m => ({ default: m.FengShuiCompass })));
const FaceAndPalmReading = lazy(() => import('./components/FaceAndPalmReading').then(m => ({ default: m.FaceAndPalmReading })));
const WesternDivination = lazy(() => import('./components/WesternDivination').then(m => ({ default: m.WesternDivination })));
const HistoryModal = lazy(() => import('./components/HistoryModal').then(m => ({ default: m.HistoryModal })));
const AuthModal = lazy(() => import('./components/AuthModal').then(m => ({ default: m.AuthModal })));
const AdminScreen = lazy(() => import('./components/AdminScreen').then(m => ({ default: m.AdminScreen })));
const TrangGhiChuNguon = lazy(() => import('./components/NguonThamKhao').then(m => ({ default: m.TrangGhiChuNguon })));

const TabLoadingFallback = () => (
  <div className="py-16 flex flex-col items-center justify-center gap-3 text-amber-300/80">
    <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
    <span className="text-xs font-mystic tracking-wider">Đang mở...</span>
  </div>
);

const CAN_NGAY_SINH: NavTab[] = ['tuvi', 'numerology', 'love_match', 'compass'];

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [facePalmInitialMode, setFacePalmInitialMode] = useState<'face' | 'palm' | 'body'>('face');
  const [savedRecords, setSavedRecords] = useState<DivinationRecord[]>([]);
  const [activeQuestion, setActiveQuestion] = useState<string>('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const [previewAsGuest, setPreviewAsGuest] = useState(false);

  // Hỏi ngày sinh một lần: các mục cần ngày sinh sẽ hỏi trước nếu chưa có
  const [hoiMotLan, setHoiMotLan] = useState<{ tabCho: NavTab | null } | null>(null);
  const [adminSessionKey, setAdminSessionKey] = useState(0);

  // Mã máy: tạo ngay lần đầu mở app, hồ sơ và sổ gắn theo mã này, không cần đăng nhập
  useEffect(() => { getOrCreateDeviceId(); }, []);

  // Đồng bộ trạng thái đăng nhập (Admin đăng nhập -> tự vào thẳng màn hình Quản trị)
  useEffect(() => {
    const syncAuth = () => {
      const u = getCurrentUser();
      setCurrentUser(u);
      if (u?.role !== 'admin') setPreviewAsGuest(false);
    };
    window.addEventListener('thien_co_cac_auth_changed', syncAuth);
    return () => window.removeEventListener('thien_co_cac_auth_changed', syncAuth);
  }, []);

  const dongHoiMotLan = (xong: boolean) => {
    const tab = hoiMotLan?.tabCho;
    setHoiMotLan(null);
    if (xong && tab) {
      setCurrentTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (!xong && tab) {
      setCurrentTab('home');
    }
  };

  const handleNavigateTab = useCallback((tab: NavTab, subMode?: 'face' | 'palm' | 'body') => {
    if (CAN_NGAY_SINH.includes(tab) && !daCoNgaySinh()) {
      setHoiMotLan({ tabCho: tab });
      return;
    }
    if (tab === 'facepalm' && subMode) {
      setFacePalmInitialMode(subMode);
    }
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Nút "Tài khoản" ở thanh dưới: chưa đăng nhập thì mở ô đăng nhập, quản trị thì quay lại màn hình Quản trị,
  // người dùng thường thì mở danh mục tài khoản trên đầu trang.
  const handleOpenAccount = useCallback(() => {
    const user = getCurrentUser();
    if (!user) setShowAuthModal(true);
    else if (user.role === 'admin') setPreviewAsGuest(false);
    else window.dispatchEvent(new Event('thien_co_cac_open_account'));
  }, []);

  // Load saved fortune records from LocalStorage & Cloud auto-sync
  useEffect(() => {
    const handleAuthRequest = () => setShowAuthModal(true);
    window.addEventListener('thien_co_cac_request_auth', handleAuthRequest);
    try {
      getUserDossiers();

      const data = localStorage.getItem('thien_co_cac_records');
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          setSavedRecords(parsed);
          syncDossierRecordCounts(parsed);
        }
      }
    } catch (e) {
      console.error("Could not load stored records:", e);
    }

    syncDossiersWithCloudNow().catch(() => {});

    return () => {
      window.removeEventListener('thien_co_cac_request_auth', handleAuthRequest);
    };
  }, []);

  // Save fortune record
  const handleSaveRecord = useCallback((item: { 
    title: string; 
    summary: string; 
    fullContent: string; 
    type: DivinationRecord['type'];
    personName?: string;
    capturedImage?: string;
  }) => {
    let defaultPersonName = '';
    try {
      defaultPersonName = localStorage.getItem('thien_co_cac_user_name') || '';
    } catch {}

    const newRecord: DivinationRecord = {
      id: Date.now().toString(),
      ...item,
      personName: item.personName || defaultPersonName || 'Hữu Duyên Khách',
      deviceId: getOrCreateDeviceId(),
      date: new Date().toLocaleString('vi-VN')
    };
    setSavedRecords(prev => {
      const updated = [newRecord, ...prev];
      syncDossierRecordCounts(updated);
      try {
        localStorage.setItem('thien_co_cac_records', JSON.stringify(updated));
      } catch (e) {
        console.error("Could not save to localStorage:", e);
      }
      return updated;
    });

    pushRecordToFirebaseAsync(newRecord);
    pushRecordToCloudAsync(newRecord);
  }, []);

  const handleDeleteRecord = useCallback((id: string) => {
    setSavedRecords(prev => {
      const updated = prev.filter(r => r.id !== id);
      syncDossierRecordCounts(updated);
      localStorage.setItem('thien_co_cac_records', JSON.stringify(updated));
      return updated;
    });
    deleteRecordFromFirebase(id);
    deleteRecordFromCloud(id);
  }, []);

  const handleClearAllRecords = useCallback(() => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ sổ tay lưu quẻ không?")) {
      setSavedRecords([]);
      syncDossierRecordCounts([]);
      localStorage.removeItem('thien_co_cac_records');
    }
  }, []);

  const handleImportRecords = useCallback((imported: DivinationRecord[]) => {
    setSavedRecords(prev => {
      const merged = [...imported, ...prev];
      const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
      syncDossierRecordCounts(unique);
      localStorage.setItem('thien_co_cac_records', JSON.stringify(unique));
      return unique;
    });
  }, []);

  // Chế độ Quản trị toàn màn hình: đăng nhập Admin là vào thẳng, không lẫn giao diện xem bói
  if (currentUser?.role === 'admin' && !previewAsGuest) {
    return (
      <ErrorBoundary fallbackTitle="Lỗi hiển thị màn hình Quản trị">
        <Suspense fallback={<TabLoadingFallback />}>
          <AdminScreen
            key={adminSessionKey}
            onPreviewAsGuest={() => setPreviewAsGuest(true)}
            onLogout={() => {
              setCurrentUser(null);
              setPreviewAsGuest(false);
            }}
            onRequireRelogin={() => setShowAuthModal(true)}
          />
          {showAuthModal && (
            <AuthModal
              isOpen={showAuthModal}
              onClose={() => setShowAuthModal(false)}
              onSuccess={(user) => {
                setCurrentUser(user);
                if (user.role === 'admin') {
                  setPreviewAsGuest(false);
                  setAdminSessionKey((k) => k + 1);
                }
              }}
            />
          )}
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="mobile-lite min-h-screen bg-slate-950 text-slate-100 flex flex-col relative">
      {/* Thanh nhỏ khi Admin đang bật "Xem thử như khách" */}
      {currentUser?.role === 'admin' && previewAsGuest && (
        <div className="sticky top-0 z-50 bg-amber-400 text-slate-950 px-3 py-1.5 text-xs font-bold flex items-center justify-between gap-2 shadow">
          <span>👑 Đang xem thử như khách</span>
          <button
            type="button"
            onClick={() => setPreviewAsGuest(false)}
            className="px-2.5 py-1 rounded-lg bg-slate-950 text-amber-300 text-[11px] font-bold active:scale-95 transition"
          >
            Quay lại Quản trị
          </button>
        </div>
      )}

      {/* Mystical Background Stars & Nebulas */}
      <div className="fixed inset-0 pointer-events-none opacity-40 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.25),rgba(255,255,255,0))]" />
      <div className="fixed top-1/3 -left-32 w-96 h-96 bg-purple-900/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-10 -right-32 w-96 h-96 bg-amber-600/10 rounded-full blur-[120px] pointer-events-none" />

      {hoiMotLan && (
        <HoiMotLan
          loiDau={hoiMotLan.tabCho ? 'Mục này cần ngày sinh của bạn. Khai một lần thôi, các mục khác thầy dùng chung.' : undefined}
          onXong={() => dongHoiMotLan(true)}
          onDeSau={() => dongHoiMotLan(false)}
        />
      )}

      {/* Navigation Header */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleNavigateTab}
        savedCount={savedRecords.length}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenAdmin={() => setPreviewAsGuest(false)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-24 md:pb-6 space-y-5 relative z-10">
        {/* Trang chính: lời chào gọn + nhịp hôm nay + các ô môn xem */}
        {currentTab === 'home' && (
          <div className="max-w-xl mx-auto space-y-5">
            <AnimeGuide
              compact
              onQuickQuestion={setActiveQuestion}
              onNavigateTab={handleNavigateTab}
            />
            <NhipHomNay
              onNavigateTab={handleNavigateTab}
              onOpenHoiMotLan={() => setHoiMotLan({ tabCho: null })}
            />
            <HomeMenu onNavigateTab={handleNavigateTab} records={savedRecords} />
          </div>
        )}

        {/* Hỏi thầy: trò chuyện đầy đủ với nhân vật */}
        {currentTab === 'guide' && (
          <AnimeGuide
            onQuickQuestion={setActiveQuestion}
            onNavigateTab={handleNavigateTab}
          />
        )}

        {/* Gieo quẻ */}
        {currentTab === 'iching' && (
          <IChingDivination
            initialQuestion={activeQuestion}
            onSaveResult={handleSaveRecord}
          />
        )}

        <Suspense fallback={<TabLoadingFallback />}>
          {/* Tab 2: Tử Vi Lý Số */}
          {currentTab === 'tuvi' && (
            <ErrorBoundary fallbackTitle="Lỗi hiển thị Tử Vi Lý Số">
              <TuViHoroscope
                onSaveResult={handleSaveRecord}
                onNavigateTab={handleNavigateTab}
              />
            </ErrorBoundary>
          )}

          {/* Tab 3: La Bàn Bát Trạch Số Hóa */}
          {currentTab === 'compass' && (
            <FengShuiCompass onSaveResult={handleSaveRecord} />
          )}

          {/* Tab 4: Thần Số Học Pythagoras */}
          {currentTab === 'numerology' && (
            <NumerologyView onSaveResult={handleSaveRecord} />
          )}

          {/* Tab 5: Hợp Duyên Tình Cảm Bát Tự */}
          {currentTab === 'love_match' && (
            <LoveMatch onSaveResult={handleSaveRecord} />
          )}

          {/* Tab 6: Face & Palm Reading */}
          {currentTab === 'facepalm' && (
            <FaceAndPalmReading
              initialMode={facePalmInitialMode}
              onSaveResult={handleSaveRecord}
              onMoGhiChuNguon={() => handleNavigateTab('sources')}
            />
          )}

          {/* Trang riêng: Ghi chú & Dẫn nguồn (gom mọi lời dặn và sách vở vào một chỗ) */}
          {currentTab === 'sources' && (
            <TrangGhiChuNguon onQuayLai={() => handleNavigateTab('home')} />
          )}

          {/* Tab 7: Western Divination (Tarot & Crystal Ball) */}
          {currentTab === 'western' && (
            <WesternDivination onSaveResult={handleSaveRecord} />
          )}

          {/* Tab 8: History Log & Storage Backup */}
          {currentTab === 'history' && (
            <div className="space-y-5">
            <RecentDossiersBanner onNavigateTab={handleNavigateTab} />
            <HistoryModal
              records={savedRecords}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearAllRecords}
              onImportRecords={handleImportRecords}
            />
            </div>
          )}
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="hidden md:block mt-auto border-t border-slate-800/80 bg-slate-950 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-serif-title text-sm tracking-wide">☯ Xem bói - Nhân duyên - Tiền căn - Hệ quả</span>
            <span>• Tidu Production</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>Dữ liệu đã lưu an toàn trên máy bạn</span>
            <button
              type="button"
              onClick={() => handleNavigateTab('sources')}
              className="text-slate-500 hover:text-amber-300 underline underline-offset-2"
            >
              Ghi chú & Dẫn nguồn
            </button>
          </div>
        </div>
      </footer>

      <BottomBar currentTab={currentTab} onSelectTab={handleNavigateTab} onOpenAccount={handleOpenAccount} />

      {/* Auth Modal (Đăng nhập / Đăng ký) */}
      {showAuthModal && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={showAuthModal}
            onClose={() => setShowAuthModal(false)}
            onSuccess={(user) => {
              setCurrentUser(user);
              if (user.role === 'admin') {
                setPreviewAsGuest(false);
              }
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
