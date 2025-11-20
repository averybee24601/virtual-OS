import React, { useState } from 'react';
import { Monitor, Moon, Sun, Wifi, Battery, User, Shield, RefreshCcw } from 'lucide-react';
import { AppProps } from '../types';
import { useOS } from '../contexts/OSContext';

export const Settings: React.FC<AppProps> = () => {
  const { systemState, setTheme, setWallpaper, wallpaper } = useOS();
  const [activeTab, setActiveTab] = useState('personalization');

  const tabs = [
      { id: 'personalization', icon: Monitor, label: 'Personalization' },
      { id: 'system', icon: Wifi, label: 'System' },
      { id: 'account', icon: User, label: 'Account' },
  ];

  return (
    <div className="flex h-full bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100">
        {/* Sidebar */}
        <div className="w-48 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col p-4 gap-1">
            <h2 className="text-lg font-bold mb-4 px-2">Settings</h2>
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                    <tab.icon size={18} />
                    {tab.label}
                </button>
            ))}
        </div>

        {/* Content */}
        <div className="flex-1 p-8 overflow-y-auto">
            {activeTab === 'personalization' && (
                <div className="max-w-2xl">
                    <h3 className="text-2xl font-bold mb-6">Personalization</h3>
                    
                    <div className="mb-8">
                        <h4 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">Theme</h4>
                        <div className="flex gap-4">
                            <button 
                                onClick={() => setTheme('light')}
                                className={`flex-1 p-4 border rounded-xl flex flex-col items-center gap-3 ${systemState.theme === 'light' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-200 dark:border-slate-700'}`}
                            >
                                <Sun size={24} />
                                <span className="font-medium">Light</span>
                            </button>
                            <button 
                                onClick={() => setTheme('dark')}
                                className={`flex-1 p-4 border rounded-xl flex flex-col items-center gap-3 ${systemState.theme === 'dark' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-slate-200 dark:border-slate-700'}`}
                            >
                                <Moon size={24} />
                                <span className="font-medium">Dark</span>
                            </button>
                        </div>
                    </div>

                    <div className="mb-8">
                        <h4 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">Wallpaper</h4>
                        <div className="grid grid-cols-3 gap-4">
                            {['mountains', 'abstract', 'cyber', 'sunset', 'space', 'default'].map(wp => (
                                <button 
                                    key={wp}
                                    onClick={() => setWallpaper(wp)}
                                    className="aspect-video rounded-lg overflow-hidden border-2 border-transparent hover:border-blue-500 transition-all relative"
                                >
                                    <img 
                                        src={`https://source.unsplash.com/random/400x300?${wp}`} 
                                        alt={wp} 
                                        className="w-full h-full object-cover"
                                        onError={(e) => e.currentTarget.src = 'https://via.placeholder.com/400x300?text=Wallpaper'}
                                    />
                                    <div className="absolute inset-0 bg-black/20 hover:bg-transparent" />
                                    <span className="absolute bottom-1 left-2 text-xs text-white shadow-md capitalize">{wp}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'system' && (
                <div className="max-w-2xl">
                    <h3 className="text-2xl font-bold mb-6">System</h3>
                    <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 mb-6">
                        <div className="flex items-center justify-between mb-4">
                            <span className="font-medium flex items-center gap-2"><Wifi size={20} /> Wi-Fi</span>
                            <div className="w-12 h-6 bg-blue-500 rounded-full relative cursor-pointer">
                                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="font-medium flex items-center gap-2"><Battery size={20} /> Battery Saver</span>
                            <div className="w-12 h-6 bg-slate-300 dark:bg-slate-600 rounded-full relative cursor-pointer">
                                <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full" />
                            </div>
                        </div>
                    </div>

                    <button className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors">
                        <RefreshCcw size={18} /> Reset System to Factory Defaults
                    </button>
                </div>
            )}

            {activeTab === 'account' && (
                <div className="max-w-2xl">
                    <h3 className="text-2xl font-bold mb-6">Account</h3>
                    <div className="flex items-center gap-6 mb-8">
                        <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-4xl text-white font-bold">
                            U
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">{systemState.username}</h2>
                            <p className="text-slate-500">Administrator</p>
                            <button className="mt-2 text-sm text-blue-500 hover:underline">Change profile picture</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};