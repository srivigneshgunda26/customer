import os
import json
import logging
from bson import ObjectId
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from config import config

logger = logging.getLogger("growthmatch.database")
logging.basicConfig(level=logging.INFO)

# A transparent fallback JSON-file database that mimics PyMongo collection methods
class JSONCollection:
    def __init__(self, db_path, collection_name):
        self.db_path = db_path
        self.name = collection_name

    def _read_data(self):
        if not os.path.exists(self.db_path):
            return {}
        try:
            with open(self.db_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}

    def _write_data(self, data):
        try:
            with open(self.db_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, default=str)
        except Exception as e:
            logger.error(f"Error writing to JSON fallback DB: {e}")

    def _match_query(self, doc, query):
        for key, val in query.items():
            if key == "_id":
                doc_id = str(doc.get("_id"))
                query_id = str(val)
                # Handle pymongo query operator if dictionary
                if isinstance(val, dict):
                    if "$in" in val:
                        string_ids = [str(x) for x in val["$in"]]
                        if doc_id not in string_ids:
                            return False
                    continue
                if doc_id != query_id:
                    return False
            else:
                # Handle dictionary query operators (like $gt, $lt, $in)
                if isinstance(val, dict):
                    doc_val = doc.get(key)
                    if "$in" in val:
                        if doc_val not in val["$in"]:
                            return False
                    elif "$regex" in val:
                        import re
                        pattern = val["$regex"]
                        flags = 0
                        if "$options" in val and "i" in val["$options"]:
                            flags = re.IGNORECASE
                        if not re.search(pattern, str(doc_val or ""), flags):
                            return False
                    continue
                if doc.get(key) != val:
                    return False
        return True

    def find_one(self, query=None):
        if query is None:
            query = {}
        data = self._read_data()
        docs = data.get(self.name, [])
        for doc in docs:
            if self._match_query(doc, query):
                # Return a copy with string ID converted or kept
                return doc.copy()
        return None

    def find(self, query=None):
        if query is None:
            query = {}
        data = self._read_data()
        docs = data.get(self.name, [])
        results = []
        for doc in docs:
            if self._match_query(doc, query):
                results.append(doc.copy())
        
        # Mimic PyMongo cursor: allow iteration and custom sort/limit modifiers
        class DummyCursor:
            def __init__(self, items):
                self.items = items
            def __iter__(self):
                return iter(self.items)
            def sort(self, *args, **kwargs):
                # Simplistic sort
                if args:
                    key = args[0]
                    direction = args[1] if len(args) > 1 else 1
                    self.items.sort(key=lambda x: x.get(key) or "", reverse=(direction < 0))
                return self
            def limit(self, count):
                self.items = self.items[:count]
                return self
            def __getitem__(self, index):
                return self.items[index]
            def to_list(self, length=None):
                return self.items
        
        return DummyCursor(results)

    def insert_one(self, document):
        data = self._read_data()
        if self.name not in data:
            data[self.name] = []
        
        doc = document.copy()
        if "_id" not in doc:
            doc["_id"] = str(ObjectId())
        else:
            doc["_id"] = str(doc["_id"])
            
        data[self.name].append(doc)
        self._write_data(data)
        
        class InsertOneResult:
            def __init__(self, inserted_id):
                self.inserted_id = inserted_id
        return InsertOneResult(doc["_id"])

    def update_one(self, query, update):
        data = self._read_data()
        docs = data.get(self.name, [])
        updated = False
        
        for doc in docs:
            if self._match_query(doc, query):
                # Handle $set
                if "$set" in update:
                    for k, v in update["$set"].items():
                        doc[k] = v
                if "$push" in update:
                    for k, v in update["$push"].items():
                        if k not in doc:
                            doc[k] = []
                        doc[k].append(v)
                if "$inc" in update:
                    for k, v in update["$inc"].items():
                        doc[k] = doc.get(k, 0) + v
                updated = True
                break
                
        if updated:
            self._write_data(data)
            
        class UpdateResult:
            def __init__(self, matched_count, modified_count):
                self.matched_count = matched_count
                self.modified_count = modified_count
        return UpdateResult(1 if updated else 0, 1 if updated else 0)

    def delete_one(self, query):
        data = self._read_data()
        docs = data.get(self.name, [])
        deleted = False
        
        for i, doc in enumerate(docs):
            if self._match_query(doc, query):
                docs.pop(i)
                deleted = True
                break
                
        if deleted:
            self._write_data(data)
            
        class DeleteResult:
            def __init__(self, deleted_count):
                self.deleted_count = deleted_count
        return DeleteResult(1 if deleted else 0)

    def count_documents(self, query=None):
        if query is None:
            query = {}
        data = self._read_data()
        docs = data.get(self.name, [])
        count = 0
        for doc in docs:
            if self._match_query(doc, query):
                count += 1
        return count


class JSONFallbackDatabase:
    def __init__(self, db_path):
        self.db_path = db_path

    def __getitem__(self, name):
        return JSONCollection(self.db_path, name)


# Initialize Database Client
db = None
is_mongo_active = False

try:
    # Try connecting to MongoDB with a short timeout
    client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=2000)
    # Trigger a command to verify connection
    client.server_info()
    db = client.get_database()
    is_mongo_active = True
    logger.info("Successfully connected to MongoDB.")
except (ConnectionFailure, ServerSelectionTimeoutError, Exception) as e:
    logger.warning(f"Could not connect to MongoDB ({e}). Falling back to JSON local file database.")
    fallback_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "db_fallback.json")
    db = JSONFallbackDatabase(fallback_path)
    is_mongo_active = False

def get_collection(name):
    return db[name]
