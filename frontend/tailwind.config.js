/** Bộ màu và chữ của app được đóng gói sẵn lúc build (trước đây tải từ mạng mỗi lần mở app). */
export default {
  content: [
    './index.html',
    './App.tsx',
    './index.tsx',
    './components/**/*.{ts,tsx}',
    './contexts/**/*.{ts,tsx}',
    './services/**/*.{ts,tsx}',
    './constants/**/*.{ts,tsx}',
    './constants.ts',
  ],
  theme: { extend: {} },
  plugins: [],
};
