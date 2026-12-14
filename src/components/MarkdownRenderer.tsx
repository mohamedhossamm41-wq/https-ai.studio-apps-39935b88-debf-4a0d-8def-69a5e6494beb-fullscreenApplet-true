import { Fragment, useMemo } from 'react';
import { parseMarkdown, type InlineNode } from '../utils/markdown';
import { CodeBlock } from './CodeBlock';

interface MarkdownRendererProps {
  content: string;
  dir: 'rtl' | 'ltr';
}

function renderInlineNodes(nodes: InlineNode[], keyPrefix: string) {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case 'text':
        return <Fragment key={key}>{node.value}</Fragment>;
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-white">
            {renderInlineNodes(node.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic text-slate-200">
            {renderInlineNodes(node.children, key)}
          </em>
        );
      case 'code':
        return (
          <code
            key={key}
            dir="ltr"
            className="font-mono-code text-[0.87em] px-1.5 py-0.5 rounded-md bg-white/[0.08] text-indigo-200 border border-white/[0.07] inline-block align-baseline"
          >
            {node.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-300 hover:text-indigo-200 underline underline-offset-4 decoration-indigo-400/50 transition-colors"
          >
            {node.label}
          </a>
        );
    }
  });
}

export function MarkdownRenderer({ content, dir }: MarkdownRendererProps) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);

  return (
    <div dir={dir} className="space-y-3 text-[15px] sm:text-[15.5px] leading-[1.75] text-slate-200 break-words">
      {blocks.map((block, index) => {
        const key = `block-${index}`;
        switch (block.type) {
          case 'heading': {
            if (block.level === 1) {
              return (
                <h2 key={key} className="text-lg sm:text-xl font-semibold text-white pt-2 pb-0.5">
                  {renderInlineNodes(block.children, key)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3 key={key} className="text-base sm:text-[17px] font-semibold text-white pt-2 pb-0.5">
                  {renderInlineNodes(block.children, key)}
                </h3>
              );
            }
            return (
              <h4 key={key} className="text-[15px] sm:text-base font-semibold text-slate-100 pt-1">
                {renderInlineNodes(block.children, key)}
              </h4>
            );
          }

          case 'paragraph':
            return (
              <p key={key} className="m-0">
                {renderInlineNodes(block.children, key)}
              </p>
            );

          case 'code':
            return <CodeBlock key={key} language={block.language} code={block.code} />;

          case 'list':
            if (block.ordered) {
              return (
                <ol key={key} className="list-decimal ps-5 sm:ps-6 space-y-1.5 marker:text-indigo-300">
                  {block.items.map((item, itemIdx) => (
                    <li key={`${key}-${itemIdx}`} className="ps-1">
                      {renderInlineNodes(item, `${key}-${itemIdx}`)}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul key={key} className="list-disc ps-5 sm:ps-6 space-y-1.5 marker:text-indigo-400">
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-${itemIdx}`} className="ps-1">
                    {renderInlineNodes(item, `${key}-${itemIdx}`)}
                  </li>
                ))}
              </ul>
            );

          case 'blockquote':
            return (
              <blockquote
                key={key}
                className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-slate-300"
              >
                {renderInlineNodes(block.children, key)}
              </blockquote>
            );

          case 'hr':
            return <hr key={key} className="border-0 border-t border-white/[0.08] my-4" />;

          case 'table':
            return (
              <div
                key={key}
                className="overflow-x-auto moody-scroll rounded-xl border border-white/[0.08] bg-[#10131B]"
              >
                <table className="w-full text-sm border-collapse">
                  <thead className="bg-[#161B26] border-b border-white/[0.08]">
                    <tr>
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={`${key}-h-${hIdx}`}
                          className="px-3.5 py-2.5 text-start font-semibold text-white whitespace-nowrap"
                        >
                          {renderInlineNodes(header, `${key}-h-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {block.rows.map((row, rIdx) => (
                      <tr key={`${key}-r-${rIdx}`} className="hover:bg-white/[0.02]">
                        {row.map((cell, cIdx) => (
                          <td key={`${key}-r-${rIdx}-c-${cIdx}`} className="px-3.5 py-2.5 text-slate-300">
                            {renderInlineNodes(cell, `${key}-r-${rIdx}-c-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
