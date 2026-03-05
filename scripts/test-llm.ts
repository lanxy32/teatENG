/**
 * LLM API 测试脚本
 * 使用方式：npx tsx scripts/test-llm.ts
 * 
 * 注意：API Key 应通过环境变量配置，不要硬编码在代码中
 */

import { LLMClient, Config } from 'coze-coding-dev-sdk';

async function testLLM() {
  console.log('🚀 开始测试 LLM API...\n');

  // 配置对象 - API Key 从环境变量自动加载
  const config = new Config();
  const client = new LLMClient(config);

  // 测试消息
  const messages = [
    { 
      role: 'system' as const, 
      content: '你是一个专业的投资分析师，请用简洁的语言回答问题。' 
    },
    { 
      role: 'user' as const, 
      content: '请简要介绍什么是尽职调查，包括其主要目的和核心内容。' 
    },
  ];

  console.log('📝 发送请求中...\n');
  console.log('─'.repeat(50));

  try {
    // 流式调用
    const stream = client.stream(messages, {
      model: 'kimi-k2-5-260127',
      temperature: 0.6,
    });

    // 处理流式输出
    for await (const chunk of stream) {
      if (chunk.content) {
        process.stdout.write(chunk.content.toString());
      }
    }

    console.log('\n' + '─'.repeat(50));
    console.log('\n✅ LLM API 测试成功！');

  } catch (error) {
    console.error('\n❌ LLM API 测试失败:', error);
    console.log('\n可能的原因：');
    console.log('1. API Key 未配置或无效');
    console.log('2. 网络连接问题');
    console.log('3. API 服务暂时不可用');
  }
}

// 执行测试
testLLM();
