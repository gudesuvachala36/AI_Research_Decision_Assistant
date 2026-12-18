import os
import re
import time

from pathlib import Path
from dotenv import load_dotenv

from langchain_core.prompts import ChatPromptTemplate
from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_groq import ChatGroq


# --------------------------------------------------
# Environment configuration
# --------------------------------------------------

PROJECT_DIR = Path(__file__).resolve().parent.parent

load_dotenv(PROJECT_DIR / "backend" / ".env", override=True)

CHROMA_DIR = os.getenv(
    "CHROMA_DIR",
    str(PROJECT_DIR / "chroma_db")
)

EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

GROQ_MODEL = os.getenv(
    "GROQ_MODEL",
    "openai/gpt-oss-120b"
)


# --------------------------------------------------
# Lazy initialization of embeddings
# --------------------------------------------------

_embeddings = None


def get_embeddings():
    global _embeddings

    if _embeddings is None:
        _embeddings = HuggingFaceEmbeddings(
            model_name=EMBEDDING_MODEL
        )

    return _embeddings


# --------------------------------------------------
# Initialize LLM
# --------------------------------------------------

llm = ChatGroq(
    model=GROQ_MODEL,
    groq_api_key=os.getenv("GROQ_API_KEY"),
    temperature=0,
)


# --------------------------------------------------
# Text splitter
# --------------------------------------------------

splitter = RecursiveCharacterTextSplitter(
    chunk_size=800,
    chunk_overlap=150,
)


# --------------------------------------------------
# ChromaDB collection management
# --------------------------------------------------

def safe_collection_name(session_id: str) -> str:
    value = re.sub(r"[^a-zA-Z0-9_-]", "", session_id)

    if not 3 <= len(value) <= 60:
        raise ValueError("Invalid session ID")

    return f"docs_{value}"


def get_vectorstore(session_id: str) -> Chroma:
    return Chroma(
        collection_name=safe_collection_name(session_id),
        embedding_function=get_embeddings(),
        persist_directory=CHROMA_DIR,
    )


# --------------------------------------------------
# Document loading
# --------------------------------------------------

def load_document(file_path: str):
    path = Path(file_path)

    if path.suffix.lower() == ".pdf":
        loader = PyPDFLoader(str(path))
        return loader.load()

    if path.suffix.lower() == ".txt":
        try:
            loader = TextLoader(
                str(path),
                encoding="utf-8",
                autodetect_encoding=True,
            )
            return loader.load()

        except UnicodeDecodeError:
            loader = TextLoader(
                str(path),
                encoding="cp1252",
                autodetect_encoding=False,
            )
            return loader.load()

    raise ValueError(
        f"Unsupported file type: {path.suffix}"
    )


# --------------------------------------------------
# Document ingestion
# --------------------------------------------------

def ingest_document(file_path: str, session_id: str) -> int:

    documents = load_document(file_path)

    chunks = splitter.split_documents(documents)

    if not chunks:
        raise ValueError(
            "No readable text was found in the document."
        )

    for chunk in chunks:
        chunk.metadata["source"] = Path(file_path).name

    store = get_vectorstore(session_id)

    store.add_documents(chunks)

    return len(chunks)


# --------------------------------------------------
# RAG question answering
# --------------------------------------------------

def ask_question(question: str, session_id: str) -> dict:

    store = get_vectorstore(session_id)

    if store._collection.count() == 0:
        raise ValueError(
            "Upload a document before asking questions."
        )

    matches = store.similarity_search_with_score(
        question,
        k=3,
    )

    if not matches:
        raise ValueError(
            "No relevant document content was found."
        )

    context_parts = []
    sources = []

    for document, score in matches:

        source = document.metadata.get(
            "source",
            "Unknown"
        )

        page = document.metadata.get("page")

        label = source

        if page is not None:
            label += f" (page {int(page) + 1})"

        context_parts.append(
            f"Source: {label}\n{document.page_content}"
        )

        sources.append({
            "source": source,
            "page": (
                int(page) + 1
                if page is not None
                else None
            ),
            "content": document.page_content[:900],
        })

    context = "\n\n".join(context_parts)

    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            """You are an AI Research and Business Assistant.

Answer the user's question clearly and concisely using
only the provided document context.

State when the context is insufficient.

Do not invent facts, statistics, quotations, or sources.

Document context:
{context}"""
        ),
        ("human", "{question}"),
    ])

    response = (prompt | llm).invoke({
        "context": context,
        "question": question,
    })

    content = response.content

    if isinstance(content, str):
        answer_text = content

    elif isinstance(content, list):
        answer_text = "\n".join(
            item.get("text", "")
            for item in content
            if isinstance(item, dict)
            and item.get("type") == "text"
        )

    else:
        answer_text = (
            str(content)
            if content is not None
            else ""
        )

    if not answer_text.strip():
        raise ValueError(
            "The AI model returned an empty answer."
        )

    return {
        "answer": answer_text,
        "sources": sources,
    }