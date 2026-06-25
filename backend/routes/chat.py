from typing import List, Dict, Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from database import get_collection
from ai_service import (
    analyze_problem,
    generate_embedding,
    rank_and_explain_recommendations,
    generate_growth_consultation,
    generate_competitor_comparison,
    chat_assistant_response
)
from vector_search import find_matching_products

router = APIRouter(prefix="/chat", tags=["chat"])

# Request/Response Pydantic models
class ProblemRequest(BaseModel):
    problemText: str

class ChatMessage(BaseModel):
    role: str # "user" or "model"
    text: str

class AssistantRequest(BaseModel):
    chatHistory: List[ChatMessage]
    userMessage: str

@router.post("/analyze")
def analyze_and_recommend(request: ProblemRequest):
    """
    Core AI engine:
    1. Parse and extract key problem variables (NLU)
    2. Embed problem text & run vector similarity search in MongoDB
    3. Rank matches and generate specific fit explanations (AI recommendation engine)
    4. Generate growth suggestions (AI Growth Consultant)
    5. Generate competitor analysis (AI Competitor Intelligence)
    """
    problem_text = request.problemText.strip()
    if not problem_text:
        raise HTTPException(status_code=400, detail="Problem description cannot be empty")
        
    # 1. AI NLU Problem Analysis
    analysis = analyze_problem(problem_text)
    
    # 2. Get Embedding of the problem
    query_embedding = generate_embedding(problem_text)
    
    # 3. Find matches via local vector similarity
    raw_matches = find_matching_products(query_embedding, limit=5, query_text=problem_text)
    
    # Track searches in analytics for these products
    analytics_col = get_collection("analytics")
    for match in raw_matches:
        prod_id = str(match["_id"])
        analytics_col.update_one(
            {"productId": prod_id},
            {"$inc": {"searches": 1}}
        )
        
    # 4. Rank and explain matches using Gemini
    recommendations = []
    competitor_comparison = {
        "comparison": [],
        "bestChoice": "",
        "recommendationReason": "No products match your criteria."
    }
    growth_advice = {
        "marketingSuggestions": ["Review target metrics and conversion channels."],
        "automationIdeas": ["Integrate a basic CRM workflow for outreach."],
        "revenueImprovement": ["Perform user testing to audit pricing friction."],
        "customerGrowthStrategies": ["Launch organic search optimized case studies."]
    }
    
    if raw_matches:
        # Rank matches
        recommendations = rank_and_explain_recommendations(problem_text, raw_matches)
        # Generate Growth Advice
        growth_advice = generate_growth_consultation(problem_text, recommendations)
        # Generate Competitor intelligence
        competitor_comparison = generate_competitor_comparison(problem_text, recommendations)
        
    return {
        "problemAnalysis": analysis,
        "recommendations": recommendations,
        "growthAdvice": growth_advice,
        "competitorComparison": competitor_comparison
    }

@router.post("/assistant")
def chat_assistant(request: AssistantRequest):
    """
    Floating Chatbot assistant:
    Supports interactive questions, extracts state, and returns dialogue.
    """
    history = [msg.model_dump() for msg in request.chatHistory]
    response = chat_assistant_response(history, request.userMessage)
    return response
