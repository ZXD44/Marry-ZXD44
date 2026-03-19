import { system, world, GameMode } from "@minecraft/server";
import { decrementStack, dropItem } from "../utilities/items";

//change these "zx:x" with your correct namespace or if your completely renamed the state/tag
const double = "zx:double"; 
const tag = "zx:slab"; 

world.beforeEvents.playerInteractWithBlock.subscribe((eventData) => {
    const { block, blockFace, player, itemStack } = eventData;

    const blockId = block.typeId;
    const itemId = itemStack?.typeId;
    const doubleState = block.permutation.getState(double);
    const verticalHalf = block.permutation.getState("minecraft:vertical_half");

    if (!itemId) return;
    
    let toPlay = "use.stone";
    if (itemId.includes("planks") || itemId.includes("wood")) toPlay = "dig.wood";
    
    if (blockId === itemId && doubleState === false && 
        ((blockFace === "Up" && verticalHalf === "bottom") || blockFace === "Down" && verticalHalf === "top")
    ) {
        eventData.cancel = true;
        system.run(() => {
            decrementStack(player)
            block.setPermutation(block.permutation.withState(double, true));
            block.setWaterlogged(false);
            block.dimension.playSound(toPlay, block.center());
        });
    } else {
        let target;
        switch(blockFace) {
            case "Up": target = block.above(); break;
            case "Down": target = block.below(); break;
            case "North": target = block.north(); break;
            case "South": target = block.south(); break;
            case "East": target = block.east(); break;
            case "West": target = block.west(); break;
        }
        if (!target) return;
        if (target.typeId === itemId && target.permutation.getState(double) === false) {
            system.run(() => {
                decrementStack(player)
                target.setPermutation(target.permutation.withState(double, true));
                target.setWaterlogged(false);
                block.dimension.playSound(toPlay, target.center());
            });
        }
    }
});

world.beforeEvents.playerBreakBlock.subscribe(eventData => {
    const { block, player } = eventData;
    const blockId = block.typeId
  	if (block.hasTag(tag) && block.permutation.getState(double) === true && player.getGameMode() === GameMode.Survival) {
  	    system.run(() => dropItem(player, block, blockId));
  	}
});

world.beforeEvents.explosion.subscribe((eventData) => {
    const impactedBlocks = eventData.getImpactedBlocks();
    const updatedPositions = new Set();
    
    for (const block of impactedBlocks) {
        const blockId = block.typeId;
        if (block.hasTag(tag) && block.permutation.getState(double) === true) {
            system.run(() => dropItem(block, block, blockId));
        }
    }
});