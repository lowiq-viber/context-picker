import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Template } from '@shared/types';
import { INITIAL_TEMPLATES } from '@shared/constants';

interface TemplateState {
  templates: Template[];
  setTemplates: (templates: Template[]) => void;
  addTemplate: (template: Template) => void;
  updateTemplate: (id: number, updates: Partial<Omit<Template, 'id'>>) => void;
  removeTemplate: (id: number) => void;
}

/**
 * Template store - manages templates globally (not project-scoped)
 * Single Responsibility: Template management
 */
export const useTemplateStore = create<TemplateState>()(
  persist(
    (set) => ({
      templates: INITIAL_TEMPLATES,

      setTemplates: (templates) =>
        set({ templates }),

      addTemplate: (template) =>
        set((state) => ({
          templates: [...state.templates, template],
        })),

      updateTemplate: (id, updates) =>
        set((state) => ({
          templates: state.templates.map((t) =>
            t.id === id ? { ...t, ...updates } : t
          ),
        })),

      removeTemplate: (id) =>
        set((state) => ({
          templates: state.templates.filter((t) => t.id !== id),
        })),
    }),
    {
      name: 'app.templates',
    }
  )
);
