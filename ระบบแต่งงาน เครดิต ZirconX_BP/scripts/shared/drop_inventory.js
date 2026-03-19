import {ItemStack, system} from "@minecraft/server";

function movePlayerInventory(player, inventoryEntity) {
    const playerContainer = player.getComponent('inventory')?.container;
    const toContainer = inventoryEntity.getComponent('inventory')?.container;

    for (let i = 0; i < playerContainer.size; i++) {
        playerContainer.moveItem(i, i, toContainer);
    }
}

function movePlayerEquippable(player, equippableEntity) {
    const equipment = player.getComponent('equippable');
    const toContainer = equippableEntity.getComponent('inventory')?.container;
    const equipmentSlots = ['Head', 'Chest', 'Legs', 'Feet'];

    for (let i = 0; i < equipmentSlots.length; i++) {
        const equipmentSlot = equipmentSlots[i];
        const item = equipment.getEquipment(equipmentSlot);
        equipment.setEquipment(equipmentSlot, undefined);
        toContainer.setItem(i, item);
    }
}

export function dropInventory(sourceEntity) {
    console.info(`Dropping inventory of ${sourceEntity.nameTag}`);
    const inventoryEntity = sourceEntity.dimension.spawnEntity(`zx:inventory`, sourceEntity.location);
    movePlayerInventory(sourceEntity, inventoryEntity);

    const equippableEntity = sourceEntity.dimension.spawnEntity(`zx:equippable`, sourceEntity.location);
    movePlayerEquippable(sourceEntity, equippableEntity);
}