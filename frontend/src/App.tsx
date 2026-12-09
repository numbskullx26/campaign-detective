import { useEffect, useState } from 'react'

type HealthState =
  | { phase: 'loading' }
  | { phase: 'online'; status: string }
  | { phase: 'offline'; status: string }

function App() {
  const [health, setHealth] = useState<HealthState>({ phase: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    async function checkHealth() {
      try {
        const response = await fetch('/api/health', { signal: controller.signal })
        const body = (await response.json()) as { status?: string }

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        setHealth({ phase: 'online', status: body.status ?? 'unknown' })
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setHealth({
          phase: 'offline',
          status: error instanceof Error ? error.message : 'Unable to connect',
        })
      }
    }

    void checkHealth()
    return () => controller.abort()
  }, [])

  const statusText =
    health.phase === 'loading'
      ? 'Checking API…'
      : health.phase === 'online'
        ? `API status: ${health.status}`
        : `API unavailable: ${health.status}`

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Milestone 1</p>
        <h1>Campaign Detective</h1>
        <p className="intro">
          Compare campaign performance across two periods, then trace plausible
          contributors back to cited campaign notes.
        </p>

        <div className={`health health--${health.phase}`} role="status" aria-live="polite">
          <span className="health__dot" aria-hidden="true" />
          {statusText}
        </div>
      </section>

      <section className="workflow" aria-labelledby="workflow-title">
        <h2 id="workflow-title">Investigation workflow</h2>
        <ol>
          <li><span>01</span>Select a campaign</li>
          <li><span>02</span>Compare two date ranges</li>
          <li><span>03</span>Review metric changes</li>
          <li><span>04</span>Explain contributors with cited notes</li>
        </ol>
      </section>
    </main>
  )
}

export default App
