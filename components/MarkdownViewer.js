'use client';

import React from 'react';

/**
 * Lightweight markdown renderer for AI answers.
 * Accurately renders headings, bold, bullet points, numbered lists, code blocks, and blockquotes.
 */
export default function MarkdownViewer({ content }) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let inCodeBlock = false;
  let codeBuffer = [];
  let codeLanguage = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code block open/close
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <div key={`code-${i}`} className="my-3 rounded-xl bg-slate-900 text-sky-100 p-4 font-mono text-xs overflow-x-auto shadow-inner border border-slate-800">
            {codeLanguage && (
              <div className="text-[10px] uppercase font-bold text-sky-400 mb-2 border-b border-slate-800 pb-1">
                {codeLanguage}
              </div>
            )}
            <pre className="leading-relaxed whitespace-pre">{codeBuffer.join('\n')}</pre>
          </div>
        );
        codeBuffer = [];
        inCodeBlock = false;
        codeLanguage = '';
      } else {
        inCodeBlock = true;
        codeLanguage = line.trim().replace(/^```/, '');
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      elements.push(
        <h4 key={i} className="text-sm font-bold text-slate-800 mt-4 mb-1.5 flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mr-2 inline-block"></span>
          {renderFormattedInline(line.replace('### ', ''))}
        </h4>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h3 key={i} className="text-base font-bold text-brand-900 mt-5 mb-2 pb-1 border-b border-sky-100">
          {renderFormattedInline(line.replace('## ', ''))}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h2 key={i} className="text-lg font-extrabold text-brand-950 mt-5 mb-2">
          {renderFormattedInline(line.replace('# ', ''))}
        </h2>
      );
    } else if (line.startsWith('> ')) {
      // Blockquote
      elements.push(
        <div key={i} className="border-l-4 border-brand-400 pl-3.5 py-1 my-2 bg-sky-50/60 rounded-r-lg text-slate-700 italic text-sm">
          {renderFormattedInline(line.replace('> ', ''))}
        </div>
      );
    } else if (/^\s*[\-\*\•]\s+/.test(line)) {
      // Bullet list item
      const bulletText = line.replace(/^\s*[\-\*\•]\s+/, '');
      elements.push(
        <li key={i} className="ml-5 list-disc text-sm text-slate-700 leading-relaxed my-1 marker:text-brand-500">
          {renderFormattedInline(bulletText)}
        </li>
      );
    } else if (/^\s*\d+[\.\)]\s+/.test(line)) {
      // Numbered list item
      const itemText = line.replace(/^\s*\d+[\.\)]\s+/, '');
      elements.push(
        <li key={i} className="ml-5 list-decimal text-sm text-slate-700 leading-relaxed my-1 marker:font-bold marker:text-brand-600">
          {renderFormattedInline(itemText)}
        </li>
      );
    } else if (line.trim().length === 0) {
      // Spacer
      elements.push(<div key={i} className="h-2" />);
    } else {
      // Regular paragraph
      elements.push(
        <p key={i} className="text-sm text-slate-700 leading-relaxed my-1.5">
          {renderFormattedInline(line)}
        </p>
      );
    }
  }

  return <div className="space-y-0.5">{elements}</div>;
}

/**
 * Parses bold (**text**), italics (*text*), and inline code (`code`)
 */
function renderFormattedInline(text) {
  if (!text) return '';

  // Tokenize string for bold, code, and plain text
  const parts = [];
  const regex = /(\*\*.*?\*\*|\`.*?\`|\*.*?\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={match.index} className="bg-sky-50 text-brand-700 border border-sky-200/80 px-1.5 py-0.5 rounded text-xs font-mono">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length === 0 ? text : parts;
}
