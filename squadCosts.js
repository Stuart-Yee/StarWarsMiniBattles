const TROOP_QUALITIES = {
    A: 0,
    V: 10,
    E: 20
};

// A trooper's score in that skill
function getSkillScore(stats, skillId) {
    const parentAttr = SKILLS[skillId].attr;
    const attrScore = stats.attributes[parentAttr];
    const skillCost = stats.skillRaises[skillId] ?? 0;
    return attrScore + skillCost;
}

//  Cost of one trooper
function calculateTrooperCost(stats) {
    const qualityCost = TROOP_QUALITIES[stats.troopQuality];
    const moveCost = stats.move;
    const attrCost = Object.values(stats.attributes).reduce((agg, val) => agg+val, 0);
    const skillRaiseCost = Object.values(stats.skillRaises).reduce((agg, val) => agg+val, 0);
    const weaponCost = Object.values(stats.weaponsEquipment).reduce((agg, val) => {
        const itemCost = WEAPONS[val].cost;
        return agg + itemCost;
    }, 0);
    return qualityCost + moveCost + attrCost + skillRaiseCost + weaponCost;
}

//  Total for the squad
function calculateSquadCost(stats) {
    const regularTrooperCost = calculateTrooperCost(stats);
    const baseSquadCost = stats.numberInSquad * regularTrooperCost;
    const commanderCost = stats.commander.commandRaise;
    const specialistCost = stats.specialists.reduce((agg, val) =>{
        const skillCost = val.raise;
        const equipCost = val.equipment ? WEAPONS[val.equipment].cost : 0;
        return agg + skillCost + equipCost;
    }, 0)
    return baseSquadCost + commanderCost + specialistCost;
}


const TEST_SQUAD = {
    "troopQuality": "E",
    "numberInSquad": 10,
    "move": 10,
    "attributes": { "DEX": 3, "KNO": 2, "MEC": 2, "PER": 2, "STR": 3, "TEC": 2 },
    "skillRaises": { "blaster": 2, "meleeCombat": 2, "command": 1, "brawling": 2 },
    "weaponsEquipment": [6, 25],
    "commander": { "commandRaise": 1 },
    "specialists": [
        { "skill": "blaster", "raise": 1, "equipment": 8 }
    ]
}