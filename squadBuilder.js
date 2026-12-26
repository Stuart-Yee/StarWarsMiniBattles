const TROOP_QUALITIES = {
    "A": { "name": "Average", "cost": 0 },
    "V": { "name": "Veteran", "cost": 10 },
    "E": { "name": "Elite", "cost": 20 }
};

const squadFormContainer = document.getElementById("add-squad");
const squadForm = document.getElementById("add-squad-form");
const squadNameInput = document.getElementById("squadName");
const troopTypeInput = document.getElementById("troopType");
const troopQualitySelect = document.getElementById("troopQuality");
const numberInSquadInput = document.getElementById("numberInSquad");
const weaponSelect = document.getElementById("weaponSelect");
const selectedWeaponsList = document.getElementById("selected-weapons");
const squadCostField = document.getElementById("squad-cost");

// The squad form is shared by all forces; these track what it is editing.
let squadFormForce = null;
let selectedWeaponIds = [];

// Troop quality and weapons are both paid once per trooper.
function calculateSquadCost(stats) {
    const weaponCost = stats.weaponsEquipment
        .reduce((total, weaponId) => total + WEAPONS[weaponId].cost, 0);
    const costPerTrooper = TROOP_QUALITIES[stats.troopQuality].cost + weaponCost;
    return costPerTrooper * stats.numberInSquad;
}

function readSquadForm() {
    const stats = {
        "squadName": squadNameInput.value.trim(),
        "troopType": troopTypeInput.value.trim(),
        "troopQuality": troopQualitySelect.value,
        "numberInSquad": numberInSquadInput.valueAsNumber || 0,
        "weaponsEquipment": [...selectedWeaponIds]
    };
    stats.totalSGPCost = calculateSquadCost(stats);
    return stats;
}

function updateSquadCost() {
    squadCostField.textContent = `Total cost: ${readSquadForm().totalSGPCost}`;
}

function renderSelectedWeapons() {
    selectedWeaponsList.replaceChildren(...selectedWeaponIds.map(weaponId => {
        const weapon = WEAPONS[weaponId];
        const item = document.createElement("li");
        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.addEventListener("click", () => {
            selectedWeaponIds = selectedWeaponIds.filter(id => id !== weaponId);
            renderSelectedWeapons();
        });
        item.append(`${weapon.name} (${weapon.cost} per trooper) `, removeButton);
        return item;
    }));
    updateSquadCost();
}

function populateSquadFormOptions() {
    for (const [key, quality] of Object.entries(TROOP_QUALITIES)) {
        troopQualitySelect.add(new Option(`${quality.name} (${quality.cost} per trooper)`, key));
    }
    const groups = {};
    WEAPONS.forEach((weapon, weaponId) => {
        if (!weapon) return;
        if (!groups[weapon.category]) {
            const group = document.createElement("optgroup");
            group.label = weapon.category;
            weaponSelect.append(group);
            groups[weapon.category] = group;
        }
        groups[weapon.category].append(new Option(`${weapon.name} (${weapon.cost})`, weaponId));
    });
}

function showAddSquadForm(force) {
    squadFormForce = force;
    document.getElementById("add-squad-heading").textContent = `Add squad to ${force.name}`;
    squadFormContainer.hidden = false;
    squadNameInput.focus();
}

function closeSquadForm() {
    squadForm.reset();
    selectedWeaponIds = [];
    renderSelectedWeapons();
    squadFormForce = null;
    squadFormContainer.hidden = true;
}

function renderSquad(squad, containerElement) {
    const stats = squad.recordSheet.stats;
    const quality = TROOP_QUALITIES[stats.troopQuality].name;
    const weapons = stats.weaponsEquipment.map(id => WEAPONS[id].name).join(", ") || "no weapons";
    const item = document.createElement("li");
    item.id = `squad-${squad.id}`;
    item.textContent = `${stats.squadName}: ${stats.numberInSquad} ${quality} ${stats.troopType}, `
        + `${weapons} (${stats.totalSGPCost} points)`;
    containerElement.append(item);
}

document.getElementById("add-weapon").addEventListener("click", () => {
    const weaponId = Number(weaponSelect.value);
    if (!selectedWeaponIds.includes(weaponId)) {
        selectedWeaponIds.push(weaponId);
        renderSelectedWeapons();
    }
});

document.getElementById("cancel-squad").addEventListener("click", closeSquadForm);
squadForm.addEventListener("input", updateSquadCost);

squadForm.addEventListener("submit", event => {
    event.preventDefault();
    for (const input of [squadNameInput, troopTypeInput]) {
        input.value = input.value.trim();
    }
    if (!squadForm.reportValidity()) return;

    const squad = {
        "id": state.nextUnitId++,
        "type": "squad",
        "recordSheet": { "stats": readSquadForm() }
    };
    squadFormForce.units.push(squad);
    renderSquad(squad, document.querySelector(`#force-${squadFormForce.id} .squads`));
    closeSquadForm();
});

populateSquadFormOptions();
updateSquadCost();
