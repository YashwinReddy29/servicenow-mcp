import logging
import os
import sys
import time
from typing import Any, Dict, List

sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from schemas import ToolCallRequest, ToolCallResponse, ToolDefinition
from snow_client import test_connection
from auth.api_keys import resolve, can_use_tool

from tools.incident_tools  import (
    get_incidents, get_incident, search_incidents,
    create_incident, update_incident, add_work_note, get_stats,
)
from tools.change_tools    import get_change_requests
from tools.cmdb_tools      import get_cmdb_items
from tools.knowledge_tools import get_kb_articles, get_user, run_snow_query

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="ServiceNow MCP Server",
    description="Production MCP server exposing 12 ServiceNow tools for AI agents with RBAC and audit logging.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Tool registry ──────────────────────────────────────────────────────
TOOLS: Dict[str, Any] = {
    "get_incidents":       get_incidents,
    "get_incident":        get_incident,
    "search_incidents":    search_incidents,
    "create_incident":     create_incident,
    "update_incident":     update_incident,
    "add_work_note":       add_work_note,
    "get_stats":           get_stats,
    "get_change_requests": get_change_requests,
    "get_cmdb_items":      get_cmdb_items,
    "get_kb_articles":     get_kb_articles,
    "get_user":            get_user,
    "run_snow_query":      run_snow_query,
}

TOOL_DEFS: List[Dict] = [
    {"name": "get_incidents",       "description": "Fetch incidents with optional filters (state, priority, category)", "params": ["limit","state","priority","category"],              "category": "incidents"},
    {"name": "get_incident",        "description": "Fetch a single incident by number (e.g. INC0000001)",               "params": ["number"],                                          "category": "incidents"},
    {"name": "search_incidents",    "description": "Full-text search across incident descriptions",                      "params": ["keyword","limit"],                                 "category": "incidents"},
    {"name": "create_incident",     "description": "Create a new incident in ServiceNow",                                "params": ["short_description","description","category","priority","caller","assignment_group","work_notes"], "category": "incidents"},
    {"name": "update_incident",     "description": "Update an existing incident by sys_id",                              "params": ["sys_id","priority","state","assignment_group","assigned_to","work_notes","close_notes"],          "category": "incidents"},
    {"name": "add_work_note",       "description": "Add a work note to any ServiceNow record",                           "params": ["table","sys_id","note"],                           "category": "incidents"},
    {"name": "get_stats",           "description": "Get incident statistics — active count by priority",                 "params": [],                                                  "category": "incidents"},
    {"name": "get_change_requests", "description": "Fetch change requests with optional filters",                        "params": ["limit","state","change_type"],                     "category": "changes"},
    {"name": "get_cmdb_items",      "description": "Query CMDB configuration items",                                    "params": ["ci_class","name_contains","limit"],                "category": "cmdb"},
    {"name": "get_kb_articles",     "description": "Search knowledge base articles by keyword",                         "params": ["keyword","limit"],                                 "category": "knowledge"},
    {"name": "get_user",            "description": "Look up a ServiceNow user by name or email",                        "params": ["name_or_email"],                                   "category": "users"},
    {"name": "run_snow_query",      "description": "Run a generic query on any ServiceNow table",                       "params": ["table","query","fields","limit"],                  "category": "advanced"},
]

# ── Audit log (in-memory, swap for DB in production) ──────────────────
audit_log: list = []


# ── Endpoints ──────────────────────────────────────────────────────────
@app.get("/health")
def health():
    conn = test_connection()
    return {"status": "ok", "servicenow": conn}


@app.get("/tools", response_model=List[Dict])
def list_tools():
    return TOOL_DEFS


@app.post("/tools/call", response_model=ToolCallResponse)
def call_tool(payload: ToolCallRequest):
    api_key   = payload.api_key or "snow-admin-key"
    client    = resolve(api_key)

    if not client:
        raise HTTPException(401, "Invalid API key.")

    if not can_use_tool(api_key, payload.tool_name):
        raise HTTPException(403, f"Key '{client['name']}' cannot access '{payload.tool_name}'.")

    if payload.tool_name not in TOOLS:
        raise HTTPException(404, f"Tool '{payload.tool_name}' not found.")

    t0 = time.perf_counter()
    try:
        result     = TOOLS[payload.tool_name](**payload.params)
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        count      = len(result) if isinstance(result, list) else 1

        audit_log.append({
            "client":    client["name"],
            "tool":      payload.tool_name,
            "params":    payload.params,
            "rows":      count,
            "latency_ms": latency_ms,
            "success":   True,
        })

        return ToolCallResponse(
            tool_name=payload.tool_name,
            result=result,
            result_count=count,
            latency_ms=latency_ms,
        )
    except Exception as e:
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        audit_log.append({
            "client": client["name"], "tool": payload.tool_name,
            "params": payload.params, "rows": 0,
            "latency_ms": latency_ms, "success": False, "error": str(e),
        })
        raise HTTPException(500, str(e))


@app.get("/audit")
def get_audit(limit: int = 50):
    return audit_log[-limit:]


@app.get("/keys")
def list_keys():
    from auth.api_keys import API_KEYS
    return [{"key": k, "name": v["name"], "tier": v["tier"],
             "tools": v["tools"]} for k, v in API_KEYS.items()]