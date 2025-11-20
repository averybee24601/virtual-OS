
import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2, Settings, Plus, MessageSquare, Key, Check, AlertCircle } from 'lucide-react';
import { AppProps, AIModelProvider } from '../types';
import { GeminiService } from '../services/geminiService';
import { useOS } from '../contexts/OSContext';

const geminiService = new GeminiService();

interface ChatSession {
  id: string;
  title: string;
  messages: { role: 'user' | 'model', text: string, image?: string, video?: string }[];
  model: AIModelProvider;
  timestamp: number;
}

export const AIAssistantApp: React.FC<AppProps> = () => {
  const { openApp, listFiles, readFile, createFile, setWallpaper, executeCommand } = useOS();
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: '1', title: 'New Conversation', messages: [], model: 'gemini-3-pro', timestamp: Date.now() }
  ]);
  const [activeSessionId, setActiveSessionId] = useState('1');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeys, setApiKeys] = useState({ claude: '', openai: '' });

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.messages, isLoading]);

  // --- Tool Handler (Copied from GeminiAssistant) ---
  const handleToolCall = async (name: string, args: any) => {
    console.log(`[Full App Tool] ${name}`, args);
    switch (name) {
      case 'open_app':
        openApp(args.appId);
        return `Opened app: ${args.appId}`;
      case 'browse_website':
        openApp('browser', { url: args.url });
        return `Opened browser to: ${args.url}`;
      case 'run_terminal_command':
        const result = await executeCommand(args.command, 'user');
        return result.output || "Command executed.";
      case 'list_files':
        const files = listFiles(args.folderId);
        return JSON.stringify(files.map(f => ({ id: f.id, name: f.name, type: f.type })));
      case 'read_file':
        return readFile(args.fileId);
      case 'create_file':
        const fileId = createFile(args.folderId || 'desktop', args.fileName, args.content);
        return `File created: ${args.fileName}`;
      case 'change_wallpaper':
        setWallpaper(args.keyword);
        return `Wallpaper changed to ${args.keyword}`;
      case 'generate_image':
        try {
            const base64Image = await geminiService.generateImage(args.prompt);
            if (base64Image) {
                const fileName = args.fileName || `img_${Date.now()}.png`;
                createFile('pictures', fileName, base64Image, 'file');
                // Update last message with image (hacky but works for demo)
                setSessions(prev => prev.map(s => s.id === activeSessionId ? {
                    ...s,
                    messages: [...s.messages, { role: 'model', text: `Generated image: ${fileName}`, image: base64Image }]
                } : s));
                return `Image generated and saved.`;
            }
            return "Failed to generate image.";
        } catch (e: any) { return `Error: ${e.message}`; }
      case 'generate_video':
        try {
            const videoUrl = await geminiService.generateVideo(args.prompt);
            if (videoUrl) {
                const fileName = args.fileName || `vid_${Date.now()}.mp4`;
                createFile('downloads', fileName, videoUrl, 'file');
                setSessions(prev => prev.map(s => s.id === activeSessionId ? {
                    ...s,
                    messages: [...s.messages, { role: 'model', text: `Generated video: ${fileName}`, video: videoUrl }]
                } : s));
                return `Video generated.`;
            }
            return "Failed to generate video.";
        } catch (e: any) { return `Error: ${e.message}`; }
      default:
        return `Tool ${name} executed.`;
    }
  };

  const createSession = () => {
    const newId = Math.random().toString(36).substr(2, 9);
    setSessions(prev => [{ 
      id: newId, 
      title: 'New Chat', 
      messages: [], 
      model: 'gemini-3-pro', 
      timestamp: Date.now() 
    }, ...prev]);
    setActiveSessionId(newId);
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const currentInput = input;
    setInput('');
    
    const updatedMessages = [...activeSession.messages, { role: 'user' as const, text: currentInput }];
    
    setSessions(prev => prev.map(s => s.id === activeSessionId ? {
      ...s,
      messages: updatedMessages,
      title: s.messages.length === 0 ? currentInput.slice(0, 30) : s.title
    } : s));

    setIsLoading(true);

    let responseText = '';
    
    try {
      if (activeSession.model === 'gemini-3-pro') {
         // Use Real Gemini Service WITH Tools
         responseText = await geminiService.sendMessage(currentInput, handleToolCall);
      } else if (activeSession.model === 'claude-3-5-sonnet') {
         if (!apiKeys.claude) {
           responseText = "Error: Please provide a Claude API Key in settings.";
         } else {
           await new Promise(r => setTimeout(r, 1500)); 
           responseText = "[Claude 3.5 Sonnet Simulation]\nI am analyzing your request with high reasoning capabilities. Here is the answer...";
         }
      } else if (activeSession.model === 'openai-codex') {
         if (!apiKeys.openai) {
           responseText = "Error: Please provide an OpenAI API Key in settings.";
         } else {
           await new Promise(r => setTimeout(r, 1500));
           responseText = "[OpenAI Codex Simulation]\nHere is the generated code snippet based on your prompt...";
         }
      }
    } catch (e) {
      responseText = "Error connecting to AI service.";
    }

    // Avoid duplicating messages if tool handler already added one (like images)
    // Simple check: if responseText is generic "Action completed" and we handled a tool, we might skip
    // But for text responses, we append.
    if (responseText && responseText !== 'Action completed.') {
        setSessions(prev => prev.map(s => s.id === activeSessionId ? {
        ...s,
        messages: [...s.messages, { role: 'model' as const, text: responseText }]
        } : s));
    }
    
    setIsLoading(false);
  };

  const handleModelChange = (model: AIModelProvider) => {
    setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, model } : s));
  };

  return (
    <div className="flex h-full bg-white dark:bg-[#0d1117] text-slate-900 dark:text-slate-100 font-sans">
      {/* Sidebar */}
      <div className="w-64 bg-slate-50 dark:bg-[#161b22] border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <button 
            onClick={createSession}
            className="w-full flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors font-medium text-sm"
          >
            <Plus size={16} /> New Chat
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map(session => (
            <button
              key={session.id}
              onClick={() => setActiveSessionId(session.id)}
              className={`w-full text-left px-3 py-3 rounded-md text-sm flex items-center gap-3 transition-colors ${activeSessionId === session.id ? 'bg-white dark:bg-[#21262d] shadow-sm border border-slate-200 dark:border-slate-700' : 'hover:bg-slate-100 dark:hover:bg-[#21262d]/50 text-slate-600 dark:text-slate-400'}`}
            >
              <MessageSquare size={16} />
              <span className="truncate">{session.title}</span>
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-blue-500"
          >
            <Settings size={16} /> Settings & Keys
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Top Bar / Model Switcher */}
        <div className="h-14 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 bg-white/50 dark:bg-[#0d1117]/50 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-500">Model:</span>
            <select 
              value={activeSession.model}
              onChange={(e) => handleModelChange(e.target.value as AIModelProvider)}
              className="bg-transparent font-semibold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
            >
              <option value="gemini-3-pro">Gemini 3.0 Pro</option>
              <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
              <option value="openai-codex">OpenAI Codex</option>
            </select>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
             <div className={`w-2 h-2 rounded-full ${activeSession.model === 'gemini-3-pro' ? 'bg-green-500' : apiKeys[activeSession.model === 'claude-3-5-sonnet' ? 'claude' : 'openai'] ? 'bg-green-500' : 'bg-yellow-500'}`} />
             {activeSession.model === 'gemini-3-pro' ? 'System Integrated' : (apiKeys[activeSession.model === 'claude-3-5-sonnet' ? 'claude' : 'openai'] ? 'Key Active' : 'Key Required')}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeSession.messages.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4 opacity-50">
                <Sparkles size={48} />
                <p className="text-lg font-medium">How can I help you today?</p>
             </div>
          ) : (
            activeSession.messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-4 max-w-3xl mx-auto ${msg.role === 'user' ? 'justify-end' : ''}`}>
                 {msg.role === 'model' && (
                   <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white flex-shrink-0 mt-1">
                     <Bot size={16} />
                   </div>
                 )}
                 <div className={`rounded-2xl px-5 py-3 max-w-[80%] leading-relaxed whitespace-pre-wrap shadow-sm ${
                   msg.role === 'user' 
                     ? 'bg-blue-600 text-white rounded-br-none' 
                     : 'bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-700 rounded-bl-none text-slate-800 dark:text-slate-200'
                 }`}>
                   {msg.text}
                   {msg.image && <img src={msg.image} alt="Generated content" className="mt-2 rounded-lg max-w-full" />}
                   {msg.video && <video src={msg.video} controls className="mt-2 rounded-lg max-w-full" />}
                 </div>
                 {msg.role === 'user' && (
                   <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 flex-shrink-0 mt-1">
                     <User size={16} />
                   </div>
                 )}
              </div>
            ))
          )}
          {isLoading && (
             <div className="max-w-3xl mx-auto flex gap-4">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white">
                   <Loader2 size={16} className="animate-spin" />
                </div>
                <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-slate-700 px-5 py-3 rounded-2xl rounded-bl-none text-slate-500 text-sm animate-pulse">
                   Thinking...
                </div>
             </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-6 pt-2">
          <div className="max-w-3xl mx-auto relative">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder={`Message ${activeSession.model === 'gemini-3-pro' ? 'Gemini' : activeSession.model === 'claude-3-5-sonnet' ? 'Claude' : 'Codex'}...`}
              className="w-full bg-slate-100 dark:bg-[#161b22] border border-slate-200 dark:border-slate-700 rounded-xl py-4 pl-5 pr-12 outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-200 shadow-sm"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={18} />
            </button>
          </div>
          <div className="text-center mt-2 text-xs text-slate-400">
            AI can make mistakes. Verify generated code and information.
          </div>
        </div>

        {/* Settings Modal */}
        {showSettings && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
             <div className="bg-white dark:bg-[#161b22] w-full max-w-md rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Key size={20} className="text-blue-500" /> API Configuration
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                  Enter your API keys to enable third-party models. Keys are stored locally in memory for this session.
                </p>
                
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Claude 3.5 Sonnet Key</label>
                    <div className="flex gap-2">
                      <input 
                        type="password" 
                        value={apiKeys.claude}
                        onChange={e => setApiKeys({...apiKeys, claude: e.target.value})}
                        placeholder="sk-ant-..."
                        className="flex-1 bg-slate-100 dark:bg-[#0d1117] border border-slate-200 dark:border-slate-700 rounded p-2 text-sm outline-none focus:border-blue-500"
                      />
                      {apiKeys.claude && <Check size={20} className="text-green-500" />}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">OpenAI Codex Key</label>
                    <div className="flex gap-2">
                      <input 
                        type="password" 
                        value={apiKeys.openai}
                        onChange={e => setApiKeys({...apiKeys, openai: e.target.value})}
                        placeholder="sk-..."
                        className="flex-1 bg-slate-100 dark:bg-[#0d1117] border border-slate-200 dark:border-slate-700 rounded p-2 text-sm outline-none focus:border-blue-500"
                      />
                      {apiKeys.openai && <Check size={20} className="text-green-500" />}
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-end">
                  <button 
                    onClick={() => setShowSettings(false)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium"
                  >
                    Done
                  </button>
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
