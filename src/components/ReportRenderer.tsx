'use client';

import { useEffect, useRef, useState } from 'react';

interface ReportRendererProps {
  content: string;
}

// 动态加载 mermaid CDN
const loadMermaid = () => {
  return new Promise((resolve, reject) => {
    if ((window as any).mermaid) {
      resolve((window as any).mermaid);
      return;
    }
    
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
    script.onload = () => {
      (window as any).mermaid.initialize({
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'loose',
        flowchart: { useMaxWidth: true, htmlLabels: true },
      });
      resolve((window as any).mermaid);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Apple-style colors
const APPLE_BLUE = '#0071E3';
const APPLE_GRAY_100 = '#F5F5F7';
const APPLE_GRAY_200 = '#E8E8ED';
const APPLE_GRAY_400 = '#86868B';
const APPLE_GRAY_600 = '#424245';
const APPLE_GRAY_900 = '#1D1D1F';
const APPLE_GREEN = '#34C759';

export default function ReportRenderer({ content }: ReportRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mermaidLoaded, setMermaidLoaded] = useState(false);

  useEffect(() => {
    loadMermaid()
      .then(() => setMermaidLoaded(true))
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!mermaidLoaded || !containerRef.current) return;

    const renderMermaidCharts = async () => {
      const mermaid = (window as any).mermaid;
      if (!mermaid) return;

      const mermaidBlocks = containerRef.current?.querySelectorAll('.mermaid-code');
      if (!mermaidBlocks) return;
      
      for (let i = 0; i < mermaidBlocks.length; i++) {
        const block = mermaidBlocks[i] as HTMLElement;
        const preElement = block.querySelector('pre');
        const code = preElement?.textContent || '';
        
        if (code.trim()) {
          const hasSubgraph = /subgraph\s/i.test(code);
          
          if (hasSubgraph) {
            const tableDiv = parseMermaidToTable(code);
            block.replaceWith(tableDiv);
            return;
          }
          
          try {
            const id = `mermaid-${Date.now()}-${i}`;
            const { svg } = await mermaid.render(id, code.trim());
            
            const wrapper = document.createElement('div');
            wrapper.className = 'my-6 flex justify-center overflow-x-auto';
            wrapper.style.cssText = `background:${APPLE_GRAY_100};padding:24px;border-radius:12px;`;
            wrapper.innerHTML = svg;
            
            block.replaceWith(wrapper);
          } catch (error) {
            console.error('Mermaid 渲染错误:', error);
            const tableDiv = parseMermaidToTable(code);
            block.replaceWith(tableDiv);
          }
        }
      }
    };

    const parseMermaidToTable = (code: string): HTMLDivElement => {
      const cleanedCode = code
        .split('\n')
        .filter(line => {
          const trimmed = line.trim();
          return trimmed && 
                 !trimmed.startsWith('subgraph') && 
                 trimmed !== 'end' &&
                 !trimmed.startsWith('direction') &&
                 !trimmed.startsWith('%%');
        })
        .join('\n');
      
      const lines = cleanedCode.split('\n').filter(line => line.trim());
      const nodes: { [key: string]: string } = {};
      const edges: { from: string; to: string; label?: string }[] = [];
      
      for (const line of lines) {
        const nodeMatch = line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\[\[?([^\]]+)\]\]?/) || 
                          line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\(([^)]+)\)/);
        if (nodeMatch) nodes[nodeMatch[1]] = nodeMatch[2];
        
        const edgeMatch = line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\s*-->\s*\|?([^|]*)\|?\s*([A-Za-z0-9_\u4e00-\u9fa5]+)/) ||
                          line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\s*--([^>-]+)-->\s*([A-Za-z0-9_\u4e00-\u9fa5]+)/);
        if (edgeMatch) {
          edges.push({ from: edgeMatch[1], to: edgeMatch[3], label: edgeMatch[2]?.trim() });
        }
      }
      
      const wrapper = document.createElement('div');
      wrapper.className = 'my-6';
      
      if (Object.keys(nodes).length > 0 || edges.length > 0) {
        wrapper.innerHTML = `
          <p style="color:${APPLE_GREEN};font-weight:600;margin-bottom:12px;font-size:14px;">股权穿透结构表</p>
          <div style="overflow-x:auto;border-radius:8px;border:1px solid ${APPLE_GRAY_200};">
            <table style="width:100%;border-collapse:collapse;font-size:13px;background:white;">
              <thead>
                <tr style="background:${APPLE_GRAY_100};">
                  <th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">序号</th>
                  <th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">股东/公司</th>
                  <th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">持股关系</th>
                  <th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">被投资方</th>
                </tr>
              </thead>
              <tbody>
                ${edges.length > 0 ? edges.map((edge, idx) => `
                  <tr style="background:${idx % 2 === 0 ? 'white' : APPLE_GRAY_100};">
                    <td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">${idx + 1}</td>
                    <td style="padding:12px 16px;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">${nodes[edge.from] || edge.from}</td>
                    <td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">${edge.label || '持股'}</td>
                    <td style="padding:12px 16px;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">${nodes[edge.to] || edge.to}</td>
                  </tr>
                `).join('') : Object.entries(nodes).map(([key, name], idx) => `
                  <tr style="background:${idx % 2 === 0 ? 'white' : APPLE_GRAY_100};">
                    <td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">${idx + 1}</td>
                    <td style="padding:12px 16px;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">${name}</td>
                    <td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">-</td>
                    <td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">-</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      } else {
        wrapper.innerHTML = `
          <div style="padding:16px;background:${APPLE_GRAY_100};border-radius:12px;margin:16px 0;">
            <p style="color:${APPLE_GREEN};font-weight:600;margin-bottom:8px;font-size:14px;">股权结构图</p>
            <pre style="background:white;padding:12px;border-radius:8px;font-size:12px;overflow-x:auto;">${escapeHtml(code)}</pre>
          </div>
        `;
      }
      
      return wrapper;
    };

    const timer = setTimeout(renderMermaidCharts, 100);
    return () => clearTimeout(timer);
  }, [content, mermaidLoaded]);

  const escapeHtml = (text: string): string => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const stripHtmlTags = (text: string): string => {
    return text.replace(/<[^>]*>/g, '').trim();
  };

  const markdownToHtml = (text: string): string => {
    let html = text;
    const codeBlocks: { placeholder: string; html: string }[] = [];
    
    html = html.replace(
      /```mermaid\n([\s\S]*?)```/g,
      (_, code) => {
        const placeholder = `__MERMAID_BLOCK_${codeBlocks.length}__`;
        codeBlocks.push({
          placeholder,
          html: `<div class="mermaid-code"><pre style="display:none">${escapeHtml(code.trim())}</pre><div style="padding:16px;color:${APPLE_GRAY_400};font-size:13px;">正在加载图表...</div></div>`
        });
        return placeholder;
      }
    );
    
    html = html.replace(
      /```(\w*)\n([\s\S]*?)```/g,
      (_, lang, code) => {
        const placeholder = `__CODE_BLOCK_${codeBlocks.length}__`;
        const isAsciiArt = /[\u2500-\u257F\u23A1-\u23B9]/.test(code) || 
                           code.includes('┌') || code.includes('├') || code.includes('└');
        
        if (isAsciiArt && !lang) {
          codeBlocks.push({ placeholder, html: convertAsciiArtToHtml(code) });
        } else {
          codeBlocks.push({
            placeholder,
            html: `<pre style="background:${APPLE_GRAY_900};color:white;padding:16px;border-radius:8px;overflow-x:auto;margin:16px 0;font-size:13px;"><code>${escapeHtml(code.trim())}</code></pre>`
          });
        }
        return placeholder;
      }
    );
    
    // Headers - Apple style
    html = html.replace(/^# (.*$)/gm, `<h1 style="font-size:22px;font-weight:700;color:${APPLE_GRAY_900};margin:32px 0 16px;padding-bottom:12px;border-bottom:2px solid ${APPLE_BLUE};">$1</h1>`);
    html = html.replace(/^## (.*$)/gm, `<h2 style="font-size:18px;font-weight:600;color:${APPLE_GRAY_900};margin:24px 0 12px;padding-bottom:8px;border-bottom:1px solid ${APPLE_GRAY_200};">$1</h2>`);
    html = html.replace(/^### (.*$)/gm, `<h3 style="font-size:15px;font-weight:600;color:${APPLE_GRAY_600};margin:20px 0 10px;">$1</h3>`);
    html = html.replace(/^#{4,}\s*(.+)$/gm, `<p style="font-weight:600;color:${APPLE_GRAY_900};margin-bottom:8px;">$1</p>`);
    
    // Tree structure
    html = html.replace(/^[│├└┌┐┤┬┴┼─]+.*/gm, (match) => {
      const indent = (match.match(/[│ ]/g) || []).length;
      const text = match.replace(/[│├└┌┐┤┬┴┼─]+/g, '').trim();
      if (text) {
        return `<span style="display:block;margin-left:${indent * 12}px;color:${APPLE_GRAY_400};font-size:13px;">${text}</span>`;
      }
      return '';
    });
    
    // Arrow diagrams to tables
    html = html.replace(/^[^\n]*[←→↑↓↔⟷][^\n]*$/gm, (match) => {
      if (/[←→↑↓↔⟷]/.test(match)) {
        const parts = match.split(/[←→↑↓↔⟷]+/).map(p => p.trim()).filter(p => p && !p.match(/^[【\[\(（]/));
        
        if (parts.length >= 2) {
          const tableRows = parts.map((part, idx) => {
            const linkName = idx === 0 ? '上游' : idx === parts.length - 1 ? '下游' : '中游';
            return `<tr style="background:${idx % 2 === 0 ? 'white' : APPLE_GRAY_100};">
              <td style="padding:12px 16px;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">${linkName}</td>
              <td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">${escapeHtml(part)}</td>
            </tr>`;
          }).join('');
          
          return `</p><div style="margin:16px 0;border-radius:8px;border:1px solid ${APPLE_GRAY_200};overflow:hidden;">
            <p style="color:${APPLE_BLUE};font-weight:600;margin:16px 16px 12px;font-size:14px;">产业链结构</p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
              <thead><tr style="background:${APPLE_GRAY_100};">
                <th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">环节</th>
                <th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};">内容</th>
              </tr></thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div><p>`;
        }
      }
      return match;
    });
    
    // Bold and italic
    html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
    html = html.replace(/\*\*(.*?)\*\*/g, `<strong style="font-weight:600;color:${APPLE_GRAY_900};">$1</strong>`);
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Inline code
    html = html.replace(/`([^`\n]+)`/g, `<code style="background:${APPLE_GRAY_100};color:${APPLE_BLUE};padding:2px 6px;border-radius:4px;font-size:13px;">$1</code>`);
    
    // Tables - Apple style
    html = html.replace(/\n\|(.+)\|\n\|[-:\s|]+\|\n((?:\|.+\|\n?)+)/g, (match, header, body) => {
      const headerCells = header.split('|').filter((c: string) => c.trim());
      const bodyRows = body.trim().split('\n');
      
      let tableHtml = `<div style="margin:16px 0;border-radius:8px;border:1px solid ${APPLE_GRAY_200};overflow:hidden;"><table style="width:100%;border-collapse:collapse;font-size:13px;background:white;">`;
      
      tableHtml += `<thead><tr style="background:${APPLE_GRAY_100};">`;
      headerCells.forEach((cell: string) => {
        const cleanCell = stripHtmlTags(cell.trim());
        tableHtml += `<th style="padding:12px 16px;text-align:left;font-weight:600;color:${APPLE_GRAY_900};border-bottom:1px solid ${APPLE_GRAY_200};text-transform:uppercase;font-size:12px;letter-spacing:0.5px;">${escapeHtml(cleanCell)}</th>`;
      });
      tableHtml += '</tr></thead>';
      
      tableHtml += '<tbody>';
      bodyRows.forEach((row: string, index: number) => {
        const cells = row.split('|').filter((c: string) => c.trim());
        tableHtml += `<tr style="background:${index % 2 === 0 ? 'white' : APPLE_GRAY_100};">`;
        cells.forEach((cell: string) => {
          const cleanCell = stripHtmlTags(cell.trim());
          tableHtml += `<td style="padding:12px 16px;color:${APPLE_GRAY_600};border-bottom:1px solid ${APPLE_GRAY_200};">${escapeHtml(cleanCell)}</td>`;
        });
        tableHtml += '</tr>';
      });
      tableHtml += '</tbody></table></div>';
      
      return tableHtml;
    });
    
    // Lists
    html = html.replace(/^- (.*$)/gm, `<li style="color:${APPLE_GRAY_600};margin:4px 0;">$1</li>`);
    html = html.replace(/(<li.*<\/li>\n?)+/g, `<ul style="list-style:disc;margin:12px 0 12px 20px;color:${APPLE_GRAY_600};">$&</ul>`);
    html = html.replace(/^\d+\. (.*$)/gm, `<li style="color:${APPLE_GRAY_600};margin:4px 0;">$1</li>`);
    
    // Blockquote
    html = html.replace(/^> (.*$)/gm, `<blockquote style="border-left:3px solid ${APPLE_BLUE};margin:16px 0;padding:12px 16px;background:${APPLE_GRAY_100};color:${APPLE_GRAY_600};border-radius:0 8px 8px 0;">$1</blockquote>`);
    
    // Horizontal rule
    html = html.replace(/^---$/gm, `<hr style="margin:24px 0;border:none;border-top:1px solid ${APPLE_GRAY_200};" />`);
    
    // Paragraphs
    html = html.replace(/^(?!<[a-z]|$)(.+)$/gm, `<p style="margin-bottom:12px;line-height:1.6;color:${APPLE_GRAY_600};">$1</p>`);
    
    // Restore code blocks
    codeBlocks.forEach(({ placeholder, html: blockHtml }) => {
      html = html.replace(placeholder, blockHtml);
    });
    
    return html;
  };

  const convertAsciiArtToHtml = (code: string): string => {
    const lines = code.split('\n').filter(line => line.trim());
    let html = `<div style="padding:16px;background:${APPLE_GRAY_100};border-radius:8px;margin:16px 0;overflow-x:auto;">`;
    html += `<p style="color:${APPLE_BLUE};font-weight:600;margin-bottom:12px;font-size:14px;">可视化图表</p>`;
    html += `<div style="font-family:monospace;font-size:12px;line-height:1.5;color:${APPLE_GRAY_600};white-space:pre;">${escapeHtml(code)}</div>`;
    html += '</div>';
    return html;
  };

  const processedContent = markdownToHtml(content);

  return (
    <div 
      ref={containerRef}
      className="prose prose-sm max-w-none"
      style={{ 
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif',
        lineHeight: 1.6,
        color: APPLE_GRAY_600
      }}
      dangerouslySetInnerHTML={{ __html: processedContent }}
    />
  );
}
