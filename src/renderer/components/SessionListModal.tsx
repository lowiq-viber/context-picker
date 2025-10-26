import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, MessageSquare, FolderOpen, Pencil, Trash, X, RefreshCcw, Save } from 'lucide-react';
import type { Session } from '@shared/types';
import { useUIStore } from '../stores';

interface SessionListModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: Session[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
  onLoad: (session: Session) => Promise<void>;
  onDelete: (session: Session) => Promise<void>;
  onUpdate: (id: string, updates: { name?: string; description?: string }) => Promise<void>;
}

/**
 * SessionListModal - 저장된 세션 목록 및 액션을 제공
 */
const SessionListModal: React.FC<SessionListModalProps> = ({
  isOpen,
  onClose,
  sessions,
  isLoading,
  error,
  onRefresh,
  onLoad,
  onDelete,
  onUpdate,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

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
    if (!isOpen) {
      setEditingId(null);
    }
  }, [isOpen]);

  const handleEdit = (session: Session) => {
    setEditingId(session.id);
    setEditName(session.name);
    setEditDescription(session.description ?? '');
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
  };

  const handleEditSave = async (session: Session) => {
    if (!editName.trim()) {
      const { showAlert } = useUIStore.getState();
      showAlert('세션 이름을 입력해주세요.');
      return;
    }
    try {
      setIsProcessing(true);
      await onUpdate(session.id, {
        name: editName.trim(),
        description: editDescription,
      });
      setEditingId(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async (session: Session) => {
    const { showConfirm } = useUIStore.getState();
    showConfirm(
      `"${session.name}" 세션을 삭제할까요? 이 작업은 되돌릴 수 없습니다.`,
      async () => {
        try {
          setIsProcessing(true);
          await onDelete(session);
        } finally {
          setIsProcessing(false);
        }
      }
    );
  };

  const handleLoad = async (session: Session) => {
    try {
      setIsProcessing(true);
      await onLoad(session);
    } finally {
      setIsProcessing(false);
    }
  };

  const formattedSessions = useMemo(() => {
    return sessions.map((session) => ({
      ...session,
      createdAtDisplay: new Date(session.createdAt).toLocaleString(),
      updatedAtDisplay: session.updatedAt
        ? new Date(session.updatedAt).toLocaleString()
        : undefined,
    }));
  }, [sessions]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-2xl w-[92%] max-w-5xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">세션 목록</h2>
            <p className="text-sm text-slate-600 mt-1">
              저장된 작업 컨텍스트를 불러오거나 관리할 수 있습니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onRefresh()}
              className="p-2 rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100"
              title="새로 고침"
              aria-label="세션 새로 고침"
            >
              <RefreshCcw size={18} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-600"
              aria-label="닫기"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading && (
            <div className="rounded border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              세션을 불러오는 중입니다...
            </div>
          )}

          {!isLoading && formattedSessions.length === 0 && (
            <div className="rounded border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
              아직 저장된 세션이 없습니다. 우측 상단의 💾 버튼을 눌러 첫 번째 세션을 만들어보세요.
            </div>
          )}

          {formattedSessions.map((session) => {
            const missingCount = session.metadata.missingFiles?.length ?? 0;
            return (
              <div
                key={session.id}
                className="border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow bg-white"
              >
                <div className="p-5 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    {editingId === session.id ? (
                      <div className="space-y-3">
                        <input
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                          maxLength={80}
                        />
                        <textarea
                          value={editDescription}
                          onChange={(event) => setEditDescription(event.target.value)}
                          className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none resize-none"
                          rows={3}
                          maxLength={200}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-900">{session.name}</h3>
                          {session.metadata.projectPath && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">
                              <FolderOpen size={12} />
                              {session.metadata.projectPath.split(/[\\/]/).slice(-1)[0] || '프로젝트'}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 whitespace-pre-wrap break-words">
                          {session.description || '설명이 없습니다.'}
                        </p>
                      </>
                    )}

                    <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold">
                        <MessageSquare size={12} />
                        대화 {session.metadata.messageCount}개
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold">
                        <FolderOpen size={12} />
                        파일 {session.metadata.fileCount}개
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold">
                        총 토큰 {session.metadata.totalTokens.toLocaleString()}개
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold">
                        <Calendar size={12} />
                        생성 {session.createdAtDisplay}
                      </span>
                      {session.updatedAtDisplay && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-semibold">
                          마지막 갱신 {session.updatedAtDisplay}
                        </span>
                      )}

                      {missingCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-1 font-semibold text-amber-700">
                          누락 파일 {missingCount}개
                        </span>
                      )}
                    </div>

                    {missingCount > 0 && (
                      <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
                        일부 파일이 현재 프로젝트에서 찾을 수 없습니다. 불러오기 시 제외됩니다.
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col md:items-end gap-2">
                    {editingId === session.id ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleEditSave(session)}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-emerald-300"
                        >
                          <Save size={14} />
                          저장
                        </button>
                        <button
                          onClick={handleEditCancel}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          취소
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleLoad(session)}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1 rounded bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-black disabled:bg-slate-400"
                        >
                          <FolderOpen size={14} />
                          불러오기
                        </button>
                        <button
                          onClick={() => handleEdit(session)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil size={14} />
                          편집
                        </button>
                        <button
                          onClick={() => handleDelete(session)}
                          disabled={isProcessing}
                          className="inline-flex items-center gap-1 rounded border border-red-300 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-70"
                        >
                          <Trash size={14} />
                          삭제
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SessionListModal;
