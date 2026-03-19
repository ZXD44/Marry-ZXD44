import {EquipmentSlot, world} from "@minecraft/server";
import {deepCompareItems} from "./item_utils";
import {dropInventory} from "./drop_inventory";

const EQUIPMENT_SLOTS = [
    EquipmentSlot.Head,
    EquipmentSlot.Chest,
    EquipmentSlot.Legs,
    EquipmentSlot.Feet,
    EquipmentSlot.Offhand
];

export const MarriageInventory = {
    /**
     * Updates inventory synchronization and saves to Cloud storage
     */
    update(players, coupleId, sharedState) {
        const cloudKey = `zx:inv_data_${coupleId}`;

        for (const player of players) {
            const inventory = player.getComponent("inventory").container;
            const equipment = player.getComponent("minecraft:equippable");

            // Simplified: we only check the first player in the list for changes against the sharedState
            // This is efficient enough for couples
            const currentInv = this.cloneInventory(inventory);
            const currentEquip = this.cloneEquipment(equipment);

            const changed = !this.matchItems(sharedState.inventories.find(e => e.playerName === player.name)?.inventory ?? [], currentInv) ||
                            !this.matchItems(sharedState.inventories.find(e => e.playerName === player.name)?.equipment ?? [], currentEquip);

            if (changed) {
                // Update others
                this.syncToOthers(players, player, currentInv, currentEquip);
                
                // Update state
                sharedState.inventories = players.map(p => ({
                    playerName: p.name,
                    inventory: currentInv,
                    equipment: currentEquip
                }));

                // Save to Cloud (Safely)
                try {
                    const data = JSON.stringify({ inventory: currentInv, equipment: currentEquip });
                    if (data.length < 32000) { // Safety limit for DynamicProperty
                         world.setDynamicProperty(cloudKey, data);
                    } else {
                         console.warn("§c[Marriage System] Warning: Marriage inventory too large for Cloud storage!");
                    }
                } catch (e) {}

                return;
            }

            // If local state doesn't match cloud (Partner was online alone and changed it)
            const cloudDataRaw = world.getDynamicProperty(cloudKey);
            if (cloudDataRaw) {
               try {
                   const cloudData = JSON.parse(cloudDataRaw);
                   if (!this.matchItems(sharedState.inventories[0]?.inventory ?? [], cloudData.inventory)) {
                        this.writeInventory(cloudData.inventory, inventory);
                        this.writeEquipment(cloudData.equipment, equipment);
                        // Refresh shared state
                        sharedState.inventories = players.map(p => ({
                            playerName: p.name,
                            inventory: cloudData.inventory,
                            equipment: cloudData.equipment
                        }));
                   }
               } catch (e) {}
            }
        }
    },

    syncToOthers(players, sourcePlayer, inventory, equipment) {
        for (const target of players) {
            if (target.id === sourcePlayer.id) continue;
            const targetInv = target.getComponent("inventory").container;
            const targetEquip = target.getComponent("minecraft:equippable");
            this.writeInventory(inventory, targetInv);
            this.writeEquipment(equipment, targetEquip);
        }
    },

    cloneInventory(container) {
        const result = [];
        for (let i = 0; i < container.size; i++) {
            const item = container.getItem(i);
            result.push({slot: i, item: item ?? undefined});
        }
        return result;
    },

    cloneEquipment(equip) {
        return EQUIPMENT_SLOTS.map(slot => {
            const item = equip.getEquipment(slot);
            return {slot, item: item ?? undefined};
        });
    },

    matchItems(a, b) {
        if (!a || !b || a.length !== b.length) return false;
        return a.every((itemA, idx) => {
            const itemB = b[idx];
            return deepCompareItems(itemA.item, itemB?.item);
        });
    },

    writeInventory(serialized, to) {
        for (const {slot, item} of serialized) {
            to.setItem(slot, item ?? undefined);
        }
    },

    writeEquipment(serialized, to) {
        for (const {slot, item} of serialized) {
            to.setEquipment(slot, item ?? undefined);
        }
    },

    onStatusChange(player, isMarried, coupleId) {
        if (!isMarried) return;
        const cloudKey = `zx:inv_data_${coupleId}`;
        const cloudDataRaw = world.getDynamicProperty(cloudKey);
        
        if (cloudDataRaw) {
            try {
                const cloudData = JSON.parse(cloudDataRaw);
                const inventory = player.getComponent("inventory").container;
                const equipment = player.getComponent("minecraft:equippable");
                this.writeInventory(cloudData.inventory, inventory);
                this.writeEquipment(cloudData.equipment, equipment);
            } catch (e) {}
        }
        
        this.detectJoinGlitch(player, isMarried);
    },

    detectJoinGlitch(player, isMarried) {
        const isGlobalShared = world.getDynamicProperty("zx:shared_inventory");
        const isSharing = isGlobalShared && isMarried;
        
        if (!isSharing && player.getDynamicProperty("zx:shared_inventory") === true) {
            player.runCommand("clear @s");
        }
        player.setDynamicProperty("zx:shared_inventory", isSharing ?? false);
    }
};
