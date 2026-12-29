function deleteUnit(force, unitId) {
    force.units = force.units.filter(u=> u.id !== unitId);
    saveState();
}