import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Eraser,
  Move,
  Paintbrush,
  RotateCcw,
  Undo2,
} from 'lucide-react';

export type PreviewBgMode = 'beige' | 'white' | 'transparent';
type EditorTool = 'transform' | 'crop' | 'refine';
type RefineBrush = 'erase' | 'restore';

interface GarmentEditorViewProps {
  /** Transparent PNG data URL returned by the AI extraction pipeline */
  extractedDataUrl: string;
  /** Original uploaded image (used by Restore brush so user can paint back occluded edges) */
  originalDataUrl?: string;
  personDetected: boolean;
  partialOcclusionLikely: boolean;
  notice?: string;
  onReplacePhoto: () => void;
  onConfirm: (finalDataUrl: string, bgMode: PreviewBgMode) => void;
}

const CANVAS_SIZE = 720;

export const GarmentEditorView: React.FC<GarmentEditorViewProps> = ({
  extractedDataUrl,
  personDetected,
  partialOcclusionLikely,
  notice,
  onReplacePhoto,
  onConfirm,
}) => {
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const workingMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);

  const [bgMode, setBgMode] = useState<PreviewBgMode>('beige');
  const [tool, setTool] = useState<EditorTool>('transform');
  const [brushMode, setBrushMode] = useState<RefineBrush>('erase');
  const [brushSize, setBrushSize] = useState(28);
  const [canUndo, setCanUndo] = useState(false);

  // Transform state (position + scale)
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [scale, setScale] = useState(1);

  // Crop inset percentages (0..38%)
  const [cropTop, setCropTop] = useState(0);
  const [cropBottom, setCropBottom] = useState(0);
  const [cropLeft, setCropLeft] = useState(0);
  const [cropRight, setCropRight] = useState(0);

  const [imageReady, setImageReady] = useState(false);
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  // Initialize working offscreen canvas from extracted transparent PNG
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      baseImageRef.current = img;

      const off = document.createElement('canvas');
      off.width = CANVAS_SIZE;
      off.height = CANVAS_SIZE;
      const ctx = off.getContext('2d')!;
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      workingMaskCanvasRef.current = off;
      undoStackRef.current = [];
      setCanUndo(false);
      setImageReady(true);
    };
    img.src = extractedDataUrl;
    return () => {
      active = false;
    };
  }, [extractedDataUrl]);

  // Render live composite preview canvas
  const renderPreview = useCallback(() => {
    const canvas = displayCanvasRef.current;
    const working = workingMaskCanvasRef.current;
    if (!canvas || !working) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Background fill
    if (bgMode === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    } else if (bgMode === 'beige') {
      ctx.fillStyle = '#EDEAE3';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    } else {
      // Subtle editorial checkerboard for transparent preview
      const tile = 24;
      for (let y = 0; y < CANVAS_SIZE; y += tile) {
        for (let x = 0; x < CANVAS_SIZE; x += tile) {
          ctx.fillStyle = (x / tile + y / tile) % 2 === 0 ? '#F4F3EF' : '#E5E2DB';
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }

    // Compute crop box in working-canvas coordinates
    const sx = Math.round((cropLeft / 100) * CANVAS_SIZE);
    const sy = Math.round((cropTop / 100) * CANVAS_SIZE);
    const sw = Math.max(40, Math.round(((100 - cropLeft - cropRight) / 100) * CANVAS_SIZE));
    const sh = Math.max(40, Math.round(((100 - cropTop - cropBottom) / 100) * CANVAS_SIZE));

    ctx.save();
    ctx.translate(CANVAS_SIZE / 2 + offsetX, CANVAS_SIZE / 2 + offsetY);
    ctx.scale(scale, scale);

    // Draw cropped garment centered
    ctx.drawImage(working, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();

    // Subtle crop guide overlay when in crop mode
    if (tool === 'crop') {
      ctx.save();
      ctx.strokeStyle = 'rgba(23, 23, 23, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      const bx = (CANVAS_SIZE - sw * scale) / 2 + offsetX;
      const by = (CANVAS_SIZE - sh * scale) / 2 + offsetY;
      ctx.strokeRect(bx, by, sw * scale, sh * scale);
      ctx.restore();
    }
  }, [bgMode, cropTop, cropBottom, cropLeft, cropRight, offsetX, offsetY, scale, tool]);

  useEffect(() => {
    if (imageReady) renderPreview();
  }, [imageReady, renderPreview]);

  // Convert pointer event into canvas coordinates
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  // Paint erase/restore stroke directly onto the working alpha canvas
  const applyBrushAt = (canvasX: number, canvasY: number) => {
    const working = workingMaskCanvasRef.current;
    const baseImg = baseImageRef.current;
    if (!working || !baseImg) return;
    const ctx = working.getContext('2d')!;

    // Map display canvas coordinate back to working canvas coordinate
    const sx = (cropLeft / 100) * CANVAS_SIZE;
    const sy = (cropTop / 100) * CANVAS_SIZE;
    const sw = Math.max(40, ((100 - cropLeft - cropRight) / 100) * CANVAS_SIZE);
    const sh = Math.max(40, ((100 - cropTop - cropBottom) / 100) * CANVAS_SIZE);

    const localX = (canvasX - (CANVAS_SIZE / 2 + offsetX)) / scale + sw / 2 + sx;
    const localY = (canvasY - (CANVAS_SIZE / 2 + offsetY)) / scale + sh / 2 + sy;
    const radius = (brushSize / scale) * 1.1;

    ctx.save();
    if (brushMode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(localX, localY, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(localX, localY, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(baseImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
    ctx.restore();
    renderPreview();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'crop') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    isDraggingRef.current = true;
    lastPointerRef.current = pt;

    if (tool === 'refine' && workingMaskCanvasRef.current) {
      const ctx = workingMaskCanvasRef.current.getContext('2d')!;
      undoStackRef.current.push(ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE));
      if (undoStackRef.current.length > 15) undoStackRef.current.shift();
      setCanUndo(true);
      applyBrushAt(pt.x, pt.y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const pt = getCanvasPoint(e);

    if (tool === 'transform' && lastPointerRef.current) {
      const dx = pt.x - lastPointerRef.current.x;
      const dy = pt.y - lastPointerRef.current.y;
      setOffsetX((prev) => Math.max(-240, Math.min(240, prev + dx)));
      setOffsetY((prev) => Math.max(-240, Math.min(240, prev + dy)));
      lastPointerRef.current = pt;
    } else if (tool === 'refine') {
      applyBrushAt(pt.x, pt.y);
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    lastPointerRef.current = null;
  };

  const handleUndo = () => {
    const working = workingMaskCanvasRef.current;
    const prev = undoStackRef.current.pop();
    if (!working || !prev) return;
    working.getContext('2d')!.putImageData(prev, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
    renderPreview();
  };

  const handleResetTransform = () => {
    setOffsetX(0);
    setOffsetY(0);
    setScale(1);
    setCropTop(0);
    setCropBottom(0);
    setCropLeft(0);
    setCropRight(0);
  };

  const handleConfirmExport = () => {
    const working = workingMaskCanvasRef.current;
    if (!working) return;

    const exportSize = 900;
    const out = document.createElement('canvas');
    out.width = exportSize;
    out.height = exportSize;
    const ctx = out.getContext('2d')!;

    // Export with user's chosen background (or true transparent PNG when Transparent is active!)
    if (bgMode === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, exportSize, exportSize);
    } else if (bgMode === 'beige') {
      ctx.fillStyle = '#EDEAE3';
      ctx.fillRect(0, 0, exportSize, exportSize);
    }

    const sx = Math.round((cropLeft / 100) * CANVAS_SIZE);
    const sy = Math.round((cropTop / 100) * CANVAS_SIZE);
    const sw = Math.max(40, Math.round(((100 - cropLeft - cropRight) / 100) * CANVAS_SIZE));
    const sh = Math.max(40, Math.round(((100 - cropTop - cropBottom) / 100) * CANVAS_SIZE));

    const ratio = exportSize / CANVAS_SIZE;
    ctx.save();
    ctx.translate(exportSize / 2 + offsetX * ratio, exportSize / 2 + offsetY * ratio);
    ctx.scale(scale * ratio, scale * ratio);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(working, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();

    const finalDataUrl = out.toDataURL('image/png');
    onConfirm(finalDataUrl, bgMode);
  };

  return (
    <div className="grid gap-3.5">
      {/* Honest Person-Segmentation / Partial-Occlusion Notice */}
      {(notice || personDetected) && (
        <div className="glass-surface rounded-2xl px-3.5 py-2.5 text-[11px] leading-relaxed text-muted">
          <span className="font-semibold text-ink">
            {partialOcclusionLikely ? 'Garment isolated (partial overlap): ' : 'Person removed: '}
          </span>
          {notice ||
            'Visible clothing has been separated from the person and background. Refine any edge with Refine or Crop, or upload a flat-lay photo.'}
        </div>
      )}

      {/* Interactive Preview Canvas */}
      <div className="relative mx-auto aspect-square w-full max-w-[min(310px,78vw)] overflow-hidden rounded-[26px] border border-white/85 shadow-sm">
        <canvas
          ref={displayCanvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`h-full w-full touch-none select-none ${
            tool === 'transform'
              ? 'cursor-grab active:cursor-grabbing'
              : tool === 'refine'
              ? 'cursor-crosshair'
              : 'cursor-default'
          }`}
        />

        {/* Quick Mode Hint */}
        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
          {tool === 'transform'
            ? 'Drag to reposition'
            : tool === 'crop'
            ? 'Adjust crop edges'
            : brushMode === 'erase'
            ? 'Brush to erase edge'
            : 'Brush to restore'}
        </span>
      </div>

      {/* Preview Background Switcher: White / Beige / Transparent */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Background
        </span>
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'white', label: 'White', swatch: '#FFFFFF' },
              { id: 'beige', label: 'Beige', swatch: '#EDEAE3' },
              { id: 'transparent', label: 'PNG', swatch: 'transparent' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBgMode(opt.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                bgMode === opt.id
                  ? 'glass-dark text-white'
                  : 'glass-pill text-ink hover:bg-white'
              }`}
            >
              <span
                className="h-3 w-3 rounded-full border border-ink/20"
                style={
                  opt.swatch === 'transparent'
                    ? {
                        backgroundImage:
                          'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
                        backgroundSize: '6px 6px',
                        backgroundPosition: '0 0, 0 3px, 3px -3px, -3px 0',
                      }
                    : { backgroundColor: opt.swatch }
                }
              />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tool Tabs: Move & Size | Crop | Refine */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-white/55 p-1 backdrop-blur-md border border-white/80">
        {(
          [
            { id: 'transform', label: 'Position', icon: Move },
            { id: 'crop', label: 'Crop', icon: Crop },
            { id: 'refine', label: 'Refine', icon: Eraser },
          ] as const
        ).map(({ id, label, icon: ToolIcon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTool(id)}
            className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-all ${
              tool === id ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            <ToolIcon className="h-3.5 w-3.5" strokeWidth={1.7} />
            {label}
          </button>
        ))}
      </div>

      {/* Active Tool Controls */}
      <div className="glass-surface rounded-2xl p-3.5">
        {tool === 'transform' && (
          <div className="grid gap-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Resize Garment</span>
              <span className="text-muted">{Math.round(scale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.55}
              max={1.6}
              step={0.02}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="w-full accent-ink"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleResetTransform}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" /> Reset Position &amp; Crop
              </button>
            </div>
          </div>
        )}

        {tool === 'crop' && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <label className="grid gap-1">
              <span className="flex justify-between text-[11px] text-muted">
                <span>Top</span>
                <span>{cropTop}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={35}
                value={cropTop}
                onChange={(e) => setCropTop(Number(e.target.value))}
                className="w-full accent-ink"
              />
            </label>
            <label className="grid gap-1">
              <span className="flex justify-between text-[11px] text-muted">
                <span>Bottom</span>
                <span>{cropBottom}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={35}
                value={cropBottom}
                onChange={(e) => setCropBottom(Number(e.target.value))}
                className="w-full accent-ink"
              />
            </label>
            <label className="grid gap-1">
              <span className="flex justify-between text-[11px] text-muted">
                <span>Left</span>
                <span>{cropLeft}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={35}
                value={cropLeft}
                onChange={(e) => setCropLeft(Number(e.target.value))}
                className="w-full accent-ink"
              />
            </label>
            <label className="grid gap-1">
              <span className="flex justify-between text-[11px] text-muted">
                <span>Right</span>
                <span>{cropRight}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={35}
                value={cropRight}
                onChange={(e) => setCropRight(Number(e.target.value))}
                className="w-full accent-ink"
              />
            </label>
          </div>
        )}

        {tool === 'refine' && (
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBrushMode('erase')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                    brushMode === 'erase' ? 'bg-ink text-white' : 'bg-white/80 text-muted'
                  }`}
                >
                  <Eraser className="h-3.5 w-3.5" /> Erase
                </button>
                <button
                  type="button"
                  onClick={() => setBrushMode('restore')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                    brushMode === 'restore' ? 'bg-ink text-white' : 'bg-white/80 text-muted'
                  }`}
                >
                  <Paintbrush className="h-3.5 w-3.5" /> Restore
                </button>
              </div>
              <button
                type="button"
                disabled={!canUndo}
                onClick={handleUndo}
                className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-ink disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            </div>
            <label className="grid gap-1 text-xs">
              <span className="flex justify-between text-[11px] text-muted">
                <span>Brush Size</span>
                <span>{brushSize}px</span>
              </span>
              <input
                type="range"
                min={10}
                max={56}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full accent-ink"
              />
            </label>
          </div>
        )}
      </div>

      {/* Confirm / Retake Actions */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={onReplacePhoto}
          className="glass-pill inline-flex min-h-12 items-center justify-center rounded-full px-4 text-xs font-semibold text-ink"
        >
          Retake / Change
        </button>
        <button
          type="button"
          onClick={handleConfirmExport}
          className="glass-dark inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
        >
          <Check className="h-4 w-4" strokeWidth={1.8} />
          Continue
        </button>
      </div>
    </div>
  );
};
