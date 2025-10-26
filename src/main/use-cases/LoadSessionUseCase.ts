import * as fs from 'fs';
import * as path from 'path';
import type { SessionService } from '../core/SessionService';
import type { LoadSessionResult, Session } from '../../shared/types';

/**
 * LoadSessionUseCase - 저장된 세션을 복원하고 파일 유효성을 검사한다
 */
export class LoadSessionUseCase {
  constructor(private sessionService: SessionService) {}

  /**
   * 세션 불러오기 실행
   */
  async execute(id: string): Promise<LoadSessionResult> {
    const session = await this.sessionService.getById(id);
    if (!session) {
      throw new Error('세션을 찾을 수 없습니다.');
    }

    const { validFiles, missingFiles } = this.validateFiles(session);

    const metadataNeedsUpdate =
      JSON.stringify(session.metadata.missingFiles ?? []) !== JSON.stringify(missingFiles);

    let updatedSession: Session = session;
    if (metadataNeedsUpdate) {
      updatedSession = await this.sessionService.update(session.id, {
        metadata: {
          ...session.metadata,
          missingFiles,
        },
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      session: updatedSession,
      validFiles,
      missingFiles,
    };
  }

  /**
   * 저장된 파일 경로의 존재 여부를 검사
   */
  private validateFiles(session: Session): { validFiles: string[]; missingFiles: string[] } {
    const projectPath = session.metadata.projectPath;
    if (!projectPath) {
      return {
        validFiles: [],
        missingFiles: [...session.selectedFiles],
      };
    }

    const validFiles: string[] = [];
    const missingFiles: string[] = [];

    for (const filePath of session.selectedFiles) {
      const absolutePath = path.isAbsolute(filePath)
        ? filePath
        : path.join(projectPath, filePath);

      if (fs.existsSync(absolutePath)) {
        validFiles.push(filePath);
      } else {
        missingFiles.push(filePath);
      }
    }

    return { validFiles, missingFiles };
  }
}
