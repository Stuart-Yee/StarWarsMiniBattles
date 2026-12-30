const addForceContainer = document.getElementById("add-force");
const addForceForm = document.getElementById("add-force-form");
const forceNameInput = document.getElementById("forceName");

addForceForm.addEventListener("submit", event => {
    event.preventDefault();
    const forceName = forceNameInput.value.trim();
    if (!forceName) {
        forceNameInput.value = "";
        forceNameInput.reportValidity();
        return;
    }
    const force = createForce(forceName);
    state.forces.push(force);
    saveState();
    renderForces();
    addForceForm.reset();
    addForceContainer.hidden = true;
});

function startOver() {
    if (confirm("This will erase all of your forces, their units, and game history. Delete?")) {
        closeSquadForm();
        refreshState();
        renderPhase();
        renderForces();
    }
}

function showAddForceForm() {
    addForceContainer.hidden = false;
    forceNameInput.focus();
}

function createForce(name) {
    return {
        "id": state.nextForceId++,
        "name": name,
        "affiliation": "",
        "units": []
    };
}

function createForceElement(f) {
    const unitCosts = f.units.map(u => calculateUnitCost(u));
    const totalSGPCost = unitCosts.reduce((acc, cur) => acc + cur, 0);
    const template = document.getElementById("forceTemplate");
    const forceElement = template.content.querySelector(".forceElement").cloneNode(true);
    forceElement.id = `force-${f.id}`;
    forceElement.dataset.forceId = f.id;
    forceElement.querySelector(".forceName").textContent = f.name;
    forceElement.querySelector(".forceTotalSGPCost").textContent = `Total SGP: ${totalSGPCost}`;
    forceElement.querySelector(".addUnit").hidden = state.phase !== "setup";
    forceElement.querySelector(".unitsArray").replaceChildren(...f.units.map((u, i) => { return createUnitElement(u, unitCosts[i]) }));
    return forceElement;
}

function createUnitElement(unit, cost) {
    const unitType = unit.type.charAt(0).toUpperCase() + unit.type.slice(1);
    const unitElement = cloneTemplate("unitTemplate");
    unitElement.id = `unit-${unit.id}`;
    unitElement.dataset.unitId = unit.id;
    unitElement.querySelector(".unitName").textContent = unit.name;
    unitElement.querySelector(".unitType").textContent = unitType;
    unitElement.querySelector(".unitCost").textContent = `SGP Cost: ${cost}`;
    unitElement.querySelector(".editUnit").hidden = state.phase !== "setup";
    unitElement.querySelector(".deleteUnit").hidden = state.phase !== "setup";
    unitElement.querySelector(".duplicateUnit").hidden = state.phase !== "setup";
    const details = unitElement.querySelector(".unitDetails");
    if (unit.type === "squad") {
        details.append(createSquadElement(unit.recordSheet.stats));
    }
    return unitElement;
}

function formatEquipment(itemArr) {
    const itemQuantityMap = {};
    itemArr.forEach(item => {
        itemQuantityMap[item] = (itemQuantityMap[item] ?? 0) + 1;
    })
    return Object.keys(itemQuantityMap).map(item=>{
        const {name} = WEAPONS[item];
        const quantity = itemQuantityMap[item];
        return quantity === 1 ? name : `${quantity} x ${name}`;
    }).join(", ");
}

function createSquadElement(stats) {
    const squadElement = cloneTemplate("squadTemplate");
    const setText = (selector, text) => squadElement.querySelector(selector).textContent = text;

    const raisedSkills = Object.keys({...stats.skillRaises, ...stats.specializations})
        .map(id => `${getSkillFromSpecialization(stats, id).name} ${formatSkillScore(stats, id)}`);
    const specialists = stats.specialists.map(({ skill, raise, equipment }) => {
        const score = formatSkillScore(stats, skill, raise);
        const carrying = equipment.length ? ` with ${formatEquipment(equipment)}` : "";
        return `${getSkillFromSpecialization(stats, skill).name} ${score}${carrying}`;
    });
    const { walk, run } = calculateWalkRun(stats);
    setText(".numberInSquad", stats.numberInSquad);
    setText(".troopQuality", TROOP_QUALITIES[stats.troopQuality].name);
    setText(".troopType", stats.troopType);
    setText(".move", stats.move);
    setText(".attributeScores", ATTRIBUTES.map(attr => `${attr} ${formatAttributeScore(stats, attr)}`).join("  "));
    setText(".raisedSkills", raisedSkills.join(", ") || "none raised");
    setText(".walkRate", walk);
    setText(".runRate", run);
    setText(".weapons", formatEquipment(stats.weaponsEquipment) || "none");
    setText(".armor", stats.armor ? `${ARMOR[stats.armor].name} (${describeArmorEffect(stats.armor)})` : "none");
    setText(".commanderScore", formatSkillScore(stats, "command", stats.commander.commandRaise));
    setText(".specialistSummary", specialists.join("; ") || "none");
    return squadElement;
}

function renderForces() {
    const forceElements = state.forces.map(createForceElement);
    document.getElementById("forces").replaceChildren(...forceElements);

}

async function downloadState() {
    if (!window.showSaveFilePicker) {
        // Download with link
        const blob = new Blob([exportState()], { type: "application/json" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = DEFAULT_FILE_NAME;
        link.click();
        URL.revokeObjectURL(link.href);
        return;
    }
    try {
        const handle = await window.showSaveFilePicker({
            suggestedName: DEFAULT_FILE_NAME,
            types: [{ description: "Game data", accept: { "application/json": [".json"] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(exportState());
        await writable.close();

    } catch (error) {
        if (error.name === "AbortError") return; // Clicked 'Cancel' not a true error
        console.error("Could not save the file", error);
        alert("Sorry, the file could not be saved.");
    }
}

document.getElementById("forces").addEventListener("click", event => {
    const button = event.target.closest(".addUnit, .editUnit, .deleteUnit, .duplicateUnit");
    if (!button) return;
    const forceId = Number(button.closest(".forceElement").dataset.forceId);
    const force = state.forces.find(force => force.id === forceId);
    if (button.matches(".addUnit")) {
        showAddSquadForm(force);
    } else if (button.matches(".editUnit")) {
        const unitId = Number(button.closest(".unitElement").dataset.unitId);
        const unit = force.units.find(unit => unit.id === unitId);
        if (unit.type === "squad") showEditSquadForm(unit);
    } else if (button.matches(".deleteUnit")) {
        const unitId = Number(button.closest(".unitElement").dataset.unitId);
        const unit = force.units.find(unit => unit.id === unitId);
        if (confirm(`Do you really want to delete ${unit.name}? It will be deleted forever.`)) {
            if (unit === squadBeingEdited) closeSquadForm();
            deleteUnit(force, unit.id);
            renderForces();
        }
    } else if (button.matches(".duplicateUnit")) {
        const unitId = Number(button.closest(".unitElement").dataset.unitId);
        const newUnit = duplicateUnit(force, unitId);
        renderForces();
        document.getElementById(`unit-${newUnit.id}`).scrollIntoView({ block: "nearest" });
        if (newUnit.type === "squad") showEditSquadForm(newUnit);
    }
});

function renderPhase() {
    document.querySelectorAll("#phase button").forEach(button => {
        button.classList.toggle("currentPhase", button.dataset.phase === state.phase);
    });
}

async function importFileAndReplace(event) {
    const file = event.target.files[0];
    if (!file) return;
    const previousState = state;
    try {
        const newState = parseImport(await file.text());
        if (!confirm("Importing this file will replace all of your current game data. You will not be able to recover it. Are you sure you want to proceed?")) return;
        closeSquadForm();
        replaceState(newState);
        renderPhase();
        renderForces();
        saveState();
    } catch(error) {
        replaceState(previousState);
        renderPhase();
        renderForces();
        console.error("Could not import the file", error, error.cause);
        alert(`Dank farrik! The file could not be imported: ${error.message}`);
    } finally {
        importFileInput.value = "";
    }

}

const importFileInput = document.getElementById("import-file");

importFileInput.addEventListener("change", importFileAndReplace);

document.getElementById("phase-create").addEventListener("click", startOver);
document.getElementById("show-add-force").addEventListener("click", showAddForceForm);
document.getElementById("start-over").addEventListener("click", startOver);
document.getElementById("download").addEventListener("click", downloadState);
document.getElementById("import").addEventListener("click", () => importFileInput.click());

loadState();
renderForces();
renderPhase();

// DEBUG stuff
function stoutState() {
    console.log(state);
}