# Time log

| Date       |   Hours | Work performed                                                                                                                                                                                  |
| ---------- | ------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-14 |   [0.5] | Chose an offline HTML privacy audit as the project and defined its scope: identify external resource hosts and selected privacy/security indicators without making network requests.            |
| 2026-12-14 |   [0.5] | Implemented the Python command-line parser for scripts, images, links, media, and forms; added detection for HTTP URLs and tiny declared images.                                                |
| 2026-12-14 |     [1] | Created a synthetic HTML sample with a third-party script, HTTP tracking-pixel-like image, local image, and HTTP form action.                                                                   |
| 2026-12-14 |  [0.25] | Ran the command-line tool on the sample and saved its output as evidence.                                                                                                                       |
| 2026-12-14 |  [0.25] | Ran the tool on a saved CS 465 schedule page and reviewed its host classification.                                                                                                              |
| 2026-12-14 |   [0.5] | Identified that a local file has no reliable original site origin, so the first classification could misleadingly call the site's own host third-party.                                         |
| 2026-12-14 |   [0.5] | Added the optional `--origin` argument and reran the schedule audit using `https://cs465.zappala.org`; saved the output.                                                                        |
| 2026-12-14 |     [1] | Drafted the project report, threat model, limitations, README, and evidence structure.                                                                                                          |
| 2026-12-14 |     [1] | Built a standalone browser page for classifying a user-pasted list of URLs; documented that the page does not fetch URLs.                                                                       |
| 2026-12-15 |   [1.5] | Added a Chrome/Chromium extension that inspects resource URL attributes in the current tab after the user clicks the audit button.                                                              |
| 2026-12-15 |  [0.25] | Loaded and used the extension on Amazon.com; reviewed the report showing 1,155 URL references, four hostnames different from `www.amazon.com`, no HTTP references, and no possible tiny images. |
| 2026-12-15 |  [0.25] | Interpreted the Amazon results and documented that different hostnames do not by themselves prove tracking.                                                                                     |
| 2026-12-15 |   [0.5] | Improved the extension report to show summary counts and flagged items first, move hostname and full URL details into expandable sections, and add a copy-report button.                        |
| 2026-12-15 |  [0.25] | Added form metadata collection for submission destination, method, and password-field presence.                                                                                                 |
| 2026-12-15 |  [0.25] | Added a dedicated form privacy summary and expandable findings for different-host destinations, HTTP submissions, and password fields in GET or HTTP forms.                                     |
| 2026-12-15 |  [0.25] | Created a synthetic local form fixture with same-host, different-host, GET, and password-field examples for demonstrating the form review.                                                      |
| 2026-12-15 |   [1.5] | Finalized Project report and other files for turning in.                                                                                                                                        |
| **Total**  | [10.25] |                                                                                                                                                                                                 |

