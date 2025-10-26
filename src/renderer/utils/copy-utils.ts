import type { FileTreeNode, FileItem } from '@shared/types';

/**
 * Copy utilities for generating clipboard content
 * Single Responsibility: Handle different copy strategies (basic vs full structure)
 */

/**
 * Generates basic copy format (selected files only)
 */
export async function generateBasicCopy(
  selectedFiles: FileItem[],
  projectPath: string,
  readFile: (path: string) => Promise<string | null>
): Promise<string> {
  if (selectedFiles.length === 0) {
    return '';
  }

  const projectRoot = projectPath.replace(/[/\\]+$/, '');

  const fileContents = await Promise.all(
    selectedFiles.map(async (file) => {
      const absolutePath = `${projectRoot}/${file.path}`.replace(/\\/g, '/');
      const content = await readFile(absolutePath);
      if (content === null) {
        return `// File: ${absolutePath}\n// [파일이 삭제되어 내용을 불러올 수 없습니다.]`;
      }
      return `// File: ${absolutePath}\n\n${content}`;
    })
  );

  return fileContents.join('\n\n---\n\n');
}

/**
 * Generates full structure copy format (all files with selected ones in detail)
 */
export async function generateFullStructureCopy(
  fileTree: FileTreeNode[],
  selectedFiles: FileItem[],
  projectPath: string,
  readFile: (path: string) => Promise<string | null>
): Promise<string> {
  const selectedPaths = new Set(selectedFiles.map(f => f.path));
  const projectRoot = projectPath.replace(/[/\\]+$/, '');

  // Section 1: Project structure map
  const treeMap = generateTreeMap(fileTree, selectedPaths);

  // Section 2: Selected files with full code
  const selectedContents = await Promise.all(
    selectedFiles.map(async (file) => {
      const absolutePath = `${projectRoot}/${file.path}`.replace(/\\/g, '/');
      const content = await readFile(absolutePath);
      return formatFileWithCode(absolutePath, content);
    })
  );

  // Section 3: Unselected files with metadata only
  const allFiles = extractAllFiles(fileTree);
  const unselectedFiles = allFiles.filter(file => !selectedPaths.has(file.path));
  const unselectedMetadata = unselectedFiles.map(file => {
    const absolutePath = `${projectRoot}/${file.path}`.replace(/\\/g, '/');
    return formatFileMetadataOnly(absolutePath, file.metadata);
  });

  // Combine all sections
  const sections = [
    '=== 프로젝트 전체 구조 ===\n',
    treeMap,
    '\n\n=== 선택된 파일 상세 코드 ===\n',
    selectedContents.join('\n\n---\n\n'),
  ];

  if (unselectedMetadata.length > 0) {
    sections.push('\n\n=== 미선택 파일 메타데이터 ===\n');
    sections.push(unselectedMetadata.join('\n\n'));
  }

  return sections.join('\n');
}

/**
 * Generates ASCII tree map of file structure
 */
function generateTreeMap(tree: FileTreeNode[], selectedPaths: Set<string>, prefix = '', isLast = true): string {
  let result = '';

  tree.forEach((node, index) => {
    const isLastNode = index === tree.length - 1;
    const connector = isLastNode ? '└── ' : '├── ';
    const nextPrefix = prefix + (isLastNode ? '    ' : '│   ');

    if (node.type === 'file') {
      const isSelected = selectedPaths.has(node.path);
      const marker = isSelected ? ' ✓ [선택됨]' : '';
      result += `${prefix}${connector}${node.name}${marker}\n`;
    } else if (node.type === 'folder') {
      result += `${prefix}${connector}${node.name}/\n`;
      if (node.children && node.children.length > 0) {
        result += generateTreeMap(node.children, selectedPaths, nextPrefix, isLastNode);
      }
    }
  });

  return result;
}

/**
 * Formats a file with its full code
 */
function formatFileWithCode(absolutePath: string, content: string | null): string {
  if (content === null) {
    return `// File: ${absolutePath}\n// [파일이 삭제되어 내용을 불러올 수 없습니다.]`;
  }
  return `// File: ${absolutePath}\n// [전체 코드 포함]\n\n${content}`;
}

/**
 * Formats a file with metadata only (no code)
 */
function formatFileMetadataOnly(absolutePath: string, metadata: string): string {
  return `// File: ${absolutePath}\n// [메타데이터만 포함]\n// ${metadata}`;
}

/**
 * Extracts all files from tree structure (flattens the tree)
 */
function extractAllFiles(tree: FileTreeNode[]): FileItem[] {
  const files: FileItem[] = [];

  const traverse = (nodes: FileTreeNode[]) => {
    for (const node of nodes) {
      if (node.type === 'file') {
        files.push(node);
      } else if (node.type === 'folder' && node.children) {
        traverse(node.children);
      }
    }
  };

  traverse(tree);
  return files;
}
