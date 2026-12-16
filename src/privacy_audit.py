#!/usr/bin/env python3
"""Audit a saved HTML file for privacy-relevant outbound references (offline only)."""
from __future__ import annotations

import argparse
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit


RESOURCE_ATTRS = {
    "script": ("src",), "img": ("src", "srcset"), "iframe": ("src",),
    "link": ("href",), "source": ("src", "srcset"), "video": ("src", "poster",),
    "audio": ("src",), "track": ("src",),
}


def split_srcset(value: str) -> list[str]:
    # Sufficient for ordinary srcset syntax; data: URLs may contain commas and are
    # intentionally ignored by the network-reference classifier below.
    return [part.strip().split()[0] for part in value.split(",") if part.strip()]


class ReferenceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.references: list[tuple[str, str, dict[str, str]]] = []
        self.forms: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {k.lower(): (v or "") for k, v in attrs}
        for attr in RESOURCE_ATTRS.get(tag, ()):
            raw = values.get(attr, "")
            urls = split_srcset(raw) if attr == "srcset" else ([raw] if raw else [])
            for url in urls:
                self.references.append((tag, url, values))
        if tag == "form":
            self.forms.append(values.get("action", ""))


def classify(raw: str, base: str) -> tuple[str, str] | None:
    raw = raw.strip()
    if not raw or raw.startswith(("#", "data:", "blob:", "javascript:")):
        return None
    parsed = urlsplit(urljoin(base, raw))
    if parsed.scheme.lower() not in ("http", "https") or not parsed.hostname:
        return None
    return parsed.scheme.lower(), parsed.hostname.lower().rstrip(".")


def audit(path: Path, origin: str | None = None) -> str:
    source = path.read_text(encoding="utf-8", errors="replace")
    parser = ReferenceParser()
    parser.feed(source)
    parser.close()
    base = path.resolve().as_uri()
    findings: list[str] = []
    hosts: Counter[str] = Counter()
    for tag, raw, attrs in parser.references:
        result = classify(raw, base)
        if result is None:
            continue
        scheme, host = result
        hosts[host] += 1
        if scheme == "http":
            findings.append(f"HTTP resource: <{tag}> {raw}")
        if tag == "img":
            try:
                width, height = int(attrs.get("width", "0")), int(attrs.get("height", "0"))
            except ValueError:
                width = height = 0
            if (width and width <= 2) or (height and height <= 2):
                findings.append(f"Possible tracking pixel ({width}x{height}): {raw}")
    origin_host = urlsplit(origin).hostname.lower().rstrip(".") if origin and urlsplit(origin).hostname else None
    external = {host: count for host, count in hosts.items() if host != origin_host} if origin_host else dict(hosts)
    for host, count in sorted(external.items()):
        label = "Third-party host" if origin_host else "External host (origin not provided)"
        findings.append(f"{label} ({count} reference{'s' if count != 1 else ''}): {host}")
    for action in parser.forms:
        if not action:
            continue
        result = classify(action, base)
        if result and result[0] == "http":
            findings.append(f"Form submits over HTTP: {action}")
    lines = [f"Privacy audit: {path.name}", "=" * (15 + len(path.name)),
             f"External hosts found: {len(hosts)}"]
    if origin_host:
        lines.append(f"Third-party hosts relative to {origin_host}: {len(external)}")
    else:
        lines.append("Third-party classification: unavailable (provide --origin)")
    if findings:
        lines += ["", "Findings:", *(f"- {item}" for item in findings)]
    else:
        lines += ["", "No flagged references found in the parsed HTML."]
    lines += ["", "Scope: static inspection only; no requests were made.",
              "A host being third-party does not by itself prove tracking or data collection."]
    return "\n".join(lines)


def main() -> int:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("html_file", type=Path, help="saved HTML file to inspect; never fetched")
    cli.add_argument("--origin", help="original page origin, e.g. https://example.edu")
    args = cli.parse_args()
    if not args.html_file.is_file():
        cli.error("input must be an existing local file")
    try:
        print(audit(args.html_file, args.origin))
    except (OSError, UnicodeError) as exc:
        cli.error(str(exc))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
