import {system, world} from "@minecraft/server";

system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
        let raycast = player.getBlockFromViewDirection({
            "maxDistance" : 10
        });
        if (raycast === undefined || !raycast) {
            player.runCommand('tag @s remove looking_close');
            continue;
        } else {
            player.runCommand('tag @s add looking_close');
        }
    }
}, 1);