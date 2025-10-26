import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FilePlus2, FileMinus2, AlertTriangle } from 'lucide-react';
import { useAgentSelectionPreview } from '../hooks/useAgentSelectionPreview';

const SelectionDiffPreview: React.FC = () => {
  const {
    preview,
    hasPending,
    pendingAdds,
    pendingRemoves,
    previewDiffMap,
    lastUpdatedAt,
    status,
    cycle,
    acceptPreview,
    dismissPreview,
  } = useAgentSelectionPreview();
  const [isExpanded, setIsExpanded] = useState(true);

  const formattedTimestamp = useMemo(() => {
    if (!lastUpdatedAt) {
      return '-';
    }
    try {
      return new Date(lastUpdatedAt).toLocaleTimeString();
    } catch {
      return lastUpdatedAt;
    }
  }, [lastUpdatedAt]);

  if (!preview || (!hasPending && pendingAdds.length === 0 && pendingRemoves.length === 0)) {
    return null;
  }

  const toggle = () => setIsExpanded((prev) => !prev);

  return (
    <section className="agent-selection-card">
      <button type="button" className="agent-selection-card__header" onClick={toggle}>
        <div className="agent-selection-card__title">
          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>임시 선택 변경</span>
        </div>
        <div className="agent-selection-card__counts">
          <span className="agent-selection-card__badge agent-selection-card__badge--add">
            <FilePlus2 size={12} /> {pendingAdds.length}
          </span>
          <span className="agent-selection-card__badge agent-selection-card__badge--remove">
            <FileMinus2 size={12} /> {pendingRemoves.length}
          </span>
          <span className="agent-selection-card__cycle">
            cycle {cycle ?? '-'} · {status === 'finalized' ? '최종 검토' : '진행 중'}
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="agent-selection-card__body">
          <div className="agent-selection-card__meta">
            <AlertTriangle size={12} />
            <span>최종 확정 전까지 선택 목록에는 반영되지 않습니다.</span>
            <span className="agent-selection-card__timestamp">갱신 {formattedTimestamp}</span>
          </div>

          <div className="agent-selection-card__diff">
            <div className="agent-selection-card__column">
              <div className="agent-selection-card__column-title">추가 예정</div>
              {pendingAdds.length === 0 ? (
                <div className="agent-selection-card__empty">없음</div>
              ) : (
                <ul className="agent-selection-card__list">
                  {pendingAdds.map((path) => {
                    const item = previewDiffMap.get(path)?.file;
                    return (
                      <li key={path} className="agent-selection-card__list-item agent-selection-card__list-item--add">
                        <span className="agent-selection-card__path" title={path}>
                          {path}
                        </span>
                        {item && (
                          <span className="agent-selection-card__tokens">{(item.tokens / 1000).toFixed(2)}K</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="agent-selection-card__column">
              <div className="agent-selection-card__column-title">제거 예정</div>
              {pendingRemoves.length === 0 ? (
                <div className="agent-selection-card__empty">없음</div>
              ) : (
                <ul className="agent-selection-card__list">
                  {pendingRemoves.map((path) => {
                    const item = previewDiffMap.get(path)?.file;
                    return (
                      <li key={path} className="agent-selection-card__list-item agent-selection-card__list-item--remove">
                        <span className="agent-selection-card__path" title={path}>
                          {path}
                        </span>
                        {item && (
                          <span className="agent-selection-card__tokens">{(item.tokens / 1000).toFixed(2)}K</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <div className="agent-selection-card__actions">
            <button type="button" onClick={acceptPreview} className="agent-selection-card__action agent-selection-card__action--primary">
              지금 적용
            </button>
            <button type="button" onClick={dismissPreview} className="agent-selection-card__action agent-selection-card__action--secondary">
              제외
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default SelectionDiffPreview;
