from __future__ import annotations
from typing import Optional
from snow_client import fetch_changes


def get_change_requests(
    limit: int = 20,
    state: Optional[str] = None,
    change_type: Optional[str] = None,
) -> list:
    """
    Fetch change requests from ServiceNow.
    state: '-5'=New, '-4'=Assess, '-3'=Authorize, '-2'=Scheduled, '0'=Implement, '3'=Review, '4'=Closed
    change_type: 'normal', 'standard', 'emergency'
    """
    return fetch_changes(limit=limit, state=state, change_type=change_type)