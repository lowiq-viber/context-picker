import React, { useState, useMemo } from 'react';
import { Loader2, CheckCircle2, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import type { PendingFileAnalysisApproval } from '@shared/types';
import { useChatStore, useUIStore } from '../stores';
import SelectionDiffPreview from './SelectionDiffPreview';
import AgentNotesPanel from './AgentNotesPanel';
import AgentChangeTimeline from './AgentChangeTimeline';
import MarkdownMessage from './MarkdownMessage';

interface MessageListProps {
  pendingAnalysisApproval: {
    approval: PendingFileAnalysisApproval;
    suggestedAdds: string[];
    suggestedRemoves: string[];
  } | null;
  onApprovalApply: () => void;
  onApprovalCancel: () => void;
}

const MessageList: React.FC<MessageListProps> = ({
  pendingAnalysisApproval,
  onApprovalApply,
  onApprovalCancel,
}) => {
  const chatMessages = useChatStore(s => s.chatMessages);
  const isSending = useChatStore(s => s.isSending);
  const analyzingFiles = useUIStore(s => s.analyzingFiles);
  const analysisRuns = useUIStore(s => s.analysisRuns);

  const [expandedRuns, setExpandedRuns] = useState<Record<string, boolean>>({});
  const [showAnalysisLogs, setShowAnalysisLogs] = useState(false);

  const sortedRuns = useMemo(() => {
    return Object.values(analysisRuns).sort((a, b) => {
      const aTime = new Date(a.startedAt).getTime();
      const bTime = new Date(b.startedAt).getTime();
      return bTime - aTime;
    });
  }, [analysisRuns]);

  const toggleRun = (runId: string) => {
    setExpandedRuns((prev) => ({
      ...prev,
      [runId]: !prev[runId],
    }));
  };

  return (
    <>
      <SelectionDiffPreview />
      <AgentNotesPanel />
      <AgentChangeTimeline />

      {chatMessages.map((msg, idx) => {
        const timestamp = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

        if (msg.role === 'system') {
          return (
            <div key={idx} className="flex justify-center animate-fade-in mb-4">
              <div className="px-4 py-2 border-2 border-black bg-retro-mid text-retro-white text-[11px] text-center font-mono font-bold uppercase tracking-wide"
                style={{ boxShadow: '2px 2px 0 0 #000000' }}>
                {msg.content}
              </div>
            </div>
          );
        }

        if (msg.role === 'tool') {
          return (
            <div key={idx} className="flex justify-start animate-fade-in mb-4">
              <div className="max-w-[85%]">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-retro-lighter tracking-wide">Tool Output</span>
                  <span className="text-[9px] font-mono text-retro-mid">{timestamp}</span>
                </div>
                <div className="p-3 border-2 border-black bg-retro-lighter"
                  style={{ boxShadow: '2px 2px 0 0 #000000' }}>
                  <pre className="text-xs whitespace-pre-wrap font-mono leading-relaxed text-black">
                    {msg.content}
                  </pre>
                </div>
              </div>
            </div>
          );
        }

        return (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in group mb-4`}>
            <div className={`max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
              <div className="mb-1.5 flex items-center gap-2">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wide ${msg.role === 'user' ? 'text-retro-mid' : 'text-retro-lighter'
                  }`}>
                  {msg.role === 'user' ? 'You' : 'AI'}
                </span>
                <span className="text-[9px] font-mono text-retro-mid">{timestamp}</span>
              </div>
              <div
                className={`px-4 py-3 border-2 border-black transition-all ${msg.role === 'user'
                  ? 'bg-retro-black text-white'
                  : 'bg-retro-white text-black group-hover:bg-white'
                  }`}
                style={{ boxShadow: '2px 2px 0 0 #000000' }}
              >
                {msg.role === 'assistant' ? (
                  <MarkdownMessage content={msg.content} />
                ) : (
                  <pre className="text-xs whitespace-pre-wrap font-mono leading-relaxed">
                    {msg.content}
                  </pre>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {isSending && (
        <div className="flex justify-start animate-fade-in mb-4">
          <div className="max-w-[85%]">
            <div className="mb-1.5">
              <span className="text-[10px] font-mono font-bold uppercase text-retro-lighter tracking-wide">AI</span>
            </div>
            <div className="px-4 py-3 border-2 border-black bg-retro-white"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-retro-mid">Thinking</span>
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-retro-black border border-black animate-blink"></div>
                  <div className="w-1.5 h-1.5 bg-retro-black border border-black animate-blink [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-retro-black border border-black animate-blink [animation-delay:0.4s]"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {pendingAnalysisApproval && (
        <div className="border-2 border-black bg-retro-lightest p-4 animate-fade-in mb-4" style={{ boxShadow: '3px 3px 0 0 #000000' }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wide text-black">
              파일 분석 결과
            </h3>
            <div className="px-2 py-1 bg-retro-black border border-black text-white text-[10px] font-mono font-bold uppercase">
              승인 필요
            </div>
          </div>

          <div className="text-xs font-mono text-retro-mid mb-4">
            {pendingAnalysisApproval.approval.task}
          </div>

          <div className="grid gap-3 grid-cols-2 mb-4">
            <div className="retro-panel-dark border-2 border-black p-3" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
              <div className="flex items-center gap-2 text-xs font-bold text-retro-white font-mono uppercase mb-2">
                <CheckCircle2 size={12} />
                <span>추가 {pendingAnalysisApproval.suggestedAdds.length}</span>
              </div>
              {pendingAnalysisApproval.suggestedAdds.length === 0 ? (
                <p className="text-[10px] text-retro-lighter font-mono">없음</p>
              ) : (
                <ul className="space-y-2 text-xs max-h-32 overflow-y-auto">
                  {pendingAnalysisApproval.suggestedAdds.map((file) => {
                    const reason = pendingAnalysisApproval.approval.results[file]?.reason ?? '사유 정보 없음';
                    return (
                      <li key={file} className="border border-black bg-retro-white px-2 py-1.5 font-mono"
                        style={{ boxShadow: '1px 1px 0 0 #000000' }}>
                        <div className="font-bold text-black truncate text-[10px]" title={file}>
                          {file}
                        </div>
                        <div className="mt-1 text-[9px] text-retro-mid truncate" title={reason}>{reason}</div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="retro-panel-dark border-2 border-black p-3" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
              <div className="flex items-center gap-2 text-xs font-bold text-retro-white font-mono uppercase mb-2">
                <XCircle size={12} />
                <span>제외 {pendingAnalysisApproval.suggestedRemoves.length}</span>
              </div>
              {pendingAnalysisApproval.suggestedRemoves.length === 0 ? (
                <p className="text-[10px] text-retro-lighter font-mono">없음</p>
              ) : (
                <ul className="space-y-2 text-xs max-h-32 overflow-y-auto">
                  {pendingAnalysisApproval.suggestedRemoves.map((file) => {
                    const reason = pendingAnalysisApproval.approval.results[file]?.reason ?? '사유 정보 없음';
                    return (
                      <li key={file} className="border border-black bg-retro-white px-2 py-1.5 font-mono"
                        style={{ boxShadow: '1px 1px 0 0 #000000' }}>
                        <div className="font-bold text-black truncate text-[10px]" title={file}>
                          {file}
                        </div>
                        <div className="mt-1 text-[9px] text-retro-mid truncate" title={reason}>{reason}</div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t-2 border-black">
            <button
              type="button"
              onClick={onApprovalCancel}
              className="px-4 py-2 bg-retro-white border-2 border-black text-black text-xs font-mono font-bold uppercase hover:bg-white hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
            >
              취소
            </button>
            <button
              type="button"
              onClick={onApprovalApply}
              className="px-4 py-2 bg-retro-black border-2 border-black text-white text-xs font-mono font-bold uppercase hover:bg-retro-darker hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
            >
              적용
            </button>
          </div>
        </div>
      )}

      {sortedRuns.length > 0 && (
        <div className="animate-fade-in mb-4">
          <button
            onClick={() => setShowAnalysisLogs(!showAnalysisLogs)}
            className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-retro-dark transition-colors border-2 border-black bg-retro-darker"
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
          >
            <div className="flex items-center gap-2">
              {showAnalysisLogs ? <ChevronUp size={14} className="text-retro-lighter" /> : <ChevronDown size={14} className="text-retro-lighter" />}
              <span className="text-xs font-mono font-bold uppercase text-retro-lighter tracking-wide">분석 로그</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-retro-mid uppercase">
              {sortedRuns.length}건
            </span>
          </button>

          {showAnalysisLogs && (
            <div className="space-y-3 mt-3">
              {sortedRuns.map((run) => {
                const total = run.files.length;
                const completed = Object.keys(run.results).length;
                const includeCount = Object.values(run.results).filter((r) => r?.decision === 'include').length;
                const excludeCount = Object.values(run.results).filter((r) => r?.decision === 'exclude').length;
                const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
                const isExpanded = expandedRuns[run.runId] ?? false;
                const statusLabel =
                  run.status === 'completed'
                    ? '완료'
                    : run.status === 'error'
                      ? '오류'
                      : '진행 중';
                const statusColor =
                  run.status === 'completed'
                    ? 'bg-retro-white text-black'
                    : run.status === 'error'
                      ? 'bg-retro-mid text-white'
                      : 'bg-retro-lighter text-black';

                return (
                  <div
                    key={run.runId}
                    className="border-2 border-black bg-retro-lightest p-3"
                    style={{ boxShadow: '2px 2px 0 0 #000000' }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-mono font-bold text-xs text-black leading-snug truncate" title={run.task}>
                          {run.task}
                        </div>
                        <div className="text-[10px] font-mono text-retro-mid mt-0.5">
                          {new Date(run.startedAt).toLocaleTimeString()}
                        </div>
                      </div>
                      <span className={`px-2 py-1 border border-black text-[10px] font-mono font-bold uppercase ${statusColor}`}
                        style={{ boxShadow: '1px 1px 0 0 #000000' }}>
                        {statusLabel}
                      </span>
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-black">
                        <span>{completed}/{total}</span>
                        <span className="text-retro-mid">+{includeCount} -{excludeCount}</span>
                      </div>
                      <div className="h-2 bg-retro-darker border border-black overflow-hidden">
                        <div
                          className={`h-full ${run.status === 'completed' ? 'bg-retro-white' : 'bg-retro-mid'} transition-all duration-300`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {run.error && (
                      <div className="mb-3 border border-black bg-retro-mid px-2 py-1.5 text-[10px] font-mono text-white">
                        {run.error}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleRun(run.runId)}
                      className="flex w-full items-center justify-between border border-black bg-retro-white px-2 py-1.5 text-[10px] font-mono font-bold uppercase text-black hover:bg-white transition-colors"
                      style={{ boxShadow: '1px 1px 0 0 #000000' }}
                    >
                      <span>Details</span>
                      {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                    </button>

                    {isExpanded && (
                      <ul className="mt-2 space-y-1">
                        {run.files.map((file) => {
                          const result = run.results[file];
                          const decision = result?.decision;
                          const reason = result?.reason;
                          const fileStatus = analyzingFiles[file];
                          let icon: React.ReactNode = null;

                          if (decision === 'include') {
                            icon = <CheckCircle2 size={10} className="text-black" />;
                          } else if (decision === 'exclude') {
                            icon = <XCircle size={10} className="text-retro-mid" />;
                          } else if (
                            run.status !== 'completed' &&
                            (fileStatus?.status === 'analyzing' || run.currentFile === file)
                          ) {
                            icon = <Loader2 size={10} className="animate-spin text-black" />;
                          } else {
                            icon = <span className="text-retro-mid text-[8px]">•</span>;
                          }

                          const label = decision ?? 'pending';

                          return (
                            <li
                              key={file}
                              className="border border-black bg-retro-white px-1.5 py-1"
                              style={{ boxShadow: '1px 1px 0 0 #000000' }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 truncate flex-1 min-w-0">
                                  {icon}
                                  <span className="truncate text-[9px] font-mono font-bold" title={file}>
                                    {file}
                                  </span>
                                </div>
                                <span className="text-[8px] uppercase font-mono font-bold text-retro-mid">
                                  {label}
                                </span>
                              </div>
                              {reason && (
                                <div className="mt-0.5 truncate text-[8px] font-mono text-retro-mid pl-4" title={reason}>
                                  {reason}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default MessageList;
