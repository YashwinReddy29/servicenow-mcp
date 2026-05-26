from __future__ import annotations
from typing import Optional
from snow_client import fetch_cmdb_items


def get_cmdb_items(
    ci_class: Optional[str] = None,
    name_contains: Optional[str] = None,
    limit: int = 20,
) -> list:
    """
    Query CMDB configuration items.
    ci_class: e.g. 'cmdb_ci_server', 'cmdb_ci_database', 'cmdb_ci_application'
    name_contains: filter by CI name substring
    """
    return fetch_cmdb_items(
        ci_class=ci_class,
        name_contains=name_contains,
        limit=limit,
    )