# Signup + SendGrid Welcome Email — Step-by-Step Build Doc

Follow this top to bottom. For every file: read the explanation, then
copy the code block right under it into your file, in order. By the end
of each file's section you'll have the complete, working file.

You need two folders side by side:

```
project/
├── signup-sendgrid-python/   (backend)
└── signup-sendgrid-react/    (frontend)
```

---

# PART 1 — BACKEND (`signup-sendgrid-python/`)

## File: `config.py`

### About this file

```python
# config.py reads SENDGRID_API_KEY and SENDER_EMAIL from a .env file and
# exposes them as plain Python variables that other files can import.
```

### Code — imports and loading .env

```python
import os
```

```python
from dotenv import load_dotenv
```

```python
load_dotenv()
```

### Code — the variables and safety checks

```python
SENDGRID_API_KEY = os.getenv("SENDGRID_API_KEY")
```

```python
SENDER_EMAIL = os.getenv("SENDER_EMAIL")
```

```python
if not SENDGRID_API_KEY:
    raise RuntimeError(
        "SENDGRID_API_KEY is missing. Copy .env.example to .env and fill "
        "in your real SendGrid API key."
    )
```

```python
if not SENDER_EMAIL:
    raise RuntimeError(
        "SENDER_EMAIL is missing. Copy .env.example to .env and fill in "
        "a verified sender email address (see README.md)."
    )
```

`config.py` is now complete.

---

## File: `email_service.py`

### About this file

```python
# email_service.py holds the logic for sending a welcome email through
# SendGrid. Kept separate from main.py so main.py stays focused purely
# on HTTP routes.
```

### Code — imports

```python
from sendgrid import SendGridAPIClient
```

```python
from sendgrid.helpers.mail import Mail
```

```python
import config
```

### About the send function

```python
# send_welcome_email() builds an email (from, to, subject, HTML body)
# and hands it to SendGrid's API client to actually send. If SendGrid
# rejects it, we raise a RuntimeError so main.py can turn that into a
# proper HTTP error response.
```

### Code — the function

```python
def send_welcome_email(name: str, to_email: str) -> None:
    message = Mail(
        from_email=config.SENDER_EMAIL,
        to_emails=to_email,
        subject="Welcome! You're signed up.",
        html_content=f"<p>Hi {name},</p><p>Thanks for signing up — you're all set!</p>",
    )

    sg = SendGridAPIClient(config.SENDGRID_API_KEY)
    response = sg.send(message)

    if response.status_code >= 300:
        raise RuntimeError(f"SendGrid rejected the email (status {response.status_code})")
```

`email_service.py` is now complete.

---

## File: `main.py`

### About this file

```python
# main.py creates the FastAPI app and defines the one route this
# project needs: POST /signup. It accepts name/email/password, triggers
# the welcome email, and returns a success message. Nothing is stored.
```

### Code — imports

```python
from fastapi import FastAPI, HTTPException
```

```python
from pydantic import BaseModel, EmailStr
```

```python
from email_service import send_welcome_email
```

### Code — create the app

```python
app = FastAPI()
```

### About the request shape

```python
# SignupRequest defines the JSON shape the frontend must send:
# { "name": "...", "email": "...", "password": "..." }
# EmailStr makes pydantic validate that "email" actually looks like an
# email address. "password" is accepted for a realistic signup form but
# is never stored or used anywhere in this minimal demo.
```

### Code — request model

```python
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
```

### About the route

```python
# @app.post("/signup") runs this function whenever a POST request
# arrives at /signup. It sends the welcome email and returns a message,
# or a 502 error if SendGrid failed to send it.
```

### Code — the route

```python
@app.post("/signup")
def signup(payload: SignupRequest):
    try:
        send_welcome_email(payload.name, payload.email)
    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Signup received, but the welcome email failed to send: {error}",
        )

    return {"message": f"Signed up successfully. A welcome email was sent to {payload.email}."}
```

### Code — a small health-check route

```python
@app.get("/")
def read_root():
    return {"message": "Signup + SendGrid backend is running. POST to /signup to trigger a welcome email."}
```

`main.py` is now complete.

---

## File: `requirements.txt`

### Code

```
fastapi
uvicorn[standard]
python-dotenv
sendgrid
email-validator
```

---

## File: `.env`

### Code

```
SENDGRID_API_KEY=your-sendgrid-api-key
SENDER_EMAIL=you@yourdomain.com
```

Replace both values with your real SendGrid API key and a verified
sender email — see README.md → "Getting a SendGrid API Key".

### Run the backend

```
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend is now running at `http://127.0.0.1:8000`.

---

# PART 2 — FRONTEND (`signup-sendgrid-react/`)

## File: `package.json`

### Code

```json
{
  "name": "signup-sendgrid-react",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.0"
  }
}
```

---

## File: `vite.config.js`

### Code

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
```

---

## File: `index.html`

### Code

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sign Up Demo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

---

## File: `src/main.jsx`

### Code

```javascript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

---

## File: `src/App.jsx`

### About this file

```javascript
// The whole signup form: three inputs (name, email, password), a
// submit handler that POSTs to the FastAPI backend's /signup route,
// and success/error messages based on the response.
```

### Code — imports and state

```javascript
import { useState } from 'react'

const BACKEND_URL = 'http://127.0.0.1:8000'

function App() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [status, setStatus] = useState(null)
  const [error, setError] = useState(null)

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }
```

### About the submit handler

```javascript
// handleSubmit stops the browser's default full-page-reload form
// submission, sends the form data as JSON to /signup, and reads the
// backend's response to show either a success or error message.
```

### Code — submit handler

```javascript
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
```

### Code — the rendered form

```javascript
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
```

`App.jsx` is now complete.

---

## File: `src/index.css`

### Code

```css
body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #f5f5f5;
  margin: 0;
  padding: 0;
}

.app {
  max-width: 380px;
  margin: 80px auto;
  padding: 32px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
}

form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

input {
  padding: 10px 12px;
  border: 1px solid #ccc;
  border-radius: 6px;
  font-size: 14px;
}

button {
  padding: 10px 12px;
  border: none;
  border-radius: 6px;
  background: #2d6cdf;
  color: white;
  font-size: 14px;
  cursor: pointer;
}

button:hover {
  background: #244fa8;
}

.success {
  color: #1e8e3e;
  margin-top: 16px;
}

.error {
  color: #c0392b;
  margin-top: 16px;
}
```

---

## Run the frontend

```
npm install
npm run dev
```

Open `http://localhost:5173`, fill in the form, click **Sign Up**. If
your backend's `.env` has a real SendGrid key + verified sender, the
email arrives in the inbox you typed in.
