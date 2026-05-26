import axios from 'axios'

const MCP    = axios.create({ baseURL: '/api' })
const TRIAGE = axios.create({ baseURL: '/triage' })

// MCP tools
export const callTool    = (key, tool, params) =>
  MCP.post('/tools/call', { api_key: key, tool_name: tool, params })
export const getTools    = ()    => MCP.get('/tools')
export const getHealth   = ()    => MCP.get('/health')
export const getAudit    = (n)   => MCP.get(`/audit?limit=${n}`)
export const getApiKeys  = ()    => MCP.get('/keys')

// Triage integration (S1 API)
export const triageIncident = (data) => TRIAGE.post('/triage/', data)