import { create } from 'zustand';
import type {
  AgentSelectionPreviewPayload,
  AgentSelectionChange,
} from '@shared/types';

type UserAction = 'accepted' | 'dismissed' | null;

interface AgentPreviewState {
  preview: AgentSelectionPreviewPayload | null;
  latestHistory: AgentSelectionChange[];
  latestNotes: string[];
  lastUserAction: UserAction;
  lastUpdatedAt?: string;
  updateFromAgent: (payload: AgentSelectionPreviewPayload) => void;
  clearFromAgent: (payload: AgentSelectionPreviewPayload) => void;
  markAccepted: () => void;
  markDismissed: () => void;
  resetPreview: () => void;
}

export const useAgentPreviewStore = create<AgentPreviewState>((set) => ({
  preview: null,
  latestHistory: [],
  latestNotes: [],
  lastUserAction: null,
  lastUpdatedAt: undefined,

  updateFromAgent: (payload) =>
    set(() => ({
      preview: payload,
      latestHistory: payload.selectionHistory,
      latestNotes: payload.plannerNotes,
      lastUserAction: null,
      lastUpdatedAt: payload.timestamp,
    })),

  clearFromAgent: (payload) =>
    set((state) => ({
      preview: null,
      latestHistory: payload.selectionHistory,
      latestNotes: payload.plannerNotes,
      lastUserAction: state.lastUserAction,
      lastUpdatedAt: payload.timestamp,
    })),

  markAccepted: () =>
    set((state) => ({
      preview: null,
      lastUserAction: 'accepted',
      latestHistory: state.latestHistory,
      latestNotes: state.latestNotes,
      lastUpdatedAt: new Date().toISOString(),
    })),

  markDismissed: () =>
    set((state) => ({
      preview: null,
      lastUserAction: 'dismissed',
      latestHistory: state.latestHistory,
      latestNotes: state.latestNotes,
      lastUpdatedAt: new Date().toISOString(),
    })),

  resetPreview: () =>
    set(() => ({
      preview: null,
      latestHistory: [],
      latestNotes: [],
      lastUserAction: null,
      lastUpdatedAt: undefined,
    })),
}));
