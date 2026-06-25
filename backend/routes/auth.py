import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr
from database import get_collection
from auth import get_password_hash, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # "customer", "company", "admin"
    companyName: str = ""
    industry: str = ""
    description: str = ""
    website: str = ""

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str

@router.post("/register", response_model=Token)
def register(user_data: UserRegister):
    users_col = get_collection("users")
    companies_col = get_collection("companies")
    
    # Check if user already exists
    if users_col.find_one({"email": user_data.email}):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
        
    role = user_data.role
    if role not in ["customer", "company", "admin"]:
        role = "customer"
        
    # Hash password and store user
    password_hash = get_password_hash(user_data.password)
    user_doc = {
        "name": user_data.name,
        "email": user_data.email,
        "role": role,
        "passwordHash": password_hash,
        "createdAt": datetime.datetime.utcnow().isoformat()
    }
    
    user_result = users_col.insert_one(user_doc)
    user_id = str(user_result.inserted_id)
    
    # If the user is a company, register their company profile
    if role == "company":
        company_name = user_data.companyName or f"{user_data.name}'s Company"
        company_doc = {
            "userId": user_id,
            "companyName": company_name,
            "industry": user_data.industry or "Technology",
            "description": user_data.description or "",
            "website": user_data.website or "",
            "createdAt": datetime.datetime.utcnow().isoformat()
        }
        companies_col.insert_one(company_doc)
        
    # Generate token
    access_token = create_access_token(data={"sub": user_data.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": role,
        "name": user_data.name
    }

@router.post("/login", response_model=Token)
def login(login_data: UserLogin):
    users_col = get_collection("users")
    user = users_col.find_one({"email": login_data.email})
    
    if not user or not verify_password(login_data.password, user["passwordHash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = create_access_token(data={"sub": user["email"]})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user["role"],
        "name": user["name"]
    }

@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    user_info = {
        "id": str(current_user["_id"]),
        "name": current_user["name"],
        "email": current_user["email"],
        "role": current_user["role"]
    }
    
    if current_user["role"] == "company":
        companies_col = get_collection("companies")
        company = companies_col.find_one({"userId": str(current_user["_id"])})
        if company:
            user_info["company"] = {
                "id": str(company["_id"]),
                "companyName": company["companyName"],
                "industry": company["industry"],
                "description": company["description"],
                "website": company["website"]
            }
            
    return user_info
