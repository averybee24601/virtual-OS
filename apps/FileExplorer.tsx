import React, { useState } from 'react';
import { Folder, FileText, Image as ImageIcon, ChevronRight, Home } from 'lucide-react';
import { AppProps, FileSystemNode } from '../types';
import { useOS } from '../contexts/OSContext';

export const FileExplorer: React.FC<AppProps> = () => {
  const { fileSystem, openApp } = useOS();
  const [currentPathId, setCurrentPathId] = useState('root');

  const currentFolder = fileSystem[currentPathId];
  const items = currentFolder && currentFolder.children 
    ? currentFolder.children.map(id => fileSystem[id]).filter(Boolean)
    : [];

  const handleNavigate = (id: string) => {
    const item = fileSystem[id];
    if (item.type === 'folder') {
      setCurrentPathId(id);
    } else if (item.type === 'file') {
      openApp('textpad', { fileId: id });
    }
  };

  const handleUp = () => {
    if (currentFolder.parentId) {
      setCurrentPathId(currentFolder.parentId);
    }
  };

  return (
    <div className="flex h-full flex-col bg-slate-50 dark:bg-slate-900">
      {/* Toolbar */}
      <div className="flex items-center gap-2 p-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <button 
          onClick={() => setCurrentPathId('root')}
          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
        >
          <Home size={16} className="text-slate-600 dark:text-slate-300" />
        </button>
        <span className="text-slate-400">/</span>
        <button 
          onClick={handleUp}
          disabled={!currentFolder.parentId}
          className="px-2 py-1 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 rounded disabled:opacity-50"
        >
          Up
        </button>
        <div className="flex-1 bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded text-sm text-slate-600 dark:text-slate-300">
          {currentFolder.name}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-y-auto">
        <div className="grid grid-cols-4 gap-4">
          {items.map(item => (
            <div 
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className="group flex flex-col items-center gap-2 p-4 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              <div className="w-12 h-12 flex items-center justify-center text-slate-500 dark:text-slate-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                {item.type === 'folder' ? (
                  <Folder size={48} fill="currentColor" className="text-yellow-400 dark:text-yellow-500/80" />
                ) : (
                  <FileText size={40} />
                )}
              </div>
              <span className="text-sm text-center truncate w-full px-1 text-slate-700 dark:text-slate-300">
                {item.name}
              </span>
            </div>
          ))}
          {items.length === 0 && (
            <div className="col-span-4 text-center py-10 text-slate-400">
              This folder is empty.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
