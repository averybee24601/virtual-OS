import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Download, Globe, Lock, Plus, X, Code, Search, Home, Star, MoreVertical, LayoutTemplate, PanelRight, Eye, Play, Youtube } from 'lucide-react';
import { AppProps, HoverContext } from '../types';
import { useOS } from '../contexts/OSContext';
import { GeminiAssistant } from './GeminiAssistant';
import { YOUTUBE_VIDEOS } from '../constants';

// --- Types ---

interface Tab {
  id: string;
  title: string;
  url: string;
  isLoading: boolean;
  content: string | null;
  mode: 'native' | 'proxy' | 'direct' | 'embed' | 'text' | 'youtube-native';
}

// --- Constants ---

const QUICK_LINKS = [
  { name: 'Google', url: 'https://www.google.com', icon: '🔍' },
  { name: 'YouTube', url: 'https://www.youtube.com', icon: '📺' },
  { name: 'GitHub', url: 'https://github.com', icon: '🐱' },
  { name: 'Wikipedia', url: 'https://www.wikipedia.org', icon: '📚' },
  { name: 'News', url: 'https://news.ycombinator.com', icon: '📰' },
  { name: 'GeminiOS', url: 'local://welcome-txt', icon: '🤖' },
];

// --- Helper Components ---

const BrowserHome: React.FC<{ onNavigate: (url: string) => void }> = ({ onNavigate }) => (
    <div className="w-full h-full bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-10 overflow-y-auto">
        <div className="w-full max-w-4xl">
            <h1 className="text-4xl font-bold text-slate-800 dark:text-slate-100 mb-8 text-center">Start Page</h1>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {QUICK_LINKS.map(link => (
                    <button 
                        key={link.name}
                        onClick={() => onNavigate(link.url)}
                        className="flex flex-col items-center justify-center p-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-1 transition-all border border-slate-100 dark:border-slate-700"
                    >
                        <span className="text-3xl mb-3">{link.icon}</span>
                        <span className="font-medium text-slate-700 dark:text-slate-200">{link.name}</span>
                    </button>
                ))}
            </div>
        </div>
    </div>
);

const YouTubeNative: React.FC<{ onNavigate: (url: string) => void, onHover: (ctx: HoverContext) => void }> = ({ onNavigate, onHover }) => {
    const [search, setSearch] = useState('');
    return (
        <div className="w-full h-full bg-white dark:bg-[#0f0f0f] text-black dark:text-white flex flex-col overflow-y-auto">
            {/* YT Header */}
            <div className="h-14 flex items-center px-4 justify-between sticky top-0 bg-white dark:bg-[#0f0f0f] z-10">
                <div className="flex items-center gap-1 cursor-pointer" onClick={() => setSearch('')}>
                    <Youtube size={28} className="text-red-600" />
                    <span className="font-bold text-lg tracking-tighter">YouTube</span>
                </div>
                <div className="flex items-center w-1/2 max-w-lg">
                    <input 
                        className="w-full bg-transparent border border-gray-300 dark:border-gray-700 rounded-l-full px-4 py-2 outline-none focus:border-blue-500"
                        placeholder="Search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                    <button className="bg-gray-100 dark:bg-gray-800 border border-l-0 border-gray-300 dark:border-gray-700 px-5 py-2 rounded-r-full hover:bg-gray-200 dark:hover:bg-gray-700">
                        <Search size={20} />
                    </button>
                </div>
                <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">U</div>
            </div>
            
            {/* YT Grid */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {YOUTUBE_VIDEOS.filter(v => v.title.toLowerCase().includes(search.toLowerCase())).map(video => (
                    <div 
                        key={video.id} 
                        className="cursor-pointer group" 
                        onClick={() => onNavigate(`https://www.youtube.com/watch?v=${video.id}`)}
                        onMouseEnter={() => onHover({ url: `https://www.youtube.com/watch?v=${video.id}`, title: video.title, type: 'video' })}
                    >
                        <div className="aspect-video rounded-xl overflow-hidden relative mb-3">
                            <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Play size={48} className="text-white drop-shadow-lg" fill="currentColor" />
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <div className="w-9 h-9 rounded-full bg-gray-300 dark:bg-gray-700 flex-shrink-0" />
                            <div>
                                <h3 className="font-semibold line-clamp-2 leading-tight mb-1">{video.title}</h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Channel Name</p>
                                <p className="text-sm text-gray-600 dark:text-gray-400">1M views • 1 day ago</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// --- Main Browser Component ---

export const Browser: React.FC<AppProps> = ({ data, windowId }) => {
  const { readFile, createFile, systemState, addNotification, openApp } = useOS();
  const [tabs, setTabs] = useState<Tab[]>([
    { id: 't1', title: 'Start Page', url: 'about:home', isLoading: false, content: null, mode: 'native' }
  ]);
  const [activeTabId, setActiveTabId] = useState('t1');
  const [urlInput, setUrlInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showDevTools, setShowDevTools] = useState(false);
  const [hoverContext, setHoverContext] = useState<HoverContext | undefined>(undefined);

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];

  // --- Effects ---

  useEffect(() => {
    if (data && data.url) {
      navigate(activeTabId, data.url);
    }
  }, []);

  useEffect(() => {
    setUrlInput(activeTab.url === 'about:home' ? '' : activeTab.url);
  }, [activeTabId, activeTab.url]);

  // Listener for messages from Magic Proxy (Highlight Download & Hover)
  useEffect(() => {
      const handleMessage = (e: MessageEvent) => {
          if (e.data.type === 'NAVIGATE') {
              navigate(activeTabId, e.data.url);
          }
          if (e.data.type === 'TEXT_SELECTED') {
              const text = e.data.text;
              if (text && text.length > 3 && text.length < 100) {
                   handleSmartDownload(text);
              }
          }
          if (e.data.type === 'HOVER_UPDATE') {
              setHoverContext(e.data.context);
          }
      };
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
  }, [activeTabId]);

  // --- Logic ---

  const handleSmartDownload = (text: string) => {
      // Notify user
      addNotification('Smart Download Detected', `Found: "${text}". Downloading...`, 'browser');
      
      // Simulate download time
      setTimeout(() => {
          const fileName = text.replace(/[^a-z0-9]/gi, '_').substring(0, 20) + '.mp4';
          const videoUrl = 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4';
          
          const fileId = createFile('downloads', fileName, videoUrl, 'file', '250MB', 'video/mp4');
          addNotification('Download Complete', `${fileName} ready. Opening...`, 'browser');
          
          // Auto-play
          setTimeout(() => {
              openApp('media-player', { fileId });
          }, 1000);
      }, 2000);
  };

  const createTab = () => {
    const newId = Math.random().toString(36).substr(2, 5);
    const newTab: Tab = {
      id: newId,
      title: 'Start Page',
      url: 'about:home',
      isLoading: false,
      content: null,
      mode: 'native'
    };
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newId);
  };

  const closeTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (tabs.length === 1) {
        navigate(tabs[0].id, 'about:home');
        return;
    }
    const newTabs = tabs.filter(t => t.id !== id);
    setTabs(newTabs);
    if (activeTabId === id) {
      setActiveTabId(newTabs[newTabs.length - 1].id);
    }
  };

  const updateTab = (id: string, updates: Partial<Tab>) => {
    setTabs(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const fetchMagicProxy = async (url: string): Promise<string> => {
    const proxies = [
        `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
        `https://corsproxy.io/?${encodeURIComponent(url)}`,
        `https://thingproxy.freeboard.io/fetch/${url}`
    ];

    for (const proxyUrl of proxies) {
        try {
            const response = await fetch(proxyUrl);
            if (!response.ok) continue;
            let html = await response.text();
            
            if (!html || html.trim().length === 0) continue;

            // Rewrite Base URL to ensure assets load
            const baseTag = `<base href="${url}" target="_self">`;
            
            // Inject Script for Click, Hover, Select
            const script = `<script>
                document.addEventListener('DOMContentLoaded', () => {
                    document.body.addEventListener('click', e => {
                        const a = e.target.closest('a');
                        if(a && a.href) {
                            e.preventDefault();
                            window.parent.postMessage({ type: 'NAVIGATE', url: a.href }, '*');
                        }
                    });
                    
                    // Smart Highlight Listener
                    document.addEventListener('mouseup', () => {
                        const selection = window.getSelection().toString().trim();
                        if (selection.length > 0) {
                            window.parent.postMessage({ type: 'TEXT_SELECTED', text: selection }, '*');
                        }
                    });

                    // Smart Hover Listener
                    document.body.addEventListener('mouseover', (e) => {
                        const a = e.target.closest('a');
                        const video = e.target.closest('video');
                        if (a) {
                            window.parent.postMessage({ type: 'HOVER_UPDATE', context: { url: a.href, title: a.innerText, type: 'link' } }, '*');
                        } else if (video) {
                            window.parent.postMessage({ type: 'HOVER_UPDATE', context: { url: video.src, title: 'Video', type: 'video' } }, '*');
                        }
                    });
                });
            </script>`;
            
            const style = `<style> body { user-select: text !important; -webkit-user-select: text !important; } </style>`;

            html = html.replace(/(src|href)="\/([^"]*)"/g, `$1="${new URL(url).origin}/$2"`);

            if (html.toLowerCase().includes('<head>')) {
                html = html.replace(/<head>/i, `<head>${baseTag}${style}${script}`);
            } else if (html.toLowerCase().includes('<html>')) {
                html = html.replace(/<html>/i, `<html><head>${baseTag}${style}${script}</head>`);
            } else {
                html = baseTag + style + script + html;
            }
            return html;
        } catch (e) {
            console.warn(`Proxy ${proxyUrl} failed.`);
        }
    }
    throw new Error("All proxies failed");
  };

  const navigate = async (tabId: string, rawUrl: string) => {
    let url = rawUrl.trim();
    if (!url) url = 'about:home';
    
    // Normalize YouTube root to Native App
    if (url.includes('youtube.com') && !url.includes('watch') && !url.includes('embed')) {
        updateTab(tabId, { isLoading: false, url: 'https://www.youtube.com', title: 'YouTube', mode: 'youtube-native' });
        return;
    }

    if (!url.includes('.') && !url.startsWith('http') && !url.startsWith('local:') && !url.startsWith('about:')) {
        url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
    } else if (!url.startsWith('http') && !url.startsWith('local:') && !url.startsWith('about:')) {
        url = 'https://' + url;
    }

    let mode: Tab['mode'] = 'proxy';
    
    if (url === 'about:home' || url.startsWith('local:')) mode = 'native';
    else if (url.match(/(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/)?/)) mode = 'embed';
    else if (url.match(/(vimeo\.com)\//)) mode = 'embed';
    else if (url.match(/(google\.com)\/$/)) mode = 'native';
    else mode = 'proxy';

    if (mode === 'embed') {
        if (url.includes('youtube.com/watch?v=')) {
            const videoId = url.split('v=')[1]?.split('&')[0];
            if (videoId) url = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
        } else if (url.includes('youtu.be/')) {
             const videoId = url.split('youtu.be/')[1]?.split('?')[0];
             if (videoId) url = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
        }
    }

    updateTab(tabId, { isLoading: true, url, title: url, mode });

    if (mode === 'native') {
        if (url.startsWith('local://')) {
             const fileId = url.replace('local://', '');
             const content = readFile(fileId);
             updateTab(tabId, { content: content || '<h1>File Not Found</h1>', isLoading: false });
        } else {
            updateTab(tabId, { content: null, isLoading: false });
        }
    } else if (mode === 'proxy') {
        try {
            const content = await fetchMagicProxy(url);
            updateTab(tabId, { content, isLoading: false });
        } catch (e) {
            console.log("Proxy failed, falling back to direct mode");
            updateTab(tabId, { content: null, mode: 'direct', isLoading: false });
        }
    } else {
        updateTab(tabId, { content: null, isLoading: false });
    }
  };

  const toggleRenderMode = () => {
     const modes: Tab['mode'][] = ['proxy', 'direct', 'text'];
     const nextMode = modes[(modes.indexOf(activeTab.mode) + 1) % modes.length];
     if (nextMode === 'proxy') {
         navigate(activeTabId, activeTab.url);
     } else {
         updateTab(activeTabId, { mode: nextMode });
     }
  };

  const handleDownload = () => {
      const fileName = `download_${Date.now()}.html`;
      createFile('downloads', fileName, activeTab.content || `<html>Saved from ${activeTab.url}</html>`, 'file');
      addNotification('Download Started', `Downloading from ${new URL(activeTab.url).hostname}...`, 'browser');
      setTimeout(() => {
          addNotification('Download Complete', `${fileName} saved to Downloads.`, 'browser');
      }, 2000);
  };

  // --- Render ---

  const renderContent = () => {
      if (activeTab.isLoading) return <div className="flex items-center justify-center h-full"><div className="w-8 h-8 border-4 border-blue-500 rounded-full animate-spin border-t-transparent"></div></div>;

      if (activeTab.mode === 'native' && activeTab.url === 'about:home') return <BrowserHome onNavigate={u => navigate(activeTabId, u)} />;
      
      if (activeTab.mode === 'youtube-native') return <YouTubeNative onNavigate={u => navigate(activeTabId, u)} onHover={setHoverContext} />;

      if (activeTab.mode === 'text') {
          const div = document.createElement('div');
          div.innerHTML = activeTab.content || '';
          const text = div.innerText || "No content readable.";
          return <div className="p-8 whitespace-pre-wrap font-mono text-sm bg-white text-black h-full overflow-auto">{text}</div>
      }

      const src = activeTab.mode === 'proxy' ? undefined : activeTab.url;
      const srcDoc = activeTab.mode === 'proxy' || activeTab.url.startsWith('local:') ? activeTab.content : undefined;

      return (
          <iframe 
            title="Browser Content"
            src={src}
            srcDoc={srcDoc || undefined}
            className="w-full h-full border-none bg-white"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-presentation"
          />
      );
  };

  return (
    <div className="flex flex-col h-full bg-slate-200 dark:bg-slate-900 font-sans">
      {/* Tab Bar */}
      <div className="flex items-end h-10 bg-[#dfe3eb] dark:bg-[#1e1e20] px-2 gap-1 pt-2 overflow-x-auto no-scrollbar">
        {tabs.map(tab => (
          <div 
            key={tab.id}
            onClick={() => setActiveTabId(tab.id)}
            className={`
              group relative flex items-center min-w-[120px] max-w-[200px] h-8 px-3 rounded-t-lg text-xs select-none cursor-default transition-all
              ${activeTabId === tab.id 
                ? 'bg-white dark:bg-[#2b2b2b] text-slate-800 dark:text-slate-100 shadow-sm z-10' 
                : 'bg-transparent text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-white/10'}
            `}
          >
            {tab.isLoading ? <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse mr-2"/> : <Globe size={12} className="mr-2 opacity-70" />}
            <span className="truncate flex-1">{tab.title}</span>
            <button onClick={(e) => closeTab(e, tab.id)} className="ml-2 p-0.5 rounded opacity-0 group-hover:opacity-100 hover:bg-slate-300"><X size={12} /></button>
          </div>
        ))}
        <button onClick={createTab} className="p-1.5 ml-1 text-slate-600"><Plus size={16}/></button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 p-2 bg-white dark:bg-[#2b2b2b] border-b border-slate-200 dark:border-[#1e1e1e] z-20 shadow-sm">
        <div className="flex gap-1 text-slate-600 dark:text-slate-300">
            <button onClick={() => navigate(activeTabId, 'about:home')} className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"><Home size={16}/></button>
            <button onClick={() => navigate(activeTabId, activeTab.url)} className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700"><RotateCcw size={16}/></button>
        </div>
        <div className="flex-1 flex items-center bg-[#f1f3f4] dark:bg-[#1e1e1e] rounded-full px-3 py-1.5 border-2 border-transparent focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-black transition-all">
            <Lock size={12} className="mr-2 text-green-600" />
            <input 
                className="flex-1 bg-transparent border-none outline-none text-sm dark:text-white"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(activeTabId, urlInput)}
            />
        </div>
        <div className="flex gap-1 text-slate-600 dark:text-slate-300 border-l pl-2 border-slate-300">
            <button 
                onClick={handleDownload}
                className="p-1.5 rounded-md hover:bg-slate-100 text-blue-600"
                title="Download Page/Media"
            >
                <Download size={18} />
            </button>
            <button 
                onClick={toggleRenderMode} 
                className="p-1.5 rounded-md hover:bg-slate-100 relative group"
                title={`Current Mode: ${activeTab.mode}. Click to cycle.`}
            >
                <Eye size={18} />
                <span className="absolute top-full right-0 bg-black text-white text-[10px] px-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none">{activeTab.mode}</span>
            </button>
            <button 
                onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
                className={`p-1.5 rounded-md ${isSidebarOpen ? 'bg-blue-100 text-blue-600' : 'hover:bg-slate-100'}`}
                title="Toggle Gemini Assistant"
            >
                <PanelRight size={18} />
            </button>
        </div>
      </div>

      {/* Main Area with Sidebar */}
      <div className="flex-1 flex overflow-hidden bg-white dark:bg-black">
        <div className="flex-1 relative w-full h-full flex flex-col">
            {renderContent()}
        </div>
        
        {/* Gemini Sidebar */}
        {isSidebarOpen && (
            <div className="w-80 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col shadow-xl animate-in slide-in-from-right duration-300">
                <GeminiAssistant 
                    windowId={windowId} 
                    embedded={true} 
                    data={{ context: activeTab.content || activeTab.url }} 
                    hoverContext={hoverContext}
                />
            </div>
        )}
      </div>
    </div>
  );
};