const statusNode = document.querySelector('#status');
const reportNode = document.querySelector('#report');
const copyButton = document.querySelector('#copy');
let reportText = '';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function lineFor(ref, originHost) {
  const labels = [];
  if (ref.host !== originHost) labels.push('different hostname');
  if (ref.protocol === 'http:') labels.push('HTTP (unencrypted)');
  if (ref.kind === 'form' && ref.protocol === 'http:') labels.push('form submits over HTTP');
  if (ref.tag === 'img' && ((ref.width > 0 && ref.width <= 2) || (ref.height > 0 && ref.height <= 2))) {
    labels.push(`possible tiny image (${ref.width}×${ref.height})`);
  }
  return `${labels.length ? labels.join(' · ') : 'same hostname / HTTPS'} — <${ref.tag}> ${ref.url}`;
}

function addDetails(title, rows, initiallyOpen = false) {
  const details = element('details');
  details.open = initiallyOpen;
  const summary = element('summary', '', title);
  details.append(summary);
  for (const row of rows) {
    const box = element('div', `finding${row.good ? ' good' : ''}`, row.text);
    details.append(box);
  }
  reportNode.append(details);
}

document.querySelector('#audit').addEventListener('click', async () => {
  reportNode.replaceChildren();
  copyButton.hidden = true;
  statusNode.textContent = 'Inspecting current page…';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('No active tab found.');
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const origin = new URL(location.href);
        const refs = [];
        const forms = [];
        const add = (tag, raw, width = 0, height = 0, kind = 'resource', metadata = {}) => {
          if (!raw) return;
          try {
            const url = new URL(raw, location.href);
            if (url.protocol === 'http:' || url.protocol === 'https:') refs.push({ tag, url: url.href, host: url.hostname.toLowerCase(), protocol: url.protocol, width, height, kind, ...metadata });
          } catch { /* Ignore invalid and non-web references. */ }
        };
        for (const el of document.querySelectorAll('script[src], img[src], iframe[src], link[href], source[src], video[src], audio[src], track[src]')) {
          const attr = el.tagName === 'LINK' ? 'href' : 'src';
          add(el.tagName.toLowerCase(), el.getAttribute(attr), Number(el.getAttribute('width')) || 0, Number(el.getAttribute('height')) || 0);
        }
        for (const el of document.querySelectorAll('img[srcset], source[srcset]')) {
          for (const item of el.getAttribute('srcset').split(',')) add(el.tagName.toLowerCase(), item.trim().split(/\s+/)[0]);
        }
        for (const form of document.forms) {
          const action = form.getAttribute('action') || location.href;
          const method = (form.getAttribute('method') || 'get').toLowerCase();
          const passwordFields = form.querySelectorAll('input[type="password"]').length;
          const item = { action, method, passwordFields };
          forms.push(item);
          add('form', action, 0, 0, 'form', { method, passwordFields });
        }
        return { page: location.href, originHost: origin.hostname.toLowerCase(), refs, forms };
      }
    });
    const data = result.result;
    const hostCounts = new Map();
    for (const ref of data.refs) hostCounts.set(ref.host, (hostCounts.get(ref.host) || 0) + 1);
    const otherHosts = [...hostCounts.keys()].filter(host => host !== data.originHost).sort();
    const httpRefs = data.refs.filter(ref => ref.protocol === 'http:');
    const tinyImages = data.refs.filter(ref => ref.tag === 'img' && ((ref.width > 0 && ref.width <= 2) || (ref.height > 0 && ref.height <= 2)));
    const insecureForms = data.refs.filter(ref => ref.kind === 'form' && ref.protocol === 'http:');
    const formReviews = data.refs.filter(ref => ref.kind === 'form' && (
      ref.host !== data.originHost || ref.protocol === 'http:' ||
      (ref.passwordFields > 0 && ref.method === 'get')
    ));

    const summary = element('div', 'summary');
    summary.append(element('p', '', `Page: ${data.page}`));
    summary.append(element('p', '', `${data.refs.length} URL references across ${hostCounts.size} hostnames`));
    summary.append(element('p', '', `${otherHosts.length} hostname(s) differ from the page hostname`));
    summary.append(element('p', '', `${httpRefs.length} HTTP resources · ${tinyImages.length} possible tiny images · ${insecureForms.length} forms submitting over HTTP`));
    summary.append(element('p', '', `${data.forms.length} forms found · ${formReviews.length} form(s) need review`));
    reportNode.append(summary);

    if (httpRefs.length || tinyImages.length || insecureForms.length) {
      const findings = [];
      for (const ref of [...new Set([...httpRefs, ...tinyImages, ...insecureForms])]) findings.push({ text: lineFor(ref, data.originHost), good: false });
      addDetails('Review flagged items', findings, true);
    } else {
      reportNode.append(element('div', 'finding good', 'No HTTP resources, possible tiny images, or HTTP form destinations were found in the current DOM.'));
    }

    const formRows = data.refs.filter(ref => ref.kind === 'form').map(ref => {
      const flags = [];
      if (ref.host !== data.originHost) flags.push('destination differs from page hostname; review destination and intent');
      if (ref.protocol === 'http:') flags.push('form submission is unencrypted HTTP');
      if (ref.passwordFields > 0 && ref.method === 'get') flags.push('password field in GET form may place credentials in the URL');
      if (ref.passwordFields > 0 && ref.host !== data.originHost) flags.push('password field submits to a different hostname');
      if (ref.passwordFields > 0 && ref.protocol === 'http:') flags.push('password field submits without transport encryption');
      return { text: `${flags.length ? flags.join(' · ') : 'same-host HTTPS form; no password field detected'} — method ${ref.method.toUpperCase()}, password fields ${ref.passwordFields} — ${ref.url}`, good: flags.length === 0 };
    });
    addDetails(`Form privacy review (${data.forms.length})`, formRows);

    addDetails(`Hostnames (${hostCounts.size})`, [...hostCounts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([host, count]) => ({
      text: `${host} — ${count} reference${count === 1 ? '' : 's'}${host === data.originHost ? ' (page hostname)' : ' (different from page hostname)'}`,
      good: host === data.originHost
    })));
    const allRefs = data.refs.map(ref => ({ text: lineFor(ref, data.originHost), good: ref.host === data.originHost && ref.protocol === 'https:' }));
    addDetails(`All URL references (${allRefs.length})`, allRefs);
    reportNode.append(element('p', 'small', 'This inspects current DOM attributes only. It does not crawl links, capture all network traffic, or prove that a different hostname tracks users.'));

    const lines = [
      'Page Privacy Audit', `Page: ${data.page}`, `Page hostname: ${data.originHost}`,
      `URL references: ${data.refs.length}`, `Distinct hostnames: ${hostCounts.size}`,
      `Different hostnames: ${otherHosts.length}`, `HTTP resources: ${httpRefs.length}`,
      `Possible tiny images: ${tinyImages.length}`, `Forms submitting over HTTP: ${insecureForms.length}`,
      `Forms found: ${data.forms.length}`, `Forms needing review: ${formReviews.length}`,
      '', 'Hostnames:', ...[...hostCounts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([host, count]) => `- ${host}: ${count}`),
      '', 'Form privacy review:', ...(formRows.length ? formRows.map(row => `- ${row.text}`) : ['- No forms found.']),
      '', 'All URL references:', ...data.refs.map(ref => `- ${lineFor(ref, data.originHost)}`),
      '', 'Limit: current DOM only; no crawling or full network capture. Different hostnames do not prove tracking.'
    ];
    reportText = lines.join('\n');
    copyButton.hidden = false;
    statusNode.textContent = 'Audit complete.';
  } catch (err) {
    statusNode.textContent = `Could not inspect this tab: ${err.message}`;
  }
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(reportText);
    statusNode.textContent = 'Full report copied to clipboard.';
  } catch {
    statusNode.textContent = 'Clipboard access failed. Try selecting and copying the report manually.';
  }
});
