
import React, { useState, useEffect, useRef } from 'react';
import { 
  Folder, FileCode, Search, GitBranch, Settings, X, Plus, 
  Save, ChevronRight, ChevronDown, Sparkles, Command, Send, 
  ArrowRight, Bot, PanelRightClose, PanelRightOpen, Play, 
  MoreHorizontal, FilePlus, FolderPlus, RefreshCw, Check, 
  TerminalSquare, Brain, Copy, FileDown, Edit2, Trash2
} from 'lucide-react';
import { AppProps, IDETab, AIModelProvider } from '../types';
import { useOS } from '../contexts/OSContext';
import { GeminiService } from '../services/geminiService';

const geminiService = new GeminiService();

type SidebarView = 'explorer' | 'search' | 'git';

export const CoderIDE: React.FC<AppProps> = () => {
  const { fileSystem, readFile, createFile, deleteFile, renameFile, executeCommand, addNotification } = useOS();
  
  // --- Layout State ---
  const [activeSidebar, setActiveSidebar] = useState<SidebarView>('explorer');
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [projectRootId, setProjectRootId] = useState('user');
  const [showProjectSelector, setShowProjectSelector] = useState(false);

  // --- Editor State ---
  const [tabs, setTabs] = useState<IDETab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root', 'home', 'user', 'desktop', 'projects']));
  
  // --- File Management State ---
  const [contextMenu, setContextMenu] = useState<{x: number, y: number, fileId: string} | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // --- Git State ---
  const [gitInitialized, setGitInitialized] = useState(false);
  const [gitChanges, setGitChanges] = useState<string[]>([]);

  // --- Terminal State ---
  const [terminalLines, setTerminalLines] = useState<string[]>(['Gemini Code Terminal v1.0', '$ type "help" for commands']);
  const [terminalInput, setTerminalInput] = useState('');

  // --- AI State ---
  const [chatMessages, setChatMessages] = useState<{role: 'user'|'model', text: string, thinking?: string}[]>([
      {role: 'model', text: 'Gemini 3.0 Pro connected. I can create files, run terminal commands, and write code directly.', thinking: 'System initialized. Ready for input.'}
  ]);
  const [aiInput, setAiInput] = useState('');
  const [activeModel, setActiveModel] = useState<AIModelProvider>('gemini-3-pro');
  const [isStreaming, setIsStreaming] = useState(false);
  const [showThinking, setShowThinking] = useState(true);

  const activeTab = tabs.find(t => t.id === activeTabId);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- File System Operations ---

  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openFile = (id: string, name: string) => {
    const existing = tabs.find(t => t.fileId === id);
    if (existing) {
      setActiveTabId(existing.id);
      return;
    }
    const content = readFile(id);
    const newTab: IDETab = {
      id: Math.random().toString(36).substr(2, 5),
      fileId: id,
      fileName: name,
      isDirty: false,
      content,
      cursorPos: 0
    };
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const newTabs = tabs.filter(t => t.id !== id);
    setTabs(newTabs);
    if (activeTabId === id && newTabs.length > 0) {
      setActiveTabId(newTabs[newTabs.length - 1].id);
    } else if (newTabs.length === 0) {
      setActiveTabId(null);
    }
  };

  const updateFileContent = (val: string) => {
    if (!activeTabId) return;
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, content: val, isDirty: true } : t));
    
    if (gitInitialized && activeTab) {
        if (!gitChanges.includes(activeTab.fileName)) {
            setGitChanges(prev => [...prev, activeTab.fileName]);
        }
    }
  };

  const saveFile = () => {
      if (activeTab) {
          const parentId = fileSystem[activeTab.fileId].parentId!;
          createFile(parentId, activeTab.fileName, activeTab.content, 'file');
          setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isDirty: false } : t));
          addNotification('File Saved', activeTab.fileName, 'coder');
      }
  };

  const handleRename = () => {
      if (renamingId && renameValue.trim()) {
          renameFile(renamingId, renameValue.trim());
          // Update open tabs if necessary
          setTabs(prev => prev.map(t => t.fileId === renamingId ? { ...t, fileName: renameValue.trim() } : t));
      }
      setRenamingId(null);
      setRenameValue('');
  };

  const handleDelete = (id: string) => {
      if (confirm('Are you sure you want to delete this item?')) {
          deleteFile(id);
          // Close tab if open
          const tab = tabs.find(t => t.fileId === id);
          if (tab) closeTab({ stopPropagation: () => {} } as any, tab.id);
      }
  };

  const handleContextMenu = (e: React.MouseEvent, fileId: string) => {
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({ x: e.clientX, y: e.clientY, fileId });
  };

  // --- AI Logic & Streaming ---

  const streamCodeToEditor = (code: string) => {
      if (!activeTabId) {
          addNotification('Error', 'Open a file to apply code.', 'coder');
          return;
      }
      
      // Insert at cursor
      const tab = tabs.find(t => t.id === activeTabId);
      if (!tab) return;

      const before = tab.content.substring(0, tab.cursorPos);
      const after = tab.content.substring(tab.cursorPos);
      const newContent = before + code + after;
      
      updateFileContent(newContent);
      setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, cursorPos: t.cursorPos + code.length } : t));
  };

  const createNewFileFromCode = (code: string, lang: string) => {
      const extMap: Record<string, string> = { 'javascript': 'js', 'typescript': 'ts', 'python': 'py', 'html': 'html', 'css': 'css', 'json': 'json' };
      const ext = extMap[lang] || 'txt';
      const name = `new_file_${Date.now()}.${ext}`;
      const id = createFile(projectRootId, name, code, 'file');
      openFile(id, name);
      addNotification('File Created', name, 'coder');
  };

  // Define IDE-specific Tool Handler
  const handleIDEToolCall = async (name: string, args: any) => {
    console.log(`[IDE Tool] ${name}`, args);
    switch (name) {
      case 'create_file': {
        const targetFolder = args.folderId || 'desktop';
        const fileId = createFile(targetFolder, args.fileName, args.content, 'file');
        if (/\.(html|js|ts|tsx|css|json|py|md|txt)$/i.test(args.fileName)) {
          openFile(fileId, args.fileName);
        }
        addNotification('AI Created File', `${args.fileName} in ${targetFolder}`, 'coder');
        return `File '${args.fileName}' created successfully in '${targetFolder}' and opened.`;
      }
      case 'run_terminal_command': {
        const result = await executeCommand(args.command, projectRootId);
        setTerminalLines(prev => [...prev, `$ ${args.command}`, result.output]);
        return result.output || "Command executed.";
      }
      case 'read_file':
        return readFile(args.fileId);
      case 'list_files':
        const files = fileSystem[args.folderId]?.children || [];
        return JSON.stringify(files.map(id => fileSystem[id].name));
      default:
        return `Tool ${name} not directly supported in IDE context.`;
    }
  };

  const handleChatSend = async () => {
      if (!aiInput.trim()) return;
      const prompt = aiInput;
      setAiInput('');
      
      setChatMessages(prev => [...prev, { role: 'user', text: prompt }]);
      setIsStreaming(true);

      setChatMessages(prev => [...prev, { role: 'model', text: '', thinking: '' }]);
      const msgIndex = chatMessages.length + 1; 

      try {
          let context = `You are an expert AI Pair Programmer inside GeminiOS CoderIDE.
          Active Model: ${activeModel}.
          User Context:
          - Open File: ${activeTab ? activeTab.fileName : 'None'}
          - Code Content:\n\`\`\`\n${activeTab ? activeTab.content : '(No file open)'}\n\`\`\`
          `;
          
          const fullMessage = `${context}\n\nUser Query: ${prompt}`;

          const response = await geminiService.sendMessage(fullMessage, handleIDEToolCall);

          let thinking = "";
          let content = response;
          
          const thinkMatch = response.match(/<thinking>([\s\S]*?)<\/thinking>/);
          if (thinkMatch) {
              thinking = thinkMatch[1].trim();
              content = response.replace(thinkMatch[0], '').trim();
          }

          // Simple simulation of streaming response for UI effect
          let currentThink = "";
          let currentText = "";
          const thinkChars = thinking.split('');
          const textChars = content.split('');
          
          if (thinking) {
              for (let i = 0; i < thinkChars.length; i += 5) {
                  currentThink += thinkChars.slice(i, i+5).join('');
                  setChatMessages(prev => {
                      const newArr = [...prev];
                      if (newArr[msgIndex]) newArr[msgIndex] = { ...newArr[msgIndex], thinking: currentThink };
                      return newArr;
                  });
                  await new Promise(r => setTimeout(r, 5));
              }
          }
          
          for (let i = 0; i < textChars.length; i += 5) {
              currentText += textChars.slice(i, i+5).join('');
              setChatMessages(prev => {
                  const newArr = [...prev];
                  if (newArr[msgIndex]) newArr[msgIndex] = { ...newArr[msgIndex], text: currentText, thinking: thinking }; 
                  return newArr;
              });
               await new Promise(r => setTimeout(r, 10));
          }
          
      } catch (error) {
          setChatMessages(prev => {
              const newArr = [...prev];
              if (newArr[msgIndex]) newArr[msgIndex] = { role: 'model', text: "Error connecting to AI service." };
              return newArr;
          });
      } finally {
          setIsStreaming(false);
      }
  };

  useEffect(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // --- Renderers ---

  const renderTree = (folderId: string, depth: number = 0) => {
    const node = fileSystem[folderId];
    if (!node || !node.children) return null;
    return node.children.map(childId => {
      const child = fileSystem[childId];
      if (!child) return null;
      const isFolder = child.type === 'folder';
      const isExpanded = expandedFolders.has(child.id);
      const isRenaming = renamingId === child.id;

      return (
        <div key={child.id} onContextMenu={(e) => handleContextMenu(e, child.id)}>
          <div 
            className={`flex items-center gap-1 py-1 hover:bg-[#2a2d2e] cursor-pointer text-sm ${activeTab?.fileId === child.id ? 'bg-[#37373d] text-white' : 'text-[#cccccc]'}`}
            style={{ paddingLeft: `${depth * 12 + 12}px` }}
            onClick={() => !isRenaming && (isFolder ? toggleFolder(child.id) : openFile(child.id, child.name))}
          >
            <span className="w-4 flex justify-center">
                {isFolder && (isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />)}
            </span>
            {isFolder ? <Folder size={14} className={isExpanded ? "text-blue-400" : "text-yellow-400"} /> : <FileCode size={14} className="text-blue-400" />}
            
            {isRenaming ? (
                <input 
                    autoFocus
                    className="bg-[#3c3c3c] text-white outline-none border border-blue-500 px-1 ml-1 w-full"
                    value={renameValue}
                    onChange={e => setRenameValue(e.target.value)}
                    onBlur={handleRename}
                    onKeyDown={e => e.key === 'Enter' && handleRename()}
                    onClick={e => e.stopPropagation()}
                />
            ) : (
                <span className="truncate ml-1">{child.name}</span>
            )}
            
            {gitChanges.includes(child.name) && <span className="ml-auto mr-2 text-[10px] text-yellow-500 font-bold">M</span>}
          </div>
          {isFolder && isExpanded && renderTree(child.id, depth + 1)}
        </div>
      );
    });
  };

  const renderChatMessage = (msg: {role: 'user'|'model', text: string, thinking?: string}, i: number) => {
      return (
        <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''} group`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${msg.role === 'model' ? 'bg-gradient-to-br from-purple-600 to-blue-600' : 'bg-blue-600'}`}>
                {msg.role === 'model' ? <Bot size={14} className="text-white" /> : <div className="text-[10px] font-bold text-white">U</div>}
            </div>
            <div className="flex flex-col gap-2 max-w-[90%] min-w-0">
                {/* Reasoning Stream */}
                {msg.role === 'model' && msg.thinking && (
                    <div className="border-l-2 border-purple-500/30 pl-2 ml-1">
                        <details open={showThinking} className="text-xs text-purple-300/80">
                            <summary className="cursor-pointer hover:text-purple-300 flex items-center gap-1 font-medium select-none">
                                <Brain size={12} /> Reasoning Process
                            </summary>
                            <div className="mt-2 font-mono bg-black/20 p-2 rounded whitespace-pre-wrap animate-in fade-in">
                                {msg.thinking}
                            </div>
                        </details>
                    </div>
                )}

                {/* Response Text & Code Blocks */}
                <div className={`text-xs whitespace-pre-wrap leading-relaxed ${msg.role === 'user' ? 'bg-blue-600 text-white p-2 rounded' : 'text-gray-200'}`}>
                    {msg.role === 'user' ? msg.text : (
                        <div>
                            {msg.text.split(/(```[\s\S]*?```)/g).map((part, idx) => {
                                if (part.startsWith('```')) {
                                    // Code Block Logic
                                    const lines = part.split('\n');
                                    const lang = lines[0].replace('```', '').trim();
                                    const code = lines.slice(1, -1).join('\n');
                                    return (
                                        <div key={idx} className="my-2 rounded-md overflow-hidden border border-[#454545] bg-[#1e1e1e]">
                                            <div className="flex items-center justify-between px-3 py-1 bg-[#2d2d2d] border-b border-[#454545]">
                                                <span className="text-[10px] uppercase font-bold text-gray-400">{lang || 'CODE'}</span>
                                                <div className="flex gap-2">
                                                    <button 
                                                        onClick={() => createNewFileFromCode(code, lang)}
                                                        className="flex items-center gap-1 text-[10px] hover:text-white text-gray-400"
                                                        title="Save as new file"
                                                    >
                                                        <FilePlus size={12} /> New File
                                                    </button>
                                                    <button 
                                                        onClick={() => streamCodeToEditor(code)}
                                                        className="flex items-center gap-1 text-[10px] hover:text-white text-green-400 font-medium"
                                                        title="Insert at cursor position"
                                                    >
                                                        <Play size={12} /> Apply
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="p-3 overflow-x-auto font-mono text-xs text-[#d4d4d4]">
                                                {code}
                                            </div>
                                        </div>
                                    )
                                }
                                return <span key={idx}>{part}</span>
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
      )
  };

  return (
    <div className="flex h-full bg-[#1e1e1e] text-[#cccccc] font-sans overflow-hidden" onClick={() => setContextMenu(null)}>
      {/* Activity Bar (Left) */}
      <div className="w-12 bg-[#333333] flex flex-col items-center py-2 gap-2 border-r border-[#1e1e1e] z-20">
        <button onClick={() => setActiveSidebar('explorer')} className={`p-3 w-full flex justify-center border-l-2 ${activeSidebar === 'explorer' ? 'border-white text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}><Folder size={24} /></button>
        <button onClick={() => setActiveSidebar('search')} className={`p-3 w-full flex justify-center border-l-2 ${activeSidebar === 'search' ? 'border-white text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}><Search size={24} /></button>
        <button onClick={() => setActiveSidebar('git')} className={`p-3 w-full flex justify-center border-l-2 ${activeSidebar === 'git' ? 'border-white text-white' : 'border-transparent text-gray-500 hover:text-gray-300'}`}><GitBranch size={24} /></button>
        <div className="flex-1" />
        <button className="p-3 w-full flex justify-center text-gray-500 hover:text-white"><Settings size={24} /></button>
      </div>

      {/* Left Sidebar */}
      <div className="w-64 bg-[#252526] flex flex-col border-r border-[#1e1e1e]">
          {activeSidebar === 'explorer' && (
              <div className="flex-1 flex flex-col">
                  <div className="h-10 flex items-center justify-between px-4 text-xs font-bold uppercase tracking-wider text-gray-400">
                      <span>Explorer</span>
                      <div className="flex gap-1">
                          <FilePlus size={14} className="cursor-pointer hover:text-white" onClick={() => { createFile(projectRootId, 'NewFile.txt', ''); toggleFolder(projectRootId); }}/>
                          <FolderPlus size={14} className="cursor-pointer hover:text-white" onClick={() => { createFile(projectRootId, 'NewFolder', '', 'folder'); toggleFolder(projectRootId); }}/>
                      </div>
                  </div>
                  
                  <div className="px-4 py-2 bg-[#383838] text-white text-xs font-bold flex items-center justify-between cursor-pointer" onClick={() => setShowProjectSelector(!showProjectSelector)}>
                      <span className="flex items-center gap-1 uppercase"><ChevronDown size={12}/> {fileSystem[projectRootId]?.name || 'Project'}</span>
                  </div>
                  {showProjectSelector && (
                      <div className="bg-[#333] border-b border-black/50 z-10">
                          {['user', 'desktop', 'documents', 'projects'].map(id => (
                              <div key={id} className="px-4 py-2 hover:bg-blue-600 cursor-pointer text-xs flex items-center gap-2 text-white" onClick={() => { setProjectRootId(id); setShowProjectSelector(false); }}>
                                  <Folder size={12} /> {fileSystem[id]?.name}
                              </div>
                          ))}
                      </div>
                  )}

                  <div className="flex-1 overflow-y-auto mt-2" onContextMenu={(e) => e.preventDefault()}>
                      {renderTree(projectRootId)}
                  </div>
              </div>
          )}
          {/* Other sidebars (Search, Git) hidden for brevity but exist in structure */}
          {activeSidebar === 'search' && <div className="p-4 text-sm text-gray-400">Search not implemented yet.</div>}
          {activeSidebar === 'git' && <div className="p-4 text-sm text-gray-400">Git functionality available via terminal.</div>}
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#1e1e1e]">
        {/* Editor Tabs */}
        <div className="h-9 flex bg-[#252526] border-b border-black/20 justify-between items-center pr-2">
             <div className="flex overflow-x-auto no-scrollbar h-full">
                {tabs.map(tab => (
                    <div key={tab.id} onClick={() => setActiveTabId(tab.id)} className={`flex items-center gap-2 px-3 text-xs border-r border-black/20 min-w-[120px] max-w-[200px] cursor-pointer select-none h-full ${activeTabId === tab.id ? 'bg-[#1e1e1e] text-white border-t-2 border-t-blue-500' : 'bg-[#2d2d2d] hover:bg-[#2a2d2e] text-[#969696]'}`}>
                    <FileCode size={14} className="text-blue-400" />
                    <span className="truncate flex-1">{tab.fileName}</span>
                    {tab.isDirty && <div className="w-2 h-2 rounded-full bg-white/80" />}
                    <X size={14} className="opacity-0 group-hover:opacity-100 hover:bg-gray-600 rounded p-0.5" onClick={(e) => closeTab(e, tab.id)} />
                    </div>
                ))}
            </div>
            <div className="flex items-center gap-2">
                 <button onClick={() => saveFile()} title="Save (Ctrl+S)" className="text-gray-400 hover:text-white"><Save size={16} /></button>
                 <button onClick={() => executeCommand(`npm run start`, projectRootId)} title="Run Project" className="text-green-500 hover:text-green-400"><Play size={16} /></button>
                 <button 
                    onClick={() => setIsRightPanelOpen(!isRightPanelOpen)} 
                    title="Toggle AI Chat" 
                    className={`p-1 rounded ${isRightPanelOpen ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                 >
                    {isRightPanelOpen ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
                 </button>
            </div>
        </div>

        {/* Editor Surface */}
        <div className="flex-1 relative flex">
          <div className="flex-1 relative">
              {activeTab ? (
                <textarea ref={textareaRef} className="w-full h-full bg-[#1e1e1e] text-[#d4d4d4] font-mono text-sm p-4 resize-none outline-none leading-relaxed selection:bg-blue-900/50" value={activeTab.content} onChange={(e) => updateFileContent(e.target.value)} onSelect={(e) => setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, cursorPos: e.currentTarget.selectionStart } : t))} spellCheck={false} />
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-600 gap-4 select-none">
                    <Command size={64} strokeWidth={1} />
                    <p className="text-sm">Open a file to start coding</p>
                </div>
            )}
          </div>
        </div>

        {/* Bottom Terminal */}
        <div className="h-32 bg-[#1e1e1e] border-t border-[#414141] flex flex-col">
           <div className="flex items-center px-4 h-8 bg-[#252526] gap-6 text-[11px] text-gray-400 uppercase tracking-wider font-semibold">
              <span className="text-white border-b border-white py-1">Terminal</span>
           </div>
           <div className="flex-1 p-2 font-mono text-sm overflow-y-auto" onClick={() => document.getElementById('ide-term-input')?.focus()}>
              {terminalLines.map((line, i) => <div key={i} className="mb-1 text-gray-300 break-all">{line}</div>)}
              <div className="flex items-center">
                  <span className="text-blue-400 mr-2 font-bold">$</span>
                  <input id="ide-term-input" className="flex-1 bg-transparent border-none outline-none text-gray-300" value={terminalInput} onChange={e => setTerminalInput(e.target.value)} onKeyDown={async (e) => {
                      if(e.key === 'Enter') {
                          setTerminalLines(p => [...p, `$ ${terminalInput}`]);
                          const res = await executeCommand(terminalInput, projectRootId);
                          setTerminalLines(p => [...p, res.output]);
                          setTerminalInput('');
                      }
                  }} autoComplete="off" />
              </div>
           </div>
        </div>
      </div>

      {/* Right AI Panel */}
      {isRightPanelOpen && (
          <div className="w-96 bg-[#252526] border-l border-[#1e1e1e] flex flex-col shadow-xl">
               <div className="h-9 flex items-center px-3 justify-between bg-[#252526] border-b border-black/20">
                   <span className="text-xs font-bold uppercase text-gray-300 flex items-center gap-2"><Sparkles size={12}/> AI Chat</span>
                   <div className="flex gap-2">
                       <button onClick={() => setShowThinking(!showThinking)} className={`p-1 rounded ${showThinking ? 'text-blue-400' : 'text-gray-500'}`} title="Toggle Thinking Stream"><Brain size={14}/></button>
                       <select className="bg-[#3c3c3c] text-[10px] text-white px-2 py-0.5 rounded outline-none" value={activeModel} onChange={(e) => setActiveModel(e.target.value as AIModelProvider)}>
                            <option value="gemini-3-pro">Gemini 3.0 Pro</option>
                       </select>
                   </div>
               </div>
               
               <div className="flex-1 overflow-y-auto p-3 space-y-4 font-sans">
                    {chatMessages.map((msg, i) => renderChatMessage(msg, i))}
                    <div ref={chatEndRef} />
               </div>
               
               <div className="p-3 border-t border-[#3c3c3c]">
                    <div className="relative bg-[#3c3c3c] rounded-md border border-[#454545] focus-within:border-blue-500">
                        <textarea className="w-full bg-transparent text-white text-xs p-2 pr-8 resize-none outline-none h-20" placeholder="Ask Gemini to write code..." value={aiInput} onChange={e => setAiInput(e.target.value)} onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSend(); }}} />
                        <button onClick={handleChatSend} disabled={!aiInput.trim() || isStreaming} className="absolute right-2 bottom-2 p-1 bg-blue-600 rounded hover:bg-blue-500 text-white disabled:opacity-50"><Send size={14} /></button>
                    </div>
               </div>
          </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
          <div className="absolute z-50 bg-[#252526] border border-[#454545] shadow-xl rounded py-1 w-40 text-xs text-white" style={{ top: contextMenu.y, left: contextMenu.x }}>
              <button className="w-full text-left px-3 py-2 hover:bg-[#094771] flex items-center gap-2" onClick={() => { setRenamingId(contextMenu.fileId); setRenameValue(fileSystem[contextMenu.fileId].name); setContextMenu(null); }}><Edit2 size={12}/> Rename</button>
              <button className="w-full text-left px-3 py-2 hover:bg-red-900/50 text-red-300 flex items-center gap-2" onClick={() => { handleDelete(contextMenu.fileId); setContextMenu(null); }}><Trash2 size={12}/> Delete</button>
          </div>
      )}
    </div>
  );
};
