const state = {
    "phase": "setup",
    "nextForceId": 1,
    "nextUnitId": 1,
    "forces": []
}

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
    renderForces();
    addForceForm.reset();
    addForceContainer.hidden = true;
});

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
    const template = document.getElementById("forceTemplate");
    const forceElement = template.content.querySelector(".forceElement").cloneNode(true);
    forceElement.id = `force-${f.id}`;
    forceElement.querySelector(".forceName").textContent = f.name;
    forceElement.querySelector(".addUnit").hidden = state.phase !== "setup";
    return forceElement;
}

function renderForces() {
    const forceElements = state.forces.map(createForceElement);
    document.getElementById("forces").replaceChildren(...forceElements);

}

function renderPhase() {
    document.querySelectorAll("#phase button").forEach(button => {
        button.classList.toggle("currentPhase", button.dataset.phase === state.phase);
    });
}

renderPhase();

// DEBUG stuff
function stoutState() {
    console.log(state);
}