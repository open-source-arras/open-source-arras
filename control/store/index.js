// SQLite in the data dir. One driver, one file, shared by standalone and
// embedded control.
function openStore(options = {}) {
    return require("./sqlite.js").openSqlite(options.filename || ":memory:");
}

module.exports = { openStore };
