import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from database import get_collection
from auth import get_current_user, require_role

router = APIRouter(prefix="/leads", tags=["leads"])

class LeadCreate(BaseModel):
    productId: str
    customerProblem: str
    aiMatchScore: float

class StatusUpdate(BaseModel):
    status: str # "pending", "contacted", "closed"

@router.post("", response_model=dict)
def create_lead(lead_data: LeadCreate, current_user: dict = Depends(require_role(["customer"]))):
    products_col = get_collection("products")
    leads_col = get_collection("leads")
    analytics_col = get_collection("analytics")
    
    # 1. Fetch product
    product = products_col.find_one({"_id": lead_data.productId})
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
        
    # 2. Register Lead
    lead_doc = {
        "customerId": str(current_user["_id"]),
        "customerName": current_user["name"],
        "customerEmail": current_user["email"],
        "companyId": product["companyId"],
        "companyName": product["companyName"],
        "productId": lead_data.productId,
        "productName": product["name"],
        "customerProblem": lead_data.customerProblem,
        "aiMatchScore": lead_data.aiMatchScore,
        "status": "pending",
        "createdAt": datetime.datetime.utcnow().isoformat()
    }
    
    result = leads_col.insert_one(lead_doc)
    
    # 3. Update Analytics counts
    analytics_col.update_one(
        {"productId": lead_data.productId},
        {"$inc": {"leadsCount": 1}}
    )
    
    # Recalculate conversion rate if views exist
    analytics = analytics_col.find_one({"productId": lead_data.productId})
    if analytics and analytics.get("views", 0) > 0:
        conversion = int((analytics.get("leadsCount", 0) / analytics.get("views", 1)) * 100)
        analytics_col.update_one(
            {"productId": lead_data.productId},
            {"$set": {"conversions": conversion}}
        )
        
    # 4. Simulated Email Notification
    email_subject = f"GrowthMatch AI - New Lead Generated for {product['name']}"
    email_body = (
        f"Hello {product['companyName']},\n\n"
        f"A new business lead has been generated through GrowthMatch AI!\n\n"
        f"Customer Details:\n"
        f"- Name: {current_user['name']}\n"
        f"- Email: {current_user['email']}\n\n"
        f"Problem Description:\n"
        f"\"{lead_data.customerProblem}\"\n\n"
        f"AI Match Score: {lead_data.aiMatchScore}%\n"
        f"Product Recommended: {product['name']}\n\n"
        f"Log in to your Company Dashboard to contact this lead directly.\n\n"
        f"Best,\n"
        f"GrowthMatch AI System"
    )
    print("=" * 60)
    print(f"[SIMULATED EMAIL SENT]")
    print(f"TO: company_contact_placeholder_for_{product['companyName']}")
    print(f"SUBJECT: {email_subject}")
    print(f"BODY:\n{email_body}")
    print("=" * 60)
    
    return {
        "id": str(result.inserted_id),
        "message": "Lead generated successfully. The vendor has been notified and will contact you shortly."
    }

@router.get("/company", response_model=List[dict])
def list_company_leads(current_user: dict = Depends(require_role(["company"]))):
    companies_col = get_collection("companies")
    leads_col = get_collection("leads")
    
    company = companies_col.find_one({"userId": str(current_user["_id"])})
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )
        
    cursor = leads_col.find({"companyId": str(company["_id"])})
    leads = []
    for doc in cursor:
        doc_copy = doc.copy()
        doc_copy["id"] = str(doc_copy["_id"])
        leads.append(doc_copy)
    return leads

@router.get("/customer", response_model=List[dict])
def list_customer_leads(current_user: dict = Depends(require_role(["customer"]))):
    leads_col = get_collection("leads")
    
    cursor = leads_col.find({"customerId": str(current_user["_id"])})
    leads = []
    for doc in cursor:
        doc_copy = doc.copy()
        doc_copy["id"] = str(doc_copy["_id"])
        leads.append(doc_copy)
    return leads

@router.put("/{lead_id}/status", response_model=dict)
def update_lead_status(lead_id: str, data: StatusUpdate, current_user: dict = Depends(require_role(["company"]))):
    companies_col = get_collection("companies")
    leads_col = get_collection("leads")
    
    company = companies_col.find_one({"userId": str(current_user["_id"])})
    if not company:
         raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company profile not found"
        )
         
    lead = leads_col.find_one({"_id": lead_id})
    if not lead:
         raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found"
        )
         
    if lead["companyId"] != str(company["_id"]):
         raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to manage this lead"
        )
         
    leads_col.update_one(
        {"_id": lead_id},
        {"$set": {"status": data.status}}
    )
    
    return {"message": "Lead status updated successfully."}
