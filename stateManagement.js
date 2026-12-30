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

function parseImport(importData) {
    const BAD_JSON_ERR = "Selected file is not a valid JSON";
    const UNSUPPORTED_ERR = "Unsupported file, are you sure this is the right file?";
    const INCORRECT_VERSION_ERR = "Unsupported file version";
    const NO_GAME_DATA = "Game data not found in file";
    let errorObj = null;
    let parsedData;
    try {
        parsedData = JSON.parse(importData);
    } catch (error) {
        errorObj = {printError: BAD_JSON_ERR, sysError: error};
        console.error(errorObj.printError, errorObj.sysError);
        alert(errorObj.printError);
        return;
    } 
    if (!parsedData?.version) {
        errorObj = {printError: UNSUPPORTED_ERR, sysError: "No version property."};
    } else if (parsedData.version !== SAVE_VERSION) {
        errorObj = {
            printError: INCORRECT_VERSION_ERR, 
            sysError: `File version: ${parsedData.version}; this release only supports ${SAVE_VERSION}`
        };
    } else if (!parsedData?.app) {
        errorObj = {printError: UNSUPPORTED_ERR, sysError: "No app property."};
    } else if (parsedData?.app !== STORAGE_KEY) {
        errorObj = {
            printError: UNSUPPORTED_ERR, 
            sysError: `File app: ${parsedData.app}, not supported in this app`
        };
    } else if (!parsedData?.state){
        errorObj = {printError: NO_GAME_DATA, sysError: "Missing state property"};
    } else if (!parsedData.state.forces || !Array.isArray(parsedData.state.forces)){
        errorObj = {printError: NO_GAME_DATA, sysError: "Missing forces data or forces is not an array."}
    }
    if (errorObj) {
        console.error(errorObj.printError, errorObj.sysError);
        alert(errorObj.printError);
        return;
    }
    const importedData = {...structuredClone(NEW_STATE_TEMPLATE), ...parsedData.state};
    moveSquadNames(importedData.forces);
    return importedData;
}

function replaceState(newState) {
    state = newState;
}