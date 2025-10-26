import type { Template } from '@shared/types';

/**
 * TemplateService - 템플릿 IPC 통신 추상화
 * 모든 템플릿 관련 IPC 호출을 캡슐화합니다.
 */
class TemplateService {
  /**
   * 모든 템플릿을 가져옵니다.
   * @returns 템플릿 배열
   */
  async getAll(): Promise<Template[]> {
    return await window.electronAPI.templates.getAll();
  }

  /**
   * 새 템플릿을 생성합니다.
   * @param template 생성할 템플릿 (id 제외)
   * @returns 생성된 템플릿 (id 포함)
   */
  async create(template: Omit<Template, 'id'>): Promise<Template> {
    return await window.electronAPI.templates.create(template);
  }

  /**
   * 템플릿을 업데이트합니다.
   * @param id 업데이트할 템플릿 ID
   * @param updates 업데이트할 필드들
   * @returns 업데이트된 템플릿
   */
  async update(id: number, updates: Partial<Omit<Template, 'id'>>): Promise<Template> {
    return await window.electronAPI.templates.update(id, updates);
  }

  /**
   * 템플릿을 삭제합니다.
   * @param id 삭제할 템플릿 ID
   * @returns 성공 여부
   */
  async delete(id: number): Promise<boolean> {
    return await window.electronAPI.templates.delete(id);
  }

  /**
   * 여러 파일에 템플릿을 일괄 적용합니다.
   * @param templateName 적용할 템플릿 이름
   * @param filePaths 대상 파일 경로 배열
   * @returns 각 파일별 결과 맵
   */
  async applyToAll(templateName: string, filePaths: string[]): Promise<Record<string, any>> {
    return await window.electronAPI.templates.applyToAll(templateName, filePaths);
  }

  /**
   * 단일 파일에 템플릿을 적용합니다.
   * @param filePath 대상 파일 경로
   * @param templateName 적용할 템플릿 이름
   * @returns 적용 결과
   */
  async applyToFile(filePath: string, templateName: string): Promise<any> {
    return await window.electronAPI.templates.applyToFile(filePath, templateName);
  }
}

export const templateService = new TemplateService();
