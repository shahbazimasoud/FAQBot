"""
End-to-End Grounded RAG Pipeline Orchestrator
"""

import time
from typing import Dict, Any, List, Optional, Tuple
from app.config import settings
from app.retrieval.retriever import KnowledgeRetriever
from app.retrieval.qdrant import qdrant_retriever
from app.providers.embeddings.manager import embedding_manager
from app.providers.llm.manager import llm_manager
from app.rag.grounding import GroundingVerifier


class RAGPipeline:
    def __init__(
        self,
        retriever: Optional[KnowledgeRetriever] = None,
        similarity_threshold: float = settings.RAG_SIMILARITY_THRESHOLD,
        top_k: int = settings.RAG_TOP_K,
        refusal_message: str = settings.RAG_REFUSAL_MESSAGE,
    ):
        self.retriever = retriever or qdrant_retriever
        self.similarity_threshold = similarity_threshold
        self.top_k = top_k
        self.refusal_message = refusal_message

    async def answer_question(
        self,
        query: str,
        user_clearance: str = "Internal",
        user_department: Optional[str] = None,
        provider_name: Optional[str] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, Any]:
        """
        Executes full RAG flow:
        1. Sanitize query
        2. Compute embedding
        3. Search vector DB with RBAC filters
        4. Check anti-hallucination threshold
        5. If below threshold -> return refusal message
        6. If above threshold -> synthesize grounded response with citations
        """
        start_time = time.time()
        clean_query = GroundingVerifier.sanitize_user_input(query)

        # 1. Query Embedding
        emb_provider = embedding_manager.get_provider()
        emb_start = time.time()
        query_vector = await emb_provider.embed_text(clean_query)
        emb_latency = round((time.time() - emb_start) * 1000, 2)

        # 2. Vector Retrieval
        ret_start = time.time()
        raw_chunks = await self.retriever.search(
            query_vector=query_vector,
            top_k=self.top_k,
            user_clearance=user_clearance,
            user_department=user_department,
        )
        ret_latency = round((time.time() - ret_start) * 1000, 2)

        # 3. Grounding & Confidence Evaluation
        is_confident, max_score, valid_chunks = GroundingVerifier.evaluate_retrieval_confidence(
            chunks=raw_chunks,
            similarity_threshold=self.similarity_threshold,
        )

        total_latency = round((time.time() - start_time) * 1000, 2)

        # 4. Anti-Hallucination Gate (Refusal if not grounded)
        if not is_confident or not valid_chunks:
            return {
                "answer": self.refusal_message,
                "is_refused": True,
                "confidence_score": round(max_score, 4),
                "citations": [],
                "retrieval_count": len(raw_chunks),
                "latency_ms": total_latency,
                "emb_latency_ms": emb_latency,
                "ret_latency_ms": ret_latency,
                "llm_latency_ms": 0.0,
                "provider": "anti_hallucination_filter",
            }

        # 5. Build Context & Citations
        context_text, citations = GroundingVerifier.build_grounded_context(valid_chunks)
        system_prompt = GroundingVerifier.SYSTEM_PROMPT_TEMPLATE.format(
            refusal_message=self.refusal_message,
            context_text=context_text,
        )

        # 6. LLM Generation
        llm = llm_manager.get_provider(provider_name)
        llm_start = time.time()
        try:
            raw_answer = await llm.generate(
                prompt=clean_query,
                system_prompt=system_prompt,
                temperature=0.1,
            )
            llm_latency = round((time.time() - llm_start) * 1000, 2)
        except Exception as e:
            raw_answer = f"خطا در ارتباط با مدل محلی: {str(e)}"
            llm_latency = round((time.time() - llm_start) * 1000, 2)

        final_latency = round((time.time() - start_time) * 1000, 2)

        return {
            "answer": raw_answer.strip(),
            "is_refused": False,
            "confidence_score": round(max_score, 4),
            "citations": citations,
            "retrieval_count": len(valid_chunks),
            "latency_ms": final_latency,
            "emb_latency_ms": emb_latency,
            "ret_latency_ms": ret_latency,
            "llm_latency_ms": llm_latency,
            "provider": llm.name,
            "model": llm.model,
        }


rag_pipeline = RAGPipeline()
