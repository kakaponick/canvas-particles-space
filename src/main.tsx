import ReactDOM from 'react-dom/client'
import App from './app'
import { startSettingsPersistence } from './store/settings_persistence'
import { startSettingHistory } from './store/setting_history'
import { applyLinkedSetup } from './store/setup_share'
import { startBenches } from './store/workspace_store'
import { startPanelScroll } from './lib/panel_scroll'
import { linkAsideBy } from './lib/gl_program'
import { programAside } from './lib/program_aside'
import { startTables } from './lib/tables_aside'
import { NO_SCENE } from './lib/no_scene'
import './index.css'

if (!NO_SCENE) startTables()
startSettingsPersistence()
startBenches()
startSettingHistory()
applyLinkedSetup()
startPanelScroll()
linkAsideBy(programAside())

// The agent API (window.space): always in development, and on a deployed build with ?agent. A separate chunk, so
// visitors without ?agent never download it. Agents reach it through a browser tool such as the chrome-devtools MCP
// server in .mcp.json
if (import.meta.env.DEV || new URLSearchParams(window.location.search).has('agent')) {
  void import('./lib/scene_api').then(({ installSceneApi }) => installSceneApi())
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
