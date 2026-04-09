# Interview Prep Agent

AI-powered interview preparation tool. Enter a company name and interviewer name — the agent searches the web, analyzes their LinkedIn posts, and gives you tailored insights, smart questions, and interview strategy.

## What it does

- Searches LinkedIn for the interviewer's profile, posts, and articles
- Extracts their keywords, values, and career trajectory
- Researches the company's latest news, culture, and challenges
- Generates smart questions tailored to THIS specific interviewer
- Gives you the exact keywords to use and an opening hook

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla HTML/CSS/JS |
| Backend | Azure Functions (Node.js 18) |
| AI | Claude claude-sonnet-4-20250514 via Anthropic API |
| Search | Anthropic built-in web search tool |
| Hosting | Azure Static Web Apps (free tier) |
| CI/CD | GitHub Actions |

---

## LinkedIn data — what works and what doesn't

**What the agent CAN find (via web search):**
- Public LinkedIn profile: title, about, career history
- LinkedIn articles the person has published
- LinkedIn posts that got indexed by Google
- Mentions in news, press, podcasts, talks
- Any public content from their profile

**What it CANNOT find:**
- Private posts (visible only to connections)
- Posts that were never indexed by Google
- DMs, connections list, private info

**For deeper LinkedIn coverage (optional upgrade):**
Add a [Proxycurl](https://nubela.co/proxycurl/) API key (`PROXYCURL_API_KEY` env var) and uncomment the Proxycurl block in `api/research/index.js`. This gives direct LinkedIn profile access for ~$0.01 per lookup.

---

## Deploy to Azure in ~1 hour

### Prerequisites
- Azure account (free tier works)
- GitHub account
- Anthropic API key from [console.anthropic.com](https://console.anthropic.com)
- Azure CLI installed (`brew install azure-cli` or [docs](https://docs.microsoft.com/cli/azure/install-azure-cli))

---

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/YOUR_USERNAME/interview-prep-agent.git
git push -u origin main
```

### Step 2 — Create Azure Static Web App

```bash
# Login
az login

# Create resource group
az group create --name interview-prep-rg --location westeurope

# Create Static Web App (free tier)
az staticwebapp create \
  --name interview-prep-agent \
  --resource-group interview-prep-rg \
  --source https://github.com/YOUR_USERNAME/interview-prep-agent \
  --location westeurope \
  --branch main \
  --app-location frontend \
  --api-location api \
  --output-location "" \
  --login-with-github
```

This command will:
- Ask you to authenticate with GitHub
- Create the Static Web App
- Set up the GitHub Actions CI/CD automatically
- Give you a deployment token

### Step 3 — Add secrets to GitHub

Go to your GitHub repo → Settings → Secrets and variables → Actions

Add these secrets:
- `AZURE_STATIC_WEB_APPS_API_TOKEN` — from the Azure portal (Static Web Apps → Manage deployment token)
- `ANTHROPIC_API_KEY` — your key from console.anthropic.com

### Step 4 — Set ANTHROPIC_API_KEY on Azure

```bash
az staticwebapp appsettings set \
  --name interview-prep-agent \
  --resource-group interview-prep-rg \
  --setting-names ANTHROPIC_API_KEY="sk-ant-YOUR_KEY_HERE"
```

### Step 5 — Deploy

```bash
git push origin main
```

GitHub Actions runs automatically. In ~3 minutes, your app is live at:
`https://interview-prep-agent.azurestaticapps.net`

---

## Local development

```bash
# Install Azure Functions Core Tools
npm install -g azure-functions-core-tools@4

# Install API dependencies
cd api && npm install

# Edit local.settings.json — add your ANTHROPIC_API_KEY

# Run locally (starts both frontend server and API)
func start

# Open http://localhost:7071
# The frontend fetches from /api/research automatically
```

For local frontend dev with hot reload, serve `frontend/` with any static server:
```bash
npx serve frontend
```
Then update `API_URL` in `index.html` to `http://localhost:7071/api/research`.

---

## Cost estimate

| Service | Cost |
|---------|------|
| Azure Static Web Apps | Free (free tier) |
| Azure Functions | Free (1M executions/month free) |
| Anthropic API | ~$0.05–0.15 per research run |

For a prototype with 50 runs/day → ~$75–225/month in API costs.

---

## Project structure

```
interview-prep-agent/
├── .github/
│   └── workflows/
│       └── deploy.yml          # CI/CD
├── api/
│   ├── host.json               # Azure Functions config
│   ├── package.json
│   ├── local.settings.json     # Local env vars (gitignored)
│   └── research/
│       ├── function.json       # HTTP trigger config
│       └── index.js            # Main agent logic
└── frontend/
    ├── index.html              # Full app UI
    └── staticwebapp.config.json
```

---

## Add to .gitignore

```
api/local.settings.json
api/node_modules/
.funcignore
```
