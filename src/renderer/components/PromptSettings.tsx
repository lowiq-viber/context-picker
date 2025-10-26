import React, { useState, useEffect } from 'react';
import { useChatStore } from '../stores';
import { APP_CONFIG } from '@shared/constants/app';

const PromptSettings: React.FC = () => {
  const {
    systemPrompt,
    plannerPrompt,
    finalPrompt,
    setSystemPrompt,
    setPlannerPrompt,
    setFinalPrompt,
  } = useChatStore();

  const [isSystemPromptExpanded, setIsSystemPromptExpanded] = useState(false);
  const [localSystemPrompt, setLocalSystemPrompt] = useState(systemPrompt);
  const [isAdvancedPromptsExpanded, setIsAdvancedPromptsExpanded] = useState(false);
  const [localPlannerPrompt, setLocalPlannerPrompt] = useState(plannerPrompt);
  const [localFinalPrompt, setLocalFinalPrompt] = useState(finalPrompt);

  useEffect(() => {
    setLocalSystemPrompt(systemPrompt);
  }, [systemPrompt]);

  useEffect(() => {
    setLocalPlannerPrompt(plannerPrompt);
  }, [plannerPrompt]);

  useEffect(() => {
    setLocalFinalPrompt(finalPrompt);
  }, [finalPrompt]);

  const handleSaveSystemPrompt = () => {
    setSystemPrompt(localSystemPrompt);
  };

  const handleSaveAdvancedPrompts = () => {
    setPlannerPrompt(localPlannerPrompt);
    setFinalPrompt(localFinalPrompt);
  };

  const handleResetToDefaults = () => {
    setLocalPlannerPrompt(APP_CONFIG.AI.PROMPTS.DEFAULT_PLANNER);
    setLocalFinalPrompt('');
  };

  const anyExpanded = isSystemPromptExpanded || isAdvancedPromptsExpanded;

  return (
    <div className="bg-retro-lightest shrink-0">
      <div className="px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold uppercase text-black tracking-wide">Prompts</span>
          {anyExpanded && (
            <div className="w-1.5 h-1.5 bg-retro-black rounded-full animate-pulse"></div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSystemPromptExpanded(!isSystemPromptExpanded)}
            className={`px-3 py-1.5 border-2 border-black text-[10px] font-mono font-bold uppercase transition-all ${
              isSystemPromptExpanded ? 'bg-retro-black text-white' : 'bg-retro-white text-black hover:bg-retro-lighter'
            }`}
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
          >
            System
          </button>
          <button
            onClick={() => setIsAdvancedPromptsExpanded(!isAdvancedPromptsExpanded)}
            className={`px-3 py-1.5 border-2 border-black text-[10px] font-mono font-bold uppercase transition-all ${
              isAdvancedPromptsExpanded ? 'bg-retro-black text-white' : 'bg-retro-white text-black hover:bg-retro-lighter'
            }`}
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
          >
            Advanced
          </button>
        </div>
      </div>

      {isSystemPromptExpanded && (
        <div className="px-5 pb-4 pt-3 space-y-3 bg-retro-darker border-t border-black animate-fade-in">
          <textarea
            value={localSystemPrompt}
            onChange={(e) => setLocalSystemPrompt(e.target.value)}
            placeholder="Define AI role and behavior..."
            className="w-full px-3 py-2 border-2 border-black resize-none focus:outline-none text-xs font-mono bg-retro-white text-black placeholder:text-retro-mid focus:border-retro-mid"
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
            rows={4}
          />
          <button
            onClick={handleSaveSystemPrompt}
            className="px-4 py-2 bg-retro-white border-2 border-black text-black text-xs font-mono font-bold uppercase hover:bg-white hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
            style={{ boxShadow: '2px 2px 0 0 #000000' }}
          >
            Save
          </button>
        </div>
      )}

      {isAdvancedPromptsExpanded && (
        <div className="px-5 pb-4 pt-3 space-y-3 bg-retro-darker border-t border-black animate-fade-in">
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold uppercase text-retro-lighter tracking-wide">
              Planner
            </label>
            <textarea
              value={localPlannerPrompt}
              onChange={(e) => setLocalPlannerPrompt(e.target.value)}
              placeholder="File analysis planning..."
              className="w-full px-3 py-2 border-2 border-black resize-none focus:outline-none text-xs font-mono bg-retro-white text-black placeholder:text-retro-mid focus:border-retro-mid"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
              rows={4}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-mono font-bold uppercase text-retro-lighter tracking-wide">
              Final
            </label>
            <textarea
              value={localFinalPrompt}
              onChange={(e) => setLocalFinalPrompt(e.target.value)}
              placeholder="Final selection..."
              className="w-full px-3 py-2 border-2 border-black resize-none focus:outline-none text-xs font-mono bg-retro-white text-black placeholder:text-retro-mid focus:border-retro-mid"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
              rows={4}
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleResetToDefaults}
              className="px-4 py-2 bg-retro-mid border-2 border-black text-white text-xs font-mono font-bold uppercase hover:bg-retro-mid-dark hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
            >
              Reset
            </button>
            <button
              onClick={handleSaveAdvancedPrompts}
              className="px-4 py-2 bg-retro-white border-2 border-black text-black text-xs font-mono font-bold uppercase hover:bg-white hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
              style={{ boxShadow: '2px 2px 0 0 #000000' }}
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PromptSettings;
