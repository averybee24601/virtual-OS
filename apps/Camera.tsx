import React, { useState, useRef, useEffect } from 'react';
import { Camera as CameraIcon, Video, Disc, StopCircle, SwitchCamera, Download, Power } from 'lucide-react';
import { AppProps } from '../types';
import { useOS } from '../contexts/OSContext';

export const Camera: React.FC<AppProps> = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { createFile } = useOS();
  const [mode, setMode] = useState<'photo' | 'video'>('photo');
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [timer, setTimer] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    } else {
      setTimer(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsActive(true);
      }
    } catch (err: any) {
      console.error("Camera error", err);
      setError("Permission denied or no camera found. Please allow camera access in your browser.");
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
    setIsRecording(false);
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL('image/png');
      const fileName = `photo_${Date.now()}.png`;
      createFile('pictures', fileName, dataUrl, 'file');
      alert('Photo saved to Pictures');
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      mediaRecorder?.stop();
      setIsRecording(false);
    } else {
      if (!videoRef.current?.srcObject) return;
      const stream = videoRef.current.srcObject as MediaStream;
      const recorder = new MediaRecorder(stream);
      const localChunks: Blob[] = [];
      
      recorder.ondataavailable = (e) => localChunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(localChunks, { type: 'video/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
           const base64 = reader.result as string;
           const fileName = `rec_${Date.now()}.webm`;
           createFile('videos', fileName, base64, 'file');
           alert('Video saved to Videos');
        };
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    }
  };

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, '0');
    const secs = (s % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  if (!isActive) {
    return (
        <div className="flex flex-col h-full bg-slate-900 items-center justify-center text-white p-6 text-center">
            <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6">
                <CameraIcon size={40} className="text-slate-400" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Camera Access</h2>
            <p className="text-slate-400 mb-8 max-w-md">
                GeminiOS needs access to your physical webcam to take photos and record videos. 
                Please click below and allow permission in your browser.
            </p>
            {error && (
                <div className="mb-6 p-3 bg-red-500/20 text-red-200 rounded-lg text-sm">
                    {error}
                </div>
            )}
            <button 
                onClick={startCamera}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-medium transition-colors flex items-center gap-2"
            >
                <Power size={18} /> Launch Camera
            </button>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-black relative overflow-hidden">
      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
      
      {/* HUD */}
      <div className="absolute top-4 left-4 bg-black/50 px-3 py-1 rounded-full text-white text-sm backdrop-blur-sm z-10">
        {isRecording ? <span className="text-red-500 animate-pulse">● REC {formatTime(timer)}</span> : <span>Standby</span>}
      </div>

      <button 
        onClick={stopCamera} 
        className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-red-900/50 rounded-full text-white z-10"
        title="Turn Off Camera"
      >
        <Power size={16} />
      </button>

      <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-8 z-10">
         <button 
            onClick={() => setMode(mode === 'photo' ? 'video' : 'photo')}
            className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 backdrop-blur-sm transition-all"
         >
            {mode === 'photo' ? <Video size={24} /> : <CameraIcon size={24} />}
         </button>

         <button 
            onClick={mode === 'photo' ? takePhoto : toggleRecording}
            className={`w-20 h-20 rounded-full border-4 border-white flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 scale-110' : 'bg-white/90 hover:bg-white'}`}
         >
            {isRecording ? <div className="w-8 h-8 bg-white rounded-sm" /> : <div className="w-16 h-16 bg-transparent rounded-full border-2 border-black/10" />}
         </button>

         <button onClick={() => alert('Filters not implemented')} className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20 backdrop-blur-sm">
            <SwitchCamera size={24} />
         </button>
      </div>
    </div>
  );
};