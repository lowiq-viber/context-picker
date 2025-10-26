import React, { useState } from 'react';
import type { ApiLog } from '@shared/types';
import {
  X,
  Copy,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface ApiLogPanelProps {
  logs: ApiLog[];
  onClose: () => void;
  onClear: () => void;
}

type SectionKey = 'request' | 'response';

const ApiLogPanel: React.FC<ApiLogPanelProps> = ({ logs, onClose, onClear }) => {
  const [expandedSections, setExpandedSections] = useState<
    Record<string, { request: boolean; response: boolean }>
  >({});

  const toggleSection = (id: string, section: SectionKey) => {
    setExpandedSections((prev) => {
      const current = prev[id] || { request: false, response: false };
      return {
        ...prev,
        [id]: {
          ...current,
          [section]: !current[section],
        },
      };
    });
  };

  const formatRequestForCopy = (log: ApiLog): string => {
    return log.rawRequest ?? JSON.stringify(log.request, null, 2);
  };

  const formatResponseForCopy = (log: ApiLog): string => {
    if (log.rawResponse) {
      return log.rawResponse;
    }
    return JSON.stringify(log.response, null, 2);
  };

  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error('Failed to copy log content.', error);
    }
  };

  const renderSectionHeader = (
    log: ApiLog,
    section: SectionKey,
    label: string,
    onCopy: () => void
  ) => {
    const isOpen = expandedSections[log.id]?.[section] ?? false;

    return (
      <div className="flex items-center justify-between px-3 py-2">
        <button
          type="button"
          onClick={() => toggleSection(log.id, section)}
          className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          {label}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onCopy();
          }}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          <Copy size={14} />
          복사
        </button>
      </div>
    );
  };

  const renderRequestSection = (log: ApiLog) => {
    const isOpen = expandedSections[log.id]?.request ?? false;
    const isAgent = log.type === 'agent';
    const requestPrompt = isAgent
      ? log.rawRequest ?? log.request.prompt
      : log.request.prompt;
    const hasRawRequest = Boolean(log.rawRequest);
    const showPromptBlock = !hasRawRequest || log.rawRequest !== log.request.prompt;

    return (
      <div className="rounded-md border border-slate-200 bg-white shadow-sm">
        {renderSectionHeader(log, 'request', 'Request', () =>
          handleCopy(formatRequestForCopy(log))
        )}
        {isOpen && (
          <div className="border-t border-slate-200 px-3 py-3">
            <div className="space-y-3">
              {isAgent ? (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Raw Request
                  </div>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-200/80 p-3 text-sm text-slate-800">
                    {requestPrompt}
                  </pre>
                </div>
              ) : (
                <>
                  {hasRawRequest && (
                    <div>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Raw Request
                      </div>
                      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-200/80 p-3 text-sm text-slate-800">
                        {log.rawRequest}
                      </pre>
                    </div>
                  )}
                  {showPromptBlock && (
                    <div>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Prompt
                      </div>
                      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-100 p-3 text-sm text-slate-800">
                        {requestPrompt}
                      </pre>
                    </div>
                  )}
                </>
              )}
              {isAgent && log.agentLog?.metadata && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Agent Details
                  </div>
                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md bg-indigo-50 p-3 text-xs text-slate-800">
                    {JSON.stringify(log.agentLog.metadata, null, 2)}
                  </pre>
                </div>
              )}
              {!isAgent && log.request.responseSchema && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Response Schema
                  </div>
                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md bg-amber-50 p-3 text-sm text-slate-800">
                    {JSON.stringify(log.request.responseSchema, null, 2)}
                  </pre>
                </div>
              )}
              {!isAgent && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Full Request
                  </div>
                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-50 p-3 text-xs text-slate-700">
                    {JSON.stringify(log.request, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderResponseSection = (log: ApiLog) => {
    const isOpen = expandedSections[log.id]?.response ?? false;
    const isAgent = log.type === 'agent';
    const responseBody = log.rawResponse ?? JSON.stringify(log.response, null, 2);

    return (
      <div className="rounded-md border border-slate-200 bg-white shadow-sm">
        {renderSectionHeader(log, 'response', 'Response', () =>
          handleCopy(formatResponseForCopy(log))
        )}
        {isOpen && (
          <div className="border-t border-slate-200 px-3 py-3">
            {!isAgent && (
              <div className="mb-3 flex items-center gap-2">
                {log.response.success ? (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-emerald-700">
                    <CheckCircle2 size={14} />
                    Success
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium uppercase tracking-wide text-rose-700">
                    <AlertCircle size={14} />
                    Failed
                  </span>
                )}
              </div>
            )}
            <div className="space-y-3">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  {isAgent ? 'Agent Response' : 'Raw Response'}
                </div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-200/80 p-3 text-sm text-slate-800">
                  {responseBody}
                </pre>
              </div>
              {!isAgent && (
                <div>
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Parsed Response
                  </div>
                  <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-100 p-3 text-sm text-slate-800">
                    {JSON.stringify(log.response, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLogCard = (log: ApiLog) => {
    const typeLabel =
      log.type === 'agent' ? 'Agent' : log.type === 'sync' ? 'Sync' : 'Chat';

    const typeClass =
      log.type === 'agent'
        ? 'bg-indigo-200 text-indigo-700'
        : log.type === 'sync'
          ? 'bg-slate-200 text-slate-700'
          : 'bg-emerald-200 text-emerald-700';

    return (
      <div
        key={log.id}
        className="rounded-lg border border-slate-200 bg-slate-50 p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">{log.timestamp}</p>
            <div className="mt-1 flex items-center gap-2 text-xs">
              <span
                className={`rounded-full px-2 py-0.5 font-medium uppercase tracking-wide ${typeClass}`}
              >
                {typeLabel}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 font-medium text-slate-600">
                {log.model}
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-500">
            <span>Log ID: {log.id}</span>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {renderRequestSection(log)}
          {renderResponseSection(log)}
        </div>
      </div>
    );
  };

  const renderApiLogCard = (log: ApiLog) => {
    return (
      <div
        key={log.id}
        className="rounded-lg border border-slate-200 bg-slate-50 p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">{log.timestamp}</p>
            <div className="mt-1 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-200 px-2 py-0.5 font-medium uppercase tracking-wide text-slate-700">
                {log.type === 'sync' ? 'Sync' : 'Chat'}
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 font-medium text-slate-600">
                {log.model}
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-500">
            <span>Log ID: {log.id}</span>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          {renderRequestSection(log)}
          {renderResponseSection(log)}
        </div>
      </div>
    );
  };

  const renderAgentLogCard = (log: ApiLog) => {
    const agent = log.agentLog;
    const level = agent?.level ?? 'info';
    const levelStyles: Record<string, { label: string; className: string }> = {
      info: { label: 'Info', className: 'bg-blue-100 text-blue-700' },
      warning: { label: 'Warning', className: 'bg-amber-100 text-amber-700' },
      error: { label: 'Error', className: 'bg-rose-100 text-rose-700' },
    };

    const style = levelStyles[level] ?? levelStyles.info;

    return (
      <div
        key={log.id}
        className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {agent?.timestamp ?? log.timestamp}
            </p>
            <div className="mt-1 flex items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-200 px-2 py-0.5 font-medium uppercase tracking-wide text-indigo-700">
                Agent
              </span>
              <span className={`rounded-full px-2 py-0.5 font-medium uppercase tracking-wide ${style.className}`}>
                {style.label}
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-500">
            <span>Log ID: {log.id}</span>
          </div>
        </div>
        <div className="mt-3 rounded-md bg-white p-3 text-sm text-slate-700">
          {agent?.message ?? log.request.prompt}
        </div>
        {agent?.metadata && Object.keys(agent.metadata).length > 0 && (
          <div className="mt-3">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
              Details
            </div>
            <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md bg-slate-100 p-3 text-xs text-slate-700">
              {JSON.stringify(agent.metadata, null, 2)}
            </pre>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
        role="button"
        tabIndex={-1}
        aria-label="배경 클릭으로 API 로그 패널 닫기"
      />
      <div className="relative z-10 flex h-[80vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">API 로그 뷰어</h2>
            <p className="text-xs text-slate-500">
              Gemini AI와 주고받은 요청과 응답을 실시간으로 확인하세요.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              className="rounded-md bg-rose-500 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-rose-600"
              aria-label="모든 로그 삭제"
            >
              전체 삭제
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-700"
              aria-label="API 로그 패널 닫기"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100/60 p-6">
          {logs.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
              <p className="text-sm font-medium">아직 기록된 API 로그가 없습니다.</p>
              <p className="mt-1 text-xs text-slate-400">
                Gemini AI와 통신을 시작하면 이곳에서 요청과 응답을 확인할 수 있습니다.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => renderLogCard(log))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApiLogPanel;
