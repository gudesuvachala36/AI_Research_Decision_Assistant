
# import os
# import re
# import tempfile
# from pathlib import Path

# from dotenv import load_dotenv
# from fastapi import FastAPI, File, Form, HTTPException, UploadFile
# from fastapi.middleware.cors import CORSMiddleware
# from pydantic import BaseModel, Field

# from rag_pipeline import ask_question, ingest_document

# load_dotenv()

# app = FastAPI(title="AI Research & Business Assistant")

# frontend_url = os.getenv(
#     "FRONTEND_URL", "http://localhost:5173"
# ).rstrip("/")

# allowed_origins = list({
#     "http://localhost:5173",
#     "http://127.0.0.1:5173",
#     frontend_url,
# })

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=allowed_origins,
#     allow_credentials=False,
#     allow_methods=["GET", "POST"],
#     allow_headers=["Content-Type"],
# )

# class QuestionRequest(BaseModel):
#     session_id: str = Field(min_length=32, max_length=36)
#     question: str = Field(min_length=1, max_length=2000)

#  class BuildRequest(BaseModel):
#     session_id: str = Field(min_length=32, max_length=36)   

# def validate_session_id(session_id: str):
#     if not re.fullmatch(r"[a-fA-F0-9-]{32,36}", session_id):
#         raise HTTPException(status_code=400, detail="Invalid session ID.")

# @app.get("/")
# def home():
#     return {"message": "AI Research & Business Assistant API is running"}

# @app.get("/health")
# def health():
#     return {"status": "ok"}

# @app.post("/upload")
# async def upload_document(
#     session_id: str = Form(...),
#     file: UploadFile = File(...),
# ):
#     validate_session_id(session_id)

#     filename = Path(file.filename or "").name
#     suffix = Path(filename).suffix.lower()

#     if suffix not in {".pdf", ".txt"}:
#         raise HTTPException(
#             status_code=400,
#             detail="Upload a PDF or TXT document.",
#         )

#     # Basic upload limit: 10 MB.
#     content = await file.read(10 * 1024 * 1024 + 1)

#     if len(content) > 10 * 1024 * 1024:
#         raise HTTPException(
#             status_code=413,
#             detail="File size must not exceed 10 MB.",
#         )

#     if not content:
#         raise HTTPException(status_code=400, detail="File is empty.")

#     temp_path = None

#     try:
#         with tempfile.NamedTemporaryFile(
#             suffix=suffix, delete=False
#         ) as temp:
#             temp.write(content)
#             temp_path = temp.name

#         chunks = ingest_document(temp_path, session_id)

#         return {
#             "message": "Document indexed successfully.",
#             "filename": filename,
#             "chunks": chunks,
#             "session_id": session_id,
#         }

#     except ValueError as exc:
#         raise HTTPException(status_code=400, detail=str(exc))
#     except Exception:
#         raise HTTPException(
#             status_code=500,
#             detail="Document processing failed. Check backend logs.",
#         )
#     finally:
#         if temp_path and os.path.exists(temp_path):
#             os.remove(temp_path)


# @app.post("/build")
# def build_knowledge_base(request: BuildRequest):
#     validate_session_id(request.session_id)

#     # Check both likely data-folder locations.
#     project_dir = Path(__file__).resolve().parent.parent
#     backend_dir = Path(__file__).resolve().parent

#     data_dirs = [
#         backend_dir / "data",
#         project_dir / "data",
#     ]

#     # Collect supported documents without processing a file twice.
#     documents = {}
#     for data_dir in data_dirs:
#         if data_dir.is_dir():
#             for path in data_dir.iterdir():
#                 if path.is_file() and path.suffix.lower() in {".txt", ".pdf"}:
#                     documents[str(path.resolve())] = path

#     if not documents:
#         raise HTTPException(
#             status_code=404,
#             detail=(
#                 "No TXT or PDF documents found. "
#                 "Add documents to backend/data or the project data folder."
#             ),
#         )

#     indexed_files = []
#     total_chunks = 0

#     try:
#         for path in documents.values():
#             chunks = ingest_document(str(path), request.session_id)
#             chunk_count = int(chunks or 0)

#             indexed_files.append({
#                 "name": path.name,
#                 "chunks": chunk_count,
#             })
#             total_chunks += chunk_count

#         return {
#             "message": "Knowledge base built successfully.",
#             "documents": len(indexed_files),
#             "chunks": total_chunks,
#             "files": indexed_files,
#             "session_id": request.session_id,
#         }

#     except ValueError as exc:
#         raise HTTPException(status_code=400, detail=str(exc))
#     except Exception:
#         raise HTTPException(
#             status_code=500,
#             detail="Knowledge base building failed. Check backend logs.",
#         )


# @app.post("/ask")
# def ask(request: QuestionRequest):
#     validate_session_id(request.session_id)

#     try:
#         return ask_question(
#             request.question.strip(),
#             request.session_id,
#         )
#     except ValueError as exc:
#         raise HTTPException(status_code=400, detail=str(exc))
#     except Exception:
#         raise HTTPException(
#             status_code=500,
#             detail="Answer generation failed. Check backend logs.",
#         )




# import os
# import re
# import tempfile
# import traceback
# from pathlib import Path


# from dotenv import load_dotenv
# from fastapi import FastAPI, File, Form, HTTPException, UploadFile
# from fastapi.middleware.cors import CORSMiddleware
# from pydantic import BaseModel, Field

# # from rag_pipeline import ask_question, ingest_document
# from backend.rag_pipeline import ask_question, ingest_document


import os
import re
import tempfile
import traceback
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Load environment variables FIRST
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env", override=True)

# Import RAG pipeline AFTER loading environment variables
from backend.rag_pipeline import ask_question, ingest_document


# --------------------------------------------------
# Load environment variables
# --------------------------------------------------
load_dotenv()

# --------------------------------------------------
# Directory configuration
# --------------------------------------------------
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent

# Your existing documents are in:
# backend/data/documents/
DATA_DIRS = [
    BACKEND_DIR / "data",
    PROJECT_DIR / "data",
]


# --------------------------------------------------
# Initialize FastAPI
# --------------------------------------------------
app = FastAPI(title="AI Research & Business Assistant")


# --------------------------------------------------
# Configure CORS for React + Vite
# --------------------------------------------------
frontend_url = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173",
).rstrip("/")

allowed_origins = list({
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    frontend_url,
})

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# --------------------------------------------------
# Request models
# --------------------------------------------------
class QuestionRequest(BaseModel):
    session_id: str = Field(min_length=32, max_length=36)
    question: str = Field(min_length=1, max_length=2000)


class BuildRequest(BaseModel):
    session_id: str = Field(min_length=32, max_length=36)


# --------------------------------------------------
# Validate session ID
# --------------------------------------------------
def validate_session_id(session_id: str):
    if not re.fullmatch(r"[a-fA-F0-9-]{32,36}", session_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid session ID.",
        )


# --------------------------------------------------
# Find TXT and PDF documents recursively
# --------------------------------------------------
def find_documents():
    documents = {}

    for data_dir in DATA_DIRS:
        if not data_dir.is_dir():
            print(f"Data directory not found: {data_dir}")
            continue

        print(f"Searching documents in: {data_dir}")

        for pattern in ("*.txt", "*.pdf"):
            for path in data_dir.rglob(pattern):
                if path.is_file():
                    resolved_path = path.resolve()
                    documents[str(resolved_path)] = resolved_path

    result = sorted(
        documents.values(),
        key=lambda path: str(path).lower(),
    )

    print(f"Total documents found: {len(result)}")

    for path in result:
        print(f"  - {path}")

    return result


# --------------------------------------------------
# Home endpoint
# --------------------------------------------------
@app.get("/")
def home():
    return {
        "message": "AI Research & Business Assistant API is running",
        "endpoints": {
            "home": "/",
            "health": "/health",
            "upload": "/upload",
            "build_knowledge_base": "/build",
            "ask_question": "/ask",
            "api_documentation": "/docs",
        },
    }


# --------------------------------------------------
# Health check endpoint
# --------------------------------------------------
@app.get("/health")
def health():
    return {"status": "ok"}


# --------------------------------------------------
# List available source documents
# --------------------------------------------------
@app.get("/documents")
def list_documents():
    documents = find_documents()

    return {
        "total_documents": len(documents),
        "documents": [
            {
                "name": path.name,
                "path": str(path),
                "type": path.suffix.lower().lstrip("."),
            }
            for path in documents
        ],
    }


# --------------------------------------------------
# Upload and index a document
# --------------------------------------------------
@app.post("/upload")
async def upload_document(
    session_id: str = Form(...),
    file: UploadFile = File(...),
):
    validate_session_id(session_id)

    filename = Path(file.filename or "").name
    suffix = Path(filename).suffix.lower()

    if suffix not in {".pdf", ".txt"}:
        raise HTTPException(
            status_code=400,
            detail="Upload a PDF or TXT document.",
        )

    content = await file.read(10 * 1024 * 1024 + 1)

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 10 MB.",
        )

    if not content:
        raise HTTPException(
            status_code=400,
            detail="File is empty.",
        )

    temp_path = None

    try:
        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False,
        ) as temp:
            temp.write(content)
            temp_path = temp.name

        chunks = ingest_document(temp_path, session_id)

        return {
            "message": "Document indexed successfully.",
            "filename": filename,
            "chunks": int(chunks or 0),
            "session_id": session_id,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        print(f"Document processing error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Document processing failed. Check backend logs.",
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


# --------------------------------------------------
# Build knowledge base from existing data files
# --------------------------------------------------
@app.post("/build")
def build_knowledge_base(request: BuildRequest):
    validate_session_id(request.session_id)

    documents = find_documents()

    if not documents:
        raise HTTPException(
            status_code=404,
            detail=(
                "No TXT or PDF documents found. "
                "Expected documents under backend/data "
                "or the project data folder."
            ),
        )

    indexed_files = []
    total_chunks = 0

    try:
        for path in documents:
            print(f"Indexing document: {path}")

            chunks = ingest_document(
                str(path),
                request.session_id,
            )

            chunk_count = int(chunks or 0)

            indexed_files.append({
                "name": path.name,
                "chunks": chunk_count,
            })

            total_chunks += chunk_count

        return {
            "message": "Knowledge base built successfully.",
            "documents": len(indexed_files),
            "chunks": total_chunks,
            "files": indexed_files,
            "session_id": request.session_id,
        }

    # except ValueError as exc:
    #     raise HTTPException(
    #         status_code=400,
    #         detail=str(exc),
    #     )

    
    except ValueError as exc:
        print("Knowledge base validation error:", repr(exc))
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except Exception as exc:
        import traceback

        print("\n--- KNOWLEDGE BASE BUILD ERROR ---")
        print(repr(exc))
        traceback.print_exc()
        print("--- END ERROR ---\n")

        raise HTTPException(
            status_code=500,
            detail="Knowledge base building failed. Check backend logs.",
        )
    

# --------------------------------------------------
# Ask a question using the RAG pipeline
# --------------------------------------------------
@app.post("/ask")
def ask(request: QuestionRequest):
    validate_session_id(request.session_id)

    try:
        result = ask_question(
            request.question.strip(),
            request.session_id
        )
        return result

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception:
        import logging
        logging.exception("Answer generation failed")
        raise HTTPException(
            status_code=500,
            detail="Answer generation failed. Check backend logs."
        )

