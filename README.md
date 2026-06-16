# BigQuery Release Radar (Hamza-event-talks-app)

A modern, responsive, and highly aesthetic dashboard built with **Python Flask** and **Vanilla HTML/CSS/JS** to track Google Cloud BigQuery release notes and instantly share updates to Twitter/X.

---

## 🚀 Key Features

*   **Live XML Parsing**: Dynamically fetches the official Google Cloud BigQuery release notes feed.
*   **Granular Update Splitting**: Splits multiple updates (Features, Issues, Changes, Announcements) within the same date so you can select and share specific updates.
*   **Tweet Composers & Real-Time Preview**: Opens a customized compose modal before posting. Instantly truncates descriptions to fit under Twitter's 280-character limit, inserts hashtags, and counts remaining characters.
*   **Filter & Search Panel**: Live client-side text searching and filter pills (Features, Issues, Breaking, Changes, Announcements).
*   **Offline Fallback Mode**: If GCP feeds are blocked or offline, the server gracefully serves cached/mock data to maintain functionality.
*   **Dashboard Stats**: Sidebar gauges aggregating totals for features, issues, and changes.
*   **Glassmorphic Dark Mode UI**: Built from scratch using modern CSS styling (Outfit & Inter fonts, neon accents, and smooth micro-animations).

---

## 📁 Directory Structure

```text
First_CLI_project/
├── app.py                  # Flask Backend (Feed fetcher & XML parsing logic)
├── architecture_notes.md   # System architecture documentation & request-response sequence diagrams
├── README.md               # Setup and project documentation
├── templates/
│   └── index.html          # Web UI layout & Compose drawers
└── static/
    ├── css/
    │   └── styles.css      # Glassmorphism dark-theme stylesheets
    └── js/
        └── main.js         # API calls, filters, search rendering, & Web Intent integrations
```

---

## 🛠️ Installation & Setup

Ensure you have Python 3.x installed on your machine.

### 1. Clone/Navigate to your Directory
```bash
cd C:\Users\faiza\OneDrive\Desktop\AGY_Projects\First_CLI_project
```

### 2. Set up a Virtual Environment (Optional but Recommended)
```bash
python -m venv venv
# On Windows (Command Prompt)
venv\Scripts\activate
# On Windows (PowerShell)
.\venv\Scripts\Activate.ps1
```

### 3. Install Flask
```bash
pip install Flask
```

### 4. Run the Application
```bash
python app.py
```

### 5. Access the Web UI
Open your browser and navigate to:  
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🐦 Tweeting an Update

1. Hover over any release card and click **Tweet Update**.
2. Customize your draft in the preview dialog. The character counter at the bottom will display length limits (maximum 280 characters).
3. Click **Post to X / Twitter** to open Twitter's Web Intent page in a new browser tab with your message pre-loaded and ready to share!
