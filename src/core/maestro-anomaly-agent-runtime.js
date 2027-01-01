import {instrumentAgentTransport} from './maestro-agent-telemetry.js';
import {createAnomalyAgentAdapter} from './maestro-anomaly-agent-adapter.js';
import {createAnomalyHttpTransport} from './maestro-anomaly-http-transport.js';
const allowed=new Set(['architecte','eclaireur','sentinelle','maestro']);
export function createAnomalyAgentRuntime({config,authorize,onEvent,onFailure,fetchImpl=globalThis.fetch}){
 if(!config||typeof config!=='object'||Array.isArray(config)||typeof authorize!=='function')throw Error('INVALID_AGENT_RUNTIME_CONFIG');
 const agents=Object.create(null);
 for(const [agent,settings] of Object.entries(config)){
 if(!allowed.has(agent)||!settings||typeof settings!=='object')throw Error('INVALID_AGENT_RUNTIME_CONFIG');
 const transport=createAnomalyHttpTransport({baseUrl:settings.baseUrl,token:settings.token,timeoutMs:settings.timeoutMs,fetchImpl});
 agents[agent]=createAnomalyAgentAdapter({agent,transport:onEvent?instrumentAgentTransport({agent,transport,onEvent,onFailure}):transport,authorize});
 }
 return Object.freeze(agents);
}
