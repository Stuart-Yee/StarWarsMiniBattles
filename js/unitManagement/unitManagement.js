function deleteUnit(force, unitId) {
    force.units = force.units.filter(u=> u.id !== unitId);
    saveState();
}

function duplicateUnit(force, unitId) {
    const oldUnit = force.units.find(u=>unitId === u.id);
    const newUnit = structuredClone(oldUnit);
    newUnit.id = state.nextUnitId;
    force.units.push(newUnit);
    state.nextUnitId++;
    saveState();
    return newUnit;
}

function calculateWalkRun(stats) {
    const {move, attributes} = stats;
    const dexterity = attributes.DEX + getAttributeArmorModifier(stats, "DEX");
    const walk = Math.floor(move/2) + dexterity; // Book does not specify cases for odd numbers, so round down assumed
    const run = move + dexterity;
    return {walk, run};
}