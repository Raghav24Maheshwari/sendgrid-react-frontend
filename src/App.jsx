import { useState } from 'react'

const BACKEND_URL = 'http://127.0.0.1:8000'

function App() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [status, setStatus] = useState(null)
  const [error, setError] = useState(null)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setStatus(null)

    try {
      const res = await fetch(`${BACKEND_URL}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.detail || 'Signup failed.')
        return
      }

      setStatus(data.message)
      setForm({ name: '', email: '', password: '' })
    } catch (err) {
      setError('Could not reach the backend. Is it running on port 8000?')
    }
  }

  return (
    <div className="app">
      <h1>Sign Up</h1>

      <form onSubmit={handleSubmit}>
        <input
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
          required
        />
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          required
        />
        <button type="submit">Sign Up</button>
      </form>

      {status && <p className="success">{status}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  )
}

export default App
