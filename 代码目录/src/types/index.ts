/**
 * 应用核心类型定义
 */

// 用户类型
export interface User {
  id: string
  name: string
  avatar: string
  grade: 'freshman' | 'sophomore' | 'junior' | 'senior' | 'postgraduate'
  major: string
}

// 功能类型
export interface CaseAnalysis {
  id: string
  studentContent: string
  layers: AnalysisLayer[]
  relatedCases: CaseExample[]
  thinkingQuestions: string[]
}

export interface AnalysisLayer {
  level: 'surface' | 'narrative' | 'strategy' | 'theory'
  levelName: string
  content: string
  sources: string[]
  thinkingQuestions: string[]
}

export interface CaseExample {
  id: string
  title: string
  award: string
  year: number
  content: string
  strategies: string[]
}

// 表达改写
export interface ExpressionRewrite {
  id: string
  originalText: string
  styleType: 'news' | 'video' | 'comment'
  styleTypeName: string
  rewrites: RewriteVersion[]
  knowledgePoints: KnowledgePoint[]
}

export interface RewriteVersion {
  version: string
  content: string
  reasoning: string
  awardExample: string
}

export interface KnowledgePoint {
  topic: string
  description: string
  relatedAwardCase: string
}

// 合规检查
export interface ComplianceCheck {
  id: string
  content: string
  risks: ComplianceRisk[]
  complianceGuide: string
}

export interface ComplianceRisk {
  type: 'low' | 'medium' | 'high'
  typeName: string
  issue: string
  reason: string
  theory: string
  solution: string
  reference: string
}

// 受众适配
export interface AudienceAdaptation {
  id: string
  content: string
  targetAudience: string
  difficulty: number
  analysis: string
  strategies: AdaptationStrategy[]
}

export interface AdaptationStrategy {
  category: 'narrative' | 'language' | 'channel'
  categoryName: string
  adjustments: string[]
}

// 脚手架写作
export interface ScaffoldWriting {
  id: string
  topic: string
  stages: WritingStage[]
  draftContent: string
}

export interface WritingStage {
  stageId: number
  stageName: string
  description: string
  task: string
  relatedMaterials: WritingMaterial[]
  userInput?: string
}

export interface WritingMaterial {
  id: string
  type: 'theory' | 'case' | 'example'
  title: string
  content: string
}

// 学情数据（旧版历史档案，已废弃，保留兼容）
export interface StudentProfile {
  userId: string
  userName: string
  grade: string
  submissions: number
  masteredTopics: string[]
  weakTopics: string[]
  performanceScores: {
    narrative: number
    crossCultural: number
    ethics: number
    writing: number
    adaptation: number
  }
}

// 学情分析（单篇即时评估）—— 见《学情分析接口说明.md》
// performanceScores 的维度字段名随 genre 不同而不同（消息/特写各5项），故用 Record 动态承载
export interface ProfileAnalysis {
  genre: string
  performanceScores: Record<string, number>
  masteredTopics: string[]
  weakTopics: string[]
  overallTier: string
  feedback: string
}

// API 响应类型
export interface ApiResponse<T> {
  success: boolean
  data: T
  message: string
  code: number
}
