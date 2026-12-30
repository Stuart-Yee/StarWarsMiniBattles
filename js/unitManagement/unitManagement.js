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