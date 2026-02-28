import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const rootElement = document.getElementById('root');

// エラーバウンダリ用のシンプルなラッパー
class ErrorBoundary extends Error { }

try {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
} catch (e) {
  rootElement.innerHTML = `
    <div style="padding:40px;font-family:sans-serif;color:#dc2626;">
      <h2>⚠️ アプリの起動エラー</h2>
      <p>${e.message}</p>
      <p style="color:#64748b;font-size:0.9rem;">.env.local の設定を確認してください</p>
    </div>
  `;
}
