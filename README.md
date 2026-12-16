# Offline HTML Privacy Auditor

This project inspects a **saved local HTML file** for privacy-relevant references. It reports third-party hosts, HTTP resource URLs, images declared at tiny dimensions, and forms whose action uses HTTP. It never opens a URL or makes a network request and uses only Python's standard library.

## Run

Requires Python 3.10 or newer.

```powershell
python src/privacy_audit.py samples/sample.html
```

For the browser interface, open `web/index.html` directly. Enter the page origin (optional), paste URLs one per line, and select **Generate report**. It only analyzes pasted URLs; it does not fetch pages or extract URLs from HTML.

### Audit a page open in your browser

The `browser-extension` folder contains a Chrome/Chromium Manifest V3 extension. To load it locally, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select this project's `browser-extension` folder. Navigate to a page you are allowed to inspect, click the extension icon, then **Audit this page**. The summary and flags appear first; expand the sections for hostnames, form privacy, or every URL reference. Form findings include HTTP destinations, destinations on a different hostname, and password fields in GET or HTTP forms. **Copy report** copies the summary and full details. The extension reads the current tab's DOM only after you click; it does not crawl links or issue its own network requests. Browser internal pages and some restricted sites cannot be inspected.

To view the synthetic form example locally, run `python -m http.server 8000` from the project folder and open `http://127.0.0.1:8000/samples/form-review.html`. Click the extension's **Audit this page** button. The fixture is only for inspection; do not submit its forms or enter real information.

For the command-line tool, use a saved page you are authorized to inspect. It reports references found in the HTML source; it does not fetch linked scripts, parse CSS, execute JavaScript, or inspect browser traffic.

## Files

- `src/privacy_audit.py`: auditor implementation
- `web/index.html`: standalone browser interface for pasted URL lists
- `browser-extension/`: click-to-audit Chrome/Chromium extension for the current tab
- `samples/sample.html`: synthetic fixture with examples of flagged references
- `samples/form-review.html`: synthetic form audit fixture; never submit its forms
- `report.md`: report draft and threat model
- `time-log.md`: fill with your actual work sessions, totaling 10–15 hours
- `evidence/demo-output.txt`: captured sample run
- `evidence/class-schedule-origin-audit.txt`: saved command-line output from the schedule page
- `evidence/amazon-audit-summary.txt`: summary of the pasted browser-extension output

The sample uses the reserved `.test` domain and does not refer to real services.
