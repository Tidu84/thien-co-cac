// frontend/services/authService.ts
import { pushProfileToFirebaseAsync } from './firebaseService';
import { goiMayChuJson } from './mayChuService';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phone?: string;
  role: 'admin' | 'user';
  createdAt: string;
  avatar?: string;
}

export interface AdminNotification {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  email: string;
  phone?: string;
  timestamp: string;
  status: 'sent' | 'pending';
}

const USERS_STORAGE_KEY = 'thien_co_cac_registered_users';
const CURRENT_USER_KEY = 'thien_co_cac_current_user';
const NOTIFICATIONS_KEY = 'thien_co_cac_admin_notifications';
const DEVICE_ID_KEY = 'thien_co_cac_device_id';

/**
 * Mã máy: tạo một lần khi mở app lần đầu, cất trên máy người dùng, không cần đăng nhập.
 * Dạng dễ đọc TCC-XXXX-XXXX (bỏ các chữ dễ nhầm 0/O, 1/I/L). Máy đã có mã cũ thì giữ nguyên
 * để hồ sơ và sổ cũ vẫn khớp.
 */
const BANG_CHU_MA_MAY = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function taoMaMayMoi(): string {
  const so = new Uint8Array(8);
  try {
    crypto.getRandomValues(so);
  } catch {
    for (let i = 0; i < so.length; i++) so[i] = Math.floor(Math.random() * 256);
  }
  const chu = Array.from(so, b => BANG_CHU_MA_MAY[b % BANG_CHU_MA_MAY.length]).join('');
  return `TCC-${chu.slice(0, 4)}-${chu.slice(4)}`;
}

let maMayTam: string | null = null;

export function getOrCreateDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = taoMaMayMoi();
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    // Trình duyệt chặn lưu trữ (chế độ ẩn danh...): dùng tạm một mã cho lần mở này.
    if (!maMayTam) maMayTam = taoMaMayMoi();
    return maMayTam;
  }
}

export function getDeviceId(): string {
  return getOrCreateDeviceId();
}

// Tài khoản quản trị: chỉ có tên đăng nhập ở đây. Mật khẩu KHÔNG nằm trong app,
// máy chủ kiểm qua /api/quan-tri (biến ADMIN_PASSWORD đặt trên Vercel / backend/.env).
const ADMIN_EMAIL = 'tidu888@gmail.com'; // chỉ dùng để nhận thư báo có người đăng ký
const ADMIN_USERNAMES = ['tidu', 'admin'];

async function kiemQuanTriOMayChu(matKhau: string): Promise<'dung' | 'sai' | 'loi'> {
  try {
    const res = await goiMayChuJson<{ ok?: boolean; token?: string; expiresAt?: number }>(
      '/api/quan-tri', { matKhau }, { timeoutMs: 20000 }
    );
    if (res.ok) {
      if (res.data?.token && typeof res.data.expiresAt === 'number') {
        luuAdminSessionToken(res.data.token, res.data.expiresAt);
      } else {
        clearAdminSessionToken();
      }
      return 'dung';
    }
    if (res.status === 401) return 'sai';
    return 'loi';
  } catch {
    return 'loi';
  }
}

// ---------- Vé phiên Quản trị (máy chủ cấp khi đăng nhập đúng, hạn 2 giờ) ----------

const ADMIN_SESSION_KEY = 'thien_co_cac_admin_phien_v1';

interface PhienAdmin {
  token: string;
  expiresAt: number;
}

function docPhienAdmin(): PhienAdmin | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return p && typeof p.token === 'string' && typeof p.expiresAt === 'number' ? p : null;
  } catch {
    return null;
  }
}

/** Cất vé phiên vừa được máy chủ cấp */
export function luuAdminSessionToken(token: string, expiresAt: number): void {
  try {
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ token, expiresAt }));
  } catch {}
}

/** Xóa vé phiên (khi đăng xuất, hết hạn hoặc máy chủ báo vé không còn dùng được) */
export function clearAdminSessionToken(): void {
  try {
    localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {}
}

/** Lấy vé phiên còn hạn; hết hạn thì tự xóa và trả null */
export function getAdminSessionToken(now: number = Date.now()): string | null {
  const p = docPhienAdmin();
  if (!p) return null;
  if (p.expiresAt <= now + 5000) {
    clearAdminSessionToken();
    return null;
  }
  return p.token;
}

/** Mốc hết hạn của vé (mili giây), không có vé thì null */
export function getAdminSessionExpiresAt(now: number = Date.now()): number | null {
  return getAdminSessionToken(now) ? docPhienAdmin()?.expiresAt ?? null : null;
}

// Mật khẩu người dùng: băm PBKDF2 (WebCrypto) có muối, không lưu dạng đọc ngược được.
const SO_VONG_BAM = 150000;
const sangB64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)));
const tuB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function bamMatKhau(matKhau: string, muoi: Uint8Array, soVong: number): Promise<string> {
  const khoa = await crypto.subtle.importKey('raw', new TextEncoder().encode(matKhau), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: muoi as BufferSource, iterations: soVong }, khoa, 256);
  return sangB64(bits);
}

export async function taoBanBamMatKhau(matKhau: string): Promise<string> {
  const muoi = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${SO_VONG_BAM}$${sangB64(muoi)}$${await bamMatKhau(matKhau, muoi, SO_VONG_BAM)}`;
}

/** Đúng hay sai. Bản lưu kiểu cũ (base64) vẫn nhận; đúng thì báo cần đổi sang bản băm. */
export async function kiemMatKhau(matKhau: string, banLuu: string | null): Promise<{ dung: boolean; canDoi: boolean }> {
  if (!banLuu) return { dung: false, canDoi: false };
  if (banLuu.startsWith('pbkdf2$')) {
    const [, vong, muoi, bam] = banLuu.split('$');
    const tinh = await bamMatKhau(matKhau, tuB64(muoi), Number(vong));
    let khac = tinh.length ^ bam.length;
    for (let i = 0; i < Math.min(tinh.length, bam.length); i++) khac |= tinh.charCodeAt(i) ^ bam.charCodeAt(i);
    return { dung: khac === 0, canDoi: false };
  }
  try {
    return { dung: atob(banLuu) === matKhau, canDoi: true };
  } catch {
    return { dung: false, canDoi: false };
  }
}

export function isReservedAdminUsername(username: string): boolean {
  const u = (username || '').trim().toLowerCase();
  return ADMIN_USERNAMES.includes(u) || u === 'quantri' || u === 'administrator';
}

/**
 * Lấy danh sách toàn bộ người dùng đã đăng ký
 */
export function getRegisteredUsers(): AuthUser[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Error reading users:", e);
    return [];
  }
}

/**
 * Lưu danh sách người dùng
 */
function saveUsers(users: AuthUser[]): void {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (e) {
    console.error("Error saving users:", e);
  }
}

/**
 * Lấy người dùng đang đăng nhập
 */
export function getCurrentUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

/**
 * Lưu phiên đăng nhập hiện tại
 */
export function setCurrentUser(user: AuthUser | null): void {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('thien_co_cac_auth_changed', { detail: user }));
  }
}

/**
 * Lấy danh sách lịch sử thông báo đã gửi về mail Admin
 */
export function getAdminNotifications(): AdminNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

/**
 * Gửi email thông báo tự động về tidu888@gmail.com khi có thành viên mới đăng ký
 */
async function sendEmailNotificationToAdmin(newUser: AuthUser): Promise<void> {
  const notification: AdminNotification = {
    id: 'notif-' + Date.now(),
    userId: newUser.id,
    username: newUser.username,
    fullName: newUser.fullName,
    email: newUser.email,
    phone: newUser.phone,
    timestamp: new Date().toLocaleString('vi-VN'),
    status: 'pending'
  };

  // Lưu trước vào nhật ký quản trị
  const currentNotifs = getAdminNotifications();
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([notification, ...currentNotifs]));

  try {
    // Gửi email thực sự qua dịch vụ FormSubmit AJAX tới tidu888@gmail.com
    const response = await fetch(`https://formsubmit.co/ajax/${ADMIN_EMAIL}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        _subject: `🎉 [Tidu Production] Có người dùng mới đăng ký: ${newUser.fullName} (${newUser.username})`,
        _template: 'table',
        _captcha: 'false',
        'Họ và tên': newUser.fullName,
        'Tên đăng nhập': newUser.username,
        'Email thành viên': newUser.email,
        'Số điện thoại': newUser.phone || 'Chưa cung cấp',
        'Thời gian đăng ký': notification.timestamp,
        'Ứng dụng': 'Xem bói - nhân duyên - tiền căn - hệ quả (Thiên Cơ Các)',
        'Ghi chú': 'Thông báo tự động từ hệ sinh thái Tidu Production'
      })
    });

    if (response.ok) {
      notification.status = 'sent';
      const updated = getAdminNotifications().map(n => n.id === notification.id ? { ...n, status: 'sent' as const } : n);
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
      console.log(`[AuthService] Đã gửi thông báo đăng ký tới ${ADMIN_EMAIL} thành công!`);
    }
  } catch (error) {
    console.warn("[AuthService] Gửi email ngầm tới FormSubmit: (Dữ liệu đã được lưu an toàn trong hàng đợi Admin)", error);
  }
}

/**
 * Đăng ký tài khoản người dùng mới
 */
export async function registerUser(params: {
  username: string;
  password: string;
  fullName: string;
  email: string;
  phone?: string;
}): Promise<{ success: boolean; message: string; user?: AuthUser }> {
  const usernameClean = params.username.trim().toLowerCase();
  const emailClean = params.email.trim().toLowerCase();

  if (!usernameClean || !params.password || !params.fullName.trim() || !emailClean) {
    return { success: false, message: 'Vui lòng điền đầy đủ các trường thông tin bắt buộc!' };
  }

  // Không cho trùng tên tài khoản Quản trị
  if (isReservedAdminUsername(usernameClean)) {
    return { success: false, message: 'Tên đăng nhập này được dành riêng cho Quản Trị Viên Hệ Thống!' };
  }

  const users = getRegisteredUsers();
  const existingUser = users.find(
    u => u.username.toLowerCase() === usernameClean || u.email.toLowerCase() === emailClean
  );

  if (existingUser) {
    return { success: false, message: 'Tên đăng nhập hoặc Email này đã có người đăng ký!' };
  }

  const newUser: AuthUser = {
    id: 'user-' + Date.now(),
    username: usernameClean,
    fullName: params.fullName.trim(),
    email: emailClean,
    phone: params.phone?.trim() || '',
    role: 'user',
    createdAt: new Date().toLocaleString('vi-VN'),
    avatar: '☯️'
  };

  // Lưu mật khẩu dạng băm (không đọc ngược được)
  const passwordKey = `pwd_${newUser.id}`;
  try {
    localStorage.setItem(passwordKey, await taoBanBamMatKhau(params.password));
  } catch {
    return { success: false, message: 'Máy này chưa cho lưu mật khẩu an toàn, bạn thử trình duyệt khác nhé.' };
  }

  users.unshift(newUser);
  saveUsers(users);

  // Tự động gửi email thông báo về cho Admin ngầm (Không lộ email ra giao diện)
  sendEmailNotificationToAdmin(newUser);

  // Đẩy hồ sơ thành viên lên Google Firebase
  pushProfileToFirebaseAsync(newUser);

  // Tự động đăng nhập
  setCurrentUser(newUser);

  return { 
    success: true, 
    message: 'Đăng ký tài khoản thành công! Dữ liệu hồ sơ của bạn đã được bảo vệ và đồng bộ an toàn.', 
    user: newUser 
  };
}

/**
 * Đăng nhập tài khoản
 */
export async function loginUser(
  usernameOrEmail: string,
  passwordInput: string
): Promise<{ success: boolean; message: string; user?: AuthUser }> {
  const inputClean = usernameOrEmail.trim().toLowerCase();

  if (!inputClean || !passwordInput) {
    return { success: false, message: 'Vui lòng nhập tên đăng nhập/email và mật khẩu!' };
  }

  // 1. Tài khoản quản trị: mật khẩu do máy chủ kiểm
  if (ADMIN_USERNAMES.includes(inputClean)) {
    const kq = await kiemQuanTriOMayChu(passwordInput);
    if (kq === 'loi') return { success: false, message: 'Chưa kiểm được lúc này, bạn thử lại sau ít phút nhé.' };
    if (kq === 'sai') return { success: false, message: 'Mật khẩu không chính xác, vui lòng kiểm tra lại!' };
    const adminUser: AuthUser = {
      id: 'admin-master',
      username: 'admin',
      fullName: 'Quản Trị Viên Hệ Thống',
      email: 'quantri@thiencocac.vn',
      role: 'admin',
      createdAt: 'Khởi nguyên',
      avatar: '👑'
    };
    setCurrentUser(adminUser);
    return { success: true, message: 'Chào mừng Quản Trị Viên đăng nhập thành công!', user: adminUser };
  }

  // 2. Kiểm tra tài khoản thành viên thông thường
  const users = getRegisteredUsers();
  const matchedUser = users.find(
    u => u.username.toLowerCase() === inputClean || u.email.toLowerCase() === inputClean
  );

  if (!matchedUser) {
    return { success: false, message: 'Không tìm thấy tài khoản người dùng này!' };
  }

  const passwordKey = `pwd_${matchedUser.id}`;
  const storedHash = localStorage.getItem(passwordKey);
  const { dung, canDoi } = await kiemMatKhau(passwordInput, storedHash);

  if (!dung) {
    return { success: false, message: 'Mật khẩu không chính xác, vui lòng kiểm tra lại!' };
  }
  if (canDoi) {
    try { localStorage.setItem(passwordKey, await taoBanBamMatKhau(passwordInput)); } catch {}
  }

  clearAdminSessionToken(); // đăng nhập tài khoản thường thì bỏ vé Quản trị cũ (nếu có)
  setCurrentUser(matchedUser);
  return { success: true, message: `Chào mừng ${matchedUser.fullName} trở lại!`, user: matchedUser };
}

/**
 * Đăng xuất
 */
export function logoutUser(): void {
  clearAdminSessionToken();
  setCurrentUser(null);
}

/**
 * Xóa người dùng (Dành riêng cho Admin)
 */
export function deleteUserByAdmin(userId: string): boolean {
  try {
    const users = getRegisteredUsers().filter(u => u.id !== userId);
    saveUsers(users);
    localStorage.removeItem(`pwd_${userId}`);
    return true;
  } catch (e) {
    return false;
  }
}
