import React, { useMemo } from 'react';
import { useUIStore } from '../stores';

const AgentStatusbar: React.FC = () => {
  const agentStatus = useUIStore(s => s.agentStatus);
  const agentStatusDetail = useUIStore(s => s.agentStatusDetail);
  const agentCycle = useUIStore(s => s.agentCycle);
  const agentTool = useUIStore(s => s.agentTool);

  const agentStatusMeta = useMemo(() => {
    switch (agentStatus) {
      case 'thinking':
        return { label: 'Thinking', color: 'bg-retro-lighter text-black' };
      case 'acting':
        return { label: 'Acting', color: 'bg-retro-white text-black' };
      case 'waiting_for_user':
        return { label: 'Waiting', color: 'bg-retro-lightest text-black' };
      case 'reporting':
        return { label: 'Reporting', color: 'bg-retro-light text-black' };
      case 'completed':
        return { label: 'Done', color: 'bg-retro-white text-black' };
      case 'error':
        return { label: 'Error', color: 'bg-retro-mid text-white' };
      default:
        return { label: 'Idle', color: 'bg-retro-lighter text-black' };
    }
  }, [agentStatus]);

  if (agentStatus === 'idle' && !agentStatusDetail) {
    return null;
  }

  return (
    <div className="border-b-2 border-black bg-retro-darker shrink-0 animate-fade-in">
      <div className="px-5 py-2.5 flex items-center gap-3">
        <div className={`px-3 py-1.5 border-2 border-black font-bold uppercase text-xs tracking-wide ${agentStatusMeta.color}`}
             style={{ boxShadow: '2px 2px 0 0 #000000' }}>
          {agentStatusMeta.label}
        </div>
        {(agentCycle || agentTool) && (
          <>
            <div className="h-4 w-px bg-retro-mid"></div>
            <span className="text-retro-lighter font-bold text-xs font-mono uppercase tracking-wider">
              {agentCycle ? `C${agentCycle}` : ''}{agentTool ? ` · T${agentTool}` : ''}
            </span>
          </>
        )}
        {agentStatusDetail && (
          <>
            <div className="h-4 w-px bg-retro-mid"></div>
            <span className="text-retro-lighter text-xs font-mono truncate flex-1">
              {agentStatusDetail}
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export default AgentStatusbar;
