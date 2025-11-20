import React, { useState, useEffect, useRef } from 'react';
import { Box, TerminalSquare, Wifi, Volume2, Volume1, VolumeX, Battery, Sparkles, Globe, Camera, Bell, Calendar, Video, Settings as SettingsIcon } from 'lucide-react';
import { useOS } from '../contexts/OSContext';

export const Taskbar: React.FC = () => {
  const { windows, activeWindowId, focusWindow, toggleMinimize, openApp, isMenuOpen, toggleStartMenu, systemState, setVolume, toggleMute, notifications, clearNotifications } = useOS();
  const [time, setTime] = useState(new Date());
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const volumeRef = useRef<HTMLDivElement>(null);
  const calRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    const handleClickOutside = (e: MouseEvent) => {
        if (volumeRef.current && !volumeRef.current.contains(e.target as Node)) setShowVolumeSlider(false);
        if (calRef.current && !calRef.current.contains(e.target as Node)) setShowCalendar(false);
        if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifications(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        clearInterval(interval);
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const VolumeIcon = systemState.isMuted || systemState.volume === 0 ? VolumeX : systemState.volume < 50 ? Volume1 : Volume2;
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="absolute bottom-0 left-0 right-0 h-12 bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl border-t border-white/20 dark:border-white/5 flex items-center justify-between px-4 z-50 select-none shadow-2xl">
      
      {/* Start & Active Apps */}
      <div className="flex items-center gap-2">
        <button 
            onClick={toggleStartMenu}
            className={`p-2 rounded-lg transition-all duration-300 ${isMenuOpen ? 'bg-blue-500 text-white rotate-90' : 'hover:bg-black/5 dark:hover:bg-white/10 text-slate-700 dark:text-white'}`}
        >
          <Box size={24} />
        </button>
        
        <div className="h-8 w-[1px] bg-slate-400/30 mx-1" />

        {/* Pinned Apps */}
        <button onClick={() => openApp('assistant')} className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 group relative" title="Gemini AI">
            <Sparkles size={20} className="text-blue-600 group-hover:scale-110 transition-transform" />
        </button>
        <button onClick={() => openApp('browser')} className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 group relative" title="Browser">
            <Globe size={20} className="text-blue-500 group-hover:scale-110 transition-transform" />
        </button>
        <button onClick={() => openApp('terminal')} className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 group relative" title="Terminal">
            <TerminalSquare size={20} className="text-green-600 group-hover:scale-110 transition-transform" />
        </button>
        <button onClick={() => openApp('settings')} className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 group relative" title="Settings">
            <SettingsIcon size={20} className="text-slate-500 dark:text-slate-400 group-hover:scale-110 transition-transform" />
        </button>

        {/* Running Windows */}
        <div className="flex items-center gap-1 ml-2">
            {windows.map(win => (
                <button
                    key={win.id}
                    onClick={() => win.id === activeWindowId ? toggleMinimize(win.id) : focusWindow(win.id)}
                    className={`
                        relative px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 max-w-[150px] border border-transparent
                        ${win.id === activeWindowId 
                            ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400 border-slate-200 dark:border-slate-600' 
                            : 'hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'}
                        ${win.isMinimized ? 'opacity-50 grayscale' : 'opacity-100'}
                    `}
                >
                    <div className={`w-2 h-2 rounded-full ${win.id === activeWindowId ? 'bg-blue-500' : 'bg-slate-400'}`} />
                    <span className="truncate">{win.title}</span>
                </button>
            ))}
        </div>
      </div>

      {/* Start Menu */}
      {isMenuOpen && (
        <div className="absolute bottom-14 left-2 w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 animate-in slide-in-from-bottom-5 fade-in duration-200">
             <div className="flex items-center gap-3 mb-4 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
                 <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg">U</div>
                 <div>
                     <div className="font-bold text-slate-800 dark:text-slate-100">{systemState.username}</div>
                     <div className="text-xs text-slate-500">Administrator</div>
                 </div>
             </div>
             <h3 className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider px-2">Pinned</h3>
             <div className="grid grid-cols-4 gap-2 mb-4">
                {[
                    { id: 'assistant', icon: Sparkles, color: 'text-blue-500' },
                    { id: 'browser', icon: Globe, color: 'text-sky-500' },
                    { id: 'explorer', icon: Calendar, color: 'text-yellow-500' },
                    { id: 'settings', icon: SettingsIcon, color: 'text-slate-500' }
                ].map(app => (
                    <button key={app.id} onClick={() => openApp(app.id)} className="flex flex-col items-center justify-center p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg gap-1">
                        <app.icon size={24} className={app.color} />
                        <span className="text-[10px] text-slate-600 dark:text-slate-300 capitalize">{app.id}</span>
                    </button>
                ))}
             </div>
             <h3 className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider px-2">All Apps</h3>
             <div className="grid grid-cols-1 gap-0.5 max-h-48 overflow-y-auto">
                {['Assistant', 'Browser', 'Terminal', 'Explorer', 'TextPad', 'Camera', 'Recorder', 'Media Player', 'Settings'].map(app => (
                    <button 
                        key={app} 
                        onClick={() => openApp(app.toLowerCase().replace(' ', '-'))}
                        className="w-full text-left px-3 py-2 rounded hover:bg-blue-500 hover:text-white text-slate-700 dark:text-slate-200 text-sm transition-colors"
                    >
                        {app}
                    </button>
                ))}
             </div>
        </div>
      )}

      {/* System Tray */}
      <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200 text-xs font-medium relative">
        
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
             <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={`hover:bg-black/10 dark:hover:bg-white/10 p-1.5 rounded transition-colors relative ${showNotifications ? 'bg-black/10 dark:bg-white/10' : ''}`}
             >
                 <Bell size={18} />
                 {unreadCount > 0 && (
                     <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
                 )}
             </button>
             {showNotifications && (
                 <div className="absolute bottom-12 right-0 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-96">
                     <div className="p-3 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800">
                         <span className="font-bold">Notifications</span>
                         {notifications.length > 0 && <button onClick={clearNotifications} className="text-xs text-blue-500 hover:underline">Clear All</button>}
                     </div>
                     <div className="flex-1 overflow-y-auto p-2 gap-2 flex flex-col">
                         {notifications.length === 0 ? (
                             <div className="text-center py-8 text-slate-400">No new notifications</div>
                         ) : (
                             notifications.map(n => (
                                 <div key={n.id} className="bg-white dark:bg-slate-800 p-3 rounded border border-slate-100 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                                     <div className="flex justify-between items-start mb-1">
                                         <span className="font-bold text-sm">{n.title}</span>
                                         <span className="text-[10px] text-slate-400">{new Date(n.timestamp).toLocaleTimeString()}</span>
                                     </div>
                                     <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
                                 </div>
                             ))
                         )}
                     </div>
                 </div>
             )}
        </div>

        <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-600" />

        <div className="flex gap-1 items-center">
            <Wifi size={16} />
            
            {/* Volume Control */}
            <div className="relative" ref={volumeRef}>
                <button 
                    onClick={() => setShowVolumeSlider(!showVolumeSlider)}
                    className="hover:bg-black/10 dark:hover:bg-white/10 p-1 rounded transition-colors"
                >
                    <VolumeIcon size={18} />
                </button>
                {showVolumeSlider && (
                    <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-10 h-32 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-end pb-4 pt-4 z-50">
                        <div className="relative w-1.5 h-20 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                            <div 
                                className="absolute bottom-0 w-full bg-blue-500 transition-all" 
                                style={{ height: `${systemState.volume}%` }}
                            />
                        </div>
                        <input 
                            type="range" 
                            min="0" max="100" 
                            value={systemState.volume} 
                            onChange={(e) => setVolume(parseInt(e.target.value))}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                    </div>
                )}
            </div>

            <Battery size={18} />
        </div>

        {/* Clock & Calendar */}
        <div className="relative" ref={calRef}>
            <button 
                onClick={() => setShowCalendar(!showCalendar)}
                className="text-right hover:bg-black/5 dark:hover:bg-white/5 px-2 py-1 rounded transition-colors"
            >
                <div className="text-xs font-bold">{time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">{time.toLocaleDateString()}</div>
            </button>
            {showCalendar && (
                <div className="absolute bottom-12 right-0 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4">
                    <div className="text-lg font-bold mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">
                        {time.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-sm mb-2 text-slate-400">
                        {['S','M','T','W','T','F','S'].map(d => <div key={d}>{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-sm">
                        {Array.from({length: 30}, (_, i) => i + 1).map(d => (
                            <div 
                                key={d} 
                                className={`p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${d === time.getDate() ? 'bg-blue-500 text-white hover:bg-blue-600' : ''}`}
                            >
                                {d}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};