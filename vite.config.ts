import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Vite 配置：同时承载开发服务器、构建与 Vitest 测试环境
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // 使用 @ 指向 src，避免深层目录中出现大量相对路径
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: false,
    proxy: {
      // 本地采集服务只监听 127.0.0.1，前端通过 Vite 代理访问，避免 CORS 和 Cookie 暴露到浏览器
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: false,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: false,
    alias: [
      {
        // 包根导入在 Node 条件下会命中 index.mjs → 再 import CJS 的 lib/index.js，
        // 而 lib 内部 require 了 @ant-design/colors 的 ESM 文件，Node 直接报互操作错误。
        // 测试统一改用与浏览器构建一致的 ESM 入口。
        find: /^@ant-design\/icons$/,
        replacement: fileURLToPath(
          new URL('./node_modules/@ant-design/icons/es/index.js', import.meta.url),
        ),
      },
    ],
    server: {
      deps: {
        // 让 Vite 转换这些带 ESM/CJS 混合结构的包，避免 Node 原生加载报错。
        inline: ['@ant-design/icons', '@ant-design/colors'],
      },
    },
  },
  build: {
    // antd 单 chunk 约 1.1MB（gzip 后约 350KB），属于该依赖正常体积，放宽告警阈值
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // 将体积较大的第三方依赖拆分为独立 chunk，改善首屏缓存命中
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
        },
      },
    },
  },
})
