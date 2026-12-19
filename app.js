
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
let people = [];
let clientsData = [];

let originalItems = [];
let allItems = [];
let today = "";

let filters = {
  search: "",
  client: "all",
  owner: "all",
  priority: "all",
  status: "all",
  view: "all"
};

let collapsedGroups = new Set([
  "upcoming",
  "completed"
]);

// =========================
// UTILITY FUNCTIONS
// =========================

function getPerson(initials) {
  return people.find(
    person => person.initials === initials
  );
}

function getOwnerName(initials) {
  const person = getPerson(initials);

  return person ? person.name : initials;
}

function getOwnerRole(initials) {
  const person = getPerson(initials);

  return person ? person.role : "";
}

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
          <div class="owner-person">

            <span class="owner-avatar" aria-hidden="true">
              ${escapeHtml(owner)}
            </span>

            <span class="owner-name"
              title="${escapeHtml(getOwnerRole(owner))}">
              ${escapeHtml(getOwnerName(owner))}
            </span>

          </div>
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

  const isCollapsed = collapsedGroups.has(key);

  return `
    <tr class="group-row ${key}">
      <td colspan="5">

        <button
          class="group-toggle"
          data-group="${key}"
          aria-expanded="${!isCollapsed}"
        >

          <span aria-hidden="true">
            ${isCollapsed ? "▸" : "▾"}
          </span>

          ${label}

          <span class="group-count">
            ${items.length}
          </span>

        </button>

      </td>
    </tr>

    ${isCollapsed
      ? ""
      : sortJobs(items).map(renderRow).join("")
    }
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

function populateFilters(items) {

  const clients = [
    ...new Set(items.map(item => item.client))
  ].sort();

  const owners = [
    ...new Set(items.flatMap(item => item.owners))
  ].sort();

  document.getElementById("client-filter").innerHTML = `
    <option value="all">All clients</option>

    ${clients.map(client => `
      <option value="${escapeHtml(client)}">
        ${escapeHtml(client)}
      </option>
    `).join("")}
  `;

  document.getElementById("owner-filter").innerHTML = `
    <option value="all">All owners</option>

    ${owners.map(owner => `
      <option value="${escapeHtml(owner)}">
        ${escapeHtml(getOwnerName(owner))}
      </option>
    `).join("")}
  `;
}

function getFilteredItems() {

  return allItems.filter(item => {

    const searchText = filters.search.trim().toLowerCase();

    const searchableText = [
      item.id,
      item.title,
      item.client,
      item.brand,
      item.type,
      ...item.owners,
      ...item.owners.map(getOwnerName),
      ...item.owners.map(getOwnerRole)
    ].join(" ").toLowerCase();

    const matchesSearch =
      searchableText.includes(searchText);

    const matchesClient =
      filters.client === "all" ||
      item.client === filters.client;

    const matchesOwner =
      filters.owner === "all" ||
      item.owners.includes(filters.owner);

    const matchesPriority =
      filters.priority === "all" ||
      item.priority === filters.priority;

    const matchesStatus =
      filters.status === "all" ||
      item.status === filters.status;

    let matchesView = true;

    switch (filters.view) {

      case "overdue":
        matchesView = isOverdue(item);
        break;

      case "blocked":
        matchesView = isBlocked(item);
        break;

      case "attention":
        matchesView = needsAttention(item);
        break;

      case "today":
        matchesView = isDueToday(item);
        break;

      case "upcoming":
        matchesView =
          !isCompleted(item) &&
          !needsAttention(item) &&
          item.due > today;
        break;

      case "client_review":
        matchesView = item.status === "client_review";
        break;

      case "done":
        matchesView = isCompleted(item);
        break;
    }

    return (
      matchesSearch &&
      matchesClient &&
      matchesOwner &&
      matchesPriority &&
      matchesStatus &&
      matchesView
    );

  });
}

function applyFilters() {

  const filteredItems = getFilteredItems();

  const hasActiveFilters =
  filters.search.trim() !== "" ||
  filters.client !== "all" ||
  filters.owner !== "all" ||
  filters.priority !== "all" ||
  filters.status !== "all" ||
  filters.view !== "all";

collapsedGroups = hasActiveFilters
  ? new Set()
  : new Set(["upcoming", "completed"]);

  renderJobs(filteredItems);

  document.getElementById("results-count").textContent =
    `Showing ${filteredItems.length} of ${allItems.length} jobs`;

  const emptyState = document.getElementById("empty-state");

  const tableContainer =
    document.querySelector(".table-container");

  const hasResults = filteredItems.length > 0;

  emptyState.hidden = hasResults;

  tableContainer.hidden = !hasResults;

  if (!hasResults) {

    document.getElementById("empty-title").textContent =
      allItems.length === 0
        ? "No work yet"
        : "No matching jobs";

    document.getElementById("empty-description").textContent =
      allItems.length === 0
        ? "There are currently no jobs in this workspace."
        : "Try changing your search or filters.";

    document.getElementById("empty-reset").hidden =
      allItems.length === 0;
  }

  updateActiveFilters();
}


function updateActiveFilters() {

  document.querySelectorAll(".filter-tab").forEach(button => {

    const active = button.dataset.view === filters.view;

    button.classList.toggle("is-active", active);

    button.setAttribute("aria-pressed", active);

  });


  document.querySelectorAll(".summary-card").forEach(card => {

    const active = card.dataset.filter === filters.view;

    card.setAttribute("aria-pressed", active);

  });


  document.querySelectorAll("[data-client]").forEach(button => {

    const active = button.dataset.client === filters.client;

    button.classList.toggle("is-active", active);

    button.setAttribute("aria-pressed", active);

  });


  const allWorkButton = document.getElementById("all-work-btn");

  allWorkButton.classList.toggle(
    "is-active",
    filters.client === "all"
  );

  allWorkButton.setAttribute(
    "aria-pressed",
    filters.client === "all"
  );
}

function resetFilters() {

  filters = {
    search: "",
    client: "all",
    owner: "all",
    priority: "all",
    status: "all",
    view: "all"
  };

  document.getElementById("search-input").value = "";

  document.getElementById("client-filter").value = "all";

  document.getElementById("owner-filter").value = "all";

  document.getElementById("priority-filter").value = "all";

  document.getElementById("status-filter").value = "all";

  applyFilters();
}

function setupFilters() {

  // Search input

  document.getElementById("search-input")
    .addEventListener("input", event => {

      filters.search = event.target.value;

      applyFilters();

    });


  // Dropdown filters

  const dropdowns = {
    "client-filter": "client",
    "owner-filter": "owner",
    "priority-filter": "priority",
    "status-filter": "status"
  };

  Object.entries(dropdowns).forEach(([id, key]) => {

    document.getElementById(id)
      .addEventListener("change", event => {

        filters[key] = event.target.value;

        applyFilters();

      });

  });


  // Summary cards

  document.querySelectorAll(".summary-card").forEach(card => {

    card.addEventListener("click", () => {

      const selectedView = card.dataset.filter;

      filters.view =
        filters.view === selectedView
          ? "all"
          : selectedView;

      applyFilters();

    });

  });


  // Quick filter tabs

  document.querySelectorAll(".filter-tab").forEach(button => {

    button.addEventListener("click", () => {

      filters.view = button.dataset.view;

      applyFilters();

    });

  });


  // Sidebar client navigation

  document.getElementById("client-links")
    .addEventListener("click", event => {

      const button = event.target.closest("[data-client]");

      if (!button) return;

      filters.client = button.dataset.client;

      document.getElementById("client-filter").value =
        filters.client;

      applyFilters();

    });


  // All work navigation

  document.getElementById("all-work-btn")
    .addEventListener("click", resetFilters);


  // Reset buttons

  document.getElementById("reset-filters")
    .addEventListener("click", resetFilters);

  document.getElementById("empty-reset")
    .addEventListener("click", resetFilters);

}

function openJobDetails(id) {

  const item = allItems.find(job => job.id === id);

  if (!item) return;

  const dialog = document.getElementById("job-dialog");

  const details = document.getElementById("job-details");

  details.innerHTML = `
    <h3 class="detail-title">
      ${escapeHtml(item.title)}
    </h3>

    <dl class="detail-list">

      <dt>Job ID</dt>
      <dd>${escapeHtml(item.id)}</dd>

      <dt>Client</dt>
      <dd>${escapeHtml(item.client)}</dd>

      <dt>Brand</dt>
      <dd>${escapeHtml(item.brand)}</dd>

      <dt>Work type</dt>
      <dd>${escapeHtml(item.type)}</dd>

      <dt>Status</dt>
      <dd>
        <span class="status ${escapeHtml(item.status)}">
          ${escapeHtml(STATUS_LABELS[item.status])}
        </span>
      </dd>

      <dt>Priority</dt>
      <dd>
        <span class="priority ${escapeHtml(item.priority)}">
          ${escapeHtml(item.priority)}
        </span>
      </dd>

      <dt>Owners</dt>
        <dd class="detail-owners">

          ${item.owners.map(owner => `
            <div class="detail-owner">

              <span class="owner-avatar" aria-hidden="true">
                ${escapeHtml(owner)}
              </span>

              <div>
                <span class="owner-name">
                  ${escapeHtml(getOwnerName(owner))}
                </span>

                <span class="owner-role">
                  ${escapeHtml(getOwnerRole(owner))}
                </span>
              </div>

            </div>
          `).join("")}

        </dd>

      <dt>Deadline</dt>
      <dd>
        ${escapeHtml(item.due)}

        ${isOverdue(item)
          ? `<span class="due is-overdue">
               (${getDaysLate(item)} days late)
             </span>`
          : ""
        }
      </dd>

    </dl>
  `;

  dialog.showModal();
}

function setupJobInteractions() {

  const rows = document.getElementById("rows");

  rows.addEventListener("click", event => {

    // Expand or collapse a group

    const groupButton =
      event.target.closest("[data-group]");

    if (groupButton) {

      const group = groupButton.dataset.group;

      if (collapsedGroups.has(group)) {
        collapsedGroups.delete(group);
      } else {
        collapsedGroups.add(group);
      }

      renderJobs(getFilteredItems());

      // Restore keyboard focus after re-rendering
      rows.querySelector(
        `[data-group="${group}"]`
      )?.focus();

      return;
    }


    // Open job details

    const jobButton =
      event.target.closest("[data-id]");

    if (jobButton) {

      openJobDetails(jobButton.dataset.id);

    }

  });


  // Close dialog when clicking outside it

  const dialog = document.getElementById("job-dialog");

  dialog.addEventListener("click", event => {

    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (outside) {
      dialog.close();
    }

  });

}

function setupTheme() {

  const themeButton = document.getElementById("theme-toggle");

  const savedTheme = localStorage.getItem("workspace-theme");

  const prefersDark = window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;

  let currentTheme =
    savedTheme || (prefersDark ? "dark" : "light");

  function applyTheme() {

    document.documentElement.dataset.theme = currentTheme;

    themeButton.textContent =
      currentTheme === "dark"
        ? "☀ Light mode"
        : "☾ Dark mode";

    themeButton.setAttribute(
      "aria-pressed",
      currentTheme === "dark"
    );

  }

  applyTheme();

  themeButton.addEventListener("click", () => {

    currentTheme =
      currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem(
      "workspace-theme",
      currentTheme
    );

    applyTheme();

  });

}

function setupMobileNavigation() {

  const sidebar = document.getElementById("sidebar");

  const menuButton = document.getElementById("menu-toggle");

  const mobileScreen = window.matchMedia(
    "(max-width: 760px)"
  );

  function openMenu() {

    sidebar.classList.add("is-open");

    menuButton.setAttribute("aria-expanded", "true");

    menuButton.textContent = "Close menu";

  }

  function closeMenu() {

    sidebar.classList.remove("is-open");

    menuButton.setAttribute("aria-expanded", "false");

    menuButton.textContent = "Menu";

  }

  // Toggle sidebar

  menuButton.addEventListener("click", () => {

    if (sidebar.classList.contains("is-open")) {
      closeMenu();
    } else {
      openMenu();
    }

  });


  // Close when selecting a navigation option

  sidebar.addEventListener("click", event => {

    if (
      mobileScreen.matches &&
      event.target.closest(".nav-link")
    ) {
      closeMenu();
      menuButton.focus();
    }

  });


  // Close when clicking outside the sidebar

  document.addEventListener("click", event => {

    const clickedOutside =
      !sidebar.contains(event.target) &&
      !menuButton.contains(event.target);

    if (
      sidebar.classList.contains("is-open") &&
      clickedOutside
    ) {
      closeMenu();
    }

  });


  // Close using Escape key

  document.addEventListener("keydown", event => {

    if (
      event.key === "Escape" &&
      sidebar.classList.contains("is-open")
    ) {
      closeMenu();
      menuButton.focus();
    }

  });


  // Reset menu when switching to desktop

  mobileScreen.addEventListener("change", () => {

    closeMenu();

  });

}

function generateOverloadedData(items) {
  return Array.from({ length: 5 }, (_, index) => {
    return items.map(item => ({
      ...item,
      id: index === 0
        ? item.id
        : `${item.id}-COPY-${index}`,
      owners: [...item.owners]
    }));
  }).flat();
}

function setupDataStates() {

  const params = new URLSearchParams(
    window.location.search
  );

  const selectedState = params.get("state");

  switch (selectedState) {

    case "empty":
      allItems = [];
      break;

    case "overloaded":
      allItems = generateOverloadedData(originalItems);
      break;

    default:
      allItems = [...originalItems];
      break;

  }

}


// =========================
// INITIALISE APPLICATION
// =========================

async function main() {

  setupTheme();
  setupMobileNavigation();

  try {

    const [workResponse, peopleResponse] = await Promise.all([
      fetch("data/work-items.json"),
      fetch("data/people-and-clients.json")
    ]);

    if (!workResponse.ok || !peopleResponse.ok) {
      throw new Error("Unable to load workspace data");
    }

    const data = await workResponse.json();

    const peopleData = await peopleResponse.json();

    today = data.today;
    originalItems = data.items;

    people = peopleData.people;
    clientsData = peopleData.clients;

    setupDataStates();

    updateHeader(allItems);
    updateSummary(allItems);

    renderClients(originalItems);
    populateFilters(originalItems);

    setupFilters();
    setupJobInteractions();

    applyFilters();

  } catch (error) {

    console.error(error);

    const errorElement =
      document.getElementById("load-error");

    errorElement.hidden = false;

    errorElement.textContent =
      "Unable to load workspace data. Please refresh and try again.";

  }
}

main();