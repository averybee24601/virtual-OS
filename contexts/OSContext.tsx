
import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';
import { WindowState, FileSystemState, FileSystemNode, SystemState, Notification } from '../types';
import { INITIAL_FILE_SYSTEM, WALLPAPERS } from '../constants';

interface OSContextType {
  windows: WindowState[];
  fileSystem: FileSystemState;
  wallpaper: string;
  activeWindowId: string | null;
  isMenuOpen: boolean;
  systemState: SystemState;
  notifications: Notification[];
  
  // Window Actions
  openApp: (appId: string, data?: any) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  toggleMinimize: (id: string) => void;
  toggleMaximize: (id: string) => void;
  updateWindowPosition: (id: string, x: number, y: number) => void;
  updateWindowSize: (id: string, w: number, h: number) => void;
  toggleStartMenu: () => void;
  
  // FS Operations
  createFile: (parentId: string, name: string, content: string, type?: 'file'|'folder', size?: string, mimeType?: string) => string;
  deleteFile: (id: string) => void;
  renameFile: (id: string, newName: string) => void;
  readFile: (fileId: string) => string;
  listFiles: (folderId: string) => FileSystemNode[];
  setWallpaper: (urlOrKeyword: string) => void;
  
  // System Operations
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  addNotification: (title: string, message: string, appId: string) => void;
  clearNotifications: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setBrightness: (val: number) => void;

  // Shell
  executeCommand: (cmd: string, cwdId: string) => Promise<{ output: string, newCwdId?: string }>;
  resolvePath: (path: string, currentId: string) => string | null;
}

const OSContext = createContext<OSContextType | undefined>(undefined);

const FS_STORAGE_KEY = 'geminios_fs_v3.6'; 
const WALLPAPER_KEY = 'geminios_wallpaper_v1';

export const OSProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // State
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [fileSystem, setFileSystem] = useState<FileSystemState>(INITIAL_FILE_SYSTEM);
  const [wallpaper, setWallpaperState] = useState<string>(WALLPAPERS.default);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [zIndexCounter, setZIndexCounter] = useState(10);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  // System State
  const [systemState, setSystemState] = useState<SystemState>({
    volume: 80,
    isMuted: false,
    wifiConnected: true,
    bluetoothConnected: true,
    brightness: 100,
    theme: 'dark',
    username: 'User'
  });

  // Load from LocalStorage
  useEffect(() => {
    const savedFS = localStorage.getItem(FS_STORAGE_KEY);
    if (savedFS) {
      try {
        const parsed = JSON.parse(savedFS);
        if (parsed && parsed.root) {
            setFileSystem(parsed);
        }
      } catch (e) {
        console.error("Failed to load FS", e);
      }
    }
    const savedWP = localStorage.getItem(WALLPAPER_KEY);
    if (savedWP) setWallpaperState(savedWP);
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    if (fileSystem && Object.keys(fileSystem).length > 0) {
      localStorage.setItem(FS_STORAGE_KEY, JSON.stringify(fileSystem));
    }
  }, [fileSystem]);

  useEffect(() => {
    localStorage.setItem(WALLPAPER_KEY, wallpaper);
  }, [wallpaper]);

  // Handle Theme
  useEffect(() => {
    if (systemState.theme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
  }, [systemState.theme]);

  // Window Management
  const focusWindow = useCallback((id: string) => {
    setActiveWindowId(id);
    setWindows(prev => prev.map(w => w.id === id ? { ...w, zIndex: zIndexCounter + 1, isMinimized: false } : w));
    setZIndexCounter(z => z + 1);
  }, [zIndexCounter]);

  const openApp = useCallback((appId: string, data?: any) => {
    const id = Math.random().toString(36).substr(2, 9);
    const existingInstance = windows.find(w => w.appId === appId && !data); 
    
    if (['settings', 'recorder'].includes(appId) && existingInstance) {
        focusWindow(existingInstance.id);
        return;
    }

    const offset = windows.length * 20;
    const newWindow: WindowState = {
      id,
      appId,
      title: appId.charAt(0).toUpperCase() + appId.slice(1),
      x: 100 + (offset % 200),
      y: 50 + (offset % 200),
      width: appId === 'terminal' ? 600 : appId === 'browser' ? 900 : appId === 'settings' ? 800 : appId === 'coder' ? 1000 : 700,
      height: appId === 'terminal' ? 400 : appId === 'browser' ? 600 : appId === 'settings' ? 550 : appId === 'coder' ? 700 : 500,
      zIndex: zIndexCounter + 1,
      isMinimized: false,
      isMaximized: false,
      data
    };
    setWindows(prev => [...prev, newWindow]);
    setZIndexCounter(z => z + 1);
    setActiveWindowId(id);
    setIsMenuOpen(false);
  }, [windows, zIndexCounter, focusWindow]);

  const closeWindow = useCallback((id: string) => {
    setWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) setActiveWindowId(null);
  }, [activeWindowId]);

  const toggleMinimize = useCallback((id: string) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, isMinimized: !w.isMinimized } : w));
    if (activeWindowId === id) setActiveWindowId(null);
  }, [activeWindowId]);

  const toggleMaximize = useCallback((id: string) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, isMaximized: !w.isMaximized } : w));
    focusWindow(id);
  }, [focusWindow]);

  const updateWindowPosition = useCallback((id: string, x: number, y: number) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, x, y } : w));
    focusWindow(id);
  }, [focusWindow]);

  const updateWindowSize = useCallback((id: string, width: number, height: number) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, width, height } : w));
    focusWindow(id);
  }, [focusWindow]);

  const toggleStartMenu = useCallback(() => {
    setIsMenuOpen(prev => !prev);
  }, []);

  // --- System Management ---
  const setVolume = useCallback((vol: number) => {
    setSystemState(prev => ({ ...prev, volume: Math.max(0, Math.min(100, vol)) }));
  }, []);

  const toggleMute = useCallback(() => {
    setSystemState(prev => ({ ...prev, isMuted: !prev.isMuted }));
  }, []);
  
  const setBrightness = useCallback((val: number) => {
    setSystemState(prev => ({ ...prev, brightness: val }));
  }, []);

  const setTheme = useCallback((theme: 'dark' | 'light') => {
    setSystemState(prev => ({ ...prev, theme }));
  }, []);

  const addNotification = useCallback((title: string, message: string, appId: string) => {
      const id = Math.random().toString(36).substr(2, 5);
      setNotifications(prev => [...prev, { id, title, message, appId, timestamp: Date.now(), read: false }]);
  }, []);

  const clearNotifications = useCallback(() => {
      setNotifications([]);
  }, []);

  // --- File System Operations ---

  const createFile = useCallback((parentId: string, name: string, content: string, type: 'file'|'folder' = 'file', size: string = '4KB', mimeType?: string) => {
    const newId = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\-\.]/g, '') + '-' + Math.random().toString(36).substr(2, 5);
    const newNode: FileSystemNode = {
      id: newId,
      name,
      type,
      parentId,
      size,
      content: type === 'file' ? content : undefined,
      children: type === 'folder' ? [] : undefined,
      mimeType
    };

    setFileSystem(prev => {
      const parent = prev[parentId];
      if (!parent || parent.type !== 'folder') return prev;
      
      const updated = {
        ...prev,
        [newId]: newNode,
        [parentId]: {
          ...parent,
          children: [...(parent.children || []), newId]
        }
      };
      return updated;
    });
    return newId;
  }, []);

  const renameFile = useCallback((id: string, newName: string) => {
    setFileSystem(prev => {
        if (!prev[id]) return prev;
        return {
            ...prev,
            [id]: { ...prev[id], name: newName }
        };
    });
  }, []);

  const deleteFile = useCallback((id: string) => {
    setFileSystem(prev => {
      const node = prev[id];
      if (!node || !node.parentId) return prev;
      const parent = prev[node.parentId];
      const newPrev = { ...prev };
      
      if (parent && parent.children) {
        newPrev[node.parentId] = {
          ...parent,
          children: parent.children.filter(childId => childId !== id)
        };
      }
      delete newPrev[id];
      return newPrev;
    });
  }, []);

  const readFile = useCallback((fileId: string) => {
    const node = fileSystem[fileId];
    if (!node) return "Error: File not found";
    if (node.type !== 'file') return "Error: Not a file";
    return node.content || "";
  }, [fileSystem]);

  const listFiles = useCallback((folderId: string) => {
    const folder = fileSystem[folderId];
    if (!folder || !folder.children) return [];
    return folder.children.map(childId => fileSystem[childId]).filter(Boolean);
  }, [fileSystem]);

  const setWallpaper = useCallback((key: string) => {
    // @ts-ignore
    const url = WALLPAPERS[key] || key;
    setWallpaperState(url);
  }, []);

  // --- Shell & Path Logic ---
  const resolvePath = useCallback((path: string, currentId: string): string | null => {
    if (path === '/') return 'root';
    if (path === '~') return 'user';
    
    let currentNodeId = path.startsWith('/') ? 'root' : currentId;
    const segments = path.split('/').filter(Boolean);

    for (const segment of segments) {
      if (segment === '.') continue;
      if (segment === '..') {
        const node = fileSystem[currentNodeId];
        if (node.parentId) currentNodeId = node.parentId;
        continue;
      }

      const node = fileSystem[currentNodeId];
      if (!node || !node.children) return null;
      const childId = node.children.find(id => fileSystem[id].name === segment);
      if (!childId) return null;
      currentNodeId = childId;
    }
    return currentNodeId;
  }, [fileSystem]);

  const executeCommand = useCallback(async (cmdString: string, cwdId: string): Promise<{ output: string, newCwdId?: string }> => {
    const args = cmdString.trim().split(/\s+/);
    const cmd = args[0];
    const params = args.slice(1);

    switch (cmd) {
      case 'help': return { output: 'Available commands: ls, cd, cat, mkdir, touch, rm, echo, pwd, git, npm, python, wget, clear, open, play' };
      case 'ls': {
        const targetId = params[0] ? resolvePath(params[0], cwdId) : cwdId;
        if (!targetId) return { output: `ls: cannot access '${params[0]}': No such file or directory` };
        const items = listFiles(targetId);
        return { output: items.map(i => {
            const suffix = i.type === 'folder' ? '/' : '';
            const size = i.size ? ` (${i.size})` : '';
            return `${i.name}${suffix}${size}`;
        }).join('\n') };
      }
      case 'cd': {
        if (!params[0]) return { output: '', newCwdId: 'user' };
        const targetId = resolvePath(params[0], cwdId);
        if (!targetId) return { output: `cd: ${params[0]}: No such file or directory` };
        if (fileSystem[targetId].type !== 'folder') return { output: `cd: ${params[0]}: Not a directory` };
        return { output: '', newCwdId: targetId };
      }
      case 'pwd': {
        let path = '';
        let curr = fileSystem[cwdId];
        while (curr && curr.id !== 'root') {
          path = '/' + curr.name + path;
          curr = curr.parentId ? fileSystem[curr.parentId] : undefined as any;
        }
        return { output: path || '/' };
      }
      case 'cat': {
        if (!params[0]) return { output: 'cat: missing file operand' };
        const targetId = resolvePath(params[0], cwdId);
        if (!targetId) return { output: `cat: ${params[0]}: No such file or directory` };
        return { output: readFile(targetId) };
      }
      case 'touch': {
        if (!params[0]) return { output: 'touch: missing file operand' };
        createFile(cwdId, params[0], '', 'file', '0B');
        return { output: '' };
      }
      case 'mkdir': {
        if (!params[0]) return { output: 'mkdir: missing operand' };
        createFile(cwdId, params[0], '', 'folder');
        return { output: '' };
      }
      case 'rm': {
        if (!params[0]) return { output: 'rm: missing operand' };
        const targetId = resolvePath(params[0], cwdId);
        if (!targetId) return { output: `rm: cannot remove '${params[0]}': No such file or directory` };
        deleteFile(targetId);
        return { output: '' };
      }
      case 'echo': return { output: params.join(' ') };
      case 'wget': {
        if (!params[0]) return { output: 'wget: missing URL' };
        const url = params[0];
        const filename = url.split('/').pop() || 'index.html';
        
        // Simulation
        if (filename.includes('model') || filename.includes('.zip') || filename.includes('.mp4')) {
             const simulatedSize = '120MB';
             createFile(cwdId, filename, 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', 'file', simulatedSize, 'video/mp4');
             addNotification('Download Complete', `${filename} has been saved.`, 'terminal');
             return { output: `Downloading ${filename}...\n100% [=================>] ${simulatedSize} done.` };
        }
        createFile(cwdId, filename, '<html>Content</html>', 'file', '2KB', 'text/html');
        return { output: `Saved to ${filename}` };
      }
      case 'open': 
      case 'play': {
        if (!params[0]) return { output: 'open: missing target' };
        const targetId = resolvePath(params[0], cwdId);
        if (targetId) {
            const file = fileSystem[targetId];
            if (file.type === 'file') {
                 if (file.name.endsWith('.html')) openApp('browser', { url: `local://${file.id}` });
                 else if (file.mimeType?.startsWith('video') || file.mimeType?.startsWith('audio') || file.name.endsWith('.mp4') || file.name.endsWith('.mp3')) {
                     openApp('media-player', { fileId: file.id });
                 }
                 else if (file.mimeType?.startsWith('image') || file.name.endsWith('.jpg') || file.name.endsWith('.png')) {
                    openApp('browser', { url: file.content }); 
                 }
                 else openApp('textpad', { fileId: file.id });
                 return { output: '' };
            }
        }
        if (['browser', 'assistant', 'explorer', 'terminal', 'settings', 'media-player', 'coder'].includes(params[0])) {
            openApp(params[0]);
            return { output: '' };
        }
        return { output: `Not found: ${params[0]}` };
      }
      default: return { output: `${cmd}: command not found` };
    }
  }, [fileSystem, listFiles, readFile, createFile, deleteFile, resolvePath, openApp, addNotification]);

  return (
    <OSContext.Provider value={{
      windows, fileSystem, wallpaper, activeWindowId, isMenuOpen, systemState, notifications,
      openApp, closeWindow, focusWindow, toggleMinimize, toggleMaximize, updateWindowPosition, updateWindowSize, toggleStartMenu,
      createFile, deleteFile, renameFile, readFile, listFiles, setWallpaper,
      setVolume, toggleMute, setBrightness, setTheme,
      addNotification, clearNotifications,
      executeCommand, resolvePath
    }}>
      {children}
    </OSContext.Provider>
  );
};

export const useOS = () => {
  const context = useContext(OSContext);
  if (!context) throw new Error("useOS must be used within OSProvider");
  return context;
};
