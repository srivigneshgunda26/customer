import os
import sys
import unittest
from bson import ObjectId

# Add backend directory to path to support imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config import config
from database import get_collection
from auth import get_password_hash, verify_password, create_access_token
from ai_service import generate_embedding, analyze_problem
from vector_search import cosine_similarity, find_matching_products

class TestGrowthMatchBackend(unittest.TestCase):

    def test_config(self):
        print("\n[TEST] Verifying Configurations...")
        self.assertIsNotNone(config.GEMINI_API_KEY)
        self.assertIsNotNone(config.MONGO_URI)
        self.assertIsNotNone(config.JWT_SECRET)
        print("-> Configs successfully verified.")

    def test_database_and_fallback(self):
        print("\n[TEST] Verifying Database and Fallback engine...")
        users = get_collection("users")
        
        # Test clean inserts
        test_email = "tester@growthmatch.ai"
        users.delete_one({"email": test_email})
        
        insert_res = users.insert_one({
            "name": "Test User",
            "email": test_email,
            "role": "customer"
        })
        self.assertIsNotNone(insert_res.inserted_id)
        
        # Test find
        found = users.find_one({"email": test_email})
        self.assertIsNotNone(found)
        self.assertEqual(found["name"], "Test User")
        
        # Test update
        users.update_one({"email": test_email}, {"$set": {"name": "Updated Test User"}})
        found_updated = users.find_one({"email": test_email})
        self.assertEqual(found_updated["name"], "Updated Test User")
        
        # Clean up
        users.delete_one({"email": test_email})
        self.assertIsNone(users.find_one({"email": test_email}))
        print("-> Database CRUD operations verified.")

    def test_auth(self):
        print("\n[TEST] Verifying Security Password Cryptography & JWT Token generation...")
        password = "securePassword123!"
        hashed = get_password_hash(password)
        self.assertNotEqual(password, hashed)
        self.assertTrue(verify_password(password, hashed))
        self.assertFalse(verify_password("wrongPassword", hashed))
        
        # Token test
        token = create_access_token(data={"sub": "admin@growthmatch.ai"})
        self.assertIsNotNone(token)
        self.assertTrue(len(token) > 20)
        print("-> Security layer verified.")

    def test_vector_similarity_math(self):
        print("\n[TEST] Verifying Cosine Similarity Vector Math...")
        v1 = [1.0, 0.0, 0.0]
        v2 = [1.0, 0.0, 0.0]
        v3 = [0.0, 1.0, 0.0]
        
        self.assertAlmostEqual(cosine_similarity(v1, v2), 1.0)
        self.assertAlmostEqual(cosine_similarity(v1, v3), 0.0)
        
        # Test scaled match scoring
        products_col = get_collection("products")
        # Ensure collection is not empty
        test_prod_id = str(ObjectId())
        products_col.insert_one({
            "_id": test_prod_id,
            "name": "Test Search Product",
            "isApproved": True,
            "embedding": [0.1] * 3072,
            "category": "Marketing Automation"
        })
        
        query_emb = [0.1] * 3072
        matches = find_matching_products(query_emb, limit=1)
        self.assertTrue(len(matches) > 0)
        self.assertEqual(matches[0]["name"], "Test Search Product")
        
        products_col.delete_one({"_id": test_prod_id})
        print("-> Vector Similarity Search engine verified.")

    def test_ai_fallback_nlu(self):
        print("\n[TEST] Verifying AI Natural Language Processing fallback routing...")
        # Since we might not have internet or a valid key, let's verify NLU returns structured response
        analysis = analyze_problem("I own an ecommerce store. Customers leave without purchasing. How can I improve sales?")
        self.assertIn("industry", analysis)
        self.assertIn("problem", analysis)
        self.assertEqual(analysis["industry"], "E-commerce")
        
        # Verify embedding generator gives correct dimensions (3072-dim floats)
        emb = generate_embedding("sample search text")
        self.assertEqual(len(emb), 3072)
        self.assertTrue(isinstance(emb[0], float))
        print("-> AI Fallbacks and Embeddings engine verified.")

if __name__ == "__main__":
    unittest.main()
