import { world } from "@minecraft/server";

export const MarriageEffects = {
    /**
     * Updates effect synchronization and saves to Cloud storage
     */
    update(players, coupleId, sharedState) {
        const cloudKey = `zx:effects_${coupleId}`;
        const cloudData = world.getDynamicProperty(cloudKey);
        const cloudEffects = cloudData ? JSON.parse(cloudData) : [];

        for (const player of players) {
            const currentEffects = player.getEffects().map(e => ({
                id: e.typeId,
                duration: e.duration,
                amplifier: e.amplifier,
                showParticles: e.showParticles
            }));

            // Compare with shared state (simple hash/count check)
            if (JSON.stringify(currentEffects) !== JSON.stringify(sharedState.effects)) {
                sharedState.effects = currentEffects;
                world.setDynamicProperty(cloudKey, JSON.stringify(currentEffects));

                // Sync to online partners
                for (const other of players) {
                    if (other.id !== player.id) {
                        other.runCommand("effect @s clear");
                        for (const eff of currentEffects) {
                            other.addEffect(eff.id, eff.duration, { amplifier: eff.amplifier, showParticles: eff.showParticles });
                        }
                    }
                }
                return;
            }

            // Sync from Cloud if offline partner was active
            if (JSON.stringify(sharedState.effects) !== JSON.stringify(cloudEffects)) {
                sharedState.effects = cloudEffects;
                player.runCommand("effect @s clear");
                for (const eff of cloudEffects) {
                    player.addEffect(eff.id, eff.duration, { amplifier: eff.amplifier, showParticles: eff.showParticles });
                }
            }
        }
    },

    /**
     * Called when a player joins or status changes
     */
    onStatusChange(player, isMarried, coupleId) {
        if (!isMarried) return;
        const cloudKey = `zx:effects_${coupleId}`;
        const cloudData = world.getDynamicProperty(cloudKey);
        
        if (cloudData) {
            const effects = JSON.parse(cloudData);
            player.runCommand("effect @s clear");
            for (const eff of effects) {
                if (eff.duration > 20) { // only apply if it has some time left
                    player.addEffect(eff.id, eff.duration, { amplifier: eff.amplifier, showParticles: eff.showParticles });
                }
            }
        }
    }
};
