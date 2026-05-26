# ServiceNow MCP Server

Production MCP server exposing 12 ServiceNow tools for AI agents with tool-level RBAC and full audit logging.

## Stack
Python 3.12 · MCP 1.3 · FastAPI · ServiceNow REST API · Streamlit

## Tools (12 total)
| Tool | Category |
|------|----------|
| get_incidents, get_incident, search_incidents | Incidents |
| create_incident, update_incident, add_work_note | Incidents |
| get_stats | Incidents |
| get_change_requests | Changes |
| get_cmdb_items | CMDB |
| get_kb_articles | Knowledge |
| get_user | Users |
| run_snow_query | Advanced |

## API Keys
| Key | Tier | Access |
|-----|------|--------|
| snow-admin-key | admin | All 12 tools |
| snow-ops-key | ops | Read + update |
| snow-reader-key | reader | Read-only |

## Run locally
```bash
cd server && python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8007

cd dashboard && streamlit run app.py --server.port 8508
```

## Example
```bash
curl -X POST http://localhost:8007/tools/call \
  -d '{"api_key":"snow-admin-key","tool_name":"get_incidents","params":{"priority":1,"limit":5}}'
```
