const TROOP_QUALITIES = {
    A: { name: "Average", cost: 0 },
    V: { name: "Veteran", cost: 10 },
    E: { name: "Elite", cost: 20 }
};

// Get's the parent skill of a specilization and returns a full Skill object with the parent Attribute
function getSkillFromSpecialization(stats, skillId) {
    const separatorIndex = skillId.indexOf(":");
    if (separatorIndex === -1) return SKILLS[skillId]; // Not a specialization, returns the skill
    const parent = SKILLS[skillId.slice(0, separatorIndex)];
    return { name: `${parent.name}: ${skillId.slice(separatorIndex + 1)}`, attr: parent.attr};

}

// A trooper's score in that skill, before any armor modifier
function getSkillScore(stats, skillId) {
    const parentAttr = getSkillFromSpecialization(stats, skillId).attr;
    const attrScore = stats.attributes[parentAttr];
    const skillCost = stats.skillRaises[skillId] ?? stats.specializations?.[skillId]?.raise ?? 0;
    return attrScore + skillCost;
}

// How armor changes an attribute: DEX for everything, STR only when resisting damage
function getAttributeArmorModifier(stats, attr) {
    const armor = ARMOR[stats.armor];
    if (attr === "DEX") return armor?.dexModifier ?? 0;
    if (attr === "STR") return armor?.strModifier ?? 0;
    return 0;
}

// DEX skills share the DEX penalty. STR skills don't get the damage resistance bonus.
function getSkillArmorModifier(stats, skillId) {
    const parentAttr = getSkillFromSpecialization(stats, skillId).attr;
    return parentAttr === "DEX" ? getAttributeArmorModifier(stats, "DEX") : 0;
}

function calculateSpecializationCost(stats, options=null) {
    // options is a placeholder parameter in case house rules are used for calculating specialization cost
    return Object.values(stats.specializations ?? {}).reduce((acc, val)=>acc + val.raise,0)
}

//  Cost of one trooper
function calculateTrooperCost(stats) {
    const qualityCost = TROOP_QUALITIES[stats.troopQuality].cost;
    const moveCost = stats.move;
    const attrCost = Object.values(stats.attributes).reduce((agg, val) => agg+val, 0);
    const skillRaiseCost = Object.values(stats.skillRaises).reduce((agg, val) => agg+val, 0);
    const skillSpecializationCost = calculateSpecializationCost(stats);
    const weaponCost = Object.values(stats.weaponsEquipment).reduce((agg, val) => {
        const itemCost = WEAPONS[val].cost;
        return agg + itemCost;
    }, 0);
    const armorCost = ARMOR[stats.armor]?.cost ?? 0;
    return qualityCost + moveCost + attrCost + skillRaiseCost + skillSpecializationCost + weaponCost + armorCost;
}

//  Total for the squad
function calculateSquadCost(stats) {
    const regularTrooperCost = calculateTrooperCost(stats);
    const baseSquadCost = stats.numberInSquad * regularTrooperCost;
    const commanderCost = stats.commander.commandRaise;
    const specialistCost = stats.specialists.reduce((agg, val) =>{
        const skillCost = val.raise;
        const equipCost = val.equipment.reduce((acc, item) => acc + WEAPONS[item].cost, 0);
        return agg + skillCost + equipCost;
    }, 0)
    return baseSquadCost + commanderCost + specialistCost;
}

function calculateUnitCost(unit) {
    if (unit.type === "squad") {
        return calculateSquadCost(unit.recordSheet.stats);
    }
    return 0;
}


const TEST_SQUAD = {
    "troopQuality": "E",
    "numberInSquad": 10,
    "move": 10,
    "attributes": { "DEX": 3, "KNO": 2, "MEC": 2, "PER": 2, "STR": 3, "TEC": 2 },
    "skillRaises": { "blaster": 2, "meleeCombat": 2, "command": 1, "brawling": 2 },
    "weaponsEquipment": ["blasterRifle", "vibroaxe"],
    "commander": { "commandRaise": 1 },
    "specialists": [
        { "skill": "blaster", "raise": 1, "equipment": ["repeatingBlaster"]}
    ]
}