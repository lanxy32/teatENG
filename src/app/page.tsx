'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { 
  Search, 
  Upload, 
  FileText, 
  X, 
  FileIcon, 
  Image as ImageIcon,
  Loader2,
  Download,
  Eye,
  ChevronRight
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import dynamic from 'next/dynamic';

// 动态导入报告渲染组件
const ReportRenderer = dynamic(() => import('@/components/ReportRenderer'), { ssr: false });

interface UploadedFile {
  id: string;
  file: File;
  preview?: string;
  status: 'uploading' | 'success' | 'error';
  progress: number;
}

// 报告生成阶段 - 基于实际内容章节
const REPORT_STAGES = [
  { id: 'init', name: '初始化', pattern: null, targetProgress: 3 },
  { id: 'search', name: '搜集信息', pattern: null, targetProgress: 10 },
  { id: 'declaration', name: '生成声明', pattern: /本报告仅供内部讨论交流/, targetProgress: 12 },
  { id: 'toc', name: '生成目录', pattern: /#{1,3}\s*目录/, targetProgress: 15 },
  { id: 'section1', name: '第一节 释义', pattern: /第一节[：:]|[一二]、释义|1\.?\s*释义/, targetProgress: 20 },
  { id: 'section2', name: '第二节 项目概况', pattern: /第二节[：:]|[二2]、项目概况|2\.?\s*项目概况/, targetProgress: 27 },
  { id: 'section3', name: '第三节 企业基本情况', pattern: /第三节[：:]|[三3]、企业基本情况|3\.?\s*企业基本情况/, targetProgress: 42 },
  { id: 'section4', name: '第四节 行业分析', pattern: /第四节[：:]|[四4]、行业分析|4\.?\s*行业分析/, targetProgress: 55 },
  { id: 'section5', name: '第五节 业务情况', pattern: /第五节[：:]|[五5]、业务情况|5\.?\s*业务情况/, targetProgress: 68 },
  { id: 'section6', name: '第六节 管理团队', pattern: /第六节[：:]|[六6]、管理团队|6\.?\s*管理团队/, targetProgress: 75 },
  { id: 'section7', name: '第七节 财务分析', pattern: /第七节[：:]|[七7]、财务分析|7\.?\s*财务分析/, targetProgress: 85 },
  { id: 'section8', name: '第八节 交易框架', pattern: /第八节[：:]|[八8]、交易框架|8\.?\s*交易框架/, targetProgress: 93 },
  { id: 'sources', name: '信源列表', pattern: /信息来源|信源列表|可信度评级/, targetProgress: 98 },
  { id: 'complete', name: '完成', pattern: null, targetProgress: 100 },
];

export default function Home() {
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [companyIntro, setCompanyIntro] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportContent, setReportContent] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isReportComplete, setIsReportComplete] = useState(false);
  const reportEndRef = useRef<HTMLDivElement>(null);
  
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState(0);
  const [tempContent, setTempContent] = useState('');
  
  const contentRef = useRef('');

  // 调试：组件加载时输出信息
  useEffect(() => {
    console.log('[DEBUG] 组件已加载');
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      file,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
      status: 'success' as const,
      progress: 100,
    }));
    
    setUploadedFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpg', '.jpeg', '.png', '.webp'],
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxSize: 800 * 1024 * 1024,
    maxFiles: 10,
  });

  const removeFile = (id: string) => {
    setUploadedFiles(prev => {
      const file = prev.find(f => f.id === id);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  const saveReportToDatabase = async (content: string) => {
    try {
      const reportTitle = companyName ? `${companyName}尽职调查报告` : '尽职调查报告';
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName || '未知企业',
          report_title: reportTitle,
          report_content: content,
          company_website: companyWebsite,
          company_intro: companyIntro,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('保存报告失败:', response.status, errorData);
      } else {
        console.log('报告保存成功');
      }
    } catch (error) {
      console.error('保存报告失败:', error);
    }
  };

  // 检查报告完整性
  const checkReportComplete = (content: string): { isComplete: boolean; missingSections: string[] } => {
    const missingSections: string[] = [];
    
    // 检查8个主要章节
    const sectionPatterns = [
      { pattern: /第一节[：:\s]|第一节\s+释义/i, name: '第一节：释义' },
      { pattern: /第二节[：:\s]|第二节\s+项目概况/i, name: '第二节：项目概况' },
      { pattern: /第三节[：:\s]|第三节\s+企业基本情况/i, name: '第三节：企业基本情况' },
      { pattern: /第四节[：:\s]|第四节\s+行业分析/i, name: '第四节：行业分析' },
      { pattern: /第五节[：:\s]|第五节\s+业务情况/i, name: '第五节：业务情况' },
      { pattern: /第六节[：:\s]|第六节\s+管理团队/i, name: '第六节：管理团队' },
      { pattern: /第七节[：:\s]|第七节\s+财务分析/i, name: '第七节：财务分析' },
      { pattern: /第八节[：:\s]|第八节\s+交易框架/i, name: '第八节：交易框架' },
    ];
    
    // 检查信源列表
    const sourcePattern = /信息来源|信源列表|可信度评级/i;
    
    for (const section of sectionPatterns) {
      if (!section.pattern.test(content)) {
        missingSections.push(section.name);
      }
    }
    
    if (!sourcePattern.test(content)) {
      missingSections.push('信息来源与可信度评级');
    }
    
    return {
      isComplete: missingSections.length === 0,
      missingSections
    };
  };

  const startDueDiligence = async () => {
    console.log('[DEBUG] 开始尽调按钮被点击');
    console.log('[DEBUG] 输入状态:', { companyName, companyWebsite, companyIntro, uploadedFiles: uploadedFiles.length });
    
    if (!companyName && !companyWebsite && !companyIntro && uploadedFiles.length === 0) {
      alert('请至少填写一项企业信息');
      return;
    }

    setIsGenerating(true);
    setShowReport(true);
    setReportContent('');
    setTempContent('');
    setIsCompleted(false);
    setIsReportComplete(false);
    setProgress(0);
    setCurrentStage(0);
    contentRef.current = '';

    const startTime = Date.now();
    const abortController = new AbortController();
    
    // 已检测到的阶段
    const detectedStages = new Set<number>();
    
    // 超时检测
    const timeoutCheck = setInterval(() => {
      const elapsedTime = Date.now() - startTime;
      if (elapsedTime > 600000) {
        clearInterval(timeoutCheck);
        if (contentRef.current) {
          // 超时情况下也要检查完整性
          const { isComplete, missingSections } = checkReportComplete(contentRef.current);
          if (isComplete) {
            // 超时但报告完整，显示报告
            setReportContent(contentRef.current);
            setProgress(100);
            setIsCompleted(true);
            setIsReportComplete(true);
            saveReportToDatabase(contentRef.current);
            console.log('报告生成已超时，但内容完整');
          } else {
            // 超时且报告不完整，不显示
            console.warn('报告生成已超时且不完整，缺失章节:', missingSections);
            setProgress(100);
            setIsCompleted(false);
            setIsReportComplete(false);
            setShowReport(false);
            alert(`报告生成超时且不完整，缺少以下章节：\n${missingSections.join('\n')}\n\n请重新生成报告。`);
          }
        }
        setIsGenerating(false);
        try { abortController.abort(); } catch (e) {}
        return;
      }
    }, 1000);

    try {
      const formData = new FormData();
      if (companyName) formData.append('companyName', companyName);
      if (companyWebsite) formData.append('companyWebsite', companyWebsite);
      if (companyIntro) formData.append('companyIntro', companyIntro);
      
      uploadedFiles.forEach((uploadedFile) => {
        formData.append('files', uploadedFile.file);
      });

      // 初始化阶段 - 重置所有报告状态
      setProgress(3);
      setCurrentStage(0);
      setIsCompleted(false);
      setIsReportComplete(false);
      setReportContent('');
      contentRef.current = '';
      
      const response = await fetch('/api/generate-report', {
        method: 'POST',
        body: formData,
        signal: abortController.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: '请求失败' }));
        throw new Error(errorData.error || '请求失败');
      }

      // 搜索信息阶段
      setProgress(10);
      setCurrentStage(1);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = '';
      let isDoneReceived = false;

      if (reader) {
        while (true) {
          try {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                // 忽略 SSE 注释/心跳包
                if (data.startsWith(':')) continue;
                if (data === '[DONE]') {
                  isDoneReceived = true;
                  break;
                }
                if (data === '[ERROR]') {
                  // 报告生成不完整，标记为错误
                  throw new Error('报告生成不完整，请重新生成');
                }
                
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.content) {
                    accumulatedContent += parsed.content;
                    setTempContent(accumulatedContent);
                    contentRef.current = accumulatedContent;
                    
                    // 根据检测到的章节更新进度
                    for (let i = 2; i < REPORT_STAGES.length - 1; i++) {
                      const stage = REPORT_STAGES[i];
                      if (stage.pattern && !detectedStages.has(i) && stage.pattern.test(accumulatedContent)) {
                        detectedStages.add(i);
                        const prevStageTarget = REPORT_STAGES[i - 1].targetProgress;
                        const currentTarget = stage.targetProgress;
                        // 设置到当前阶段的目标进度
                        setProgress(currentTarget);
                        setCurrentStage(i);
                        break;
                      }
                    }
                  }
                  if (parsed.error) throw new Error(parsed.error);
                } catch (e) {
                  if (e instanceof Error && e.message !== 'Unexpected end of JSON input') {
                    console.error('[SSE] JSON解析错误:', e, '数据:', data.substring(0, 100));
                    throw e;
                  } else if (e instanceof Error && e.message === 'Unexpected end of JSON input') {
                    // 记录不完整的JSON数据，便于调试
                    console.warn('[SSE] 不完整的JSON数据:', data.substring(0, 200));
                  }
                }
              }
            }
            
            // 如果收到 [DONE]，跳出 while 循环
            if (isDoneReceived) {
              console.log('[SSE] 收到 [DONE]，结束读取');
              break;
            }
          } catch (readError) {
            if (readError instanceof Error && 
                (readError.name === 'AbortError' || readError.message.includes('aborted'))) {
              console.log('[SSE] 读取流已中止');
              break;
            }
            console.error('[SSE] 读取流失败:', readError);
            // 记录当前已接收的内容长度，便于调试
            console.error(`[SSE] 流中断时已接收内容长度: ${accumulatedContent.length}字符`);
            break;
          }
        }
      }

      clearInterval(timeoutCheck);
      
      // 使用外部定义的 checkReportComplete 进行完整性检测
      console.log('[Frontend] 最终接收内容长度:', accumulatedContent.length);
      console.log('[Frontend] 内容前500字符:', accumulatedContent.substring(0, 500));
      console.log('[Frontend] 内容后500字符:', accumulatedContent.substring(accumulatedContent.length - 500));
      
      const { isComplete, missingSections } = checkReportComplete(accumulatedContent);
      console.log('[Frontend] 完整性检查:', { isComplete, missingSections });
      
      if (isComplete) {
        // 报告完整，显示报告
        setProgress(100);
        setCurrentStage(REPORT_STAGES.length - 1);
        setReportContent(accumulatedContent);
        setIsCompleted(true);
        setIsReportComplete(true);
        saveReportToDatabase(accumulatedContent);
      } else {
        // 报告不完整，不显示，提示用户重新生成
        console.warn('报告生成不完整，缺失章节:', missingSections);
        setProgress(100);
        setIsCompleted(false);
        setIsReportComplete(false);
        setShowReport(false);
        alert(`报告生成不完整，缺少以下章节：\n${missingSections.join('\n')}\n\n请重新生成报告。`);
        setIsGenerating(false);
      }
    } catch (error) {
      clearInterval(timeoutCheck);
      
      if (error instanceof Error && (error.name === 'AbortError' || error.message.includes('aborted'))) {
        console.log('请求已超时');
        if (contentRef.current) {
          // 超时情况下检查完整性
          const { isComplete, missingSections } = checkReportComplete(contentRef.current);
          if (isComplete) {
            // 超时但报告完整，显示报告
            setReportContent(contentRef.current);
            setProgress(100);
            setIsCompleted(true);
            setIsReportComplete(true);
            saveReportToDatabase(contentRef.current);
          } else {
            // 超时且报告不完整，不显示
            console.warn('超时的报告不完整，缺失章节:', missingSections);
            setProgress(100);
            setIsCompleted(false);
            setIsReportComplete(false);
            setShowReport(false);
            alert(`报告生成超时且不完整，缺少以下章节：\n${missingSections.join('\n')}\n\n请重新生成报告。`);
          }
        }
      } else {
        console.error('生成报告失败:', error);
        let errorMessage = '生成报告失败，请重试';
        if (error instanceof Error) {
          errorMessage = error.message;
          // 处理特定错误类型
          if (error.message.includes('515') || error.message.includes('SSL') || error.message.includes('handshake')) {
            errorMessage = '网络连接异常（SSL错误），这可能是临时网络问题';
          } else if (error.message.includes('NetworkError') || error.message.includes('fetch')) {
            errorMessage = '网络连接失败，请检查网络连接';
          } else if (error.message.includes('timeout') || error.message.includes('超时')) {
            errorMessage = '请求超时，报告生成需要较长时间，请稍后重试';
          }
        }
        alert(`${errorMessage}\n\n建议：\n• 检查网络连接是否稳定\n• 刷新页面后重新生成\n• 如问题持续，请稍后再试`);
        setShowReport(false);
        setIsCompleted(false);
        setIsReportComplete(false);
        setReportContent('');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const exportToWord = async () => {
    if (!reportContent) return;
    
    const filename = companyName ? `${companyName}尽职调查报告` : '尽职调查报告';
    
    try {
      const response = await fetch('/api/export-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: reportContent, filename }),
      });
      
      if (!response.ok) throw new Error('导出失败');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.doc`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('导出 Word 失败:', error);
      alert('导出失败，请重试');
    }
  };

  const stripHtmlTagsForPdf = (text: string): string => {
    return text
      .replace(/<[^>]*>/g, '')
      .replace(/<[^>]+$/g, '')
      .replace(/^[^<]*>/g, '')
      .replace(/<[a-zA-Z][^<]*$/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const exportToPDF = () => {
    if (!reportContent) return;
    
    const currentDate = new Date().toLocaleDateString('zh-CN', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
    
    const reportTitle = companyName ? `${companyName}尽职调查报告` : '尽职调查报告';
    
    // 处理 Markdown 表格为 HTML 表格
    const processTables = (content: string): string => {
      const lines = content.split('\n');
      const result: string[] = [];
      let i = 0;
      
      while (i < lines.length) {
        const line = lines[i];
        
        // 检测表格开始（以 | 开头和结尾的行）
        if (line.startsWith('|') && line.endsWith('|')) {
          const tableLines: string[] = [];
          
          // 收集所有表格行
          while (i < lines.length && lines[i].startsWith('|') && lines[i].endsWith('|')) {
            tableLines.push(lines[i]);
            i++;
          }
          
          // 至少需要表头行和分隔行
          if (tableLines.length >= 2) {
            // 过滤掉分隔行（包含 --- 或 === 的行）
            const validRows = tableLines.filter(row => 
              !row.replace(/[|:\s\-]/g, '').trim() || // 空分隔行
              !row.match(/^\|[-:\s|]+\|$/) // 标准分隔行格式
            );
            
            // 如果有有效的数据行，生成表格
            const dataRows = tableLines.filter(row => 
              row.replace(/[|:\s\-]/g, '').trim() && 
              !row.match(/^\|[-:\s|]+\|$/)
            );
            
            if (dataRows.length > 0) {
              let tableHtml = '<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:10pt;">';
              
              // 表头
              const headerCells = dataRows[0].split('|').filter(cell => cell.trim() !== '');
              tableHtml += '<thead><tr>';
              headerCells.forEach(cell => {
                tableHtml += `<th style="border:1px solid #E8E8ED;padding:8px;text-align:left;background:#0071E3;color:white;font-weight:600;">${cell.trim()}</th>`;
              });
              tableHtml += '</tr></thead>';
              
              // 表体
              if (dataRows.length > 1) {
                tableHtml += '<tbody>';
                for (let j = 1; j < dataRows.length; j++) {
                  const rowCells = dataRows[j].split('|').filter(cell => cell.trim() !== '');
                  const bgColor = j % 2 === 0 ? '#F5F5F7' : 'white';
                  tableHtml += `<tr style="background:${bgColor}">`;
                  rowCells.forEach(cell => {
                    tableHtml += `<td style="border:1px solid #E8E8ED;padding:8px;text-align:left;">${cell.trim()}</td>`;
                  });
                  tableHtml += '</tr>';
                }
                tableHtml += '</tbody>';
              }
              
              tableHtml += '</table>';
              result.push(tableHtml);
            }
          }
        } else {
          result.push(line);
          i++;
        }
      }
      
      return result.join('\n');
    };
    
    // 先处理表格
    let processedContent = processTables(reportContent);
    
    // 再处理其他 Markdown 元素
    let html = processedContent
      .replace(/^# (.*$)/gm, '<h1 style="font-size:22pt;font-weight:bold;margin:24pt 0 12pt 0;color:#1D1D1F;border-bottom:3px solid #0071E3;padding-bottom:8pt;">$1</h1>')
      .replace(/^## (.*$)/gm, '<h2 style="font-size:16pt;font-weight:bold;margin:20pt 0 10pt 0;color:#1D1D1F;border-bottom:2px solid #E8E8ED;padding-bottom:6pt;">$1</h2>')
      .replace(/^### (.*$)/gm, '<h3 style="font-size:13pt;font-weight:600;margin:16pt 0 8pt 0;color:#424245;">$1</h3>')
      .replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight:bold;color:#1D1D1F;">$1</strong>')
      .replace(/`([^`]+)`/g, '<code style="background:#F5F5F7;color:#0071E3;padding:2px 6px;border-radius:4px;font-size:11px;">$1</code>')
      .replace(/\n\n/g, '</p><p>');

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('请允许弹出窗口以导出 PDF');
      return;
    }
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${reportTitle}</title>
        <style>
          @page { size: A4; margin: 2.54cm 3.17cm; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', sans-serif; font-size: 11pt; line-height: 1.6; color: #1D1D1F; }
          h1 { font-size: 22pt; font-weight: 700; }
          h2 { font-size: 16pt; font-weight: 700; }
          h3 { font-size: 13pt; font-weight: 600; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 10pt; }
          th, td { border: 1px solid #E8E8ED; padding: 8px; text-align: left; }
          th { background: #0071E3; color: white; font-weight: 600; }
          tr:nth-child(even) { background: #F5F5F7; }
        </style>
      </head>
      <body>
        <h1 style="text-align:center;border:none;">${reportTitle}</h1>
        <p style="text-align:center;color:#86868B;font-size:10pt;margin-bottom:30px;">报告生成日期：${currentDate}</p>
        <div style="max-width:800px;margin:0 auto;">${html}</div>
      </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-[#E8E8ED]">
        <div className="max-w-[1200px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="AI 深度尽调报告生成器" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-[#1D1D1F] text-sm tracking-tight">AI 深度尽调报告生成器</span>
          </div>
          <a 
            href="/history" 
            className="text-sm text-[#0071E3] hover:text-[#0077ED] transition-colors"
          >
            历史报告
          </a>
        </div>
      </nav>

      {/* Compact Header */}
      <section className="pt-20 pb-6">
        <div className="max-w-[1200px] mx-auto px-6">
          <h1 className="text-[#1D1D1F] text-2xl md:text-3xl font-bold tracking-tight mb-2">
            AI 深度尽调报告
            <span className="text-[#86868B] font-normal ml-2">一键生成</span>
          </h1>
          <p className="text-[#86868B] text-sm">
            输入企业信息，系统自动搜集公开数据，生成专业投资尽调报告
            <span className="inline-flex items-center gap-3 ml-4">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-[#34C759] rounded-full"></span>
                实时数据
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-[#34C759] rounded-full"></span>
                专业分析
              </span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-[#34C759] rounded-full"></span>
                一键导出
              </span>
            </span>
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-16">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Left: Input Form */}
            <div className="space-y-6">
              {/* Company Info */}
              <div>
                <h2 className="text-[#1D1D1F] text-lg font-semibold mb-4">企业信息</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#1D1D1F] mb-1.5">
                      企业名称
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="请输入企业全称或常用简称"
                      className="w-full px-4 py-2.5 bg-white border border-[#D2D2D7] rounded-lg text-[#1D1D1F] placeholder-[#86868B] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/10 transition-all"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-[#1D1D1F] mb-1.5">
                      公司官网 <span className="text-[#86868B] font-normal">(选填)</span>
                    </label>
                    <input
                      type="text"
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      placeholder="https://www.example.com"
                      className="w-full px-4 py-2.5 bg-white border border-[#D2D2D7] rounded-lg text-[#1D1D1F] placeholder-[#86868B] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/10 transition-all"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-[#1D1D1F] mb-1.5">
                      公司介绍 <span className="text-[#86868B] font-normal">(选填)</span>
                    </label>
                    <textarea
                      value={companyIntro}
                      onChange={(e) => setCompanyIntro(e.target.value)}
                      placeholder="请输入公司简介、主营业务等信息"
                      rows={3}
                      className="w-full px-4 py-2.5 bg-white border border-[#D2D2D7] rounded-lg text-[#1D1D1F] placeholder-[#86868B] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/10 transition-all resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* File Upload */}
              <div>
                <h2 className="text-[#1D1D1F] text-lg font-semibold mb-4">补充资料</h2>
                <div
                  {...getRootProps()}
                  className={`
                    border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200
                    ${isDragActive 
                      ? 'border-[#0071E3] bg-[#0071E3]/5' 
                      : 'border-[#D2D2D7] hover:border-[#86868B] hover:bg-[#F5F5F7]/50'
                    }
                  `}
                >
                  <input {...getInputProps()} />
                  <Upload className="w-6 h-6 text-[#86868B] mx-auto mb-2" />
                  <p className="text-[#1D1D1F] text-sm font-medium mb-0.5">
                    {isDragActive ? '释放以上传文件' : '拖拽文件到此处，或点击选择'}
                  </p>
                  <p className="text-xs text-[#86868B]">
                    支持 PDF、Word、图片等格式
                  </p>
                </div>

                {uploadedFiles.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {uploadedFiles.map((file) => (
                      <div 
                        key={file.id}
                        className="flex items-center justify-between p-2.5 bg-[#F5F5F7] rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          {file.preview ? (
                            <img src={file.preview} alt="" className="w-8 h-8 rounded object-cover" />
                          ) : (
                            <FileIcon className="w-4 h-4 text-[#86868B]" />
                          )}
                          <span className="text-sm text-[#1D1D1F] truncate max-w-[200px]">
                            {file.file.name}
                          </span>
                        </div>
                        <button
                          onClick={() => removeFile(file.id)}
                          className="p-1 hover:bg-[#E8E8ED] rounded transition-colors"
                        >
                          <X className="w-4 h-4 text-[#86868B]" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* CTA Button */}
              <button
                onClick={() => {
                  console.log('[DEBUG] 按钮点击事件触发');
                  startDueDiligence();
                }}
                disabled={isGenerating}
                className="w-full py-3 bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white font-medium rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    开始尽调
                  </>
                )}
              </button>
            </div>

            {/* Right: Report Preview */}
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="bg-[#F5F5F7] rounded-2xl p-5 min-h-[400px]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[#1D1D1F] font-semibold flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    报告预览
                  </h3>
                  {showReport && !isGenerating && isReportComplete && (
                    <div className="flex gap-2">
                      <button 
                        onClick={exportToWord}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-white text-[#0071E3] hover:bg-[#F5F5F7] rounded-lg transition-colors border border-[#E8E8ED] shadow-sm"
                      >
                        <FileText className="w-4 h-4" />
                        Word
                      </button>
                      <button 
                        onClick={exportToPDF}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-white text-[#FF3B30] hover:bg-[#F5F5F7] rounded-lg transition-colors border border-[#E8E8ED] shadow-sm"
                      >
                        <FileText className="w-4 h-4" />
                        PDF
                      </button>
                    </div>
                  )}
                </div>

                {!showReport ? (
                  <div className="flex flex-col items-center justify-center h-[340px] text-center">
                    <div className="w-14 h-14 bg-[#E8E8ED] rounded-2xl flex items-center justify-center mb-3">
                      <FileText className="w-7 h-7 text-[#86868B]" />
                    </div>
                    <p className="text-sm text-[#86868B]">
                      填写企业信息并点击"开始尽调"
                      <br />
                      报告将在此处实时生成
                    </p>
                  </div>
                ) : isGenerating ? (
                  <div className="flex flex-col items-center justify-center h-[340px] text-center px-6">
                    {/* 进度显示 */}
                    <div className="w-full max-w-sm mb-6">
                      {/* 当前阶段和百分比 */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-[#1D1D1F]">
                          {REPORT_STAGES[currentStage]?.name || '准备中'}
                        </span>
                        <span className="text-lg font-bold text-[#0071E3]">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      
                      {/* 进度条 */}
                      <div className="h-2 bg-[#E8E8ED] rounded-full overflow-hidden mb-4">
                        <div 
                          className="h-full bg-gradient-to-r from-[#0071E3] to-[#34C759] rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      
                      {/* 阶段指示器 */}
                      <div className="flex justify-between text-xs text-[#86868B]">
                        <span className={progress >= 10 ? 'text-[#0071E3]' : ''}>搜集</span>
                        <span className={progress >= 27 ? 'text-[#0071E3]' : ''}>概况</span>
                        <span className={progress >= 55 ? 'text-[#0071E3]' : ''}>分析</span>
                        <span className={progress >= 85 ? 'text-[#0071E3]' : ''}>财务</span>
                        <span className={progress >= 98 ? 'text-[#34C759]' : ''}>完成</span>
                      </div>
                    </div>
                    
                    <Loader2 className="w-8 h-8 animate-spin text-[#0071E3] mb-3" />
                    <p className="text-sm text-[#6E6E73]">正在生成尽调报告...</p>
                  </div>
                ) : (
                  <div className="h-[340px] overflow-y-auto bg-white rounded-xl p-4">
                    {isCompleted && isReportComplete && reportContent ? (
                      <>
                        <ReportRenderer content={reportContent} />
                        <div ref={reportEndRef} />
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-center">
                        <FileText className="w-10 h-10 text-[#D2D2D7] mb-3" />
                        <p className="text-sm text-[#86868B]">
                          {isCompleted && !isReportComplete 
                            ? '报告生成不完整，请重新生成' 
                            : '报告内容加载失败'}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8E8ED] py-6">
        <div className="max-w-[1200px] mx-auto px-6 text-center">
          <p className="text-sm text-[#86868B]">
            AI 深度尽调报告生成器
          </p>
        </div>
      </footer>
    </div>
  );
}
