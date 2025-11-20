import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, SkipBack, SkipForward, FileAudio, Video, AlertCircle } from 'lucide-react';
import { AppProps } from '../types';
import { useOS } from '../contexts/OSContext';

export const MediaPlayer: React.FC<AppProps> = ({ data }) => {
  const { fileSystem } = useOS();
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState<{ name: string, url: string, type: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (data && data.fileId) {
        const file = fileSystem[data.fileId];
        if (file && file.content) {
            setError(null);
            setCurrentFile({
                name: file.name,
                url: file.content,
                type: file.mimeType || (file.name.endsWith('.mp3') ? 'audio' : 'video')
            });
            // Slight delay to ensure DOM is ready for play attempt
            setTimeout(() => {
                if(mediaRef.current) {
                    const playPromise = mediaRef.current.play();
                    if (playPromise !== undefined) {
                        playPromise
                            .then(() => setIsPlaying(true))
                            .catch(e => console.log("Autoplay blocked or aborted", e));
                    }
                }
            }, 100);
        } else {
            setError("File not found or empty.");
        }
    }
  }, [data, fileSystem]);

  const togglePlay = () => {
      if (mediaRef.current) {
          if (isPlaying) mediaRef.current.pause();
          else mediaRef.current.play().catch(console.error);
          setIsPlaying(!isPlaying);
      }
  };

  const handleTimeUpdate = () => {
      if (mediaRef.current) {
          const duration = mediaRef.current.duration;
          const currentTime = mediaRef.current.currentTime;
          if (Number.isFinite(duration) && duration > 0) {
            const prog = (currentTime / duration) * 100;
            setProgress(prog || 0);
          }
      }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mediaRef.current) {
        const duration = mediaRef.current.duration;
        // CRITICAL FIX: Ensure duration is valid/finite before setting currentTime
        if (Number.isFinite(duration) && duration > 0) {
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            mediaRef.current.currentTime = pos * duration;
        }
    }
  };

  const handleError = (e: any) => {
      console.error("Media Error:", e);
      setIsPlaying(false);
      setError("The element has no supported sources or the file format is unsupported.");
  };

  return (
    <div className="flex flex-col h-full bg-black text-white">
       {/* Visualizer / Screen */}
       <div className="flex-1 relative flex items-center justify-center bg-slate-900 overflow-hidden">
           {currentFile && currentFile.url && !error ? (
               <video 
                ref={mediaRef}
                src={currentFile.url}
                className="max-w-full max-h-full"
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => setIsPlaying(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={handleError}
                playsInline
               />
           ) : (
               <div className="text-slate-600 flex flex-col items-center p-4 text-center">
                   {error ? (
                       <>
                        <AlertCircle size={64} className="text-red-500 mb-4" />
                        <span className="text-red-400">{error}</span>
                       </>
                   ) : (
                       <>
                        <Video size={64} />
                        <span className="mt-4">No Media Selected</span>
                       </>
                   )}
               </div>
           )}
           
           {/* Overlay Title */}
           {currentFile && !error && (
               <div className="absolute top-0 left-0 w-full bg-gradient-to-b from-black/70 to-transparent p-4 pointer-events-none">
                   <h3 className="font-bold truncate">{currentFile.name}</h3>
               </div>
           )}
       </div>

       {/* Controls */}
       <div className="h-24 bg-slate-800 p-4 flex flex-col gap-2 select-none">
           {/* Progress Bar */}
           <div 
            className="relative w-full h-1 bg-slate-600 rounded-full cursor-pointer group py-2 -my-2" // Added padding for easier clicking
            onClick={handleSeek}
           >
               <div className="absolute top-1/2 -translate-y-1/2 w-full h-1 bg-slate-600 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: `${progress}%` }} />
               </div>
               <div 
                className="absolute w-3 h-3 bg-white rounded-full top-1/2 -translate-y-1/2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity" 
                style={{ left: `${progress}%`, marginLeft: '-6px' }} 
               />
           </div>

           <div className="flex items-center justify-between mt-2">
               <div className="flex gap-4 items-center">
                   <button className="text-slate-400 hover:text-white"><SkipBack size={20} /></button>
                   <button 
                    onClick={togglePlay}
                    disabled={!currentFile || !!error}
                    className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                   >
                       {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                   </button>
                   <button className="text-slate-400 hover:text-white"><SkipForward size={20} /></button>
               </div>

               <div className="flex items-center gap-2">
                   <Volume2 size={18} className="text-slate-400" />
                   <div className="w-20 h-1 bg-slate-600 rounded-full">
                       <div className="w-3/4 h-full bg-slate-400 rounded-full" />
                   </div>
               </div>
           </div>
       </div>
    </div>
  );
};