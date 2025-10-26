import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Highlight, themes } from 'prism-react-renderer';
import { Copy, Check, FileCode } from 'lucide-react';
import mermaid from 'mermaid';

// Mermaid 초기화
mermaid.initialize({
  startOnLoad: true,
  theme: 'dark',
  securityLevel: 'loose',
  fontFamily: 'IBM Plex Mono, monospace',
});

interface CodeBlockProps {
  language: string;
  value: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 group relative">
      <div className="flex items-center justify-between mb-1 px-2">
        <div className="flex items-center gap-2">
          <FileCode size={12} className="text-retro-lighter" />
          <span className="text-[10px] font-mono font-bold uppercase text-retro-lighter tracking-wide">
            {language || 'code'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 bg-retro-darker border border-black hover:bg-retro-mid text-retro-white text-[10px] font-mono font-bold uppercase flex items-center gap-1"
          style={{ boxShadow: '1px 1px 0 0 #000000' }}
        >
          {copied ? (
            <>
              <Check size={10} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={10} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="border-2 border-black overflow-hidden" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
        <Highlight theme={themes.vsDark} code={value} language={language || 'text'}>
          {({ className, style, tokens, getLineProps, getTokenProps }) => (
            <pre
              className={`${className} p-3 overflow-x-auto font-mono text-[11px] leading-relaxed m-0`}
              style={{ ...style, background: '#1e1e1e', margin: 0 }}
            >
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  <span className="inline-block w-8 select-none text-retro-mid text-right mr-3">
                    {i + 1}
                  </span>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
};

interface MermaidDiagramProps {
  chart: string;
}

const MermaidDiagram: React.FC<MermaidDiagramProps> = ({ chart }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const renderDiagram = async () => {
      try {
        const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
        const { svg } = await mermaid.render(id, chart);
        setSvg(svg);
        setError('');
      } catch (err) {
        setError('Failed to render diagram');
        console.error('Mermaid rendering error:', err);
      }
    };

    renderDiagram();
  }, [chart]);

  if (error) {
    return (
      <div className="my-3 p-3 border-2 border-black bg-retro-mid text-white font-mono text-xs" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
        {error}
      </div>
    );
  }

  return (
    <div
      className="my-3 p-4 border-2 border-black bg-white overflow-x-auto flex justify-center"
      style={{ boxShadow: '2px 2px 0 0 #000000' }}
      ref={ref}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

interface MarkdownMessageProps {
  content: string;
}

const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content }) => {
  return (
    <div className="text-xs leading-relaxed markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            const value = String(children).replace(/\n$/, '');

            // Mermaid 다이어그램 감지
            if (language === 'mermaid') {
              return <MermaidDiagram chart={value} />;
            }

            // 코드 블록
            if (!inline && language) {
              return <CodeBlock language={language} value={value} />;
            }

            // 인라인 코드
            return (
              <code
                className="bg-retro-darker text-retro-white px-1.5 py-0.5 rounded-sm font-mono text-[11px] border border-black"
                {...props}
              >
                {children}
              </code>
            );
          },
          p({ children }) {
            return <p className="mb-3 last:mb-0 font-mono leading-relaxed">{children}</p>;
          },
          h1({ children }) {
            return (
              <h1 className="text-lg font-bold mb-3 mt-4 first:mt-0 font-mono border-b-2 border-black pb-2">
                {children}
              </h1>
            );
          },
          h2({ children }) {
            return (
              <h2 className="text-base font-bold mb-3 mt-4 first:mt-0 font-mono border-b border-black pb-1">
                {children}
              </h2>
            );
          },
          h3({ children }) {
            return <h3 className="text-sm font-bold mb-2 mt-3 first:mt-0 font-mono">{children}</h3>;
          },
          h4({ children }) {
            return <h4 className="text-xs font-bold mb-2 mt-3 first:mt-0 font-mono">{children}</h4>;
          },
          ul({ children }) {
            return <ul className="list-none ml-4 mb-3 space-y-1.5 font-mono">{children}</ul>;
          },
          ol({ children }) {
            return <ol className="list-decimal ml-6 mb-3 space-y-1.5 font-mono">{children}</ol>;
          },
          li({ children }) {
            return <li className="leading-relaxed">{children}</li>;
          },
          blockquote({ children }) {
            return (
              <blockquote className="border-l-4 border-black bg-retro-lighter pl-4 py-2 my-3 font-mono italic">
                {children}
              </blockquote>
            );
          },
          strong({ children }) {
            return <strong className="font-bold text-black">{children}</strong>;
          },
          em({ children }) {
            return <em className="italic text-retro-dark">{children}</em>;
          },
          a({ href, children }) {
            return (
              <a
                href={href}
                className="text-retro-black underline hover:text-retro-mid transition-colors font-medium"
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            );
          },
          table({ children }) {
            return (
              <div className="overflow-x-auto my-3">
                <table className="border-2 border-black w-full font-mono text-xs" style={{ boxShadow: '2px 2px 0 0 #000000' }}>
                  {children}
                </table>
              </div>
            );
          },
          thead({ children }) {
            return <thead className="bg-retro-darker text-white">{children}</thead>;
          },
          tbody({ children }) {
            return <tbody className="bg-white">{children}</tbody>;
          },
          tr({ children }) {
            return <tr className="border-b border-black">{children}</tr>;
          },
          th({ children }) {
            return <th className="border border-black px-3 py-2 text-left font-bold">{children}</th>;
          },
          td({ children }) {
            return <td className="border border-black px-3 py-2">{children}</td>;
          },
          hr() {
            return <hr className="my-4 border-t-2 border-black" />;
          },
          img({ src, alt }) {
            return (
              <div className="my-3">
                <img
                  src={src}
                  alt={alt}
                  className="max-w-full h-auto border-2 border-black"
                  style={{ boxShadow: '2px 2px 0 0 #000000' }}
                />
                {alt && (
                  <p className="mt-1 text-[10px] text-retro-mid font-mono italic text-center">
                    {alt}
                  </p>
                )}
              </div>
            );
          },
          del({ children }) {
            return <del className="line-through text-retro-mid">{children}</del>;
          },
          input({ type, checked }) {
            if (type === 'checkbox') {
              return (
                <input
                  type="checkbox"
                  checked={checked}
                  disabled
                  className="mr-2 border-2 border-black"
                />
              );
            }
            return null;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownMessage;
