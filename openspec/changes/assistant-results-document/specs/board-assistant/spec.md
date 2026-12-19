## ADDED Requirements

### Requirement: Results document as PDF
The panel and the board's menu SHALL offer a results document. The assistant SHALL write it in Markdown along a fixed outline (title, goal, summary, results, decisions, open points, next steps, votes where there are any) from what the board shows. Below the answer the panel SHALL offer "Save as PDF", which lays the document out on A4 pages with the board's name and the date and opens the print dialog, optionally with a picture of the whole board on a page of its own, without asking the model again.

#### Scenario: From the board's menu
- **WHEN** Ada picks "Results document (PDF)…" in the board's menu
- **THEN** the panel opens and sends the request once she has read the privacy note

#### Scenario: Saving as PDF
- **WHEN** Ada taps "Save as PDF" below the document with "With a picture of the board" switched on
- **THEN** the print dialog opens with the document's title as heading, its sections, and the board's picture on the last page

#### Scenario: Pointers in the document
- **WHEN** the document points to notes on the board
- **THEN** the PDF shows the pointers' words as text
