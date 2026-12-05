/*global DataTable*/
// Permission panel client. Same origin as the panel api, loopback only,
// plus the panel key from .env, kept for the tab lifetime.
const errorBox = document.getElementById("error");
let panelKey = sessionStorage.getItem("panelKey");

function showLogin(message) {
    document.getElementById("login").style.display = "block";
    document.getElementById("panelMain").style.display = "none";
    if (message) {
        showError(message);
    }
}

function hideLogin() {
    document.getElementById("login").style.display = "none";
    document.getElementById("panelMain").style.display = "block";
}

function forgetKey() {
    panelKey = null;
    sessionStorage.removeItem("panelKey");
    showLogin();
}

const FLAG_GROUPS = [
    ["list.players", "perms.restore", "perms.reinstate"],
    ["action.reset", "action.kill", "action.broadcast", "action.kick", "action.ban", "action.restart"],
    ["*"]
];
let extraFlags = [];

function showError(message) {
    errorBox.textContent = message;
}

async function api(method, route, body = null) {
    const headers = body ? { "Content-Type": "application/json" } : {};
    if (panelKey) {
        headers.Authorization = `Bearer ${panelKey}`;
    }
    const response = await fetch(route, {
        method,
        headers,
        body: body ? JSON.stringify(body) : null
    });
    if (response.status === 401) {
        const hadKey = Boolean(panelKey);
        forgetKey();
        throw Object.assign(new Error(hadKey ? "wrong panel key, try again" : "panel key required"), { status: 401 });
    }
    let json;
    try {
        json = await response.json();
    } catch {
        throw Object.assign(new Error("control server is stale, restart it"), { status: response.status });
    }
    if (!response.ok || !json.ok) {
        throw Object.assign(new Error((json && (json.detail || json.error)) || (`HTTP ${response.status}`)), { status: response.status });
    }
    return json;
}

function time(ts) {
    return new Date(ts).toLocaleString();
}

function shortHash(hash) {
    return `${hash.slice(0, 12)}…`;
}

function flagLabel(flag) {
    if (flag === "*") {
        return "*";
    }
    if (flag.startsWith("action.")) {
        return flag.slice("action.".length);
    }
    if (flag.startsWith("perms.")) {
        return flag.slice("perms.".length);
    }
    if (flag === "list.players") {
        return "player list";
    }
    return flag;
}

function buildFlagEditor() {
    const editor = document.getElementById("flagEditor");
    editor.innerHTML = "<legend>Flags</legend>";
    for (const group of FLAG_GROUPS) {
        const box = document.createElement("div");
        box.className = "flagGroup";
        for (const flag of group) {
            const label = document.createElement("label");
            if (flag === "*") {
                label.className = "danger";
            }
            const check = document.createElement("input");
            check.type = "checkbox";
            check.value = flag;
            label.appendChild(check);
            label.appendChild(document.createTextNode(flagLabel(flag)));
            box.appendChild(label);
        }
        editor.appendChild(box);
    }
    const extra = document.createElement("div");
    extra.id = "extraFlags";
    extra.className = "flagGroup";
    editor.appendChild(extra);
    renderExtraFlags();
}

function renderExtraFlags() {
    const extra = document.getElementById("extraFlags");
    extra.innerHTML = "";
    for (const flag of extraFlags) {
        const pill = document.createElement("span");
        pill.className = "pill";
        pill.textContent = flagLabel(flag);
        extra.appendChild(pill);
    }
}

function collectFlags() {
    const flags = [...document.querySelectorAll("#flagEditor input[type=checkbox]:checked")].map((box) => box.value);
    return [...new Set([...flags, ...extraFlags])];
}

function fillFlags(flags) {
    const wanted = new Set(flags || []);
    for (const box of document.querySelectorAll("#flagEditor input[type=checkbox]")) {
        box.checked = wanted.has(box.value);
    }
    extraFlags = (flags || []).filter((flag) => ![...document.querySelectorAll("#flagEditor input[type=checkbox]")].some((box) => box.value === flag));
    renderExtraFlags();
}

function esc(text) {
    return text.toString().replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
    }[char]));
}

let usersTable = null;
let lastUsers = [];

async function loadUsers() {
    const { users } = await api("GET", "/panel/users");
    lastUsers = users;
    const rows = users.map((user) => {
        const flags = user.flags || [];
        return {
            discordId: user.discordId,
            type: user.type,
            flags,
            flagsText: [...flags, ...flags.map(flagLabel)].join(" "),
            state: user.revoked ? "revoked" : "active"
        };
    });
    if (!usersTable) {
        usersTable = new DataTable("#users", {
            data: rows,
            pageLength: 15,
            createdRow(row, data) {
                if (data.state === "revoked") {
                    row.classList.add("revoked");
                }
            },
            columns: [
                { data: "discordId", title: "Discord id" },
                { data: "type", title: "Type" },
                {
                    data: "flagsText",
                    title: "Flags",
                    render(data, type, row) {
                        if (type !== "display") {
                            return data;
                        }
                        if (row.flags.length === 0) {
                            return "-";
                        }
                        return row.flags.map((flag) => `<span class="pill">${esc(flagLabel(flag))}</span>`).join("");
                    }
                },
                { data: "state", title: "State" },
                {
                    data: "discordId",
                    title: "Actions",
                    orderable: false,
                    searchable: false,
                    render(data, type) {
                        if (type !== "display") {
                            return "";
                        }
                        return `<button data-command="edit" data-id="${esc(data)}">Edit</button>` +
                            `<button data-command="code" data-id="${esc(data)}" title="Mint a 3 minute $auth code">Code</button>`;
                    }
                }
            ]
        });
        return;
    }
    usersTable.clear();
    usersTable.rows.add(rows);
    usersTable.draw();
}

document.querySelector("#users tbody").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-command]");
    if (!button) {
        return;
    }
    const user = lastUsers.find((u) => u.discordId === button.dataset.id);
    if (!user) {
        return;
    }
    if (button.dataset.command === "edit") {
        const form = document.getElementById("userForm");
        form.discordId.value = user.discordId;
        form.type.value = user.type;
        form.allowEditor.checked = Boolean(user.allowEditor);
        fillFlags(user.flags);
        form.discordId.focus();
        return;
    }
    try {
        const minted = await api("POST", "/panel/auth/code", { discordId: user.discordId });
        showError("");
        document.getElementById("codeOut").textContent = `Code ${minted.code} for ${user.discordId}, single use, expires in 3 minutes. Type $auth ${minted.code} in game chat.`;
    } catch (err) {
        showError(err.message);
    }
});

async function loadSecrets() {
    const { secrets } = await api("GET", "/panel/secrets");
    const body = document.querySelector("#secrets tbody");
    body.innerHTML = "";
    for (const secret of secrets) {
        const row = document.createElement("tr");
        const cells = [shortHash(secret.hash), secret.discordId, time(secret.createdAt), secret.lastUsedAt ? time(secret.lastUsedAt) : "never"];
        for (const text of cells) {
            const cell = document.createElement("td");
            cell.textContent = text;
            row.appendChild(cell);
        }
        const actions = document.createElement("td");
        const button = document.createElement("button");
        button.textContent = "Revoke";
        button.addEventListener("click", async () => {
            try {
                await api("POST", "/panel/auth/revoke", { hash: secret.hash });
                showError("");
                await loadSecrets();
            } catch (err) {
                showError(err.message);
            }
        });
        actions.appendChild(button);
        row.appendChild(actions);
        body.appendChild(row);
    }
}

async function loadTypes() {
    const { types } = await api("GET", "/panel/types");
    const body = document.querySelector("#types tbody");
    body.innerHTML = "";
    for (const type of types) {
        const row = document.createElement("tr");
        for (const text of [type.name, type.rank]) {
            const cell = document.createElement("td");
            cell.textContent = text;
            row.appendChild(cell);
        }
        body.appendChild(row);
    }
    const select = document.getElementById("userForm").type;
    const current = select.value;
    select.innerHTML = "";
    for (const type of types) {
        const option = document.createElement("option");
        option.value = type.id;
        option.textContent = `${type.name} (${type.rank})`;
        select.appendChild(option);
    }
    if ([...select.options].some((option) => option.value === current)) {
        select.value = current;
    }
}

async function refresh() {
    await loadUsers();
    await loadTypes();
    await loadSecrets();
}

document.getElementById("userForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    try {
        await api("POST", "/panel/users", {
            discordId: form.discordId.value.trim(),
            type: form.type.value,
            allowEditor: form.allowEditor.checked,
            flags: collectFlags()
        });
        showError("");
        form.reset();
        await refresh();
    } catch (err) {
        showError(err.message);
    }
});

document.getElementById("mintForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.target;
    try {
        const minted = await api("POST", "/panel/auth/code", { discordId: form.mintId.value.trim() });
        showError("");
        document.getElementById("codeOut").textContent = `Code ${minted.code} for ${form.mintId.value.trim()}, single use, expires in 3 minutes. Type $auth ${minted.code} in game chat.`;
    } catch (err) {
        showError(err.message);
    }
});

async function main() {
    buildFlagEditor();
    document.getElementById("loginForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        panelKey = event.target.key.value;
        sessionStorage.setItem("panelKey", panelKey);
        event.target.key.value = "";
        showError("");
        hideLogin();
        try {
            await refresh();
            document.getElementById("status").textContent = "Connected.";
        } catch (err) {
            showError(err.message);
        }
    });
    document.getElementById("logout").addEventListener("click", () => {
        forgetKey();
        document.getElementById("status").textContent = "Logged out.";
    });
    // Silent first: open instances just work, gated ones bounce to login.
    try {
        await refresh();
        hideLogin();
        document.getElementById("status").textContent = "Connected.";
    } catch (err) {
        document.getElementById("status").textContent = "Unreachable.";
        if (err.status === 401) {
            showLogin(err.message);
        } else {
            showError(err.message);
        }
    }
}

main().catch((err) => {
    document.getElementById("status").textContent = "Unreachable.";
    showError(err.message);
});
