# Architectural Overview: BigQuery Release Radar

This document provides a detailed breakdown of the architecture, features, and data flow of the BigQuery Release Radar web application.

---

## 1. Core System Architecture

The project is structured as a classic **Single-Page Application (SPA)** architecture backed by a lightweight **REST API** server:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           CLIENT (Browser)                              │
│                                                                         │
│   HTML5 structure           CSS3 Glassmorphism       JavaScript Engine  │
│  [index.html]              [styles.css]             [main.js]           │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                             HTTP JSON API Requests
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                           SERVER (Flask)                                │
│                                                                         │
│         WSGI App              Routing Engine        Atom/XML Feed Parser │
│        [app.py]              [/api/releases]       [fetch_and_parse_feed]│
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                             External HTTP Fetch
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                        Google Cloud Platform                            │
│                                                                         │
│                    BigQuery XML Release Feed                            │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Server-Side Breakdown (Python Flask)

The server is implemented in [app.py](app.py). Its responsibility is to act as an intermediary proxy between the client and Google's documentation feed.

### Core Components
*   **Routing Engine**:
    *   `/` (GET): Serves the base layout template [index.html](templates/index.html).
    *   `/api/releases` (GET): Serves as the primary JSON endpoint. It returns parsed release notes.
*   **Feed Parser (`fetch_and_parse_feed`)**:
    1.  Uses `urllib.request` with a Chrome User-Agent header to download the XML feed.
    2.  Uses Python's standard `xml.etree.ElementTree` to parse the Atom entries (`<entry>`).
    3.  Iterates through entries and splits HTML content inside `<content type="html">` using a Regular Expression:
        `r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)'`
        This extracts individual updates (Features, Issues, Changes) out of a single date entry.
    4.  Runs a secondary Regex: `r'<[^>]+>'` to strip HTML tags from descriptions, generating a clean plaintext version of the text specifically suited for tweets.
*   **Offline/Safe Mode Fallback**:
    If Google's feed is unreachable (e.g., firewall, local sandbox restrictions, or network outages), the server catches the exception and returns a hardcoded mock dataset (`OFFLINE_FALLBACK`) with a flag `fallback: true` so the application functions normally.

---

## 3. Client-Side Breakdown (HTML / CSS / JS)

The client side parses the JSON payload, displays statistics, manages search indexes, and coordinates the tweet composition window.

### Core Files
*   **HTML Structure**: [index.html](templates/index.html)
    *   Semantic layout utilizing `<aside>` for statistics and `<main>` for the feed list.
    *   Pre-styled skeletal elements (`#skeleton-loader`) to prevent layout shifts.
    *   Modal drawers (`#tweet-modal`) for composing posts.
*   **Styling**: [styles.css](static/css/styles.css)
    *   Uses dynamic variables (`:root`) for color palettes.
    *   Integrates CSS variables with category names (`type-feature`, `type-issue`) to apply tailored colors.
    *   Includes animated components like pulse frames and loading spinner transitions.
*   **App Logic**: [main.js](static/js/main.js)
    *   `fetchReleases()`: Initiates asynchronous fetch queries and controls overlay animations.
    *   `renderTimeline()`: Generates raw HTML nodes for dates and updates dynamically. Filters list items matching `searchQuery` and `currentFilter` values.
    *   `openTweetModal()`: Extracts the release item text, dynamically truncates description to fit under the Twitter limit, attaches hashtags (`#BigQuery #GoogleCloud`), and sets the text box focus.
    *   `updateCharCounter()`: Computes length and toggles post button states.

---

## 4. Step-by-Step Data Flow: Refreshing Release Notes

When you click the **"Refresh"** button, the following sequence occurs:

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer
    participant JS as Client (main.js)
    participant Flask as Server (app.py)
    participant BQ as Google Feed (XML)

    User->>JS: Clicks "Refresh" Button
    activate JS
    JS->>JS: Start rotating spinner icon & show skeleton loader
    JS->>Flask: GET /api/releases
    activate Flask
    
    Flask->>BQ: Fetch XML Feed (urllib)
    activate BQ
    Note over Flask,BQ: If request fails, load OFFLINE_FALLBACK
    BQ-->>Flask: XML Response Data
    deactivate BQ
    
    Flask->>Flask: Parse XML to JSON (ElementTree & RegEx)
    Flask-->>JS: JSON Payload (releases + fallback flag)
    deactivate Flask
    
    JS->>JS: Update Dashboard Counter Statistics
    JS->>JS: Clear skeleton loader & generate Card DOMs
    JS->>JS: Stop spinner rotation & update "Last Refreshed" timestamp
    JS-->>User: Render updated, interactive feed timeline
    deactivate JS
```

---

## 5. Step-by-Step Data Flow: Tweeting an Update

When you click **"Tweet Update"** on a card:

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer
    participant JS as Client (main.js)
    participant Twitter as Twitter/X (Web Intent)

    User->>JS: Clicks "Tweet Update" on a card
    activate JS
    JS->>JS: Strips HTML tags from description
    JS->>JS: Truncates text so full tweet (text + link + hashtags) <= 280 chars
    JS->>JS: Populates Compose Modal textarea and shows Modal overlay
    deactivate JS
    
    User->>JS: Modifies draft text & clicks "Post to X"
    activate JS
    JS->>Twitter: Open URL: https://twitter.com/intent/tweet?text=ENCODED_DRAFT
    deactivate JS
    activate Twitter
    Twitter-->>User: Opens native X composer in new tab with pre-filled text
    deactivate Twitter
```
