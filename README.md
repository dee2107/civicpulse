# CivicPulse

CivicPulse is a lightweight community feedback summarization tool. It ingests unstructured resident comments, clusters them into civic themes, ranks priorities using frequency, urgency, and tone signals, and produces a staff-ready brief.

## Features

- Paste or upload `.txt` and `.csv` feedback.
- Auto-cluster comments into civic themes such as housing, street safety, food access, health, youth services, sanitation, and communications.
- Rank themes by priority score.
- Surface representative quotes and keywords.
- Generate a concise meeting brief.
- Export ranked themes to CSV.
- Runs fully in the browser with no API key or backend.

## Quick Start

Open `index.html` in a browser, or serve the folder locally:

```bash
python3 -m http.server 5173
```

Then visit:

```text
http://localhost:5173
```

## Notes

This version uses a deterministic local analysis engine so nonprofit staff can test the workflow without credentials. A production version could replace the local summarizer with an LLM endpoint, add persistent projects, and support staff review notes.
