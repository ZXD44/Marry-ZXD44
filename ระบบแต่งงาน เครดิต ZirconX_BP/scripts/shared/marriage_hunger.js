import { world } from "@minecraft/server";

export const MarriageHunger = {
    /**
     * Updates hunger synchronization and saves to Cloud storage
     */
    update(players, coupleId, sharedState) {
        const cloudKey = `zx:hunger_${coupleId}`;
        const cloudLevel = world.getDynamicProperty(cloudKey) ?? 20;

        for (const player of players) {
            const hungerComp = player.getComponent("minecraft:hunger");
            if (!hungerComp) continue;

            const currentLevel = hungerComp.currentValue;

            // Detect mismatch with current shared state
            if (currentLevel !== sharedState.hunger) {
                sharedState.hunger = currentLevel;
                world.setDynamicProperty(cloudKey, currentLevel);

                // Sync to online partners
                for (const other of players) {
                    if (other.id !== player.id) {
                        const otherHunger = other.getComponent("minecraft:hunger");
                        if (otherHunger && otherHunger.currentValue !== currentLevel) {
                            otherHunger.setCurrentValue(currentLevel);
                        }
                    }
                }
                return; // one update per tick
            }

            // Sync from Cloud if state changed (offline partner was active)
            if (sharedState.hunger !== cloudLevel) {
                sharedState.hunger = cloudLevel;
                if (hungerComp.currentValue !== cloudLevel) {
                    hungerComp.setCurrentValue(cloudLevel);
                }
            }
        }
    },

    /**
     * Called when a player joins or status changes
     */
    onStatusChange(player, isMarried, coupleId) {
        if (!isMarried) return;
        const cloudKey = `zx:hunger_${coupleId}`;
        const cloudLevel = world.getDynamicProperty(cloudKey);
        
        if (cloudLevel !== undefined) {
            const hungerComp = player.getComponent("minecraft:hunger");
            if (hungerComp) {
                hungerComp.setCurrentValue(cloudLevel);
            }
        }
    }
};
