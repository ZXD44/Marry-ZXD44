import { world } from "@minecraft/server";

export const MarriageHealth = {
    /**
     * Updates health synchronization and saves to Cloud storage
     */
    update(players, coupleId, sharedState) {
        const cloudKey = `zx:health_${coupleId}`;
        const cloudHealth = world.getDynamicProperty(cloudKey) ?? 20;

        for (const player of players) {
            const healthComp = player.getComponent("health");
            if (!healthComp) continue;

            const currentHealth = healthComp.currentValue;

            // Detect mismatch with current shared state
            if (currentHealth !== sharedState.health) {
                sharedState.health = currentHealth;
                world.setDynamicProperty(cloudKey, currentHealth);

                // Sync to online partners
                for (const other of players) {
                    if (other.id !== player.id) {
                        const otherHealth = other.getComponent("health");
                        if (otherHealth && otherHealth.currentValue !== currentHealth) {
                            if (currentHealth <= 0) {
                                other.kill();
                            } else {
                                otherHealth.setCurrentValue(currentHealth);
                            }
                        }
                    }
                }
                return; // one update per tick
            }

            // Sync from Cloud if state changed (offline partner was active)
            if (sharedState.health !== cloudHealth) {
                sharedState.health = cloudHealth;
                if (healthComp.currentValue !== cloudHealth && cloudHealth > 0) {
                    healthComp.setCurrentValue(cloudHealth);
                }
            }
        }
    },

    /**
     * Called when a player joins or status changes
     */
    onStatusChange(player, isMarried, coupleId) {
        if (!isMarried) return;
        const cloudKey = `zx:health_${coupleId}`;
        const cloudHealth = world.getDynamicProperty(cloudKey);
        
        if (cloudHealth !== undefined) {
            const healthComp = player.getComponent("health");
            if (healthComp && cloudHealth > 0) {
                healthComp.setCurrentValue(cloudHealth);
            }
        }
    }
};
