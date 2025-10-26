import { useEffect, useCallback } from 'react';
import type { Template } from '@shared/types';
import { templateService } from '../services/TemplateService';

export interface UseTemplatesReturn {
  handleTemplatesChange: () => Promise<void>;
}

/**
 * Custom hook for managing templates initialization and updates
 */
export function useTemplates(
  setTemplates: (templates: Template[] | ((prev: Template[]) => Template[])) => void
): UseTemplatesReturn {
  // Initialize templates from storage on mount
  useEffect(() => {
    const initializeTemplates = async () => {
      try {
        // This will trigger the migration in TemplateService if needed
        const storedTemplates = await templateService.getAll();
        if (storedTemplates && storedTemplates.length > 0) {
          setTemplates(storedTemplates);
        }
      } catch (error) {
        console.error('Failed to initialize templates:', error);
      }
    };
    initializeTemplates();
  }, [setTemplates]);

  const handleTemplatesChange = useCallback(async () => {
    try {
      const updatedTemplates = await templateService.getAll();
      setTemplates(updatedTemplates);
    } catch (error) {
      console.error('Failed to refresh templates:', error);
    }
  }, [setTemplates]);

  return {
    handleTemplatesChange,
  };
}
