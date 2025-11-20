import React, { useState, useEffect, useRef } from 'react';
import { AppProps, TerminalLine } from '../types';
import { useOS } from '../contexts/OSContext';

export const Terminal: React.FC<AppProps> = () => {
  const { executeCommand, fileSystem } = useOS();
  const [lines, setLines] = useState<TerminalLine[]>([
    { type: 'output', content: 'GeminiOS [Version 3.0.0 Pro]' },
    { type: 'output', content: '(c) Gemini Corp. All rights reserved.\n' }
  ]);
  const [currentInput, setCurrentInput] = useState('');
  // DEFAULT TO DESKTOP so users see files immediately
  const [cwdId, setCwdId] = useState('desktop'); 
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const cwdName = fileSystem[cwdId]?.name || 'unknown';
  // Construct prompt path
  let promptPath = '';
  let tempId = cwdId;
  while (tempId && tempId !== 'root') {
      promptPath = '/' + fileSystem[tempId].name + promptPath;
      tempId = fileSystem[tempId].parentId || '';
  }
  if (promptPath.startsWith('/home/user')) {
      promptPath = promptPath.replace('/home/user', '~');
  }
  if (!promptPath) promptPath = '/';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [lines]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleKeyDown = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      const cmd = currentInput.trim();
      setLines(prev => [...prev, { type: 'input', content: cmd, cwd: promptPath }]);
      setHistory(prev => [...prev, cmd]);
      setHistoryIndex(-1);
      setCurrentInput('');
      
      if (cmd === 'clear') {
          setLines([]);
          return;
      }

      if (cmd) {
          try {
            const result = await executeCommand(cmd, cwdId);
            if (result.newCwdId) setCwdId(result.newCwdId);
            if (result.output) {
                setLines(prev => [...prev, { type: 'output', content: result.output }]);
            }
          } catch (err) {
            setLines(prev => [...prev, { type: 'error', content: 'An internal error occurred.' }]);
          }
      }
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (history.length > 0) {
            const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
            setHistoryIndex(newIndex);
            setCurrentInput(history[newIndex]);
        }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex !== -1) {
            const newIndex = historyIndex + 1;
            if (newIndex >= history.length) {
                setHistoryIndex(-1);
                setCurrentInput('');
            } else {
                setHistoryIndex(newIndex);
                setCurrentInput(history[newIndex]);
            }
        }
    }
  };

  return (
    <div 
        className="h-full bg-black/95 text-green-400 font-mono text-sm p-4 overflow-y-auto flex flex-col"
        onClick={() => inputRef.current?.focus()}
    >
      {lines.map((line, i) => (
        <div key={i} className="mb-1 whitespace-pre-wrap break-words">
          {line.type === 'input' && (
            <span className="text-blue-400 font-bold mr-2">
              user@geminios:{line.cwd}$
            </span>
          )}
          <span className={line.type === 'error' ? 'text-red-500' : ''}>
            {line.content}
          </span>
        </div>
      ))}
      
      <div className="flex items-center">
        <span className="text-blue-400 font-bold mr-2 whitespace-nowrap">
          user@geminios:{promptPath}$
        </span>
        <input
          ref={inputRef}
          type="text"
          value={currentInput}
          onChange={(e) => setCurrentInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="bg-transparent border-none outline-none text-green-400 flex-1"
          autoComplete="off"
        />
      </div>
      <div ref={bottomRef} />
    </div>
  );
};