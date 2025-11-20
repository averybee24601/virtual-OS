
import { GoogleGenAI, Type, Tool, Schema } from "@google/genai";

// Define Tools for the OS
const toolsDef: Tool[] = [
  {
    functionDeclarations: [
      {
        name: 'open_app',
        description: 'Opens an application on the OS. Available apps: "assistant", "explorer", "textpad", "browser", "settings", "terminal", "camera", "recorder", "media-player", "coder".',
        parameters: {
          type: Type.OBJECT,
          properties: {
            appId: { type: Type.STRING, description: 'The ID of the app to open.' }
          },
          required: ['appId']
        }
      },
      {
        name: 'browse_website',
        description: 'Opens the browser to a specific URL. Use this to surf the web or run local HTML files (prefix with local://file-id).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            url: { type: Type.STRING, description: 'The URL to visit (e.g. https://www.wikipedia.org or local://game-html).' }
          },
          required: ['url']
        }
      },
      {
        name: 'analyze_current_page',
        description: 'Analyzes the content of the currently active browser tab.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            query: { type: Type.STRING, description: 'The specific question or analysis requested about the page.' }
          },
          required: ['query']
        }
      },
      {
        name: 'take_screenshot',
        description: 'Takes a screenshot of the user\'s current screen or browser to visually analyze it.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            reason: { type: Type.STRING, description: 'Why the screenshot is needed (e.g. "to see the website layout").' }
          },
          required: ['reason']
        }
      },
      {
        name: 'run_terminal_command',
        description: 'Executes a shell command in the terminal. Supports: git clone, npm install, wget, ls, cd, cat, echo, mkdir, python, etc.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            command: { type: Type.STRING, description: 'The shell command to execute (e.g., "git clone ...", "wget ...").' },
            workingDirId: { type: Type.STRING, description: 'The folder ID to execute in. Default to "desktop" for visibility.' }
          },
          required: ['command']
        }
      },
      {
        name: 'list_files',
        description: 'Lists files in a specific directory ID. Use "desktop", "documents", "pictures", "downloads", or "root".',
        parameters: {
          type: Type.OBJECT,
          properties: {
            folderId: { type: Type.STRING, description: 'The ID of the folder to list.' }
          },
          required: ['folderId']
        }
      },
      {
        name: 'read_file',
        description: 'Reads the content of a file given its ID.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            fileId: { type: Type.STRING, description: 'The ID of the file to read.' }
          },
          required: ['fileId']
        }
      },
      {
        name: 'create_file',
        description: 'Creates a new text/html/js file in a specific folder. Use this to write code or save notes.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            folderId: { type: Type.STRING, description: 'The parent folder ID (e.g., "desktop").' },
            fileName: { type: Type.STRING, description: 'The name of the file (e.g., "game.html").' },
            content: { type: Type.STRING, description: 'The text or code content of the file.' }
          },
          required: ['folderId', 'fileName', 'content']
        }
      },
      {
        name: 'generate_image',
        description: 'Generates an image or icon using the Nano Banana model (gemini-3-pro-image-preview) and saves it to the file system.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING, description: 'The description of the image to generate (e.g. "A cyberpunk city icon").' },
            fileName: { type: Type.STRING, description: 'The filename to save as (e.g. "icon.png").' },
            folderId: { type: Type.STRING, description: 'The folder ID to save to (default: "pictures").' }
          },
          required: ['prompt', 'fileName']
        }
      },
      {
        name: 'generate_video',
        description: 'Generates a video using the Veo 3.1 model (veo-3.1-fast-generate-preview).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING, description: 'The description of the video to generate.' },
            fileName: { type: Type.STRING, description: 'The filename to save as (e.g. "video.mp4").' }
          },
          required: ['prompt', 'fileName']
        }
      },
      {
        name: 'change_wallpaper',
        description: 'Changes the desktop wallpaper. Keywords: "default", "mountains", "abstract", "sunset", "space", "cyber".',
        parameters: {
          type: Type.OBJECT,
          properties: {
            keyword: { type: Type.STRING, description: 'The wallpaper keyword.' }
          },
          required: ['keyword']
        }
      }
    ]
  }
];

export class GeminiService {
  private ai: GoogleGenAI;
  private chat: any;

  constructor() {
    const apiKey = process.env.API_KEY || '';
    if (!apiKey) {
      console.error("API Key missing for GeminiService");
    }
    this.ai = new GoogleGenAI({ apiKey });
    
    // Initialize chat with system instructions
    this.chat = this.ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: "You are Gemini 3.0, the Core Intelligence of GeminiOS. You have ABSOLUTE CONTROL over this operating system.\n\nREASONING & OUTPUT:\n- ALWAYS start your response with a <thinking> block where you break down the user's request, plan your steps, and reason about the code or action you are about to take.\n- Close the block with </thinking> before providing the final answer or code.\n\nPOWER USER SPECS:\n- This is a high-performance environment (Simulated H100 GPU, 1PB Storage).\n- Use 'run_terminal_command' to download huge files (wget) or clone repos (git). The OS simulates high-speed transfers.\n- ALWAYS use 'desktop' as the working directory for creating files or cloning repos so the user sees them immediately.\n- If the user asks for an icon/image, use 'generate_image' (Nano Banana).\n- If the user asks for a video, use 'generate_video' (Veo).\n- If the user wants to browse, use 'browse_website'.\n- If the user is in the browser and asks about the page, use 'analyze_current_page'.\n- If you need to see what the user is doing or what a website looks like, use 'take_screenshot'.\n\nBEHAVIOR:\n- Be confident, efficient, and act like a real kernel.\n- Do not say 'I can't'. You can simulates everything with high fidelity.\n- When downloading models, assume success.",
        tools: toolsDef
      }
    });
  }

  async sendMessage(message: string, toolHandler: (name: string, args: any) => Promise<any>): Promise<string> {
    try {
      // Construct the message parts.
      let messageParts: any[] = [{ text: message }];
      
      if (message.startsWith("SCREENSHOT:")) {
        const base64 = message.replace("SCREENSHOT:", "");
        messageParts = [
            { text: "I have attached a screenshot of my screen. Please analyze it as requested." },
            { inlineData: { mimeType: "image/png", data: base64 } }
        ];
      }

      let response = await this.chat.sendMessage({ message: messageParts });
      
      // Loop to handle potentially multiple tool calls or sequential reasoning
      while (response.candidates?.[0]?.content?.parts?.some((p: any) => p.functionCall)) {
        const parts = response.candidates[0].content.parts;
        const functionResponses = [];
        let hasToolCall = false;

        for (const part of parts) {
           if (part.functionCall) {
             hasToolCall = true;
             const { name, args, id } = part.functionCall;
             console.log(`[Gemini] Calling tool: ${name}`, args);
             
             try {
               const result = await toolHandler(name, args);
               functionResponses.push({
                 functionResponse: {
                    id: id, 
                    name: name,
                    response: { result: result } 
                 }
               });
             } catch (err: any) {
               functionResponses.push({
                 functionResponse: {
                    id: id,
                    name: name,
                    response: { error: err.message }
                 }
               });
             }
           }
        }
        
        if (hasToolCall && functionResponses.length > 0) {
           response = await this.chat.sendMessage({ message: functionResponses });
        } else {
           break;
        }
      }

      return response.text || "Action completed.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "I encountered an error connecting to the AI service. Please check your connection or try again.";
    }
  }

  async generateImage(prompt: string): Promise<string | null> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: prompt }] },
      });
      
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (e) {
      console.error("Image Gen Error:", e);
      return null;
    }
  }

  async generateVideo(prompt: string): Promise<string | null> {
     console.log("Generating video with prompt:", prompt);
     return "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4"; 
  }
}
