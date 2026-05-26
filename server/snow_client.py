"""ServiceNow REST API client — all table operations."""
from __future__ import annotations
import os
from typing import Any, Dict, List, Optional
import requests
from dotenv import load_dotenv

load_dotenv()

INSTANCE = os.getenv("SNOW_INSTANCE", "dev371350")
USER     = os.getenv("SNOW_USER", "admin")
PASSWORD = os.getenv("SNOW_PASSWORD", "")
BASE     = f"https://{INSTANCE}.service-now.com/api/now"

FIELDS = {
    "incident": "sys_id,number,short_description,description,priority,state,category,subcategory,assigned_to,assignment_group,caller_id,sys_created_on,sys_updated_on,resolved_at,close_notes,work_notes",
    "change_request": "sys_id,number,short_description,description,priority,state,type,risk,impact,assigned_to,assignment_group,start_date,end_date,sys_created_on",
    "cmdb_ci": "sys_id,name,sys_class_name,operational_status,environment,assigned_to,support_group,sys_created_on",
    "kb_knowledge": "sys_id,number,short_description,text,category,author,sys_created_on,sys_updated_on",
    "sys_user": "sys_id,name,email,title,department,phone,active",
}


def _session() -> requests.Session:
    s = requests.Session()
    s.auth    = (USER, PASSWORD)
    s.headers = {"Content-Type": "application/json", "Accept": "application/json"}
    return s


def _get(table: str, params: dict) -> List[Dict]:
    try:
        r = _session().get(f"{BASE}/table/{table}", params=params, timeout=15)
        r.raise_for_status()
        return r.json().get("result", [])
    except Exception as e:
        return [{"error": str(e)}]


def _patch(table: str, sys_id: str, payload: dict) -> Dict:
    try:
        r = _session().patch(f"{BASE}/table/{table}/{sys_id}", json=payload, timeout=15)
        r.raise_for_status()
        return r.json().get("result", {})
    except Exception as e:
        return {"error": str(e)}


def _post(table: str, payload: dict) -> Dict:
    try:
        r = _session().post(f"{BASE}/table/{table}", json=payload, timeout=15)
        r.raise_for_status()
        return r.json().get("result", {})
    except Exception as e:
        return {"error": str(e)}


# ── Incidents ──────────────────────────────────────────────────────────
def fetch_incidents(
    limit: int = 20,
    state: Optional[str] = None,
    priority: Optional[int] = None,
    assigned_to: Optional[str] = None,
    category: Optional[str] = None,
) -> List[Dict]:
    query = "ORDERBYDESCsys_created_on"
    if state:    query += f"^state={state}"
    if priority: query += f"^priority={priority}"
    if category: query += f"^category={category}"
    return _get("incident", {
        "sysparm_limit": min(limit, 100),
        "sysparm_fields": FIELDS["incident"],
        "sysparm_query": query,
    })


def fetch_incident_by_number(number: str) -> Optional[Dict]:
    results = _get("incident", {
        "sysparm_query": f"number={number}",
        "sysparm_fields": FIELDS["incident"],
        "sysparm_limit": 1,
    })
    return results[0] if results else None


def search_incidents_text(keyword: str, limit: int = 10) -> List[Dict]:
    return _get("incident", {
        "sysparm_limit": limit,
        "sysparm_fields": FIELDS["incident"],
        "sysparm_query": f"short_descriptionLIKE{keyword}^ORdescriptionLIKE{keyword}^ORDERBYDESCsys_created_on",
    })


def create_snow_incident(
    short_description: str,
    description: str = "",
    category: str = "inquiry",
    priority: int = 3,
    caller: str = "",
    assignment_group: str = "",
    work_notes: str = "",
) -> Dict:
    payload = {
        "short_description": short_description,
        "description":       description,
        "category":          category,
        "priority":          str(priority),
    }
    if caller:            payload["caller_id"]         = caller
    if assignment_group:  payload["assignment_group"]  = assignment_group
    if work_notes:        payload["work_notes"]        = work_notes
    return _post("incident", payload)


def update_snow_incident(
    sys_id: str,
    priority: Optional[int] = None,
    state: Optional[str] = None,
    assignment_group: Optional[str] = None,
    assigned_to: Optional[str] = None,
    work_notes: Optional[str] = None,
    close_notes: Optional[str] = None,
) -> Dict:
    payload = {}
    if priority is not None:  payload["priority"]         = str(priority)
    if state:                 payload["state"]            = state
    if assignment_group:      payload["assignment_group"] = assignment_group
    if assigned_to:           payload["assigned_to"]      = assigned_to
    if work_notes:            payload["work_notes"]       = work_notes
    if close_notes:           payload["close_notes"]      = close_notes
    return _patch("incident", sys_id, payload)


def add_work_note_to_record(table: str, sys_id: str, note: str) -> Dict:
    return _patch(table, sys_id, {"work_notes": note})


def get_incident_stats() -> Dict:
    try:
        s = _session()
        counts = {}
        for priority in [1, 2, 3, 4]:
            r = s.get(f"{BASE}/stats/incident", params={
                "sysparm_query": f"priority={priority}^active=true",
                "sysparm_count": "true",
            }, timeout=10)
            counts[f"p{priority}_active"] = r.json().get("result", {}).get("stats", {}).get("count", 0)

        total_r = s.get(f"{BASE}/stats/incident", params={
            "sysparm_query": "active=true",
            "sysparm_count": "true",
        }, timeout=10)
        counts["total_active"] = total_r.json().get("result", {}).get("stats", {}).get("count", 0)
        return counts
    except Exception as e:
        return {"error": str(e)}


# ── Change Requests ────────────────────────────────────────────────────
def fetch_changes(
    limit: int = 20,
    state: Optional[str] = None,
    change_type: Optional[str] = None,
) -> List[Dict]:
    query = "ORDERBYDESCsys_created_on"
    if state:       query += f"^state={state}"
    if change_type: query += f"^type={change_type}"
    return _get("change_request", {
        "sysparm_limit": min(limit, 50),
        "sysparm_fields": FIELDS["change_request"],
        "sysparm_query": query,
    })


# ── CMDB ───────────────────────────────────────────────────────────────
def fetch_cmdb_items(
    ci_class: Optional[str] = None,
    name_contains: Optional[str] = None,
    limit: int = 20,
) -> List[Dict]:
    query = "operational_status=1"
    if ci_class:       query += f"^sys_class_name={ci_class}"
    if name_contains:  query += f"^nameLIKE{name_contains}"
    return _get("cmdb_ci", {
        "sysparm_limit": min(limit, 50),
        "sysparm_fields": FIELDS["cmdb_ci"],
        "sysparm_query": query,
    })


# ── Knowledge Base ─────────────────────────────────────────────────────
def search_knowledge(keyword: str, limit: int = 5) -> List[Dict]:
    return _get("kb_knowledge", {
        "sysparm_limit": limit,
        "sysparm_fields": FIELDS["kb_knowledge"],
        "sysparm_query": f"short_descriptionLIKE{keyword}^ORtextLIKE{keyword}^workflow_state=published",
    })


# ── Users ──────────────────────────────────────────────────────────────
def fetch_user(name_or_email: str) -> Optional[Dict]:
    results = _get("sys_user", {
        "sysparm_query": f"nameLIKE{name_or_email}^ORemailLIKE{name_or_email}",
        "sysparm_fields": FIELDS["sys_user"],
        "sysparm_limit": 1,
    })
    return results[0] if results else None


# ── Generic table query ────────────────────────────────────────────────
def run_table_query(
    table: str,
    query: str = "",
    fields: str = "sys_id,name,number,short_description",
    limit: int = 20,
) -> List[Dict]:
    return _get(table, {
        "sysparm_query": query,
        "sysparm_fields": fields,
        "sysparm_limit": min(limit, 100),
    })


def test_connection() -> Dict:
    try:
        r = _session().get(f"{BASE}/table/incident",
                           params={"sysparm_limit": 1}, timeout=10)
        r.raise_for_status()
        return {"connected": True, "instance": INSTANCE}
    except Exception as e:
        return {"connected": False, "error": str(e)}