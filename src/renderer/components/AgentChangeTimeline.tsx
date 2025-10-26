import React from 'react';
import { CircleDot, MinusCircle, PlusCircle } from 'lucide-react';
import { useAgentSelectionPreview } from '../hooks/useAgentSelectionPreview';

const AgentChangeTimeline: React.FC = () => {
  const { latestHistory } = useAgentSelectionPreview();

  if (!latestHistory.length) {
    return null;
  }

  const recentHistory = latestHistory.slice(-12).reverse();

  return (
    <section className="agent-selection-timeline">
      <div className="agent-selection-timeline__header">
        <CircleDot size={14} />
        <span>선택 변화 타임라인</span>
      </div>
      <ul className="agent-selection-timeline__list">
        {recentHistory.map((entry, index) => {
          const Icon = entry.action === 'add' ? PlusCircle : MinusCircle;
          const actionClass =
            entry.action === 'add'
              ? 'agent-selection-timeline__item--add'
              : 'agent-selection-timeline__item--remove';
          return (
            <li key={`${entry.file}-${entry.cycle}-${index}`} className={`agent-selection-timeline__item ${actionClass}`}>
              <div className="agent-selection-timeline__icon">
                <Icon size={12} />
              </div>
              <div className="agent-selection-timeline__content">
                <div className="agent-selection-timeline__row">
                  <span className="agent-selection-timeline__action">
                    {entry.action === 'add' ? '추가' : '제거'}
                  </span>
                  <span className="agent-selection-timeline__cycle">cycle {entry.cycle}</span>
                  <span className="agent-selection-timeline__source">{entry.source}</span>
                </div>
                <div className="agent-selection-timeline__path" title={entry.file}>
                  {entry.file}
                </div>
                {entry.reason && (
                  <div className="agent-selection-timeline__reason" title={entry.reason}>
                    {entry.reason}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default AgentChangeTimeline;
