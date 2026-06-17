Here's a polished README you can use for your project:

# LeetCode Roaster 🔥

A browser-powered LeetCode roasting machine that judges your coding performance harder than the online judge.

After every LeetCode submission, this tool collects your submission statistics, sends them to a Go backend, generates an AI-powered roast using an LLM, and displays the roast directly on the LeetCode page as a popup.

## Features

* 🔍 Automatically captures submission statistics after each LeetCode submission
* 📊 Extracts performance metrics from the submission result
* 🚀 Sends submission data to a Golang backend
* 🤖 Uses an LLM to generate personalized roasts
* 💀 Displays hilarious (and sometimes brutal) roasts directly on the LeetCode page
* ⚡ Lightweight frontend built with Vanilla JavaScript

## Architecture

```text
LeetCode Submission
        │
        ▼
Frontend Script (Vanilla JS)
        │
        ▼
Extract Submission Stats
        │
        ▼
Send Request to Backend
        │
        ▼
Go Backend
        │
        ▼
LLM Roast Generation
        │
        ▼
Return Roast
        │
        ▼
Popup on LeetCode Page
```

## Tech Stack

### Frontend

* Vanilla JavaScript
* DOM manipulation
* LeetCode page integration

### Backend

* Go (Golang)
* REST API
* LLM integration

## How It Works

1. User submits a solution on LeetCode.
2. Frontend script detects the submission result page.
3. Submission statistics are scraped from the page.
4. Stats are sent to the Go backend.
5. Backend constructs a prompt and calls an LLM.
6. The generated roast is returned to the frontend.
7. A popup appears on the LeetCode page with the roast.

## Backend Setup

### Prerequisites

* Go installed
* LLM API key configured

### Run

```bash
go mod init <module-name>
go mod tidy
go run .
```

The backend server will start and wait for roast generation requests.

## Example Roast

> Runtime: Faster than 12% of users.
>
> Memory: Worse than a browser tab with 47 Stack Overflow pages open.
>
> Congratulations, you've successfully reinvented brute force and called it optimization.

## Disclaimer

This project is meant purely for fun. The roasts are AI-generated and intended as lighthearted humor for developers grinding LeetCode.

## Future Improvements

* Custom roast styles
* Difficulty-based roasting
* Roast history
* Leaderboard of the most roasted submissions
* Browser extension packaging

---

Built for developers who needed emotional damage after every submission. 🔥
