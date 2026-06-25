import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import auth, products, leads, analytics, chat

app = FastAPI(
    title="GrowthMatch AI API",
    description="Backend API for AI-Powered Customer Intent & Business Growth Marketplace",
    version="1.0.0"
)

# Set up CORS middleware to allow Next.js client connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development ease; narrow down in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(auth.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(leads.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "GrowthMatch AI Backend API",
        "version": "1.0.0"
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
