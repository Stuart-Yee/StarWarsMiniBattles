const STORAGE_KEY = "starwars-mini-battles-state";
const SAVE_VERSION = 1;
const DEFAULT_FILE_NAME = "swmb-game-data.json";

const NEW_STATE_TEMPLATE = {
    "phase": "setup",
    "nextForceId": 1,
    "nextUnitId": 1,
    "forces": []
};

let state = structuredClone(NEW_STATE_TEMPLATE);

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    try {
        const loaded = {...state, ...JSON.parse(saved)};
        moveSquadNames(loaded.forces);
        state = loaded;
    } catch (error) {
        console.error("Could not load saved state", error);
    }
}

// Older saves kept a squad's name in its stats. It now belongs to the unit.
function moveSquadNames(forces) {
    forces.forEach(force => force.units.forEach(unit => {
        const { stats } = unit.recordSheet;
        unit.name ??= stats.squadName;
        delete stats.squadName;
    }));
}

function refreshState() {
    state = structuredClone(NEW_STATE_TEMPLATE);
    saveState();
}

function exportState() {
    return JSON.stringify({app: STORAGE_KEY, version: SAVE_VERSION, state}, null, 2);
}