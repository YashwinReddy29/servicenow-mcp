from __future__ import annotations
from snow_client import search_knowledge, fetch_user, run_table_query


def get_kb_articles(keyword: str, limit: int = 5) -> list:
    """Search ServiceNow knowledge base articles by keyword."""
    return search_knowledge(keyword, limit=limit)


def get_user(name_or_email: str) -> dict:
    """Look up a ServiceNow user by name or email."""
    result = fetch_user(name_or_email)
    return result or {"error": f"User '{name_or_email}' not found"}


def run_snow_query(
    table: str,
    query: str = "",
    fields: str = "sys_id,number,short_description",
    limit: int = 20,
) -> list:
    """
    Run a generic ServiceNow table query.
    Supports any table: incident, change_request, cmdb_ci, sys_user, etc.
    """
    return run_table_query(table=table, query=query, fields=fields, limit=limit)