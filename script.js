let allProjectsCombined = [];

function parseIntroText(text) {
  const lines = text.split(/\r?\n/);
  const featured = [];
  const others = [];
  const stats = [];
  let currentProject = null;
  let currentStat = null;

  function saveCurrent() {
    if (currentProject && currentProject.title) {
      if (currentProject.type === "FEATURED") {
        featured.push(currentProject);
      } else {
        others.push(currentProject);
      }
    }
    if (currentStat && currentStat.number && currentStat.label) {
      stats.push(currentStat);
    }
    currentProject = null;
    currentStat = null;
  }

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line === "[FEATURED]" || line === "[PROJECT]") {
      saveCurrent();
      currentProject = {
        type: line === "[FEATURED]" ? "FEATURED" : "PROJECT",
        title: "",
        category: "AI/ML & NLP",
        description: "",
        tech: "",
        url: "#",
        demo: ""
      };
      continue;
    }

    if (line === "[STAT]") {
      saveCurrent();
      currentStat = { number: "", label: "" };
      continue;
    }

    if (line.startsWith("[") && line.endsWith("]")) {
      saveCurrent();
      continue;
    }

    if (currentProject) {
      if (line.startsWith("Title:")) {
        currentProject.title = line.replace("Title:", "").trim();
      } else if (line.startsWith("Category:")) {
        currentProject.category = line.replace("Category:", "").trim();
      } else if (line.startsWith("Description:")) {
        currentProject.description = line.replace("Description:", "").trim();
      } else if (line.startsWith("Tech:")) {
        currentProject.tech = line.replace("Tech:", "").trim();
      } else if (line.startsWith("URL:")) {
        currentProject.url = line.replace("URL:", "").trim();
      } else if (line.startsWith("Demo:")) {
        currentProject.demo = line.replace("Demo:", "").trim();
      }
    } else if (currentStat) {
      if (line.startsWith("Number:")) {
        currentStat.number = line.replace("Number:", "").trim();
      } else if (line.startsWith("Label:")) {
        currentStat.label = line.replace("Label:", "").trim();
      }
    }
  }

  saveCurrent();
  return { featured, others, stats };
}

function renderQuickStats(stats) {
  const statsGrid = document.getElementById("quickStatsGrid");
  if (!statsGrid) return;

  if (!stats || stats.length === 0) {
    statsGrid.parentElement.parentElement.style.display = "none";
    return;
  }

  statsGrid.innerHTML = "";
  stats.forEach((stat) => {
    const item = document.createElement("div");
    item.className = "stat-card";
    item.innerHTML = `
      <div class="stat-number">${stat.number}</div>
      <div class="stat-label">${stat.label}</div>
    `;
    statsGrid.appendChild(item);
  });
}

function createProjectCard(project) {
  const card = document.createElement("article");
  card.className = "project-card";

  const demoBtnHtml = project.demo
    ? `<a href="${project.demo}" target="_blank" rel="noopener" class="project-link demo-link">Live Demo ↗</a>`
    : "";

  card.innerHTML = `
    <div>
      <div class="project-top">
        <h3>${project.title}</h3>
        <span class="project-tag">${project.category}</span>
      </div>
      <p class="project-desc">${project.description}</p>
      <p class="project-tech"><strong>Tech:</strong> ${project.tech}</p>
    </div>
    <div class="project-links-row">
      <a href="${project.url}" target="_blank" rel="noopener" class="project-link">View on GitHub →</a>
      ${demoBtnHtml}
    </div>
  `;

  return card;
}

function renderFeatured(featuredList) {
  const featuredGrid = document.getElementById("featuredGrid");
  if (!featuredGrid) return;
  featuredGrid.innerHTML = "";
  featuredList.forEach((project) => {
    featuredGrid.appendChild(createProjectCard(project));
  });
}

let activeCategory = "all";
let searchQuery = "";

function renderAllProjects() {
  const allGrid = document.getElementById("allProjectsGrid");
  if (!allGrid) return;
  allGrid.innerHTML = "";

  const q = searchQuery.trim().toLowerCase();

  const filtered = allProjectsCombined.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.tech.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    allGrid.innerHTML = `<p class="empty-msg">No matching projects found for "<strong>${searchQuery}</strong>".</p>`;
    return;
  }

  filtered.forEach((project) => {
    allGrid.appendChild(createProjectCard(project));
  });
}

function setupFilterButtons() {
  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.getAttribute("data-category");
      renderAllProjects();
    });
  });

  const searchInput = document.getElementById("projectSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderAllProjects();
    });
  }
}

function setupMobileMenu() {
  const menuBtn = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navMenu");
  if (!menuBtn || !navMenu) return;

  menuBtn.addEventListener("click", () => {
    navMenu.classList.toggle("open");
  });

  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("open");
    });
  });
}

function setupCopyEmail() {
  const copyBtn = document.getElementById("copyEmailBtn");
  const emailText = document.getElementById("emailText");
  const statusEl = document.getElementById("copyStatus");

  if (!copyBtn || !emailText) return;

  copyBtn.addEventListener("click", async () => {
    const email = emailText.textContent.trim();
    try {
      await navigator.clipboard.writeText(email);
      if (statusEl) statusEl.textContent = "Email copied to clipboard: " + email;
    } catch (err) {
      if (statusEl) statusEl.textContent = "Copy manually: " + email;
    }
  });
}

async function loadProjectsFromIntro() {
  try {
    const response = await fetch("assets/intro.txt");
    if (!response.ok) {
      throw new Error("Could not load intro.txt");
    }
    const text = await response.text();
    const { featured, others, stats } = parseIntroText(text);
    renderQuickStats(stats);
    allProjectsCombined = [...featured, ...others];

    renderFeatured(featured);
    renderAllProjects();
  } catch (error) {
    console.error(error);
    const featuredGrid = document.getElementById("featuredGrid");
    if (featuredGrid) {
      featuredGrid.innerHTML =
        "<p>Run via Live Server or GitHub Pages so <strong>intro.txt</strong> can be loaded.</p>";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setupFilterButtons();
  setupMobileMenu();
  setupCopyEmail();
  loadProjectsFromIntro();
});