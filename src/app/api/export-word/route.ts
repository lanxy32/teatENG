import { NextRequest, NextResponse } from 'next/server';

// HTML 转义函数
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// 解析 Mermaid 图表并转换为可视化表格
function parseMermaidToTable(code: string): string {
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
    const nodeMatch = line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\[\[?([^\]]+)\]\]?/) || line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\(([^)]+)\)/);
    if (nodeMatch) {
      nodes[nodeMatch[1]] = nodeMatch[2];
    }
    
    const edgeMatch = line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\s*-->\s*\|?([^|]*)\|?\s*([A-Za-z0-9_\u4e00-\u9fa5]+)/) ||
                      line.match(/([A-Za-z0-9_\u4e00-\u9fa5]+)\s*--([^>-]+)-->\s*([A-Za-z0-9_\u4e00-\u9fa5]+)/);
    if (edgeMatch) {
      edges.push({
        from: edgeMatch[1],
        to: edgeMatch[3],
        label: edgeMatch[2] ? edgeMatch[2].trim() : undefined
      });
    }
  }
  
  if (Object.keys(nodes).length > 0) {
    let tableHtml = '<div style="margin:16pt 0;">';
    tableHtml += '<p style="font-weight:bold;color:#2E7D32;margin-bottom:8pt;">股权穿透结构表</p>';
    tableHtml += '<table style="width:100%;border-collapse:collapse;font-size:11pt;">';
    tableHtml += '<tr style="background:#2563eb;"><th style="border:1px solid #1d4ed8;padding:8pt;color:white;">序号</th><th style="border:1px solid #1d4ed8;padding:8pt;color:white;">股东/子公司</th><th style="border:1px solid #1d4ed8;padding:8pt;color:white;">持股/投资关系</th><th style="border:1px solid #1d4ed8;padding:8pt;color:white;">关联方</th></tr>';
    
    let index = 1;
    for (const edge of edges) {
      const fromNode = nodes[edge.from] || edge.from;
      const toNode = nodes[edge.to] || edge.to;
      const bgColor = index % 2 === 0 ? '#f8fafc' : '#ffffff';
      tableHtml += `<tr style="background:${bgColor};">`;
      tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;text-align:center;">${index}</td>`;
      tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;">${escapeHtml(fromNode)}</td>`;
      tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;text-align:center;">${edge.label ? escapeHtml(edge.label) : '持股/控股'}</td>`;
      tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;">${escapeHtml(toNode)}</td>`;
      tableHtml += '</tr>';
      index++;
    }
    
    if (edges.length === 0) {
      for (const [key, name] of Object.entries(nodes)) {
        const bgColor = index % 2 === 0 ? '#f8fafc' : '#ffffff';
        tableHtml += `<tr style="background:${bgColor};">`;
        tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;text-align:center;">${index}</td>`;
        tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;">${escapeHtml(name)}</td>`;
        tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;text-align:center;">-</td>`;
        tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;">-</td>`;
        tableHtml += '</tr>';
        index++;
      }
    }
    
    tableHtml += '</table></div>';
    return tableHtml;
  }
  
  return `<div style="background:#f8f9fa;padding:16pt;margin:16pt 0;border-radius:8pt;border-left:4px solid #4CAF50;">
    <p style="margin:0 0 8pt 0;font-weight:bold;color:#2E7D32;">股权结构图（原始代码）</p>
    <pre style="background:#fff;padding:12pt;border-radius:4pt;overflow-x:auto;font-size:10pt;margin:0;font-family:Consolas,Monaco,monospace;">${escapeHtml(code.trim())}</pre>
  </div>`;
}

// Markdown 转 HTML（支持完整格式）
function markdownToHtml(markdown: string): string {
  let html = markdown;
  
  // 处理 mermaid 代码块
  html = html.replace(/```mermaid\n([\s\S]*?)```/g, (_, code) => {
    return parseMermaidToTable(code);
  });
  
  // 处理普通代码块
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre style="background:#1e293b;color:#e2e8f0;padding:16px;margin:16px 0;border-radius:8px;overflow-x:auto;font-family:Consolas,Monaco,monospace;font-size:11pt;line-height:1.5;"><code>${escapeHtml(code.trim())}</code></pre>`;
  });
  
  // 处理标题
  html = html.replace(/^# (.*$)/gm, '<h1 style="font-size:22pt;font-weight:bold;margin:24pt 0 12pt 0;color:#0f172a;border-bottom:3px solid #2563eb;padding-bottom:8pt;">$1</h1>');
  html = html.replace(/^## (.*$)/gm, '<h2 style="font-size:16pt;font-weight:bold;margin:20pt 0 10pt 0;color:#1e293b;border-bottom:2px solid #e2e8f0;padding-bottom:6pt;">$1</h2>');
  html = html.replace(/^### (.*$)/gm, '<h3 style="font-size:13pt;font-weight:600;margin:16pt 0 8pt 0;color:#334155;">$1</h3>');
  
  // 处理错误的标题格式
  html = html.replace(/^#{4,}\s*(.+)$/gm, '<p style="font-weight:bold;color:#1e293b;margin:12pt 0 6pt 0;">$1</p>');
  
  // 处理正文中的树形结构
  html = html.replace(/^[│├└┌┐┤┬┴┼─]+.*/gm, (match) => {
    const indent = (match.match(/[│ ]/g) || []).length;
    const text = match.replace(/[│├└┌┐┤┬┴┼─]+/g, '').trim();
    if (text) {
      return `<p style="margin-left:${indent * 12}pt;color:#475569;font-size:10pt;">${text}</p>`;
    }
    return '';
  });
  
  // 处理 Markdown 表格
  html = html.replace(/(\|[^\n]+\|\n\|[-:\|\s]+\|\n(?:\|[^\n]+\|\n?)+)/g, (match) => {
    const lines = match.trim().split('\n').filter((l: string) => l.trim());
    if (lines.length < 2) return match;
    
    const headers = lines[0].split('|').filter((h: string) => h.trim());
    const alignments = lines[1].split('|').filter((a: string) => a.trim()).map((a: string) => {
      if (a.trim().startsWith(':') && a.trim().endsWith(':')) return 'center';
      if (a.trim().endsWith(':')) return 'right';
      return 'left';
    });
    const dataRows = lines.slice(2);
    
    let tableHtml = '<table style="width:100%;border-collapse:collapse;margin:12pt 0;font-size:11pt;border:1px solid #d1d5db;">';
    
    tableHtml += '<tr style="background:#1e40af;color:white;">';
    headers.forEach((header: string, index: number) => {
      const align = alignments[index] || 'left';
      tableHtml += `<th style="border:1px solid #1e40af;padding:10pt 8pt;text-align:${align};font-weight:600;">${header.trim()}</th>`;
    });
    tableHtml += '</tr>';
    
    dataRows.forEach((row: string, rowIndex: number) => {
      const cells = row.split('|').filter((c: string, i: number, arr: string[]) => i > 0 && i < arr.length - 1);
      const bgColor = rowIndex % 2 === 0 ? '#ffffff' : '#f8fafc';
      tableHtml += `<tr style="background:${bgColor};">`;
      cells.forEach((cell: string, cellIndex: number) => {
        const align = alignments[cellIndex] || 'left';
        tableHtml += `<td style="border:1px solid #e5e7eb;padding:8pt;text-align:${align};color:#1f2937;">${cell.trim()}</td>`;
      });
      tableHtml += '</tr>';
    });
    
    tableHtml += '</table>';
    return tableHtml;
  });
  
  // 处理粗体
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong style="font-weight:600;color:#111827;">$1</strong>');
  html = html.replace(/__(.+?)__/g, '<strong style="font-weight:600;color:#111827;">$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em style="font-style:italic;color:#4b5563;">$1</em>');
  html = html.replace(/_(.+?)_/g, '<em style="font-style:italic;color:#4b5563;">$1</em>');
  
  // 处理行内代码
  html = html.replace(/`([^`]+)`/g, '<code style="background:#f3f4f6;padding:2pt 5pt;border-radius:3px;font-family:Consolas,Monaco,monospace;font-size:10pt;color:#dc2626;border:1px solid #e5e7eb;">$1</code>');
  
  // 处理引用块
  html = html.replace(/^>\s*(.*$)/gm, '<blockquote style="border-left:4px solid #3b82f6;padding:12pt 16pt;margin:12pt 0;background:#eff6ff;color:#1e40af;font-style:italic;border-radius:0 8pt 8pt 0;">$1</blockquote>');
  
  // 处理无序列表
  html = html.replace(/^(\s*)[-\*]\s+(.+)$/gm, (_, indent, text) => {
    const level = Math.floor(indent.length / 2);
    const marginLeft = level * 20;
    return `<li style="margin:6pt 0;margin-left:${marginLeft + 20}pt;position:relative;list-style-type:disc;color:#374151;line-height:1.6;">${text}</li>`;
  });
  
  // 处理有序列表
  let olCounter = 0;
  html = html.replace(/^(\s*)\d+[\.\)]\s+(.+)$/gm, (_, indent, text) => {
    const level = Math.floor(indent.length / 2);
    const marginLeft = level * 20;
    olCounter++;
    return `<li style="margin:6pt 0;margin-left:${marginLeft + 20}pt;position:relative;list-style-type:decimal;color:#374151;line-height:1.6;" value="${olCounter}">${text}</li>`;
  });
  
  // 处理水平分割线
  html = html.replace(/^(---+|===+|\*\*\*+)$/gm, '<hr style="border:none;border-top:2px solid #e5e7eb;margin:24pt 0;" />');
  html = html.replace(/\n---\s*\n/g, '<hr style="border:none;border-top:2px solid #e5e7eb;margin:24pt 0;" />');
  
  // 处理链接
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#2563eb;text-decoration:underline;word-break:break-all;">$1</a>');
  
  // 处理图片
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<div style="margin:16pt 0;text-align:center;"><img src="$2" alt="$1" style="max-width:100%;height:auto;border-radius:8pt;box-shadow:0 4px 6px rgba(0,0,0,0.1);" /><p style="margin-top:8pt;color:#6b7280;font-size:10pt;font-style:italic;">$1</p></div>');
  
  // 处理换行
  html = html.replace(/\n\n/g, '</p><p style="margin:10pt 0;line-height:1.8;color:#374151;text-align:justify;">');
  html = html.replace(/\n/g, '<br style="line-height:1.5;" />');
  
  // 确保内容被段落标签包裹
  if (!html.startsWith('<')) {
    html = '<p style="margin:10pt 0;line-height:1.8;color:#374151;text-align:justify;">' + html + '</p>';
  }
  
  // 清理空的段落
  html = html.replace(/<p[^>]*><\/p>/g, '');
  html = html.replace(/<p[^>]*>\s*<br[^>]*>\s*<\/p>/g, '');
  
  return html;
}

// 提取报告各部分
function extractReportParts(content: string): { 
  title: string; 
  reportDate: string; 
  declaration: string; 
  toc: string; 
  body: string; 
} {
  let title = '';
  let reportDate = '';
  let declaration = '';
  let toc = '';
  let body = content;
  
  // 1. 提取标题（第一行的 # 标题）
  const titleMatch = content.match(/^#\s*(.+?)(?:投资尽职调查报告|尽职调查报告)?$/m);
  if (titleMatch) {
    title = titleMatch[1].trim();
    // 如果标题不包含"报告"后缀，添加完整后缀
    if (!title.includes('报告')) {
      title += '投资尽职调查报告';
    }
  }
  
  // 2. 提取报告基准日
  const dateMatch = content.match(/\*\*报告基准日：(.+?)\*\*/);
  if (dateMatch) {
    reportDate = dateMatch[1].trim();
  }
  
  // 3. 提取声明部分
  const declarationMatch = content.match(/(## 声明\s*\n\n?)([\s\S]*?)(?=\n---|\n## |\n# |$)/);
  if (declarationMatch) {
    declaration = declarationMatch[0].trim();
    body = body.replace(declarationMatch[0], '').trim();
  }
  
  // 4. 提取目录部分
  const tocMatch = body.match(/(## 目录\s*\n\n?)([\s\S]*?)(?=\n---|\n# |\n## 第|$)/);
  if (tocMatch) {
    toc = tocMatch[0].trim();
    body = body.replace(tocMatch[0], '').trim();
    body = body.replace(/^---\s*\n?/, '').trim();
  }
  
  // 如果没找到目录，尝试匹配表格形式的目录
  if (!toc) {
    const tableTocMatch = body.match(/(\|[^\n]*章节[^\n]*\|[\s\S]*?)(?=\n---|\n# |$)/);
    if (tableTocMatch) {
      const tocIndex = body.indexOf(tableTocMatch[0]);
      const beforeToc = body.substring(0, tocIndex);
      const tocTitleMatch = beforeToc.match(/## 目录\s*\n?$/);
      
      if (tocTitleMatch) {
        toc = tocTitleMatch[0] + tableTocMatch[0];
        body = body.replace(toc, '').trim();
      } else {
        toc = '## 目录\n\n' + tableTocMatch[0];
        body = body.replace(tableTocMatch[0], '').trim();
      }
      body = body.replace(/^---\s*\n?/, '').trim();
    }
  }
  
  // 5. 移除正文开头的分隔线和标题（因为已经在上面提取了）
  body = body.replace(/^---\s*\n?/, '').trim();
  // 移除标题行（如果还在的话）
  body = body.replace(/^#\s*.+\n?/, '').trim();
  // 移除基准日行（如果还在的话）
  body = body.replace(/^\*\*报告基准日：.+?\*\*\n?/, '').trim();
  // 再次清理分隔线
  body = body.replace(/^---\s*\n?/, '').trim();
  
  return { title, reportDate, declaration, toc, body };
}

export async function POST(request: NextRequest) {
  try {
    const { content, filename } = await request.json();
    
    if (!content) {
      return NextResponse.json({ error: '内容不能为空' }, { status: 400 });
    }
    
    // 提取报告各部分
    const { title, reportDate, declaration, toc, body } = extractReportParts(content);
    
    // 转换各部分为 HTML
    const declarationHtml = declaration ? markdownToHtml(declaration) : '';
    const tocHtml = toc ? markdownToHtml(toc) : '';
    const bodyHtml = markdownToHtml(body);
    
    // 使用提取的标题，如果没有则使用 filename
    const reportTitle = title || filename || '投资尽职调查报告';
    const reportDateStr = reportDate || new Date().toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const fullHtml = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" 
      xmlns:w="urn:schemas-microsoft-com:office:word" 
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
  <title>${reportTitle}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
      <w:DefaultTargetScreenSize>800x600</w:DefaultTargetScreenSize>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: A4;
      margin: 2.54cm 2.54cm 3cm 2.54cm;
      @bottom-center {
        content: "第 " counter(page) " 页 / 共 " counter(pages) " 页";
        font-size: 10pt;
        color: #6b7280;
      }
    }
    body {
      font-family: 'SimSun', '宋体', serif;
      font-size: 12pt;
      line-height: 1.8;
      color: #000;
      max-width: 21cm;
      margin: 0 auto;
      padding: 0;
    }
    h1 {
      page-break-before: always;
    }
    h1:first-of-type {
      page-break-before: avoid;
    }
  </style>
</head>
<body>
  <!-- 报告标题页 -->
  <div style="text-align:center;padding-top:120pt;padding-bottom:60pt;">
    <h1 style="font-size:26pt;font-weight:bold;margin:0 0 20pt 0;color:#0f172a;border:none;">${reportTitle}</h1>
    <p style="font-size:14pt;color:#64748b;margin:0;">报告基准日：${reportDateStr}</p>
  </div>
  
  ${declarationHtml ? `
  <!-- 声明部分 -->
  <div style="margin:20pt 0;padding:20pt;background:#f8fafc;border-radius:8pt;border-left:4px solid #3b82f6;">
    ${declarationHtml}
  </div>
  ` : ''}
  
  ${tocHtml ? `
  <!-- 目录部分（独立一页） -->
  <div style="page-break-after:always;">
    ${tocHtml}
  </div>
  ` : ''}
  
  <!-- 正文内容 -->
  <div>
    ${bodyHtml}
  </div>
  
  <!-- 文档末尾信息 -->
  <div style="margin-top:40pt;padding-top:20pt;border-top:1px solid #e5e7eb;text-align:center;color:#6b7280;font-size:10pt;page-break-inside:avoid;">
    <p style="margin:0;">本报告由 AI 深度尽调报告生成器自动生成</p>
    <p style="margin:4pt 0 0 0;">生成时间：${new Date().toLocaleDateString('zh-CN')}</p>
  </div>
</body>
</html>`;

    return new NextResponse(fullHtml, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(reportTitle)}.doc`,
      },
    });
  } catch (error) {
    console.error('生成 Word 失败:', error);
    return NextResponse.json(
      { error: '生成 Word 文档失败' },
      { status: 500 }
    );
  }
}
