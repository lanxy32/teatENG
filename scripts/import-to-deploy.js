/**
 * 部署环境数据导入脚本
 * 使用方法：
 * 1. 将 scripts/reports-data.json 上传到部署环境
 * 2. 设置环境变量：
 *    export COZE_SUPABASE_URL="部署环境的Supabase URL"
 *    export COZE_SUPABASE_ANON_KEY="部署环境的Supabase Key"
 * 3. 运行：node scripts/import-to-deploy.js
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = process.env.COZE_SUPABASE_URL;
const supabaseKey = process.env.COZE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ 错误：缺少环境变量 COZE_SUPABASE_URL 或 COZE_SUPABASE_ANON_KEY');
  process.exit(1);
}

console.log('📥 部署环境数据导入工具');
console.log('='.repeat(50));
console.log(`目标数据库: ${supabaseUrl}`);
console.log('');

const supabase = createClient(supabaseUrl, supabaseKey);

// 读取本地导出的数据
const dataPath = './reports-data.json';
if (!fs.existsSync(dataPath)) {
  console.error(`❌ 错误：找不到数据文件 ${dataPath}`);
  console.error('请确保已将 reports-data.json 上传到部署环境');
  process.exit(1);
}

const reports = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

async function importReports() {
  console.log(`📦 准备导入 ${reports.length} 条报告记录\n`);
  
  let success = 0;
  let failed = 0;
  let skipped = 0;
  
  for (let i = 0; i < reports.length; i++) {
    const report = reports[i];
    console.log(`[${i + 1}/${reports.length}] ${report.company_name} (${report.created_at})`);
    
    try {
      // 检查是否已存在
      const { data: existing } = await supabase
        .from('reports')
        .select('id')
        .eq('id', report.id)
        .single();
      
      if (existing) {
        console.log(`   ⊘ 跳过（已存在）`);
        skipped++;
        continue;
      }
      
      // 插入数据
      const { error } = await supabase
        .from('reports')
        .insert(report);
      
      if (error) {
        console.error(`   ✗ 失败: ${error.message}`);
        failed++;
      } else {
        console.log(`   ✓ 成功导入`);
        success++;
      }
    } catch (err) {
      console.error(`   ✗ 异常: ${err.message}`);
      failed++;
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('导入完成:');
  console.log(`总计: ${reports.length} 条`);
  console.log(`成功: ${success} 条`);
  console.log(`跳过: ${skipped} 条（已存在）`);
  console.log(`失败: ${failed} 条`);
  console.log('='.repeat(50));
}

importReports().catch(err => {
  console.error('❌ 执行出错:', err);
  process.exit(1);
});
