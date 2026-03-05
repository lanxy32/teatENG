import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取报告列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    
    const client = getSupabaseClient();
    
    let query = client
      .from('reports')
      .select('id, company_name, report_title, created_at')
      .order('created_at', { ascending: false });
    
    // 如果有搜索关键词
    if (search) {
      // 判断是否是日期格式（YYYY-MM-DD、YYYY-MM、YYYY）
      const datePatterns = [
        /^\d{4}-\d{2}-\d{2}$/,  // 2026-03-02
        /^\d{4}-\d{2}$/,         // 2026-03
        /^\d{4}$/                // 2026
      ];
      
      const isDateSearch = datePatterns.some(pattern => pattern.test(search));
      
      if (isDateSearch) {
        // 日期范围查询
        let startDate: string;
        let endDate: string;
        
        if (/^\d{4}-\d{2}-\d{2}$/.test(search)) {
          // 完整日期：2026-03-02
          startDate = `${search}T00:00:00.000Z`;
          endDate = `${search}T23:59:59.999Z`;
        } else if (/^\d{4}-\d{2}$/.test(search)) {
          // 年月：2026-03
          const [year, month] = search.split('-');
          const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
          startDate = `${search}-01T00:00:00.000Z`;
          endDate = `${search}-${lastDay}T23:59:59.999Z`;
        } else {
          // 年份：2026
          startDate = `${search}-01-01T00:00:00.000Z`;
          endDate = `${search}-12-31T23:59:59.999Z`;
        }
        
        query = query.gte('created_at', startDate).lte('created_at', endDate);
      } else {
        // 文本模糊匹配（报告名称、公司名称）
        query = query.or(`company_name.ilike.%${search}%,report_title.ilike.%${search}%`);
      }
    }
    
    const { data, error } = await query.limit(100);
    
    if (error) {
      console.error('获取报告列表失败:', error);
      return NextResponse.json({ error: '获取报告列表失败' }, { status: 500 });
    }
    
    return NextResponse.json({ reports: data });
  } catch (error) {
    console.error('API错误:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// 保存报告
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { company_name, report_title, report_content, company_website, company_intro } = body;
    
    if (!company_name || !report_content) {
      return NextResponse.json({ error: '缺少必要参数' }, { status: 400 });
    }
    
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('reports')
      .insert({
        company_name,
        report_title: report_title || `${company_name}尽职调查报告`,
        report_content,
        company_website,
        company_intro,
      })
      .select('id')
      .single();
    
    if (error) {
      console.error('保存报告失败:', error);
      return NextResponse.json({ error: '保存报告失败' }, { status: 500 });
    }
    
    return NextResponse.json({ success: true, id: data.id });
  } catch (error) {
    console.error('API错误:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}

// 删除报告
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: '缺少报告ID' }, { status: 400 });
    }
    
    const client = getSupabaseClient();
    
    const { error } = await client
      .from('reports')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('删除报告失败:', error);
      return NextResponse.json({ error: '删除报告失败' }, { status: 500 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API错误:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
