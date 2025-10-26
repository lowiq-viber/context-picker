import React, { useEffect } from 'react';
import { CheckCircle2, XCircle, X, Info } from 'lucide-react';
import type { PendingFileAnalysisApproval } from '@shared/types';

interface FileAnalysisApprovalModalProps {
  isOpen: boolean;
  approval: PendingFileAnalysisApproval | null;
  suggestedAdds: string[];
  suggestedRemoves: string[];
  onApply: () => void;
  onCancel: () => void;
}

const FileAnalysisApprovalModal: React.FC<FileAnalysisApprovalModalProps> = ({
  isOpen,
  approval,
  suggestedAdds,
  suggestedRemoves,
  onApply,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen || !approval) {
    return null;
  }

  const includeEntries =
    suggestedAdds.length > 0
      ? suggestedAdds.map((file) => ({ file, reason: approval.results[file]?.reason ?? '사유 정보 없음' }))
      : Object.entries(approval.results)
          .filter(([, result]) => result.decision === 'include')
          .map(([file, result]) => ({ file, reason: result.reason ?? '사유 정보 없음' }));

  const excludeEntries =
    suggestedRemoves.length > 0
      ? suggestedRemoves.map((file) => ({ file, reason: approval.results[file]?.reason ?? '사유 정보 없음' }))
      : Object.entries(approval.results)
          .filter(([, result]) => result.decision === 'exclude')
          .map(([file, result]) => ({ file, reason: result.reason ?? '사유 정보 없음' }));

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onCancel();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 p-4"
      onMouseDown={handleOverlayClick}
    >
      <div
        className="w-full max-w-3xl rounded-lg border-2 border-black bg-white shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b-2 border-black bg-retro-black px-5 py-4 text-white">
          <div>
            <h2 className="font-mono text-lg font-bold uppercase tracking-wide">파일 분석 결과 확인</h2>
            <p className="mt-1 text-xs text-retro-light">Task: {approval.task}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full p-2 text-retro-light transition-colors hover:bg-white hover:text-retro-black"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Info size={16} />
              <span>요약 메시지</span>
            </div>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-white p-3 text-xs text-slate-700">
              {approval.summaryMessage || '요약 메시지를 생성하지 못했습니다.'}
            </pre>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 size={16} />
                <span>추가 제안</span>
              </div>
              {includeEntries.length === 0 ? (
                <p className="mt-3 text-xs text-emerald-700">추가할 파일이 없습니다.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs text-emerald-800">
                  {includeEntries.map(({ file, reason }) => (
                    <li key={file} className="rounded border border-emerald-200 bg-white px-3 py-2">
                      <div className="font-semibold text-emerald-800" title={file}>
                        {file}
                      </div>
                      <div className="mt-1 text-[11px] text-emerald-700">{reason}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-md border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
                <XCircle size={16} />
                <span>제외 제안</span>
              </div>
              {excludeEntries.length === 0 ? (
                <p className="mt-3 text-xs text-rose-700">제외할 파일이 없습니다.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs text-rose-800">
                  {excludeEntries.map(({ file, reason }) => (
                    <li key={file} className="rounded border border-rose-200 bg-white px-3 py-2">
                      <div className="font-semibold text-rose-800" title={file}>
                        {file}
                      </div>
                      <div className="mt-1 text-[11px] text-rose-700">{reason}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="rounded border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              취소
            </button>
            <button
              type="button"
              onClick={onApply}
              className="rounded border border-black bg-retro-black px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-retro-darker"
            >
              적용
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileAnalysisApprovalModal;
