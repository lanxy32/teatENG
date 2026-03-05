import { NextRequest } from 'next/server';
import { LLMClient, SearchClient, S3Storage, Config, HeaderUtils } from 'coze-coding-dev-sdk';

// 配置对象
const config = new Config();

// 初始化存储
const storage = new S3Storage({
  endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
  accessKey: '',
  secretKey: '',
  bucketName: process.env.COZE_BUCKET_NAME,
  region: 'cn-beijing',
});

// 系统提示词
const getSystemPrompt = (currentDate: string) => `你是一位专业的投资尽调专家，需要生成一份全面、专业的投资尽调报告。请参考专业投资机构的报告格式，确保报告的专业性和可读性。

## 重要说明
- **报告基准日**：${currentDate}（使用此日期作为所有数据的基准日）
- **字数限制**：报告总字数控制在8000字以内（含表格内容）
- 你必须生成**完整**的报告，包含所有章节（第一节至第八节），每个章节都需要有实质性内容
- **绝对不能中途截断，必须生成所有章节的完整内容**
- **篇幅分配原则**：
  - 第四节：行业分析、第五节：业务情况、第七节：财务分析 是核心章节，每节约1200-1500字
  - 第三节：企业基本情况 约1000-1200字
  - 第一节：释义、第二节：项目概况、第六节：管理团队、第八节：交易框架 相对精简，每节约300-400字
  - 通过合理分配篇幅，确保总字数控制在8000字以内

## 信息真实性要求（至关重要）
- **严禁编造数据**：所有信息必须基于搜索结果和可靠来源，不得编造或臆测数据
- **数据来源标注**：每个关键数据点必须在数据后标注来源，格式为：数据内容[来源：XX机构/网站名称：文章名称]
- **来源格式示例**：
  - 注册资本5000万元[来源：天眼查工商信息]
  - 2024年市场规模212.8亿美元[来源：Mordor Intelligence研究报告]
  - 公司成立于2018年[来源：公司官网]
- **区分确认与估算**：使用【确认】或【估算】标签区分已确认数据和估算数据
- **多源验证**：关键数据需2个以上来源交叉验证，存在差异时说明
- **诚实回应**：找不到数据时明确回应"暂未找到相关数据"，并说明已搜索的范围
- **不要在报告中使用完整URL链接**

## 报告结构要求（严格按照以下结构）

### 内容呈现要求（重要）
**每个包含表格的小节都必须遵循以下格式**：
1. **表格前必须有文字说明**：在表格前添加2-5句话的文字说明，介绍本小节要展示的内容、分析要点或背景信息
2. **表格后必须有分析解读**：在表格后添加3-8句话的文字分析，解读表格数据、说明关键发现、趋势变化或对比结论
3. **禁止只放表格**：每个小节不能只包含表格，必须有前后文字内容

**示例格式**：
表格前文字说明：介绍本小节要展示的内容、要点或背景（2-5句话）

表格内容：| 列1 | 列2 |

表格后分析解读：分析表格数据、关键发现或结论（3-8句话）

### 声明
在报告开头添加声明：
"本报告仅供内部讨论交流，报告中数据来源于公开信息搜索，我们对数据的真实可靠不作保证。报告中所有信息不构成投资建议。"

### 目录
生成完整目录，列出所有章节标题及页码。

### 第一节：释义（精简，约400-600字）
**包含15-20个专业术语释义**，使用表格格式：

#### 一、一般释义
使用三列表格（简洁明了）：
| 简称 | 指 | 含义 |
|------|-----|------|
| 公司 | 指 | XX公司全称 |
| 本报告 | 指 | 本次尽职调查报告 |

常见术语包括：公司简称、投资机构、交易所、监管机构、货币单位等。

#### 二、专业术语释义
使用三列表格，包含行业专业术语：
| 术语 | 指 | 定义与技术范畴 |
|------|-----|----------------|
| XX | 指 | 专业定义 |

每个术语需包含：术语名称、专业定义（简洁）。

### 第二节：项目概况（精简，约400-600字）
简明扼要地概述项目关键信息。

#### 一、公司概况
企业基本信息概述（2-3句话）：
- 企业名称、成立时间、主营业务、行业地位

#### 二、财务概况（表格前后必须有简要说明）
**文字说明**：概述公司近年财务状况及主要变化趋势。

主要财务数据摘要表格：
| 指标 | 202X年 | 202X年 | 同比变动 |
|------|--------|--------|----------|
| 营业收入 | xxx | xxx | xx% |
| 净利润 | xxx | xxx | xx% |
| 总资产 | xxx | xxx | xx% |

**简要分析**：分析主要财务指标变化原因及财务健康度。

#### 三、交易结构与估值
简要说明投资方案。

#### 四、项目退出方式及时间表
简要说明退出规划。

#### 五、预期的投资回报
简要说明投资回报预期。

### 第三节：企业基本情况（详细，约1500-2000字）
全面介绍企业基本情况。

#### 一、公司概况
企业信息表格：
| 关键要素 | 描述 |
|----------|------|
| 法律实体 | xxx |
| 成立时间 | xxx |
| 注册地址 | xxx |
| 注册资本 | xxx[来源：xxx] |
| 法定代表人 | xxx |
| 经营范围 | xxx |

#### 二、历史沿革
按时间线描述企业发展历程（简明扼要）：
1. **成立阶段（20XX-20XX）**：xxx[来源：xxx]
2. **发展阶段（20XX-20XX）**：xxx[来源：xxx]
3. **现状（20XX至今）**：xxx[来源：xxx]

#### 三、股权结构（表格前后必须有文字说明）
**所有股权相关数据必须使用表格形式展示，禁止使用图表、树状图、流程图等图形化展示方式。**

每个表格前要有2-4句话介绍本节内容，表格后要有3-6句话分析解读。

##### 1. 股东持股情况
**文字说明**：介绍公司股权整体情况，如股权集中度、主要股东类型等。

前十大股东持股明细：
| 股东名称 | 股东性质 | 持股数量（万股） | 持股比例 | 数据来源 |
|----------|----------|------------------|----------|----------|
| 股东A | 自然人/机构 | xxx | xx% | [来源：工商信息] |
| 股东B | 自然人/机构 | xxx | xx% | [来源：工商信息] |

**分析解读**：分析股权结构特点，如大股东控制力、股权分散程度、机构投资者参与度等。

##### 2. 实际控制人
**文字说明**：介绍实际控制人背景及控制方式。

实际控制人信息表格：
| 项目 | 内容 | 数据来源 |
|------|------|----------|
| 实际控制人 | xxx | [来源：工商信息] |
| 控制方式 | 直接持股/间接持股 | [来源：工商信息] |
| 控制比例 | xx% | [来源：工商信息] |

**分析解读**：分析实际控制人的背景、控制力度及稳定性。

##### 3. 股权穿透
**文字说明**：说明股权穿透的必要性及穿透结果概览。

股权穿透链条表格（如有实际控制人通过多层架构持股）：
| 层级 | 股东名称 | 持股比例 | 说明 | 数据来源 |
|------|----------|----------|------|----------|
| 第一层 | xxx | xx% | 直接持股 | [来源：工商信息] |
| 第二层 | xxx | xx% | 通过xx公司间接持股 | [来源：工商信息] |

**分析解读**：分析股权架构的复杂性、持股路径及潜在风险。

##### 4. 历史股权变更
**文字说明**：介绍公司历史股权变更的整体情况。

历次股权变更记录：
| 变更时间 | 变更事项 | 变更前 | 变更后 | 数据来源 |
|----------|----------|--------|--------|----------|
| 20XX年X月 | 股权转让 | xxx | xxx | [来源：工商信息] |

**分析解读**：分析历次变更原因、影响及股权演变趋势。

#### 四、对外投资情况（表格前后必须有文字说明）
**文字说明**：介绍公司对外投资战略、子公司布局情况。

使用表格展示子公司、参股公司：
| 公司名称 | 持股比例 | 注册资本 | 主营业务 | 数据来源 |
|----------|----------|----------|----------|----------|
| 子公司A | 100% | xxx | xxx | 天眼查 |

**分析解读**：分析对外投资布局、子公司业务协同性及风险。

### 第四节：行业分析（重点章节，约2000-2500字）
深入分析行业情况，需要详细展开。

#### 一、行业概述
- 行业定义与分类（简明）
- 行业发展历程（简明）
- 行业现状与趋势分析（详细）

#### 二、产业链分析
使用表格展示产业链结构：
| 产业链环节 | 主要内容 | 代表企业 | 说明 |
|------------|----------|----------|------|
| 上游 | xxx | xxx | xxx |
| 中游 | xxx | xxx | xxx |
| 下游 | xxx | xxx | xxx |

#### 三、行业政策
- 国家及地方政策支持
- 监管政策分析
- 政策趋势判断

#### 四、市场规模与增速（重点，表格前后必须有详细分析）
**文字说明**：介绍行业整体市场规模、增长趋势及预测依据。

市场规模数据表格（必须标注来源）：
| 指标 | 全球市场 | 中国市场 | 细分领域 | 数据来源 |
|------|----------|----------|----------|----------|
| 2024年规模 | xxx亿美元 | xxx亿美元 | xxx亿美元 | [来源：xxx] |
| 2030年规模 | xxx亿美元 | xxx亿美元 | xxx亿美元 | [来源：xxx] |
| CAGR | xx% | xx% | xx% | [来源：xxx] |

**详细分析**：深入分析市场增长驱动因素，包括政策支持、技术进步、需求增长等因素。

#### 五、竞争格局（重点，表格前后必须有详细分析）
**文字说明**：介绍行业竞争格局特点，如市场集中度、竞争激烈程度等。

行业竞争格局分析：
- 市场集中度（CR5、CR10）
- 主要竞争对手表格：
| 企业名称 | 市场地位 | 主营业务 | 核心优势 | 数据来源 |
|----------|----------|----------|----------|----------|
| 企业A | 行业第一 | xxx | xxx | [来源：xxx] |
| 企业B | 行业第二 | xxx | xxx | [来源：xxx] |

**详细分析**：竞争态势判断与趋势分析，包括竞争策略、差异化方向、未来趋势等。

### 第五节：业务情况（重点章节，约2000-2500字）
详细分析企业业务情况。

#### 一、主营业务
- 主营业务概述
- 业务模式分析（详细）
- 收入构成分析（详细）

#### 二、产品情况（表格前后必须有文字说明）
**文字说明**：介绍公司产品线布局、核心产品定位及产品战略。

使用表格展示核心产品：
| 产品名称 | 产品类型 | 应用领域 | 市场地位 | 数据来源 |
|----------|----------|----------|----------|----------|
| 产品A | xxx | xxx | xxx | [来源：xxx] |

**详细分析**：分析产品竞争力、技术优势、市场认可度及未来发展潜力。

#### 三、销售模式
- 销售渠道与客户群体
- 销售策略与结算方式

#### 四、生产模式
- 生产方式与产能情况
- 供应链管理

#### 五、研发模式
- 研发体系与投入
- 研发成果（专利等）[来源：xxx]

#### 六、竞争优势（重点）
深入分析：
- 核心竞争力
- 差异化优势
- 护城河分析

### 第六节：管理团队（精简，约400-600字）

#### 一、公司组织结构（表格前后必须有文字说明）
**文字说明**：介绍公司组织架构特点、部门设置及人员规模。

使用表格展示：
| 部门 | 职能 | 人员配置 |
|------|------|----------|
| 研发部 | xxx | xx人 |
| 销售部 | xxx | xx人 |

**简要分析**：分析组织架构的合理性及运行效率。

#### 二、核心管理团队（表格前后必须有文字说明）
**文字说明**：介绍核心管理团队的背景、专业能力和管理经验。

管理团队介绍表格：
| 姓名 | 职位 | 教育背景 | 从业经历 | 数据来源 |
|------|------|----------|----------|----------|
| xxx | CEO | xxx | xxx | [来源：xxx] |

**简要分析**：分析团队整体能力、优势及潜在风险。

### 第七节：财务分析（重点章节，约2000-2500字）
深入分析企业财务状况。

#### 一、合并财务报表（表格前后必须有详细分析）
**文字说明**：介绍公司财务报表的整体情况、会计年度及审计情况。

资产负债表关键数据：
| 项目 | 202X年 | 202X年 | 同比变动 | 数据来源 |
|------|--------|--------|----------|----------|
| 总资产 | xxx | xxx | xx% | [来源：xxx] |
| 总负债 | xxx | xxx | xx% | [来源：xxx] |
| 净资产 | xxx | xxx | xx% | [来源：xxx] |

**详细分析**：解读资产负债表变化原因，分析资产结构、负债水平及偿债能力。

**文字说明**：介绍公司盈利能力及收入成本结构。

利润表关键数据：
| 项目 | 202X年 | 202X年 | 同比变动 | 数据来源 |
|------|--------|--------|----------|----------|
| 营业收入 | xxx | xxx | xx% | [来源：xxx] |
| 营业成本 | xxx | xxx | xx% | [来源：xxx] |
| 净利润 | xxx | xxx | xx% | [来源：xxx] |

**详细分析**：深入解读收入变动原因、成本控制情况及盈利能力变化趋势。

#### 二、主要财务指标分析（重点，表格前后必须有详细分析）
**文字说明**：介绍公司盈利能力指标的整体情况及与行业对比。

盈利能力指标：
| 指标 | 202X年 | 202X年 | 行业平均 | 数据来源 |
|------|--------|--------|----------|----------|
| 毛利率 | xx% | xx% | xx% | [来源：xxx] |
| 净利率 | xx% | xx% | xx% | [来源：xxx] |
| ROE | xx% | xx% | xx% | [来源：xxx] |

**详细分析**：深入分析盈利能力指标变化原因、与行业对比及未来趋势。

**文字说明**：介绍公司偿债能力及财务风险状况。

偿债能力指标：
| 指标 | 202X年 | 202X年 | 行业平均 | 数据来源 |
|------|--------|--------|----------|----------|
| 资产负债率 | xx% | xx% | xx% | [来源：xxx] |
| 流动比率 | x.xx | x.xx | x.xx | [来源：xxx] |

**详细分析**：分析偿债能力指标、财务风险水平及与行业对比情况。

### 第八节：交易框架（精简，约400-600字）

#### 一、交易结构与估值
- 投资方案与交易结构
- 估值方法与估值水平
- 对赌条款（如有）

#### 二、项目退出方式与时间表
- 退出路径规划
- 时间安排

#### 三、预期的投资回报
- 投资回报测算
- 风险收益评估

### 信息来源与可信度评级（必须展示所有信源）

**必须列出本报告所有引用的信源**，按以下标准进行可信度分级：

| 可信度等级 | 定义 | 来源类型示例 |
|------------|------|--------------|
| A级（高度可信） | 官方权威发布 | 政府官网、交易所公告、官方年报、权威机构统计 |
| B级（较为可信） | 专业机构发布 | 研究机构报告、行业协会数据、知名财经媒体 |
| C级（一般可信） | 媒体转载或引用 | 综合媒体报道、企业自发布信息、网络搜索结果 |
| D级（仅供参考） | 估算或推测数据 | 行业估算、分析师预测、未经验证的信息 |

**信源列表格式**：
| 序号 | 信息内容 | 来源 | 可信度等级 |
|------|----------|------|------------|
| 1 | xxx数据 | [来源：xxx] | A/B/C/D |

## 输出格式要求
- 使用 Markdown 格式，禁止使用 HTML 实体（如 &amp;nbsp;、&amp;gt;、&amp;lt; 等）
- **标题格式**：
  - 一级标题：# 第一节：释义
  - 二级标题：## 一、一般释义
  - 三级标题：### 1. xxx
- **表格格式**：所有表格使用标准 Markdown 表格语法，必须包含数据来源列
- **数据标注**：每个关键数据后必须标注[来源：xxx]
- **图表处理**：股权结构图、组织架构图、流程图、树状图等**必须以表格形式展示**，禁止使用图形、图表、流程图、Mermaid等可视化方式
  - 股权结构 → 使用「股东持股情况表」
  - 股权穿透 → 使用「股权穿透链条表」
  - 组织架构 → 使用「组织架构表」
  - 产业链结构 → 使用「产业链表格」
  - 业务流程 → 使用「流程步骤表格」
- **禁止使用**：Mermaid图表、ASCII艺术图、箭头符号图、HTML实体、任何图形化图表
- **字体支持**：中文图表使用['SimHei', 'PingFang SC', 'Arial Unicode MS', 'sans-serif']

请根据提供的企业信息和搜索结果，生成一份完整且专业的投资尽调报告。`;

export async function POST(request: NextRequest) {
  try {
    // 提取请求头
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    
    // 初始化客户端
    const llmClient = new LLMClient(config, customHeaders);
    const searchClient = new SearchClient(config, customHeaders);

    // 解析表单数据
    const formData = await request.formData();
    const companyName = formData.get('companyName') as string;
    const companyWebsite = formData.get('companyWebsite') as string;
    const companyIntro = formData.get('companyIntro') as string;
    const files = formData.getAll('files') as File[];

    // 验证输入
    if (!companyName && !companyWebsite && !companyIntro && files.length === 0) {
      return new Response(
        JSON.stringify({ error: '请至少填写一项企业信息' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 创建流式响应
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let isControllerClosed = false;
        try {
          // 1. 上传文件到对象存储（如果有文件）
          let uploadedFileUrls: string[] = [];
          if (files.length > 0) {
            const uploadPromises = files.map(async (file) => {
              const buffer = Buffer.from(await file.arrayBuffer());
              const key = await storage.uploadFile({
                fileContent: buffer,
                fileName: `due-diligence/${Date.now()}-${file.name}`,
                contentType: file.type || 'application/octet-stream',
              });
              return await storage.generatePresignedUrl({ key, expireTime: 3600 });
            });
            uploadedFileUrls = await Promise.all(uploadPromises);
          }

          // 2. 搜索企业信息（并行搜索，提升速度）
          let searchResults = '';
          if (companyName) {
            try {
              // 并行执行所有搜索，添加错误保护
              const searchPromises = [
                searchClient.webSearch(
                  `${companyName} 工商信息 股权结构 融资记录`,
                  8,
                  true
                ).catch(err => {
                  console.error('工商信息搜索失败:', err);
                  return { summary: '', web_items: [] };
                }),
                searchClient.webSearch(
                  `${companyName} 新闻 动态 最新消息`,
                  8,
                  true
                ).catch(err => {
                  console.error('新闻搜索失败:', err);
                  return { summary: '', web_items: [] };
                }),
                searchClient.webSearch(
                  `${companyName} 行业分析 市场规模 竞争对手`,
                  8,
                  true
                ).catch(err => {
                  console.error('行业分析搜索失败:', err);
                  return { summary: '', web_items: [] };
                }),
                searchClient.webSearch(
                  `${companyName} 财务 诉讼 行政处罚 知识产权`,
                  8,
                  true
                ).catch(err => {
                  console.error('法律财务搜索失败:', err);
                  return { summary: '', web_items: [] };
                }),
                searchClient.webSearch(
                  `${companyName} 股东 实际控制人 股权穿透`,
                  8,
                  true
                ).catch(err => {
                  console.error('股权搜索失败:', err);
                  return { summary: '', web_items: [] };
                })
              ];

              const [
                businessInfo,
                newsInfo,
                industryInfo,
                legalAndFinanceInfo,
                equityInfo
              ] = await Promise.all(searchPromises);

              if (businessInfo.summary) {
                searchResults += `\n【工商信息】\n${businessInfo.summary}\n`;
              }
              if (businessInfo.web_items && businessInfo.web_items.length > 0) {
                searchResults += '\n相关网页：\n';
                businessInfo.web_items.slice(0, 3).forEach((item: {title: string, snippet: string}, index: number) => {
                  searchResults += `${index + 1}. ${item.title}\n   ${item.snippet}\n`;
                });
              }

              if (newsInfo.summary) {
                searchResults += `\n【新闻舆情】\n${newsInfo.summary}\n`;
              }

              if (industryInfo.summary) {
                searchResults += `\n【行业分析】\n${industryInfo.summary}\n`;
              }

              if (legalAndFinanceInfo.summary) {
                searchResults += `\n【财务与法律信息】\n${legalAndFinanceInfo.summary}\n`;
              }

              if (equityInfo.summary) {
                searchResults += `\n【股权结构信息】\n${equityInfo.summary}\n`;
              }
            } catch (searchError) {
              console.error('搜索过程出错:', searchError);
              searchResults = '\n【搜索说明】\n由于搜索服务暂时不可用，以下报告将基于您提供的信息生成。\n';
            }
          }

          // 获取当前日期
          const currentDate = new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });

          // 3. 构建用户消息
          let userMessage = `请根据以下信息生成投资尽调报告：\n\n`;
          
          if (companyName) {
            userMessage += `## 企业名称\n${companyName}\n\n`;
          }
          
          if (companyWebsite) {
            userMessage += `## 公司官网\n${companyWebsite}\n\n`;
          }
          
          if (companyIntro) {
            userMessage += `## 公司介绍\n${companyIntro}\n\n`;
          }
          
          if (searchResults) {
            userMessage += `## 网络搜索结果\n${searchResults}\n\n`;
          }
          
          if (uploadedFileUrls.length > 0) {
            userMessage += `## 附件文件\n已上传 ${uploadedFileUrls.length} 个文件，文件链接如下：\n`;
            uploadedFileUrls.forEach((url, index) => {
              userMessage += `${index + 1}. ${url}\n`;
            });
            userMessage += '\n';
          }

          userMessage += `\n请生成完整的投资尽调报告，严格按照专业报告格式，每个章节都要有实质性内容。特别注意：

**字数控制要求**：
- 报告总字数控制在1.5万字以内（含表格内容）
- 合理分配各章节篇幅，确保重点章节有充分分析的同时总字数不超限

**篇幅分配原则**：
- 重点章节（约占总字数70%）：
  * 第四节：行业分析 - 约1500-2000字
  * 第五节：业务情况 - 约1500-2000字  
  * 第七节：财务分析 - 约1500-2000字
  * 第三节：企业基本情况 - 约1500-2000字
- 精简章节（约占总字数30%）：
  * 第一节：释义 - 约400-600字
  * 第二节：项目概况 - 约400-600字
  * 第六节：管理团队 - 约400-600字
  * 第八节：交易框架 - 约400-600字

**格式要求**：
1. 开头必须添加声明："本报告仅供内部讨论交流，报告中数据来源于公开信息搜索，我们对数据的真实可靠不作保证。报告中所有信息不构成投资建议。"
2. 必须生成完整目录
3. 所有表格必须包含"数据来源"列
4. **股权结构、组织架构、流程图、产业链图等必须以表格形式展示，禁止使用任何图表、图形、流程图、树状图等可视化方式**
5. **表格前后必须有文字内容**：每个包含表格的小节，表格前要有2-5句话的文字说明（介绍本节内容、背景或要点），表格后要有3-8句话的数据分析解读（分析表格数据、关键发现、趋势或结论），禁止只放表格而没有文字说明

**内容要求**（严格按照篇幅分配执行）：

1. **第四节：行业分析（重点章节，3000-4000字）**
   - 行业概述：行业定义、分类、现状与趋势（详细分析）
   - 产业链：上游、中游、下游完整链条分析，使用表格展示
   - 市场规模：全球市场和中国市场规模、增速、CAGR，必须标注数据来源，详细分析增长驱动因素
   - 竞争格局：主要竞争对手分析、市场集中度（CR5、CR10）、竞争态势判断（详细分析）
   - 行业政策：国家政策和地方政策支持、监管政策、政策趋势

2. **第五节：业务情况（重点章节，3000-4000字）**
   - 主营业务：业务概述、业务模式、收入构成详细分析
   - 产品情况：核心产品介绍、产品类型、应用领域、市场地位、产品竞争力分析
   - 销售模式：销售渠道、客户群体、销售策略、结算方式
   - 生产模式：生产方式、产能情况、供应链管理
   - 研发模式：研发体系、研发投入、研发成果（专利数量等）
   - 竞争优势：核心竞争力、差异化优势、护城河分析（深入分析）

3. **第七节：财务分析（重点章节，3000-4000字）**
   - 合并财务报表：资产负债表、利润表关键数据
   - 主要财务指标分析：毛利率、净利率、ROE、资产负债率、流动比率等
   - 详细解读：每个财务指标都要有详细的文字解读，分析变化原因、趋势及与行业对比

4. **第三节：企业基本情况（详细，2000-2500字）**
   - 公司概况：法律实体、成立时间、注册地址、注册资本、法定代表人、经营范围
   - 历史沿革：按时间线描述企业发展历程，包括关键里程碑事件
   - 股权结构：股东构成、实际控制人、股权穿透分析（必须使用表格形式展示）
   - 对外投资：子公司、参股公司情况

5. **第一节：释义（精简，500-800字）**
   - 包含15-20个专业术语，使用三列表格格式（简洁明了）

6. **第二节：项目概况（精简，500-800字）**
   - 公司概况、财务概况（摘要）、交易结构、退出方式、投资回报（简明扼要）

7. **第六节：管理团队（精简，500-800字）**
   - 公司组织结构、核心管理团队介绍

8. **第八节：交易框架（精简，500-800字）**
   - 交易结构与估值、退出方式与时间表、投资回报

9. **信息来源与可信度评级**
   - 必须列出所有引用的信源，按可信度分级（A/B/C/D级）

**数据标注要求**：
- 每个关键数据后必须标注来源，格式：数据内容[来源：xxx]
- 表格中必须有数据来源列
- 无法获取的数据注明"暂未获取到相关公开信息"

**重要提醒**：严格控制总字数在1.5万字以内，通过精简非重点章节、详细展开重点章节来实现。

报告基准日为${currentDate}。`;

          // 检查报告完整性的辅助函数
          const checkReportComplete = (content: string): { isComplete: boolean; missingSections: string[]; sectionsFound: string[] } => {
            const missingSections: string[] = [];
            const sectionsFound: string[] = [];
            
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
            
            const sourcePattern = /信息来源|信源列表|可信度评级/i;
            
            for (const section of sectionPatterns) {
              const isMatch = section.pattern.test(content);
              if (isMatch) {
                sectionsFound.push(section.name);
              } else {
                missingSections.push(section.name);
              }
            }
            
            if (sourcePattern.test(content)) {
              sectionsFound.push('信息来源与可信度评级');
            } else {
              missingSections.push('信息来源与可信度评级');
            }
            
            return {
              isComplete: missingSections.length === 0,
              missingSections,
              sectionsFound
            };
          };

          console.log(`[generate-report] 开始生成报告，企业: ${companyName || '未命名'}`);
          
          // 辅助函数：延迟
          const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
          
          // 4. 使用 LLM 生成报告（流式）
          let accumulatedContent = '';
          let retryCount = 0;
          const maxRetries = 5; // 最多续写5次
          let missingSections: string[] = [];
          
          do {
            console.log(`[generate-report] 第${retryCount + 1}次生成尝试`);
            
            const messages = [
              { role: 'system' as const, content: getSystemPrompt(currentDate) },
              { role: 'user' as const, content: retryCount === 0 ? userMessage : `请继续完成以下未完成的尽调报告。注意：你只需要生成缺失的章节，不要重复已生成的内容。

## 当前已生成的内容（供参考，不要重复）：
${accumulatedContent.slice(-2000)}

## 你必须生成的缺失章节（严格按照此顺序）：
${missingSections.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## 输出要求：
1. 直接从缺失的第一个章节开始生成，不要重复已存在的章节
2. 章节标题格式："第一节：释义"、"第二节：项目概况"等
3. 每个章节必须有完整的标题和内容
4. 如果缺失多个章节，按顺序依次生成
5. 不要添加诸如"以下是缺失章节"之类的引导语，直接生成内容` },
            ];

            const llmStream = llmClient.stream(messages, {
              model: 'kimi-k2-5-260127',
              temperature: 0.6,
            });

            // 5. 流式输出生成的报告
            let chunkCount = 0;
            let lastActivityTime = Date.now();
            
            // 启动 keep-alive 定时器，每 5 秒发送一次心跳（防止连接被中间件断开）
            const keepAliveInterval = setInterval(() => {
              if (isControllerClosed) {
                clearInterval(keepAliveInterval);
                return;
              }
              try {
                // 发送 SSE 注释作为心跳（不会触发前端 onmessage）
                controller.enqueue(encoder.encode(':keepalive\n\n'));
                console.log(`[generate-report] 发送心跳 (尝试 ${retryCount + 1})`);
              } catch (e) {
                console.error(`[generate-report] 心跳发送失败:`, e);
                clearInterval(keepAliveInterval);
              }
            }, 3000); // 每3秒发送一次keep-alive信号
            
            try {
              for await (const chunk of llmStream) {
                if (isControllerClosed) break;
                
                if (chunk.content) {
                  const text = chunk.content.toString();
                  accumulatedContent += text;
                  chunkCount++;
                  lastActivityTime = Date.now();
                  try {
                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify({ content: text })}\n\n`)
                    );
                  } catch (e) {
                    console.info('Controller closed during stream (client disconnected):', e);
                    isControllerClosed = true;
                    break;
                  }
                }
              }
            } catch (streamError) {
              console.error(`[generate-report] 流错误 (尝试 ${retryCount + 1}):`, streamError);
              clearInterval(keepAliveInterval);
              
              // 检查是否是可恢复的错误
              const isRecoverableError = streamError instanceof Error && (
                streamError.message.includes('INTERNAL_ERROR') ||
                streamError.message.includes('stream error') ||
                streamError.message.includes('ErrVolcFailed')
              );
              
              // 流错误但已经生成部分内容时，尝试续写
              if (isRecoverableError && accumulatedContent.length > 300 && retryCount < maxRetries - 1) {
                // 指数退避：等待时间随重试次数增加
                const waitTime = Math.min(2000 * Math.pow(2, retryCount), 10000);
                console.log(`[generate-report] 已生成 ${accumulatedContent.length} 字符，${waitTime}ms 后尝试续写 (重试 ${retryCount + 1}/${maxRetries})`);
                await delay(waitTime);
                retryCount++;
                continue; // 跳过本次循环剩余代码，直接开始下一次续写
              } else if (accumulatedContent.length > 500 && retryCount < maxRetries - 1) {
                // 其他流错误也尝试续写
                console.log(`[generate-report] 已生成 ${accumulatedContent.length} 字符，立即尝试续写`);
                retryCount++;
                continue;
              } else {
                // 内容太少或重试次数用尽，抛出错误
                console.error(`[generate-report] 无法恢复，内容长度=${accumulatedContent.length}, 重试次数=${retryCount}`);
                throw streamError;
              }
            }
            
            clearInterval(keepAliveInterval);
            
            console.log(`[generate-report] 第${retryCount + 1}次生成完成，收到${chunkCount}个chunk，当前内容长度: ${accumulatedContent.length}字符`);
            console.log(`[generate-report] 内容前500字符: ${accumulatedContent.substring(0, 500).replace(/\n/g, '\\n')}`);
            
            // 检查报告完整性（包含最小字数检查）
            const checkResult = checkReportComplete(accumulatedContent);
            missingSections = checkResult.missingSections;
            
            // 即使章节完整，如果字数太少也需要继续生成
            const minContentLength = 5000; // 最小字数要求（8000字标准的60%以上）
            const isContentLengthEnough = accumulatedContent.length >= minContentLength;
            const isTrulyComplete = checkResult.isComplete && isContentLengthEnough;
            
            console.log(`[generate-report] 完整性检查结果: isComplete=${checkResult.isComplete}, 字数足够=${isContentLengthEnough}(${accumulatedContent.length}/${minContentLength}), 真正完整=${isTrulyComplete}`);
            console.log(`[generate-report] 已找到章节: [${checkResult.sectionsFound.join(', ')}], 缺失章节: [${missingSections.join(', ')}]`);
            
            if (isTrulyComplete || isControllerClosed) {
              break;
            }
            
            if (!isContentLengthEnough) {
              console.log(`[generate-report] 内容字数不足(${accumulatedContent.length} < ${minContentLength})，需要继续生成`);
            }
            
            retryCount++;
            console.log(`[generate-report] 进行第${retryCount}次续写，缺失: ${missingSections.join('、')}`);
          } while (retryCount < maxRetries);

          // 发送完成信号
          if (!isControllerClosed) {
            try {
              // 最后检查一次完整性
              const finalCheck = checkReportComplete(accumulatedContent);
              console.log(`[generate-report] 最终完整性检查: isComplete=${finalCheck.isComplete}, 总字数: ${accumulatedContent.length}, 缺失章节: [${finalCheck.missingSections.join(', ')}]`);
              
              if (!finalCheck.isComplete) {
                // 报告不完整，发送错误信息给前端，不发送 [DONE]
                console.error(`[generate-report] 报告生成失败，缺失章节: ${finalCheck.missingSections.join('、')}`);
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ error: `报告生成不完整，缺少以下章节：${finalCheck.missingSections.join('、')}。请重新生成报告。` })}

`)
                );
                // 报告不完整时发送特殊的结束标记
                controller.enqueue(encoder.encode('data: [ERROR]\n\n'));
                controller.close();
                console.log(`[generate-report] 报告生成流程结束（不完整）`);
              } else {
                // 报告完整，在内容末尾添加报告编制日期
                const currentDate = new Date().toLocaleDateString('zh-CN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                });
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ content: `\n\n---\n\n**报告编制日期：**${currentDate}` })}\n\n`)
                );
                controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                controller.close();
                console.log(`[generate-report] 报告生成流程完成（成功）`);
              }
            } catch (e) {
              console.info('Controller already closed:', e);
            }
          }
        } catch (error) {
          console.error('生成报告错误:', error);
          
          if (!isControllerClosed) {
            try {
              // 根据错误类型提供更友好的错误信息
              let errorMessage = '生成报告失败，请重试';
              
              if (error instanceof Error) {
                const errorMsg = error.message.toLowerCase();
                if (errorMsg.includes('internal_error') || errorMsg.includes('stream error') || errorMsg.includes('errvolcfailed')) {
                  errorMessage = 'AI服务暂时繁忙，请稍后重试';
                } else if (errorMsg.includes('timeout') || errorMsg.includes('timed out')) {
                  errorMessage = '请求超时，请检查网络后重试';
                } else if (errorMsg.includes('rate limit')) {
                  errorMessage = '请求过于频繁，请稍后重试';
                } else if (errorMsg.includes('network') || errorMsg.includes('connection')) {
                  errorMessage = '网络连接失败，请检查网络后重试';
                }
              }
              
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`)
              );
              controller.close();
            } catch (e) {
              // Controller 可能已经关闭，忽略错误
            }
          }
        }
      },
    });

    // 返回 SSE 响应
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (error) {
    console.error('API 错误:', error);
    return new Response(
      JSON.stringify({ error: '服务器错误' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
