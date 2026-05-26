from __future__ import annotations
from typing import Optional
from snow_client import (
    fetch_incidents, fetch_incident_by_number, search_incidents_text,
    create_snow_incident, update_snow_incident,
    add_work_note_to_record, get_incident_stats,
)


def get_incidents(
    limit: int = 20,
    state: Optional[str] = None,
    priority: Optional[int] = None,
    category: Optional[str] = None,
) -> list:
    """
    Fetch incidents from ServiceNow with optional filters.
    state: '1'=New, '2'=In Progress, '6'=Resolved, '7'=Closed
    priority: 1=Critical, 2=High, 3=Moderate, 4=Low
    """
    return fetch_incidents(limit=limit, state=state,
                           priority=priority, category=category)


def get_incident(number: str) -> dict:
    """Fetch a single incident by its number (e.g. INC0000001)."""
    result = fetch_incident_by_number(number)
    return result or {"error": f"Incident {number} not found"}


def search_incidents(keyword: str, limit: int = 10) -> list:
    """Full-text search across incident short_description and description."""
    return search_incidents_text(keyword, limit=limit)


def create_incident(
    short_description: str,
    description: str = "",
    category: str = "inquiry",
    priority: int = 3,
    caller: str = "",
    assignment_group: str = "",
    work_notes: str = "",
) -> dict:
    """
    Create a new incident in ServiceNow.
    priority: 1=Critical, 2=High, 3=Moderate, 4=Low
    """
    return create_snow_incident(
        short_description=short_description,
        description=description,
        category=category,
        priority=priority,
        caller=caller,
        assignment_group=assignment_group,
        work_notes=work_notes,
    )


def update_incident(
    sys_id: str,
    priority: Optional[int] = None,
    state: Optional[str] = None,
    assignment_group: Optional[str] = None,
    assigned_to: Optional[str] = None,
    work_notes: Optional[str] = None,
    close_notes: Optional[str] = None,
) -> dict:
    """Update an existing incident by sys_id."""
    return update_snow_incident(
        sys_id=sys_id, priority=priority, state=state,
        assignment_group=assignment_group, assigned_to=assigned_to,
        work_notes=work_notes, close_notes=close_notes,
    )


def add_work_note(table: str, sys_id: str, note: str) -> dict:
    """Add a work note to any ServiceNow record (incident, change, etc.)."""
    return add_work_note_to_record(table, sys_id, note)


def get_stats() -> dict:
    """Get incident statistics — active count by priority."""
    return get_incident_stats()