# Offline Page Privacy Auditor

## What I built

I built three ways to review web page URLs. A Python command-line tool reads a saved HTML file. A simple browser page checks URLs pasted by the user. A Chrome or Chromium extension checks the page open in the current tab after the user clicks its button.

The command-line tool looks for URLs in common HTML elements, including scripts, images, links, and forms. It reports HTTP resources, hosts that differ from an optional origin, tiny images that might be tracking pixels, and forms that submit over HTTP.

The extension checks resource URLs in the current page. It also reviews each form's destination, method, and password fields. It flags forms that use HTTP, submit to a different hostname, put a password field in a GET form, or send a password over HTTP. The extension puts summary results first, places details in expandable sections, and can copy the full report.

The browser page is the simplest version. The user pastes URLs and can enter the page's origin. It checks only those URLs; it does not load the site or find URLs on its own.

## Security and privacy design

### Assets, risks, and goals

This project focuses on a visitor's privacy and the information entered into web forms. When a page loads a resource from another host, that host may learn the visitor's IP address and browser details. A form sends information to its destination. If it uses HTTP, someone who can observe the network may read or change that information. A password in a GET form may also appear in the URL, browser history, or server logs.

The tool helps people review pages they own or have permission to inspect. It looks for signs of possible data exposure from outside resources and forms. It does not block requests, prove that data was collected, or certify that a page is safe.

### Design choices and protections

The command-line tool reads a local file and does not download its linked resources. The standalone browser page checks only the text pasted into it. The extension uses the browser's activeTab and scripting permissions. It inspects the current page only after the user clicks the audit button. It does not crawl links, fetch URLs, or send the report to a service. The browser has already loaded the page before the extension runs.

The tool uses cautious labels. A different hostname is a reason to review a URL, not proof of tracking. A tiny image may be a tracking pixel, but the size alone does not prove that. A form going to another host may be a normal payment or sign-in service. The form finding asks the user to check whether the destination makes sense.

Copied reports include full URLs. A URL can contain a search term, identifier, or other private information. Before sharing a report, review it and remove personal or session-specific values.

## Demonstration and evidence

I ran the command-line tool on a sample HTML file and a saved CS 465 schedule page. The first schedule run showed a problem: a local file does not tell the tool which website it came from. I added an optional origin argument. With https://cs465.zappala.org as the origin, the tool reported no different hostnames for that page. The command and output are in evidence/class-schedule-origin-audit.txt.

I also used the extension on the Amazon home page. The output I saved showed 1,155 URL references and four hostnames different from www.amazon.com. It showed no HTTP references and no possible tiny images in the page's current DOM. The different hostnames included Amazon image and media hosts, an Amazon advertising host, and a host under amazon.dev. This is only a list of page references. It does not prove those hosts tracked me or show what information their requests sent. A summary is in evidence/amazon-audit-summary.txt.

The file samples/form-review.html contains example forms: a same-host form, a form sent to another host, a normal GET search, and a GET form with a password field. It is for local inspection only. Do not submit the forms or enter real information. The README explains how to view the sample with the extension.

## Limitations

The tools do not see everything a browser does. The command-line tool reads saved HTML. The extension reads the current page's DOM. They may miss URLs added later by JavaScript, URLs in CSS, redirects, service workers, cookies, and local storage. The extension does not record actual network traffic or the data inside requests.

The tools compare exact hostnames. A subdomain may be counted as different even when it belongs to the same company. A different host is not automatically a third party or a tracker. The tiny-image check uses the dimensions written in the HTML. It may miss an image made tiny with CSS or flag a small icon. The password check sees password fields in the current DOM, but not fields added later by scripts or other ways a page may collect passwords.

Some pages block extension access. The extension also does not follow links to other pages. Crawling would create more requests and could leave the intended scope. Any future crawler should be limited to a site the user owns or has permission to assess, with strict page and depth limits.

## What I learned

I learned how page resources and forms relate to web privacy. A page can load scripts and images from other hosts. HTTP does not protect form data from people who can observe the connection. I also learned to treat scanner results as clues, not proof. A different host or small image needs context before I can draw a conclusion.

I learned that browser security rules affect how a tool can inspect a website. A normal web page cannot freely read another site's content. The extension works on the current tab after a user click, but it still sees only the page's DOM and not all network activity. This makes the tool safer and simpler, but incomplete.

## How I used AI

I used an AI assistant to choose a project idea, write and revise code, explain output, and draft the report. I ran the command-line tool on a saved class schedule. That showed the first version could not tell which site a local file came from. I asked for an origin option and used it to rerun the audit.

I shared the Amazon audit output because its long list of URLs was hard to read. I asked for a short summary, expandable details, and a copy button. I then asked to add form checks for destinations, methods, and password fields. The AI generated these changes. I still need to review the code and verify the latest extension changes in my browser. This project showed me that AI can speed up coding, but I need to check its assumptions and describe the limits of its results.
