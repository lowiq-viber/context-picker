import type { FileTreeNode } from '@shared/types';

/**
 * FileSystemService - 파일 시스템 IPC 통신 추상화
 * 모든 파일 시스템 관련 IPC 호출을 캡슐화합니다.
 */
class FileSystemService {
  /**
   * 프로젝트 폴더를 선택하고 파일 트리를 로드합니다.
   * @returns 파일 트리와 프로젝트 경로, 또는 null (취소 시)
   */
  async loadProject(): Promise<{ tree: FileTreeNode[]; projectPath: string } | null> {
    return await window.electronAPI.fileSystem.loadProject();
  }

  /**
   * 파일 내용을 읽습니다.
   * @param filePath 읽을 파일의 절대 경로
   * @returns 파일 내용, 또는 null (파일이 없을 경우)
   */
  async readFile(filePath: string): Promise<string | null> {
    return await window.electronAPI.fileSystem.readFile(filePath);
  }

  /**
   * 파일에 내용을 씁니다.
   * @param filePath 쓸 파일의 절대 경로
   * @param content 쓸 내용
   * @returns 성공 여부
   */
  async writeFile(filePath: string, content: string): Promise<boolean> {
    return await window.electronAPI.fileSystem.writeFile(filePath, content);
  }

  /**
   * 디렉토리의 파일 트리를 가져옵니다.
   * @param dirPath 디렉토리 경로
   * @returns 파일 트리 노드 배열
   */
  async getFileTree(dirPath: string): Promise<FileTreeNode[]> {
    return await window.electronAPI.fileSystem.getFileTree(dirPath);
  }
}

export const fileSystemService = new FileSystemService();
