import { world } from "@minecraft/server";

export const MarriageMoney = {
    objectiveId: "money",

    /**
     * Get player's current money from scoreboard
     */
    getMoney(player) {
        const objective = world.scoreboard.getObjective(this.objectiveId);
        if (!objective) return 0;
        try {
            // Using player entity directly resolves undefined scoreboardIdentity errors
            return objective.getScore(player) ?? 0;
        } catch (e) {
            return 0;
        }
    },

    /**
     * Set player's money on scoreboard
     */
    setMoney(player, value) {
        const objective = world.scoreboard.getObjective(this.objectiveId);
        if (!objective) {
            world.scoreboard.addObjective(this.objectiveId, "money");
        }
        const obj = world.scoreboard.getObjective(this.objectiveId);
        // Pass player entity to implicitly acquire or create ScoreboardIdentity
        obj.setScore(player, Math.floor(value));
    },

    /**
     * Runs every tick in main.js
     * Syncs money between online couple and the "Cloud Storage"
     */
    update(players, coupleId, sharedState) {
        const cloudKey = `zx:money_${coupleId}`;
        let cloudBalance = world.getDynamicProperty(cloudKey) ?? 0;

        for (const player of players) {
            const currentBalance = this.getMoney(player);

            // If player's balance changed (locally), update everything
            if (currentBalance !== sharedState.money) {
                sharedState.money = currentBalance;
                world.setDynamicProperty(cloudKey, currentBalance);

                // Sync to online partner
                for (const other of players) {
                    if (other.id !== player.id) {
                        this.setMoney(other, currentBalance);
                    }
                }
                return; // One update per tick
            }

            // If local state doesn't match cloud (could happen if partner was online alone)
            if (sharedState.money !== cloudBalance) {
                sharedState.money = cloudBalance;
                this.setMoney(player, cloudBalance);
            }
        }
    },

    /**
     * Called when players join or change marriage status
     */
    onStatusChange(player, isMarried, coupleId) {
        // Handle pending split (from divorce while offline)
        const pendingSplitKey = `zx:pending_split_${player.id}`;
        const pendingSplit = world.getDynamicProperty(pendingSplitKey);
        if (pendingSplit !== undefined) {
            this.setMoney(player, pendingSplit);
            world.setDynamicProperty(pendingSplitKey, undefined);
        }

        if (!isMarried) return;

        const cloudKey = `zx:money_${coupleId}`;
        const cloudBalance = world.getDynamicProperty(cloudKey);
        
        if (cloudBalance !== undefined) {
             this.setMoney(player, cloudBalance);
        }
    }
};
