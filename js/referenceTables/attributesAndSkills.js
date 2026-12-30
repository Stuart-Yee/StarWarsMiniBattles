const ATTRIBUTES = ["DEX", "KNO", "MEC", "PER", "STR", "TEC"];

// Squads refer to skills by key (e.g. "blaster"), so never rename a key once games are saved.
// units: who can take the skill. defaultFor: whose record sheet it is printed on.
const SKILLS = {
    blaster: { name: "Blaster", attr: "DEX", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    blasterArty: { name: "Blaster Arty", attr: "DEX", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    bowcaster: { name: "Bowcaster", attr: "DEX", units: ["squad", "hero"], defaultFor: [] },
    brawlParry: {name: "Brawl. Parry", attr: "DEX", units: ["hero"], defaultFor: ["hero"]},
    dodge: {name: "Dodge", attr: "DEX", units: ["hero"], defaultFor: ["hero"]},
    grenade: { name: "Grenade", attr: "DEX", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    lightsaber: { name: "Lightsaber", attr: "DEX", units: ["squad", "hero"], defaultFor:[]},
    meleeParry: {name: "Melee Parry", attr: "DEX", units: ["hero"], defaultFor: ["hero"]},
    meleeCombat: { name: "Melee Combat", attr: "DEX", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    vehicleBlasters: { name: "Vehicle Blasters", attr: "DEX", units: ["squad", "hero"], defaultFor: [] },


    survival: { name: "Survival", attr: "KNO", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },

    beastRiding: { name: "Beast Riding", attr: "MEC", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    walkerOperation: { name: "Walker Operation", attr: "MEC", units: ["squad", "hero"], defaultFor: [] },

    command: { name: "Command", attr: "PER", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    con: {name: "Con", attr: "PER", units: ["hero"], defaultFor: []},
    search: { name: "Search", attr: "PER", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    sneak: { name: "Sneak", attr: "PER", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },

    brawling: { name: "Brawling", attr: "STR", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    climbJump: { name: "Climb/Jump", attr: "STR", units: ["squad", "hero"], defaultFor: ["hero"] },
    swimming: { name: "Swimming", attr: "STR", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },

    demolition: { name: "Demolition", attr: "TEC", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
    firstAid: { name: "First Aid", attr: "TEC", units: ["squad", "hero"], defaultFor: ["squad", "hero"] },
};

// Offered while typing a specialization's name. Users can still enter anything.
const SPECIALIZATION_SUGGESTIONS = {
    beastRiding: ["Tauntaun"],
    blaster: ["Repeating Blaster"]
};

// Returns [key, skill] pairs for one attribute and unit type (default skills only, unless told otherwise)
function getSkillsForAttr(attr, unit="squad", defaultSkillsOnly=true) {
    return Object.entries(SKILLS).filter(([id, skill]) => {
            return skill.attr === attr && skill.units.includes(unit) && (!defaultSkillsOnly || skill.defaultFor.includes(unit));        
    });

}
