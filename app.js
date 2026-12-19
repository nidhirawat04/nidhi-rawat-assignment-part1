
// =========================
// CONSTANTS
// =========================

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"
];

const PRIORITY_ORDER = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};


// =========================
// APPLICATION STATE
// =========================

let allItems = [];
let today = "";


// =========================
// UTILITY FUNCTIONS
// =========================

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);

  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function isCompleted(item) {
  return item.status === "done";
}

function isOverdue(item) {
  return !isCompleted(item) && item.due < today;
}

function isDueToday(item) {
  return !isCompleted(item) && item.due === today;
}

function isBlocked(item) {
  return item.status === "blocked";
}

function needsAttention(item) {
  return isOverdue(item) || isBlocked(item);
}

function getDaysLate(item) {
  const dueDate = new Date(item.due);
  const currentDate = new Date(today);

  const difference = currentDate - dueDate;

  return Math.floor(difference / (1000 * 60 * 60 * 24));
}


// =========================
// SUMMARY COUNTS
// =========================

function updateSummary(items) {
  const overdue = items.filter(isOverdue).length;

  const blocked = items.filter(isBlocked).length;

  const dueToday = items.filter(isDueToday).length;

  const clientReview = items.filter(
    item => item.status === "client_review"
  ).length;

  document.getElementById("overdue-count").textContent = overdue;

  document.getElementById("blocked-count").textContent = blocked;

  document.getElementById("today-count").textContent = dueToday;

  document.getElementById("review-count").textContent = clientReview;
}


// =========================
// HEADER AND SIDEBAR
// =========================

function updateHeader(items) {
  const clients = [...new Set(items.map(item => item.client))];

  document.getElementById("subtitle").textContent =
    `${items.length} jobs across ${clients.length} clients`;

  const formattedDate = new Date(
    `${today}T00:00:00`
  ).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  document.getElementById("current-date").textContent =
    formattedDate;
}

function renderClients(items) {
  const clients = [...new Set(items.map(item => item.client))];

  document.getElementById("client-links").innerHTML =
    clients.map(client => `
      <button
        class="nav-link"
        data-client="${escapeHtml(client)}"
      >
        ${escapeHtml(client)}
      </button>
    `).join("");
}


// =========================
// SORTING
// =========================

function sortJobs(items) {
  return [...items].sort((a, b) => {

    // Overdue jobs first
    if (isOverdue(a) !== isOverdue(b)) {
      return Number(isOverdue(b)) - Number(isOverdue(a));
    }

    // Blocked jobs next
    if (isBlocked(a) !== isBlocked(b)) {
      return Number(isBlocked(b)) - Number(isBlocked(a));
    }

    // Earliest deadline first
    const dateComparison = a.due.localeCompare(b.due);

    if (dateComparison !== 0) {
      return dateComparison;
    }

    // Higher priority first when deadlines match
    return PRIORITY_ORDER[a.priority] -
           PRIORITY_ORDER[b.priority];
  });
}


// =========================
// GROUPING
// =========================

function groupJobs(items) {
  const groups = {
    attention: [],
    today: [],
    upcoming: [],
    completed: []
  };

  items.forEach(item => {

    if (isCompleted(item)) {
      groups.completed.push(item);
    }

    else if (needsAttention(item)) {
      groups.attention.push(item);
    }

    else if (isDueToday(item)) {
      groups.today.push(item);
    }

    else {
      groups.upcoming.push(item);
    }

  });

  return groups;
}


// =========================
// RENDER INDIVIDUAL JOB
// =========================

function renderRow(item) {

  const overdue = isOverdue(item);
  const dueToday = isDueToday(item);
  const done = isCompleted(item);

  let dueClass = "";
  let dueLabel = "";

  if (overdue) {
    dueClass = "is-overdue";

    const daysLate = getDaysLate(item);

    dueLabel = `${daysLate} ${daysLate === 1 ? "day" : "days"} late`;
  }

  else if (dueToday) {
    dueClass = "is-today";
    dueLabel = "Due today";
  }

  return `
    <tr class="job-row ${done ? "is-done" : ""}">

      <td>
        <button
          class="job-title"
          data-id="${escapeHtml(item.id)}"
        >
          ${escapeHtml(item.title)}
        </button>

        <span class="job-meta">
          ${escapeHtml(item.client)}
          ·
          ${escapeHtml(item.brand)}
        </span>
      </td>

      <td data-label="Status">
        <span class="status ${escapeHtml(item.status)}">
          ${escapeHtml(STATUS_LABELS[item.status])}
        </span>
      </td>

      <td class="owners" data-label="Owners">
        ${item.owners.map(owner => `
          <span class="owner-avatar">
            ${escapeHtml(owner)}
          </span>
        `).join("")}
      </td>

      <td data-label="Priority">
        <span class="priority ${escapeHtml(item.priority)}">
          ${escapeHtml(item.priority)}
        </span>
      </td>

      <td class="due ${dueClass}" data-label="Deadline">
        ${formatDue(item.due)}

        ${dueLabel ? `
          <span class="due-label">
            ${dueLabel}
          </span>
        ` : ""}
      </td>

    </tr>
  `;
}


// =========================
// RENDER JOB GROUP
// =========================

function renderGroup(key, label, items) {

  if (items.length === 0) {
    return "";
  }

  return `
    <tr class="group-row ${key}">
      <td colspan="5">

        <button
          class="group-toggle"
          data-group="${key}"
          aria-expanded="true"
        >
          <span>▾</span>

          ${label}

          <span class="group-count">
            ${items.length}
          </span>
        </button>

      </td>
    </tr>

    ${sortJobs(items).map(renderRow).join("")}
  `;
}


// =========================
// RENDER ALL JOBS
// =========================

function renderJobs(items) {

  const groups = groupJobs(items);

  document.getElementById("rows").innerHTML =

    renderGroup(
      "attention",
      "Needs attention",
      groups.attention
    )

    +

    renderGroup(
      "today",
      "Due today",
      groups.today
    )

    +

    renderGroup(
      "upcoming",
      "Upcoming work",
      groups.upcoming
    )

    +

    renderGroup(
      "completed",
      "Completed",
      groups.completed
    );

  document.getElementById("results-count").textContent =
    `Showing ${items.length} jobs`;
}


// =========================
// INITIALISE APPLICATION
// =========================

async function main() {

  try {

    const response = await fetch("data/work-items.json");

    if (!response.ok) {
      throw new Error("Unable to load work data");
    }

    const data = await response.json();

    today = data.today;
    allItems = data.items;

    updateHeader(allItems);
    renderClients(allItems);
    updateSummary(allItems);
    renderJobs(allItems);

  } catch (error) {

    console.error(error);

    const errorElement = document.getElementById("load-error");

    errorElement.hidden = false;

    errorElement.textContent =
      "Unable to load work data. Please refresh and try again.";
  }
}

main();
