
import React from 'react';
import { LucideIcon } from 'lucide-react';

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  data?: any; // Extra data passed to the app (e.g. file path to open)
}

export interface AppDefinition {
  id: string;
  name: string;
  icon: LucideIcon;
  component: React.FC<AppProps>;
  defaultWidth?: number;
  defaultHeight?: number;
}

export interface HoverContext {
  url?: string;
  title?: string;
  type?: 'video' | 'link' | 'image';
}

export interface AppProps {
  windowId: string;
  data?: any;
  embedded?: boolean; // For sidebar mode
  hoverContext?: HoverContext; // For smart assistant context
}

export interface FileSystemNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  content?: string; // For files
  size?: string; // For simulated large files (e.g. "50GB")
  parentId: string | null;
  children?: string[]; // For folders (array of IDs)
  mimeType?: string; // To distinguish video/image/audio
}

export type FileSystemState = Record<string, FileSystemNode>;

// Gemini Types
export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  image?: string;
  video?: string;
  thinking?: string; // New field for reasoning stream
}

// Terminal Types
export interface TerminalLine {
  type: 'input' | 'output' | 'error' | 'success';
  content: string;
  cwd?: string;
}

// System State Types
export interface SystemState {
  volume: number; // 0-100
  isMuted: boolean;
  wifiConnected: boolean;
  bluetoothConnected: boolean;
  brightness: number;
  theme: 'dark' | 'light';
  username: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  appId: string;
  timestamp: number;
  read: boolean;
}

// IDE Types
export interface IDETab {
  id: string;
  fileId: string;
  fileName: string;
  isDirty: boolean;
  content: string;
  cursorPos: number; // Track cursor position for AI insertion
}

export type AIModelProvider = 'gemini-3-pro' | 'claude-3-5-sonnet' | 'openai-codex';
