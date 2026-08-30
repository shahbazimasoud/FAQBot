export type ClearanceLevel = "Public" | "Internal" | "Restricted" | "Confidential";
export type SystemRole = "Super Admin" | "Knowledge Manager" | "AI Manager" | "Auditor";

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: SystemRole;
  department: string;
  accessLevel: ClearanceLevel;
  isActive: boolean;
  createdAt?: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  filename: string;
  file_type: string;
  file_size_bytes: number;
  file_path?: string;
  access_level: ClearanceLevel;
  department: string;
  tags: string[];
  version: number;
  status: "Pending" | "Processing" | "Indexed" | "Failed";
  error_message?: string;
  chunk_count: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentChunk {
  id: string;
  chunk_index: number;
  text: string;
  page_number?: number;
  section?: string;
}

export interface Citation {
  documentId?: string;
  document_id?: string;
  documentTitle?: string;
  document_title?: string;
  pageNumber?: number;
  page_number?: number;
  section?: string;
  chunkId?: string;
  chunk_id?: string;
  relevanceScore?: number;
  relevance_score?: number;
  snippet: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  confidenceScore?: number;
  confidence_score?: number;
  isRefused?: boolean;
  is_refused?: boolean;
  latencyMs?: number;
  latency_ms?: number;
  model?: string;
  created_at?: string;
  citations?: Citation[];
}

export interface ProviderItem {
  id: string;
  name: string;
  type: "local" | "cloud";
  model: string;
  is_local: boolean;
  is_default: boolean;
  is_enabled: boolean;
  base_url: string;
  temperature: number;
  max_tokens: number;
}

export interface SystemSettings {
  rag: {
    similarity_threshold: number;
    chunk_size: number;
    chunk_overlap: number;
    top_k: number;
    refusal_message: string;
    reranking_enabled: boolean;
    max_context_size: number;
  };
  security: {
    local_only_mode: boolean;
    access_token_expire_minutes: number;
    rate_limit_per_minute: number;
  };
  ai: {
    default_llm_provider: string;
    ollama_model: string;
    embedding_model: string;
  };
}

export interface DashboardMetrics {
  total_documents: number;
  indexed_documents: number;
  failed_documents: number;
  total_questions: number;
  answered_questions: number;
  refused_questions: number;
  answer_rate: number;
  refusal_rate: number;
  average_latency_ms: number;
  active_users: number;
  unanswered_questions_count: number;
}

export interface UnansweredQuestion {
  id: string;
  question: string;
  user_identifier: string;
  confidence_score: number;
  refusal_reason?: string;
  category?: string;
  status: "New" | "Reviewed" | "Resolved" | "Ignored";
  notes?: string;
  created_at: string;
  resolved_at?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor_id?: string;
  actor_name: string;
  action: string;
  target: string;
  result: string;
  ip_address: string;
  details?: any;
}

export interface OllamaDetailedModel {
  name: string;
  size_bytes?: number;
  size_formatted?: string;
  modified_at?: string;
  family?: string;
  parameter_size?: string;
  quantization_level?: string;
}

export interface RecommendedModel {
  name: string;
  tag: string;
  category: "embedding" | "llm";
  title: string;
  description: string;
  size: string;
  ram: string;
  is_required: boolean;
  badge: string;
}

export interface ServiceHealth {
  name: string;
  status: "connected" | "disconnected" | "disabled" | "error";
  latency_ms?: number;
  model?: string;
  path?: string;
  type: string;
}
