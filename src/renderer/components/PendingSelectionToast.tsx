import React from 'react';
import { Clock, FilePlus2, FileMinus2 } from 'lucide-react';
import { useAgentSelectionPreview } from '../hooks/useAgentSelectionPreview';

const PendingSelectionToast: React.FC = () => {
  const {
    hasPending,
    pendingAdds,
    pendingRemoves,
    cycle,
    status,
    acceptPreview,
    dismissPreview,
  } = useAgentSelectionPreview();

  if (!hasPending) {
    return null;
  }

  const addCount = pendingAdds.length;
  const removeCount = pendingRemoves.length;
  const statusLabel = status === 'finalized' ? '최종 검토 중' : '검토 중';

  return (
    <div className="agent-selection-toast">
      <div className="agent-selection-toast__meta">
        <Clock size={14} />
        <span>
          cycle {cycle ?? '-'} · {statusLabel}
        </span>
      </div>
      <div className="agent-selection-toast__counts">
        <span className="agent-selection-toast__count agent-selection-toast__count--add">
          <FilePlus2 size={12} />
          +{addCount}
        </span>
        <span className="agent-selection-toast__count agent-selection-toast__count--remove">
          <FileMinus2 size={12} />
          -{removeCount}
        </span>
      </div>
      <div className="agent-selection-toast__actions">
        <button type="button" onClick={acceptPreview}>
          지금 적용
        </button>
        <button type="button" onClick={dismissPreview}>
          제외
        </button>
      </div>
    </div>
  );
};

export default PendingSelectionToast;
