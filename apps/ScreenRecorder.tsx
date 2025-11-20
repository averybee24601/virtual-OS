import React, { useState } from 'react';
import { Disc, StopCircle, Monitor, Video, Mic } from 'lucide-react';
import { AppProps } from '../types';
import { useOS } from '../contexts/OSContext';

export const ScreenRecorder: React.FC<AppProps> = () => {
  const { createFile } = useOS();
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [timer, setTimer] = useState(0);

  React.useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    } else {
      setTimer(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
          video: true, 
          audio: true 
      });
      
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = () => {
              const base64 = reader.result as string;
              const fileName = `screen_rec_${Date.now()}.webm`;
              createFile('videos', fileName, base64, 'file');
              // Stop all tracks
              stream.getTracks().forEach(track => track.stop());
              alert(`Recording saved to /videos/${fileName}`);
          };
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);

      // Handle user clicking "Stop Sharing" in browser UI
      stream.getVideoTracks()[0].onended = () => {
          recorder.stop();
          setIsRecording(false);
      };

    } catch (err) {
      console.error("Screen record error", err);
    }
  };

  const stopRecording = () => {
      mediaRecorder?.stop();
      setIsRecording(false);
  };

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, '0');
    const secs = (s % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white p-8 items-center justify-center">
        <div className="text-center mb-8">
            <h1 className="text-2xl font-bold mb-2">Gemini Screen Recorder</h1>
            <p className="text-slate-400">Capture your desktop, apps, or browser tabs.</p>
        </div>

        <div className="mb-8">
            <div className="w-48 h-32 bg-slate-800 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-600 relative overflow-hidden">
                {isRecording ? (
                    <div className="absolute inset-0 bg-red-900/20 flex items-center justify-center flex-col gap-2">
                        <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
                        <span className="text-xl font-mono">{formatTime(timer)}</span>
                    </div>
                ) : (
                    <Monitor size={48} className="text-slate-600" />
                )}
            </div>
        </div>

        <div className="flex gap-4">
            {!isRecording ? (
                <button 
                    onClick={startRecording}
                    className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 rounded-full font-semibold transition-all"
                >
                    <Disc size={20} /> Start Recording
                </button>
            ) : (
                <button 
                    onClick={stopRecording}
                    className="flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 rounded-full font-semibold transition-all"
                >
                    <StopCircle size={20} /> Stop
                </button>
            )}
        </div>

        <div className="mt-8 flex gap-4 text-sm text-slate-500">
            <span className="flex items-center gap-1"><Video size={14} /> HD Video</span>
            <span className="flex items-center gap-1"><Mic size={14} /> System Audio</span>
        </div>
    </div>
  );
};