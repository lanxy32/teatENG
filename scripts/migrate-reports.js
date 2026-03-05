/**
 * 历史报告数据迁移脚本
 * 从本地数据库读取数据并插入到部署环境
 */

const { createClient } = require('@supabase/supabase-js');

// 本地数据库配置（开发环境）
const localSupabaseUrl = process.env.LOCAL_SUPABASE_URL || process.env.COZE_SUPABASE_URL;
const localSupabaseKey = process.env.LOCAL_SUPABASE_KEY || process.env.COZE_SUPABASE_ANON_KEY;

// 部署环境数据库配置（生产环境）
// 注意：需要设置 DEPLOY_SUPABASE_URL 和 DEPLOY_SUPABASE_KEY 环境变量
const deploySupabaseUrl = process.env.DEPLOY_SUPABASE_URL;
const deploySupabaseKey = process.env.DEPLOY_SUPABASE_KEY;

if (!localSupabaseUrl || !localSupabaseKey) {
  console.error('错误：缺少本地 Supabase 环境变量');
  process.exit(1);
}

if (!deploySupabaseUrl || !deploySupabaseKey) {
  console.error('错误：缺少部署环境 Supabase 环境变量');
  console.error('请设置 DEPLOY_SUPABASE_URL 和 DEPLOY_SUPABASE_KEY');
  process.exit(1);
}

const localSupabase = createClient(localSupabaseUrl, localSupabaseKey);
const deploySupabase = createClient(deploySupabaseUrl, deploySupabaseKey);

async function migrate() {
  console.log('开始迁移历史报告数据...');
  console.log(`本地数据库: ${localSupabaseUrl}`);
  console.log(`部署数据库: ${deploySupabaseUrl}\n`);
  
  // 1. 从本地数据库读取所有报告
  console.log('1. 正在从本地数据库读取数据...');
  const { data: reports, error: fetchError } = await localSupabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (fetchError) {
    console.error('读取本地数据失败:', fetchError.message);
    process.exit(1);
  }
  
  if (!reports || reports.length === 0) {
    console.log('本地数据库没有报告数据');
    process.exit(0);
  }
  
  console.log(`✓ 读取到 ${reports.length} 条报告记录\n`);
  
  // 2. 插入到部署环境数据库
  console.log('2. 正在插入到部署环境数据库...');
  let success = 0;
  let failed = 0;
  let skipped = 0;
  
  for (const report of reports) {
    try {
      // 检查是否已存在
      const { data: existing } = await deploySupabase
        .from('reports')
        .select('id')
        .eq('id', report.id)
        .single();
      
      if (existing) {
        console.log(`⊘ 跳过（已存在）: ${report.company_name} (${report.created_at})`);
        skipped++;
        continue;
      }
      
      // 插入数据
      const { error: insertError } = await deploySupabase
        .from('reports')
        .insert(report);
      
      if (insertError) {
        console.error(`✗ 插入失败 ${report.id}:`, insertError.message);
        failed++;
      } else {
        console.log(`✓ 已插入: ${report.company_name} (${report.created_at})`);
        success++;
      }
    } catch (err) {
      console.error(`✗ 异常 ${report.id}:`, err);
      failed++;
    }
  }
  
  console.log('\n========================================');
  console.log('迁移完成:');
  console.log(`总计: ${reports.length} 条`);
  console.log(`成功: ${success} 条`);
  console.log(`跳过: ${skipped} 条（已存在）`);
  console.log(`失败: ${failed} 条`);
  console.log('========================================');
}

migrate().catch(err => {
  console.error('迁移过程出错:', err);
  process.exit(1);
});
