import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MousePointer2, Hand, Search, RotateCw, Video, Square, PenTool, Type, Brush, Eraser,
  Wand2, Pin, Play, Pause, SkipBack, SkipForward, ChevronRight, ChevronDown, Eye, Lock,
  Folder, FileVideo, FileImage, Settings, Layers, Maximize, Menu, X, Copy, Scissors, ClipboardPaste, Undo, Redo
} from 'lucide-react';

// --- Types ---
type LayerType = 'video' | 'image' | 'text' | 'shape' | 'path' | 'paint';
interface Layer {
  id: string;
  name: string;
  type: LayerType;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  content?: string; // text content or color
  src?: string; // image/video URL
  path?: {x: number, y: number}[]; // for pen tool
  strokes?: {x: number, y: number}[][]; // for brush tool
  brushSize?: number;
  brushColor?: string;
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  mask?: {x: number, y: number}[][]; // for roto brush tool
  effects: string[];
  keyframes?: Record<string, { time: number, value: number }[]>; // property -> array of keyframes
  visible: boolean;
  locked: boolean;
}

// --- Main App Component ---
export default function App() {
  // --- State ---
  const [activeTool, setActiveTool] = useState('selection');
  const [projectSettings, setProjectSettings] = useState({ width: 1920, height: 1080, theme: 'dark' });
  
  // Layer & History State
  const [layers, setLayers] = useState<Layer[]>([
    { id: '1', name: 'Background', type: 'shape', x: 960, y: 540, scale: 100, rotation: 0, opacity: 100, content: '#1a1a1a', effects: [], visible: true, locked: true },
    { id: '2', name: 'Title Text', type: 'text', x: 960, y: 540, scale: 100, rotation: 0, opacity: 100, content: 'VFX Composition', effects: ['Drop Shadow'], visible: true, locked: false },
  ]);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>(['2']);
  
  const [history, setHistory] = useState<Layer[][]>([layers]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [clipboard, setClipboard] = useState<Layer[]>([]);

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Tool Settings ---
  const [currentBrushColor, setCurrentBrushColor] = useState('#ffffff');
  const [currentBrushSize, setCurrentBrushSize] = useState(10);
  const [currentFillColor, setCurrentFillColor] = useState('#ff0000');
  const [currentStrokeColor, setCurrentStrokeColor] = useState('#ffffff');
  const [currentStrokeWidth, setCurrentStrokeWidth] = useState(2);
  const [rotoSmoothness, setRotoSmoothness] = useState(0);
  const [rotoMode, setRotoMode] = useState<'add' | 'subtract'>('add');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // --- Playback State ---
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const animationRef = useRef<number | null>(null);

  // --- Actions ---
  const saveHistory = (newLayers: Layer[]) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newLayers);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setLayers(newLayers);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setLayers(history[historyIndex - 1]);
    }
    setActiveMenu(null);
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setLayers(history[historyIndex + 1]);
    }
    setActiveMenu(null);
  };

  const handleCopy = () => {
    const selected = layers.filter(l => selectedLayerIds.includes(l.id));
    setClipboard(selected);
    setActiveMenu(null);
  };

  const handleCut = () => {
    handleCopy();
    const newLayers = layers.filter(l => !selectedLayerIds.includes(l.id));
    saveHistory(newLayers);
    setSelectedLayerIds([]);
  };

  const handlePaste = () => {
    if (clipboard.length === 0) return;
    const newLayers = [...layers];
    const newSelectedIds: string[] = [];
    clipboard.forEach(layer => {
      const newLayer = { ...layer, id: Math.random().toString(36).substr(2, 9), name: `${layer.name} Copy`, x: layer.x + 20, y: layer.y + 20 };
      newLayers.push(newLayer);
      newSelectedIds.push(newLayer.id);
    });
    saveHistory(newLayers);
    setSelectedLayerIds(newSelectedIds);
    setActiveMenu(null);
  };

  const addLayer = (type: LayerType) => {
    const newLayer: Layer = {
      id: Math.random().toString(36).substr(2, 9),
      name: `New ${type}`,
      type,
      x: projectSettings.width / 2,
      y: projectSettings.height / 2,
      scale: 100,
      rotation: 0,
      opacity: 100,
      content: type === 'text' ? 'New Text' : '#ff0000',
      effects: [],
      visible: true,
      locked: false
    };
    saveHistory([newLayer, ...layers]);
    setSelectedLayerIds([newLayer.id]);
  };

  const updateLayerProperty = (id: string, property: keyof Layer, value: any) => {
    const newLayers = layers.map(l => l.id === id ? { ...l, [property]: value } : l);
    saveHistory(newLayers);
  };

  const changeResolution = (res: '1080p' | '720p') => {
    if (res === '1080p') setProjectSettings({ ...projectSettings, width: 1920, height: 1080 });
    if (res === '720p') setProjectSettings({ ...projectSettings, width: 1280, height: 720 });
    setActiveMenu(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video/') ? 'video' : 'image';
    
    const newLayer: Layer = {
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      type,
      x: projectSettings.width / 2,
      y: projectSettings.height / 2,
      scale: 100,
      rotation: 0,
      opacity: 100,
      src: url,
      effects: [],
      visible: true,
      locked: false
    };
    saveHistory([newLayer, ...layers]);
    setSelectedLayerIds([newLayer.id]);
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    if (isPlaying) {
      let lastTime = performance.now();
      const loop = (time: number) => {
        const dt = (time - lastTime) / 1000;
        lastTime = time;
        setCurrentTime(prev => {
          const next = prev + dt;
          return next > 20 ? 0 : next; // Loop at 20 seconds
        });
        animationRef.current = requestAnimationFrame(loop);
      };
      animationRef.current = requestAnimationFrame(loop);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying]);

  // Interpolate layer properties based on keyframes
  const getInterpolatedLayer = (layer: Layer, time: number): Layer => {
    if (!layer.keyframes) return layer;
    
    const interpolated = { ...layer };
    for (const [prop, keys] of Object.entries(layer.keyframes)) {
      if (keys.length === 0) continue;
      if (keys.length === 1) {
        (interpolated as any)[prop] = keys[0].value;
        continue;
      }
      
      // Sort keys by time
      const sortedKeys = [...keys].sort((a, b) => a.time - b.time);
      
      if (time <= sortedKeys[0].time) {
        (interpolated as any)[prop] = sortedKeys[0].value;
      } else if (time >= sortedKeys[sortedKeys.length - 1].time) {
        (interpolated as any)[prop] = sortedKeys[sortedKeys.length - 1].value;
      } else {
        // Find surrounding keyframes
        for (let i = 0; i < sortedKeys.length - 1; i++) {
          if (time >= sortedKeys[i].time && time <= sortedKeys[i + 1].time) {
            const t0 = sortedKeys[i].time;
            const t1 = sortedKeys[i + 1].time;
            const v0 = sortedKeys[i].value;
            const v1 = sortedKeys[i + 1].value;
            const progress = (time - t0) / (t1 - t0);
            (interpolated as any)[prop] = v0 + (v1 - v0) * progress;
            break;
          }
        }
      }
    }
    return interpolated;
  };

  const toggleKeyframe = (layerId: string, prop: string, value: number) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer) return;

    const currentKeyframes = layer.keyframes || {};
    const propKeys = currentKeyframes[prop] || [];
    
    // Check if keyframe exists at current time (within a small threshold)
    const existingIndex = propKeys.findIndex(k => Math.abs(k.time - currentTime) < 0.05);
    
    let newPropKeys;
    if (existingIndex >= 0) {
      // Remove keyframe
      newPropKeys = propKeys.filter((_, i) => i !== existingIndex);
    } else {
      // Add keyframe
      newPropKeys = [...propKeys, { time: currentTime, value }];
    }

    const newKeyframes = { ...currentKeyframes, [prop]: newPropKeys };
    updateLayerProperty(layerId, 'keyframes', newKeyframes);
  };

  const hasKeyframeAtCurrentTime = (layer: Layer, prop: string) => {
    if (!layer.keyframes || !layer.keyframes[prop]) return false;
    return layer.keyframes[prop].some(k => Math.abs(k.time - currentTime) < 0.05);
  };

  // --- Components ---
  const MenuBar = () => (
    <div className="flex items-center px-2 h-6 bg-[#181818] border-b border-[#2d2d2d] text-[11px] relative shrink-0 overflow-x-auto">
      <div className="flex space-x-1 shrink-0">
        {/* File Menu */}
        <div className="relative">
          <div className="hover:bg-[#333333] px-2 py-0.5 rounded cursor-pointer" onClick={() => setActiveMenu(activeMenu === 'File' ? null : 'File')}>File</div>
          {activeMenu === 'File' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-[#252525] border border-[#333] shadow-lg rounded py-1 z-50">
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer" onClick={() => { fileInputRef.current?.click(); setActiveMenu(null); }}>Import Media...</div>
            </div>
          )}
        </div>
        
        {/* Edit Menu */}
        <div className="relative">
          <div className="hover:bg-[#333333] px-2 py-0.5 rounded cursor-pointer" onClick={() => setActiveMenu(activeMenu === 'Edit' ? null : 'Edit')}>Edit</div>
          {activeMenu === 'Edit' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-[#252525] border border-[#333] shadow-lg rounded py-1 z-50">
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer flex items-center justify-between" onClick={handleUndo}>
                <span className="flex items-center"><Undo size={12} className="mr-2"/> Undo</span> <span className="text-gray-400">Ctrl+Z</span>
              </div>
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer flex items-center justify-between" onClick={handleRedo}>
                <span className="flex items-center"><Redo size={12} className="mr-2"/> Redo</span> <span className="text-gray-400">Ctrl+Shift+Z</span>
              </div>
              <div className="h-px bg-[#333] my-1" />
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer flex items-center justify-between" onClick={handleCut}>
                <span className="flex items-center"><Scissors size={12} className="mr-2"/> Cut</span> <span className="text-gray-400">Ctrl+X</span>
              </div>
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer flex items-center justify-between" onClick={handleCopy}>
                <span className="flex items-center"><Copy size={12} className="mr-2"/> Copy</span> <span className="text-gray-400">Ctrl+C</span>
              </div>
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer flex items-center justify-between" onClick={handlePaste}>
                <span className="flex items-center"><ClipboardPaste size={12} className="mr-2"/> Paste</span> <span className="text-gray-400">Ctrl+V</span>
              </div>
              <div className="h-px bg-[#333] my-1" />
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer" onClick={() => { setTheme(theme === 'dark' ? 'light' : 'dark'); setActiveMenu(null); }}>
                Toggle Theme ({theme === 'dark' ? 'Light' : 'Dark'})
              </div>
            </div>
          )}
        </div>

        {/* Composition Menu */}
        <div className="relative">
          <div className="hover:bg-[#333333] px-2 py-0.5 rounded cursor-pointer" onClick={() => setActiveMenu(activeMenu === 'Composition' ? null : 'Composition')}>Composition</div>
          {activeMenu === 'Composition' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-[#252525] border border-[#333] shadow-lg rounded py-1 z-50">
              <div className="px-3 py-1 text-gray-400 text-[10px] uppercase font-bold">Resolution</div>
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer" onClick={() => changeResolution('1080p')}>1920x1080 (1080p)</div>
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer" onClick={() => changeResolution('720p')}>1280x720 (720p)</div>
            </div>
          )}
        </div>
        
        {/* Layer Menu */}
        <div className="relative">
          <div className="hover:bg-[#333333] px-2 py-0.5 rounded cursor-pointer" onClick={() => setActiveMenu(activeMenu === 'Layer' ? null : 'Layer')}>Layer</div>
          {activeMenu === 'Layer' && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-[#252525] border border-[#333] shadow-lg rounded py-1 z-50">
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer" onClick={() => { addLayer('text'); setActiveMenu(null); }}>New Text Layer</div>
              <div className="px-3 py-1 hover:bg-[#2d8ceb] cursor-pointer" onClick={() => { addLayer('shape'); setActiveMenu(null); }}>New Shape Layer</div>
            </div>
          )}
        </div>
      </div>
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,video/*" />
    </div>
  );

  const CompositionPanel = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [draggingPointIndex, setDraggingPointIndex] = useState<number | null>(null);
    const [images, setImages] = useState<Record<string, HTMLImageElement>>({});
    const [videos, setVideos] = useState<Record<string, HTMLVideoElement>>({});

    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [isPanning, setIsPanning] = useState(false);
    const lastPanPos = useRef({ x: 0, y: 0 });

    // Preload images and videos
    useEffect(() => {
      layers.forEach(layer => {
        if (layer.type === 'image' && layer.src && !images[layer.id]) {
          const img = new Image();
          img.src = layer.src;
          img.onload = () => {
            setImages(prev => ({ ...prev, [layer.id]: img }));
          };
        } else if (layer.type === 'video' && layer.src && !videos[layer.id]) {
          const vid = document.createElement('video');
          vid.src = layer.src;
          vid.muted = true;
          vid.loop = true;
          vid.playsInline = true;
          vid.onloadeddata = () => {
            setVideos(prev => ({ ...prev, [layer.id]: vid }));
          };
        }
      });
    }, [layers, images, videos]);

    // Sync video playback
    useEffect(() => {
      Object.values(videos).forEach((vid: any) => {
        if (isPlaying) {
          if (vid.paused) vid.play().catch(() => {});
        } else {
          if (!vid.paused) vid.pause();
          if (Math.abs(vid.currentTime - currentTime) > 0.1) {
            vid.currentTime = currentTime;
          }
        }
      });
    }, [isPlaying, currentTime, videos]);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (activeTool === 'hand') {
        setIsPanning(true);
        lastPanPos.current = { x: e.clientX, y: e.clientY };
        return;
      }
      if (activeTool === 'selection') return;
      
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const rect = canvas.getBoundingClientRect();
      const scaleX = projectSettings.width / canvas.width;
      const scaleY = projectSettings.height / canvas.height;
      
      const x = ((e.clientX - rect.left) - pan.x) * scaleX / zoom;
      const y = ((e.clientY - rect.top) - pan.y) * scaleY / zoom;

      if (activeTool === 'pen') {
        let selectedLayer = layers.find(l => selectedLayerIds.includes(l.id) && l.type === 'path');
        
        if (selectedLayer && selectedLayer.path) {
          // Check if clicking near an existing point
          const hitIndex = selectedLayer.path.findIndex(p => Math.hypot(p.x - x, p.y - y) < 10);
          if (hitIndex !== -1) {
            setDraggingPointIndex(hitIndex);
            setIsDrawing(true);
            return;
          }
        }

        if (!selectedLayer) {
          // Create new path layer
          const newLayer: Layer = {
            id: Math.random().toString(36).substr(2, 9),
            name: 'Shape Path',
            type: 'path',
            x: 0, y: 0, scale: 100, rotation: 0, opacity: 100,
            path: [{x, y}],
            fillColor: currentFillColor,
            strokeColor: currentStrokeColor,
            strokeWidth: currentStrokeWidth,
            effects: [], visible: true, locked: false
          };
          saveHistory([newLayer, ...layers]);
          setSelectedLayerIds([newLayer.id]);
        } else {
          // Add to existing path
          const newPath = [...(selectedLayer.path || []), {x, y}];
          updateLayerProperty(selectedLayer.id, 'path', newPath);
        }
      } else if (activeTool === 'brush') {
        setIsDrawing(true);
        let selectedLayer = layers.find(l => selectedLayerIds.includes(l.id) && l.type === 'paint');
        
        if (!selectedLayer) {
          const newLayer: Layer = {
            id: Math.random().toString(36).substr(2, 9),
            name: 'Paint',
            type: 'paint',
            x: 0, y: 0, scale: 100, rotation: 0, opacity: 100,
            strokes: [[{x, y}]],
            brushColor: currentBrushColor,
            brushSize: currentBrushSize,
            effects: [], visible: true, locked: false
          };
          saveHistory([newLayer, ...layers]);
          setSelectedLayerIds([newLayer.id]);
        } else {
          const newStrokes = [...(selectedLayer.strokes || []), [{x, y}]];
          updateLayerProperty(selectedLayer.id, 'strokes', newStrokes);
        }
      } else if (activeTool === 'roto') {
        setIsDrawing(true);
        let selectedLayer = layers.find(l => selectedLayerIds.includes(l.id));
        if (selectedLayer) {
          const newMask = [...(selectedLayer.mask || []), [{x, y}]];
          updateLayerProperty(selectedLayer.id, 'mask', newMask);
        }
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (isPanning && activeTool === 'hand') {
        const dx = e.clientX - lastPanPos.current.x;
        const dy = e.clientY - lastPanPos.current.y;
        setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
        lastPanPos.current = { x: e.clientX, y: e.clientY };
        return;
      }

      if (!isDrawing || (activeTool !== 'brush' && activeTool !== 'roto' && activeTool !== 'pen')) return;
      
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const rect = canvas.getBoundingClientRect();
      const scaleX = projectSettings.width / canvas.width;
      const scaleY = projectSettings.height / canvas.height;
      
      const x = ((e.clientX - rect.left) - pan.x) * scaleX / zoom;
      const y = ((e.clientY - rect.top) - pan.y) * scaleY / zoom;

      if (activeTool === 'pen' && draggingPointIndex !== null) {
        const selectedLayer = layers.find(l => selectedLayerIds.includes(l.id) && l.type === 'path');
        if (selectedLayer && selectedLayer.path) {
          const newPath = [...selectedLayer.path];
          newPath[draggingPointIndex] = { x, y };
          setLayers(layers.map(l => l.id === selectedLayer.id ? { ...l, path: newPath } : l));
        }
      } else if (activeTool === 'brush') {
        const selectedLayer = layers.find(l => selectedLayerIds.includes(l.id) && l.type === 'paint');
        if (selectedLayer && selectedLayer.strokes) {
          const newStrokes = [...selectedLayer.strokes];
          newStrokes[newStrokes.length - 1].push({x, y});
          setLayers(layers.map(l => l.id === selectedLayer.id ? { ...l, strokes: newStrokes } : l));
        }
      } else if (activeTool === 'roto') {
        const selectedLayer = layers.find(l => selectedLayerIds.includes(l.id));
        if (selectedLayer && selectedLayer.mask) {
          const newMask = [...selectedLayer.mask];
          newMask[newMask.length - 1].push({x, y});
          setLayers(layers.map(l => l.id === selectedLayer.id ? { ...l, mask: newMask } : l));
        }
      }
    };

    const handlePointerUp = () => {
      if (isPanning) {
        setIsPanning(false);
        return;
      }
      if (isDrawing && (activeTool === 'brush' || activeTool === 'roto' || (activeTool === 'pen' && draggingPointIndex !== null))) {
        setIsDrawing(false);
        setDraggingPointIndex(null);
        saveHistory(layers);
      }
    };

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw checkerboard background for transparency
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(pan.x, pan.y);
      ctx.scale(zoom, zoom);

      // Render Layers (bottom to top, so reverse array since index 0 is top in timeline)
      const renderLayers = [...layers].reverse().map(l => getInterpolatedLayer(l, currentTime));

      renderLayers.forEach(layer => {
        if (!layer.visible) return;

        ctx.save();
        
        // Transform
        // Map project coordinates to canvas coordinates (canvas is scaled down for preview)
        const scaleX = canvas.width / projectSettings.width;
        const scaleY = canvas.height / projectSettings.height;
        
        ctx.translate(layer.x * scaleX, layer.y * scaleY);
        ctx.rotate((layer.rotation * Math.PI) / 180);
        ctx.scale((layer.scale / 100) * scaleX, (layer.scale / 100) * scaleY);
        ctx.globalAlpha = layer.opacity / 100;

        // Apply Effects (Simulated)
        if (layer.effects.includes('Blur')) ctx.filter = 'blur(4px)';
        if (layer.effects.includes('Chroma Key')) {
          ctx.filter = 'contrast(1.2) saturate(1.5)';
        }
        if (layer.effects.includes('Invert')) ctx.filter = 'invert(100%)';
        if (layer.effects.includes('Sepia')) ctx.filter = 'sepia(100%)';
        if (layer.effects.includes('Grayscale')) ctx.filter = 'grayscale(100%)';
        if (layer.effects.includes('Hue Rotate')) ctx.filter = 'hue-rotate(90deg)';

        if (layer.effects.includes('Motion Tracking')) {
          const dx = Math.sin(currentTime * 2) * 50;
          const dy = Math.cos(currentTime * 3) * 30;
          ctx.translate(dx, dy);
        }

        // Apply Roto Brush Mask
        if (layer.mask && layer.mask.length > 0) {
          ctx.beginPath();
          layer.mask.forEach(stroke => {
            stroke.forEach((p, i) => {
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
          });
          ctx.clip();
        }

        // Draw Content
        if (layer.type === 'shape') {
          ctx.fillStyle = layer.content || '#fff';
          ctx.fillRect(-100, -100, 200, 200); // 200x200 default shape
        } else if (layer.type === 'text') {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 120px Arial';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          // Drop shadow effect
          if (layer.effects.includes('Drop Shadow')) {
            ctx.shadowColor = 'rgba(0,0,0,0.8)';
            ctx.shadowBlur = 15;
            ctx.shadowOffsetX = 10;
            ctx.shadowOffsetY = 10;
          }
          
          ctx.fillText(layer.content || '', 0, 0);
        } else if (layer.type === 'image' && images[layer.id]) {
          const img = images[layer.id];
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
        } else if (layer.type === 'video' && videos[layer.id]) {
          const vid = videos[layer.id];
          ctx.drawImage(vid, -vid.videoWidth / 2, -vid.videoHeight / 2);
        } else if (layer.type === 'path' && layer.path) {
          ctx.beginPath();
          layer.path.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          
          const isClosed = layer.path.length > 2 && 
            Math.hypot(layer.path[0].x - layer.path[layer.path.length-1].x, layer.path[0].y - layer.path[layer.path.length-1].y) < 10;
          
          if (isClosed) {
            ctx.closePath();
          }

          if (layer.fillColor && layer.fillColor !== 'transparent') {
            ctx.fillStyle = layer.fillColor;
            ctx.fill();
          }
          if (layer.strokeColor && layer.strokeColor !== 'transparent') {
            ctx.strokeStyle = layer.strokeColor;
            ctx.lineWidth = layer.strokeWidth || 2;
            ctx.stroke();
          }
          
          // Draw points if selected
          if (selectedLayerIds.includes(layer.id)) {
            ctx.fillStyle = '#2d8ceb';
            layer.path.forEach(p => {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
              ctx.fill();
            });
          }
        } else if (layer.type === 'paint' && layer.strokes) {
          ctx.strokeStyle = layer.brushColor || layer.content || '#fff';
          ctx.lineWidth = layer.brushSize || 10;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          
          layer.strokes.forEach(stroke => {
            ctx.beginPath();
            stroke.forEach((p, i) => {
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.stroke();
          });
        }

        // Draw Particle World Effect
        if (layer.effects.includes('Particle World')) {
          const numParticles = 100;
          ctx.fillStyle = '#ffaa00';
          for (let i = 0; i < numParticles; i++) {
            const seed = i * 12345;
            const speedX = ((seed % 100) / 50 - 1) * 200;
            const speedY = (((seed * 7) % 100) / 50 - 1) * 200 - 100;
            const life = (seed % 3) + 1; 
            
            const t = currentTime % life;
            const px = speedX * t;
            const py = speedY * t + 0.5 * 300 * t * t; 
            
            const size = Math.max(0, 8 * (1 - t / life));
            
            ctx.beginPath();
            ctx.arc(px, py, size, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Draw Roto Brush outline if selected and tool is active
        if (selectedLayerIds.includes(layer.id) && activeTool === 'roto' && layer.mask) {
          ctx.strokeStyle = '#ff00ff'; // Magenta for roto brush
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          layer.mask.forEach(stroke => {
            ctx.beginPath();
            stroke.forEach((p, i) => {
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.stroke();
          });
          ctx.setLineDash([]);
        }

        ctx.restore();

        // Draw selection outline
        if (selectedLayerIds.includes(layer.id)) {
          ctx.save();
          ctx.translate(layer.x * scaleX, layer.y * scaleY);
          ctx.rotate((layer.rotation * Math.PI) / 180);
          ctx.scale(scaleX, scaleY);
          ctx.strokeStyle = '#2d8ceb';
          ctx.lineWidth = 2;
          ctx.strokeRect(-105 * (layer.scale/100), -105 * (layer.scale/100), 210 * (layer.scale/100), 210 * (layer.scale/100));
          
          // Anchor point
          ctx.fillStyle = '#2d8ceb';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      ctx.restore();
    }, [layers, projectSettings, selectedLayerIds, currentTime, images, activeTool, pan, zoom]);

    return (
      <div className="flex-1 flex flex-col bg-[#1e1e1e]" onClick={() => setActiveMenu(null)}>
        <div className="flex flex-col md:flex-row items-start md:items-center px-2 py-1 md:h-6 bg-[#252525] border-b border-[#111111] justify-between gap-2 md:gap-0 overflow-x-auto">
          <div className="flex items-center space-x-2 md:space-x-4 shrink-0">
            <div className="hidden md:block">
              <span className="font-semibold text-[#eeeeee]">Composition</span>
              <span className="ml-2 text-[#888888]">{projectSettings.width} x {projectSettings.height}</span>
            </div>
            {activeTool === 'brush' && (
              <div className="flex items-center space-x-2 md:border-l border-[#444] md:pl-4">
                <span className="text-[#888] text-[10px] uppercase">Brush:</span>
                <input type="color" value={currentBrushColor} onChange={e => setCurrentBrushColor(e.target.value)} className="w-4 h-4 p-0 border-0 rounded cursor-pointer shrink-0" />
                <input type="range" min="1" max="100" value={currentBrushSize} onChange={e => setCurrentBrushSize(Number(e.target.value))} className="w-16 md:w-20" />
                <span className="text-[#ccc] text-[10px] w-4">{currentBrushSize}</span>
              </div>
            )}
            {activeTool === 'pen' && (
              <div className="flex items-center space-x-2 md:border-l border-[#444] md:pl-4">
                <span className="text-[#888] text-[10px] uppercase">Fill:</span>
                <input type="color" value={currentFillColor} onChange={e => setCurrentFillColor(e.target.value)} className="w-4 h-4 p-0 border-0 rounded cursor-pointer shrink-0" />
                <span className="text-[#888] text-[10px] uppercase ml-1 md:ml-2">Stroke:</span>
                <input type="color" value={currentStrokeColor} onChange={e => setCurrentStrokeColor(e.target.value)} className="w-4 h-4 p-0 border-0 rounded cursor-pointer shrink-0" />
                <input type="range" min="0" max="50" value={currentStrokeWidth} onChange={e => setCurrentStrokeWidth(Number(e.target.value))} className="w-16 md:w-20" />
                <span className="text-[#ccc] text-[10px] w-4">{currentStrokeWidth}</span>
              </div>
            )}
            {activeTool === 'roto' && (
              <div className="flex items-center space-x-2 md:border-l border-[#444] md:pl-4">
                <span className="text-[#888] text-[10px] uppercase">Mode:</span>
                <select value={rotoMode} onChange={e => setRotoMode(e.target.value as 'add'|'subtract')} className="bg-[#333] text-white text-[10px] border border-[#555] rounded px-1">
                  <option value="add">Add</option>
                  <option value="subtract">Subtract</option>
                </select>
                <span className="text-[#888] text-[10px] uppercase ml-1 md:ml-2">Smoothness:</span>
                <input type="range" min="0" max="100" value={rotoSmoothness} onChange={e => setRotoSmoothness(Number(e.target.value))} className="w-16 md:w-20" />
                <span className="text-[#ccc] text-[10px] w-4">{rotoSmoothness}</span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2 text-[#cccccc] shrink-0">
            <button onClick={() => setZoom(z => Math.max(0.1, z - 0.1))} className="hover:text-white" title="Zoom Out">-</button>
            <span className="text-[10px] w-8 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.min(5, z + 0.1))} className="hover:text-white" title="Zoom In">+</button>
            <button onClick={() => { setZoom(1); setPan({x:0, y:0}); }} className="hover:text-white text-[10px] ml-1 md:ml-2 border border-[#444] px-1 rounded">Reset</button>
            <div className="w-px h-4 bg-[#444] mx-1 md:mx-2" />
            <button onClick={() => setCurrentTime(0)} className="hover:text-white"><SkipBack size={14} /></button>
            <button onClick={togglePlayback} className="hover:text-white">
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button className="hover:text-white"><SkipForward size={14} /></button>
            <span className="text-[10px] font-mono w-12 md:w-16 text-right">{currentTime.toFixed(2)}s</span>
          </div>
        </div>
        <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-[#111111]">
          <div className="relative shadow-[0_0_20px_rgba(0,0,0,0.8)]">
            <canvas
              ref={canvasRef}
              width={800}
              height={800 * (projectSettings.height / projectSettings.width)}
              className={`bg-black ${activeTool === 'selection' ? 'cursor-default' : activeTool === 'hand' ? 'cursor-grab' : 'cursor-crosshair'}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            />
          </div>
        </div>
      </div>
    );
  };

  const RightPanels = () => {
    const selectedLayer = layers.find(l => l.id === selectedLayerIds[0]);

    return (
      <div className="w-full md:w-72 flex flex-col border-t md:border-t-0 md:border-l border-[#111111] bg-[#252525] overflow-y-auto shrink-0 max-h-[25vh] md:max-h-none" onClick={() => setActiveMenu(null)}>
        {/* Properties Panel */}
        <div className="flex flex-col border-b border-[#111111]">
          <div className="flex items-center px-2 py-1.5 bg-[#333333] font-semibold">
            <ChevronDown size={14} className="mr-1 text-[#888888]" /> Properties
          </div>
          <div className="p-2 md:p-3 bg-[#252525] space-y-2 md:space-y-3">
            {selectedLayer ? (
              <>
                <div className="text-[#2d8ceb] font-bold mb-1 md:mb-2">{selectedLayer.name}</div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Position X</span>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => toggleKeyframe(selectedLayer.id, 'x', selectedLayer.x)} className={`w-3 h-3 transform rotate-45 border ${hasKeyframeAtCurrentTime(selectedLayer, 'x') ? 'bg-[#2d8ceb] border-[#2d8ceb]' : 'border-[#888888] hover:border-white'}`} title="Toggle Keyframe" />
                    <input type="number" value={Math.round(selectedLayer.x)} onChange={(e) => updateLayerProperty(selectedLayer.id, 'x', Number(e.target.value))} className="w-16 md:w-20 bg-[#1e1e1e] border border-[#333] rounded px-1 text-right" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Position Y</span>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => toggleKeyframe(selectedLayer.id, 'y', selectedLayer.y)} className={`w-3 h-3 transform rotate-45 border ${hasKeyframeAtCurrentTime(selectedLayer, 'y') ? 'bg-[#2d8ceb] border-[#2d8ceb]' : 'border-[#888888] hover:border-white'}`} title="Toggle Keyframe" />
                    <input type="number" value={Math.round(selectedLayer.y)} onChange={(e) => updateLayerProperty(selectedLayer.id, 'y', Number(e.target.value))} className="w-16 md:w-20 bg-[#1e1e1e] border border-[#333] rounded px-1 text-right" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Scale %</span>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => toggleKeyframe(selectedLayer.id, 'scale', selectedLayer.scale)} className={`w-3 h-3 transform rotate-45 border ${hasKeyframeAtCurrentTime(selectedLayer, 'scale') ? 'bg-[#2d8ceb] border-[#2d8ceb]' : 'border-[#888888] hover:border-white'}`} title="Toggle Keyframe" />
                    <input type="number" value={Math.round(selectedLayer.scale)} onChange={(e) => updateLayerProperty(selectedLayer.id, 'scale', Number(e.target.value))} className="w-16 md:w-20 bg-[#1e1e1e] border border-[#333] rounded px-1 text-right" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Rotation °</span>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => toggleKeyframe(selectedLayer.id, 'rotation', selectedLayer.rotation)} className={`w-3 h-3 transform rotate-45 border ${hasKeyframeAtCurrentTime(selectedLayer, 'rotation') ? 'bg-[#2d8ceb] border-[#2d8ceb]' : 'border-[#888888] hover:border-white'}`} title="Toggle Keyframe" />
                    <input type="number" value={Math.round(selectedLayer.rotation)} onChange={(e) => updateLayerProperty(selectedLayer.id, 'rotation', Number(e.target.value))} className="w-16 md:w-20 bg-[#1e1e1e] border border-[#333] rounded px-1 text-right" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Opacity %</span>
                  <div className="flex items-center space-x-2">
                    <button onClick={() => toggleKeyframe(selectedLayer.id, 'opacity', selectedLayer.opacity)} className={`w-3 h-3 transform rotate-45 border ${hasKeyframeAtCurrentTime(selectedLayer, 'opacity') ? 'bg-[#2d8ceb] border-[#2d8ceb]' : 'border-[#888888] hover:border-white'}`} title="Toggle Keyframe" />
                    <input type="number" value={Math.round(selectedLayer.opacity)} onChange={(e) => updateLayerProperty(selectedLayer.id, 'opacity', Number(e.target.value))} className="w-16 md:w-20 bg-[#1e1e1e] border border-[#333] rounded px-1 text-right" />
                  </div>
                </div>
                {selectedLayer.type === 'text' && (
                  <div className="flex flex-col mt-2">
                    <span className="text-gray-400 mb-1">Text Content</span>
                    <input type="text" value={selectedLayer.content} onChange={(e) => updateLayerProperty(selectedLayer.id, 'content', e.target.value)} className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1" />
                  </div>
                )}
              </>
            ) : (
              <div className="text-gray-500 italic text-center py-4">No layer selected</div>
            )}
          </div>
        </div>

        {/* Effects Library Panel */}
        <div className="flex flex-col border-b border-[#111111]">
          <div className="flex items-center px-2 py-1.5 bg-[#333333] font-semibold">
            <ChevronDown size={14} className="mr-1 text-[#888888]" /> Effects & Presets (VFX)
          </div>
          <div className="p-2 bg-[#252525]">
            <input type="text" placeholder="Search Effects..." className="w-full bg-[#1e1e1e] border border-[#333333] p-1.5 rounded outline-none text-[#ccc] mb-2" />
            
            <div className="space-y-1 text-[#aaaaaa]">
              <div className="font-bold text-white mt-2 mb-1 text-[10px] uppercase">Keying</div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Chroma Key'])}>
                <Wand2 size={12} className="mr-2 text-green-400"/> Chroma Key (Green Screen)
              </div>
              
              <div className="font-bold text-white mt-3 mb-1 text-[10px] uppercase">Simulation</div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Particle World'])}>
                <Layers size={12} className="mr-2 text-orange-400"/> CC Particle World
              </div>
              
              <div className="font-bold text-white mt-3 mb-1 text-[10px] uppercase">Tracking</div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Motion Tracking'])}>
                <MousePointer2 size={12} className="mr-2 text-red-400"/> Motion Tracking
              </div>
              
              <div className="font-bold text-white mt-3 mb-1 text-[10px] uppercase">Blur & Sharpen</div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Blur'])}>
                <Eye size={12} className="mr-2 text-blue-400"/> Gaussian Blur
              </div>

              <div className="font-bold text-white mt-3 mb-1 text-[10px] uppercase">Color Correction</div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Invert'])}>
                <Wand2 size={12} className="mr-2 text-pink-400"/> Invert
              </div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Sepia'])}>
                <Wand2 size={12} className="mr-2 text-yellow-400"/> Sepia
              </div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Grayscale'])}>
                <Wand2 size={12} className="mr-2 text-gray-400"/> Grayscale
              </div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Hue Rotate'])}>
                <Wand2 size={12} className="mr-2 text-indigo-400"/> Hue Rotate
              </div>

              <div className="font-bold text-white mt-3 mb-1 text-[10px] uppercase">Perspective</div>
              <div className="flex items-center p-1 hover:bg-[#333] cursor-pointer rounded" onClick={() => selectedLayer && updateLayerProperty(selectedLayer.id, 'effects', [...selectedLayer.effects, 'Drop Shadow'])}>
                <Square size={12} className="mr-2 text-purple-400"/> Drop Shadow
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const TimelinePanel = () => {
    const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      // 20 seconds total, width is rect.width
      const newTime = (x / rect.width) * 20;
      setCurrentTime(Math.max(0, Math.min(20, newTime)));
    };

    return (
      <div className="h-32 md:h-64 flex flex-col border-t border-[#111111] bg-[#252525] shrink-0" onClick={() => setActiveMenu(null)}>
        <div className="h-8 flex items-center px-2 border-b border-[#111111] bg-[#1e1e1e] shrink-0">
          <span className="text-[#2d8ceb] font-mono">{Math.floor(currentTime / 60).toString().padStart(2, '0')};{(currentTime % 60).toFixed(2).padStart(5, '0')}</span>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Layer List */}
          <div className="w-24 md:w-[350px] border-r border-[#111111] flex flex-col bg-[#252525] shrink-0">
            <div className="flex items-center px-2 h-6 border-b border-[#111111] bg-[#1e1e1e] text-[#888888]">
              <div className="w-6 hidden md:block"><Eye size={12} /></div>
              <div className="w-6 hidden md:block"><Lock size={12} /></div>
              <div className="w-6 hidden md:block">#</div>
              <div className="flex-1 truncate">Layer Name</div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {layers.map((layer, index) => (
                <div 
                  key={layer.id} 
                  className={`flex items-center px-2 h-7 cursor-pointer border-b border-[#1a1a1a] ${selectedLayerIds.includes(layer.id) ? 'bg-[#333333]' : 'bg-[#2a2a2a] hover:bg-[#2d2d2d]'}`}
                  onClick={() => setSelectedLayerIds([layer.id])}
                >
                  <div className="w-6 hidden md:block" onClick={(e) => { e.stopPropagation(); updateLayerProperty(layer.id, 'visible', !layer.visible); }}>
                    {layer.visible ? <Eye size={14} className="text-white" /> : <div className="w-3.5 h-3.5 border border-gray-600 rounded-sm" />}
                  </div>
                  <div className="w-6 hidden md:block" onClick={(e) => { e.stopPropagation(); updateLayerProperty(layer.id, 'locked', !layer.locked); }}>
                    {layer.locked ? <Lock size={14} className="text-white" /> : <div className="w-3.5 h-3.5" />}
                  </div>
                  <div className="w-6 text-center text-gray-500 hidden md:block">{index + 1}</div>
                  <div className="flex-1 flex items-center truncate">
                    <div className={`w-3 h-3 mr-2 rounded-sm shrink-0 ${layer.type === 'text' ? 'bg-[#e24a4a]' : layer.type === 'shape' ? 'bg-[#4a90e2]' : layer.type === 'path' ? 'bg-[#8e44ad]' : layer.type === 'paint' ? 'bg-[#27ae60]' : 'bg-[#dcb67a]'}`} />
                    <span className={`truncate ${selectedLayerIds.includes(layer.id) ? 'text-white font-medium' : 'text-gray-300'}`}>{layer.name}</span>
                  </div>
                  {layer.effects.length > 0 && (
                    <div className="text-[9px] bg-[#444] px-1 rounded text-gray-300 ml-1 shrink-0">fx</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Timeline Tracks */}
          <div className="flex-1 flex flex-col bg-[#1e1e1e] relative overflow-hidden">
            <div className="h-6 border-b border-[#111111] bg-[#252525] relative cursor-pointer" onClick={handleTimelineClick}>
              <div className="absolute inset-0 flex items-end">
                {[...Array(20)].map((_, i) => (
                  <div key={i} className="flex-1 border-l border-[#555555] h-2 relative pointer-events-none">
                    <span className="absolute -top-4 -left-3 text-[9px] text-[#888888]">{i}s</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 relative overflow-y-auto" onClick={handleTimelineClick}>
              {layers.map((layer) => (
                <div key={layer.id} className="h-7 border-b border-[#222222] relative flex items-center">
                  <div className={`absolute h-5 left-0 right-10 opacity-80 rounded-sm border ${layer.type === 'text' ? 'bg-[#e24a4a] border-[#c22a2a]' : layer.type === 'shape' ? 'bg-[#4a90e2] border-[#2a70c2]' : layer.type === 'path' ? 'bg-[#8e44ad] border-[#6c3483]' : layer.type === 'paint' ? 'bg-[#27ae60] border-[#1e8449]' : 'bg-[#dcb67a] border-[#bca65a]'}`} />
                  
                  {/* Render Keyframes */}
                  {layer.keyframes && Object.entries(layer.keyframes).map(([prop, keys]) => (
                    (keys as any[]).map((k, i) => (
                      <div key={`${prop}-${i}`} className="absolute w-2 h-2 bg-[#2d8ceb] transform rotate-45 -mt-1 z-10" style={{ left: `${(k.time / 20) * 100}%` }} title={`${prop}: ${k.value}`} />
                    ))
                  ))}
                </div>
              ))}
              <div className="absolute top-0 bottom-0 w-px bg-[#ff0000] z-10 pointer-events-none" style={{ left: `${(currentTime / 20) * 100}%` }}>
                <div className="absolute -top-0 -left-1.5 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-[#ff0000]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-screen text-[11px] font-sans overflow-hidden select-none ${theme === 'dark' ? 'bg-[#1e1e1e] text-[#cccccc]' : 'bg-[#f0f0f0] text-[#333333]'}`}>
      <MenuBar />
      <div className="flex items-center px-2 h-10 bg-[#252525] border-b border-[#111111] space-x-1 overflow-x-auto shrink-0" onClick={() => setActiveMenu(null)}>
        {[
          { id: 'selection', icon: MousePointer2 },
          { id: 'hand', icon: Hand },
          { id: 'shape', icon: Square },
          { id: 'text', icon: Type },
          { id: 'pen', icon: PenTool },
          { id: 'brush', icon: Brush },
          { id: 'roto', icon: Wand2 },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTool(t.id)}
            className={`p-1.5 rounded shrink-0 ${activeTool === t.id ? 'bg-[#333333] text-[#2d8ceb]' : 'hover:bg-[#333333] text-[#cccccc]'}`}
          >
            <t.icon size={16} strokeWidth={1.5} />
          </button>
        ))}
      </div>
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
        <CompositionPanel />
        <RightPanels />
      </div>
      <TimelinePanel />
    </div>
  );
}
