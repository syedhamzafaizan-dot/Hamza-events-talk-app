import urllib.request
import xml.etree.ElementTree as ET
import re
import os
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Local in-memory cache
cached_releases = None

# Offline fallback data in case the network fails or is blocked in sandbox
OFFLINE_FALLBACK = [
    {
        "date": "June 15, 2026",
        "updated": "2026-06-15T00:00:00-07:00",
        "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_15_2026",
        "items": [
            {
                "type": "Feature",
                "content_html": "<p>Use Gemini Cloud Assist to analyze your SQL queries and receive recommendations to <a href=\"https://docs.cloud.google.com/bigquery/docs/use-cloud-assist#optimize-query\">optimize query performance in BigQuery</a>. This feature is available to customers who use BigQuery editions. This feature is in Preview.</p>",
                "clean_text": "Use Gemini Cloud Assist to analyze your SQL queries and receive recommendations to optimize query performance in BigQuery. This feature is available to customers who use BigQuery editions. This feature is in Preview."
            },
            {
                "type": "Issue",
                "content_html": "<p>Support for configuring daily token quotas for BigQuery generative AI functions has been temporarily disabled. We are working to restore this feature as soon as possible.</p>",
                "clean_text": "Support for configuring daily token quotas for BigQuery generative AI functions has been temporarily disabled. We are working to restore this feature as soon as possible."
            },
            {
                "type": "Feature",
                "content_html": "<p>You can resize the width of table columns in BigQuery Studio for BigQuery listings such as datasets, repositories, job history, and connections. To resize a column, hover over the column divider and drag it to your preferred width.</p>",
                "clean_text": "You can resize the width of table columns in BigQuery Studio for BigQuery listings such as datasets, repositories, job history, and connections. To resize a column, hover over the column divider and drag it to your preferred width."
            }
        ]
    },
    {
        "date": "June 12, 2026",
        "updated": "2026-06-12T00:00:00-07:00",
        "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_12_2026",
        "items": [
            {
                "type": "Feature",
                "content_html": "<p><a href=\"https://docs.cloud.google.com/bigquery/docs/generative-ai-overview\">BigQuery AI functions</a> can use <a href=\"https://docs.cloud.google.com/bigquery/docs/work-with-objectref\"><code>ObjectRef</code> values</a> directly as input, without calling the <code>OBJ.GET_ACCESS_URL</code> function. This feature is generally available (GA).</p>",
                "clean_text": "BigQuery AI functions can use ObjectRef values directly as input, without calling the OBJ.GET_ACCESS_URL function. This feature is generally available (GA)."
            }
        ]
    },
    {
        "date": "June 11, 2026",
        "updated": "2026-06-11T00:00:00-07:00",
        "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_11_2026",
        "items": [
            {
                "type": "Feature",
                "content_html": "<p>You can <a href=\"https://docs.cloud.google.com/bigquery/docs/use-cloud-assist#administer_bigquery\">monitor performance, analyze capacity, and optimize costs with Gemini Cloud Assist in BigQuery</a>. This feature is in Preview.</p>",
                "clean_text": "You can monitor performance, analyze capacity, and optimize costs with Gemini Cloud Assist in BigQuery. This feature is in Preview."
            },
            {
                "type": "Feature",
                "content_html": "<p>Support for the <a href=\"https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/bigqueryml-syntax-ai-key-drivers\"><code>AI.KEY_DRIVERS</code> function</a> is restored. You can use the <code>AI.KEY_DRIVERS</code> function to identify segments of data that cause statistically significant changes to a summable metric. This feature is in Preview.</p>",
                "clean_text": "Support for the AI.KEY_DRIVERS function is restored. You can use the AI.KEY_DRIVERS function to identify segments of data that cause statistically significant changes to a summable metric. This feature is in Preview."
            }
        ]
    }
]

def fetch_and_parse_feed():
    global cached_releases
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
    )
    
    try:
        # Fetching XML
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        # Parse XML
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        releases = []
        for entry in root.findall('atom:entry', ns):
            date_str = entry.find('atom:title', ns).text
            updated = entry.find('atom:updated', ns).text
            
            link_elem = entry.find('atom:link[@rel="alternate"]', ns)
            link = link_elem.get('href') if link_elem is not None else "https://cloud.google.com/bigquery/docs/release-notes"
            
            content_html = entry.find('atom:content', ns).text or ''
            
            # Split items inside entry
            items = []
            matches = re.findall(r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)', content_html, re.DOTALL)
            
            for update_type, update_content in matches:
                update_type = update_type.strip()
                update_content = update_content.strip()
                
                # Strip HTML tags for cleaner tweet content
                clean_text = re.sub(r'<[^>]+>', '', update_content)
                clean_text = ' '.join(clean_text.split())
                
                items.append({
                    'type': update_type,
                    'content_html': update_content,
                    'clean_text': clean_text
                })
                
            if not items and content_html.strip():
                clean_text = re.sub(r'<[^>]+>', '', content_html)
                clean_text = ' '.join(clean_text.split())
                items.append({
                    'type': 'Update',
                    'content_html': content_html,
                    'clean_text': clean_text
                })
                
            releases.append({
                'date': date_str,
                'updated': updated,
                'link': link,
                'items': items
            })
            
        cached_releases = releases
        return releases, False
        
    except Exception as e:
        print(f"Error fetching/parsing feed: {e}")
        # If network/parsing fails, fallback to cached data if we have it
        if cached_releases:
            return cached_releases, True
        # Otherwise, fallback to hardcoded offline mock data so application is still functional
        return OFFLINE_FALLBACK, True

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    releases, is_fallback = fetch_and_parse_feed()
    return jsonify({
        'releases': releases,
        'fallback': is_fallback
    })

if __name__ == '__main__':
    # Get port from environment or default to 5000
    port = int(os.environ.get('PORT', 5000))
    print(f"Starting BigQuery Release Radar on http://127.0.0.1:{port}")
    app.run(host='127.0.0.1', port=port, debug=True)
