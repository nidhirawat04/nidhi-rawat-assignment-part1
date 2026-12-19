# All Work — Workspace Dashboard Redesign

Frontend Developer Intern Assignment — Part 1  
Wyrd Media Labs

## Overview

A redesigned All Work dashboard for a creative production workspace managing 50 jobs across five clients.

The objective is to transform a dense work-management table into an actionable dashboard that helps team members identify priorities, deadlines and ownership without having to scan every job manually.

## Live Demo

- [Normal State — 50 jobs](https://nidhi-rawat-assignment-part1.vercel.app/)
- [Empty State — 0 jobs](https://nidhi-rawat-assignment-part1.vercel.app/?state=empty)
- [Overloaded State — 250 jobs](https://nidhi-rawat-assignment-part1.vercel.app/?state=overloaded)

## Three Key User Questions

When a team member opens the All Work screen at 10 AM, they should be able to answer the following questions within five seconds.

### 1. What work is overdue or blocked?

Overdue and blocked jobs are surfaced through dedicated summary cards and grouped into a Needs Attention section at the top of the work table.

Overdue jobs include explicit late indicators, making missed deadlines immediately identifiable without requiring users to compare dates manually.

### 2. What needs to be completed today?

A dedicated Due Today summary card displays the number of unfinished jobs due on the current reference date.

Clicking the card or the Due Today tab filters the workspace to show relevant jobs, their priorities and assigned owners.

### 3. Which jobs are waiting for client approval, and who owns them?

The Client Review summary card provides direct access to jobs awaiting client approval.

Full owner names are displayed alongside their initials, allowing users to identify the responsible team members without opening individual job details.

## Design Decisions

### What I Removed

- Separate columns for job ID, brand and work type to reduce visual clutter.
- The flat presentation of all jobs with equal visual importance.
- A visible demo-state selector, since it is a testing utility rather than a production feature.

The underlying job information has been retained and remains accessible through the job details dialog.

### What I Grouped

Jobs are organised into four meaningful sections:

- **Needs Attention:** Overdue or blocked jobs.
- **Due Today:** Remaining unfinished jobs due today.
- **Upcoming:** Remaining unfinished work.
- **Completed:** Finished jobs.

Each job appears in only one section to avoid duplication. Jobs requiring immediate attention take precedence over other groups.

Client and brand information are combined with the job title to reduce the number of separate columns.

### What I Moved

- Critical work metrics to the top of the dashboard.
- Overdue and blocked jobs above less urgent work.
- Search and filtering controls directly above the work table.
- Secondary job information into an on-demand details dialog.

Upcoming and completed groups are collapsed by default to keep immediate priorities visible.

### Why These Changes?

The original flat table required users to scan multiple rows and columns to understand what needed their attention.

The redesigned interface prioritises actionable information, reduces cognitive load and supports faster decision-making while preserving access to the complete dataset.

## Features

- Interactive summary cards for overdue, blocked, due today and client review jobs.
- Priority-based work grouping.
- Expandable and collapsible job sections.
- Search by job title, client, brand, owner name and role.
- Client, owner, priority and status filters.
- Combined filtering and reset functionality.
- Detailed job information dialog.
- Full owner names and roles using the provided people dataset.
- Responsive desktop and mobile layouts.
- Light and dark themes with persistent theme preference.
- Empty and no-results states.
- Support for larger datasets.
- Keyboard-accessible controls and visible focus states.

## Data Handling

The dashboard uses the original JSON files provided in the starter repository:

- `data/work-items.json`
- `data/people-and-clients.json`

Summary counts, job groups and filter options are generated dynamically from the dataset rather than hardcoded.

The reference date provided in the work-items dataset is used for deadline calculations, ensuring consistent results across different testing dates.

No backend or external database is required.

## Testing Different Data States

| State | URL parameter | Description |
|---|---|---|
| Normal | None | Original dataset containing 50 jobs |
| Empty | `?state=empty` | Simulates a workspace with no jobs |
| Overloaded | `?state=overloaded` | Generates 250 jobs for testing larger datasets |

The overloaded state is generated from the original dataset using unique job identifiers.

URL parameters allow reviewers to test different scenarios without introducing development-only controls into the main interface.

## Technology Stack

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- JSON
- Git and GitHub
- Vercel for deployment

I retained the original technology stack because the assignment did not require a framework. This keeps the implementation lightweight and avoids unnecessary dependencies.

## Project Structure

```
├── data/
│   ├── work-items.json
│   └── people-and-clients.json
├── index.html
├── styles.css
├── app.js
└── README.md
```

## Running Locally

Clone the repository:

```bash
git clone YOUR-REPOSITORY-URL
```

Navigate into the project directory and start a local server:

```bash
npx serve .
```

Open the local URL displayed in the terminal.

No project dependency installation or environment configuration is required.

## Future Improvements

Given additional development time, I would consider:

- Pagination or virtualised rendering for significantly larger datasets.
- Saved filter preferences for individual team members.
- Customisable dashboard views based on user roles.
- Direct integration with a backend for real-time work updates.

These improvements were kept outside the current scope to prioritise the core user needs.

## AI Usage

ChatGPT was used during development for brainstorming dashboard improvements, evaluating information hierarchy, generating and refining implementation code, debugging, and assisting with documentation.

## Conclusion

The redesign shifts the All Work screen from a passive list of jobs to an actionable workspace that prioritises deadlines, blockers and ownership.

The focus is not simply to display all available information, but to help users quickly understand what requires their attention and take the appropriate next action.
