import type { Template, FileState } from '../../shared/types';
import type { StorageService } from './StorageService';
import { INITIAL_TEMPLATES } from '../../shared/constants';

/**
 * TemplateService - Single Responsibility: Template management
 * Handles CRUD operations for templates and template migrations
 * Following Dependency Inversion: depends on StorageService abstraction
 */
export class TemplateService {
  private migrationCompleted = false;

  constructor(private storageService: StorageService) {}

  /**
   * Migrate INITIAL_TEMPLATES to storage on first run
   * This ensures backward compatibility and proper initialization
   */
  private async ensureMigration(): Promise<void> {
    if (this.migrationCompleted) return;

    const existingTemplates = this.storageService.get('templates');
    if (!existingTemplates || (Array.isArray(existingTemplates) && existingTemplates.length === 0)) {
      console.log('Migrating initial templates to storage...');
      this.storageService.set('templates', INITIAL_TEMPLATES);
    }

    this.migrationCompleted = true;
  }

  /**
   * Get all templates
   */
  async getAll(): Promise<Template[]> {
    await this.ensureMigration();
    const templates = this.storageService.get('templates');
    return templates || [];
  }

  /**
   * Create a new template
   */
  async create(template: Omit<Template, 'id'>): Promise<Template> {
    await this.ensureMigration();

    const templates = await this.getAll();

    // Generate unique ID (timestamp-based for collision avoidance)
    const newId = Date.now();
    const newTemplate: Template = {
      ...template,
      id: newId,
    };

    templates.push(newTemplate);
    this.storageService.set('templates', templates);

    return newTemplate;
  }

  /**
   * Update an existing template
   */
  async update(id: number, updates: Partial<Omit<Template, 'id'>>): Promise<Template> {
    await this.ensureMigration();

    const templates = await this.getAll();
    const index = templates.findIndex((t) => t.id === id);

    if (index === -1) {
      throw new Error(`Template with id ${id} not found`);
    }

    const updatedTemplate: Template = {
      ...templates[index],
      ...updates,
      id, // Ensure ID cannot be changed
    };

    templates[index] = updatedTemplate;
    this.storageService.set('templates', templates);

    return updatedTemplate;
  }

  /**
   * Delete a template
   */
  async delete(id: number): Promise<boolean> {
    await this.ensureMigration();

    const templates = await this.getAll();
    const index = templates.findIndex((t) => t.id === id);

    if (index === -1) {
      return false;
    }

    templates.splice(index, 1);
    this.storageService.set('templates', templates);

    return true;
  }

  /**
   * Apply a template to all files
   * Returns updated fileStates
   */
  async applyToAll(templateName: string, currentFilePaths: string[]): Promise<Record<string, FileState>> {
    await this.ensureMigration();

    // Verify template exists
    const templates = await this.getAll();
    const templateExists = templates.some((t) => t.name === templateName);

    if (!templateExists) {
      throw new Error(`Template "${templateName}" not found`);
    }

    const updatedFileStates: Record<string, FileState> = {};

    // Update all current files
    for (const filePath of currentFilePaths) {
      updatedFileStates[filePath] = {
        template: templateName,
        synced: false, // Mark as needing sync
      };
    }

    this.storageService.set('fileStates', updatedFileStates);
    return updatedFileStates;
  }

  /**
   * Apply a template to a specific file
   * Returns updated fileState for that file
   */
  async applyToFile(filePath: string, templateName: string): Promise<FileState> {
    await this.ensureMigration();

    // Verify template exists
    const templates = await this.getAll();
    const templateExists = templates.some((t) => t.name === templateName);

    if (!templateExists) {
      throw new Error(`Template "${templateName}" not found`);
    }

    const fileStates = this.storageService.get('fileStates') || {};
    const updatedFileState: FileState = {
      template: templateName,
      synced: false, // Mark as needing sync
    };

    fileStates[filePath] = updatedFileState;
    this.storageService.set('fileStates', fileStates);

    return updatedFileState;
  }

  /**
   * Get files using a specific template
   * Useful for checking dependencies before deletion
   */
  async getFilesUsingTemplate(templateName: string): Promise<string[]> {
    await this.ensureMigration();

    const fileStates = this.storageService.get('fileStates') || {};
    return Object.entries(fileStates)
      .filter(([, state]) => state.template === templateName)
      .map(([filePath]) => filePath);
  }
}
