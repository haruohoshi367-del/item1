import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Upload, Download, RefreshCw, Wand2, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { detectFaces } from '../services/geminiService';
import { BoundingBox, ProcessingStatus } from '../types';
import { Button } from './Button';

export const MosaicProcessor: React.FC = () => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [status, setStatus] = useState<ProcessingStatus>(ProcessingStatus.IDLE);
  const [detections, setDetections] = useState<BoundingBox[]>([]);
  const [pixelSize, setPixelSize] = useState<number>(30);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg("画像ファイルのみアップロード可能です。");
      return;
    }

    setErrorMsg(null);
    setStatus(ProcessingStatus.IDLE);
    setDetections([]);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setImageSrc(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Trigger Gemini API
  const runDetection = async () => {
    if (!imageSrc) return;

    setStatus(ProcessingStatus.ANALYZING);
    setErrorMsg(null);

    try {
      const boxes = await detectFaces(imageSrc);
      if (boxes.length === 0) {
        setErrorMsg("顔が検出されませんでした。別の画像を試してください。");
        setStatus(ProcessingStatus.IDLE);
      } else {
        setDetections(boxes);
        setStatus(ProcessingStatus.SUCCESS);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("AI解析中にエラーが発生しました。時間をおいて再試行してください。");
      setStatus(ProcessingStatus.ERROR);
    }
  };

  // Download logic
  const downloadImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const link = document.createElement('a');
    link.download = 'mosaic-result.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Render canvas with mosaic effect
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      // Set canvas size to match image
      canvas.width = img.width;
      canvas.height = img.height;

      // Draw original image
      ctx.drawImage(img, 0, 0);

      // Apply mosaic to detected regions
      if (detections.length > 0) {
        detections.forEach((box) => {
          // Normalize coordinates (0-1000 scale from Gemini) to pixel values
          const x = (box.xmin / 1000) * canvas.width;
          const y = (box.ymin / 1000) * canvas.height;
          const w = ((box.xmax - box.xmin) / 1000) * canvas.width;
          const h = ((box.ymax - box.ymin) / 1000) * canvas.height;

          // Safety check for negative or zero dimensions
          if (w <= 0 || h <= 0) return;

          // Mosaic Algorithm: Draw region scaled down, then scaled back up with smoothing disabled
          const sampleSize = Math.max(2, Math.floor(w / (pixelSize / 2))); // Dynamic based on region size relative to slider
          
          // Using a secondary "off-screen" approach on the same context for simplicity
          // 1. Turn off smoothing
          ctx.imageSmoothingEnabled = false;

          // 2. Draw the specific region small (pixelating it)
          // We cheat by using a temporary canvas to strip the high-res data
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          if (!tempCtx) return;
          
          // Reduce resolution of the cut-out
          // We want the resulting 'blocks' to be roughly `pixelSize` in width on the final image
          const cols = Math.max(1, Math.floor(w / pixelSize));
          const rows = Math.max(1, Math.floor(h / pixelSize));

          tempCanvas.width = cols;
          tempCanvas.height = rows;

          // Draw the source region into the tiny temp canvas
          tempCtx.drawImage(canvas, x, y, w, h, 0, 0, cols, rows);

          // Draw the tiny temp canvas back onto the main canvas, stretched
          ctx.drawImage(tempCanvas, 0, 0, cols, rows, x, y, w, h);

          // Restore smoothing for other potential operations (though we redraw whole frame anyway)
          ctx.imageSmoothingEnabled = true;
          
          // Optional: Add a slight border to make it look clean? No, pure mosaic is better.
        });
      }
    };
  }, [imageSrc, detections, pixelSize]);

  // Effect to redraw when dependencies change
  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const reset = () => {
    setImageSrc(null);
    setDetections([]);
    setStatus(ProcessingStatus.IDLE);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 space-y-6">
      
      {/* Upload Area */}
      {!imageSrc && (
        <div 
          className="border-2 border-dashed border-slate-700 bg-slate-800/50 rounded-2xl p-12 flex flex-col items-center justify-center text-center transition-colors hover:bg-slate-800 hover:border-indigo-500 cursor-pointer group"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="bg-slate-700 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
            <Upload className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-200 mb-2">画像をアップロード</h3>
          <p className="text-slate-400 mb-6">クリックして画像を選択するか、ドラッグ＆ドロップしてください</p>
          <Button variant="primary">ファイルを選択</Button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      )}

      {/* Editor Area */}
      {imageSrc && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Canvas Area */}
          <div className="lg:col-span-2 bg-slate-800 rounded-xl p-4 shadow-xl border border-slate-700 flex items-center justify-center overflow-hidden min-h-[400px]">
             <canvas 
              ref={canvasRef} 
              className="max-w-full max-h-[70vh] object-contain rounded-sm"
             />
          </div>

          {/* Controls Area */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Action Card */}
            <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-indigo-400" />
                自動処理
              </h2>
              
              <div className="space-y-4">
                {status === ProcessingStatus.IDLE && (
                  <>
                  <p className="text-slate-400 text-sm">
                    AIが画像内の顔を検出し、自動的にモザイクを適用します。
                  </p>
                  <Button 
                    variant="primary" 
                    className="w-full" 
                    onClick={runDetection}
                    icon={<Wand2 className="w-4 h-4" />}
                  >
                    AIで顔を隠す
                  </Button>
                  </>
                )}

                {status === ProcessingStatus.ANALYZING && (
                  <div className="text-center py-6 space-y-3">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500"></div>
                    <p className="text-indigo-300 font-medium">Gemini AIが画像を解析中...</p>
                  </div>
                )}

                {status === ProcessingStatus.SUCCESS && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="bg-green-900/30 border border-green-800 rounded-lg p-3 flex items-center gap-3">
                      <div className="bg-green-800 rounded-full p-1">
                        <ImageIcon className="w-4 h-4 text-green-200" />
                      </div>
                      <p className="text-green-200 text-sm font-medium">
                        {detections.length} つの顔を検出しました
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-300 flex justify-between">
                        <span>モザイクの粗さ</span>
                        <span className="text-indigo-400">{pixelSize}px</span>
                      </label>
                      <input 
                        type="range" 
                        min="5" 
                        max="100" 
                        value={pixelSize} 
                        onChange={(e) => setPixelSize(Number(e.target.value))}
                        className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>
                  </div>
                )}

                {status === ProcessingStatus.ERROR && (
                   <div className="bg-red-900/30 border border-red-800 rounded-lg p-3 flex items-start gap-3">
                     <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                     <p className="text-red-200 text-sm">
                       {errorMsg || "エラーが発生しました。"}
                     </p>
                   </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700 space-y-3">
              <Button 
                variant="secondary" 
                className="w-full" 
                onClick={downloadImage}
                disabled={status === ProcessingStatus.ANALYZING || !imageSrc}
                icon={<Download className="w-4 h-4" />}
              >
                画像を保存
              </Button>
              
              <Button 
                variant="ghost" 
                className="w-full" 
                onClick={reset}
                icon={<RefreshCw className="w-4 h-4" />}
              >
                リセット
              </Button>
            </div>
            
            {/* Info */}
            <div className="text-xs text-slate-500 px-2">
              <p>※ 画像はサーバーに保存されません。AI解析はGoogle Gemini APIを使用しています。</p>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};