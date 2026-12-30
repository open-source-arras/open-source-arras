import { global } from "./global.js";

const svFilterRegionDoc = document.getElementById("serverFilterRegion");
const svFilterModeDoc = document.getElementById("serverFilterMode");

let servers;

let serverMap = {};
let tbody;
let serversDocs;

let availableServers = [];
const serverFetchedAt = new WeakMap();
function formatUptime(milliseconds) {
    const chunks = [];

    const days = Math.floor(milliseconds / 86_400_000);
    if (days > 0) {
        chunks.push(`${days}d`);
    }

    const hours = Math.floor(milliseconds / 3_600_000) % 24;
    if (hours > 0) {
        chunks.push(`${hours}h`);
    }

    const minutes = Math.floor(milliseconds / 60_000) % 60;
    if (minutes > 0) {
        chunks.push(`${minutes}m`);
    }

    const seconds = Math.floor(milliseconds / 1_000) % 60;
    if (seconds > 0 || chunks.length === 0) {
        chunks.push(`${seconds}s`);
    }

    return chunks.join(" ");
}
const liveUptime = (server) => {
    if (typeof server.uptime !== "number") {
        return null;
    }
    let fetchedAt = serverFetchedAt.get(server);
    if (fetchedAt === undefined) {
        fetchedAt = Date.now();
        serverFetchedAt.set(server, fetchedAt);
    }
    return formatUptime(server.uptime + Date.now() - fetchedAt);
};

const serverTooltip = document.createElement("canvas");
serverTooltip.className = "serverTooltip";
document.body.appendChild(serverTooltip);
const tooltipCtx = serverTooltip.getContext("2d");
const resizeTooltip = () => {
    serverTooltip.width = window.innerWidth * window.devicePixelRatio;
    serverTooltip.height = window.innerHeight * window.devicePixelRatio;
    tooltipCtx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
};
resizeTooltip();
window.addEventListener("resize", resizeTooltip);

const tooltips = [];
const drawTooltips = () => {
    tooltipCtx.clearRect(0, 0, serverTooltip.width, serverTooltip.height);
    for (const cb of tooltips) {
        global.drawToolip(cb, tooltipCtx, 1);
    }
    requestAnimationFrame(drawTooltips);
};
requestAnimationFrame(drawTooltips);

global.loadServerSelector = (serverData, text) => {
    tooltips.length = 0;
    servers = serverData || [];
    const restoreFilters = initializeFilter();
    if (!servers.length) {
        loadEmptyServerSelector(text || "");
        return;
    }
    document.getElementById("startButton").disabled = false;
    serverMap = {};
    availableServers = [];
    let id = location.hash.slice(1);
    if (!servers.some((server) => server.id === id)) {
        id = localStorage.getItem("lastServer");
    }
    if (!servers.some((server) => server.id === id)) {
        id = servers[0].id;
    }
    const serverSelector = document.getElementById("serverSelector");
    tbody = document.createElement("tbody");
    serversDocs = document.createElement("center");
    serverSelector.innerHTML = "";
    serverSelector.appendChild(tbody);
    serversDocs.id = "serverList";
    tbody.appendChild(serversDocs);
    let myServer = {
        classList: {
            contains: () => true
        }
    };

    // Initial server load
    servers.forEach(async (server) => {
        if (typeof server.uptimeMs === "number" && !serverFetchedAt.has(server)) {
            serverFetchedAt.set(server, Date.now());
        }
        try {
            const tr = document.createElement("tr");
            const td1 = document.createElement("td");
            td1.textContent = `${server.region}`;
            const td2 = document.createElement("td");
            td2.classList.add("tdCenter");
            td2.textContent = server.private ? "Private" : `${server.gameMode}`;
            const td3 = document.createElement("td");
            td3.textContent = server.players + (server.maxPlayers < 1 ? "/∞" : server.private ? "/?" : td3.textContent = `/${server.maxPlayers}`);
            tr.appendChild(td1);
            tr.appendChild(td2);
            tr.appendChild(td3);
            const tooltip = {
                tooltipService: {
                    get text() {
                        const uptime = liveUptime(server);
                        return `${server.location} - #${server.id}${
                            uptime ? ` - open for ${uptime}` : ""}`;
                    },
                    x: 0, y: 0, targetAlpha: 0,
                    alpha: global.Smoothbar(0, 2, 3, 0.06, 0.025, true)
                }
            };
            tooltips.push(tooltip);
            const service = tooltip.tooltipService;
            tr.addEventListener("mouseenter", () => {
                const rect = tr.getBoundingClientRect();
                service.x = rect.left;
                service.y = rect.bottom + 10;
                service.targetAlpha = 1;
            });
            tr.addEventListener("mouseleave", () => service.targetAlpha = 0);
            server.featured && tr.classList.add("featured");
            if (server.hidden && localStorage.getItem("optListAllServersChecked") !== "true") {
                tr.style.display = "none";
            }
            tr.onclick = () => {
                if (myServer.classList.contains("selected")) {
                    myServer.classList.remove("selected");
                }
                myServer = tr;
                location.hash = `#${server.id}`;
                global.locationHash = location.hash;
                localStorage.setItem("lastServer", server.id);
                tr.classList.add("selected"), (global.serverAdd = server.ip);
                if (server.ip == "localhost") {
                    global.serverAdd = `${global.serverAdd}:${server.port}`;
                }
            };
            serversDocs.appendChild(tr);
            serverMap[server.id] = tr;
            global.serverMap[server.ip] = tr;
            if (id === server.id) {
                myServer = tr;
            }
            availableServers.push({ element: tr, region: server.region, gameMode: server.gameMode, id: server.id });
        } catch (e) {
            console.log(e);
        }
        if (myServer.onclick) {
            myServer.onclick();
        }
    });
    for (const restoreFilter of restoreFilters) {
        restoreFilter();
    }
    window.addEventListener("hashchange", () => {
        const id = location.hash.slice(1);
        if (!serverMap[id]) {
            return;
        }
        serverMap[id].onclick();
    });
};

const loadEmptyServerSelector = (text) => {
    const serverSelector = document.getElementById("serverSelector");
    const tbody = document.createElement("tbody");
    serverSelector.innerHTML = "";
    serverSelector.appendChild(tbody);
    const tr = document.createElement("tr");
    const td1 = document.createElement("td");
    td1.textContent = "";
    const td2 = document.createElement("td");
    td2.className = "tdCenter";
    td2.textContent = `${text}`;
    const td3 = document.createElement("td");
    td3.textContent = "";
    tr.appendChild(td1);
    tr.appendChild(td2);
    tr.appendChild(td3);
    tbody.appendChild(tr);
    document.getElementById("startButton").disabled = true;
};

const initializeFilter = () => {
    svFilterRegionDoc.innerHTML = "";
    svFilterModeDoc.innerHTML = "";
    global.filters = {
        regions: {
            all: [],
            usa: [],
            europe: [],
            asia: []
        },
        gamemodes: {
            all: [],
            normal: [],
            armsRace: [],
            growth: [],
            other: [],
            sandbox: []
        }
    };

    for (const s of servers) {

        // Regions
        global.filters.regions.all.push(s);
        if (s.region.toLowerCase() === "europe") {
            global.filters.regions.europe.push(s);
        } else if (s.region.toLowerCase() === "asia" || s.region.toLowerCase() === "oceania") {
            global.filters.regions.asia.push(s);
        } else {
            global.filters.regions.usa.push(s);
        } // Local goes here too, arras lumps the default Local region localhost:5000 "server" entry with USA

        // Gamemodes
        const normalModes = [
            ["FFA",       "loose"],
            ["Duos",      "loose"],
            ["Trios",     "loose"],
            ["Squads",    "loose"],
            ["Wars",      "loose"],
            ["TDM",       "loose"],
            ["Maze",      "exact"],
            ["Forge",     "exact"],
            ["Nexus",     "exact"],
            ["Labyrinth", "exact"]
        ];

        if (s.gameMode.includes("Sandbox")) {
            global.filters.gamemodes.sandbox.push(s);
        } else {
            global.filters.gamemodes.all.push(s);
            if (s.gameMode.toLowerCase().includes("growth")) {
                global.filters.gamemodes.growth.push(s);
            } else if (s.gameMode.includes("Arms Race")) {
                global.filters.gamemodes.armsRace.push(s);
            } else {
                for (const mode of normalModes) {
                    if (mode[1] == "exact" && s.gameMode === mode[0] || mode[1] == "loose" && s.gameMode.includes(mode[0])) {
                        global.filters.gamemodes.normal.push(s);
                    }
                }
            }
        };
        if (
            !global.filters.gamemodes.normal.includes(s) &&
            !global.filters.gamemodes.growth.includes(s) &&
            !global.filters.gamemodes.armsRace.includes(s) &&
            !global.filters.gamemodes.sandbox.includes(s)
        ) {
            global.filters.gamemodes.other.push(s);
        }
    };
    const l = [];
    const restoreFilters = [];
    const createFilter = (type, data, storageKey) => {
        const r = l.length;
        l.push(data[0].filter);
        const e = document.getElementsByClassName("serverSelector");
        global.fixedServerSelectorHeight = global.mobile ? "85px" : "132px";
        if (!global.uncappedMenu) {
            e[0].style.height = global.fixedServerSelectorHeight;
        }
        let v = null;
        const spans = [];
        for (const { name: textContent, filter: y } of data) {
            const Q = document.createElement("span");
            spans.push(Q);
            null == v && ((v = Q), v.classList.add("active"));
            Q.textContent = textContent;
            type.appendChild(Q);
            type.style.display = "";
            Q.addEventListener("click", () => {
                Q !== v &&
                (v.classList.remove("active"),
                (v = Q),
                v.classList.add("active"));
                l[r] = y;
                let X = true;
                for (const C of availableServers) {
                    let F = true;
                    for (const N of l) {
                        F = F && N(C);
                    }
                    C.element.style.display = F ? "" : "none";
                    X = X && !F;
                }
                if (storageKey) {
                    localStorage.setItem(storageKey, textContent);
                }
            });
        }
        const saved = storageKey ? data.findIndex((option) => option.name === localStorage.getItem(storageKey)) : -1;
        restoreFilters.push(() => spans[saved >= 0 ? saved : 0].click());
    };
    const checkRegionFilter = (server, array) => {
        return array.some((data) => data.region === server.region);
    };
    const checkGamemodeFilter = (server, array) => {
        return array.some((data) => data.gameMode === server.gameMode);
    };
    createFilter(svFilterRegionDoc, [
        { name: "All", filter: (h) => checkRegionFilter(h, global.filters.regions.all) },
        { name: "USA", filter: (h) => checkRegionFilter(h, global.filters.regions.usa) },
        { name: "Europe", filter: (h) => checkRegionFilter(h, global.filters.regions.europe) },
        { name: "Asia", filter: (h) => checkRegionFilter(h, global.filters.regions.asia) }
    ], "serverFilterRegion");
    createFilter(svFilterModeDoc, [
        { name: "All", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.all) },
        { name: "Normal", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.normal) },
        { name: "Arms Race", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.armsRace) },
        { name: "Growth", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.growth) },
        { name: "Other", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.other) },
        { name: "Sandbox", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.sandbox) }
    ], "serverFilterMode");
    return restoreFilters;
};
