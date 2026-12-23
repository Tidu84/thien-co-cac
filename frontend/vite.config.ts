import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createRequire } from 'module';

// Phần trang trí (Tailwind) được đóng gói sẵn lúc build để app mở nhanh trên máy yếu.
// Máy nào chưa cài gói tailwindcss (chưa chạy npm install) thì tạm dùng bản tải từ mạng như cũ.
const require = createRequire(import.meta.url);
let postcssPlugins: any[] = [];
let dungBanMang = false;
try {
  postcssPlugins = [require('tailwindcss')({ config: path.resolve(import.meta.dirname, 'tailwind.config.js') }), require('autoprefixer')()];
} catch {
  dungBanMang = true;
}
const tailwindDuPhong = {
  name: 'tailwind-du-phong',
  transformIndexHtml(html: string) {
    return dungBanMang ? html.replace('<head>', '<head>\n  <script src="https://cdn.tailwindcss.com"></script>') : html;
  },
};

export default defineConfig(() => {
  return {
    define: {
      'process.env.API_KEY': JSON.stringify('api-key-this-is-not-used-can-be-ignored!'),
    },
    server: {
      proxy: {
        '/api-proxy': 'http://localhost:5000',
        '/api/xem-tuong': 'http://localhost:5000',
        '/api/thay-luan': 'http://localhost:5000',
        '/api/doc-giong': 'http://localhost:5000',
        '/api/quan-tri': 'http://localhost:5000', // gồm cả /api/quan-tri-du-lieu
        '/ws-proxy': { target: 'ws://localhost:5000', ws: true },
        '/tts-stream': {
          target: 'https://translate.google.com',
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/tts-stream/, '/translate_tts'),
          headers: {
            'Referer': '',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
          }
        }
      },
    },
    css: { postcss: { plugins: postcssPlugins } },
    plugins: [react(), tailwindDuPhong],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      }
    },
    build: {
      chunkSizeWarningLimit: 900,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-firebase',
                test: /node_modules[\\/]@?firebase/,
              },
              {
                name: 'vendor-genai',
                test: /node_modules[\\/]@google[\\/]genai/,
              },
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)/,
              },
            ],
          },
        },
      },
    }
  };
});
