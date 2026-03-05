/**
 * 历史报告数据迁移脚本 - 直接执行版
 * 使用方法：
 * 1. 确保本地和部署环境都使用相同的 COZE_SUPABASE_URL 和 COZE_SUPABASE_ANON_KEY
 * 2. 运行: node scripts/migrate-to-deploy.js
 */

const { createClient } = require('@supabase/supabase-js');

// 从环境变量读取配置
const supabaseUrl = process.env.COZE_SUPABASE_URL;
const supabaseKey = process.env.COZE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 错误：缺少环境变量 COZE_SUPABASE_URL 或 COZE_SUPABASE_ANON_KEY');
  console.error('请确保这些环境变量已设置');
  process.exit(1);
}

console.log('📦 历史报告数据导出工具');
console.log('='.repeat(50));
console.log(`数据库: ${supabaseUrl}`);
console.log('');

const supabase = createClient(supabaseUrl, supabaseKey);

async function exportReports() {
  console.log('📥 正在从数据库读取报告...');
  
  const { data: reports, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('❌ 读取失败:', error.message);
    process.exit(1);
  }
  
  if (!reports || reports.length === 0) {
    console.log('⚠️ 数据库中没有报告数据');
    process.exit(0);
  }
  
  console.log(`✅ 读取到 ${reports.length} 条报告\n`);
  
  // 导出为 JSON 文件
  const fs = require('fs');
  const outputPath = '/workspace/projects/scripts/reports-data.json';
  
  fs.writeFileSync(outputPath, JSON.stringify(reports, null, 2));
  console.log(`💾 数据已导出到: ${outputPath}`);
  console.log('');
  
  // 显示数据摘要
  console.log('📋 数据摘要:');
  console.log('-'.repeat(50));
  reports.forEach((r, i) => {
    const contentLength = r.report_content ? r.report_content.length : 0;
    console.log(`${i + 1}. ${r.company_name}`);
    console.log(`   时间: ${r.created_at}`);
    console.log(`   内容长度: ${contentLength.toLocaleString()} 字符`);
    console.log(`   ID: ${r.id}`);
    console.log('');
  });
  
  return reports;
}

exportReports().catch(err => {
  console.error('❌ 执行出错:', err);
  process.exit(1);
});
