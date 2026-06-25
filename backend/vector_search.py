import numpy as np
import logging
import re
from database import get_collection

logger = logging.getLogger("growthmatch.vector_search")

STOP_WORDS = {
    "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your", "yours", 
    "he", "him", "his", "she", "her", "it", "its", "they", "them", "their", "what", 
    "which", "who", "whom", "this", "that", "these", "those", "am", "is", "are", "was", 
    "were", "be", "been", "being", "have", "has", "had", "having", "do", "does", "did", 
    "doing", "a", "an", "the", "and", "but", "if", "or", "because", "as", "until", 
    "while", "of", "at", "by", "for", "with", "about", "against", "between", "into", 
    "through", "during", "before", "after", "above", "below", "to", "from", "up", 
    "down", "in", "out", "on", "off", "over", "under", "again", "further", "then", 
    "once", "here", "there", "when", "where", "why", "how", "all", "any", "both", 
    "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not", 
    "only", "own", "same", "so", "than", "too", "very", "s", "t", "can", "will", 
    "just", "don", "should", "now"
}

def compute_keyword_score(query: str, product: dict) -> float:
    if not query:
        return 0.0
    query_words = [w.lower() for w in re.findall(r'\b\w+\b', query) if w.lower() not in STOP_WORDS]
    if not query_words:
        query_words = [w.lower() for w in re.findall(r'\b\w+\b', query)]
    if not query_words:
        return 0.0

    prod_fields = [
        product.get("name", ""),
        product.get("category", ""),
        product.get("description", ""),
        " ".join(product.get("aiAnalysis", {}).get("problemsSolved", [])),
        " ".join(product.get("aiAnalysis", {}).get("keywords", []))
    ]
    product_text = " ".join(prod_fields).lower()
    product_words = set(re.findall(r'\b\w+\b', product_text))

    matched_count = 0
    for qw in query_words:
        if qw in product_words:
            matched_count += 1
            continue
        # Substring matching (e.g. "ants" matches "ant" or "ant" matches "ants")
        matched = False
        for pw in product_words:
            if len(qw) > 2 and len(pw) > 2:
                if qw in pw or pw in qw:
                    matched = True
                    break
        if matched:
            matched_count += 1

    return matched_count / len(query_words)

def cosine_similarity(v1, v2):
    arr1 = np.array(v1, dtype=np.float32)
    arr2 = np.array(v2, dtype=np.float32)
    
    norm1 = np.linalg.norm(arr1)
    norm2 = np.linalg.norm(arr2)
    
    if norm1 == 0 or norm2 == 0:
        return 0.0
        
    return float(np.dot(arr1, arr2) / (norm1 * norm2))

def find_matching_products(query_embedding: list, limit: int = 5, query_text: str = "") -> list:
    """
    Find the top N products whose embeddings are most similar to the query embedding.
    """
    products_col = get_collection("products")
    # Fetch all approved products that have embeddings
    cursor = products_col.find({"isApproved": True})
    products = list(cursor)
    
    is_query_mock = (len(query_embedding) > 0 and query_embedding[0] == 0.1234567)
    
    matches = []
    for prod in products:
        prod_embedding = prod.get("embedding")
        if not prod_embedding or not isinstance(prod_embedding, list):
            # Skip products without embeddings
            continue
            
        is_prod_mock = (len(prod_embedding) > 0 and prod_embedding[0] == 0.1234567)
        
        if is_query_mock or is_prod_mock:
            similarity = compute_keyword_score(query_text, prod)
            score_percent = int(min(100, max(40, (similarity * 60) + 40)))
        else:
            similarity = cosine_similarity(query_embedding, prod_embedding)
            # We can map similarity (often 0.3 to 0.8 for embeddings) to a readable percentage match 0-100
            # Normalizing standard Gemini embeddings: cosine similarity typically ranges from 0.2 to 0.8
            # We can scale this to a nice matching percentage (e.g. 0.3 -> 60%, 0.7 -> 98%)
            score_percent = int(min(100, max(40, (similarity + 0.2) * 100)))
        
        matches.append((prod, similarity, score_percent))
        
    # Sort matches by similarity descending
    matches.sort(key=lambda x: x[1], reverse=True)
    
    results = []
    for prod, sim, score in matches[:limit]:
        prod_copy = prod.copy()
        prod_copy["vectorSimilarity"] = sim
        prod_copy["baseMatchScore"] = score
        results.append(prod_copy)
        
    return results
