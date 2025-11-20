import React, { useState, useEffect, useRef } from 'react';
import { X, Minus, Square, Maximize2 } from 'lucide-react';
import { useOS } from '../contexts/OSContext';
import { WindowState } from '../types';

interface WindowFrameProps {
  window: WindowState;
  children: React.ReactNode;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({ window, children }) => {
  const { focusWindow, closeWindow, toggleMinimize, toggleMaximize, updateWindowPosition, activeWindowId } = useOS();
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  const isActive = activeWindowId === window.id;

  const handleMouseDown = (e: React.MouseEvent) => {
    if (window.isMaximized) return;
    e.stopPropagation();
    focusWindow(window.id);
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - window.x,
      y: e.clientY - window.y
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        updateWindowPosition(window.id, e.clientX - dragOffset.x, e.clientY - dragOffset.y);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, window.id, updateWindowPosition]);

  if (window.isMinimized) return null;

  const style: React.CSSProperties = window.isMaximized
    ? {
        top: 0,
        left: 0,
        width: '100%',
        height: 'calc(100% - 48px)', // Minus taskbar
        zIndex: window.zIndex,
        borderRadius: 0,
      }
    : {
        top: window.y,
        left: window.x,
        width: window.width,
        height: window.height,
        zIndex: window.zIndex,
      };

  return (
    <div
      className={`absolute flex flex-col bg-white/90 dark:bg-slate-900/95 backdrop-blur-xl rounded-lg shadow-2xl border border-white/20 overflow-hidden transition-opacity duration-200 ${isActive ? 'shadow-blue-500/20 ring-1 ring-blue-500/30' : 'opacity-90'}`}
      style={style}
      onMouseDown={() => focusWindow(window.id)}
    >
      {/* Title Bar */}
      <div
        className="h-10 flex items-center justify-between px-3 bg-gray-100/50 dark:bg-slate-800/50 border-b border-gray-200/50 dark:border-slate-700 select-none cursor-default"
        onMouseDown={handleMouseDown}
        onDoubleClick={() => toggleMaximize(window.id)}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{window.title}</span>
        </div>
        <div className="flex items-center gap-1" onMouseDown={e => e.stopPropagation()}>
          <button
            onClick={() => toggleMinimize(window.id)}
            className="p-1.5 hover:bg-gray-200 dark:hover:bg-slate-700 rounded transition-colors text-gray-500 dark:text-gray-400"
          >
            <Minus size={14} />
          </button>
          <button
            onClick={() => toggleMaximize(window.id)}
            className="p-1.5 hover:bg-gray-200 dark:hover:bg-slate-700 rounded transition-colors text-gray-500 dark:text-gray-400"
          >
            {window.isMaximized ? <Maximize2 size={14} /> : <Square size={12} />}
          </button>
          <button
            onClick={() => closeWindow(window.id)}
            className="p-1.5 hover:bg-red-500 hover:text-white rounded transition-colors text-gray-500 dark:text-gray-400"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-hidden relative">
        {children}
      </div>
    </div>
  );
};
