import React, { useState } from 'react';
import { Plus, Info } from 'lucide-react';
import { useUIStore } from '../stores';

interface TemplateCreateTabProps {
  onTemplatesChange: () => void;
}

/**
 * TemplateCreateTab - Create new templates
 * Provides form for entering template name, description, and prompt
 */
const TemplateCreateTab: React.FC<TemplateCreateTabProps> = ({ onTemplatesChange }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [prompt, setPrompt] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { showAlert } = useUIStore.getState();

    // Validation
    if (!name.trim()) {
      showAlert('템플릿 이름을 입력하세요.');
      return;
    }

    if (!description.trim()) {
      showAlert('템플릿 설명을 입력하세요.');
      return;
    }

    if (!prompt.trim()) {
      showAlert('프롬프트 내용을 입력하세요.');
      return;
    }

    try {
      setIsCreating(true);

      const newTemplate = await window.electronAPI.templates.create({
        name: name.trim(),
        description: description.trim(),
        prompt: prompt.trim(),
      });

      console.log('Template created:', newTemplate);

      // Reset form
      setName('');
      setDescription('');
      setPrompt('');

      // Show success message
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);

      // Notify parent to refresh templates
      onTemplatesChange();
    } catch (error) {
      console.error('Failed to create template:', error);
      showAlert('템플릿 생성 중 오류가 발생했습니다.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Info Box */}
      <div className="mb-6 p-4 bg-retro-black border-3 border-black"
           style={{ boxShadow: '4px 4px 0 0 #000000' }}>
        <div className="flex items-start gap-3">
          <Info size={24} className="text-white flex-shrink-0 mt-0.5" />
          <div className="text-xs text-white">
            <p className="font-bold uppercase mb-3 tracking-widest text-sm">템플릿 변수 사용법</p>
            <div className="space-y-2 bg-retro-darker p-3 border-2 border-retro-mid">
              <div className="flex items-center gap-2">
                <span className="text-white">▸</span>
                <code className="bg-retro-black text-white px-2 py-1 border border-white font-mono text-xs">{'{filePath}'}</code>
                <span className="text-retro-lighter">→ 파일 경로</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white">▸</span>
                <code className="bg-retro-black text-white px-2 py-1 border border-white font-mono text-xs">{'{fileContent}'}</code>
                <span className="text-retro-lighter">→ 파일 내용</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {showSuccess && (
        <div className="mb-6 p-4 bg-white border-3 border-black text-center"
             style={{ boxShadow: '4px 4px 0 0 #000000' }}>
          <div className="flex items-center justify-center gap-3">
            <div className="text-2xl">✓</div>
            <p className="font-bold uppercase text-black text-sm tracking-wider">
              템플릿이 성공적으로 생성되었습니다!
            </p>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white border-3 border-black p-6 space-y-6"
            style={{ boxShadow: '5px 5px 0 0 #000000' }}>

        {/* Template Name */}
        <div>
          <div className="bg-retro-darker border-b-2 border-black p-2 mb-3">
            <label htmlFor="template-name" className="text-xs font-bold uppercase text-white tracking-widest">
              ▸ 템플릿 이름 <span className="text-retro-lighter">*</span>
            </label>
          </div>
          <input
            id="template-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: Python 함수 분석"
            className="w-full px-4 py-3 border-2 border-black text-sm font-mono bg-white text-black placeholder:text-retro-mid focus:outline-none focus:border-retro-darker disabled:bg-retro-lighter disabled:text-retro-mid"
            disabled={isCreating}
          />
        </div>

        {/* Description */}
        <div>
          <div className="bg-retro-darker border-b-2 border-black p-2 mb-3">
            <label htmlFor="template-description" className="text-xs font-bold uppercase text-white tracking-widest">
              ▸ 설명 <span className="text-retro-lighter">*</span>
            </label>
          </div>
          <input
            id="template-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="예: Python 함수의 역할과 파라미터를 분석합니다"
            className="w-full px-4 py-3 border-2 border-black text-sm font-mono bg-white text-black placeholder:text-retro-mid focus:outline-none focus:border-retro-darker disabled:bg-retro-lighter disabled:text-retro-mid"
            disabled={isCreating}
          />
        </div>

        {/* Prompt Content */}
        <div>
          <div className="bg-retro-darker border-b-2 border-black p-2 mb-3">
            <label htmlFor="template-prompt" className="text-xs font-bold uppercase text-white tracking-widest">
              ▸ 프롬프트 내용 <span className="text-retro-lighter">*</span>
            </label>
          </div>
          <textarea
            id="template-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={`예:\n다음 Python 함수({filePath})의 역할과 주요 파라미터를 간결하게 설명해줘.\n\n---\n\n{fileContent}`}
            rows={14}
            className="w-full px-4 py-3 border-2 border-black text-xs font-mono bg-white text-black placeholder:text-retro-mid focus:outline-none focus:border-retro-darker disabled:bg-retro-lighter disabled:text-retro-mid leading-relaxed"
            disabled={isCreating}
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isCreating}
          className="w-full py-4 bg-retro-black border-3 border-black text-white font-mono font-bold uppercase text-sm hover:bg-retro-darker transition-all disabled:bg-retro-mid disabled:text-retro-lighter flex items-center justify-center gap-2"
          style={{ boxShadow: '4px 4px 0 0 #000000' }}
        >
          {isCreating ? (
            <>
              <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent" />
              생성 중...
            </>
          ) : (
            <>
              <Plus size={20} />
              템플릿 생성
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default TemplateCreateTab;
