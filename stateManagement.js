const STORAGE_KEY = "starwars-mini-battles-state";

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
        state = {...state, ...JSON.parse(saved)};
    } catch (error) {
        console.error("Could not load saved state", error);
    }
}

function refreshState() {
    state = structuredClone(NEW_STATE_TEMPLATE);
    saveState();
}