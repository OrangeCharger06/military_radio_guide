const $ = (id) => document.getElementById(id);

const FIELDS = [
  ["overview", "Overview"],
  ["problem", "Problem"],
  ["cause", "Cause"],
  ["fix", "Fix"],
  ["source", "Source"],
];

let db;
let guides = [];
let currentUserId = null;

function showMessage(text) {
  $("message").textContent = text;
}

// Everything from the database goes through textContent, so it is always
// shown as plain text and never run as HTML.
function addText(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
}

function renderGuides() {
  const words = $("search").value.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = guides.filter((guide) => {
    const text = [guide.radio_name, ...FIELDS.map(([key]) => guide[key])]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  const cards = matches.map((guide) => {
    const card = document.createElement("article");
    card.className = "guide";
    addText(card, "h2", guide.radio_name);
    const list = document.createElement("dl");
    for (const [key, label] of FIELDS) {
      if (!guide[key]) continue;
      addText(list, "dt", label);
      addText(list, "dd", guide[key]);
    }
    card.append(list);
    return card;
  });

  $("guides").replaceChildren(...cards);
  $("count").textContent = guides.length
    ? `Showing ${matches.length} of ${guides.length} guides`
    : "No guides have been added yet.";
}

async function loadGuides(userId) {
  $("count").textContent = "Loading guides…";
  const { data, error } = await db
    .from("radio_guides")
    .select("id, radio_name, overview, problem, cause, fix, source")
    .order("radio_name")
    .order("id");

  if (currentUserId !== userId) return; // logged out while loading
  if (error) {
    $("count").textContent = "";
    showMessage(`Could not load the guides: ${error.message}`);
    return;
  }
  guides = data;
  renderGuides();
}

function showSession(session) {
  const userId = session?.user.id ?? null;
  $("auth-view").hidden = Boolean(userId);
  $("guide-view").hidden = !userId;
  $("logout").hidden = !userId;

  // Supabase repeats this event (for example on tab focus); reload only
  // when the user actually changes.
  if (userId === currentUserId) return;
  currentUserId = userId;
  guides = [];
  $("guides").replaceChildren();
  $("count").textContent = "";
  $("search").value = "";
  showMessage("");
  // setTimeout: Supabase calls must not run inside its auth callback.
  if (userId) setTimeout(() => loadGuides(userId), 0);
}

function handleForm(formId, action) {
  const form = $(formId);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const { email, password } = Object.fromEntries(new FormData(form));
    button.disabled = true;
    showMessage("");
    try {
      const { data, error } = await action({ email, password });
      if (error) {
        showMessage(error.message);
      } else {
        form.reset();
        if (!data.session) {
          showMessage("Account created, but email confirmation is still on in Supabase.");
        }
      }
    } catch {
      showMessage("Something went wrong. Please try again.");
    } finally {
      button.disabled = false;
    }
  });
}

function start() {
  if (!window.supabase) {
    showMessage("The login library could not be loaded. Check your connection and reload.");
    return;
  }
  if (!SUPABASE_URL.startsWith("http") || SUPABASE_PUBLISHABLE_KEY.startsWith("PASTE")) {
    $("auth-view").hidden = false;
    document.querySelectorAll("form button").forEach((b) => (b.disabled = true));
    showMessage("Setup needed: add the Supabase project URL and publishable key to config.js.");
    return;
  }

  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  handleForm("login-form", (details) => db.auth.signInWithPassword(details));
  handleForm("signup-form", (details) => db.auth.signUp(details));
  $("search").addEventListener("input", renderGuides);
  $("logout").addEventListener("click", async () => {
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) showMessage(`Could not log out: ${error.message}`);
  });
  db.auth.onAuthStateChange((_event, session) => showSession(session));
}

start();
