import { Profiler, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import {
    isRuntimeProfilingEnabled,
    reactProfilerOnRender,
    startRuntimeProfiler,
} from './utils/runtimeProfiler'

startRuntimeProfiler()

const appNode = isRuntimeProfilingEnabled ? (
    <Profiler id="AppRoot" onRender={reactProfilerOnRender}>
        <App />
    </Profiler>
) : (
    <App />
)

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        {appNode}
    </StrictMode>,
)
