import { FileSystemState } from './types';

export const INITIAL_FILE_SYSTEM: FileSystemState = {
  'root': { id: 'root', name: 'root', type: 'folder', parentId: null, children: ['home', 'bin', 'var', 'etc'], size: '4KB' },
  
  // /home
  'home': { id: 'home', name: 'home', type: 'folder', parentId: 'root', children: ['user'], size: '4KB' },
  
  // /home/user
  'user': { id: 'user', name: 'user', type: 'folder', parentId: 'home', children: ['desktop', 'documents', 'pictures', 'videos', 'music', 'downloads', 'projects'], size: '4KB' },
  
  // Standard User Folders
  'desktop': { id: 'desktop', name: 'Desktop', type: 'folder', parentId: 'user', children: ['welcome-txt', 'todo-txt', 'specs-txt', 'demo-game-html'], size: '4KB' },
  'documents': { id: 'documents', name: 'Documents', type: 'folder', parentId: 'user', children: ['project-notes-txt', 'secret-diary-txt'], size: '4KB' },
  'pictures': { id: 'pictures', name: 'Pictures', type: 'folder', parentId: 'user', children: ['camera-roll', 'vacation-2024', 'pets', 'me-selfies'], size: '4KB' },
  'videos': { id: 'videos', name: 'Videos', type: 'folder', parentId: 'user', children: ['demo-movie'], size: '4KB' },
  'music': { id: 'music', name: 'Music', type: 'folder', parentId: 'user', children: ['lofi-beats'], size: '4KB' },
  'downloads': { id: 'downloads', name: 'Downloads', type: 'folder', parentId: 'user', children: [], size: '4KB' },
  'projects': { id: 'projects', name: 'Projects', type: 'folder', parentId: 'user', children: [], size: '4KB' },

  // Subfolders
  'camera-roll': { id: 'camera-roll', name: 'Camera Roll', type: 'folder', parentId: 'pictures', children: [], size: '0KB' },
  'vacation-2024': { id: 'vacation-2024', name: 'Vacation 2024', type: 'folder', parentId: 'pictures', children: ['img-beach', 'img-mountain', 'img-sunset'], size: '12MB' },
  'pets': { id: 'pets', name: 'My Pets', type: 'folder', parentId: 'pictures', children: ['img-cat', 'img-dog'], size: '8MB' },
  'me-selfies': { id: 'me-selfies', name: 'My Selfies', type: 'folder', parentId: 'pictures', children: ['img-mirror'], size: '5MB' },

  // Images
  'img-beach': { id: 'img-beach', name: 'Beach_Day.jpg', type: 'file', parentId: 'vacation-2024', content: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1000&auto=format&fit=crop', size: '4.2MB', mimeType: 'image/jpeg' },
  'img-mountain': { id: 'img-mountain', name: 'Hiking_Trip.jpg', type: 'file', parentId: 'vacation-2024', content: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1000&auto=format&fit=crop', size: '3.8MB', mimeType: 'image/jpeg' },
  'img-sunset': { id: 'img-sunset', name: 'Sunset_View.jpg', type: 'file', parentId: 'vacation-2024', content: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=1000&auto=format&fit=crop', size: '2.5MB', mimeType: 'image/jpeg' },
  'img-cat': { id: 'img-cat', name: 'Luna_Sleeping.jpg', type: 'file', parentId: 'pets', content: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?q=80&w=1000&auto=format&fit=crop', size: '2.1MB', mimeType: 'image/jpeg' },
  'img-dog': { id: 'img-dog', name: 'Park_Day.jpg', type: 'file', parentId: 'pets', content: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?q=80&w=1000&auto=format&fit=crop', size: '3.4MB', mimeType: 'image/jpeg' },
  'img-mirror': { id: 'img-mirror', name: 'Mirror_Fit.jpg', type: 'file', parentId: 'me-selfies', content: 'https://images.unsplash.com/photo-1596815064285-45ed8a9c0463?q=80&w=1000&auto=format&fit=crop', size: '3.1MB', mimeType: 'image/jpeg' },

  // Media
  'demo-movie': { id: 'demo-movie', name: 'Cyberpunk_City.mp4', type: 'file', parentId: 'videos', content: 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', size: '150MB', mimeType: 'video/mp4' },
  'lofi-beats': { id: 'lofi-beats', name: 'Lofi_Study_Mix.mp3', type: 'file', parentId: 'music', content: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', size: '8MB', mimeType: 'audio/mp3' },

  // System Folders (Simulated)
  'bin': { id: 'bin', name: 'bin', type: 'folder', parentId: 'root', children: [], size: '4KB' },
  'var': { id: 'var', name: 'var', type: 'folder', parentId: 'root', children: [], size: '4KB' },
  'etc': { id: 'etc', name: 'etc', type: 'folder', parentId: 'root', children: ['hosts'], size: '4KB' },
  'hosts': { id: 'hosts', name: 'hosts', type: 'file', parentId: 'etc', content: '127.0.0.1 localhost\n127.0.0.1 geminios', size: '1KB' },

  // Files
  'welcome-txt': { id: 'welcome-txt', name: 'Welcome.txt', type: 'file', parentId: 'desktop', content: 'Welcome to GeminiOS 3.1!\n\nChangelog:\n- Added Media Player (supports mp4, mp3)\n- New Settings App\n- Download Manager in Browser\n- Notification Center\n- Improved File System', size: '1KB' },
  'todo-txt': { id: 'todo-txt', name: 'Todo.txt', type: 'file', parentId: 'desktop', content: '- Watch the movie in Videos folder\n- Customize wallpaper in Settings\n- Download a song via Terminal', size: '1KB' },
  'specs-txt': { id: 'specs-txt', name: 'System_Specs.txt', type: 'file', parentId: 'desktop', content: 'OS: GeminiOS 3.1 Ultimate\nKernel: v5.15.0-generic\nCPU: Virtual Neural Core (128 Threads)\nRAM: 512GB DDR6\nGPU: NVIDIA H100 (Simulated)\nStorage: 1PB NVMe SSD', size: '1KB' },
  'project-notes-txt': { id: 'project-notes-txt', name: 'Project_Alpha.txt', type: 'file', parentId: 'documents', content: 'Top secret project details inside.', size: '2KB' },
  'secret-diary-txt': { id: 'secret-diary-txt', name: 'Diary_2025.txt', type: 'file', parentId: 'documents', content: 'Dear diary, this OS is getting too real...', size: '5KB' },
  'demo-game-html': { 
    id: 'demo-game-html', 
    name: 'ClickerGame.html', 
    type: 'file', 
    parentId: 'desktop', 
    size: '5KB',
    content: `<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: sans-serif; text-align: center; padding: 50px; background: #f0f0f0; }
  button { padding: 15px 30px; font-size: 20px; background: #3b82f6; color: white; border: none; border-radius: 8px; cursor: pointer; }
  button:hover { background: #2563eb; }
</style>
</head>
<body>
  <h1>Gemini Clicker</h1>
  <p>Score: <span id="score">0</span></p>
  <button onclick="clickBtn()">Click Me!</button>
  <script>
    let score = 0;
    function clickBtn() {
      score++;
      document.getElementById('score').innerText = score;
    }
  </script>
</body>
</html>` 
  },
};

export const WALLPAPERS = {
  default: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop',
  mountains: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=2000&auto=format&fit=crop',
  abstract: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2000&auto=format&fit=crop',
  sunset: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=2000&auto=format&fit=crop',
  space: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?q=80&w=2000&auto=format&fit=crop',
  cyber: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=2000&auto=format&fit=crop'
};

export const YOUTUBE_VIDEOS = [
    { id: 'jNQXAC9IVRw', title: 'Me at the zoo', thumbnail: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg' },
    { id: 'aqz-KE-bpKQ', title: 'Big Buck Bunny', thumbnail: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/800px-Big_buck_bunny_poster_big.jpg' },
    { id: 'L_jWHffIx5E', title: 'Smash Mouth - All Star', thumbnail: 'https://i.ytimg.com/vi/L_jWHffIx5E/hqdefault.jpg' },
    { id: 'dQw4w9WgXcQ', title: 'Rick Astley - Never Gonna Give You Up', thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' },
    { id: 'C0DPdy98e4c', title: 'TEST VIDEO', thumbnail: 'https://i.ytimg.com/vi/C0DPdy98e4c/hqdefault.jpg' },
    { id: '9bZkp7q19f0', title: 'PSY - GANGNAM STYLE', thumbnail: 'https://i.ytimg.com/vi/9bZkp7q19f0/hqdefault.jpg' },
    { id: 'kxopViU98Xo', title: 'Epic Sax Guy 10 Hours', thumbnail: 'https://i.ytimg.com/vi/kxopViU98Xo/hqdefault.jpg' },
    { id: 'M7lc1UVf-VE', title: 'YouTube Developers', thumbnail: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg' },
];