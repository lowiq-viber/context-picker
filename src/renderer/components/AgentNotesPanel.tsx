import React from 'react';
import { NotebookPen } from 'lucide-react';
import { useAgentSelectionPreview } from '../hooks/useAgentSelectionPreview';

const AgentNotesPanel: React.FC = () => {
  const { latestNotes } = useAgentSelectionPreview();

  if (!latestNotes.length) {
    return null;
  }

  return (
    <section className="agent-selection-notes">
      <div className="agent-selection-notes__header">
        <NotebookPen size={14} />
        <span>Planner notes</span>
      </div>
      <ul className="agent-selection-notes__list">
        {latestNotes.slice(-8).map((note, index) => (
          <li key={`${index}-${note.slice(0, 16)}`} className="agent-selection-notes__item">
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default AgentNotesPanel;
