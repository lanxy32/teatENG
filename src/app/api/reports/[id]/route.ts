import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 获取单个报告详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json({ error: '缺少报告ID' }, { status: 400 });
    }
    
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('reports')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error('获取报告详情失败:', error);
      return NextResponse.json({ error: '报告不存在' }, { status: 404 });
    }
    
    return NextResponse.json({ report: data });
  } catch (error) {
    console.error('API错误:', error);
    return NextResponse.json({ error: '服务器错误' }, { status: 500 });
  }
}
