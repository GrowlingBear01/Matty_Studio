import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import Konva from 'konva';
import {
  Stage,
  Layer,
  Rect as KonvaRect,
  Text,
  Image as KImage,
  Circle as KonvaCircle,
  Star as KonvaStar,
  RegularPolygon,
  Line as KonvaLine,
  Transformer,
} from 'react-konva';
import useImage from 'use-image';
import axios from 'axios';
import jsPDF from 'jspdf';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import {
  FiArrowLeft,
  FiSave,
  FiDownload,
  FiChevronDown,
  FiImage,
  FiFileText,
  FiLogOut,
  FiRotateCcw,
  FiRotateCw,
  FiGrid,
  FiType,
  FiUploadCloud,
  FiSquare,
  FiCircle,
  FiStar,
  FiTriangle,
  FiMinus,
  FiPlus,
  FiLayers,
  FiTrash2,
  FiCopy,
  FiX,
  FiArrowUp,
  FiArrowDown,
  FiChevronsUp,
  FiChevronsDown,
  FiAlignLeft,
  FiAlignCenter,
  FiAlignRight,
  FiMaximize2,
  FiSliders,
  FiEye,
  FiEyeOff,
  FiLock,
  FiUnlock,
  FiLink,
  FiCrosshair,
  FiClipboard,
  FiPlay,
  FiShare2,
  FiSmile,
  FiEdit3,
  FiDroplet,
  FiBarChart2,
  FiBookmark,
  FiCommand,
} from 'react-icons/fi';
import { BsSymmetryVertical, BsSymmetryHorizontal } from 'react-icons/bs';
import { BrandMark, ThemeToggle } from '../components/BrandMark';
import TemplatePreview from '../components/TemplatePreview';
import ExportModal from '../components/ExportModal';
import PresentModal from '../components/PresentModal';
import CommandPalette from '../components/CommandPalette';
import { useToast } from '../components/Toast';
import { templates, templateCategories } from './templates';
import { deckTemplates } from './decks';
import { stickerAssets } from './stickers';
import { exportEditablePptx } from './exportPptx';
import { downloadSlideSvg } from './exportSvg';
import { brandPalettes, buildBarChartSvg, buildDonutChartSvg, buildLineChartSvg } from './brandKits';
import { magicResizeObjects } from './magicResize';
import { API_URL } from '../config';

const CANVAS_PRESETS = [
  { id: 'default', label: 'Standard', width: 800, height: 600 },
  { id: 'ig-post', label: 'IG Post', width: 1080, height: 1080 },
  { id: 'ig-story', label: 'IG Story', width: 1080, height: 1920 },
  { id: 'yt-thumb', label: 'YouTube', width: 1280, height: 720 },
  { id: 'slide', label: 'Slide 16:9', width: 1280, height: 720 },
];

const COLOR_SWATCHES = [
  '#0f172a',
  '#475569',
  '#f8fafc',
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
];

const BG_SWATCHES = [
  '#ffffff',
  '#f8fafc',
  '#f1f5f9',
  '#0f172a',
  '#1e1b4b',
  '#fef3c7',
  '#ecfdf5',
];

const FONTS = [
  'Inter',
  'Plus Jakarta Sans',
  'Poppins',
  'Montserrat',
  'Space Grotesk',
  'Oswald',
  'Bebas Neue',
  'Playfair Display',
  'Lora',
  'Fira Code',
  'Arial',
  'Helvetica',
  'Georgia',
  'Impact',
  'Verdana',
  'Courier New',
];

const SNAP_THRESHOLD = 8;
const GRID_SIZE = 20;
const supportsEyeDropper = typeof window !== 'undefined' && 'EyeDropper' in window;

// Helper for bounding box of any object in logical canvas coords
function getObjectBounds(obj) {
  if (obj.shapeType === 'circle' || obj.shapeType === 'star' || obj.shapeType === 'triangle') {
    const r = obj.shapeType === 'star' ? obj.outerRadius || 60 : obj.radius || 50;
    return { left: obj.x - r, right: obj.x + r, top: obj.y - r, bottom: obj.y + r, w: r * 2, h: r * 2, centered: true };
  }
  if (obj.shapeType === 'line') {
    const pts = obj.points || [0, 0, 200, 0];
    const w = Math.abs(pts[2] - pts[0]);
    const h = Math.max(obj.strokeWidth || 4, Math.abs(pts[3] - pts[1]));
    return { left: obj.x, right: obj.x + w, top: obj.y, bottom: obj.y + h, w, h, centered: false };
  }
  const w = obj.width || (obj.type === 'text' ? 200 : 100);
  const h = obj.height || (obj.type === 'text' ? (obj.fontSize || 30) * 1.25 : 100);
  return { left: obj.x, right: obj.x + w, top: obj.y, bottom: obj.y + h, w, h, centered: false };
}

const getLayerLabel = (obj, index) => {
  if (obj.name && obj.name.trim()) return obj.name.trim();
  if (obj.type === 'text') {
    const clean = (obj.text || '').replace(/\n/g, ' ').trim();
    return clean ? clean.slice(0, 20) : `Text ${index + 1}`;
  }
  if (obj.type === 'image') return `Image ${index + 1}`;
  if (obj.shapeType === 'circle') return `Circle ${index + 1}`;
  if (obj.shapeType === 'star') return `Star ${index + 1}`;
  if (obj.shapeType === 'triangle') return `Triangle ${index + 1}`;
  if (obj.shapeType === 'line') return `Line ${index + 1}`;
  return `Rectangle ${index + 1}`;
};

const getLayerIcon = (obj) => {
  if (obj.type === 'text') return <FiType size={13} />;
  if (obj.type === 'image') return <FiImage size={13} />;
  if (obj.shapeType === 'circle') return <FiCircle size={13} />;
  if (obj.shapeType === 'star') return <FiStar size={13} />;
  if (obj.shapeType === 'triangle') return <FiTriangle size={13} />;
  if (obj.shapeType === 'line') return <FiMinus size={13} />;
  return <FiSquare size={13} />;
};

const shadowPropsFromObj = (obj) =>
  obj.shadowEnabled
    ? {
        shadowColor: obj.shadowColor || 'rgba(0,0,0,0.45)',
        shadowBlur: obj.shadowBlur ?? 18,
        shadowOffset: { x: 0, y: 6 },
        shadowOpacity: 0.55,
      }
    : { shadowBlur: 0, shadowOpacity: 0 };

// Build Konva gradient fill props for shapes
function getFillProps(obj) {
  if (obj.shapeType === 'line') return {};
  const mode = obj.fillType || 'solid';
  if (mode === 'solid') return { fill: obj.fill || '#6366f1' };

  const c1 = obj.gradientStart || obj.fill || '#6366f1';
  const c2 = obj.gradientEnd || '#ec4899';

  if (mode === 'radial') {
    const r =
      obj.shapeType === 'circle' || obj.shapeType === 'triangle'
        ? obj.radius || 70
        : obj.shapeType === 'star'
        ? obj.outerRadius || 70
        : Math.max(obj.width || 160, obj.height || 120) / 1.5;
    const cx = obj.shapeType === 'rect' ? (obj.width || 160) / 2 : 0;
    const cy = obj.shapeType === 'rect' ? (obj.height || 120) / 2 : 0;
    return {
      fillPriority: 'radial-gradient',
      fillRadialGradientStartPoint: { x: cx, y: cy },
      fillRadialGradientEndPoint: { x: cx, y: cy },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndRadius: r,
      fillRadialGradientColorStops: [0, c1, 1, c2],
    };
  }

  // linear
  const angleRad = ((obj.gradientAngle ?? 45) * Math.PI) / 180;
  const w = obj.shapeType === 'rect' ? obj.width || 160 : (obj.radius || obj.outerRadius || 70) * 2;
  const h = obj.shapeType === 'rect' ? obj.height || 120 : (obj.radius || obj.outerRadius || 70) * 2;
  const halfX = Math.cos(angleRad) * (w / 2);
  const halfY = Math.sin(angleRad) * (h / 2);
  const cx = obj.shapeType === 'rect' ? w / 2 : 0;
  const cy = obj.shapeType === 'rect' ? h / 2 : 0;

  return {
    fillPriority: 'linear-gradient',
    fillLinearGradientStartPoint: { x: cx - halfX, y: cy - halfY },
    fillLinearGradientEndPoint: { x: cx + halfX, y: cy + halfY },
    fillLinearGradientColorStops: [0, c1, 1, c2],
  };
}

// --- Konva Nodes ---
function URLImage({ shapeProps, isSelected, onSelect, onChange, onDragSnap, onDragDone, onContextMenu }) {
  const [img] = useImage(shapeProps.src, 'anonymous');
  const shapeRef = useRef();
  const trRef = useRef();

  const {
    brightness = 0,
    contrast = 0,
    blurRadius = 0,
    grayscale = false,
    flipX = false,
    flipY = false,
    maskShape = 'none',
    locked = false,
    hidden = false,
    lockRatio = false,
    name: _name,
    ...rest
  } = shapeProps;

  useEffect(() => {
    if (isSelected && !locked && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, locked]);

  useEffect(() => {
    const node = shapeRef.current;
    if (!node || !img) return;
    const filters = [];
    if (brightness !== 0) filters.push(Konva.Filters.Brighten);
    if (contrast !== 0) filters.push(Konva.Filters.Contrast);
    if (blurRadius > 0) filters.push(Konva.Filters.Blur);
    if (grayscale) filters.push(Konva.Filters.Grayscale);

    node.filters(filters);
    try {
      if (filters.length > 0) node.cache();
      else node.clearCache();
      node.getLayer()?.batchDraw();
    } catch {
      // ignore tainted canvas errors
    }
  }, [img, brightness, contrast, blurRadius, grayscale, shapeProps.width, shapeProps.height, shapeProps.cornerRadius]);

  if (hidden) return null;

  const w = shapeProps.width || 240;
  const h = shapeProps.height || 200;

  // Optional shape mask clipping (circle / rounded / triangle / star)
  const buildClipFunc = () => {
    if (!maskShape || maskShape === 'none') return undefined;
    return (ctx) => {
      ctx.beginPath();
      if (maskShape === 'circle') {
        const r = Math.min(w, h) / 2;
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2, false);
      } else if (maskShape === 'rounded') {
        const r = Math.min(w, h) * 0.2;
        ctx.roundRect(0, 0, w, h, r);
      } else if (maskShape === 'triangle') {
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
      } else if (maskShape === 'star') {
        const cx = w / 2;
        const cy = h / 2;
        const outerR = Math.min(w, h) / 2;
        const innerR = outerR * 0.45;
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outerR : innerR;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = cx + r * Math.cos(a);
          const py = cy + r * Math.sin(a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
    };
  };

  return (
    <>
      <KImage
        image={img}
        onClick={onSelect}
        onTap={onSelect}
        onContextMenu={(e) => onContextMenu(e, shapeProps.id)}
        ref={shapeRef}
        {...rest}
        {...shadowPropsFromObj(shapeProps)}
        clipFunc={buildClipFunc()}
        offsetX={flipX ? w : 0}
        offsetY={flipY ? h : 0}
        scaleX={flipX ? -1 : 1}
        scaleY={flipY ? -1 : 1}
        brightness={brightness}
        contrast={contrast}
        blurRadius={blurRadius}
        draggable={!locked}
        onDragMove={(e) => {
          const snapped = onDragSnap(shapeProps, e.target.x(), e.target.y());
          if (snapped) {
            e.target.x(snapped.x);
            e.target.y(snapped.y);
          }
        }}
        onDragEnd={(e) => {
          onDragDone();
          onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
        }}
        onTransformEnd={() => {
          const node = shapeRef.current;
          const absScaleX = Math.abs(node.scaleX());
          const absScaleY = Math.abs(node.scaleY());
          node.scaleX(flipX ? -1 : 1);
          node.scaleY(flipY ? -1 : 1);
          onChange({
            ...shapeProps,
            x: node.x(),
            y: node.y(),
            rotation: Math.round(node.rotation()),
            width: Math.max(5, node.width() * absScaleX),
            height: Math.max(5, node.height() * absScaleY),
          });
        }}
      />
      {isSelected && !locked && (
        <Transformer
          ref={trRef}
          keepRatio={lockRatio}
          borderStroke="#6366f1"
          anchorStroke="#6366f1"
          anchorFill="#ffffff"
          anchorSize={8}
          anchorCornerRadius={2}
          boundBoxFunc={(oldBox, newBox) =>
            newBox.width < 5 || newBox.height < 5 ? oldBox : newBox
          }
        />
      )}
    </>
  );
}

function TextNode({ shapeProps, isSelected, onSelect, onChange, onDragSnap, onDragDone, onContextMenu }) {
  const shapeRef = useRef();
  const trRef = useRef();
  const { locked = false, hidden = false, name: _name, lockRatio: _lr, ...rest } = shapeProps;

  useEffect(() => {
    if (isSelected && !locked && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, locked]);

  if (hidden) return null;

  const handleDblClick = () => {
    if (locked) return;
    const textNode = shapeRef.current;
    const stage = textNode.getStage();
    const scale = stage.scaleX() || 1;

    textNode.hide();
    if (trRef.current) trRef.current.hide();
    textNode.getLayer()?.batchDraw();

    const textPosition = textNode.absolutePosition();
    const stageBox = stage.container().getBoundingClientRect();

    const textarea = document.createElement('textarea');
    document.body.appendChild(textarea);

    textarea.value = textNode.text();
    textarea.style.position = 'absolute';
    textarea.style.top = `${stageBox.top + textPosition.y + window.scrollY}px`;
    textarea.style.left = `${stageBox.left + textPosition.x + window.scrollX}px`;
    textarea.style.width = `${Math.max(80, textNode.width() * textNode.scaleX() * scale + 24)}px`;
    textarea.style.height = `${textNode.height() * textNode.scaleY() * scale + 8}px`;
    textarea.spellcheck = false;
    textarea.style.fontSize = `${textNode.fontSize() * textNode.scaleY() * scale}px`;
    textarea.style.border = '1.5px dashed #6366f1';
    textarea.style.borderRadius = '4px';
    textarea.style.padding = '0px';
    textarea.style.margin = '0px';
    textarea.style.overflow = 'hidden';
    textarea.style.background = 'rgba(255,255,255,0.08)';
    textarea.style.outline = 'none';
    textarea.style.resize = 'none';
    textarea.style.lineHeight = textNode.lineHeight();
    textarea.style.letterSpacing = `${(textNode.letterSpacing() || 0) * scale}px`;
    textarea.style.fontFamily = textNode.fontFamily();
    textarea.style.fontWeight = (textNode.fontStyle() || '').includes('bold') ? '700' : '400';
    textarea.style.fontStyle = (textNode.fontStyle() || '').includes('italic') ? 'italic' : 'normal';
    textarea.style.transformOrigin = 'left top';
    textarea.style.textAlign = textNode.align();
    textarea.style.color = textNode.fill();
    textarea.style.zIndex = '1000';

    const rotation = textNode.rotation();
    if (rotation) textarea.style.transform = `rotateZ(${rotation}deg)`;

    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight + 4}px`;
    textarea.focus();
    textarea.select();

    const removeTextarea = () => {
      if (!textarea.parentNode) return;
      const value = textarea.value;
      textarea.parentNode.removeChild(textarea);
      window.removeEventListener('click', handleOutsideClick);
      textNode.show();
      if (trRef.current) {
        trRef.current.show();
        trRef.current.forceUpdate();
      }
      textNode.getLayer()?.batchDraw();
      onChange({ ...shapeProps, text: value });
    };

    const handleOutsideClick = (e) => {
      if (e.target !== textarea) removeTextarea();
    };

    textarea.addEventListener('keydown', (e) => {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight + 4}px`;
      if (e.key === 'Escape') removeTextarea();
    });

    setTimeout(() => {
      window.addEventListener('click', handleOutsideClick);
    });
  };

  return (
    <>
      <Text
        onClick={onSelect}
        onTap={onSelect}
        onDblClick={handleDblClick}
        onContextMenu={(e) => onContextMenu(e, shapeProps.id)}
        ref={shapeRef}
        {...rest}
        {...shadowPropsFromObj(shapeProps)}
        draggable={!locked}
        onDragMove={(e) => {
          const snapped = onDragSnap(shapeProps, e.target.x(), e.target.y());
          if (snapped) {
            e.target.x(snapped.x);
            e.target.y(snapped.y);
          }
        }}
        onDragEnd={(e) => {
          onDragDone();
          onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
        }}
        onTransformEnd={() => {
          const node = shapeRef.current;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            ...shapeProps,
            x: node.x(),
            y: node.y(),
            rotation: Math.round(node.rotation()),
            fontSize: Math.max(8, node.fontSize() * scaleY),
            width: Math.max(20, node.width() * scaleX),
          });
        }}
      />
      {isSelected && !locked && (
        <Transformer
          ref={trRef}
          borderStroke="#6366f1"
          anchorStroke="#6366f1"
          anchorFill="#ffffff"
          anchorSize={8}
          anchorCornerRadius={2}
          enabledAnchors={['middle-left', 'middle-right']}
          boundBoxFunc={(oldBox, newBox) => {
            newBox.width = Math.max(30, newBox.width);
            return newBox;
          }}
        />
      )}
    </>
  );
}

function ShapeNode({ shapeProps, isSelected, onSelect, onChange, onDragSnap, onDragDone, onContextMenu }) {
  const shapeRef = useRef();
  const trRef = useRef();
  const {
    locked = false,
    hidden = false,
    lockRatio = false,
    fillType: _ft,
    gradientStart: _gs,
    gradientEnd: _ge,
    gradientAngle: _ga,
    name: _name,
    fill: _fill,
    ...rest
  } = shapeProps;

  useEffect(() => {
    if (isSelected && !locked && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, locked]);

  if (hidden) return null;

  const common = {
    onClick: onSelect,
    onTap: onSelect,
    onContextMenu: (e) => onContextMenu(e, shapeProps.id),
    ref: shapeRef,
    ...rest,
    ...getFillProps(shapeProps),
    ...shadowPropsFromObj(shapeProps),
    draggable: !locked,
    onDragMove: (e) => {
      const snapped = onDragSnap(shapeProps, e.target.x(), e.target.y());
      if (snapped) {
        e.target.x(snapped.x);
        e.target.y(snapped.y);
      }
    },
    onDragEnd: (e) => {
      onDragDone();
      onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
    },
    onTransformEnd: () => {
      const node = shapeRef.current;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      const next = { ...shapeProps, x: node.x(), y: node.y(), rotation: Math.round(node.rotation()) };
      if (shapeProps.shapeType === 'rect') {
        next.width = Math.max(5, node.width() * scaleX);
        next.height = Math.max(5, node.height() * scaleY);
      } else if (shapeProps.shapeType === 'circle' || shapeProps.shapeType === 'triangle') {
        next.radius = Math.max(5, (node.radius() * (scaleX + scaleY)) / 2);
      } else if (shapeProps.shapeType === 'star') {
        const avg = (scaleX + scaleY) / 2;
        next.outerRadius = Math.max(10, (node.outerRadius() || 60) * avg);
        next.innerRadius = Math.max(5, (node.innerRadius() || 30) * avg);
      } else if (shapeProps.shapeType === 'line') {
        const pts = shapeProps.points || [0, 0, 200, 0];
        next.points = [pts[0] * scaleX, pts[1] * scaleY, pts[2] * scaleX, pts[3] * scaleY];
      }
      onChange(next);
    },
  };

  let el = null;
  if (shapeProps.shapeType === 'rect') el = <KonvaRect {...common} />;
  else if (shapeProps.shapeType === 'circle') el = <KonvaCircle {...common} />;
  else if (shapeProps.shapeType === 'star') el = <KonvaStar {...common} numPoints={shapeProps.numPoints || 5} />;
  else if (shapeProps.shapeType === 'triangle') el = <RegularPolygon {...common} sides={3} />;
  else if (shapeProps.shapeType === 'line' || shapeProps.shapeType === 'freehand') {
    el = <KonvaLine {...common} lineCap="round" lineJoin="round" tension={shapeProps.shapeType === 'freehand' ? 0.45 : 0} />;
  }

  return (
    <>
      {el}
      {isSelected && !locked && (
        <Transformer
          ref={trRef}
          keepRatio={lockRatio}
          borderStroke="#6366f1"
          anchorStroke="#6366f1"
          anchorFill="#ffffff"
          anchorSize={8}
          anchorCornerRadius={2}
        />
      )}
    </>
  );
}

// --- Pixel Rulers ---
function Rulers({ width, height, zoom }) {
  const step = zoom < 0.5 ? 200 : zoom < 0.85 ? 100 : 50;
  const hTicks = [];
  for (let x = 0; x <= width; x += step) hTicks.push(x);
  const vTicks = [];
  for (let y = 0; y <= height; y += step) vTicks.push(y);

  return (
    <>
      <div className="ruler-corner" />
      <div className="ruler-top" style={{ width: `${width * zoom}px` }}>
        {hTicks.map((x) => (
          <span key={x} className="ruler-tick-h" style={{ left: `${x * zoom}px` }}>
            {x}
          </span>
        ))}
      </div>
      <div className="ruler-left" style={{ height: `${height * zoom}px` }}>
        {vTicks.map((y) => (
          <span key={y} className="ruler-tick-v" style={{ top: `${y * zoom}px` }}>
            {y}
          </span>
        ))}
      </div>
    </>
  );
}

// --- EyeDropper helper ---
function EyeDropperButton({ onPick }) {
  if (!supportsEyeDropper) return null;
  const handlePick = async () => {
    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      if (result?.sRGBHex) onPick(result.sRGBHex);
    } catch {
      // cancelled
    }
  };
  return (
    <button type="button" className="icon-btn" style={{ width: '32px', height: '32px', flexShrink: 0 }} onClick={handlePick} title="Pick color from screen (Eyedropper)">
      <FiCrosshair size={14} />
    </button>
  );
}

// --- Properties Inspector ---
function PropertiesPanel({
  selectedObject,
  documentColors,
  onUpdateObject,
  onZIndex,
  onAlignCanvas,
  onDuplicate,
  onDelete,
  canvasWidth,
  canvasHeight,
  magicResize,
  onToggleMagicResize,
  onCanvasSizeChange,
  canvasBg,
  onCanvasBgChange,
  onAddText,
  onAddRect,
  onAddCircle,
  onAddStar,
}) {
  if (!selectedObject) {
    return (
      <div className="panel-scroll">
        <div className="panel-section">
          <div className="field-label">
            <span className="panel-section-title">Canvas Size</span>
            <button
              type="button"
              className={`pill-toggle ${magicResize ? 'active' : ''}`}
              onClick={onToggleMagicResize}
              title="Automatically scale & reposition all layers when resizing"
            >
              Magic Resize {magicResize ? 'On' : 'Off'}
            </button>
          </div>
          <div className="preset-grid">
            {CANVAS_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`preset-chip ${canvasWidth === p.width && canvasHeight === p.height ? 'active' : ''}`}
                onClick={() => onCanvasSizeChange(p.width, p.height)}
              >
                <strong>{p.label}</strong>
                <span>{p.width}×{p.height}</span>
              </button>
            ))}
          </div>
          <div className="prop-grid-2">
            <div className="field-group">
              <label className="field-label">Width</label>
              <input
                type="number"
                min={200}
                max={3000}
                className="form-input mono"
                value={canvasWidth}
                onChange={(e) => onCanvasSizeChange(Math.max(200, Number(e.target.value) || 800), canvasHeight)}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Height</label>
              <input
                type="number"
                min={200}
                max={3000}
                className="form-input mono"
                value={canvasHeight}
                onChange={(e) => onCanvasSizeChange(canvasWidth, Math.max(200, Number(e.target.value) || 600))}
              />
            </div>
          </div>
          <div className="field-group">
            <label className="field-label">Background</label>
            <div className="color-control">
              <input
                type="color"
                className="color-swatch-input"
                value={canvasBg}
                onChange={(e) => onCanvasBgChange(e.target.value)}
              />
              <input
                type="text"
                className="form-input mono"
                value={canvasBg}
                onChange={(e) => onCanvasBgChange(e.target.value)}
              />
              <EyeDropperButton onPick={onCanvasBgChange} />
            </div>
            <div className="color-swatches">
              {BG_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch-dot ${canvasBg.toLowerCase() === c ? 'active' : ''}`}
                  style={{ background: c, borderColor: 'var(--border-strong)' }}
                  onClick={() => onCanvasBgChange(c)}
                  aria-label={`Set background ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="panel-section">
          <span className="panel-section-title">Quick Add</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button type="button" className="btn-secondary" style={{ justifyContent: 'flex-start' }} onClick={onAddText}>
              <FiType size={14} /> Add Heading Text
            </button>
            <button type="button" className="btn-secondary" style={{ justifyContent: 'flex-start' }} onClick={onAddRect}>
              <FiSquare size={14} /> Add Rectangle
            </button>
            <button type="button" className="btn-secondary" style={{ justifyContent: 'flex-start' }} onClick={onAddCircle}>
              <FiCircle size={14} /> Add Circle
            </button>
            <button type="button" className="btn-secondary" style={{ justifyContent: 'flex-start' }} onClick={onAddStar}>
              <FiStar size={14} /> Add Star
            </button>
          </div>
        </div>

        <div className="panel-section">
          <span className="panel-section-title">Shortcuts</span>
          <div className="shortcut-list">
            <div className="shortcut-row"><span>Save</span><span className="kbd">Ctrl + S</span></div>
            <div className="shortcut-row"><span>Undo / Redo</span><span className="kbd">Ctrl + Z / Y</span></div>
            <div className="shortcut-row"><span>Copy / Paste</span><span className="kbd">Ctrl + C / V</span></div>
            <div className="shortcut-row"><span>Duplicate</span><span className="kbd">Ctrl + D</span></div>
            <div className="shortcut-row"><span>Nudge 1px / 10px</span><span className="kbd">Arrows / Shift</span></div>
            <div className="shortcut-row"><span>Context Menu</span><span className="kbd">Right-click</span></div>
            <div className="shortcut-row"><span>Delete</span><span className="kbd">Del</span></div>
          </div>
        </div>
      </div>
    );
  }

  const update = (patch) => onUpdateObject({ ...selectedObject, ...patch });

  const fontStyle = selectedObject.fontStyle || 'normal';
  const isBold = fontStyle.includes('bold');
  const isItalic = fontStyle.includes('italic');

  const toggleFontStyle = (flag) => {
    const nextBold = flag === 'bold' ? !isBold : isBold;
    const nextItalic = flag === 'italic' ? !isItalic : isItalic;
    const parts = [];
    if (nextBold) parts.push('bold');
    if (nextItalic) parts.push('italic');
    update({ fontStyle: parts.length ? parts.join(' ') : 'normal' });
  };

  const handleWidthChange = (val) => {
    const newW = Math.max(5, Number(val) || 5);
    if (selectedObject.lockRatio && selectedObject.width && selectedObject.height) {
      const ratio = selectedObject.height / selectedObject.width;
      update({ width: newW, height: Math.max(5, Math.round(newW * ratio)) });
    } else {
      update({ width: newW });
    }
  };

  const handleHeightChange = (val) => {
    const newH = Math.max(5, Number(val) || 5);
    if (selectedObject.lockRatio && selectedObject.width && selectedObject.height) {
      const ratio = selectedObject.width / selectedObject.height;
      update({ height: newH, width: Math.max(5, Math.round(newH * ratio)) });
    } else {
      update({ height: newH });
    }
  };

  return (
    <div className="panel-scroll">
      {/* Quick Actions */}
      <div className="panel-section">
        <div className="prop-action-row">
          <button type="button" className="btn-secondary" onClick={onDuplicate}>
            <FiCopy size={13} /> Duplicate
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ color: 'var(--danger)' }}
            onClick={onDelete}
          >
            <FiTrash2 size={13} /> Delete
          </button>
        </div>
        <button
          type="button"
          className={`btn-secondary ${selectedObject.locked ? 'btn-active' : ''}`}
          style={{ width: '100%', height: '32px', fontSize: '12px' }}
          onClick={() => update({ locked: !selectedObject.locked })}
        >
          {selectedObject.locked ? <FiLock size={13} /> : <FiUnlock size={13} />}
          {selectedObject.locked ? 'Layer Locked — Click to Unlock' : 'Lock Layer Position'}
        </button>
      </div>

      {/* Align to Canvas */}
      <div className="panel-section">
        <span className="panel-section-title">Align to Canvas</span>
        <div className="align-btn-row">
          <button type="button" className="align-btn" onClick={() => onAlignCanvas('left')} title="Align left">L</button>
          <button type="button" className="align-btn" onClick={() => onAlignCanvas('center-h')} title="Center horizontally">CH</button>
          <button type="button" className="align-btn" onClick={() => onAlignCanvas('right')} title="Align right">R</button>
          <button type="button" className="align-btn" onClick={() => onAlignCanvas('top')} title="Align top">T</button>
          <button type="button" className="align-btn" onClick={() => onAlignCanvas('center-v')} title="Center vertically">CV</button>
          <button type="button" className="align-btn" onClick={() => onAlignCanvas('bottom')} title="Align bottom">B</button>
        </div>
      </div>

      {/* Position, Size & Rotation */}
      <div className="panel-section">
        <div className="field-label">
          <span className="panel-section-title">Transform</span>
          {selectedObject.width !== undefined && selectedObject.height !== undefined && (
            <button
              type="button"
              className={`pill-toggle ${selectedObject.lockRatio ? 'active' : ''}`}
              onClick={() => update({ lockRatio: !selectedObject.lockRatio })}
              title="Lock aspect ratio"
            >
              <FiLink size={10} style={{ marginRight: '3px', verticalAlign: '-1px' }} />
              {selectedObject.lockRatio ? 'Ratio' : 'Free'}
            </button>
          )}
        </div>

        <div className="prop-grid-2">
          <div className="field-group">
            <label className="field-label">X</label>
            <input
              type="number"
              className="form-input mono"
              value={Math.round(selectedObject.x || 0)}
              onChange={(e) => update({ x: Number(e.target.value) })}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Y</label>
            <input
              type="number"
              className="form-input mono"
              value={Math.round(selectedObject.y || 0)}
              onChange={(e) => update({ y: Number(e.target.value) })}
            />
          </div>

          {(selectedObject.shapeType === 'circle' || selectedObject.shapeType === 'triangle') && (
            <div className="field-group" style={{ gridColumn: 'span 2' }}>
              <label className="field-label">Radius</label>
              <input
                type="number"
                min={5}
                className="form-input mono"
                value={Math.round(selectedObject.radius || 50)}
                onChange={(e) => update({ radius: Math.max(5, Number(e.target.value)) })}
              />
            </div>
          )}

          {selectedObject.shapeType === 'star' && (
            <>
              <div className="field-group">
                <label className="field-label">Outer R</label>
                <input
                  type="number"
                  min={10}
                  className="form-input mono"
                  value={Math.round(selectedObject.outerRadius || 60)}
                  onChange={(e) => update({ outerRadius: Math.max(10, Number(e.target.value)) })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Points</label>
                <input
                  type="number"
                  min={3}
                  max={12}
                  className="form-input mono"
                  value={selectedObject.numPoints || 5}
                  onChange={(e) => update({ numPoints: Math.min(12, Math.max(3, Number(e.target.value))) })}
                />
              </div>
            </>
          )}

          {selectedObject.width !== undefined && selectedObject.shapeType !== 'circle' && (
            <>
              <div className="field-group">
                <label className="field-label">Width</label>
                <input
                  type="number"
                  min={5}
                  className="form-input mono"
                  value={Math.round(selectedObject.width || 0)}
                  onChange={(e) => handleWidthChange(e.target.value)}
                />
              </div>
              {selectedObject.height !== undefined && (
                <div className="field-group">
                  <label className="field-label">Height</label>
                  <input
                    type="number"
                    min={5}
                    className="form-input mono"
                    value={Math.round(selectedObject.height || 0)}
                    onChange={(e) => handleHeightChange(e.target.value)}
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className="field-group">
          <label className="field-label">
            <span>Rotation</span>
            <span className="field-value-mono">{Math.round(selectedObject.rotation || 0)}°</span>
          </label>
          <input
            type="range"
            className="range-slider"
            min={-180}
            max={180}
            value={Math.round(selectedObject.rotation || 0)}
            onChange={(e) => update({ rotation: Number(e.target.value) })}
          />
          <div className="scale-btn-row">
            <button type="button" className="align-btn" onClick={() => update({ rotation: (selectedObject.rotation || 0) - 90 })}>-90°</button>
            <button type="button" className="align-btn" onClick={() => update({ rotation: 0 })}>0°</button>
            <button type="button" className="align-btn" onClick={() => update({ rotation: (selectedObject.rotation || 0) + 90 })}>+90°</button>
          </div>
        </div>
      </div>

      {/* Text Properties */}
      {selectedObject.type === 'text' && (
        <div className="panel-section">
          <span className="panel-section-title">Typography</span>
          <div className="field-group">
            <label className="field-label">Content</label>
            <textarea
              className="form-input"
              rows={3}
              value={selectedObject.text}
              onChange={(e) => update({ text: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label className="field-label">Font Family</label>
            <select
              className="form-input"
              value={selectedObject.fontFamily || 'Arial'}
              onChange={(e) => update({ fontFamily: e.target.value })}
            >
              {FONTS.map((f) => (
                <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>
              ))}
            </select>
          </div>
          <div className="prop-grid-2" style={{ alignItems: 'end' }}>
            <div className="field-group">
              <label className="field-label">Size</label>
              <input
                type="number"
                min={8}
                className="form-input mono"
                value={Math.round(selectedObject.fontSize || 24)}
                onChange={(e) => update({ fontSize: Math.max(8, Number(e.target.value)) })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Style</label>
              <div className="toggle-btn-group">
                <button
                  type="button"
                  className={`toggle-btn ${isBold ? 'active' : ''}`}
                  style={{ fontWeight: 700 }}
                  onClick={() => toggleFontStyle('bold')}
                  title="Bold"
                >
                  B
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${isItalic ? 'active' : ''}`}
                  style={{ fontStyle: 'italic', fontFamily: 'Georgia, serif' }}
                  onClick={() => toggleFontStyle('italic')}
                  title="Italic"
                >
                  I
                </button>
              </div>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Alignment</label>
            <div className="toggle-btn-group" style={{ width: '100%' }}>
              {[
                { val: 'left', icon: <FiAlignLeft size={14} /> },
                { val: 'center', icon: <FiAlignCenter size={14} /> },
                { val: 'right', icon: <FiAlignRight size={14} /> },
              ].map((a) => (
                <button
                  key={a.val}
                  type="button"
                  style={{ flex: 1 }}
                  className={`toggle-btn ${(selectedObject.align || 'left') === a.val ? 'active' : ''}`}
                  onClick={() => update({ align: a.val })}
                  title={`Align ${a.val}`}
                >
                  {a.icon}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Letter Spacing</span>
              <span className="field-value-mono">{selectedObject.letterSpacing || 0}px</span>
            </label>
            <input
              type="range"
              className="range-slider"
              min={-2}
              max={16}
              step={0.5}
              value={selectedObject.letterSpacing || 0}
              onChange={(e) => update({ letterSpacing: Number(e.target.value) })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Line Height</span>
              <span className="field-value-mono">{(selectedObject.lineHeight || 1.2).toFixed(2)}</span>
            </label>
            <input
              type="range"
              className="range-slider"
              min={0.8}
              max={2.4}
              step={0.05}
              value={selectedObject.lineHeight || 1.2}
              onChange={(e) => update({ lineHeight: Number(e.target.value) })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Text Outline (Stroke)</span>
              <span className="field-value-mono">{selectedObject.strokeWidth || 0}px</span>
            </label>
            <div className="color-control">
              <input
                type="color"
                className="color-swatch-input"
                value={selectedObject.stroke || '#000000'}
                onChange={(e) => update({ stroke: e.target.value, strokeWidth: selectedObject.strokeWidth || 2 })}
              />
              <input
                type="range"
                className="range-slider"
                min={0}
                max={12}
                value={selectedObject.strokeWidth || 0}
                onChange={(e) => update({ strokeWidth: Number(e.target.value), stroke: selectedObject.stroke || '#000000' })}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Color</label>
            <div className="color-control">
              <input
                type="color"
                className="color-swatch-input"
                value={selectedObject.fill || '#000000'}
                onChange={(e) => update({ fill: e.target.value })}
              />
              <input
                type="text"
                className="form-input mono"
                value={selectedObject.fill || '#000000'}
                onChange={(e) => update({ fill: e.target.value })}
              />
              <EyeDropperButton onPick={(c) => update({ fill: c })} />
            </div>
            <div className="color-swatches">
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch-dot ${(selectedObject.fill || '').toLowerCase() === c ? 'active' : ''}`}
                  style={{ background: c }}
                  onClick={() => update({ fill: c })}
                />
              ))}
            </div>
            {documentColors.length > 0 && (
              <>
                <span className="field-label" style={{ marginTop: '4px', fontSize: '10.5px', color: 'var(--text-muted)' }}>
                  Document Colors
                </span>
                <div className="color-swatches">
                  {documentColors.slice(0, 7).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="swatch-dot"
                      style={{ background: c }}
                      title={c}
                      onClick={() => update({ fill: c })}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Shape Properties + Gradients */}
      {selectedObject.type === 'shape' && (
        <div className="panel-section">
          <span className="panel-section-title">Fill &amp; Appearance</span>
          {selectedObject.shapeType !== 'line' && (
            <>
              <div className="scale-btn-row">
                {['solid', 'linear', 'radial'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`align-btn ${(selectedObject.fillType || 'solid') === mode ? 'active' : ''}`}
                    style={{ textTransform: 'capitalize', fontFamily: 'var(--font-sans)' }}
                    onClick={() =>
                      update({
                        fillType: mode,
                        gradientStart: selectedObject.gradientStart || selectedObject.fill || '#6366f1',
                        gradientEnd: selectedObject.gradientEnd || '#ec4899',
                        gradientAngle: selectedObject.gradientAngle ?? 45,
                      })
                    }
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {(selectedObject.fillType || 'solid') === 'solid' ? (
                <div className="field-group">
                  <label className="field-label">Fill Color</label>
                  <div className="color-control">
                    <input
                      type="color"
                      className="color-swatch-input"
                      value={selectedObject.fill || '#6366f1'}
                      onChange={(e) => update({ fill: e.target.value })}
                    />
                    <input
                      type="text"
                      className="form-input mono"
                      value={selectedObject.fill || '#6366f1'}
                      onChange={(e) => update({ fill: e.target.value })}
                    />
                    <EyeDropperButton onPick={(c) => update({ fill: c })} />
                  </div>
                  <div className="color-swatches">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`swatch-dot ${(selectedObject.fill || '').toLowerCase() === c ? 'active' : ''}`}
                        style={{ background: c }}
                        onClick={() => update({ fill: c })}
                      />
                    ))}
                  </div>
                  {documentColors.length > 0 && (
                    <>
                      <span className="field-label" style={{ marginTop: '4px', fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        Document Colors
                      </span>
                      <div className="color-swatches">
                        {documentColors.slice(0, 7).map((c) => (
                          <button
                            key={c}
                            type="button"
                            className="swatch-dot"
                            style={{ background: c }}
                            title={c}
                            onClick={() => update({ fill: c })}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="field-group">
                  <div className="prop-grid-2">
                    <div className="field-group">
                      <label className="field-label">Start</label>
                      <input
                        type="color"
                        className="color-swatch-input"
                        style={{ width: '100%' }}
                        value={selectedObject.gradientStart || selectedObject.fill || '#6366f1'}
                        onChange={(e) => update({ gradientStart: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">End</label>
                      <input
                        type="color"
                        className="color-swatch-input"
                        style={{ width: '100%' }}
                        value={selectedObject.gradientEnd || '#ec4899'}
                        onChange={(e) => update({ gradientEnd: e.target.value })}
                      />
                    </div>
                  </div>
                  {selectedObject.fillType === 'linear' && (
                    <div className="field-group" style={{ marginTop: '6px' }}>
                      <label className="field-label">
                        <span>Angle</span>
                        <span className="field-value-mono">{selectedObject.gradientAngle ?? 45}°</span>
                      </label>
                      <input
                        type="range"
                        className="range-slider"
                        min={0}
                        max={360}
                        value={selectedObject.gradientAngle ?? 45}
                        onChange={(e) => update({ gradientAngle: Number(e.target.value) })}
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Stroke / Border */}
          <div className="field-group">
            <label className="field-label">
              <span>{selectedObject.shapeType === 'line' ? 'Line Color & Width' : 'Border / Stroke'}</span>
              <span className="field-value-mono">{selectedObject.strokeWidth || 0}px</span>
            </label>
            <div className="color-control">
              <input
                type="color"
                className="color-swatch-input"
                value={selectedObject.stroke || '#0f172a'}
                onChange={(e) => update({ stroke: e.target.value, strokeWidth: selectedObject.strokeWidth || 3 })}
              />
              <input
                type="range"
                className="range-slider"
                min={selectedObject.shapeType === 'line' ? 1 : 0}
                max={20}
                value={selectedObject.strokeWidth || 0}
                onChange={(e) => update({ strokeWidth: Number(e.target.value), stroke: selectedObject.stroke || '#0f172a' })}
              />
              <EyeDropperButton onPick={(c) => update({ stroke: c, strokeWidth: selectedObject.strokeWidth || 3 })} />
            </div>
          </div>

          {selectedObject.shapeType === 'rect' && (
            <div className="field-group">
              <label className="field-label">
                <span>Corner Radius</span>
                <span className="field-value-mono">{selectedObject.cornerRadius || 0}px</span>
              </label>
              <input
                type="range"
                className="range-slider"
                min={0}
                max={80}
                value={selectedObject.cornerRadius || 0}
                onChange={(e) => update({ cornerRadius: Number(e.target.value) })}
              />
            </div>
          )}

          <div className="field-group">
            <label className="field-label">
              <span>Opacity</span>
              <span className="field-value-mono">{Math.round((selectedObject.opacity ?? 1) * 100)}%</span>
            </label>
            <input
              type="range"
              className="range-slider"
              min={0.05}
              max={1}
              step={0.05}
              value={selectedObject.opacity ?? 1}
              onChange={(e) => update({ opacity: Number(e.target.value) })}
            />
          </div>
        </div>
      )}

      {/* Image Filters & Effects */}
      {selectedObject.type === 'image' && (
        <div className="panel-section">
          <span className="panel-section-title">
            <FiSliders size={11} style={{ marginRight: '5px', verticalAlign: '-1px' }} />
            Filters &amp; Effects
          </span>

          <div className="prop-action-row">
            <button
              type="button"
              className={`btn-secondary ${selectedObject.flipX ? 'btn-active' : ''}`}
              onClick={() => update({ flipX: !selectedObject.flipX })}
            >
              <BsSymmetryVertical size={13} /> Flip H
            </button>
            <button
              type="button"
              className={`btn-secondary ${selectedObject.flipY ? 'btn-active' : ''}`}
              onClick={() => update({ flipY: !selectedObject.flipY })}
            >
              <BsSymmetryHorizontal size={13} /> Flip V
            </button>
          </div>

          <button
            type="button"
            className={`btn-secondary ${selectedObject.grayscale ? 'btn-active' : ''}`}
            style={{ width: '100%' }}
            onClick={() => update({ grayscale: !selectedObject.grayscale })}
          >
            Grayscale {selectedObject.grayscale ? 'On' : 'Off'}
          </button>

          <div className="field-group">
            <label className="field-label">
              <span>Brightness</span>
              <span className="field-value-mono">{Math.round((selectedObject.brightness || 0) * 100)}%</span>
            </label>
            <input type="range" className="range-slider" min={-0.6} max={0.6} step={0.05} value={selectedObject.brightness || 0} onChange={(e) => update({ brightness: Number(e.target.value) })} />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Contrast</span>
              <span className="field-value-mono">{selectedObject.contrast || 0}</span>
            </label>
            <input type="range" className="range-slider" min={-40} max={60} step={2} value={selectedObject.contrast || 0} onChange={(e) => update({ contrast: Number(e.target.value) })} />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Blur</span>
              <span className="field-value-mono">{selectedObject.blurRadius || 0}px</span>
            </label>
            <input type="range" className="range-slider" min={0} max={20} step={1} value={selectedObject.blurRadius || 0} onChange={(e) => update({ blurRadius: Number(e.target.value) })} />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Opacity</span>
              <span className="field-value-mono">{Math.round((selectedObject.opacity ?? 1) * 100)}%</span>
            </label>
            <input type="range" className="range-slider" min={0.05} max={1} step={0.05} value={selectedObject.opacity ?? 1} onChange={(e) => update({ opacity: Number(e.target.value) })} />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Corner Radius</span>
              <span className="field-value-mono">{selectedObject.cornerRadius || 0}px</span>
            </label>
            <input type="range" className="range-slider" min={0} max={100} value={selectedObject.cornerRadius || 0} onChange={(e) => update({ cornerRadius: Number(e.target.value) })} />
          </div>

          <div className="field-group">
            <label className="field-label">Crop / Mask Frame</label>
            <div className="align-btn-row" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
              {[
                { id: 'none', label: 'Off' },
                { id: 'rounded', label: 'Rnd' },
                { id: 'circle', label: 'Cir' },
                { id: 'triangle', label: 'Tri' },
                { id: 'star', label: 'Star' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`align-btn ${(selectedObject.maskShape || 'none') === m.id ? 'active' : ''}`}
                  onClick={() => update({ maskShape: m.id })}
                  title={`Crop to ${m.id}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn-ghost"
            style={{ width: '100%', fontSize: '12px' }}
            onClick={() => update({ brightness: 0, contrast: 0, blurRadius: 0, grayscale: false, flipX: false, flipY: false, maskShape: 'none' })}
          >
            Reset Filters &amp; Crop
          </button>
        </div>
      )}

      {/* Drop Shadow */}
      <div className="panel-section">
        <div className="field-label">
          <span className="panel-section-title">Drop Shadow</span>
          <button
            type="button"
            className={`pill-toggle ${selectedObject.shadowEnabled ? 'active' : ''}`}
            onClick={() => update({ shadowEnabled: !selectedObject.shadowEnabled, shadowBlur: selectedObject.shadowBlur ?? 18 })}
          >
            {selectedObject.shadowEnabled ? 'On' : 'Off'}
          </button>
        </div>
        {selectedObject.shadowEnabled && (
          <div className="field-group">
            <label className="field-label">
              <span>Blur</span>
              <span className="field-value-mono">{selectedObject.shadowBlur ?? 18}px</span>
            </label>
            <input
              type="range"
              className="range-slider"
              min={4}
              max={50}
              value={selectedObject.shadowBlur ?? 18}
              onChange={(e) => update({ shadowBlur: Number(e.target.value) })}
            />
          </div>
        )}
      </div>

      {/* Layer Order */}
      <div className="panel-section">
        <span className="panel-section-title">Layer Order</span>
        <div className="layer-btn-row">
          <button type="button" className="layer-btn" onClick={() => onZIndex('top')} title="Bring to front">
            <FiChevronsUp size={15} /> Front
          </button>
          <button type="button" className="layer-btn" onClick={() => onZIndex('up')} title="Bring forward">
            <FiArrowUp size={15} /> Up
          </button>
          <button type="button" className="layer-btn" onClick={() => onZIndex('down')} title="Send backward">
            <FiArrowDown size={15} /> Down
          </button>
          <button type="button" className="layer-btn" onClick={() => onZIndex('bottom')} title="Send to back">
            <FiChevronsDown size={15} /> Back
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Main Editor Component ---
export default function Editor({ user, onLogout, setPage, designId, initialTemplate }) {
  const [objects, setObjects] = useState([]);
  const [slides, setSlides] = useState([{ id: 'slide-1', name: 'Slide 1', canvasBg: '#ffffff', objects: [] }]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentDesignId, setCurrentDesignId] = useState(designId || null);
  const [history, setHistory] = useState([[]]);
  const [historyStep, setHistoryStep] = useState(0);
  const [title, setTitle] = useState('Untitled Design');
  const [canvasWidth, setCanvasWidth] = useState(800);
  const [canvasHeight, setCanvasHeight] = useState(600);
  const [canvasBg, setCanvasBg] = useState('#ffffff');
  const [zoom, setZoom] = useState(1);
  const [guides, setGuides] = useState({ v: false, h: false });
  const [clipboard, setClipboard] = useState(null);

  // Studio view toggles
  const [showGrid, setShowGrid] = useState(false);
  const [showRulers, setShowRulers] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [magicResize, setMagicResize] = useState(true);

  // Freehand draw mode
  const [drawMode, setDrawMode] = useState(false);
  const [brushColor, setBrushColor] = useState('#6366f1');
  const [brushSize, setBrushSize] = useState(6);
  const [activeStroke, setActiveStroke] = useState(null);

  // Brand Kit & Snapshots
  const [brandColors, setBrandColors] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('matty-brand-colors') || 'null');
      return Array.isArray(saved) && saved.length ? saved : ['#6366f1', '#ec4899', '#10b981', '#0f172a', '#f8fafc'];
    } catch {
      return ['#6366f1', '#ec4899', '#10b981', '#0f172a', '#f8fafc'];
    }
  });
  const [snapshots, setSnapshots] = useState([]);
  const [snapshotName, setSnapshotName] = useState('');

  // QR Code & Chart state
  const [qrInput, setQrInput] = useState('https://matty-design-tool-eight.vercel.app');
  const [qrColor, setQrColor] = useState('#0f172a');
  const [chartTitle, setChartTitle] = useState('Quarterly Growth');
  const [chartType, setChartType] = useState('bar');
  const [chartDark, setChartDark] = useState(false);
  const [chartRows, setChartRows] = useState([
    { label: 'Q1', value: 42 },
    { label: 'Q2', value: 68 },
    { label: 'Q3', value: 55 },
    { label: 'Q4', value: 94 },
  ]);

  // Layers inline rename
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Context menu
  const [contextMenu, setContextMenu] = useState(null);

  // Drawers & Modals
  const [isTemplateOpen, setIsTemplateOpen] = useState(false);
  const [templateCategory, setTemplateCategory] = useState('All');
  const [isLayersOpen, setIsLayersOpen] = useState(false);
  const [isShapesOpen, setIsShapesOpen] = useState(false);
  const [isStickersOpen, setIsStickersOpen] = useState(false);
  const [stickerQuery, setStickerQuery] = useState('');
  const [isBrandOpen, setIsBrandOpen] = useState(false);
  const [isWidgetsOpen, setIsWidgetsOpen] = useState(false);
  const [isSnapshotsOpen, setIsSnapshotsOpen] = useState(false);
  const [isPresentOpen, setIsPresentOpen] = useState(false);
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [dragSlideIdx, setDragSlideIdx] = useState(null);

  const stageRef = useRef();
  const fileInputRef = useRef();
  const exportMenuRef = useRef();
  const toast = useToast();

  // Compute unique document colors
  const documentColors = useMemo(() => {
    const set = new Set();
    objects.forEach((o) => {
      if (o.fill && /^#[0-9a-f]{3,6}$/i.test(o.fill)) set.add(o.fill.toLowerCase());
      if (o.stroke && /^#[0-9a-f]{3,6}$/i.test(o.stroke)) set.add(o.stroke.toLowerCase());
      if (o.gradientStart && /^#[0-9a-f]{3,6}$/i.test(o.gradientStart)) set.add(o.gradientStart.toLowerCase());
      if (o.gradientEnd && /^#[0-9a-f]{3,6}$/i.test(o.gradientEnd)) set.add(o.gradientEnd.toLowerCase());
    });
    return Array.from(set);
  }, [objects]);

  const fitZoomForSize = (w, h) => {
    const availW = Math.max(400, window.innerWidth - 440);
    const availH = Math.max(300, window.innerHeight - 180);
    const fit = Math.min(availW / w, availH / h, 1);
    return Number(Math.max(0.25, fit).toFixed(2));
  };

  const handleCanvasSizeChange = (w, h) => {
    if (magicResize && (w !== canvasWidth || h !== canvasHeight)) {
      const resizedActive = magicResizeObjects(objects, canvasWidth, canvasHeight, w, h);
      const synced = syncSlidesSnapshot(resizedActive, canvasBg).map((s) => ({
        ...s,
        objects: magicResizeObjects(s.objects || [], canvasWidth, canvasHeight, w, h),
      }));
      setSlides(synced);
      setObjects(resizedActive);
      setIsDirty(true);
      toast.info(`Magic Resized to ${w}×${h}`);
    }
    setCanvasWidth(w);
    setCanvasHeight(h);
    setZoom(fitZoomForSize(w, h));
  };

  useEffect(() => {
    const onDocClick = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setIsExportMenuOpen(false);
      }
      setContextMenu(null);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // --- History ---
  const commitObjects = useCallback(
    (newObjects) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyStep + 1);
        return [...sliced, newObjects];
      });
      setHistoryStep((prev) => prev + 1);
      setObjects(newObjects);
      setIsDirty(true);
    },
    [historyStep]
  );

  const handleUndo = useCallback(() => {
    if (historyStep > 0) {
      const nextStep = historyStep - 1;
      setHistoryStep(nextStep);
      setObjects(history[nextStep]);
    }
  }, [historyStep, history]);

  const handleRedo = useCallback(() => {
    if (historyStep < history.length - 1) {
      const nextStep = historyStep + 1;
      setHistoryStep(nextStep);
      setObjects(history[nextStep]);
    }
  }, [historyStep, history]);

  const updateObjectInList = useCallback(
    (updated) => {
      commitObjects(objects.map((obj) => (obj.id === updated.id ? updated : obj)));
    },
    [objects, commitObjects]
  );

  const toggleObjectFlag = useCallback(
    (id, flag) => {
      commitObjects(objects.map((obj) => (obj.id === id ? { ...obj, [flag]: !obj[flag] } : obj)));
    },
    [objects, commitObjects]
  );

  // --- Snap-to-center & optional snap-to-grid ---
  const handleDragSnap = useCallback(
    (obj, x, y) => {
      let nextX = x;
      let nextY = y;

      if (snapToGrid) {
        nextX = Math.round(nextX / GRID_SIZE) * GRID_SIZE;
        nextY = Math.round(nextY / GRID_SIZE) * GRID_SIZE;
      }

      const b = getObjectBounds({ ...obj, x: nextX, y: nextY });
      const objCenterX = b.centered ? nextX : nextX + b.w / 2;
      const objCenterY = b.centered ? nextY : nextY + b.h / 2;
      const canvasCX = canvasWidth / 2;
      const canvasCY = canvasHeight / 2;

      let snapV = false;
      let snapH = false;

      if (Math.abs(objCenterX - canvasCX) <= SNAP_THRESHOLD) {
        nextX = b.centered ? canvasCX : canvasCX - b.w / 2;
        snapV = true;
      }
      if (Math.abs(objCenterY - canvasCY) <= SNAP_THRESHOLD) {
        nextY = b.centered ? canvasCY : canvasCY - b.h / 2;
        snapH = true;
      }

      setGuides((prev) => (prev.v === snapV && prev.h === snapH ? prev : { v: snapV, h: snapH }));
      return { x: nextX, y: nextY };
    },
    [canvasWidth, canvasHeight, snapToGrid]
  );

  const handleDragDone = useCallback(() => {
    setGuides({ v: false, h: false });
  }, []);

  // --- Context Menu ---
  const handleContextMenu = (e, id) => {
    e.evt.preventDefault();
    e.evt.stopPropagation();
    if (id) setSelectedId(id);
    setContextMenu({
      x: Math.min(e.evt.clientX, window.innerWidth - 210),
      y: Math.min(e.evt.clientY, window.innerHeight - 310),
      objectId: id || null,
    });
  };

  // Keep active slide synced inside slides array
  const syncSlidesSnapshot = useCallback(
    (nextObjects = objects, nextBg = canvasBg) =>
      slides.map((s, idx) => (idx === activeSlideIndex ? { ...s, objects: nextObjects, canvasBg: nextBg } : s)),
    [slides, activeSlideIndex, objects, canvasBg]
  );

  // Switch between slides
  const switchSlide = (targetIdx) => {
    if (targetIdx === activeSlideIndex || targetIdx < 0 || targetIdx >= slides.length) return;
    const synced = syncSlidesSnapshot();
    const target = synced[targetIdx];
    setSlides(synced);
    setActiveSlideIndex(targetIdx);
    setObjects(target.objects || []);
    setCanvasBg(target.canvasBg || '#ffffff');
    setHistory([target.objects || []]);
    setHistoryStep(0);
    setSelectedId(null);
  };

  const addSlide = () => {
    const synced = syncSlidesSnapshot();
    const newSlide = {
      id: `slide-${Date.now()}`,
      name: `Slide ${synced.length + 1}`,
      canvasBg,
      objects: [],
    };
    const nextSlides = [...synced, newSlide];
    setSlides(nextSlides);
    setActiveSlideIndex(nextSlides.length - 1);
    setObjects([]);
    setHistory([[]]);
    setHistoryStep(0);
    setSelectedId(null);
    toast.info(`Added Slide ${nextSlides.length}`);
  };

  const duplicateSlide = (idx) => {
    const synced = syncSlidesSnapshot();
    const src = synced[idx];
    if (!src) return;
    const cloned = {
      ...src,
      id: `slide-${Date.now()}`,
      name: `${src.name} Copy`,
      objects: (src.objects || []).map((o, i) => ({ ...o, id: `${o.type}-${Date.now()}-${i}` })),
    };
    const nextSlides = [...synced];
    nextSlides.splice(idx + 1, 0, cloned);
    setSlides(nextSlides);
    setActiveSlideIndex(idx + 1);
    setObjects(cloned.objects);
    setCanvasBg(cloned.canvasBg || '#ffffff');
    setHistory([cloned.objects]);
    setHistoryStep(0);
    setSelectedId(null);
    toast.info('Duplicated slide');
  };

  const deleteSlide = (idx) => {
    if (slides.length <= 1) return;
    const synced = syncSlidesSnapshot();
    const nextSlides = synced.filter((_, i) => i !== idx);
    const nextIdx = Math.min(idx, nextSlides.length - 1);
    setSlides(nextSlides);
    setActiveSlideIndex(nextIdx);
    setObjects(nextSlides[nextIdx].objects || []);
    setCanvasBg(nextSlides[nextIdx].canvasBg || '#ffffff');
    setHistory([nextSlides[nextIdx].objects || []]);
    setHistoryStep(0);
    setSelectedId(null);
  };

  const loadDeckTemplate = (deck) => {
    const clonedSlides = deck.slides.map((s, si) => ({
      id: `slide-${Date.now()}-${si}`,
      name: s.name,
      canvasBg: s.canvasBg || '#ffffff',
      objects: s.objects.map((o, oi) => ({ ...o, id: `${o.type}-${Date.now()}-${si}-${oi}` })),
    }));
    const w = deck.canvasWidth || 1280;
    const h = deck.canvasHeight || 720;
    setSlides(clonedSlides);
    setActiveSlideIndex(0);
    setObjects(clonedSlides[0].objects);
    setCanvasBg(clonedSlides[0].canvasBg);
    setCanvasWidth(w);
    setCanvasHeight(h);
    setHistory([clonedSlides[0].objects]);
    setHistoryStep(0);
    setZoom(fitZoomForSize(w, h));
    setTitle(deck.name);
    setSelectedId(null);
    setIsTemplateOpen(false);
    toast.success(`Loaded "${deck.name}" (${clonedSlides.length} slides)`);
  };

  // --- Load design or initial template ---
  useEffect(() => {
    setCurrentDesignId(designId || null);
    if (designId) {
      axios
        .get(`${API_URL}/designs/${designId}`)
        .then((res) => {
          const data = res.data?.jsonData || {};
          const w = data.canvasWidth || 800;
          const h = data.canvasHeight || 600;
          const loadedSlides =
            Array.isArray(data.slides) && data.slides.length > 0
              ? data.slides
              : [{ id: 'slide-1', name: 'Slide 1', canvasBg: data.canvasBg || '#ffffff', objects: data.objects || [] }];
          const first = loadedSlides[0];
          setSlides(loadedSlides);
          setActiveSlideIndex(0);
          setObjects(first.objects || []);
          setHistory([first.objects || []]);
          setHistoryStep(0);
          setCanvasWidth(w);
          setCanvasHeight(h);
          setCanvasBg(first.canvasBg || data.canvasBg || '#ffffff');
          setSnapshots(Array.isArray(data.snapshots) ? data.snapshots : []);
          setZoom(fitZoomForSize(w, h));
          setTitle(res.data?.title || 'Untitled Design');
          setSelectedId(null);
        })
        .catch((err) => {
          console.error('Failed to load design:', err);
          toast.error('Failed to load design from server.');
        });
    } else if (initialTemplate) {
      const cloned = initialTemplate.objects.map((obj, idx) => ({
        ...obj,
        id: `${obj.type}-${Date.now()}-${idx}`,
      }));
      const w = initialTemplate.canvasWidth || 800;
      const h = initialTemplate.canvasHeight || 600;
      setSlides([{ id: 'slide-1', name: 'Slide 1', canvasBg: '#ffffff', objects: cloned }]);
      setActiveSlideIndex(0);
      setObjects(cloned);
      setHistory([cloned]);
      setHistoryStep(0);
      setCanvasWidth(w);
      setCanvasHeight(h);
      setCanvasBg('#ffffff');
      setZoom(fitZoomForSize(w, h));
      setTitle(initialTemplate.name || 'Untitled Design');
      setSelectedId(null);
    } else {
      setSlides([{ id: 'slide-1', name: 'Slide 1', canvasBg: '#ffffff', objects: [] }]);
      setActiveSlideIndex(0);
      setObjects([]);
      setHistory([[]]);
      setHistoryStep(0);
      setCanvasWidth(800);
      setCanvasHeight(600);
      setCanvasBg('#ffffff');
      setZoom(1);
      setTitle('Untitled Design');
      setSelectedId(null);
    }
  }, [designId, initialTemplate]);

  // --- Add Elements ---
  const addText = () => {
    const newObj = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: Math.round(canvasWidth / 2 - 180),
      y: Math.round(canvasHeight / 2 - 30),
      text: 'Double-click to edit',
      fontSize: 36,
      width: 360,
      align: 'center',
      lineHeight: 1.2,
      letterSpacing: 0,
      fill: '#0f172a',
      fontFamily: 'Helvetica',
      fontStyle: 'bold',
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
  };

  const addRectangle = (rounded = false) => {
    const newObj = {
      id: `rect-${Date.now()}`,
      type: 'shape',
      shapeType: 'rect',
      x: Math.round(canvasWidth / 2 - 90),
      y: Math.round(canvasHeight / 2 - 60),
      width: 180,
      height: 120,
      fill: '#6366f1',
      cornerRadius: rounded ? 24 : 8,
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setIsShapesOpen(false);
  };

  const addCircle = () => {
    const newObj = {
      id: `circle-${Date.now()}`,
      type: 'shape',
      shapeType: 'circle',
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      radius: 70,
      fill: '#ec4899',
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setIsShapesOpen(false);
  };

  const addStar = () => {
    const newObj = {
      id: `star-${Date.now()}`,
      type: 'shape',
      shapeType: 'star',
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      numPoints: 5,
      innerRadius: 32,
      outerRadius: 72,
      fill: '#f59e0b',
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setIsShapesOpen(false);
  };

  const addTriangle = () => {
    const newObj = {
      id: `triangle-${Date.now()}`,
      type: 'shape',
      shapeType: 'triangle',
      x: Math.round(canvasWidth / 2),
      y: Math.round(canvasHeight / 2),
      radius: 72,
      fill: '#10b981',
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setIsShapesOpen(false);
  };

  const addLine = () => {
    const newObj = {
      id: `line-${Date.now()}`,
      type: 'shape',
      shapeType: 'line',
      x: Math.round(canvasWidth / 2 - 120),
      y: Math.round(canvasHeight / 2),
      points: [0, 0, 240, 0],
      stroke: '#0f172a',
      strokeWidth: 4,
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setIsShapesOpen(false);
  };

  const applyTemplate = (tpl) => {
    const cloned = tpl.objects.map((obj, idx) => ({
      ...obj,
      id: `${obj.type}-${Date.now()}-${idx}`,
    }));
    const w = tpl.canvasWidth || 800;
    const h = tpl.canvasHeight || 600;
    commitObjects(cloned);
    setCanvasWidth(w);
    setCanvasHeight(h);
    setCanvasBg('#ffffff');
    setZoom(fitZoomForSize(w, h));
    setTitle(tpl.name);
    setSelectedId(null);
    setIsTemplateOpen(false);
    toast.info(`Applied "${tpl.name}" (${w}×${h})`);
  };

  const deleteById = useCallback(
    (id) => {
      if (!id) return;
      commitObjects(objects.filter((obj) => obj.id !== id));
      if (selectedId === id) setSelectedId(null);
    },
    [objects, selectedId, commitObjects]
  );

  const deleteSelected = useCallback(() => {
    deleteById(selectedId);
  }, [deleteById, selectedId]);

  const copySelected = useCallback(() => {
    if (!selectedId) return;
    const orig = objects.find((o) => o.id === selectedId);
    if (!orig) return;
    setClipboard({ ...orig });
    toast.info('Copied layer');
  }, [selectedId, objects, toast]);

  const pasteClipboard = useCallback(() => {
    if (!clipboard) return;
    const copy = {
      ...clipboard,
      id: `${clipboard.type}-${Date.now()}`,
      x: (clipboard.x || 0) + 24,
      y: (clipboard.y || 0) + 24,
      locked: false,
    };
    commitObjects([...objects, copy]);
    setSelectedId(copy.id);
    setClipboard(copy);
    toast.info('Pasted layer');
  }, [clipboard, objects, commitObjects, toast]);

  const duplicateSelected = useCallback(() => {
    if (!selectedId) return;
    const orig = objects.find((o) => o.id === selectedId);
    if (!orig) return;
    const copy = {
      ...orig,
      id: `${orig.type}-${Date.now()}`,
      x: (orig.x || 0) + 24,
      y: (orig.y || 0) + 24,
      locked: false,
    };
    commitObjects([...objects, copy]);
    setSelectedId(copy.id);
    toast.info('Duplicated layer');
  }, [selectedId, objects, commitObjects, toast]);

  const handleZIndex = (action, targetId = selectedId) => {
    if (!targetId) return;
    const idx = objects.findIndex((o) => o.id === targetId);
    if (idx === -1) return;
    const next = [...objects];
    const [item] = next.splice(idx, 1);

    if (action === 'top') next.push(item);
    else if (action === 'bottom') next.unshift(item);
    else if (action === 'up') next.splice(Math.min(objects.length - 1, idx + 1), 0, item);
    else if (action === 'down') next.splice(Math.max(0, idx - 1), 0, item);

    commitObjects(next);
  };

  const handleAlignCanvas = (direction) => {
    if (!selectedId) return;
    const obj = objects.find((o) => o.id === selectedId);
    if (!obj) return;
    const b = getObjectBounds(obj);
    let patch = {};

    if (direction === 'left') patch.x = b.centered ? b.w / 2 : 0;
    else if (direction === 'center-h') patch.x = b.centered ? canvasWidth / 2 : (canvasWidth - b.w) / 2;
    else if (direction === 'right') patch.x = b.centered ? canvasWidth - b.w / 2 : canvasWidth - b.w;
    else if (direction === 'top') patch.y = b.centered ? b.h / 2 : 0;
    else if (direction === 'center-v') patch.y = b.centered ? canvasHeight / 2 : (canvasHeight - b.h) / 2;
    else if (direction === 'bottom') patch.y = b.centered ? canvasHeight - b.h / 2 : canvasHeight - b.h;

    updateObjectInList({ ...obj, ...patch });
  };

  // --- Save (PUT if existing, POST if new / copy) ---
  const saveDesign = useCallback(
    async (asCopy = false) => {
      if (isSaving || !stageRef.current) return;
      setIsSaving(true);
      const prevSelected = selectedId;
      setSelectedId(null);

      try {
        await new Promise((r) => setTimeout(r, 40));
        const dataURL = stageRef.current.toDataURL({
          pixelRatio: Math.min(1, 800 / canvasWidth) / zoom,
          x: 0,
          y: 0,
          width: canvasWidth * zoom,
          height: canvasHeight * zoom,
        });
        const syncedSlides = syncSlidesSnapshot();
        const payload = {
          title: (asCopy ? `${title.trim() || 'Untitled'} (Copy)` : title.trim()) || 'Untitled Design',
          jsonData: { objects, canvasWidth, canvasHeight, canvasBg, slides: syncedSlides, snapshots },
          thumbnailUrl: dataURL,
        };
        const headers = { Authorization: `Bearer ${user?.token}` };

        if (currentDesignId && !asCopy) {
          await axios.put(`${API_URL}/designs/${currentDesignId}`, payload, { headers });
          setIsDirty(false);
          toast.success('Changes saved');
        } else {
          const res = await axios.post(`${API_URL}/designs`, payload, { headers });
          setCurrentDesignId(res.data?._id || null);
          setIsDirty(false);
          if (asCopy) setTitle(payload.title);
          toast.success(asCopy ? 'Saved as a new copy!' : 'Design saved to your gallery!');
        }
      } catch (error) {
        console.error('Save failed:', error);
        toast.error('Failed to save design.');
      } finally {
        setSelectedId(prevSelected);
        setIsSaving(false);
      }
    },
    [isSaving, selectedId, zoom, title, objects, canvasWidth, canvasHeight, canvasBg, currentDesignId, user, toast]
  );

  // --- Auto-save (every 12s when editing an already-saved design) ---
  useEffect(() => {
    if (!isDirty || !currentDesignId || isSaving || isExporting) return;
    const timer = setTimeout(() => {
      saveDesign(false);
    }, 12000);
    return () => clearTimeout(timer);
  }, [isDirty, currentDesignId, isSaving, isExporting, saveDesign]);

  // --- Share read-only link ---
  const handleShare = async () => {
    if (!currentDesignId) {
      toast.info('Save your design first to create a share link.');
      return;
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?view=${currentDesignId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied to clipboard!');
    } catch {
      toast.info(`Share link: ${shareUrl}`);
    }
  };

  // --- Reorder slides via drag-and-drop ---
  const reorderSlides = (fromIdx, toIdx) => {
    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
    const synced = syncSlidesSnapshot();
    const next = [...synced];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setSlides(next);
    setActiveSlideIndex(toIdx);
    setIsDirty(true);
    toast.info(`Moved slide to position ${toIdx + 1}`);
  };

  // --- Add sticker/icon SVG ---
  const addSticker = (asset) => {
    const newObj = {
      id: `image-${Date.now()}`,
      type: 'image',
      name: asset.name,
      x: Math.round(canvasWidth / 2 - 60),
      y: Math.round(canvasHeight / 2 - 60),
      src: asset.src,
      width: 120,
      height: 120,
      opacity: 1,
      cornerRadius: 0,
      brightness: 0,
      contrast: 0,
      blurRadius: 0,
      grayscale: false,
      flipX: false,
      flipY: false,
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setIsStickersOpen(false);
  };

  // --- Apply one-click Brand Palette to current slide ---
  const applyBrandPalette = (pal) => {
    setCanvasBg(pal.bg);
    const rethemed = objects.map((obj) => {
      if (obj.type === 'text') {
        return { ...obj, fill: pal.text, fontFamily: pal.font || obj.fontFamily };
      }
      if (obj.type === 'shape') {
        if (obj.shapeType === 'line') return { ...obj, stroke: pal.primary };
        if (obj.shapeType === 'circle' || obj.shapeType === 'star') return { ...obj, fill: pal.accent };
        return { ...obj, fill: pal.primary, gradientStart: pal.primary, gradientEnd: pal.accent };
      }
      return obj;
    });
    commitObjects(rethemed);
    toast.success(`Applied "${pal.name}" palette`);
  };

  // --- QR Code generator ---
  const insertQrCode = async () => {
    const val = qrInput.trim();
    if (!val) return;
    try {
      const dataUrl = await QRCode.toDataURL(val, {
        width: 320,
        margin: 2,
        color: { dark: qrColor, light: '#ffffff' },
      });
      const newObj = {
        id: `image-${Date.now()}`,
        type: 'image',
        name: 'QR Code',
        x: Math.round(canvasWidth / 2 - 80),
        y: Math.round(canvasHeight / 2 - 80),
        src: dataUrl,
        width: 160,
        height: 160,
        opacity: 1,
        cornerRadius: 8,
      };
      commitObjects([...objects, newObj]);
      setSelectedId(newObj.id);
      setIsWidgetsOpen(false);
      toast.success('QR code added');
    } catch {
      toast.error('Failed to generate QR code.');
    }
  };

  // --- Chart generator (Bar / Donut / Line) ---
  const insertBarChart = () => {
    const primary = brandColors[0] || '#6366f1';
    const accent = brandColors[1] || '#ec4899';
    const src =
      chartType === 'donut'
        ? buildDonutChartSvg({ title: chartTitle, rows: chartRows, dark: chartDark })
        : chartType === 'line'
        ? buildLineChartSvg({ title: chartTitle, rows: chartRows, primary, dark: chartDark })
        : buildBarChartSvg({ title: chartTitle, rows: chartRows, primary, accent, dark: chartDark });
    const newObj = {
      id: `image-${Date.now()}`,
      type: 'image',
      name: chartTitle || `${chartType} Chart`,
      x: Math.round(canvasWidth / 2 - 220),
      y: Math.round(canvasHeight / 2 - 140),
      src,
      width: 440,
      height: 275,
      opacity: 1,
      cornerRadius: 12,
    };
    commitObjects([...objects, newObj]);
    setSelectedId(newObj.id);
    setSelectedIds([newObj.id]);
    setIsWidgetsOpen(false);
    toast.success(`${chartType.charAt(0).toUpperCase() + chartType.slice(1)} chart inserted`);
  };

  // --- Version Snapshots ---
  const saveSnapshot = () => {
    const label = snapshotName.trim() || `Snapshot ${snapshots.length + 1}`;
    const snap = {
      id: `snap-${Date.now()}`,
      name: label,
      createdAt: new Date().toISOString(),
      canvasWidth,
      canvasHeight,
      slides: syncSlidesSnapshot(),
    };
    setSnapshots((prev) => [snap, ...prev].slice(0, 15));
    setSnapshotName('');
    setIsDirty(true);
    toast.success(`Saved snapshot "${label}"`);
  };

  const restoreSnapshot = (snap) => {
    if (!snap?.slides?.length) return;
    setSlides(snap.slides);
    setActiveSlideIndex(0);
    setCanvasWidth(snap.canvasWidth || canvasWidth);
    setCanvasHeight(snap.canvasHeight || canvasHeight);
    setObjects(snap.slides[0].objects || []);
    setCanvasBg(snap.slides[0].canvasBg || '#ffffff');
    setHistory([snap.slides[0].objects || []]);
    setHistoryStep(0);
    setSelectedId(null);
    setIsDirty(true);
    toast.info(`Restored "${snap.name}"`);
  };

  // --- Freehand drawing handlers ---
  const handleStageMouseDown = (e) => {
    if (drawMode) {
      const pos = stageRef.current?.getPointerPosition();
      if (!pos) return;
      const x = pos.x / zoom;
      const y = pos.y / zoom;
      setActiveStroke({
        id: `draw-${Date.now()}`,
        type: 'shape',
        shapeType: 'freehand',
        name: 'Brush Stroke',
        x: 0,
        y: 0,
        points: [x, y],
        stroke: brushColor,
        strokeWidth: brushSize,
      });
      return;
    }
    checkDeselect(e);
  };

  const handleStageMouseMove = () => {
    if (!drawMode || !activeStroke) return;
    const pos = stageRef.current?.getPointerPosition();
    if (!pos) return;
    const x = pos.x / zoom;
    const y = pos.y / zoom;
    setActiveStroke((prev) => (prev ? { ...prev, points: [...prev.points, x, y] } : null));
  };

  const handleStageMouseUp = () => {
    if (!drawMode || !activeStroke) return;
    if (activeStroke.points.length >= 4) {
      commitObjects([...objects, activeStroke]);
    }
    setActiveStroke(null);
  };

  // --- Advanced Export (supports single-slide images, SVG, multi-page PDF, and real .pptx decks) ---
  const handleRunExport = async ({ format, scale, transparent, quality }) => {
    if (!stageRef.current || isExporting) return;
    setIsExporting(true);
    const prevSelected = selectedId;
    const prevIdx = activeSlideIndex;
    const prevObjects = objects;
    const prevBg = canvasBg;
    const syncedSlides = syncSlidesSnapshot();
    const bgRect = stageRef.current.findOne('.canvas-bg-rect');
    const safeName = (title || 'matty-design').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    setSelectedId(null);

    try {
      const captureCurrent = async (mime = 'image/png', q = quality, hideBg = false) => {
        if (hideBg && bgRect) {
          bgRect.hide();
          bgRect.getLayer()?.batchDraw();
        }
        await new Promise((r) => setTimeout(r, 85));
        const url = stageRef.current.toDataURL({
          mimeType: mime,
          quality: q,
          pixelRatio: scale / zoom,
          x: 0,
          y: 0,
          width: canvasWidth * zoom,
          height: canvasHeight * zoom,
        });
        if (hideBg && bgRect) {
          bgRect.show();
          bgRect.getLayer()?.batchDraw();
        }
        return url;
      };

      if (format === 'svg') {
        downloadSlideSvg({ objects, canvasWidth, canvasHeight, canvasBg }, `${safeName}.svg`);
        toast.success('Exported vector SVG');
      } else if (format === 'zip') {
        const zip = new JSZip();
        for (let i = 0; i < syncedSlides.length; i++) {
          const s = syncedSlides[i];
          setObjects(s.objects || []);
          setCanvasBg(s.canvasBg || '#ffffff');
          setActiveSlideIndex(i);
          await new Promise((r) => setTimeout(r, 110));
          const dataUrl = await captureCurrent('image/png', 1, false);
          const base64 = dataUrl.split(',')[1];
          zip.file(`${safeName}-slide-${String(i + 1).padStart(2, '0')}.png`, base64, { base64: true });
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${safeName}-slides.zip`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1500);
        toast.success(`Exported ZIP (${syncedSlides.length} PNG slides)`);
      } else if (format === 'pptx') {
        await exportEditablePptx({
          slides: syncedSlides,
          canvasWidth,
          canvasHeight,
          title,
        });
        toast.success(`Exported editable PowerPoint (${syncedSlides.length} ${syncedSlides.length === 1 ? 'slide' : 'slides'})`);
      } else if (format === 'pdf') {
        const pdf = new jsPDF({
          orientation: canvasWidth >= canvasHeight ? 'landscape' : 'portrait',
          unit: 'px',
          format: [canvasWidth, canvasHeight],
        });

        for (let i = 0; i < syncedSlides.length; i++) {
          const s = syncedSlides[i];
          setObjects(s.objects || []);
          setCanvasBg(s.canvasBg || '#ffffff');
          setActiveSlideIndex(i);
          await new Promise((r) => setTimeout(r, 110));
          const img = await captureCurrent('image/png', 1, false);
          if (i > 0) pdf.addPage([canvasWidth, canvasHeight], canvasWidth >= canvasHeight ? 'landscape' : 'portrait');
          pdf.addImage(img, 'PNG', 0, 0, canvasWidth, canvasHeight);
        }

        pdf.save(`${safeName}.pdf`);
        toast.success(`Exported PDF (${syncedSlides.length} ${syncedSlides.length === 1 ? 'page' : 'pages'})`);
      } else {
        const mimeType = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
        const dataUrl = await captureCurrent(mimeType, quality, transparent);
        const link = document.createElement('a');
        link.download = `${safeName}.${format === 'jpeg' ? 'jpg' : format}`;
        link.href = dataUrl;
        link.click();
        toast.success(`Exported ${format.toUpperCase()} (${canvasWidth * scale}×${canvasHeight * scale})`);
      }

      setIsExportModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Export failed.');
    } finally {
      setActiveSlideIndex(prevIdx);
      setObjects(prevObjects);
      setCanvasBg(prevBg);
      if (bgRect) {
        bgRect.show();
        bgRect.fill(prevBg);
        bgRect.getLayer()?.batchDraw();
      }
      setSelectedId(prevSelected);
      setIsExporting(false);
    }
  };

  // --- Image Upload ---
  const uploadImageFile = async (file, coords) => {
    const newId = `image-${Date.now()}`;
    const localUrl = URL.createObjectURL(file);
    const x = coords?.x ?? Math.round(canvasWidth / 2 - 120);
    const y = coords?.y ?? Math.round(canvasHeight / 2 - 100);

    const newImageObj = {
      id: newId,
      type: 'image',
      x,
      y,
      src: localUrl,
      width: 240,
      height: 200,
      opacity: 1,
      cornerRadius: 0,
      brightness: 0,
      contrast: 0,
      blurRadius: 0,
      grayscale: false,
      flipX: false,
      flipY: false,
    };

    commitObjects([...objects, newImageObj]);
    setSelectedId(newId);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post(`${API_URL}/upload`, formData, {
        headers: { Authorization: `Bearer ${user?.token}` },
      });
      setObjects((prev) => prev.map((obj) => (obj.id === newId ? { ...obj, src: res.data.url } : obj)));
      toast.success('Image uploaded');
    } catch (err) {
      console.error('Upload failed:', err);
      toast.error('Image upload failed (check Cloudinary keys in .env).');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadImageFile(file);
    e.target.value = null;
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      stageRef.current?.setPointersPositions(e);
      const pointer = stageRef.current?.getPointerPosition();
      const x = pointer ? pointer.x / zoom : canvasWidth / 2 - 120;
      const y = pointer ? pointer.y / zoom : canvasHeight / 2 - 100;
      uploadImageFile(file, { x, y });
    }
  };

  // --- Keyboard Shortcuts (incl. Copy/Paste & Arrow Nudge) ---
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        if (isCmdOpen) setIsCmdOpen(false);
        else if (isTemplateOpen) setIsTemplateOpen(false);
        else if (isExportModalOpen) setIsExportModalOpen(false);
        else if (isShapesOpen) setIsShapesOpen(false);
        else if (isExportMenuOpen) setIsExportMenuOpen(false);
        else if (contextMenu) setContextMenu(null);
        else setSelectedId(null);
        return;
      }

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveDesign(false);
        return;
      }

      if (isTyping) return;

      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && e.shiftKey && e.key.toLowerCase() === 'z') || (mod && e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === 'c' && selectedId) {
        e.preventDefault();
        copySelected();
      } else if (mod && e.key.toLowerCase() === 'v' && clipboard) {
        e.preventDefault();
        pasteClipboard();
      } else if (mod && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateSelected();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedId || selectedIds.length > 0)) {
        e.preventDefault();
        if (selectedIds.length > 1) {
          const setIds = new Set(selectedIds);
          commitObjects(objects.filter((o) => !setIds.has(o.id)));
          setSelectedIds([]);
          setSelectedId(null);
        } else {
          deleteSelected();
        }
      } else if ((selectedId || selectedIds.length > 0) && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const activeSet = new Set(selectedIds.length > 1 ? selectedIds : [selectedId]);
        commitObjects(
          objects.map((o) => (activeSet.has(o.id) && !o.locked ? { ...o, x: (o.x || 0) + dx, y: (o.y || 0) + dy } : o))
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isTemplateOpen,
    isExportModalOpen,
    isShapesOpen,
    isExportMenuOpen,
    contextMenu,
    selectedId,
    objects,
    clipboard,
    saveDesign,
    handleUndo,
    handleRedo,
    copySelected,
    pasteClipboard,
    duplicateSelected,
    deleteSelected,
    updateObjectInList,
  ]);

  const checkDeselect = (e) => {
    if (e.target === e.target.getStage() || e.target.name() === 'canvas-bg-rect') {
      setSelectedId(null);
      setSelectedIds([]);
    }
  };

  const handleSelectObject = (id, evt) => {
    const isShift = Boolean(evt?.evt?.shiftKey || evt?.shiftKey);
    if (isShift) {
      setSelectedIds((prev) => {
        const base = prev.length ? prev : selectedId ? [selectedId] : [];
        const exists = base.includes(id);
        const next = exists ? base.filter((x) => x !== id) : [...base, id];
        setSelectedId(next[next.length - 1] || null);
        return next;
      });
    } else {
      setSelectedId(id);
      setSelectedIds([id]);
    }
  };

  const updateCurrentSlideNotes = (notesText) => {
    setSlides((prev) => prev.map((s, idx) => (idx === activeSlideIndex ? { ...s, notes: notesText } : s)));
    setIsDirty(true);
  };

  const commandActions = [
    { id: 'add-text', label: 'Add Heading Text', group: 'Insert', icon: <FiType size={14} />, run: addText },
    { id: 'add-rect', label: 'Add Rectangle', group: 'Insert', icon: <FiSquare size={14} />, run: () => addRectangle(false) },
    { id: 'add-card', label: 'Add Rounded Card', group: 'Insert', icon: <FiMaximize2 size={14} />, run: () => addRectangle(true) },
    { id: 'add-circle', label: 'Add Circle', group: 'Insert', icon: <FiCircle size={14} />, run: addCircle },
    { id: 'add-star', label: 'Add Star', group: 'Insert', icon: <FiStar size={14} />, run: addStar },
    { id: 'add-triangle', label: 'Add Triangle', group: 'Insert', icon: <FiTriangle size={14} />, run: addTriangle },
    { id: 'add-line', label: 'Add Line', group: 'Insert', icon: <FiMinus size={14} />, run: addLine },
    { id: 'add-slide', label: 'Add New Slide', group: 'Deck', icon: <FiPlus size={14} />, run: addSlide },
    { id: 'present', label: 'Present Slideshow', group: 'Deck', icon: <FiPlay size={14} />, run: () => setIsPresentOpen(true) },
    { id: 'templates', label: 'Browse Templates & PPT Decks', group: 'Open', icon: <FiGrid size={14} />, run: () => setIsTemplateOpen(true) },
    { id: 'widgets', label: 'Open Charts & QR Widgets', group: 'Open', icon: <FiBarChart2 size={14} />, run: () => setIsWidgetsOpen(true) },
    { id: 'brand', label: 'Open Brand Kit & Palettes', group: 'Open', icon: <FiDroplet size={14} />, run: () => setIsBrandOpen(true) },
    { id: 'icons', label: 'Open Icons & Stickers', group: 'Open', icon: <FiSmile size={14} />, run: () => setIsStickersOpen(true) },
    { id: 'draw', label: drawMode ? 'Exit Draw Mode' : 'Enter Freehand Draw Mode', group: 'Tool', icon: <FiEdit3 size={14} />, run: () => setDrawMode((v) => !v) },
    { id: 'grid', label: showGrid ? 'Hide Grid' : 'Show Pixel Grid', group: 'View', icon: <FiGrid size={14} />, run: () => setShowGrid((v) => !v) },
    { id: 'rulers', label: showRulers ? 'Hide Rulers' : 'Show Pixel Rulers', group: 'View', icon: <FiSliders size={14} />, run: () => setShowRulers((v) => !v) },
    { id: 'snap', label: snapToGrid ? 'Disable Snap to Grid' : 'Enable Snap to Grid', group: 'View', icon: <FiMaximize2 size={14} />, run: () => setSnapToGrid((v) => !v) },
    { id: 'save', label: 'Save Design', group: 'File', icon: <FiSave size={14} />, run: () => saveDesign(false) },
    { id: 'share', label: 'Copy Shareable Link', group: 'File', icon: <FiShare2 size={14} />, run: handleShare },
    { id: 'export-modal', label: 'Open Export Options...', group: 'Export', icon: <FiDownload size={14} />, run: () => setIsExportModalOpen(true) },
    { id: 'export-pptx', label: 'Export PowerPoint (.pptx)', group: 'Export', icon: <FiFileText size={14} />, run: () => handleRunExport({ format: 'pptx', scale: 2, transparent: false, quality: 1 }) },
    { id: 'export-zip', label: 'Export All Slides as ZIP', group: 'Export', icon: <FiDownload size={14} />, run: () => handleRunExport({ format: 'zip', scale: 2, transparent: false, quality: 1 }) },
    { id: 'export-svg', label: 'Export Vector SVG', group: 'Export', icon: <FiImage size={14} />, run: () => handleRunExport({ format: 'svg', scale: 1, transparent: false, quality: 1 }) },
  ];

  const selectedObject = objects.find((obj) => obj.id === selectedId);
  const ctxObj = contextMenu?.objectId ? objects.find((o) => o.id === contextMenu.objectId) : null;
  const filteredTemplates =
    templateCategory === 'All'
      ? templates
      : templates.filter((t) => t.category === templateCategory);

  const username = user?.user?.username || 'Creator';
  const initial = username.charAt(0).toUpperCase();

  // Grid lines memo
  const gridLines = useMemo(() => {
    if (!showGrid) return [];
    const lines = [];
    for (let x = GRID_SIZE; x < canvasWidth; x += GRID_SIZE) {
      lines.push({ key: `vx-${x}`, points: [x, 0, x, canvasHeight] });
    }
    for (let y = GRID_SIZE; y < canvasHeight; y += GRID_SIZE) {
      lines.push({ key: `hy-${y}`, points: [0, y, canvasWidth, y] });
    }
    return lines;
  }, [showGrid, canvasWidth, canvasHeight]);

  return (
    <div className="app-container">
      {/* COMMAND PALETTE (Ctrl+K) */}
      <CommandPalette
        isOpen={isCmdOpen}
        onClose={() => setIsCmdOpen(false)}
        actions={commandActions}
      />

      {/* PRESENT / SLIDESHOW MODE */}
      <PresentModal
        isOpen={isPresentOpen}
        onClose={() => setIsPresentOpen(false)}
        slides={syncSlidesSnapshot()}
        initialIndex={activeSlideIndex}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        title={title}
      />

      {/* EXPORT MODAL */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        title={title}
        slideCount={slides.length}
        isExporting={isExporting}
        onExport={handleRunExport}
      />

      {/* RIGHT-CLICK CONTEXT MENU */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {ctxObj ? (
            <>
              <button type="button" className="ctx-item" onClick={() => { copySelected(); setContextMenu(null); }}>
                <FiCopy size={13} /> Copy <span className="ctx-kbd">Ctrl+C</span>
              </button>
              <button type="button" className="ctx-item" disabled={!clipboard} onClick={() => { pasteClipboard(); setContextMenu(null); }}>
                <FiClipboard size={13} /> Paste <span className="ctx-kbd">Ctrl+V</span>
              </button>
              <button type="button" className="ctx-item" onClick={() => { duplicateSelected(); setContextMenu(null); }}>
                <FiCopy size={13} /> Duplicate <span className="ctx-kbd">Ctrl+D</span>
              </button>
              <div className="dropdown-sep" />
              <button type="button" className="ctx-item" onClick={() => { handleZIndex('top', ctxObj.id); setContextMenu(null); }}>
                <FiChevronsUp size={13} /> Bring to Front
              </button>
              <button type="button" className="ctx-item" onClick={() => { handleZIndex('up', ctxObj.id); setContextMenu(null); }}>
                <FiArrowUp size={13} /> Bring Forward
              </button>
              <button type="button" className="ctx-item" onClick={() => { handleZIndex('down', ctxObj.id); setContextMenu(null); }}>
                <FiArrowDown size={13} /> Send Backward
              </button>
              <button type="button" className="ctx-item" onClick={() => { handleZIndex('bottom', ctxObj.id); setContextMenu(null); }}>
                <FiChevronsDown size={13} /> Send to Back
              </button>
              <div className="dropdown-sep" />
              <button type="button" className="ctx-item" onClick={() => { toggleObjectFlag(ctxObj.id, 'locked'); setContextMenu(null); }}>
                {ctxObj.locked ? <FiUnlock size={13} /> : <FiLock size={13} />}
                {ctxObj.locked ? 'Unlock Layer' : 'Lock Layer'}
              </button>
              <button type="button" className="ctx-item" onClick={() => { toggleObjectFlag(ctxObj.id, 'hidden'); setContextMenu(null); }}>
                {ctxObj.hidden ? <FiEye size={13} /> : <FiEyeOff size={13} />}
                {ctxObj.hidden ? 'Show Layer' : 'Hide Layer'}
              </button>
              <div className="dropdown-sep" />
              <button type="button" className="ctx-item danger" onClick={() => { deleteById(ctxObj.id); setContextMenu(null); }}>
                <FiTrash2 size={13} /> Delete <span className="ctx-kbd">Del</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" className="ctx-item" disabled={!clipboard} onClick={() => { pasteClipboard(); setContextMenu(null); }}>
                <FiClipboard size={13} /> Paste <span className="ctx-kbd">Ctrl+V</span>
              </button>
              <button type="button" className="ctx-item" onClick={() => { setShowGrid((v) => !v); setContextMenu(null); }}>
                <FiGrid size={13} /> {showGrid ? 'Hide Grid' : 'Show Grid'}
              </button>
              <button type="button" className="ctx-item" onClick={() => { setShowRulers((v) => !v); setContextMenu(null); }}>
                <FiSliders size={13} /> {showRulers ? 'Hide Rulers' : 'Show Rulers'}
              </button>
            </>
          )}
        </div>
      )}

      {/* TEMPLATE BROWSER MODAL */}
      {isTemplateOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsTemplateOpen(false);
          }}
        >
          <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Templates">
            <div className="modal-header">
              <div>
                <h2>Choose a Template</h2>
                <p>Click any template to load it onto your canvas.</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setIsTemplateOpen(false)} aria-label="Close">
                <FiX size={18} />
              </button>
            </div>

            <div className="modal-filters">
              {['All', 'PPT Decks', ...templateCategories.filter((c) => c !== 'All')].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill ${templateCategory === cat ? 'active' : ''}`}
                  onClick={() => setTemplateCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="modal-body">
              {(templateCategory === 'All' || templateCategory === 'PPT Decks') &&
                deckTemplates.map((deck) => (
                  <button
                    key={deck.id}
                    type="button"
                    className="template-card"
                    onClick={() => loadDeckTemplate(deck)}
                  >
                    <div style={{ position: 'relative' }}>
                      <TemplatePreview
                        template={{
                          id: deck.id,
                          name: deck.name,
                          canvasWidth: deck.canvasWidth,
                          canvasHeight: deck.canvasHeight,
                          objects: [
                            {
                              id: `${deck.id}-bg`,
                              type: 'shape',
                              shapeType: 'rect',
                              x: 0,
                              y: 0,
                              width: deck.canvasWidth,
                              height: deck.canvasHeight,
                              fill: deck.slides[0].canvasBg || '#ffffff',
                            },
                            ...deck.slides[0].objects,
                          ],
                        }}
                      />
                      <span className="deck-count-pill">{deck.slides.length} slides</span>
                    </div>
                    <div className="template-card-meta">
                      <strong>{deck.name}</strong>
                      <span>PPT Deck · {deck.description}</span>
                    </div>
                  </button>
                ))}

              {templateCategory !== 'PPT Decks' &&
                filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="template-card"
                    onClick={() => applyTemplate(tpl)}
                  >
                    <TemplatePreview template={tpl} />
                    <div className="template-card-meta">
                      <strong>{tpl.name}</strong>
                      <span>{tpl.category} · {tpl.description}</span>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* TOP HEADER */}
      <header className="editor-header">
        <div className="header-left">
          <button type="button" className="btn-ghost" onClick={() => setPage('dashboard')} title="Back to Dashboard">
            <FiArrowLeft size={16} />
            <span>Gallery</span>
          </button>
          <div className="divider-v" />
          <BrandMark size={26} />
          <div className="title-input-wrap">
            <input
              type="text"
              className="title-input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setIsDirty(true);
              }}
              aria-label="Design title"
              placeholder="Untitled Design"
            />
            <span className={`save-status-pill ${isSaving ? 'saving' : isDirty ? 'dirty' : currentDesignId ? 'saved' : 'draft'}`}>
              {isSaving ? <span className="save-spinner" /> : <span className="save-dot" />}
              {isSaving ? 'Saving...' : isDirty ? 'Unsaved' : currentDesignId ? 'Saved' : 'Draft'}
            </span>
          </div>
        </div>

        <div className="history-group">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyStep === 0}
            className="icon-btn"
            style={{ width: '30px', height: '28px' }}
            title="Undo (Ctrl+Z)"
          >
            <FiRotateCcw size={14} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyStep >= history.length - 1}
            className="icon-btn"
            style={{ width: '30px', height: '28px' }}
            title="Redo (Ctrl+Shift+Z)"
          >
            <FiRotateCw size={14} />
          </button>
        </div>

        <div className="header-right">
          <button
            type="button"
            className="btn-ghost"
            style={{ height: '34px', padding: '0 8px' }}
            onClick={() => setIsCmdOpen(true)}
            title="Command Palette (Ctrl+K)"
          >
            <FiCommand size={14} />
            <span className="kbd" style={{ fontSize: '9.5px' }}>K</span>
          </button>

          <button
            type="button"
            className="btn-ghost"
            style={{ height: '34px' }}
            onClick={() => setIsPresentOpen(true)}
            title="Present full-screen slideshow"
          >
            <FiPlay size={14} />
            Present
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ width: '34px', height: '34px' }}
            onClick={handleShare}
            title="Copy shareable view link"
          >
            <FiShare2 size={15} />
          </button>

          <button
            type="button"
            onClick={() => saveDesign(false)}
            disabled={isSaving}
            className="btn-secondary"
            style={{ height: '34px' }}
            title={currentDesignId ? 'Save changes (Ctrl+S)' : 'Save design (Ctrl+S)'}
          >
            <FiSave size={14} />
            {isSaving ? 'Saving...' : 'Save'}
          </button>

          <div className="export-menu-wrap" ref={exportMenuRef}>
            <button
              type="button"
              className="btn-primary"
              style={{ height: '34px' }}
              disabled={isExporting}
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
            >
              <FiDownload size={14} />
              {isExporting ? 'Exporting...' : 'Export'}
              <FiChevronDown size={14} />
            </button>

            {isExportMenuOpen && (
              <div className="export-dropdown">
                <button
                  type="button"
                  className="export-option"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    setIsExportModalOpen(true);
                  }}
                >
                  <FiDownload size={16} style={{ color: 'var(--accent-text)' }} />
                  <div className="export-option-text">
                    <strong>Export Options...</strong>
                    <span>PNG, JPEG, WebP, PDF</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="export-option"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    handleRunExport({ format: 'png', scale: 2, transparent: false, quality: 1 });
                  }}
                >
                  <FiImage size={16} style={{ color: '#10b981' }} />
                  <div className="export-option-text">
                    <strong>Quick PNG (2×)</strong>
                    <span>{canvasWidth * 2} × {canvasHeight * 2} px</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="export-option"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    handleRunExport({ format: 'pptx', scale: 2, transparent: false, quality: 1 });
                  }}
                >
                  <FiFileText size={16} style={{ color: '#f97316' }} />
                  <div className="export-option-text">
                    <strong>PowerPoint (.pptx)</strong>
                    <span>Export {slides.length} {slides.length === 1 ? 'slide' : 'slides'}</span>
                  </div>
                </button>
                <button
                  type="button"
                  className="export-option"
                  onClick={() => {
                    setIsExportMenuOpen(false);
                    handleRunExport({ format: 'pdf', scale: 2, transparent: false, quality: 1 });
                  }}
                >
                  <FiFileText size={16} style={{ color: '#f59e0b' }} />
                  <div className="export-option-text">
                    <strong>Quick PDF</strong>
                    <span>{slides.length > 1 ? `${slides.length}-page PDF deck` : 'Print-ready document'}</span>
                  </div>
                </button>
                {currentDesignId && (
                  <>
                    <div className="dropdown-sep" />
                    <button
                      type="button"
                      className="export-option"
                      onClick={() => {
                        setIsExportMenuOpen(false);
                        saveDesign(true);
                      }}
                    >
                      <FiCopy size={16} style={{ color: '#a855f7' }} />
                      <div className="export-option-text">
                        <strong>Save as Copy</strong>
                        <span>Duplicate to gallery</span>
                      </div>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="divider-v" />
          <ThemeToggle />
          <div className="user-pill" title={username} style={{ padding: '0 4px' }}>
            <span className="user-avatar">{initial}</span>
          </div>
          <button type="button" onClick={onLogout} className="icon-btn danger" title="Sign out" aria-label="Sign out">
            <FiLogOut size={16} />
          </button>
        </div>
      </header>

      {/* WORKSPACE */}
      <div
        className="editor-workspace"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {/* LEFT TOOL RAIL */}
        <aside className="toolbar-left">
          <button type="button" className="tool-btn" onClick={() => setIsTemplateOpen(true)} title="Templates">
            <FiGrid size={19} />
            <span>Templates</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${isLayersOpen ? 'active' : ''}`}
            onClick={() => {
              setIsLayersOpen((prev) => !prev);
              setIsShapesOpen(false);
            }}
            title="Toggle Layers"
          >
            <FiLayers size={19} />
            <span>Layers</span>
          </button>

          <div className="rail-divider" />

          <button type="button" className="tool-btn" onClick={addText} title="Add Text">
            <FiType size={19} />
            <span>Text</span>
          </button>
          <button type="button" className="tool-btn" onClick={() => fileInputRef.current?.click()} title="Upload Image">
            <FiUploadCloud size={19} />
            <span>Upload</span>
          </button>

          <div className="rail-divider" />

          <button
            type="button"
            className={`tool-btn ${isShapesOpen ? 'active' : ''}`}
            onClick={() => {
              setIsShapesOpen((prev) => !prev);
              setIsLayersOpen(false);
              setIsStickersOpen(false);
            }}
            title="More Shapes"
          >
            <FiSquare size={18} />
            <span>Shapes</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${isStickersOpen ? 'active' : ''}`}
            onClick={() => {
              setIsStickersOpen((prev) => !prev);
              setIsLayersOpen(false);
              setIsShapesOpen(false);
              setIsBrandOpen(false);
              setIsWidgetsOpen(false);
              setIsSnapshotsOpen(false);
              setDrawMode(false);
            }}
            title="Icons & Stickers"
          >
            <FiSmile size={18} />
            <span>Icons</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${drawMode ? 'active' : ''}`}
            onClick={() => {
              setDrawMode((prev) => !prev);
              setSelectedId(null);
            }}
            title="Freehand Draw / Brush"
          >
            <FiEdit3 size={18} />
            <span>Draw</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${isWidgetsOpen ? 'active' : ''}`}
            onClick={() => {
              setIsWidgetsOpen((prev) => !prev);
              setIsLayersOpen(false);
              setIsShapesOpen(false);
              setIsStickersOpen(false);
              setIsBrandOpen(false);
              setIsSnapshotsOpen(false);
              setDrawMode(false);
            }}
            title="Charts & QR Codes"
          >
            <FiBarChart2 size={18} />
            <span>Widgets</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${isBrandOpen ? 'active' : ''}`}
            onClick={() => {
              setIsBrandOpen((prev) => !prev);
              setIsLayersOpen(false);
              setIsShapesOpen(false);
              setIsStickersOpen(false);
              setIsWidgetsOpen(false);
              setIsSnapshotsOpen(false);
              setDrawMode(false);
            }}
            title="Brand Kit & Themes"
          >
            <FiDroplet size={18} />
            <span>Brand</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${isSnapshotsOpen ? 'active' : ''}`}
            onClick={() => {
              setIsSnapshotsOpen((prev) => !prev);
              setIsLayersOpen(false);
              setIsShapesOpen(false);
              setIsStickersOpen(false);
              setIsBrandOpen(false);
              setIsWidgetsOpen(false);
              setDrawMode(false);
            }}
            title="Version Snapshots"
          >
            <FiBookmark size={18} />
            <span>Versions</span>
          </button>
          <button type="button" className="tool-btn" onClick={addCircle} title="Add Circle">
            <FiCircle size={18} />
            <span>Circle</span>
          </button>
          <button type="button" className="tool-btn" onClick={addStar} title="Add Star">
            <FiStar size={18} />
            <span>Star</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: 'none' }}
            accept="image/*"
          />
        </aside>

        {/* SHAPES DRAWER */}
        {isShapesOpen && (
          <aside className="layers-drawer">
            <div className="drawer-header">
              <span>Shapes &amp; Elements</span>
              <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsShapesOpen(false)}>
                <FiX size={14} />
              </button>
            </div>
            <div className="shapes-grid">
              <button type="button" className="shape-tile" onClick={() => addRectangle(false)}>
                <FiSquare size={22} /><span>Rectangle</span>
              </button>
              <button type="button" className="shape-tile" onClick={() => addRectangle(true)}>
                <FiMaximize2 size={20} /><span>Card</span>
              </button>
              <button type="button" className="shape-tile" onClick={addCircle}>
                <FiCircle size={22} /><span>Circle</span>
              </button>
              <button type="button" className="shape-tile" onClick={addTriangle}>
                <FiTriangle size={22} /><span>Triangle</span>
              </button>
              <button type="button" className="shape-tile" onClick={addStar}>
                <FiStar size={22} /><span>Star</span>
              </button>
              <button type="button" className="shape-tile" onClick={addLine}>
                <FiMinus size={22} /><span>Line</span>
              </button>
            </div>
          </aside>
        )}

        {/* ICONS & STICKERS DRAWER */}
        {isStickersOpen && (
          <aside className="layers-drawer">
            <div className="drawer-header">
              <span>Icons &amp; Stickers</span>
              <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsStickersOpen(false)}>
                <FiX size={14} />
              </button>
            </div>
            <div style={{ padding: '10px 10px 4px' }}>
              <input
                type="text"
                className="form-input"
                style={{ height: '32px', fontSize: '12px' }}
                placeholder="Search icons..."
                value={stickerQuery}
                onChange={(e) => setStickerQuery(e.target.value)}
              />
            </div>
            <div className="shapes-grid" style={{ overflowY: 'auto' }}>
              {stickerAssets
                .filter((a) => {
                  const q = stickerQuery.trim().toLowerCase();
                  return !q || a.name.toLowerCase().includes(q) || a.tags.includes(q);
                })
                .map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    className="shape-tile"
                    style={{ height: '72px' }}
                    onClick={() => addSticker(asset)}
                    title={`Add ${asset.name}`}
                  >
                    <img src={asset.src} alt={asset.name} style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
                    <span style={{ fontSize: '10px' }}>{asset.name}</span>
                  </button>
                ))}
            </div>
          </aside>
        )}

        {/* BRAND KIT & THEME PALETTES DRAWER */}
        {isBrandOpen && (
          <aside className="layers-drawer">
            <div className="drawer-header">
              <span>Brand Kit</span>
              <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsBrandOpen(false)}>
                <FiX size={14} />
              </button>
            </div>
            <div className="panel-scroll" style={{ padding: '12px', gap: '14px' }}>
              <div className="field-group">
                <span className="panel-section-title">My Brand Colors</span>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {brandColors.map((c, idx) => (
                    <input
                      key={idx}
                      type="color"
                      className="color-swatch-input"
                      style={{ width: '32px', height: '30px' }}
                      value={c}
                      onChange={(e) => {
                        const next = brandColors.map((col, i) => (i === idx ? e.target.value : col));
                        setBrandColors(next);
                        try { localStorage.setItem('matty-brand-colors', JSON.stringify(next)); } catch {}
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="field-group">
                <span className="panel-section-title">One-Click Themes</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {brandPalettes.map((pal) => (
                    <button
                      key={pal.id}
                      type="button"
                      className="palette-card"
                      onClick={() => applyBrandPalette(pal)}
                    >
                      <span className="palette-name">{pal.name}</span>
                      <div className="palette-swatches">
                        {[pal.bg, pal.text, pal.primary, pal.accent].map((col, i) => (
                          <span key={i} style={{ background: col }} />
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* WIDGETS DRAWER (QR CODE + BAR CHART) */}
        {isWidgetsOpen && (
          <aside className="layers-drawer">
            <div className="drawer-header">
              <span>Widgets</span>
              <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsWidgetsOpen(false)}>
                <FiX size={14} />
              </button>
            </div>
            <div className="panel-scroll" style={{ padding: '12px', gap: '16px' }}>
              <div className="panel-section" style={{ paddingBottom: '14px' }}>
                <span className="panel-section-title">QR Code Generator</span>
                <input
                  type="text"
                  className="form-input"
                  style={{ fontSize: '12px' }}
                  placeholder="https://..."
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                />
                <div className="color-control">
                  <input type="color" className="color-swatch-input" value={qrColor} onChange={(e) => setQrColor(e.target.value)} />
                  <button type="button" className="btn-primary" style={{ flex: 1, height: '32px', fontSize: '12px' }} onClick={insertQrCode}>
                    Insert QR Code
                  </button>
                </div>
              </div>

              <div className="panel-section">
                <div className="field-label">
                  <span className="panel-section-title">Data Chart</span>
                  <button type="button" className={`pill-toggle ${chartDark ? 'active' : ''}`} onClick={() => setChartDark((v) => !v)}>
                    {chartDark ? 'Dark' : 'Light'}
                  </button>
                </div>
                <div className="scale-btn-row">
                  {['bar', 'donut', 'line'].map((ct) => (
                    <button
                      key={ct}
                      type="button"
                      className={`align-btn ${chartType === ct ? 'active' : ''}`}
                      style={{ textTransform: 'capitalize', fontFamily: 'var(--font-sans)' }}
                      onClick={() => setChartType(ct)}
                    >
                      {ct}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  className="form-input"
                  style={{ fontSize: '12px' }}
                  placeholder="Chart title"
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {chartRows.map((row, i) => (
                    <div key={i} style={{ display: 'flex', gap: '5px' }}>
                      <input
                        className="form-input"
                        style={{ width: '58%', padding: '5px 7px', fontSize: '12px' }}
                        value={row.label}
                        onChange={(e) => setChartRows((rs) => rs.map((r, ri) => (ri === i ? { ...r, label: e.target.value } : r)))}
                      />
                      <input
                        type="number"
                        className="form-input mono"
                        style={{ width: '42%', padding: '5px 7px', fontSize: '12px' }}
                        value={row.value}
                        onChange={(e) => setChartRows((rs) => rs.map((r, ri) => (ri === i ? { ...r, value: Number(e.target.value) } : r)))}
                      />
                    </div>
                  ))}
                </div>
                <button type="button" className="btn-primary" style={{ width: '100%', height: '32px', fontSize: '12px' }} onClick={insertBarChart}>
                  Insert {chartType.charAt(0).toUpperCase() + chartType.slice(1)} Chart
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* VERSION SNAPSHOTS DRAWER */}
        {isSnapshotsOpen && (
          <aside className="layers-drawer">
            <div className="drawer-header">
              <span>Snapshots ({snapshots.length})</span>
              <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsSnapshotsOpen(false)}>
                <FiX size={14} />
              </button>
            </div>
            <div className="panel-scroll" style={{ padding: '12px', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ height: '32px', fontSize: '12px' }}
                  placeholder="e.g. v1 Hero"
                  value={snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                />
                <button type="button" className="btn-primary" style={{ height: '32px', padding: '0 10px', fontSize: '12px' }} onClick={saveSnapshot}>
                  Save
                </button>
              </div>
              {snapshots.length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, textAlign: 'center', padding: '12px 0' }}>
                  No snapshots yet. Save a checkpoint before big edits!
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {snapshots.map((snap) => (
                    <div key={snap.id} className="snapshot-card">
                      <div>
                        <strong>{snap.name}</strong>
                        <span>{snap.slides?.length || 1} slide(s) · {new Date(snap.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button type="button" className="btn-secondary" style={{ height: '26px', padding: '0 8px', fontSize: '11px' }} onClick={() => restoreSnapshot(snap)}>
                          Restore
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          style={{ width: '26px', height: '26px' }}
                          onClick={() => {
                            setSnapshots((prev) => prev.filter((s) => s.id !== snap.id));
                            setIsDirty(true);
                          }}
                        >
                          <FiTrash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* COLLAPSIBLE LAYERS DRAWER (visibility, lock, double-click rename) */}
        {isLayersOpen && (
          <aside className="layers-drawer">
            <div className="drawer-header">
              <span>Layers ({objects.length})</span>
              <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsLayersOpen(false)}>
                <FiX size={14} />
              </button>
            </div>
            <div className="layers-list">
              {objects.length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '12px', margin: 0, textAlign: 'center' }}>
                  No layers yet. Add text, shapes, or images from the left rail.
                </p>
              ) : (
                [...objects].reverse().map((obj, idx) => {
                  const realIndex = objects.length - 1 - idx;
                  const label = getLayerLabel(obj, realIndex);
                  return (
                    <div
                      key={obj.id}
                      className={`layer-item ${selectedId === obj.id ? 'selected' : ''} ${obj.hidden ? 'is-hidden' : ''}`}
                      onClick={() => setSelectedId(obj.id)}
                      onDoubleClick={() => {
                        setRenamingId(obj.id);
                        setRenameDraft(label);
                      }}
                    >
                      {getLayerIcon(obj)}
                      {renamingId === obj.id ? (
                        <input
                          type="text"
                          className="layer-rename-input"
                          value={renameDraft}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => {
                            updateObjectInList({ ...obj, name: renameDraft.trim() });
                            setRenamingId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              updateObjectInList({ ...obj, name: renameDraft.trim() });
                              setRenamingId(null);
                            }
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                        />
                      ) : (
                        <span className="layer-label" title="Double-click to rename">
                          {label}
                        </span>
                      )}

                      <div className="layer-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`layer-mini-btn ${obj.hidden ? 'active' : ''}`}
                          onClick={() => toggleObjectFlag(obj.id, 'hidden')}
                          title={obj.hidden ? 'Show layer' : 'Hide layer'}
                        >
                          {obj.hidden ? <FiEyeOff size={12} /> : <FiEye size={12} />}
                        </button>
                        <button
                          type="button"
                          className={`layer-mini-btn ${obj.locked ? 'active' : ''}`}
                          onClick={() => toggleObjectFlag(obj.id, 'locked')}
                          title={obj.locked ? 'Unlock layer' : 'Lock layer'}
                        >
                          {obj.locked ? <FiLock size={12} /> : <FiUnlock size={12} />}
                        </button>
                        <button
                          type="button"
                          className="layer-mini-btn danger"
                          onClick={() => deleteById(obj.id)}
                          title="Delete layer"
                        >
                          <FiTrash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* CENTER CANVAS */}
        <main className="canvas-area">
          {isDraggingFile && (
            <div className="drop-overlay">
              <FiUploadCloud size={32} />
              <span>Drop image to place on canvas</span>
            </div>
          )}

          <div className="canvas-ruler-wrap">
            {showRulers && <Rulers width={canvasWidth} height={canvasHeight} zoom={zoom} />}

            <div className="canvas-stage-frame">
              <Stage
                width={canvasWidth * zoom}
                height={canvasHeight * zoom}
                scaleX={zoom}
                scaleY={zoom}
                style={{ cursor: drawMode ? 'crosshair' : 'default' }}
                onMouseDown={handleStageMouseDown}
                onMouseMove={handleStageMouseMove}
                onMouseUp={handleStageMouseUp}
                onTouchStart={handleStageMouseDown}
                onTouchMove={handleStageMouseMove}
                onTouchEnd={handleStageMouseUp}
                onContextMenu={(e) => {
                  if (e.target === e.target.getStage() || e.target.name() === 'canvas-bg-rect') {
                    handleContextMenu(e, null);
                  }
                }}
                ref={stageRef}
              >
                <Layer>
                  <KonvaRect
                    name="canvas-bg-rect"
                    x={0}
                    y={0}
                    width={canvasWidth}
                    height={canvasHeight}
                    fill={canvasBg}
                  />

                  {objects.map((obj) => {
                    const props = {
                      key: obj.id,
                      isSelected: obj.id === selectedId || selectedIds.includes(obj.id),
                      onSelect: (evt) => handleSelectObject(obj.id, evt),
                      onChange: updateObjectInList,
                      onDragSnap: handleDragSnap,
                      onDragDone: handleDragDone,
                      onContextMenu: handleContextMenu,
                    };
                    if (obj.type === 'image') return <URLImage {...props} shapeProps={obj} />;
                    if (obj.type === 'text') return <TextNode {...props} shapeProps={obj} />;
                    if (obj.type === 'shape') return <ShapeNode {...props} shapeProps={obj} />;
                    return null;
                  })}

                  {/* Live freehand stroke preview */}
                  {activeStroke && (
                    <KonvaLine
                      points={activeStroke.points}
                      stroke={activeStroke.stroke}
                      strokeWidth={activeStroke.strokeWidth}
                      lineCap="round"
                      lineJoin="round"
                      tension={0.45}
                      listening={false}
                    />
                  )}

                  {/* Optional pixel grid overlay (never included in exports) */}
                  {showGrid &&
                    !isExporting &&
                    gridLines.map((gl) => (
                      <KonvaLine
                        key={gl.key}
                        points={gl.points}
                        stroke="rgba(99, 102, 241, 0.22)"
                        strokeWidth={1 / zoom}
                        listening={false}
                      />
                    ))}

                  {/* Smart snap-to-center guidelines */}
                  {guides.v && (
                    <KonvaLine
                      points={[canvasWidth / 2, 0, canvasWidth / 2, canvasHeight]}
                      stroke="#ec4899"
                      strokeWidth={1.5 / zoom}
                      dash={[6 / zoom, 5 / zoom]}
                      listening={false}
                    />
                  )}
                  {guides.h && (
                    <KonvaLine
                      points={[0, canvasHeight / 2, canvasWidth, canvasHeight / 2]}
                      stroke="#ec4899"
                      strokeWidth={1.5 / zoom}
                      dash={[6 / zoom, 5 / zoom]}
                      listening={false}
                    />
                  )}
                </Layer>
              </Stage>
            </div>
          </div>

          {/* FLOATING BRUSH TOOLBAR (visible in Draw mode) */}
          {drawMode && (
            <div className="brush-bar">
              <FiEdit3 size={14} style={{ color: 'var(--accent-text)' }} />
              <span style={{ fontSize: '11.5px', fontWeight: 600 }}>Draw Mode</span>
              <input type="color" className="color-swatch-input" style={{ width: '28px', height: '26px' }} value={brushColor} onChange={(e) => setBrushColor(e.target.value)} />
              <input type="range" className="range-slider" style={{ width: '90px' }} min={1} max={32} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} />
              <span className="field-value-mono">{brushSize}px</span>
              <button type="button" className="btn-primary" style={{ height: '26px', padding: '0 10px', fontSize: '11.5px' }} onClick={() => setDrawMode(false)}>
                Done
              </button>
            </div>
          )}

          {/* FLOATING ZOOM & VIEW BAR */}
          <div className="zoom-bar">
            <button
              type="button"
              className="icon-btn"
              style={{ width: '28px', height: '28px' }}
              onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
              title="Zoom out"
            >
              <FiMinus size={14} />
            </button>
            <button
              type="button"
              className="zoom-readout"
              onClick={() => setZoom(fitZoomForSize(canvasWidth, canvasHeight))}
              title="Fit to screen"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: '28px', height: '28px' }}
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
              title="Zoom in"
            >
              <FiPlus size={14} />
            </button>

            <div className="divider-v" style={{ height: '16px' }} />

            <button
              type="button"
              className={`zoom-pill-btn ${showGrid ? 'active' : ''}`}
              onClick={() => setShowGrid((v) => !v)}
              title="Toggle pixel grid"
            >
              Grid
            </button>
            <button
              type="button"
              className={`zoom-pill-btn ${showRulers ? 'active' : ''}`}
              onClick={() => setShowRulers((v) => !v)}
              title="Toggle rulers"
            >
              Rulers
            </button>
            <button
              type="button"
              className={`zoom-pill-btn ${snapToGrid ? 'active' : ''}`}
              onClick={() => setSnapToGrid((v) => !v)}
              title="Snap dragging to 20px grid"
            >
              Snap
            </button>

            <div className="divider-v" style={{ height: '16px' }} />
            <span className="zoom-meta">{canvasWidth}×{canvasHeight}</span>
          </div>

          {/* MULTI-SLIDE FILMSTRIP BAR */}
          <div className="slide-strip">
            <div className="slide-strip-list">
              {slides.map((s, idx) => {
                const isActive = idx === activeSlideIndex;
                const previewObjects = isActive ? objects : s.objects || [];
                const previewBg = isActive ? canvasBg : s.canvasBg || '#ffffff';
                return (
                  <div
                    key={s.id}
                    draggable
                    onDragStart={() => setDragSlideIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      reorderSlides(dragSlideIdx, idx);
                      setDragSlideIdx(null);
                    }}
                    onDragEnd={() => setDragSlideIdx(null)}
                    className={`slide-thumb-card ${isActive ? 'active' : ''}`}
                    onClick={() => switchSlide(idx)}
                    title={`${s.name || `Slide ${idx + 1}`} (drag to reorder)`}
                  >
                    <span className="slide-thumb-num">{idx + 1}</span>
                    <div className="slide-thumb-svg">
                      <TemplatePreview
                        template={{
                          id: s.id,
                          name: s.name,
                          canvasWidth,
                          canvasHeight,
                          objects: [
                            { id: `bg-${s.id}`, type: 'shape', shapeType: 'rect', x: 0, y: 0, width: canvasWidth, height: canvasHeight, fill: previewBg },
                            ...previewObjects,
                          ],
                        }}
                      />
                    </div>
                    <div className="slide-thumb-actions" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => duplicateSlide(idx)} title="Duplicate slide">
                        <FiCopy size={10} />
                      </button>
                      {slides.length > 1 && (
                        <button type="button" className="danger" onClick={() => deleteSlide(idx)} title="Delete slide">
                          <FiTrash2 size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <button type="button" className="slide-add-btn" onClick={addSlide} title="Add new slide">
                <FiPlus size={16} />
                <span>Slide</span>
              </button>

              <button
                type="button"
                className={`slide-add-btn ${isNotesOpen ? 'is-active' : ''}`}
                style={{ width: '74px' }}
                onClick={() => setIsNotesOpen((v) => !v)}
                title="Toggle speaker notes for this slide"
              >
                <FiFileText size={14} />
                <span>Notes</span>
              </button>
            </div>
          </div>

          {/* SPEAKER NOTES DRAWER */}
          {isNotesOpen && (
            <div className="speaker-notes-drawer">
              <div className="speaker-notes-head">
                <span>Speaker Notes — Slide {activeSlideIndex + 1}</span>
                <button type="button" className="icon-btn" style={{ width: '24px', height: '24px' }} onClick={() => setIsNotesOpen(false)}>
                  <FiX size={13} />
                </button>
              </div>
              <textarea
                className="form-input"
                rows={2}
                placeholder="Add talking points for Present Mode..."
                value={slides[activeSlideIndex]?.notes || ''}
                onChange={(e) => updateCurrentSlideNotes(e.target.value)}
              />
            </div>
          )}
        </main>

        {/* RIGHT PROPERTIES PANEL */}
        <aside className="properties-panel">
          <div className="panel-header">
            <span>Properties</span>
            {selectedObject && (
              <span className="type-badge">
                {selectedObject.type === 'shape' ? selectedObject.shapeType : selectedObject.type}
              </span>
            )}
          </div>
          <PropertiesPanel
            selectedObject={selectedObject}
            documentColors={documentColors}
            onUpdateObject={updateObjectInList}
            onZIndex={handleZIndex}
            onAlignCanvas={handleAlignCanvas}
            onDuplicate={duplicateSelected}
            onDelete={deleteSelected}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            magicResize={magicResize}
            onToggleMagicResize={() => setMagicResize((v) => !v)}
            onCanvasSizeChange={handleCanvasSizeChange}
            canvasBg={canvasBg}
            onCanvasBgChange={setCanvasBg}
            onAddText={addText}
            onAddRect={() => addRectangle(false)}
            onAddCircle={addCircle}
            onAddStar={addStar}
          />
        </aside>
      </div>
    </div>
  );
}
