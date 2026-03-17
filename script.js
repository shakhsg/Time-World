/* ================================================
   script.js — Time World (Dynamic Edition)
   ================================================

   KEY CONCEPTS FOR BEGINNERS:
   ─────────────────────────────
   • AVAILABLE_CITIES  — the master list of all cities the user can choose.
   • activeCities      — the list of cities currently shown on screen.
                         This is saved to localStorage so it survives a refresh.
   • buildDropdown()   — fills the <select> dropdown. Already-added cities
                         are shown as disabled so they can't be double-added.
   • addCity()         — validates, adds a new card, saves to localStorage.
   • removeCity()      — removes a card, saves the updated list.
   • createCard()      — builds one clock card DOM element.
   • tick()            — called every second to update all displayed times.
   ================================================ */


/* ─────────────────────────────────────────────
   AVAILABLE CITIES
   The complete catalogue of cities users can add.
   Each entry has:
     key      — a unique identifier (also used as the localStorage key value).
     label    — display name shown in the UI.
     flag     — emoji flag for the country.
     timezone — IANA timezone string.
     utcLabel — human-readable UTC offset shown under the city name.
     use12h   — true = show AM/PM, false = 24-hour format.
───────────────────────────────────────────────── */
const AVAILABLE_CITIES = [
  { key: "singapore", label: "Singapore", flag: "🇸🇬", timezone: "Asia/Singapore",      utcLabel: "UTC +8",      use12h: false },
  { key: "tokyo",     label: "Tokyo",     flag: "🇯🇵", timezone: "Asia/Tokyo",           utcLabel: "UTC +9",      use12h: false },
  { key: "dubai",     label: "Dubai",     flag: "🇦🇪", timezone: "Asia/Dubai",           utcLabel: "UTC +4",      use12h: false },
  { key: "london",    label: "London",    flag: "🇬🇧", timezone: "Europe/London",        utcLabel: "UTC +0 / +1", use12h: false },
  { key: "newyork",   label: "New York",  flag: "🇺🇸", timezone: "America/New_York",     utcLabel: "UTC −5 / −4", use12h: true  },
  { key: "tashkent",  label: "Tashkent",  flag: "🇺🇿", timezone: "Asia/Tashkent",        utcLabel: "UTC +5",      use12h: false },
  { key: "seoul",     label: "Seoul",     flag: "🇰🇷", timezone: "Asia/Seoul",           utcLabel: "UTC +9",      use12h: false },
  { key: "paris",     label: "Paris",     flag: "🇫🇷", timezone: "Europe/Paris",         utcLabel: "UTC +1 / +2", use12h: false },
  { key: "sydney",    label: "Sydney",    flag: "🇦🇺", timezone: "Australia/Sydney",     utcLabel: "UTC +10/+11", use12h: false },
  { key: "istanbul",  label: "Istanbul",  flag: "🇹🇷", timezone: "Europe/Istanbul",      utcLabel: "UTC +3",      use12h: false },
];

/* Singapore is the hero clock — it lives in HTML and is never added/removed */
const HERO_TIMEZONE = "Asia/Singapore";

/* localStorage key for persisting the user's selected cities */
const STORAGE_KEY = "timeworld_active_cities";

/*
   activeCities — array of city keys currently shown as cards.
   Loaded from localStorage on startup; saved on every add/remove.
   Example: ["tokyo", "london", "newyork"]
*/
let activeCities = loadFromStorage();


/* ─────────────────────────────────────────────
   DOM REFERENCES
   Grab the elements we need once at startup.
───────────────────────────────────────────────── */
const selectEl      = document.getElementById("city-select");
const addBtn        = document.getElementById("add-btn");
const cardsGrid     = document.getElementById("cards-grid");
const emptyState    = document.getElementById("empty-state");
const clocksHeading = document.getElementById("clocks-heading");
const addMessage    = document.getElementById("add-message");

/* Hero clock elements */
const heroTimeEl = document.getElementById("time-sg");
const heroDateEl = document.getElementById("date-sg");


/* ─────────────────────────────────────────────
   STORAGE HELPERS
───────────────────────────────────────────────── */

/**
 * Load the saved list of city keys from localStorage.
 * Returns an empty array if nothing has been saved yet.
 */
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    /* If localStorage is unavailable or data is corrupt, start fresh */
    return [];
  }
}

/**
 * Save the current activeCities array to localStorage.
 */
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(activeCities));
  } catch (e) {
    /* Silently fail if localStorage is blocked (e.g. private mode) */
  }
}


/* ─────────────────────────────────────────────
   TIME FORMATTING
───────────────────────────────────────────────── */

/**
 * getFormattedTime(timezone, use12h)
 *
 * Returns { mainTime, seconds, dateString } for the given timezone.
 *   mainTime  — "HH:MM" (or "hh:MM am") — shown large
 *   seconds   — "SS" — shown smaller and muted
 *   dateString — e.g. "Tue, 17 Mar 2026"
 *
 * Splitting HH:MM from :SS lets us style them differently in the UI:
 * the important part (hours + minutes) reads first and larger.
 *
 * @param {string}  timezone — IANA timezone, e.g. "Europe/London"
 * @param {boolean} use12h   — true for 12-hour (AM/PM), false for 24-hour
 */
function getFormattedTime(timezone, use12h) {
  const now = new Date();

  /* Full time string including seconds, e.g. "17:39:05" or "05:39:05 am" */
  const fullTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour:     "2-digit",
    minute:   "2-digit",
    second:   "2-digit",
    hour12:   use12h,
  }).format(now);

  /*
    Split into the main part (HH:MM or hh:MM am) and the seconds part.
    Strategy: the last two digits before any trailing AM/PM are always the seconds.
    We find the second colon and split there.

    Examples:
      "17:39:05"      → mainTime="17:39"    seconds="05"
      "05:39:05 am"   → mainTime="05:39 am" seconds="05"
  */
  const colonIndex = fullTime.lastIndexOf(":");
  const rawSeconds = fullTime.slice(colonIndex + 1, colonIndex + 3);   /* "05" */
  const afterSecs  = fullTime.slice(colonIndex + 3);                   /* " am" or "" */
  const mainTime   = fullTime.slice(0, colonIndex) + afterSecs;        /* "17:39" or "05:39 am" */

  const dateStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday:  "short",
    day:      "numeric",
    month:    "short",
    year:     "numeric",
  }).format(now);

  return { mainTime, seconds: rawSeconds, dateString: dateStr };
}


/* ─────────────────────────────────────────────
   BUILDING THE DROPDOWN
───────────────────────────────────────────────── */

/**
 * buildDropdown()
 *
 * Populates the <select> with all AVAILABLE_CITIES.
 * Cities that are already in activeCities are rendered
 * as disabled so the user can't add duplicates.
 * Singapore is always disabled (it's the hero clock).
 */
function buildDropdown() {
  selectEl.innerHTML = "";   /* Clear previous options */

  /* A placeholder prompt option */
  const placeholder = document.createElement("option");
  placeholder.value    = "";
  placeholder.textContent = "— Choose a city —";
  placeholder.disabled = true;
  placeholder.selected = true;
  selectEl.appendChild(placeholder);

  AVAILABLE_CITIES.forEach(function (city) {
    const opt = document.createElement("option");
    opt.value = city.key;
    opt.textContent = city.flag + "  " + city.label;

    /* Disable Singapore (hero) and already-added cities */
    const alreadyAdded = activeCities.includes(city.key);
    const isHero       = city.key === "singapore";
    if (alreadyAdded || isHero) {
      opt.disabled = true;
      opt.textContent += alreadyAdded ? " (added)" : " (featured)";
    }

    selectEl.appendChild(opt);
  });
}


/* ─────────────────────────────────────────────
   CARD CREATION
───────────────────────────────────────────────── */

/**
 * createCard(cityKey)
 *
 * Builds a complete clock card DOM element for the given city key.
 * Returns the <article> element — it is NOT appended here;
 * the caller decides where to insert it.
 *
 * @param {string} cityKey — matches a .key in AVAILABLE_CITIES
 */
function createCard(cityKey) {
  const city = AVAILABLE_CITIES.find(function (c) { return c.key === cityKey; });
  if (!city) return null;    /* Safeguard: unknown key */

  /* Outer article */
  const article = document.createElement("article");
  article.className = "clock-card";
  article.dataset.cityKey = city.key;    /* Store key for tick() and remove */
  article.setAttribute("aria-label", city.label + " time");

  /* Header row */
  article.innerHTML = `
    <div class="clock-card__header">
      <div class="clock-card__location">
        <span class="clock-card__flag" aria-hidden="true">${city.flag}</span>
        <div>
          <p class="clock-card__city">${city.label}</p>
          <p class="clock-card__tz">${city.utcLabel}</p>
        </div>
      </div>
      <!-- Remove button -->
      <button
        class="clock-card__remove"
        data-city-key="${city.key}"
        type="button"
        aria-label="Remove ${city.label} clock"
        title="Remove ${city.label}"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="2.2"
             stroke-linecap="round" stroke-linejoin="round"
             width="15" height="15" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6"  y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </div>

    <!-- Time and date — updated every second by tick() -->
    <p class="clock-card__time" data-time-key="${city.key}">--:--</p>
    <p class="clock-card__date" data-date-key="${city.key}">...</p>
  `;

  /* Attach remove listener to the button inside this card */
  const removeBtn = article.querySelector(".clock-card__remove");
  removeBtn.addEventListener("click", function () {
    removeCity(city.key);
  });

  return article;
}


/* ─────────────────────────────────────────────
   ADD / REMOVE LOGIC
───────────────────────────────────────────────── */

/**
 * addCity(cityKey)
 *
 * Validates the selection, adds the city to activeCities,
 * renders its card, saves to localStorage, and refreshes the dropdown.
 */
function addCity(cityKey) {
  /* Guard: nothing selected */
  if (!cityKey) {
    showMessage("Please select a city first.", "error");
    return;
  }

  /* Guard: duplicate */
  if (activeCities.includes(cityKey)) {
    showMessage("That city is already on your board.", "error");
    return;
  }

  /* Guard: unknown key */
  const city = AVAILABLE_CITIES.find(function (c) { return c.key === cityKey; });
  if (!city) {
    showMessage("City not found.", "error");
    return;
  }

  /* Add to state */
  activeCities.push(cityKey);
  saveToStorage();

  /* Create and insert the card */
  const card = createCard(cityKey);
  if (card) cardsGrid.appendChild(card);

  /* Update the UI */
  updateSectionVisibility();
  buildDropdown();
  resetSelect();
  showMessage(city.flag + " " + city.label + " added!", "success");
}

/**
 * removeCity(cityKey)
 *
 * Removes a city from activeCities and deletes its card from the DOM.
 */
function removeCity(cityKey) {
  /* Remove from state */
  activeCities = activeCities.filter(function (k) { return k !== cityKey; });
  saveToStorage();

  /* Remove from DOM */
  const card = cardsGrid.querySelector(`[data-city-key="${cityKey}"]`);
  if (card) {
    /* Small fade-out before removal for a polished feel */
    card.style.transition = "opacity 0.2s ease";
    card.style.opacity = "0";
    setTimeout(function () { card.remove(); }, 200);
  }

  /* Update the UI */
  updateSectionVisibility();
  buildDropdown();
  clearMessage();
}

/**
 * renderAllCards()
 *
 * Clears the grid and re-renders every card from activeCities.
 * Called once on page load to restore saved clocks.
 */
function renderAllCards() {
  cardsGrid.innerHTML = "";
  activeCities.forEach(function (key) {
    const card = createCard(key);
    if (card) cardsGrid.appendChild(card);
  });
}

/**
 * updateSectionVisibility()
 *
 * Shows or hides the empty state and the section heading
 * based on how many clocks are currently active.
 */
function updateSectionVisibility() {
  const hasClocks = activeCities.length > 0;
  emptyState.classList.toggle("hidden", hasClocks);
  clocksHeading.textContent = hasClocks
    ? "Your clocks (" + activeCities.length + ")"
    : "";
}


/* ─────────────────────────────────────────────
   MESSAGE HELPER
───────────────────────────────────────────────── */
let messageTimer = null;

/**
 * showMessage(text, type)
 * Displays a temporary message below the Add button.
 * type: "success" | "error"
 * Auto-clears after 3 seconds.
 */
function showMessage(text, type) {
  clearTimeout(messageTimer);
  addMessage.textContent  = text;
  addMessage.className    = "add-clock-panel__message " + type;
  messageTimer = setTimeout(clearMessage, 3000);
}

function clearMessage() {
  addMessage.textContent = "";
  addMessage.className   = "add-clock-panel__message";
}

/**
 * resetSelect()
 * Resets the dropdown back to the placeholder option.
 */
function resetSelect() {
  selectEl.selectedIndex = 0;
}


/* ─────────────────────────────────────────────
   LIVE CLOCK TICK
───────────────────────────────────────────────── */

/**
 * renderTime(element, mainTime, seconds)
 *
 * Writes the time into an element with seconds visually de-emphasised.
 * Output: "17:39<span class='seconds'>:05</span>"
 *
 * Using innerHTML here is safe — all values come from Intl, not user input.
 */
function renderTime(element, mainTime, seconds) {
  if (!element) return;
  element.innerHTML = mainTime + '<span class="seconds">:' + seconds + '</span>';
}

/**
 * tick()
 *
 * Updates ALL clocks on screen — the hero and every card.
 * Called every second by setInterval.
 */
function tick() {
  /* Hero clock (Singapore) */
  const hero = getFormattedTime(HERO_TIMEZONE, false);
  renderTime(heroTimeEl, hero.mainTime, hero.seconds);
  if (heroDateEl) heroDateEl.textContent = hero.dateString;

  /* Dynamic cards */
  activeCities.forEach(function (cityKey) {
    const city = AVAILABLE_CITIES.find(function (c) { return c.key === cityKey; });
    if (!city) return;

    const { mainTime, seconds, dateString } = getFormattedTime(city.timezone, city.use12h);

    const timeEl = cardsGrid.querySelector('[data-time-key="' + city.key + '"]');
    const dateEl = cardsGrid.querySelector('[data-date-key="' + city.key + '"]');

    renderTime(timeEl, mainTime, seconds);
    if (dateEl) dateEl.textContent = dateString;
  });
}


/* ─────────────────────────────────────────────
   EVENT LISTENERS
───────────────────────────────────────────────── */

/* Add button click */
addBtn.addEventListener("click", function () {
  addCity(selectEl.value);
});

/* Allow pressing Enter in the select to add a city */
selectEl.addEventListener("keydown", function (e) {
  if (e.key === "Enter") addCity(selectEl.value);
});


/* ─────────────────────────────────────────────
   INIT — runs once when the page loads
───────────────────────────────────────────────── */
(function init() {
  buildDropdown();         /* Fill the <select> dropdown */
  renderAllCards();        /* Restore saved clocks from localStorage */
  updateSectionVisibility();
  tick();                  /* Show correct time immediately (no 1s delay) */
  setInterval(tick, 1000); /* Then update every second */
}());
