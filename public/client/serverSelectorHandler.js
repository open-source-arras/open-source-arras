import { global } from "./global.js";
import { mainMenu } from "./mainMenu.js";

let servers;
let serverMap = {},
currentRows = [],
currentFilters = [],
selectedId = null;

const serverFetchedAt = new WeakMap();
const formatUptime = (ms) => {
    let seconds = Math.max(0, Math.floor(ms / 1000));
    let d = Math.floor(seconds / 86400),
    h = Math.floor((seconds % 86400) / 3600),
    m = Math.floor((seconds % 3600) / 60),
    s = seconds % 60;
    return [d > 0 && `${d}d`, (h > 0 || d > 0) && `${h}h`, (m > 0 || h > 0 || d > 0) && `${m}m`, `${s}s`].filter(Boolean).join(" ");
};
const liveUptime = (server) => {
    if (typeof server.uptimeMs !== "number") return server.uptime;
    let fetchedAt = serverFetchedAt.get(server);
    if (fetchedAt === undefined) {
        fetchedAt = Date.now();
        serverFetchedAt.set(server, fetchedAt);
    }
    return formatUptime(server.uptimeMs + Date.now() - fetchedAt);
};

const updateVisibility = () => {
    let showHidden = localStorage.getItem("optListAllServersChecked") === "true";
    for (let row of currentRows) {
        row.selected = row.server.id === selectedId;
        row.visible = !(row.server.hidden && !showHidden);
        for (let group of currentFilters) {
            row.visible = row.visible && group.options[group.activeIndex].filter(row.server);
        }
    }
};

let selectServer = (server) => {
    selectedId = server.id;
    updateVisibility();
    location.hash = "#" + server.id;
    global.locationHash = location.hash;
    localStorage.setItem("lastServer", server.id);
    global.serverAdd = server.ip;
    if (server.ip == "localhost") global.serverAdd = global.serverAdd + ":" + server.port;
};

global.loadServerSelector = (serverData, text) => {
    servers = serverData || [];
    currentRows = [];
    selectedId = null;
    serverMap = {};
    global.serverMap = {};
    initializeFilter();
    if (!servers.length) {
        loadEmptyServerSelector(text || "");
        return;
    }
    let id = location.hash.slice(1);
    if (!servers.some(server => server.id === id)) id = localStorage.getItem("lastServer");
    if (!servers.some(server => server.id === id)) id = servers[0].id;

    servers.forEach(server => {
        if (typeof server.uptimeMs === "number" && !serverFetchedAt.has(server)) {
            serverFetchedAt.set(server, Date.now());
        }
        let row = {
            server,
            regionText: `${server.region}`,
            modeText: server.private ? "Private" : `${server.gameMode}`,
            playersText: server.players + (server.maxPlayers < 1 ? "/∞" : server.private ? "/?" : `/${server.maxPlayers}`),
            featured: !!server.featured,
            visible: true,
            selected: false,
            tooltip: () => {
                let uptime = liveUptime(server);
                return `${server.location} - #${server.id}`
                    + (uptime ? ` - open for ${uptime}` : "");
            },
            onclick: () => selectServer(server)
        };
        serverMap[server.id] = row;
        global.serverMap[server.ip] = row;
        currentRows.push(row);
    });

    mainMenu.setServerState({
        filters: currentFilters,
        rows: currentRows,
        emptyText: "",
        startEnabled: true
    });
    selectServer(servers.find(server => server.id === id) || servers[0]);
};

let loadEmptyServerSelector = (text) => {
    mainMenu.setServerState({
        filters: currentFilters,
        rows: [],
        emptyText: text,
        startEnabled: false
    });
};

let initializeFilter = () => {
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

    for (let s of servers) {

        // Regions
        global.filters.regions.all.push(s);
        if (s.region.toLowerCase() === "europe") {
            global.filters.regions.europe.push(s);
        } else if (s.region.toLowerCase() === "asia" || s.region.toLowerCase() === "oceania") {
            global.filters.regions.asia.push(s);
        } else global.filters.regions.usa.push(s); // Local goes here too, arras lumps the default Local region localhost:5000 "server" entry with USA

        // Gamemodes
        let normalModes = [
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
            } else for (let mode of normalModes) {
                if (mode[1] == "exact" && s.gameMode === mode[0] || mode[1] == "loose" && s.gameMode.includes(mode[0])) {
                    global.filters.gamemodes.normal.push(s);
                }
            }
        };
        if (
            !global.filters.gamemodes.normal.includes(s) &&
            !global.filters.gamemodes.growth.includes(s) &&
            !global.filters.gamemodes.armsRace.includes(s) &&
            !global.filters.gamemodes.sandbox.includes(s)
        ) global.filters.gamemodes.other.push(s);
    };

    let checkRegionFilter = (server, array) => {
        return array.some(data => data.region === server.region);
    };
    let checkGamemodeFilter = (server, array) => {
        return array.some(data => data.gameMode === server.gameMode);
    };
    let createFilter = (data, storageKey) => {
        let saved = data.findIndex(option => option.name === localStorage.getItem(storageKey));
        let activeIndex = saved >= 0 ? saved : 0;
        let group = {
            activeIndex,
            options: data.map((option, index) => ({
                name: option.name,
                filter: option.filter,
                active: index === activeIndex
            })),
            onSelect: (index) => {
                if (index === group.activeIndex) return;
                group.activeIndex = index;
                for (let i = 0; i < group.options.length; i++) group.options[i].active = i === index;
                localStorage.setItem(storageKey, group.options[index].name);
                updateVisibility();
            }
        };
        currentFilters.push(group);
    };
    currentFilters = [];
    global.fixedServerSelectorHeight = global.mobile ? "85px" : "132px";
    createFilter([
        { name: "All", filter: (h) => checkRegionFilter(h, global.filters.regions.all) },
        { name: "USA", filter: (h) => checkRegionFilter(h, global.filters.regions.usa) },
        { name: "Europe", filter: (h) => checkRegionFilter(h, global.filters.regions.europe) },
        { name: "Asia", filter: (h) => checkRegionFilter(h, global.filters.regions.asia) }
    ], "serverFilterRegion");
    createFilter([
        { name: "All", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.all) },
        { name: "Normal", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.normal) },
        { name: "Arms Race", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.armsRace) },
        { name: "Growth", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.growth) },
        { name: "Other", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.other) },
        { name: "Sandbox", filter: (h) => checkGamemodeFilter(h, global.filters.gamemodes.sandbox) }
    ], "serverFilterMode");
};

window.addEventListener("hashchange", () => {
    let id = location.hash.slice(1);
    if (!serverMap[id]) return;
    serverMap[id].onclick();
});
