import { create } from 'zustand';
import type { ChatMessage } from '@shared/types';
import type { ModelInfo } from '@shared/api';
import { getProjectKey } from '../utils/project-utils';
import { useProjectStore } from './projectStore';
import { storageService } from '../services/StorageService';

export type ChatMessagesUpdater =
  | ChatMessage[]
  | ((previous: ChatMessage[]) => ChatMessage[]);

interface ChatState {
  // Chat messages in the conversation
  chatMessages: ChatMessage[];
  // Flag indicating if a message is currently being sent
  isSending: boolean;
  // AI model to use for chat
  chatApiModel: string;
  // AI model to use for sync operations
  syncApiModel: string;
  // User-defined system prompt that defines AI behavior
  systemPrompt: string;
  // System prompt for the planner phase (determines if deep file analysis is needed)
  plannerPrompt: string;
  // System prompt for the final phase (makes final file selection decisions)
  finalPrompt: string;
  // Current provider information
  providerId: string;
  providerName: string;
  // Model information details
  chatModelInfo: ModelInfo | null;
  syncModelInfo: ModelInfo | null;

  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessagesUpdater) => void;
  clearMessages: () => void;
  setIsSending: (sending: boolean) => void;
  setChatApiModel: (model: string) => void;
  setSyncApiModel: (model: string) => void;
  setSystemPrompt: (prompt: string) => void;
  /** Set custom planner system prompt. Leave empty to use default. */
  setPlannerPrompt: (prompt: string) => void;
  /** Set custom final system prompt. Leave empty to use default. */
  setFinalPrompt: (prompt: string) => void;
  setProviderInfo: (info: { id: string; name: string }) => void;
  setChatModelInfo: (info: ModelInfo | null) => void;
  setSyncModelInfo: (info: ModelInfo | null) => void;
  // Manual persistence methods
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
}

// Debounce timer for auto-save
let saveTimer: NodeJS.Timeout | null = null;
const SAVE_DEBOUNCE_MS = 1500; // Slightly longer for chat messages (larger data)

/**
 * Schedule a debounced save to storage
 */
const scheduleSave = (store: ChatState) => {
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    store.saveToStorage().catch(console.error);
  }, SAVE_DEBOUNCE_MS);
};

/**
 * Chat store - manages chat messages and chat state
 * Single Responsibility: Chat management
 *
 * NOTE: persist middleware removed to prevent IPC blocking during rapid message additions
 * Manual persistence with debouncing is used instead for better performance
 */
export const useChatStore = create<ChatState>((set, get) => ({
  chatMessages: [],
  isSending: false,
  chatApiModel: 'gemini-flash-latest',
  syncApiModel: 'gemini-flash-latest',
  systemPrompt: '',
  plannerPrompt: '',
  finalPrompt: '',
  providerId: '',
  providerName: 'no provider',
  chatModelInfo: null,
  syncModelInfo: null,

  addMessage: (message) => {
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    }));
    scheduleSave(get());
  },

  setMessages: (messages) => {
    set((state) => ({
      chatMessages:
        typeof messages === 'function' ? messages(state.chatMessages) : messages,
    }));
    scheduleSave(get());
  },

  clearMessages: () => {
    set({ chatMessages: [] });
    scheduleSave(get());
  },

  setIsSending: (sending) => {
    set({ isSending: sending });
    // isSending is transient, no need to save
  },

  setChatApiModel: (model) => {
    set({ chatApiModel: model });
    scheduleSave(get());
  },

  setSyncApiModel: (model) => {
    set({ syncApiModel: model });
    scheduleSave(get());
  },

  setSystemPrompt: (prompt) => {
    set({ systemPrompt: prompt });
    scheduleSave(get());
  },

  setPlannerPrompt: (prompt) => {
    set({ plannerPrompt: prompt });
    scheduleSave(get());
  },

  setFinalPrompt: (prompt) => {
    set({ finalPrompt: prompt });
    scheduleSave(get());
  },

  setProviderInfo: (info) => {
    set({ providerId: info.id, providerName: info.name });
    scheduleSave(get());
  },

  setChatModelInfo: (info) => {
    set({ chatModelInfo: info });
    // Model info is transient, loaded on demand
  },

  setSyncModelInfo: (info) => {
    set({ syncModelInfo: info });
    // Model info is transient, loaded on demand
  },

  // Load from storage (call this once on app initialization)
  loadFromStorage: async () => {
    try {
      const projectPath = useProjectStore.getState().projectPath;
      const projectKey = getProjectKey(projectPath);
      if (!projectKey) return;

      const chatMessages = await storageService.get<ChatMessage[]>(`${projectKey}.chatMessages`);
      const systemPrompt = await storageService.get<string>(`${projectKey}.systemPrompt`);
      const plannerPrompt = await storageService.get<string>(`${projectKey}.plannerPrompt`);
      const finalPrompt = await storageService.get<string>(`${projectKey}.finalPrompt`);
      const chatApiModel = await storageService.get<string>(`${projectKey}.chatApiModel`);
      const syncApiModel = await storageService.get<string>(`${projectKey}.syncApiModel`);
      const providerId = await storageService.get<string>(`${projectKey}.providerId`);
      const providerName = await storageService.get<string>(`${projectKey}.providerName`);

      set({
        chatMessages: chatMessages || [],
        systemPrompt: systemPrompt || '',
        plannerPrompt: plannerPrompt || '',
        finalPrompt: finalPrompt || '',
        chatApiModel: chatApiModel || 'gemini-flash-latest',
        syncApiModel: syncApiModel || 'gemini-flash-latest',
        providerId: providerId || '',
        providerName: providerName || 'no provider',
      });
    } catch (error) {
      console.error('Failed to load chat state from storage:', error);
    }
  },

  // Save to storage (call this explicitly or via debounce)
  saveToStorage: async () => {
    try {
      const projectPath = useProjectStore.getState().projectPath;
      const projectKey = getProjectKey(projectPath);
      if (!projectKey) return;

      const state = get();
      await Promise.all([
        storageService.set(`${projectKey}.chatMessages`, state.chatMessages),
        storageService.set(`${projectKey}.systemPrompt`, state.systemPrompt),
        storageService.set(`${projectKey}.plannerPrompt`, state.plannerPrompt),
        storageService.set(`${projectKey}.finalPrompt`, state.finalPrompt),
        storageService.set(`${projectKey}.chatApiModel`, state.chatApiModel),
        storageService.set(`${projectKey}.syncApiModel`, state.syncApiModel),
        storageService.set(`${projectKey}.providerId`, state.providerId),
        storageService.set(`${projectKey}.providerName`, state.providerName),
      ]);
    } catch (error) {
      console.error('Failed to save chat state to storage:', error);
    }
  },
}));

// Save on window unload (prevent data loss)
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    const store = useChatStore.getState();
    // Force immediate save without debounce
    if (saveTimer) {
      clearTimeout(saveTimer);
    }
    store.saveToStorage().catch(console.error);
  });
}
