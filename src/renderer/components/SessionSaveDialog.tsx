import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useChatStore, useSelectionStore, useFileTreeStore } from '../stores';
import { countTokens } from '@shared/utils';

interface SessionSaveDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (values: { name: string; description: string }) => Promise<void>;
  defaultName?: string;
}

/**
 * SessionSaveDialog - 현재 컨텍스트를 세션으로 저장하는 다이얼로그
 */
const SessionSaveDialog: React.FC<SessionSaveDialogProps> = ({
  isOpen,
  onClose,
  onSave,
  defaultName = '',
}) => {
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chatMessages = useChatStore(s => s.chatMessages);
  const selectedFiles = useSelectionStore(s => s.selectedFiles);
  const filesMap = useFileTreeStore(s => s.files);

  const summary = React.useMemo(() => {
    const fileCount = selectedFiles.length;
    const messageCount = chatMessages.length;

    const fileTokens = selectedFiles.reduce((sum, path) => {
      const file = filesMap.get(path);
      return sum + (file?.tokens || 0);
    }, 0);

    const messageTokens = chatMessages.reduce(
      (sum, message) => sum + countTokens(message.content),
      0
    );

    return {
      fileCount,
      messageCount,
      totalTokens: fileTokens + messageTokens,
    };
  }, [selectedFiles, chatMessages, filesMap]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setName(defaultName);
      setDescription('');
      setError(null);
    }
  }, [isOpen, defaultName]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('세션 이름을 입력해주세요.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({ name: name.trim(), description });
    } catch (err) {
      console.error('세션 저장 실패:', err);
      setError('세션 저장 중 오류가 발생했습니다.');
      return;
    } finally {
      setIsSubmitting(false);
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-2xl w-[90%] max-w-lg">
        <div className="flex items-center justify-between p-5 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">세션 저장</h2>
            <p className="text-sm text-slate-600 mt-1">현재 대화와 선택된 파일을 세션으로 보관합니다.</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 transition-colors"
            aria-label="닫기"
          >
            <X size={20} className="text-slate-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">세션 이름 *</label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
              placeholder="예: 로그인 버그 조사"
              maxLength={80}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-700">세션 설명</label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none resize-none"
              placeholder="세션의 목적이나 다음 단계 메모를 남겨주세요."
              rows={3}
              maxLength={200}
            />
          </div>

          <div className="rounded border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-1">
            <div className="font-semibold text-slate-800">저장될 내용 요약</div>
            <div>• 대화 {summary.messageCount}개</div>
            <div>• 파일 {summary.fileCount}개</div>
            <div>• 총 토큰 {summary.totalTokens.toLocaleString()}개 (대화 + 파일)</div>
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded bg-slate-800 text-sm font-semibold text-white hover:bg-black disabled:bg-slate-400"
            >
              {isSubmitting ? '저장 중...' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SessionSaveDialog;
