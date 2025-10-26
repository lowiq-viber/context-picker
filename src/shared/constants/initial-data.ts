import type { Template, FileTreeNode, FileState } from '../types';

export const INITIAL_TEMPLATES: Template[] = [
  {
    id: 1,
    name: 'Python 기본',
    description: 'Python 기본 파일용 템플릿',
    prompt:
      '다음 Python 코드({filePath})의 핵심 목적, 주요 기능, 그리고 다른 모듈과의 예상되는 상호작용을 1~2 문장으로 간결하게 요약해줘. 기술적인 관점에서 설명해줘.\n\n---\n\n{fileContent}',
  },
  {
    id: 2,
    name: 'Python 유틸',
    description: 'Python 유틸리티용 템플릿',
    prompt:
      '다음 Python 유틸리티 코드({filePath})의 핵심 기능을 한 문장으로 요약하고, 주요 함수들의 역할과 파라미터를 간략히 설명해줘.\n\n---\n\n{fileContent}',
  },
  {
    id: 3,
    name: '테스트',
    description: '테스트 파일용 템플릿',
    prompt:
      '다음 테스트 코드({filePath})가 무엇을 검증하는지 핵심적인 테스트 케이스 1~2개를 중심으로 간결하게 요약해줘.\n\n---\n\n{fileContent}',
  },
  {
    id: 4,
    name: 'React 컴포넌트',
    description: 'React 컴포넌트용 템플릿',
    prompt:
      '다음 React 컴포넌트({filePath})의 역할과 주요 props, 그리고 상태(state)가 어떻게 사용되는지 간결하게 요약해줘.\n\n---\n\n{fileContent}',
  },
  {
    id: 5,
    name: 'API 엔드포인트',
    description: 'API 엔드포인트용 템플릿',
    prompt:
      '다음 API 엔드포인트 코드({filePath})의 URL, HTTP 메서드, 그리고 주요 역할이 무엇인지 한 문장으로 요약해줘.\n\n---\n\n{fileContent}',
  },
];

// Sample file tree for demonstration
const sampleFiles = {
  login: `import jwt

def login(user, password):
    # ... implementation ...
    return jwt.encode({"user": user}, "secret")`,
  logout: `def logout(session):
    session.clear()
    return True`,
  token: `class TokenManager:
    def create(self, payload):
        # ... implementation ...
        pass

    def verify(self, token):
        # ... implementation ...
        pass`,
  validator: `import re

def validate_email(email):
    return re.match(r"[^@]+@[^@]+\\.[^@]+", email)`,
  testAuth: `import unittest

class TestAuth(unittest.TestCase):
    def test_login_success(self):
        # ... test case ...
        pass`,
};

export const INITIAL_FILE_TREE: FileTreeNode[] = [
  {
    name: 'src',
    type: 'folder',
    children: [
      {
        name: 'auth',
        type: 'folder',
        children: [
          {
            name: 'login.py',
            type: 'file',
            path: 'src/auth/login.py',
            content: sampleFiles.login,
            tokens: sampleFiles.login.split(/[\s\n]+/).filter(Boolean).length,
            metadata: '메타데이터 생성을 위해 동기화가 필요합니다.',
          },
          {
            name: 'logout.py',
            type: 'file',
            path: 'src/auth/logout.py',
            content: sampleFiles.logout,
            tokens: sampleFiles.logout.split(/[\s\n]+/).filter(Boolean).length,
            metadata: '메타데이터 생성을 위해 동기화가 필요합니다.',
          },
        ],
      },
      {
        name: 'utils',
        type: 'folder',
        children: [
          {
            name: 'token.py',
            type: 'file',
            path: 'src/utils/token.py',
            content: sampleFiles.token,
            tokens: sampleFiles.token.split(/[\s\n]+/).filter(Boolean).length,
            metadata: '메타데이터 생성을 위해 동기화가 필요합니다.',
          },
          {
            name: 'validator.py',
            type: 'file',
            path: 'src/utils/validator.py',
            content: sampleFiles.validator,
            tokens: sampleFiles.validator.split(/[\s\n]+/).filter(Boolean).length,
            metadata: '메타데이터 생성을 위해 동기화가 필요합니다.',
          },
        ],
      },
    ],
  },
  {
    name: 'tests',
    type: 'folder',
    children: [
      {
        name: 'test_auth.py',
        type: 'file',
        path: 'tests/test_auth.py',
        content: sampleFiles.testAuth,
        tokens: sampleFiles.testAuth.split(/[\s\n]+/).filter(Boolean).length,
        metadata: '메타데이터 생성을 위해 동기화가 필요합니다.',
      },
    ],
  },
];

export const INITIAL_FILE_STATES: Record<string, FileState> = {
  'src/auth/login.py': { template: 'Python 기본', synced: false },
  'src/auth/logout.py': { template: 'Python 기본', synced: false },
  'src/utils/token.py': { template: 'Python 유틸', synced: false },
  'src/utils/validator.py': { template: 'Python 유틸', synced: false },
  'tests/test_auth.py': { template: '테스트', synced: false },
};
