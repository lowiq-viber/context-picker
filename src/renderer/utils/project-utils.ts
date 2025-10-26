/**
 * OS에 따라 경로 구분자, 드라이브 문자, 트레일링 슬래시 등을 정규화합니다.
 * 정규화된 경로는 프로젝트 키 계산에 사용되며, 일관된 저장소 키 생성을 보장합니다.
 */
export function normalizeProjectPath(projectPath: string | null): string | null {
  if (!projectPath) {
    return null;
  }

  let normalized = projectPath.trim();
  if (!normalized) {
    return null;
  }

  // Windows 드라이브 경로 (예: C:\project)
  if (/^[a-z]:/i.test(normalized)) {
    normalized = normalized.replace(/\//g, '\\'); // 슬래시 통일
    normalized = normalized.replace(/\\{2,}/g, '\\'); // 중복 구분자 제거
    normalized = normalized.replace(/\\+$/g, ''); // 마지막 구분자 제거
    if (/^[a-z]:$/i.test(normalized)) {
      normalized += '\\';
    }
    normalized = normalized.charAt(0).toUpperCase() + normalized.slice(1);
    return normalized;
  }

  // POSIX 경로
  normalized = normalized.replace(/\\+/g, '/');
  normalized = normalized.replace(/\/{2,}/g, '/');
  if (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.replace(/\/+$/g, '');
  }
  return normalized;
}

/**
 * 프로젝트 경로를 내부 저장소 키로 사용할 수 있는 안전한 문자열로 변환합니다.
 * 기본적으로 Base64 인코딩을 사용하며, 인코딩 실패 시 특수 문자를 제거한 대체 문자열을 사용합니다.
 */
export function getProjectKey(projectPath: string | null): string | null {
  const normalizedPath = normalizeProjectPath(projectPath);
  if (!normalizedPath) {
    return null;
  }

  try {
    return `project-${btoa(normalizedPath)}`;
  } catch (error) {
    console.error('Failed to encode project path:', error);
    return `project-${normalizedPath.replace(/[^a-zA-Z0-9]/g, '_')}`;
  }
}
