"""Simple API key management."""
from __future__ import annotations

API_KEYS = {
    "snow-admin-key":   {"name": "Admin Agent",    "tier": "admin",    "tools": ["*"]},
    "snow-reader-key":  {"name": "Reader Agent",   "tier": "reader",   "tools": ["get_incidents","get_incident","search_incidents","get_change_requests","get_cmdb_items","get_kb_articles","get_user","get_stats"]},
    "snow-ops-key":     {"name": "Ops Agent",      "tier": "ops",      "tools": ["get_incidents","get_incident","search_incidents","update_incident","add_work_note","get_stats","get_change_requests"]},
}


def resolve(api_key: str) -> dict | None:
    return API_KEYS.get(api_key)


def can_use_tool(api_key: str, tool_name: str) -> bool:
    client = resolve(api_key)
    if not client:
        return False
    tools = client.get("tools", [])
    return "*" in tools or tool_name in tools