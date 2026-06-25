import datetime
from typing import List, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from database import get_collection
from auth import get_current_user, require_role
from ai_service import analyze_product_details, generate_embedding, generate_product_profile

router = APIRouter(prefix="/products", tags=["products"])

# Pydantic schemas
class PricingModel(BaseModel):
    model: str  # "subscription", "one-time", "usage"
    price: float
    billingPeriod: str  # "monthly", "yearly", "once"

class ProductCreate(BaseModel):
    name: str
    description: str
    category: str
    pricing: PricingModel
    imageUrl: Optional[str] = ""

class ProductApprove(BaseModel):
    isApproved: bool

class ProductGenerateRequest(BaseModel):
    name: str
    brief: Optional[str] = ""

# Helpers
def get_company_profile(user_id: str) -> Dict:
    companies_col = get_collection("companies")
    company = companies_col.find_one({"userId": user_id})
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found for this user."
        )
    return company

@router.post("/generate-details", response_model=dict)
def generate_details(data: ProductGenerateRequest, current_user: dict = Depends(require_role(["company"]))):
    profile = generate_product_profile(data.name, data.brief)
    return profile

@router.get("/suggestions", response_model=List[dict])
def get_suggestions(current_user: dict = Depends(require_role(["company"]))):
    company = get_company_profile(str(current_user["_id"]))
    from ai_service import generate_product_suggestions
    suggestions = generate_product_suggestions(
        company_name=company["companyName"],
        industry=company.get("industry", ""),
        description=company.get("description", "")
    )
    return suggestions

@router.post("", response_model=dict)
def create_product(product_data: ProductCreate, current_user: dict = Depends(require_role(["company"]))):
    company = get_company_profile(str(current_user["_id"]))
    
    # 1. AI Analysis of product features, keywords, target customers
    logger_text = f"Analyzing product: {product_data.name}"
    print(logger_text)
    
    # Generate pricing string for the AI prompt
    pricing_str = f"${product_data.pricing.price} ({product_data.pricing.model} billing {product_data.pricing.billingPeriod})"
    
    ai_analysis = analyze_product_details(
        name=product_data.name,
        desc=product_data.description,
        category=product_data.category,
        pricing=pricing_str
    )
    
    # 2. Generate Vector Embedding using name and description
    embedding_text = f"{product_data.name} {product_data.category} {product_data.description}"
    embedding = generate_embedding(embedding_text)
    
    # 3. Create database document
    products_col = get_collection("products")
    product_doc = {
        "companyId": str(company["_id"]),
        "companyName": company["companyName"],
        "name": product_data.name,
        "description": product_data.description,
        "category": product_data.category,
        "pricing": product_data.pricing.model_dump(),
        "imageUrl": product_data.imageUrl or "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=60", # default aesthetic mockup image
        "embedding": embedding,
        "aiAnalysis": ai_analysis,
        "isApproved": True, # Auto-approved by default in development mode
        "createdAt": datetime.datetime.utcnow().isoformat()
    }
    
    result = products_col.insert_one(product_doc)
    
    # Initialize views/searches analytics for the new product
    analytics_col = get_collection("analytics")
    analytics_col.insert_one({
        "productId": str(result.inserted_id),
        "views": 0,
        "searches": 0,
        "leadsCount": 0,
        "conversions": 0
    })
    
    return {
        "id": str(result.inserted_id),
        "message": "Product created successfully. Awaiting administrator approval.",
        "aiAnalysis": ai_analysis
    }

@router.get("", response_model=List[dict])
def list_approved_products(category: Optional[str] = None):
    products_col = get_collection("products")
    query = {"isApproved": True}
    if category:
        query["category"] = category
        
    cursor = products_col.find(query)
    products = []
    for doc in cursor:
        doc_copy = doc.copy()
        doc_copy["id"] = str(doc_copy["_id"])
        doc_copy.pop("embedding", None)  # Don't return embeddings to frontend
        products.append(doc_copy)
    return products

@router.get("/company", response_model=List[dict])
def list_company_products(current_user: dict = Depends(require_role(["company"]))):
    company = get_company_profile(str(current_user["_id"]))
    products_col = get_collection("products")
    
    cursor = products_col.find({"companyId": str(company["_id"])})
    products = []
    for doc in cursor:
        doc_copy = doc.copy()
        doc_copy["id"] = str(doc_copy["_id"])
        doc_copy.pop("embedding", None)
        products.append(doc_copy)
    return products

@router.get("/admin", response_model=List[dict])
def list_all_products_for_admin(current_user: dict = Depends(require_role(["admin"]))):
    products_col = get_collection("products")
    
    cursor = products_col.find()
    products = []
    for doc in cursor:
        doc_copy = doc.copy()
        doc_copy["id"] = str(doc_copy["_id"])
        doc_copy.pop("embedding", None)
        products.append(doc_copy)
    return products

@router.put("/{product_id}/approve", response_model=dict)
def approve_product(product_id: str, data: ProductApprove, current_user: dict = Depends(require_role(["admin"]))):
    products_col = get_collection("products")
    
    result = products_col.update_one(
        {"_id": product_id},
        {"$set": {"isApproved": data.isApproved}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
        
    status_str = "approved" if data.isApproved else "disapproved"
    return {"message": f"Product successfully {status_str}."}

@router.delete("/{product_id}", response_model=dict)
def delete_product(product_id: str, current_user: dict = Depends(get_current_user)):
    products_col = get_collection("products")
    product = products_col.find_one({"_id": product_id})
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
        
    # Check permissions (must be creator company or admin)
    if current_user["role"] == "company":
        company = get_company_profile(str(current_user["_id"]))
        if product["companyId"] != str(company["_id"]):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot delete another company's product"
            )
    elif current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized"
        )
        
    products_col.delete_one({"_id": product_id})
    # Remove from analytics
    analytics_col = get_collection("analytics")
    analytics_col.delete_one({"productId": product_id})
    
    return {"message": "Product deleted successfully."}
