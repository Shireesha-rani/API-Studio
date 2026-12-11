
import { useState } from 'react'
import './App.css'

function App() {
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('')
  const [requestBody, setRequestBody] = useState('')
  const [headers, setHeaders] = useState([{ key: '', value: '' }])
  const [loading, setLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [history, setHistory] = useState([])

  const [response, setResponse] = useState({
    status: null,
    statusText: '',
    duration: null,
    body: 'Your API response will appear here.',
    headers: {},
    ok: null,
  })

  const hasRequestBody = method === 'POST' || method === 'PUT'

  function updateHeader(index, field, value) {
    const updated = [...headers]
    updated[index] = { ...updated[index], [field]: value }
    setHeaders(updated)
  }

  function addHeader() {
    setHeaders([...headers, { key: '', value: '' }])
  }

  function removeHeader(index) {
    setHeaders(headers.filter((_, i) => i !== index))
  }

  function formatRequestBody() {
    try {
      const formatted = JSON.stringify(JSON.parse(requestBody), null, 2)
      setRequestBody(formatted)
    } catch {
      setResponse((previous) => ({
        ...previous,
        body: 'Invalid JSON. Please check your request body.',
      }))
    }
  }

  async function sendRequest() {
    if (!url.trim()) {
      setResponse((previous) => ({
        ...previous,
        status: null,
        body: 'Please enter an API URL.',
      }))
      return
    }

    if (hasRequestBody) {
      try {
        if (requestBody.trim()) {
          JSON.parse(requestBody)
        }
      } catch {
        setResponse((previous) => ({
          ...previous,
          status: null,
          body: 'Invalid JSON. Please check your request body.',
        }))
        return
      }
    }

    try {
      setLoading(true)

      setResponse({
        status: null,
        statusText: '',
        duration: null,
        body: 'Sending request...',
        headers: {},
        ok: null,
      })

      const requestHeaders = new Headers()

      if (hasRequestBody) {
        requestHeaders.set('Content-Type', 'application/json')
      }

      headers.forEach(({ key, value }) => {
        if (key.trim()) {
          requestHeaders.set(key.trim(), value)
        }
      })

      const options = {
        method,
        headers: requestHeaders,
      }

      if (hasRequestBody) {
        options.body = requestBody.trim() || '{}'
      }

      const startTime = performance.now()
      const result = await fetch(url, options)
      const duration = Math.round(performance.now() - startTime)

      const text = await result.text()
      let formattedBody = text || 'No response body.'

      try {
        formattedBody = JSON.stringify(JSON.parse(text), null, 2)
      } catch {
        // Keep non-JSON responses as plain text.
      }

      const responseHeaders = Object.fromEntries(
        result.headers.entries()
      )

      const responseData = {
        status: result.status,
        statusText: result.statusText,
        duration,
        body: formattedBody,
        headers: responseHeaders,
        ok: result.ok,
      }

      setResponse(responseData)

      const historyItem = {
        id: Date.now(),
        method,
        url,
        requestHeaders: headers,
        requestBody,
        response: responseData,
        time: new Date().toLocaleString(),
      }

      setHistory((previous) => [historyItem, ...previous].slice(0, 20))
    } catch (error) {
      setResponse({
        status: null,
        statusText: 'Request failed',
        duration: null,
        body: `Error: ${error.message}`,
        headers: {},
        ok: false,
      })
    } finally {
      setLoading(false)
    }
  }

  function loadHistory(item) {
    setMethod(item.method)
    setUrl(item.url)
    setHeaders(
      item.requestHeaders.length
        ? item.requestHeaders
        : [{ key: '', value: '' }]
    )
    setRequestBody(item.requestBody)
    setResponse(item.response)
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text)
      alert('Copied to clipboard!')
    } catch {
      alert('Could not copy. Please copy the text manually.')
    }
  }

  function downloadText(filename, content) {
    const file = new Blob([content], { type: 'text/plain' })
    const fileUrl = URL.createObjectURL(file)
    const link = document.createElement('a')

    link.href = fileUrl
    link.download = filename
    link.click()

    URL.revokeObjectURL(fileUrl)
  }

  function exportCurl() {
    const parts = [`curl -X ${method}`, `'${url.replace(/'/g, "'\\''")}'`]

    headers.forEach(({ key, value }) => {
      if (key.trim()) {
        parts.push(`-H '${`${key.trim()}: ${value}`.replace(/'/g, "'\\''")}'`)
      }
    })

    if (hasRequestBody) {
      const body = requestBody.trim() || '{}'
      parts.push(`-d '${body.replace(/'/g, "'\\''")}'`)
    }

    downloadText('api-request.sh', parts.join(' \\\n  '))
  }

  function exportFetch() {
    const requestHeaders = {}

    if (hasRequestBody) {
      requestHeaders['Content-Type'] = 'application/json'
    }

    headers.forEach(({ key, value }) => {
      if (key.trim()) {
        requestHeaders[key.trim()] = value
      }
    })

    const options = {
      method,
      headers: requestHeaders,
    }

    if (hasRequestBody) {
      options.body = requestBody.trim() || '{}'
    }

    const code = `fetch(${JSON.stringify(url)}, ${JSON.stringify(options, null, 2)})
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error(error));`

    downloadText('api-request.js', code)
  }

  return (
    <div className={`app ${darkMode ? 'dark' : ''}`}>
      <header className="header">
        <div className="header-content">
          <div className="brand">
            <div className="brand-icon">⚡</div>
            <div>
              <h1>API Studio</h1>
              <p>Your API testing workspace</p>
            </div>
          </div>

          <button
            className="theme-button"
            onClick={() => setDarkMode(!darkMode)}
          >
            {darkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>
      </header>

      <main className="main">
        <section className="request-card">
          <div className="section-heading">
            <div>
              <h2>API Request</h2>
              <p>Configure and send your API request.</p>
            </div>
          </div>

          <div className="request-box">
            <select
              className={`method-select method-${method.toLowerCase()}`}
              value={method}
              onChange={(event) => setMethod(event.target.value)}
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>

            <input
              type="url"
              placeholder="Enter API URL..."
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />

            <button
              className="send-button"
              onClick={sendRequest}
              disabled={loading}
            >
              {loading ? 'Sending...' : '➤ Send'}
            </button>
          </div>

          <div className="subsection">
            <div className="subsection-heading">
              <div>
                <h3>Custom Headers</h3>
                <p>Add headers such as Authorization or Accept.</p>
              </div>
              <button className="small-button" onClick={addHeader}>
                + Add Header
              </button>
            </div>

            {headers.map((header, index) => (
              <div className="header-row" key={index}>
                <input
                  type="text"
                  placeholder="Header name"
                  value={header.key}
                  onChange={(event) =>
                    updateHeader(index, 'key', event.target.value)
                  }
                />

                <input
                  type="text"
                  placeholder="Header value"
                  value={header.value}
                  onChange={(event) =>
                    updateHeader(index, 'value', event.target.value)
                  }
                />

                <button
                  className="remove-button"
                  onClick={() => removeHeader(index)}
                  title="Remove header"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {hasRequestBody && (
            <div className="subsection">
              <div className="subsection-heading">
                <div>
                  <h3>Request Body</h3>
                  <p>Enter your request data in JSON format.</p>
                </div>
                <button
                  className="small-button"
                  onClick={formatRequestBody}
                >
                  Format JSON
                </button>
              </div>

              <textarea
                className="code-editor"
                placeholder={'{\n  "title": "Hello",\n  "body": "My post",\n  "userId": 1\n}'}
                value={requestBody}
                onChange={(event) => setRequestBody(event.target.value)}
                rows={9}
                spellCheck="false"
              />
            </div>
          )}

          <div className="export-actions">
            <button className="secondary-button" onClick={exportCurl}>
              Export cURL
            </button>
            <button className="secondary-button" onClick={exportFetch}>
              Export Fetch
            </button>
          </div>
        </section>

        <section className="response-card">
          <div className="section-heading response-heading">
            <div>
              <h2>Response</h2>
              <p>Results returned by the API.</p>
            </div>

            <button
              className="small-button"
              onClick={() => copyText(response.body)}
            >
              Copy Response
            </button>
          </div>

          <div className="response-meta">
            {response.status !== null ? (
              <span
                className={`status-badge ${
                  response.ok ? 'status-success' : 'status-error'
                }`}
              >
                {response.status} {response.statusText}
              </span>
            ) : (
              <span className="status-badge status-neutral">
                {loading ? 'Loading' : 'Waiting'}
              </span>
            )}

            {response.duration !== null && (
              <span className="duration">
                ◷ {response.duration} ms
              </span>
            )}
          </div>

          <pre className="response-output">
            {response.body}
          </pre>

          {Object.keys(response.headers).length > 0 && (
            <details className="response-headers">
              <summary>Response Headers</summary>
              <pre>{JSON.stringify(response.headers, null, 2)}</pre>
            </details>
          )}
        </section>

        <section className="history-card">
          <div className="section-heading">
            <div>
              <h2>Request History</h2>
              <p>Your last 20 requests are saved during this session.</p>
            </div>

            <button
              className="clear-button"
              onClick={() => setHistory([])}
              disabled={history.length === 0}
            >
              Clear History
            </button>
          </div>

          {history.length === 0 ? (
            <div className="empty-history">
              <span>📋</span>
              <p>No requests yet. Your request history will appear here.</p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item) => (
                <button
                  className="history-item"
                  key={item.id}
                  onClick={() => loadHistory(item)}
                >
                  <span className={`history-method method-${item.method.toLowerCase()}`}>
                    {item.method}
                  </span>
                  <span className="history-url">{item.url}</span>
                  <span className="history-time">{item.time}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <footer className="footer">
          <p>API Studio · Built with React</p>
        </footer>
      </main>
    </div>
  )
}

export default App
