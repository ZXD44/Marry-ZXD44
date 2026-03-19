import { ItemComponentTypes, ItemStack } from "@minecraft/server";

/**
 * Deeply compares two ItemStacks for equivalence
 * @param {ItemStack | undefined} a
 * @param {ItemStack | undefined} b
 * @returns {boolean} true if deeply equal
 */
export function deepCompareItems(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;

    if (a.typeId !== b.typeId) return false;
    if (a.amount !== b.amount) return false;

    // Compare durability
    const durA = a.getComponent("durability")?.damage ?? -1;
    const durB = b.getComponent("durability")?.damage ?? -1;
    if (durA !== durB) return false;

    // Compare nameTag
    if ((a.nameTag || "") !== (b.nameTag || "")) return false;

    // Compare lore
    const loreA = a.getComponent("minecraft:lore")?.getLore() ?? [];
    const loreB = b.getComponent("minecraft:lore")?.getLore() ?? [];
    if (!arrayEquals(loreA, loreB)) return false;

    // Compare enchantments
    const enchA = (a.getComponent(ItemComponentTypes.Enchantable)?.getEnchantments() ?? []).map(e => ({
        typeId: e.type.id,
        level: e.level
    })).sort((x, y) => x.typeId.localeCompare(y.typeId));

    const enchB = (b.getComponent(ItemComponentTypes.Enchantable)?.getEnchantments() ?? []).map(e => ({
        typeId: e.type.id,
        level: e.level
    })).sort((x, y) => x.typeId.localeCompare(y.typeId));

    return arrayEquals(enchA, enchB, enchantEquals);
}

function arrayEquals(arr1, arr2, comparator = (a, b) => a === b) {
    if (arr1.length !== arr2.length) return false;
    return arr1.every((val, i) => comparator(val, arr2[i]));
}

function enchantEquals(a, b) {
    return a.typeId === b.typeId && a.level === b.level;
}

