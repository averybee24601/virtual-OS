import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2, Image as ImageIcon, Video, Maximize2, Camera } from 'lucide-react';
import { AppProps } from '../types';
import { GeminiService } from '../services/geminiService';
import { useOS } from '../contexts/OSContext';

const geminiService = new GeminiService();

export const GeminiAssistant: React.FC<AppProps> = ({ embedded, data, hoverContext }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string, image?: string, video?: string }[]>([
    { role: 'model', text: embedded ? "How can I help you with this page?" : "System online. I have root access to GeminiOS 3.0. I can control the kernel, manage packages, and execute code. How can I assist you?" }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { openApp, listFiles, readFile, createFile, setWallpaper, executeCommand } = useOS();

  // Tool Handler Logic
  const handleToolCall = async (name: string, args: any) => {
    console.log(`Executing OS Tool: ${name}`, args);
    switch (name) {
      case 'open_app':
        openApp(args.appId);
        return `Opened app: ${args.appId}`;
      case 'browse_website':
        openApp('browser', { url: args.url });
        return `Opened browser to: ${args.url}`;
      case 'analyze_current_page':
         if (embedded && data?.context) {
             return `Current Page Content (Truncated for analysis): ${data.context.substring(0, 2000)}...`;
         }
         return "No active page context available.";
      case 'take_screenshot':
         if (window.confirm("Gemini wants to view your screen to help you. Allow access?")) {
             try {
                 const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                 const track = stream.getVideoTracks()[0];
                 const video = document.createElement('video');
                 video.style.display = 'none';
                 video.srcObject = stream;
                 
                 await new Promise<void>((resolve) => {
                     video.onloadedmetadata = () => {
                         video.play().then(() => resolve());
                     };
                 });
                 
                 const canvas = document.createElement('canvas');
                 canvas.width = video.videoWidth;
                 canvas.height = video.videoHeight;
                 const ctx = canvas.getContext('2d');
                 ctx?.drawImage(video, 0, 0);
                 
                 const base64 = canvas.toDataURL('image/png').split(',')[1];
                 
                 track.stop();
                 video.remove();
                 
                 handleSend(`SCREENSHOT:${base64}`); 
                 return "Screenshot captured and sent for analysis.";
             } catch (e) {
                 return "User denied screen access or capture failed.";
             }
         }
         return "Permission denied by user.";
      case 'run_terminal_command':
        const result = await executeCommand(args.command, args.workingDirId || 'user');
        return result.output || "Command executed successfully (no output).";
      case 'list_files':
        const files = listFiles(args.folderId);
        return JSON.stringify(files.map(f => ({ id: f.id, name: f.name, type: f.type })));
      case 'read_file':
        return readFile(args.fileId);
      case 'create_file':
        const fileId = createFile(args.folderId, args.fileName, args.content);
        return `File created with ID: ${fileId}`;
      case 'generate_image':
        try {
            const base64Image = await geminiService.generateImage(args.prompt);
            if (base64Image) {
                const folder = args.folderId || 'pictures';
                const fileName = args.fileName || `generated_${Date.now()}.png`;
                createFile(folder, fileName, base64Image, 'file');
                
                setMessages(prev => [...prev, { 
                    role: 'model', 
                    text: `Generated image: ${fileName}`, 
                    image: base64Image 
                }]);
                
                return `Image generated and saved to /home/user/${folder}/${fileName}`;
            }
            return "Failed to generate image data.";
        } catch (e: any) {
            return `Image generation failed: ${e.message}`;
        }
      case 'generate_video':
         try {
             const videoUrl = await geminiService.generateVideo(args.prompt);
             if (videoUrl) {
                 const folder = 'downloads';
                 const fileName = args.fileName || `video_${Date.now()}.mp4`;
                 createFile(folder, fileName, videoUrl, 'file');
                 setMessages(prev => [...prev, {
                     role: 'model',
                     text: `Generated video: ${fileName}`,
                     video: videoUrl
                 }]);
                 return `Video generated and saved to ${fileName}`;
             }
             return "Failed to generate video.";
         } catch (e: any) {
             return `Video generation failed: ${e.message}`;
         }
      case 'change_wallpaper':
        setWallpaper(args.keyword);
        return `Wallpaper changed to ${args.keyword}`;
      default:
        return `Error: Unknown tool ${name}`;
    }
  };

  const handleSend = async (overrideInput?: string) => {
    const txt = overrideInput || input;
    if (!txt.trim()) return;

    let fullPrompt = txt;
    
    // Context Awareness injection
    if (hoverContext && embedded) {
        fullPrompt = `[System: User is hovering over ${hoverContext.type}: "${hoverContext.title}" URL: ${hoverContext.url}] ${txt}`;
    }

    const userMsg = txt.startsWith("SCREENSHOT:") ? "Sending Screen Capture..." : txt;
    
    if (!overrideInput) setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const responseText = await geminiService.sendMessage(fullPrompt, handleToolCall);
      if (responseText && responseText !== "Action completed.") {
        setMessages(prev => [...prev, { role: 'model', text: responseText }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error processing your request." }]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className={`flex flex-col h-full bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${embedded ? '' : ''}`}>
      {!embedded && (
        <div className="p-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-white dark:bg-slate-800">
          <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
             <Sparkles size={18} className="text-blue-500" /> Gemini 3.0 Assistant
          </div>
        </div>
      )}

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex items-start gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            {!embedded && (
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'model' ? 'bg-gradient-to-br from-blue-500 to-purple-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                {msg.role === 'model' ? <Sparkles size={16} className="text-white" /> : <User size={16} />}
              </div>
            )}
            <div className={`flex flex-col gap-2 max-w-[90%]`}>
                <div className={`p-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-tl-none shadow-sm'
                }`}>
                {msg.text}
                </div>
                {msg.image && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-black/5">
                        <img src={msg.image} alt="Generated" className="max-w-full h-auto" />
                    </div>
                )}
                {msg.video && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-black">
                        <video src={msg.video} controls className="w-full h-auto" />
                    </div>
                )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 ml-2">
             <Loader2 size={12} className="animate-spin" /> Thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={embedded ? "Ask about this page..." : "Ask anything..."}
            className={`w-full bg-slate-100 dark:bg-slate-900 border-0 rounded-full focus:ring-2 focus:ring-blue-500 dark:text-white placeholder-slate-400 outline-none transition-all ${embedded ? 'py-2 pl-3 pr-10 text-sm' : 'py-3 pl-4 pr-12'}`}
          />
          <button 
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className={`absolute right-1.5 p-1.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
          >
            <Send size={14} />
          </button>
        </div>
        {!embedded && (
           <div className="flex gap-2 mt-2 justify-center">
              <button className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-500" onClick={() => handleSend('Generate an image of a futuristic city')}>
                  <ImageIcon size={12} /> Gen Image
              </button>
              <button className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-500" onClick={() => handleSend('Generate a video of a cat flying')}>
                  <Video size={12} /> Gen Video
              </button>
              <button className="text-xs flex items-center gap-1 text-slate-500 hover:text-blue-500" onClick={() => handleSend('Take a screenshot and analyze it')}>
                  <Camera size={12} /> Screenshot
              </button>
           </div>
        )}
        {/* Context Indicator */}
        {hoverContext && embedded && (
            <div className="mt-2 px-2 text-xs text-blue-500 truncate border-l-2 border-blue-500">
                Context: {hoverContext.title || hoverContext.url}
            </div>
        )}
      </div>
    </div>
  );
};