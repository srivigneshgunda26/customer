import json
import logging
import google.generativeai as genai
from config import config

logger = logging.getLogger("growthmatch.ai")

# Configure Gemini API
if config.GEMINI_API_KEY:
    try:
        genai.configure(api_key=config.GEMINI_API_KEY)
        logger.info("Gemini API successfully configured.")
    except Exception as e:
        logger.error(f"Error configuring Gemini API: {e}")
else:
    logger.warning("GEMINI_API_KEY not found in configuration. Running in Mock mode.")

# Helper to call Gemini model with system prompt and return JSON
def _call_gemini_json(system_prompt: str, user_prompt: str) -> dict:
    if not config.GEMINI_API_KEY:
        raise ValueError("API Key is missing")
    
    try:
        model = genai.GenerativeModel(
            model_name="gemini-2.0-flash"
        )
        prompt = (
            f"System Instruction: {system_prompt}\n\n"
            "IMPORTANT: Respond with a single raw JSON object or list. "
            "Do NOT include markdown backticks (like ```json) or explanations. "
            f"User Request: {user_prompt}"
        )
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Clean markdown wrappers if returned
        if text.startswith("```"):
            if text.startswith("```json"):
                text = text[7:]
            else:
                text = text[3:]
            if text.endswith("```"):
                text = text[:-3]
            text = text.strip()
            
        return json.loads(text)
    except Exception as e:
        logger.error(f"Gemini API call failed: {e}")
        raise e

# Helper to generate text embedding
def generate_embedding(text: str) -> list:
    if not config.GEMINI_API_KEY:
        # Fallback 3072-dim mock embedding
        import random
        random.seed(hash(text))
        mock_emb = [random.uniform(-0.1, 0.1) for _ in range(3072)]
        mock_emb[0] = 0.1234567  # Signature of a mock embedding
        return mock_emb
    
    try:
        result = genai.embed_content(
            model="models/gemini-embedding-001",
            content=text,
            task_type="retrieval_document"
        )
        return result['embedding']
    except Exception as e:
        logger.warning(f"Failed to generate embedding via Gemini API: {e}. Generating mock embedding.")
        import random
        random.seed(hash(text))
        mock_emb = [random.uniform(-0.1, 0.1) for _ in range(3072)]
        mock_emb[0] = 0.1234567  # Signature of a mock embedding
        return mock_emb

# 1. AI Problem Analyzer
def analyze_problem(problem_text: str) -> dict:
    system_prompt = (
        "You are an expert AI business growth consultant and customer intent analyzer. "
        "Analyze the user's business problem. Output a JSON object containing: "
        "{\n"
        "  \"industry\": \"string (e.g. E-commerce, SaaS, Healthcare, Real Estate)\",\n"
        "  \"problem\": \"string (clear summary of the main problem)\",\n"
        "  \"business_goal\": \"string (what they want to achieve)\",\n"
        "  \"recommended_solution\": \"string (the type of system or service they need)\",\n"
        "  \"priority\": \"High | Medium | Low\"\n"
        "}"
    )
    user_prompt = f"Analyze this business problem:\n\n{problem_text}"
    
    try:
        return _call_gemini_json(system_prompt, user_prompt)
    except Exception:
        # Fallback Mock Analyzer based on keywords
        prob_lower = problem_text.lower()
        industry = "SaaS / General Business"
        problem = "Customer Acquisition & Strategy"
        goal = "Grow overall revenue and user engagement"
        solution = "Marketing Automation & Strategy Alignment"
        priority = "Medium"
        
        if "ecommerce" in prob_lower or "store" in prob_lower or "shop" in prob_lower or "cart" in prob_lower:
            industry = "E-commerce"
            problem = "High Cart Abandonment & Conversion Drop"
            goal = "Increase conversion rates and recover abandoned shopping carts"
            solution = "E-commerce Conversions Optimization Tool, Retargeting campaigns, or Exit Intent Popups"
            priority = "High"
        elif "lead" in prob_lower or "sales" in prob_lower or "pipeline" in prob_lower:
            industry = "B2B SaaS"
            problem = "Inbound Lead Generation Bottleneck"
            goal = "Generate higher quality sales prospects and scale email outreach"
            solution = "CRM, Lead Scoring, or Email Sequence Automation"
            priority = "High"
        elif "support" in prob_lower or "service" in prob_lower or "chat" in prob_lower:
            industry = "Services / Retail"
            problem = "Customer Support Response Lag"
            goal = "Automate first-response customer support and resolve tickets faster"
            solution = "AI Chatbot Integration or Customer Support Helpdesk"
            priority = "Medium"
            
        return {
            "industry": industry,
            "problem": problem,
            "business_goal": goal,
            "recommended_solution": solution,
            "priority": priority
        }

# 2. AI Product Tags & Problems Analyzer (for Seller Dashboard)
def analyze_product_details(name: str, desc: str, category: str, pricing: str) -> dict:
    system_prompt = (
        "You are an expert product analyst. Analyze this product and determine the problems it solves, "
        "the specific target audience segments, the market category it fits in, and high-value search keywords. "
        "Output a JSON object containing: "
        "{\n"
        "  \"problemsSolved\": [\"string\", \"string\"],\n"
        "  \"targetAudience\": [\"string\", \"string\"],\n"
        "  \"marketCategory\": \"string\",\n"
        "  \"keywords\": [\"string\", \"string\"]\n"
        "}"
    )
    product_info = f"Product Name: {name}\nCategory: {category}\nDescription: {desc}\nPricing: {pricing}"
    
    try:
        return _call_gemini_json(system_prompt, product_info)
    except Exception:
        # Fallback Product Analyzer
        return {
            "problemsSolved": ["Manual processes", "Low customer retention"],
            "targetAudience": ["Small Businesses", "SaaS Founders"],
            "marketCategory": category or "Marketing Automation",
            "keywords": [name.lower(), "growth", "automation", "efficiency"]
        }

# 3. AI Recommendation Ranking & Explanations (Product Match Score)
def rank_and_explain_recommendations(problem_text: str, candidates: list) -> list:
    if not candidates:
        return []
        
    system_prompt = (
        "You are an AI business matchmaking agent. Given a user's business problem and a list of candidate products, "
        "rank the products by their fit and analyze their compatibility. "
        "For each candidate, calculate scores (0-100) for problem match, feature match, industry match, and budget match. "
        "Then provide a list of advantages/benefits of using this product for their specific issue. "
        "Output a JSON list of objects matching the layout of the input but containing scores and why explanation. "
        "The output JSON should look like this: "
        "[\n"
        "  {\n"
        "    \"productId\": \"string (ID of the product)\",\n"
        "    \"problemMatchScore\": 95,\n"
        "    \"featureMatchScore\": 90,\n"
        "    \"industryMatchScore\": 85,\n"
        "    \"budgetMatchScore\": 80,\n"
        "    \"aiFitScore\": 88,\n"
        "    \"whyThisProduct\": [\"Solves abandoned carts\", \"Automates follow-ups\", \"Improves sales conversion\"]\n"
        "  }\n"
        "]"
    )
    
    candidates_info = []
    for c in candidates:
        candidates_info.append({
            "productId": str(c["_id"]),
            "name": c["name"],
            "description": c["description"],
            "category": c["category"],
            "features": c.get("features", []),
            "pricing": c.get("pricing", {}),
            "targetCustomers": c.get("targetCustomers", [])
        })
        
    user_prompt = f"Business Problem: {problem_text}\n\nCandidate Products:\n{json.dumps(candidates_info, indent=2)}"
    
    try:
        ranked_scores = _call_gemini_json(system_prompt, user_prompt)
        
        # Merge scores back to original candidate objects
        score_map = {item["productId"]: item for item in ranked_scores}
        results = []
        for c in candidates:
            c_id = str(c["_id"])
            scores = score_map.get(c_id, {
                "problemMatchScore": 80,
                "featureMatchScore": 75,
                "industryMatchScore": 80,
                "budgetMatchScore": 70,
                "aiFitScore": 76,
                "whyThisProduct": ["Integrates with current systems", "Boosts workflow speed", "Cost-effective solution"]
            })
            
            c_copy = c.copy()
            # Remove embedding from output to save bandwidth
            c_copy.pop("embedding", None)
            c_copy["matchAnalysis"] = scores
            results.append(c_copy)
            
        # Sort results by aiFitScore descending
        results.sort(key=lambda x: x["matchAnalysis"]["aiFitScore"], reverse=True)
        return results
    except Exception:
        # Fallback Mock Match Analysis
        results = []
        for idx, c in enumerate(candidates):
            score = 90 - (idx * 5)
            c_copy = c.copy()
            c_copy.pop("embedding", None)
            c_copy["matchAnalysis"] = {
                "productId": str(c["_id"]),
                "problemMatchScore": score,
                "featureMatchScore": score - 2,
                "industryMatchScore": score + 1,
                "budgetMatchScore": 85,
                "aiFitScore": int((score * 3 + 85) / 4),
                "whyThisProduct": [
                    f"Directly fits {c.get('category', 'business')} needs",
                    "Provides high automation options",
                    "Includes dedicated dashboard and support"
                ]
            }
            results.append(c_copy)
        results.sort(key=lambda x: x["matchAnalysis"]["aiFitScore"], reverse=True)
        return results

# 4. AI Growth Consultant Suggestions
def generate_growth_consultation(problem_text: str, matched_products: list) -> dict:
    system_prompt = (
        "You are an AI Business Growth Consultant. Based on the user's problem and the recommended products, "
        "provide customized strategic advice. "
        "Output a JSON object containing: "
        "{\n"
        "  \"marketingSuggestions\": [\"string\", \"string\"],\n"
        "  \"automationIdeas\": [\"string\", \"string\"],\n"
        "  \"revenueImprovement\": [\"string\", \"string\"],\n"
        "  \"customerGrowthStrategies\": [\"string\", \"string\"]\n"
        "}"
    )
    
    product_names = [p["name"] for p in matched_products[:3]]
    user_prompt = f"Problem: {problem_text}\nRecommended Products: {', '.join(product_names)}"
    
    try:
        return _call_gemini_json(system_prompt, user_prompt)
    except Exception:
        # Fallback Growth Advice
        return {
            "marketingSuggestions": [
                "Implement target re-engagement campaigns via social channels.",
                "Build dynamic landing pages emphasizing solving this specific friction."
            ],
            "automationIdeas": [
                "Deploy auto-responders for new leads immediately.",
                "Integrate webhooks between landing pages and your CRM system."
            ],
            "revenueImprovement": [
                "Offer customized bundle packages for first-time customers.",
                "Incorporate a 1-click upsell during the checkout journey."
            ],
            "customerGrowthStrategies": [
                "Establish a referral program with clear incentives.",
                "Launch educational blog/newsletter content targeting search intent."
            ]
        }

# 5. AI Competitor Intelligence
def generate_competitor_comparison(problem_text: str, matched_products: list) -> dict:
    if not matched_products:
        return {"comparison": [], "recommendation": "No products available to compare."}
        
    system_prompt = (
        "You are an expert market analyst. Compare the following recommended products for the customer's problem. "
        "Highlight their relative strengths, weaknesses, pricing differences, and provide a clear, unbiased recommendation "
        "for which product is the best choice and why. "
        "Output a JSON object containing: "
        "{\n"
        "  \"comparison\": [\n"
        "    {\n"
        "      \"name\": \"string (Product Name)\",\n"
        "      \"strengths\": [\"string\"],\n"
        "      \"weaknesses\": [\"string\"],\n"
        "      \"pricingDifference\": \"string (e.g. 20% cheaper than average, high-tier but comprehensive)\"\n"
        "    }\n"
        "  ],\n"
        "  \"bestChoice\": \"string (Product Name)\",\n"
        "  \"recommendationReason\": \"string (detailed explanation of why this product fits best)\"\n"
        "}"
    )
    
    products_info = []
    for p in matched_products[:3]:
        products_info.append({
            "name": p["name"],
            "description": p["description"],
            "features": p.get("features", []),
            "pricing": p.get("pricing", {})
        })
        
    user_prompt = f"Problem: {problem_text}\nProducts to Compare:\n{json.dumps(products_info, indent=2)}"
    
    try:
        return _call_gemini_json(system_prompt, user_prompt)
    except Exception:
        # Fallback Competitor Comparison
        comparison = []
        for p in matched_products[:3]:
            comparison.append({
                "name": p["name"],
                "strengths": ["Quick setup", "Feature rich interface"],
                "weaknesses": ["Requires basic configuration"],
                "pricingDifference": f"Flexible pricing at ₹{p.get('pricing', {}).get('price', 49)}"
            })
            
        best_choice = matched_products[0]["name"] if matched_products else "N/A"
        return {
            "comparison": comparison,
            "bestChoice": best_choice,
            "recommendationReason": f"{best_choice} offers the most balanced feature-to-cost ratio for this business problem."
        }

# 6. AI Floating Chat Assistant (Follow-up conversation flow)
def chat_assistant_response(chat_history: list, user_message: str) -> dict:
    # Chat history is list of dicts: [{"role": "user"|"model", "text": "..."}]
    system_prompt = (
        "You are 'GrowthMatch AI Assistant', an expert growth consulting chatbot. "
        "Your task is to help the user define their business problems and match them with growth services. "
        "To provide the best recommendations, ask friendly follow-up questions one at a time if they haven't been provided yet: "
        "1. Budget/Price range? "
        "2. Industry or Business vertical? "
        "3. Company size/Scale? "
        "4. Primary blocker/challenge? "
        "Keep your responses concise, friendly, and analytical. "
        "Output a JSON object containing: "
        "{\n"
        "  \"response\": \"string (your reply to the user)\",\n"
        "  \"extractedParameters\": {\n"
        "    \"budget\": \"string or null\",\n"
        "    \"industry\": \"string or null\",\n"
        "    \"companySize\": \"string or null\",\n"
        "    \"challenge\": \"string or null\"\n"
        "  }\n"
        "}"
    )
    
    # Format chat history for Gemini
    formatted_history = []
    for h in chat_history[-6:]:  # Only keep last 6 messages to save token context
        formatted_history.append(f"{h['role'].upper()}: {h['text']}")
    history_str = "\n".join(formatted_history)
    
    user_prompt = f"Chat History:\n{history_str}\n\nNew User Message: {user_message}"
    
    try:
        return _call_gemini_json(system_prompt, user_prompt)
    except Exception:
        # Fallback Chatbot
        msg = user_message.lower().strip()
        
        extracted = {
            "budget": None,
            "industry": None,
            "companySize": None,
            "challenge": user_message[:100]
        }
        
        # Try to extract parameters from history
        for h in chat_history:
            text = h.get("text", "").lower()
            if any(term in text for term in ["$", "₹", "rs", "rupee", "price", "budget"]):
                extracted["budget"] = h.get("text")
            if any(term in text for term in ["marketing", "crm", "support", "pest", "cleaning", "garden", "tools"]):
                extracted["industry"] = h.get("text")
                
        # Try to extract parameters from current message
        import re
        money_match = re.search(r'(?:rs\.?|rupees?|₹|\$)\s*(\d+(?:\s*-\s*\d+)?)', msg)
        if money_match:
            extracted["budget"] = money_match.group(0)
        elif any(term in msg for term in ["budget", "cost", "price", "pricing", "free"]):
            price_num = re.search(r'\b\d+\b', msg)
            if price_num:
                extracted["budget"] = f"₹{price_num.group(0)}"
            else:
                extracted["budget"] = "flexible"

        if any(term in msg for term in ["pest", "ant", "cockroach", "bug", "insect", "termite"]):
            extracted["industry"] = "Pest Control & Safety"
        elif any(term in msg for term in ["clean", "hygiene", "wash", "sanit", "spotless", "dirt"]):
            extracted["industry"] = "Home Cleaning & Hygiene"
        elif any(term in msg for term in ["garden", "outdoor", "fertilizer", "plant", "soil"]):
            extracted["industry"] = "Gardening & Outdoor"
        elif any(term in msg for term in ["tool", "utility", "repair", "hardware", "fix"]):
            extracted["industry"] = "Household Tools & Utilities"
        elif any(term in msg for term in ["marketing", "ad ", "campaign", "email"]):
            extracted["industry"] = "Marketing Automation"
        elif any(term in msg for term in ["crm", "lead", "pipeline", "sales"]):
            extracted["industry"] = "CRM & Lead Scoring"
        elif any(term in msg for term in ["support", "helpdesk", "chatbot", "chat", "customer service"]):
            extracted["industry"] = "Customer Support Helpdesk"
        elif any(term in msg for term in ["conversion", "funnel", "bounce", "checkout"]):
            extracted["industry"] = "Conversions Optimization"
        elif any(term in msg for term in ["analytics", "report", "dashboard", "metric", "data"]):
            extracted["industry"] = "Analytics & Intelligence"

        size_match = re.search(r'\b(\d+)\s*(?:employees?|people|staff|members?|users?)\b', msg)
        if size_match:
            extracted["companySize"] = size_match.group(1)
        elif "startup" in msg:
            extracted["companySize"] = "1-10"
        elif "enterprise" in msg or "large" in msg:
            extracted["companySize"] = "100+"

        if any(g in msg for g in ["hi", "hello", "hey", "greetings", "good morning", "good afternoon"]):
            response = (
                "Hello! I am your GrowthMatch AI Assistant. I can help you search our marketplace "
                "for household services (like pest control and cleaning), software solutions, or "
                "recommend products tailored to your needs. What are you looking for today?"
            )
            return {"response": response, "extractedParameters": extracted}

        if any(term in msg for term in ["how it works", "what is this", "about growthmatch", "how does this work"]):
            response = (
                "GrowthMatch AI is an intelligent marketplace. Customers can input a business challenge or "
                "a household need, and our system automatically matches them with registered products. "
                "Companies can list their products and receive high-intent inbound leads instantly."
            )
            return {"response": response, "extractedParameters": extracted}

        if any(term in msg for term in ["how to contact", "how to connect", "how to buy", "get in touch", "contact vendor"]):
            response = (
                "To connect with a vendor, just search for your problem on the dashboard, find the product "
                "that fits, and click 'Connect with Vendor'. We will immediately send them your request and details."
            )
            return {"response": response, "extractedParameters": extracted}

        try:
            from database import get_collection
            products_col = get_collection("products")
            all_products = list(products_col.find({"isApproved": True}))
        except Exception:
            all_products = []

        matched_product = None
        for p in all_products:
            p_name = p.get("name", "").lower()
            if p_name in msg or (len(p_name) > 3 and p_name in msg):
                matched_product = p
                break

        if matched_product:
            p_name = matched_product.get("name")
            cat = matched_product.get("category")
            price = matched_product.get("pricing", {}).get("price", 0)
            period = matched_product.get("pricing", {}).get("billingPeriod", "one-time")
            desc = matched_product.get("description", "")
            response = (
                f"Yes, we have '{p_name}' available on our marketplace! It belongs to the '{cat}' category. "
                f"Description: \"{desc}\". It is priced at ₹{price} ({period}). "
                "Would you like me to help you connect with them?"
            )
            return {"response": response, "extractedParameters": extracted}

        if extracted["industry"]:
            cat_products = [p for p in all_products if p.get("category") == extracted["industry"]]
            if cat_products:
                p_names = ", ".join([f"'{p.get('name')}'" for p in cat_products[:3]])
                min_price = min([p.get("pricing", {}).get("price", 0) for p in cat_products])
                response = (
                    f"I found some great options in the '{extracted['industry']}' category! "
                    f"Products like {p_names} are registered on our marketplace, with prices starting "
                    f"from ₹{min_price}. Let me know if you would like more details or want to connect with them."
                )
                return {"response": response, "extractedParameters": extracted}

        if not extracted["industry"]:
            response = (
                "I'd love to help you find the right solution! What category of service or product are "
                "you looking for? We have options for Pest Control, Home Cleaning, Gardening, Marketing "
                "Automation, CRM, and Customer Support."
            )
        elif not extracted["budget"]:
            response = (
                f"Got it, you are looking for '{extracted['industry']}' solutions. What is your "
                "preferred budget or price range for this product?"
            )
        else:
            response = (
                f"I've noted your interest in '{extracted['industry']}' with a budget of {extracted['budget']}. "
                "Could you tell me a bit more about the specific scale (e.g., number of rooms or team size) "
                "so I can recommend the absolute best fit?"
            )

        return {"response": response, "extractedParameters": extracted}

# 7. AI Product Details Generator
def generate_product_profile(name: str, brief: str = "") -> dict:
    categories = [
        "Marketing Automation",
        "CRM & Lead Scoring",
        "Customer Support Helpdesk",
        "Conversions Optimization",
        "Analytics & Intelligence",
        "Pest Control & Safety",
        "Home Cleaning & Hygiene",
        "Gardening & Outdoor",
        "Household Tools & Utilities"
    ]
    
    system_prompt = (
        "You are an expert product marketing and SaaS/product pricing strategist. "
        "Given a product name and optionally a brief description, generate a complete, high-quality, professional product profile. "
        "The product can be a software solution or a general home needs/household product. "
        "You must output a JSON object with the following schema: "
        "{\n"
        "  \"category\": \"string (MUST be exactly one of: " + ", ".join(f"'{c}'" for c in categories) + ")\",\n"
        "  \"description\": \"string (compelling 1-2 sentence description of what the product does and the problems it solves)\",\n"
        "  \"pricing\": {\n"
        "    \"model\": \"subscription | one-time | usage\",\n"
        "    \"price\": 19,\n"
        "    \"billingPeriod\": \"monthly | yearly | once\"\n"
        "  }\n"
        "}"
    )
    
    user_prompt = f"Product Name: {name}\nBrief Summary: {brief}"
    
    try:
        res = _call_gemini_json(system_prompt, user_prompt)
        # Ensure category is valid
        if res.get("category") not in categories:
            res["category"] = categories[0]
        return res
    except Exception:
        # Fallback generator
        cleaned_name = name.replace(" ", "").lower()
        
        # Smart category/features selection based on product name/brief keywords
        combined = (name + " " + brief).lower()
        category = "Marketing Automation"
        price = 59
        model = "subscription"
        billing = "monthly"
        
        # Check for home needs keywords first
        if any(w in combined for w in ["ant", "pest", "insect", "bug", "cockroach", "mosquito", "killer", "repellent"]):
            category = "Pest Control & Safety"
            price = 15
            model = "one-time"
            billing = "once"
        elif any(w in combined for w in ["clean", "wash", "soap", "hygiene", "floor", "detergent", "scrub"]):
            category = "Home Cleaning & Hygiene"
            price = 12
            model = "one-time"
            billing = "once"
        elif any(w in combined for w in ["garden", "outdoor", "lawn", "plant", "fertilizer", "soil", "pot"]):
            category = "Gardening & Outdoor"
            price = 25
            model = "one-time"
            billing = "once"
        elif any(w in combined for w in ["tool", "utility", "hardware", "fix", "repair", "drill", "bulb", "lamp"]):
            category = "Household Tools & Utilities"
            price = 35
            model = "one-time"
            billing = "once"
        # Software categories
        elif "lead" in combined or "crm" in combined or "sales" in combined:
            category = "CRM & Lead Scoring"
            price = 79
        elif "support" in combined or "help" in combined or "chat" in combined or "ticket" in combined:
            category = "Customer Support Helpdesk"
            price = 49
        elif "convert" in combined or "funnel" in combined or "cart" in combined or "landing" in combined:
            category = "Conversions Optimization"
            price = 39
        elif "analytics" in combined or "data" in combined or "intel" in combined or "dash" in combined:
            category = "Analytics & Intelligence"
            price = 99
            
        # Differentiate fallback descriptions based on category
        if category == "Pest Control & Safety":
            desc = f"{name} provides powerful and safe pest control to eliminate insects and protect your home environment."
        elif category == "Home Cleaning & Hygiene":
            desc = f"{name} offers advanced cleaning and sanitization to keep your living spaces spotless and hygienic."
        elif category == "Gardening & Outdoor":
            desc = f"{name} is designed to nurture your plants, enrich your soil, and enhance your outdoor garden."
        elif category == "Household Tools & Utilities":
            desc = f"{name} offers heavy-duty tools and utilities to assist with your DIY repairs and home maintenance."
        else:
            desc = f"{name} is an intelligent {category.lower()} solution designed to streamline your business workflows and accelerate customer growth."
            
        return {
            "category": category,
            "description": desc,
            "pricing": {
                "model": model,
                "price": price,
                "billingPeriod": billing
            }
        }

# 8. AI Product Suggestions (Market Demand Ideas for Companies)
def generate_product_suggestions(company_name: str, industry: str, description: str) -> list:
    system_prompt = (
        "You are an AI market research and business strategy consultant. "
        "Given a company's name, industry, and description, analyze market demand "
        "and suggest 3 high-value products or services they should list on the GrowthMatch marketplace. "
        "The suggestions can be software tools or general household/home needs products, tailored to their industry. "
        "Output a JSON list of exactly 3 objects matching this schema: "
        "[\n"
        "  {\n"
        "    \"name\": \"string (Catchy product name)\",\n"
        "    \"category\": \"string (One of: 'Marketing Automation', 'CRM & Lead Scoring', 'Customer Support Helpdesk', 'Conversions Optimization', 'Analytics & Intelligence', 'Pest Control & Safety', 'Home Cleaning & Hygiene', 'Gardening & Outdoor', 'Household Tools & Utilities')\",\n"
        "    \"description\": \"string (1-2 sentence description of the product and why it fits market demand)\",\n"
        "    \"suggestedPrice\": \"string (e.g. ₹999 or ₹1499/month)\",\n"
        "    \"demandReason\": \"string (Explanation of why this product is in high demand)\"\n"
        "  }\n"
        "]"
    )
    user_prompt = f"Company: {company_name}\nIndustry: {industry}\nDescription: {description}"
    
    try:
        return _call_gemini_json(system_prompt, user_prompt)
    except Exception:
        # Fallback suggestions based on industry
        ind_lower = (industry or "").lower()
        desc_lower = (description or "").lower()
        if "chem" in ind_lower or "pest" in ind_lower or "agri" in ind_lower or "garden" in ind_lower or "chemical" in desc_lower:
            return [
                {
                    "name": "EcoGuard Pest Spray",
                    "category": "Pest Control & Safety",
                    "description": "An eco-friendly, fast-acting pest control spray designed to keep homes insect-free without harsh odors.",
                    "suggestedPrice": "₹1200",
                    "demandReason": "Customers are increasingly seeking non-toxic, child-safe pest control solutions for residential spaces."
                },
                {
                    "name": "Bio-Bloom Organic Fertilizer",
                    "category": "Gardening & Outdoor",
                    "description": "Slow-release organic plant food enriched with natural nutrients to double flower and vegetable yield.",
                    "suggestedPrice": "₹1999",
                    "demandReason": "Home gardening has surged, creating high demand for safe, organic compost and plant foods."
                },
                {
                    "name": "Shield-X Termite Barrier",
                    "category": "Pest Control & Safety",
                    "description": "Long-lasting protective wood treatment that stops wood-boring pests in their tracks.",
                    "suggestedPrice": "₹2999",
                    "demandReason": "Homeowners want preventative wood treatment utilities to avoid expensive structural repairs."
                }
            ]
        else:
            # Software/SaaS suggestions fallback
            return [
                {
                    "name": "ConvoFlow AI Chatbot",
                    "category": "Customer Support Helpdesk",
                    "description": "An automated chatbot that integrates with your e-commerce store to answer 80% of repetitive customer questions instantly.",
                    "suggestedPrice": "₹3999/month",
                    "demandReason": "Support teams are overwhelmed by common questions about shipping and order status."
                },
                {
                    "name": "PulseMail Express",
                    "category": "Marketing Automation",
                    "description": "A lightweight email campaign tool with automated abandoned cart sequences built specifically for small businesses.",
                    "suggestedPrice": "₹2499/month",
                    "demandReason": "Recovering lost carts is the number one priority for digital shopkeepers to boost revenue."
                },
                {
                    "name": "LeadScout Pro",
                    "category": "CRM & Lead Scoring",
                    "description": "A smart pipeline utility that automatically prioritizes high-intent inbound prospects so sales reps close deals faster.",
                    "suggestedPrice": "₹5999/month",
                    "demandReason": "B2B startups struggle with low-quality leads and need automated qualification logic."
                }
            ]
