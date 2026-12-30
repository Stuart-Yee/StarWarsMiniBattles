const MAX_SPECIALISTS = 2;

const turnSequence = document.getElementById("turn-sequence");
const squadFormContainer = document.getElementById("add-squad");
const squadForm = document.getElementById("add-squad-form");
const squadNameInput = document.getElementById("squadName");
const troopTypeInput = document.getElementById("troopType");
const troopQualitySelect = document.getElementById("troopQuality");
const numberInSquadInput = document.getElementById("numberInSquad");
const moveInput = document.getElementById("move");
const attributesContainer = document.getElementById("attributes");
const optionalSkillSelect = document.getElementById("optionalSkill");
const specializationSkillSelect = document.getElementById("specializationSkill");
const specializationNameInput = document.getElementById("specializationName");
const squadEquipmentPicker = document.getElementById("squad-equipment");
const armorSelect = document.getElementById("armorSelect");
const commandRaiseInput = document.getElementById("commandRaise");
const specialistsContainer = document.getElementById("specialists");
const addSpecialistButton = document.getElementById("add-specialist");

// One form is shared by all forces; these track what it is editing.
let squadFormForce = null; // where a new squad will be added
let squadBeingEdited = null; // null when adding a new squad
let savedFormValues = null; // the form as it was opened, to spot unsaved changes

function cloneTemplate(templateId) {
    return document.getElementById(templateId).content.firstElementChild.cloneNode(true);
}

// ---------- Dropdowns ----------

// groups: [[label, [[value, text], ...]], ...]
function addGroupedOptions(select, groups) {
    groups.forEach(([label, options]) => {
        if (options.length === 0) return;
        const group = document.createElement("optgroup");
        group.label = label;
        group.append(...options.map(([value, text]) => new Option(text, value)));
        select.append(group);
    });
}

function getWeaponGroups() {
    const categories = {};
    Object.entries(WEAPONS).forEach(([weaponId, weapon]) => {
        categories[weapon.category] ??= [];
        categories[weapon.category].push([weaponId, `${weapon.name} (${weapon.cost})`]);
    });
    return Object.entries(categories);
}

function getSquadSkillGroups(includeSkill = () => true) {
    return ATTRIBUTES.map(attr => {
        const skills = getSkillsForAttr(attr, "squad", false).filter(([id, skill]) => includeSkill(skill));
        return [attr, skills.map(([id, skill]) => [id, skill.name])];
    });
}

// ---------- Building the form ----------

function createSkillRow(skillId, skill) {
    const row = cloneTemplate("skillRowTemplate");
    row.dataset.skillId = skillId;
    // Skills not printed on the squad sheet stay hidden until picked from the dropdown
    row.hidden = !skill.defaultFor.includes("squad");
    row.querySelector(".skillName").textContent = skill.name;
    return row;
}

function createAttributeElement(attr) {
    const attributeElement = cloneTemplate("attributeTemplate");
    attributeElement.querySelector(".attributeName").textContent = attr;
    attributeElement.querySelector(".attributeScore").dataset.attr = attr;
    const rows = getSkillsForAttr(attr, "squad", false).map(([id, skill]) => createSkillRow(id, skill));
    attributeElement.querySelector(".skillRows").append(...rows);
    return attributeElement;
}

// The browser offers these while typing in any input whose list attribute has this ID
function createSuggestionList([skillId, names]) {
    const list = document.createElement("datalist");
    list.id = `suggestions-${skillId}`;
    list.append(...names.map(name => new Option(name, name)));
    return list;
}

function buildSquadForm() {
    Object.entries(TROOP_QUALITIES).forEach(([key, quality]) => {
        troopQualitySelect.add(new Option(`${quality.name} (${quality.cost})`, key));
    });
    attributesContainer.append(...ATTRIBUTES.map(createAttributeElement));
    addGroupedOptions(optionalSkillSelect, getSquadSkillGroups(skill => !skill.defaultFor.includes("squad")));
    addGroupedOptions(specializationSkillSelect, getSquadSkillGroups());
    attributesContainer.after(...Object.entries(SPECIALIZATION_SUGGESTIONS).map(createSuggestionList));
    addGroupedOptions(squadEquipmentPicker.querySelector(".equipmentSelect"), getWeaponGroups());
    Object.entries(ARMOR).forEach(([armorId, armor]) => {
        armorSelect.add(new Option(`${armor.name} (${armor.cost})`, armorId));
    });
}

// e.g. "DEX -1, STR +1 when resisting damage"
function describeArmorEffect(armorId) {
    const armor = ARMOR[armorId];
    if (!armor) return "";
    const effects = [];
    if (armor.dexModifier) effects.push(`DEX ${formatModifier(armor.dexModifier)}`);
    if (armor.strModifier) effects.push(`STR ${formatModifier(armor.strModifier)} when resisting damage`);
    return effects.join(", ");
}

function formatModifier(number) {
    return number > 0 ? `+${number}` : `${number}`;
}

// "4 (3)": the score, then the score in armor if armor changes it
function formatScore(score, armorModifier) {
    return armorModifier ? `${score} (${score + armorModifier})` : `${score}`;
}

function formatAttributeScore(stats, attr) {
    return formatScore(stats.attributes[attr], getAttributeArmorModifier(stats, attr));
}

// extraRaise: what a commander or specialist adds on top of the squad's score
function formatSkillScore(stats, skillId, extraRaise = 0) {
    return formatScore(getSkillScore(stats, skillId) + extraRaise, getSkillArmorModifier(stats, skillId));
}

// ---------- Reading the form ----------

// An empty number box counts as 0 while the user is still typing
function readNumber(input) {
    return input.valueAsNumber || 0;
}

// The squad's own specializations. Like skills, only raised ones are stored.
function readSpecializations() {
    const specializations = {};
    attributesContainer.querySelectorAll(".specializationRow").forEach(row => {
        const { specializationId, skillId, name } = row.dataset;
        const raise = readNumber(row.querySelector(".skillRaise"));
        if (raise !== 0) specializations[specializationId] = { "skill": skillId, "name": name, "raise": raise };
    });
    return specializations;
}

// "blaster", or "blaster:Repeating Blaster" if the specialist has a specialization
function readSpecialistSkill(element) {
    const skillId = element.querySelector(".specialistSkill").value;
    const specialization = element.querySelector(".specialistSpecialization").value.trim();
    return specialization ? `${skillId}:${specialization}` : skillId;
}

// Repeats the key for each copy, e.g. ["grenade", "grenade"]
// container: the squad's equipment picker, or a specialist
function readEquipment(container) {
    return [...container.querySelectorAll(".equipmentList li")].flatMap(item =>
        Array(Number(item.dataset.count)).fill(item.dataset.weaponId));
}

function readSquadForm() {
    const attributes = {};
    attributesContainer.querySelectorAll(".attributeScore").forEach(input => {
        attributes[input.dataset.attr] = readNumber(input);
    });

    // Only raised skills are stored; anything missing counts as 0
    const skillRaises = {};
    attributesContainer.querySelectorAll(".skillRow").forEach(row => {
        const raise = readNumber(row.querySelector(".skillRaise"));
        if (raise !== 0) skillRaises[row.dataset.skillId] = raise;
    });

    const specialists = [...specialistsContainer.children].map(element => ({
        "skill": readSpecialistSkill(element),
        "raise": readNumber(element.querySelector(".specialistRaise")),
        "equipment": readEquipment(element)
    }));

    return {
        "name": squadNameInput.value.trim(), // stored on the unit, not in its stats
        "troopType": troopTypeInput.value.trim(),
        "troopQuality": troopQualitySelect.value,
        "numberInSquad": readNumber(numberInSquadInput),
        "move": readNumber(moveInput),
        "attributes": attributes,
        "skillRaises": skillRaises,
        "specializations": readSpecializations(),
        "weaponsEquipment": readEquipment(squadEquipmentPicker),
        "armor": armorSelect.value || null,
        "commander": { "commandRaise": readNumber(commandRaiseInput) },
        "specialists": specialists
    };
}

// ---------- Keeping the form up to date ----------

// Recalculates every score and cost shown on the form
function updateSquadForm() {
    const stats = readSquadForm();

    attributesContainer.querySelectorAll(".attributeRow").forEach(row => {
        const { attr } = row.querySelector(".attributeScore").dataset;
        const armorModifier = getAttributeArmorModifier(stats, attr);
        // The input already shows the unarmored score
        row.querySelector(".armoredScore").textContent =
            armorModifier ? `(${stats.attributes[attr] + armorModifier})` : "";
    });
    attributesContainer.querySelectorAll(".skillRow").forEach(row => {
        row.querySelector(".skillScore").textContent = formatSkillScore(stats, row.dataset.skillId);
    });
    attributesContainer.querySelectorAll(".specializationRow").forEach(row => {
        row.querySelector(".skillScore").textContent = formatSkillScore(stats, row.dataset.specializationId);
    });
    document.getElementById("commander-score").textContent =
        formatSkillScore(stats, "command", stats.commander.commandRaise);
    [...specialistsContainer.children].forEach((element, index) => {
        const specialist = stats.specialists[index];
        element.querySelector(".specialistScore").textContent =
            formatSkillScore(stats, specialist.skill, specialist.raise);
    });

    const { walk, run } = calculateWalkRun(stats);
    document.getElementById("walk-rate").textContent = walk;
    document.getElementById("run-rate").textContent = run;
    document.getElementById("armor-effect").textContent = describeArmorEffect(stats.armor);

    // Suggest specializations that fit the chosen skill
    specializationNameInput.setAttribute("list", `suggestions-${specializationSkillSelect.value}`);
    [...specialistsContainer.children].forEach(element => {
        const skillId = element.querySelector(".specialistSkill").value;
        element.querySelector(".specialistSpecialization").setAttribute("list", `suggestions-${skillId}`);
    });

    // Squad size includes the commander and specialists
    numberInSquadInput.min = 1 + stats.specialists.length;
    addSpecialistButton.disabled = stats.specialists.length >= MAX_SPECIALISTS;

    document.getElementById("trooper-cost").textContent = calculateTrooperCost(stats);
    document.getElementById("squad-cost").textContent = calculateSquadCost(stats);
}

// Adds a row under the parent skill's attribute
function addSpecializationRow(skillId, name, raise = 0) {
    const fullName = `${SKILLS[skillId].name}: ${name}`;
    const row = cloneTemplate("specializationRowTemplate");
    row.dataset.specializationId = `${skillId}:${name}`;
    row.dataset.skillId = skillId;
    row.dataset.name = name;
    row.querySelector(".skillName").textContent = fullName;
    row.querySelector(".skillRaise").value = raise;
    row.querySelector(".removeSpecialization").setAttribute("aria-label", `Remove ${fullName}`);
    attributesContainer.querySelector(`[data-attr="${SKILLS[skillId].attr}"]`)
        .closest(".attributeElement").querySelector(".skillRows").append(row);
    return row;
}

function addSpecializationFromPicker() {
    const skillId = specializationSkillSelect.value;
    const name = specializationNameInput.value.trim();
    if (!name) {
        specializationNameInput.focus();
        return;
    }
    // Adding one that is already listed goes to its row instead
    const existingRow = [...attributesContainer.querySelectorAll(".specializationRow")].find(row =>
        row.dataset.skillId === skillId && row.dataset.name.toLowerCase() === name.toLowerCase());
    const row = existingRow ?? addSpecializationRow(skillId, name);
    specializationNameInput.value = "";
    updateSquadForm();
    row.querySelector(".skillRaise").select();
}

// Shows one row per item, with a count when there is more than one
function renderEquipment(container, weaponIds) {
    const rows = [...new Set(weaponIds)].map(weaponId => {
        const weapon = WEAPONS[weaponId];
        const count = weaponIds.filter(id => id === weaponId).length;
        const row = cloneTemplate("equipmentItemTemplate");
        row.dataset.weaponId = weaponId;
        row.dataset.count = count;
        row.querySelector(".equipmentName").textContent = count > 1
            ? `${count} x ${weapon.name} (${weapon.cost} each)`
            : `${weapon.name} (${weapon.cost})`;
        row.querySelector(".removeEquipment").setAttribute("aria-label", `Remove one ${weapon.name}`);
        return row;
    });
    container.querySelector(".equipmentList").replaceChildren(...rows);
}

function addSpecialist() {
    const element = cloneTemplate("specialistTemplate");
    addGroupedOptions(element.querySelector(".specialistSkill"), getSquadSkillGroups());
    addGroupedOptions(element.querySelector(".equipmentSelect"), getWeaponGroups());
    specialistsContainer.append(element);
    updateSquadForm();
    return element;
}

// ---------- Opening, closing and saving ----------

function showSquadForm(heading) {
    document.getElementById("add-squad-heading").textContent = heading;
    turnSequence.hidden = true;
    squadFormContainer.hidden = false;
    squadNameInput.focus();
}

function showAddSquadForm(force) {
    // Switching forces while adding a squad keeps what has been typed so far
    const alreadyAdding = !squadFormContainer.hidden && !squadBeingEdited;
    if (!alreadyAdding) {
        if (!confirmDiscardChanges()) return;
        resetSquadForm();
    }
    squadFormForce = force;
    showSquadForm(`Add squad to ${force.name}`);
}

function showEditSquadForm(squad) {
    if (squad !== squadBeingEdited) {
        if (!confirmDiscardChanges()) return;
        resetSquadForm();
        fillSquadForm(squad);
        squadBeingEdited = squad;
    }
    showSquadForm(`Edit ${squad.name}`);
}

// Returns true if it is safe to replace what is on the form
function confirmDiscardChanges() {
    const hasChanges = !squadFormContainer.hidden && JSON.stringify(readSquadForm()) !== savedFormValues;
    return !hasChanges || confirm("Discard unsaved changes to this squad?");
}

// The reverse of readSquadForm: puts a squad's name and stats into the form
function fillSquadForm(squad) {
    const { stats } = squad.recordSheet;
    squadNameInput.value = squad.name;
    troopTypeInput.value = stats.troopType;
    troopQualitySelect.value = stats.troopQuality;
    numberInSquadInput.value = stats.numberInSquad;
    moveInput.value = stats.move;
    armorSelect.value = stats.armor ?? "";
    commandRaiseInput.value = stats.commander.commandRaise;

    attributesContainer.querySelectorAll(".attributeScore").forEach(input => {
        input.value = stats.attributes[input.dataset.attr];
    });
    Object.entries(stats.skillRaises).forEach(([skillId, raise]) => {
        const row = attributesContainer.querySelector(`[data-skill-id="${skillId}"]`);
        row.hidden = false;
        row.querySelector(".skillRaise").value = raise;
    });

    // Older squads don't have any
    Object.values(stats.specializations ?? {}).forEach(({ skill, name, raise }) => {
        addSpecializationRow(skill, name, raise);
    });

    stats.specialists.forEach(specialist => {
        const element = addSpecialist();
        const [skillId, ...specialization] = specialist.skill.split(":");
        element.querySelector(".specialistSkill").value = skillId;
        element.querySelector(".specialistSpecialization").value = specialization.join(":");
        element.querySelector(".specialistRaise").value = specialist.raise;
        renderEquipment(element, specialist.equipment);
    });

    renderEquipment(squadEquipmentPicker, stats.weaponsEquipment);
    updateSquadForm();
    savedFormValues = JSON.stringify(readSquadForm());
}

function resetSquadForm() {
    squadForm.reset();
    squadBeingEdited = null;
    specialistsContainer.replaceChildren();
    attributesContainer.querySelectorAll(".specializationRow").forEach(row => row.remove());
    attributesContainer.querySelectorAll(".skillRow").forEach(row => {
        row.hidden = !SKILLS[row.dataset.skillId].defaultFor.includes("squad");
    });
    renderEquipment(squadEquipmentPicker, []);
    updateSquadForm();
    savedFormValues = JSON.stringify(readSquadForm());
}

function closeSquadForm() {
    resetSquadForm();
    squadFormForce = null;
    squadFormContainer.hidden = true;
    turnSequence.hidden = false;
}

function createSquad(name, stats) {
    return {
        "id": state.nextUnitId++,
        "type": "squad",
        "name": name,
        "recordSheet": { "stats": stats }
    };
}

squadForm.addEventListener("input", updateSquadForm);

squadForm.addEventListener("submit", event => {
    event.preventDefault();
    const { name, ...stats } = readSquadForm();
    let squad = squadBeingEdited;
    if (squad) {
        squad.name = name;
        squad.recordSheet.stats = stats;
    } else {
        squad = createSquad(name, stats);
        squadFormForce.units.push(squad);
    }
    saveState();
    renderForces();
    closeSquadForm();
    document.getElementById(`unit-${squad.id}`).scrollIntoView({ block: "nearest" });
});

document.getElementById("cancel-squad").addEventListener("click", closeSquadForm);

document.getElementById("add-optional-skill").addEventListener("click", () => {
    const row = attributesContainer.querySelector(`[data-skill-id="${optionalSkillSelect.value}"]`);
    row.hidden = false;
    row.querySelector(".skillRaise").focus();
});

document.getElementById("add-specialization").addEventListener("click", addSpecializationFromPicker);

// Enter adds the specialization instead of saving the squad
specializationNameInput.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addSpecializationFromPicker();
});

attributesContainer.addEventListener("click", event => {
    const button = event.target.closest(".removeSpecialization");
    if (!button) return;
    button.closest(".specializationRow").remove();
    updateSquadForm();
});

// Every equipment picker on the form, the squad's and the specialists', is handled here
squadForm.addEventListener("click", event => {
    const button = event.target.closest(".addEquipment, .removeEquipment");
    if (!button) return;
    const picker = button.closest(".equipmentPicker");
    const weaponIds = readEquipment(picker);
    if (button.matches(".addEquipment")) {
        weaponIds.push(picker.querySelector(".equipmentSelect").value);
        renderEquipment(picker, weaponIds);
    } else {
        const { weaponId } = button.closest("li").dataset;
        weaponIds.splice(weaponIds.indexOf(weaponId), 1); // takes away one copy
        renderEquipment(picker, weaponIds);
        // Redrawing replaced the button, so put the keyboard focus back
        picker.querySelector(`[data-weapon-id="${weaponId}"] .removeEquipment`)?.focus();
    }
    updateSquadForm();
});

addSpecialistButton.addEventListener("click", addSpecialist);

specialistsContainer.addEventListener("click", event => {
    const button = event.target.closest(".removeSpecialist");
    if (!button) return;
    button.closest(".specialistElement").remove();
    updateSquadForm();
});

buildSquadForm();
updateSquadForm();
