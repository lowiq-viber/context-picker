import React, { useState } from 'react';
import { Send } from 'lucide-react';
import type { ChatMessage, AgentResponse } from '@shared/types';
import {
  useChatStore,
  useFilterStore,
  useProjectStore,
  useFileTreeStore,
  useSelectionStore,
  useUIStore,
} from '../stores';
import { aiService } from '../services/AIService';

interface ChatInputProps {
  onAnalysisApproval: (approval: any, suggestedAdds: string[], suggestedRemoves: string[]) => void;
}

const ChatInput: React.FC<ChatInputProps> = ({ onAnalysisApproval }) => {
  const {
    chatMessages,
    setMessages: setChatMessages,
    isSending,
    setIsSending,
    chatApiModel,
    systemPrompt,
    plannerPrompt,
    finalPrompt,
  } = useChatStore();

  const selectedFiles = useSelectionStore(s => s.selectedFiles);
  const fileFilters = useFilterStore(s => s.fileFilters);
  const projectPath = useProjectStore(s => s.projectPath);
  const filesMap = useFileTreeStore(s => s.files);
  const clearAgentLogs = useUIStore(s => s.clearAgentLogs);

  const [chatInput, setChatInput] = useState('');

  const allFiles = React.useMemo(() => Array.from(filesMap.values()), [filesMap]);

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isSending) return;

    const userMessage: ChatMessage = { role: 'user', content: chatInput };
    setChatMessages((prev) => [...prev, userMessage]);

    const currentInput = chatInput;
    setChatInput('');
    clearAgentLogs();
    setIsSending(true);

    try {
      const response: AgentResponse = await aiService.processChat({
        message: currentInput,
        allFiles,
        selectedFiles,
        fileFilters,
        conversationHistory: chatMessages,
        model: chatApiModel,
        projectPath,
        systemPrompt,
        plannerPrompt,
        finalPrompt,
      });

      if (response.status === 'awaiting_user_approval') {
        if (response.messages && response.messages.length > 0) {
          setChatMessages((prev) => [...prev, ...response.messages]);
        }

        if (response.pendingFileAnalysisApproval) {
          const summary = response.pendingFileAnalysisApproval.summaryMessage?.trim();
          if (summary) {
            setChatMessages((prev) => [...prev, { role: 'tool', content: summary }]);
          }

          onAnalysisApproval(
            response.pendingFileAnalysisApproval,
            response.filesToAdd ?? [],
            response.filesToRemove ?? []
          );
        } else {
          console.warn('파일 분석 승인 데이터가 응답에 포함되지 않았습니다.');
        }
      } else if (response.messages && response.messages.length > 0) {
        setChatMessages((prev) => [...prev, ...response.messages]);
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: '죄송합니다, AI와 통신 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      };
      setChatMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <div className="flex-1">
          <textarea
            placeholder="Ask AI anything... (Shift+Enter for new line)"
            className="w-full px-4 py-3 border-2 border-black resize-none focus:outline-none text-sm font-mono bg-retro-white text-black placeholder:text-retro-mid focus:bg-white focus:border-retro-darker transition-all"
            style={{ boxShadow: '3px 3px 0 0 #000000' }}
            rows={3}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
          />
        </div>
        <button
          onClick={handleSendMessage}
          disabled={isSending || !chatInput.trim()}
          className="px-5 bg-retro-black border-2 border-black text-white hover:bg-retro-darker hover:translate-x-0.5 hover:translate-y-0.5 flex items-center justify-center transition-all disabled:bg-retro-mid disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 font-mono font-bold"
          style={{ boxShadow: '3px 3px 0 0 #000000' }}
          title="Send message (Enter)"
        >
          <Send size={20} />
        </button>
      </div>
      <div className="flex items-center justify-between text-[10px] font-mono">
        <span className="uppercase tracking-wide text-retro-mid font-bold">AI-Powered Analysis</span>
        <span className="text-retro-mid font-bold">{chatInput.length} chars</span>
      </div>
    </div>
  );
};

export default ChatInput;
