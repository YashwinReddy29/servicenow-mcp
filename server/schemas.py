from __future__ import annotations
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class ToolCallRequest(BaseModel):
    tool_name: str
    params: Dict[str, Any] = {}
    api_key: Optional[str] = "default"


class ToolCallResponse(BaseModel):
    tool_name: str
    result: Any
    result_count: int
    latency_ms: float
    cached: bool = False


class ToolDefinition(BaseModel):
    name: str
    description: str
    params: List[Dict[str, Any]]
    category: str