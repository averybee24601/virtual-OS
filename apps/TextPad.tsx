import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { AppProps } from '../types';
import { useOS } from '../contexts/OSContext';

export const TextPad: React.FC<AppProps> = ({ data }) => {
  const { readFile } = useOS();
  const [content, setContent] = useState('');
  const [fileName, setFileName] = useState('Untitled');

  useEffect(() => {
    if (data && data.fileId) {
      const fileContent = readFile(data.fileId);
      setContent(fileContent);
      setFileName(data.fileId); // Ideally fetch name from FS
    }
  }, [data, readFile]);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900">
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
        <span className="text-xs text-slate-500 font-mono">{fileName}</span>
        <button className="text-xs flex items-center gap-1 bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700">
          <Save size={12} /> Save
        </button>
      </div>
      <textarea
        className="flex-1 w-full h-full p-4 resize-none outline-none font-mono text-sm text-slate-800 dark:text-slate-200 bg-transparent"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
};
