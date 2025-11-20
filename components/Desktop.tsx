import React, { useState, useRef, useEffect } from 'react';
import { useOS } from '../contexts/OSContext';
import { Taskbar } from './Taskbar';
import { WindowFrame } from './WindowFrame';
import { GeminiAssistant } from '../apps/GeminiAssistant';
import { AIAssistantApp } from '../apps/AIAssistantApp';
import { FileExplorer } from '../apps/FileExplorer';
import { TextPad } from '../apps/TextPad';
import { Browser } from '../apps/Browser';
import { Terminal } from '../apps/Terminal';
import { Camera } from '../apps/Camera';
import { ScreenRecorder } from '../apps/ScreenRecorder';
import { MediaPlayer } from '../apps/MediaPlayer';
import { Settings } from '../apps/Settings';
import { CoderIDE } from '../apps/CoderIDE';
import { TerminalSquare, FileText, Sparkles, Globe, FilePlus, FolderPlus, RefreshCw, Settings as SettingsIcon, Image, Camera as CameraIcon, Video, Music, Code, Bot } from 'lucide-react';

// Registry of Apps
const APPS: Record<string, React.FC<any>> = {
  'assistant': GeminiAssistant, // Keep old sidebar assistant registered for legacy
  'ai-assistant-app': AIAssistantApp, // New Full App
  'explorer': FileExplorer,
  'textpad': TextPad,
  'browser': Browser,
  'terminal': Terminal,
  'camera': Camera,
  'recorder': ScreenRecorder,
  'media-player': MediaPlayer,
  'settings': Settings,
  'coder': CoderIDE,
};

interface SelectionBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  active: boolean;
}

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
}

export const Desktop: React.FC = () => {
  const { wallpaper, windows, fileSystem, openApp, createFile, setWallpaper } = useOS();
  const [selection, setSelection] = useState<SelectionBox>({ startX: 0, startY: 0, currentX: 0, currentY: 0, active: false });
  const [selectedIcons, setSelectedIcons] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 });
  
  const desktopRef = useRef<HTMLDivElement>(null);
  const iconRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Get desktop files and merge with shortcuts
  const desktopFiles = fileSystem['desktop']?.children?.map(id => fileSystem[id]) || [];
  const shortcuts = [
    { id: 'shortcut-assistant-app', name: 'AI Assistant', type: 'app', appId: 'ai-assistant-app', icon: Bot },
    { id: 'shortcut-coder', name: 'Coder IDE', type: 'app', appId: 'coder', icon: Code },
    { id: 'shortcut-browser', name: 'Browser', type: 'app', appId: 'browser', icon: Globe },
    { id: 'shortcut-terminal', name: 'Terminal', type: 'app', appId: 'terminal', icon: TerminalSquare },
    { id: 'shortcut-explorer', name: 'Files', type: 'app', appId: 'explorer', icon: FileText },
    { id: 'shortcut-media', name: 'Media Player', type: 'app', appId: 'media-player', icon: Music },
  ];

  const allIcons = [...shortcuts, ...desktopFiles.map(f => ({ ...f, appId: f.type === 'file' ? 'textpad' : 'explorer' }))];

  // --- Drag Selection Logic ---

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target !== desktopRef.current) return; // Only trigger on background
    if (e.button !== 0) return; // Only Left Click

    setContextMenu({ ...contextMenu, visible: false });
    setSelection({ startX: e.clientX, startY: e.clientY, currentX: e.clientX, currentY: e.clientY, active: true });
    setSelectedIcons(new Set());
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!selection.active) return;

    setSelection(prev => ({ ...prev, currentX: e.clientX, currentY: e.clientY }));

    // Calculate intersection with icons
    const boxLeft = Math.min(selection.startX, e.clientX);
    const boxTop = Math.min(selection.startY, e.clientY);
    const boxRight = Math.max(selection.startX, e.clientX);
    const boxBottom = Math.max(selection.startY, e.clientY);

    const newSelected = new Set<string>();
    
    iconRefs.current.forEach((el, id) => {
      const rect = el.getBoundingClientRect();
      // Simple AABB intersection
      if (rect.left < boxRight && rect.right > boxLeft && rect.top < boxBottom && rect.bottom > boxTop) {
        newSelected.add(id);
      }
    });
    setSelectedIcons(newSelected);
  };

  const handleMouseUp = () => {
    setSelection(prev => ({ ...prev, active: false }));
  };

  // --- Context Menu Logic ---

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY });
  };

  const handleContextAction = (action: string) => {
    setContextMenu({ ...contextMenu, visible: false });
    switch(action) {
        case 'refresh':
            // Mock refresh (react rerender)
            break;
        case 'new_folder':
            createFile('desktop', 'New Folder', '', 'folder');
            break;
        case 'new_file':
            createFile('desktop', 'New Text.txt', '');
            break;
        case 'wallpaper':
            const walls = ['mountains', 'abstract', 'sunset', 'space', 'cyber', 'default'];
            const random = walls[Math.floor(Math.random() * walls.length)];
            setWallpaper(random);
            break;
        case 'settings':
            openApp('settings');
            break;
    }
  };

  return (
    <div 
      ref={desktopRef}
      className="relative w-screen h-screen overflow-hidden bg-cover bg-center bg-no-repeat select-none"
      style={{ backgroundImage: `url(${wallpaper})` }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={handleContextMenu}
      onClick={() => setContextMenu({ ...contextMenu, visible: false })}
    >
      {/* Desktop Icons Grid */}
      <div className="absolute inset-0 p-4 grid grid-flow-col grid-rows-[repeat(auto-fill,100px)] gap-4 content-start justify-start w-max h-full z-0 pointer-events-none">
        {allIcons.map((item) => {
            const isSelected = selectedIcons.has(item.id);
            const hasIcon = 'icon' in item;
            return (
                <div 
                    key={item.id}
                    ref={el => { if (el) iconRefs.current.set(item.id, el); }}
                    onClick={(e) => { e.stopPropagation(); setSelectedIcons(new Set([item.id])); }}
                    onDoubleClick={(e) => {
                        e.stopPropagation();
                        if ('url' in item) { // It's a shortcut or file logic
                             openApp(item.appId); 
                        } else if (item.name.endsWith('.html')) {
                             openApp('browser', { url: `local://${item.id}` });
                        } else if ('type' in item && item.type === 'file') {
                             // Check mime types for opening in media player
                             if (item.name.endsWith('.mp4') || item.name.endsWith('.mp3')) {
                                 openApp('media-player', { fileId: item.id });
                             } else {
                                 openApp('textpad', { fileId: item.id });
                             }
                        } else {
                             openApp(item.appId);
                        }
                    }}
                    className={`
                        pointer-events-auto w-24 h-24 flex flex-col items-center justify-center rounded border border-transparent transition-all gap-1 group
                        ${isSelected ? 'bg-blue-500/40 border-blue-300/50' : 'hover:bg-white/10'}
                    `}
                >
                    <div className="w-12 h-12 flex items-center justify-center drop-shadow-lg transition-transform group-hover:scale-105">
                         {hasIcon ? (
                             <div className="w-12 h-12 bg-white/90 rounded-xl flex items-center justify-center shadow-lg">
                                 {/* @ts-ignore */}
                                 <item.icon className={
                                    item.id.includes('terminal') ? 'text-green-600' : 
                                    item.id.includes('coder') ? 'text-blue-600' :
                                    item.id.includes('ai-assistant') ? 'text-purple-600' :
                                    'text-blue-500'
                                 } size={28} />
                             </div>
                         ) : (
                             (item as any).type === 'folder' ? (
                                <div className="w-12 h-12 bg-yellow-400 rounded-lg flex items-center justify-center"><FolderPlus className="text-yellow-800"/></div>
                             ) : (
                                item.name.endsWith('.mp4') || item.name.endsWith('.mp3') ? (
                                    <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center text-white"><Music size={28} /></div>
                                ) : (
                                    <div className="w-10 h-12 bg-white rounded flex items-center justify-center relative">
                                        <div className="absolute top-0 right-0 border-t-[10px] border-r-[10px] border-t-slate-200 border-r-white bg-slate-300"></div>
                                        <FileText className="text-slate-500" size={24} />
                                    </div>
                                )
                             )
                         )}
                    </div>
                    <span className={`
                        text-xs font-medium drop-shadow-md text-center line-clamp-2 break-all px-2 rounded
                        ${isSelected ? 'bg-blue-600 text-white' : 'text-white bg-black/20'}
                    `}>
                        {item.name}
                    </span>
                </div>
            );
        })}
      </div>

      {/* Selection Box */}
      {selection.active && (
        <div 
            className="absolute border border-blue-400 bg-blue-500/20 z-20"
            style={{
                left: Math.min(selection.startX, selection.currentX),
                top: Math.min(selection.startY, selection.currentY),
                width: Math.abs(selection.currentX - selection.startX),
                height: Math.abs(selection.currentY - selection.startY),
            }}
        />
      )}

      {/* Context Menu */}
      {contextMenu.visible && (
          <div 
            className="absolute z-50 w-48 bg-white/90 dark:bg-slate-800/95 backdrop-blur-lg rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-1 animate-in fade-in zoom-in-95 duration-100"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            onMouseDown={e => e.stopPropagation()} 
          >
              <button onClick={() => handleContextAction('refresh')} className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-500 hover:text-white flex items-center gap-2">
                  <RefreshCw size={14} /> Refresh
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />
              <button onClick={() => handleContextAction('new_folder')} className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-500 hover:text-white flex items-center gap-2">
                  <FolderPlus size={14} /> New Folder
              </button>
              <button onClick={() => handleContextAction('new_file')} className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-500 hover:text-white flex items-center gap-2">
                  <FilePlus size={14} /> New Text Document
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-700 my-1" />
              <button onClick={() => handleContextAction('wallpaper')} className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-500 hover:text-white flex items-center gap-2">
                  <Image size={14} /> Next Wallpaper
              </button>
              <button onClick={() => handleContextAction('settings')} className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-500 hover:text-white flex items-center gap-2">
                  <SettingsIcon size={14} /> System Settings
              </button>
          </div>
      )}

      {/* Windows Layer */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {windows.map(win => {
            const AppCmp = APPS[win.appId];
            return (
                <div key={win.id} className="pointer-events-auto absolute inset-0">
                    <WindowFrame window={win}>
                        {AppCmp ? <AppCmp windowId={win.id} data={win.data} /> : <div className="p-4">App not found</div>}
                    </WindowFrame>
                </div>
            );
        })}
      </div>

      <Taskbar />
    </div>
  );
};
