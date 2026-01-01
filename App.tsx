import React from 'react';
import { MosaicProcessor } from './components/MosaicProcessor';
import { ShieldCheck, Sparkles } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                AutoMosaic AI
              </h1>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-sm text-slate-400">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              Powered by Gemini 3.0
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-8 space-y-2">
            <h2 className="text-3xl font-bold text-white">
              AIでプライバシーを守ろう
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              アップロードされた画像からAIが顔を自動検出し、瞬時にモザイク処理を適用します。
              SNS投稿前のプライバシー保護に最適です。
            </p>
          </div>

          <MosaicProcessor />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900 py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>&copy; {new Date().getFullYear()} AutoMosaic AI. All rights reserved.</p>
          <p className="mt-2 text-xs opacity-70">
            このアプリケーションはブラウザ上で動作し、画像データが永続的に保存されることはありません。
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;