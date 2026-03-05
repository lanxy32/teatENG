'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { FileDown, Search, Lock, Trash2, Eye } from 'lucide-react';

interface Report {
  id: string;
  company_name: string;
  report_title: string;
  created_at: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  
  // 防止重复获取数据
  const hasFetchedRef = useRef(false);

  // 正确密码
  const CORRECT_PASSWORD = 'admin8888';

  // 检查URL参数是否已验证
  useEffect(() => {
    // 防止 React Strict Mode 双重调用
    if (hasFetchedRef.current) return;
    
    // 使用 window.location.search 替代 useSearchParams 避免 Suspense 边界要求
    const params = new URLSearchParams(window.location.search);
    const auth = params.get('auth');
    if (auth === 'true') {
      setIsAuthenticated(true);
      hasFetchedRef.current = true;
      fetchReports();
    }
  }, []);

  // 验证密码
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      hasFetchedRef.current = true; // 防止 useEffect 重复获取
      router.push('/history?auth=true');
      fetchReports();
    } else {
      setError('密码错误，请重试');
    }
  };

  // 获取报告列表
  const fetchReports = async (search?: string) => {
    setLoading(true);
    try {
      const url = search ? `/api/reports?search=${encodeURIComponent(search)}` : '/api/reports';
      console.log('[History] 正在获取报告列表:', url);
      const response = await fetch(url);
      const data = await response.json();
      console.log('[History] 获取到报告数量:', data.reports?.length);
      if (data.reports) {
        setReports(data.reports);
      }
    } catch (error) {
      console.error('获取报告列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 搜索
  const handleSearch = () => {
    fetchReports(searchQuery);
  };

  // 下载Word
  const downloadWord = async (report: Report) => {
    try {
      // 获取报告详情
      const response = await fetch(`/api/reports/${report.id}`);
      const data = await response.json();
      
      if (!data.report) {
        alert('获取报告详情失败');
        return;
      }

      // 导出Word
      const exportResponse = await fetch('/api/export-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: data.report.report_content,
          filename: report.report_title,
        }),
      });

      if (!exportResponse.ok) {
        throw new Error('导出失败');
      }

      const blob = await exportResponse.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${report.report_title}.doc`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('下载失败:', error);
      alert('下载失败，请重试');
    }
  };

  // 查看报告
  const viewReport = async (report: Report) => {
    try {
      const response = await fetch(`/api/reports/${report.id}`);
      const data = await response.json();
      
      if (!data.report) {
        alert('获取报告详情失败');
        return;
      }

      // 在新窗口中显示报告
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('请允许弹出窗口');
        return;
      }

      const currentDate = new Date(report.created_at).toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${report.report_title}</title>
          <style>
            * { box-sizing: border-box; }
            body { 
              font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Microsoft YaHei", Arial, sans-serif; 
              max-width: 900px; 
              margin: 0 auto; 
              padding: 48px 24px; 
              line-height: 1.7; 
              color: #1D1D1F;
              background: #FFFFFF;
            }
            h1 { 
              text-align: center; 
              color: #1D1D1F; 
              font-size: 32px;
              font-weight: 700;
              margin-bottom: 8px;
              letter-spacing: -0.5px;
            }
            .date { 
              text-align: center; 
              color: #86868B; 
              margin-bottom: 48px;
              font-size: 14px;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 24px 0;
              font-size: 14px;
            }
            th, td { 
              border: 1px solid #E8E8ED; 
              padding: 12px 16px; 
              text-align: left; 
            }
            th { 
              background: #F5F5F7; 
              color: #1D1D1F;
              font-weight: 600;
            }
            tr:nth-child(even) { background: #FAFAFA; }
            pre { 
              background: #1D1D1F; 
              color: #F5F5F7; 
              padding: 20px; 
              border-radius: 12px; 
              overflow-x: auto;
              font-family: "SF Mono", Monaco, Consolas, monospace;
              font-size: 13px;
            }
            code { 
              background: #F5F5F7; 
              padding: 3px 8px; 
              border-radius: 6px;
              font-family: "SF Mono", Monaco, Consolas, monospace;
              font-size: 13px;
              color: #1D1D1F;
            }
            h2 { 
              color: #1D1D1F; 
              font-size: 22px;
              font-weight: 700;
              margin-top: 48px;
              margin-bottom: 20px;
              letter-spacing: -0.3px;
            }
            h3 { 
              color: #1D1D1F; 
              font-size: 17px;
              font-weight: 600;
              margin-top: 32px;
              margin-bottom: 12px;
            }
            h4 {
              color: #1D1D1F;
              font-size: 15px;
              font-weight: 600;
              margin-top: 24px;
              margin-bottom: 8px;
            }
            strong { 
              font-weight: 600; 
              color: #1D1D1F; 
            }
            p { margin: 12px 0; color: #1D1D1F; }
            ul, ol { padding-left: 24px; margin: 12px 0; }
            li { margin: 6px 0; color: #1D1D1F; }
            a { color: #0071E3; text-decoration: none; }
            a:hover { text-decoration: underline; }
            blockquote {
              border-left: 4px solid #0071E3;
              padding-left: 16px;
              margin: 16px 0;
              color: #86868B;
              font-style: italic;
            }
          </style>
        </head>
        <body>
          <h1>${report.report_title}</h1>
          <p class="date">报告生成日期：${currentDate}</p>
          <div id="content"></div>
        </body>
        </html>
      `);

      // Markdown转HTML（完整支持 - 苹果风格）
      const contentDiv = printWindow.document.getElementById('content');
      if (contentDiv) {
        let html = data.report.report_content;
        
        // 1. 先处理代码块，避免后续处理干扰
        const codeBlocks: string[] = [];
        html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_: string, lang: string, code: string) => {
          const index = codeBlocks.length;
          codeBlocks.push(`<pre style="background:#1D1D1F;color:#F5F5F7;padding:20px;border-radius:12px;overflow-x:auto;margin:24px 0;font-family:-apple-system-monospace,'SF Mono',Monaco,monospace;font-size:13px;"><code>${code.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`);
          return `__CODE_BLOCK_${index}__`;
        });
        
        // 2. 处理表格 - Markdown表格转换为HTML表格（苹果风格）
        html = html.replace(/(\|[^\n]+\|\n\|[-:\|\s]+\|\n(?:\|[^\n]+\|\n?)+)/g, (match: string) => {
          const lines = match.trim().split('\n').filter((line: string) => line.trim());
          if (lines.length < 2) return match;
          
          let tableHtml = '<table style="width:100%;border-collapse:collapse;margin:24px 0;font-size:14px;">';
          
          // 处理表头
          const headerLine = lines[0];
          const headers = headerLine.split('|').map((h: string) => h.trim()).filter((h: string) => h);
          tableHtml += '<thead><tr style="background:#F5F5F7;">';
          headers.forEach((header: string) => {
            tableHtml += `<th style="border:1px solid #E8E8ED;padding:12px 16px;text-align:left;color:#1D1D1F;font-weight:600;">${header}</th>`;
          });
          tableHtml += '</tr></thead>';
          
          // 跳过分隔线（第二行），处理数据行
          tableHtml += '<tbody>';
          for (let i = 2; i < lines.length; i++) {
            const rowLine = lines[i];
            const cells = rowLine.split('|').map((c: string) => c.trim()).filter((c: string) => c);
            const bgColor = i % 2 === 0 ? '#FFFFFF' : '#FAFAFA';
            tableHtml += `<tr style="background:${bgColor};">`;
            cells.forEach((cell: string) => {
              tableHtml += `<td style="border:1px solid #E8E8ED;padding:12px 16px;color:#1D1D1F;">${cell}</td>`;
            });
            tableHtml += '</tr>';
          }
          tableHtml += '</tbody></table>';
          
          return tableHtml;
        });
        
        // 3. 处理标题（苹果风格）
        html = html.replace(/^# (.*$)/gm, '<h1 style="font-size:28px;font-weight:700;margin:48px 0 20px;color:#1D1D1F;letter-spacing:-0.5px;">$1</h1>');
        html = html.replace(/^## (.*$)/gm, '<h2 style="font-size:22px;font-weight:700;margin:40px 0 16px;color:#1D1D1F;letter-spacing:-0.3px;">$1</h2>');
        html = html.replace(/^### (.*$)/gm, '<h3 style="font-size:17px;font-weight:600;margin:28px 0 12px;color:#1D1D1F;">$1</h3>');
        html = html.replace(/^#{4,}\s*(.+)$/gm, '<h4 style="font-size:15px;font-weight:600;margin:20px 0 8px;color:#1D1D1F;">$1</h4>');
        
        // 4. 处理粗体和斜体
        html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight:600;color:#1D1D1F;">$1</strong>');
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        // 5. 处理行内代码
        html = html.replace(/`([^`\n]+)`/g, '<code style="background:#F5F5F7;color:#1D1D1F;padding:3px 8px;border-radius:6px;font-size:13px;font-family:-apple-system-monospace,\'SF Mono\',Monaco,monospace;">$1</code>');
        
        // 6. 处理列表
        html = html.replace(/^- (.*$)/gm, '<li style="margin:6px 0 6px 16px;color:#1D1D1F;">$1</li>');
        html = html.replace(/(<li.*<\/li>\n?)+/g, '<ul style="margin:16px 0;list-style-type:disc;padding-left:24px;">$&</ul>');
        html = html.replace(/^\d+\. (.*$)/gm, '<li style="margin:6px 0 6px 16px;color:#1D1D1F;">$1</li>');
        
        // 7. 处理引用块
        html = html.replace(/^> (.*$)/gm, '<blockquote style="border-left:4px solid #0071E3;margin:20px 0;padding:12px 20px;background:#F5F5F7;color:#1D1D1F;border-radius:0 10px 10px 0;">$1</blockquote>');
        
        // 8. 处理分隔线
        html = html.replace(/^---$/gm, '<hr style="margin:32px 0;border:none;border-top:1px solid #E8E8ED;" />');
        
        // 9. 恢复代码块
        codeBlocks.forEach((block, index) => {
          html = html.replace(`__CODE_BLOCK_${index}__`, block);
        });
        
        // 10. 处理段落（最后处理，避免破坏其他标签）
        html = html.replace(/\n\n/g, '</p><p style="margin-bottom:12px;line-height:1.8;color:#334155;">');
        html = html.replace(/^(?!<[a-z]|$)(.+)$/gm, '<p style="margin-bottom:12px;line-height:1.8;color:#334155;">$1</p>');
        
        contentDiv.innerHTML = html;
      }

      printWindow.document.close();
    } catch (error) {
      console.error('查看失败:', error);
      alert('查看失败，请重试');
    }
  };

  // 删除报告
  const deleteReport = async (id: string) => {
    if (!confirm('确定要删除这份报告吗？')) return;
    
    try {
      const response = await fetch(`/api/reports?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setReports(reports.filter(r => r.id !== id));
      }
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败，请重试');
    }
  };

  // 格式化日期
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 密码验证页面 - 苹果风格
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="max-w-sm w-full mx-6">
          <div className="text-center mb-10">
            <div className="w-14 h-14 bg-[#0071E3] rounded-xl flex items-center justify-center mx-auto mb-6">
              <Lock className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[#1D1D1F] tracking-tight">历史报告管理</h1>
            <p className="text-[#86868B] mt-2 text-sm">请输入访问密码</p>
          </div>

          <form onSubmit={handlePasswordSubmit}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="密码"
              className="w-full px-4 py-3 bg-white border border-[#D2D2D7] rounded-lg text-[#1D1D1F] placeholder-[#86868B] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/10 mb-4"
            />
            {error && <p className="text-[#FF3B30] text-sm mb-4">{error}</p>}
            <button
              type="submit"
              className="w-full py-3 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-lg font-medium transition-all"
            >
              进入
            </button>
          </form>

          <button
            onClick={() => router.push('/')}
            className="w-full mt-4 text-[#0071E3] hover:text-[#0077ED] text-sm transition-colors"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  // 报告列表页面 - 苹果风格
  return (
    <div className="min-h-screen bg-[#F5F5F7]">
      {/* 头部 */}
      <header className="bg-white/80 backdrop-blur-md border-b border-[#E8E8ED] sticky top-0 z-50">
        <div className="max-w-[1200px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="AI 深度尽调报告生成器" className="w-7 h-7 rounded-lg" />
            <span className="text-sm font-semibold text-[#1D1D1F] tracking-tight">AI 深度尽调报告生成器</span>
          </div>
          <button
            onClick={() => router.push('/')}
            className="text-sm text-[#0071E3] hover:text-[#0077ED] transition-colors"
          >
            返回首页
          </button>
        </div>
      </header>

      {/* 搜索区域 */}
      <div className="max-w-[1200px] mx-auto px-6 py-8">
        <div className="bg-white rounded-xl p-4 flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#86868B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜索报告名称或日期..."
              className="w-full pl-9 pr-4 py-2.5 bg-[#F5F5F7] border-0 rounded-lg text-[#1D1D1F] placeholder-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#0071E3]/20"
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-5 py-2.5 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-lg text-sm font-medium transition-all"
          >
            搜索
          </button>
        </div>
      </div>

      {/* 报告列表 */}
      <div className="max-w-[1200px] mx-auto px-6 pb-12">
        {loading ? (
          <div className="text-center py-16 text-[#86868B]">加载中...</div>
        ) : reports.length === 0 ? (
          <div className="text-center py-16 text-[#86868B]">暂无报告记录</div>
        ) : (
          <div className="bg-white rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#E8E8ED]">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#86868B] uppercase tracking-wider">报告名称</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-[#86868B] uppercase tracking-wider">生成日期</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-[#86868B] uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E8ED]">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-[#F5F5F7] transition-colors">
                    <td className="px-6 py-4 text-sm text-[#1D1D1F]">{report.report_title}</td>
                    <td className="px-6 py-4 text-sm text-[#86868B]">{formatDate(report.created_at)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => viewReport(report)}
                          className="p-2 text-[#0071E3] hover:bg-[#0071E3]/10 rounded-lg transition-colors"
                          title="查看"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => downloadWord(report)}
                          className="p-2 text-[#34C759] hover:bg-[#34C759]/10 rounded-lg transition-colors"
                          title="下载Word"
                        >
                          <FileDown className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteReport(report.id)}
                          className="p-2 text-[#FF3B30] hover:bg-[#FF3B30]/10 rounded-lg transition-colors"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
