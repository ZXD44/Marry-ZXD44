import {system, world} from "@minecraft/server";
import {MarriageInventory} from "./shared/marriage_inventory";
import {MarriageEffects} from "./shared/marriage_effects";
import {MarriageHealth} from "./shared/marriage_health";
import "distance_renderer";
import {MarriageHunger} from "./shared/marriage_hunger";
import {MarriageMoney} from "./shared/marriage_money";
import {MarriageSystem} from "./shared/marriage_system";

MarriageSystem.init();

const coupleStates = new Map();

function startSharedSystems() {
    // Fast Tick (Every 2 ticks): Health, Effects, Hunger
    system.runInterval(() => {
        const couples = MarriageSystem.getOnlineCouples();
        for (const couple of couples) {
            const { coupleId, players } = couple;
            let state = coupleStates.get(coupleId);
            if (!state) {
                state = { inventories: [], health: undefined, hunger: undefined, effects: undefined, money: undefined };
                coupleStates.set(coupleId, state);
            }

            if (world.getDynamicProperty("zx:shared_health")) MarriageHealth.update(players, coupleId, state);
            if (world.getDynamicProperty("zx:shared_effects")) MarriageEffects.update(players, coupleId, state);
            if (world.getDynamicProperty("zx:shared_hunger")) MarriageHunger.update(players, coupleId, state);
        }
    }, 2);

    // Medium Tick (Every 10 ticks): Inventory
    system.runInterval(() => {
        const couples = MarriageSystem.getOnlineCouples();
        for (const player of world.getAllPlayers()) {
            MarriageInventory.detectJoinGlitch(player, MarriageSystem.isMarried(player.id));
        }
        for (const couple of couples) {
            const { coupleId, players } = couple;
            let state = coupleStates.get(coupleId);
            if (state && world.getDynamicProperty("zx:shared_inventory")) {
                MarriageInventory.update(players, coupleId, state);
            }
        }
    }, 10);

    // Slow Tick (Every 40 ticks): Money
    system.runInterval(() => {
        const couples = MarriageSystem.getOnlineCouples();
        for (const couple of couples) {
            const { coupleId, players } = couple;
            let state = coupleStates.get(coupleId);
            if (state && world.getDynamicProperty("zx:shared_money")) {
                MarriageMoney.update(players, coupleId, state);
            }
        }
    }, 40);
}

system.afterEvents.scriptEventReceive.subscribe((ev) => {
    if (ev.id === "zx:setup_world") {
        world.setDynamicProperty("zx:shared_inventory", true);
        world.setDynamicProperty("zx:shared_health", true);
        world.setDynamicProperty("zx:shared_effects", true);
        world.setDynamicProperty("zx:shared_hunger", true);
        world.setDynamicProperty("zx:shared_money", true);
    }
});


system.runInterval(() => {
    const deathTimer = world.getDynamicProperty("zx:death_timer") ?? 0;
    if (deathTimer > 0) {
        world.setDynamicProperty("zx:death_timer", deathTimer - 1);
    }

}, 1);

world.afterEvents.entityDie.subscribe(event => {
    const deathTimer = world.getDynamicProperty("zx:death_timer") ?? 0;
    if (world.getDynamicProperty("zx:shared_health") && event.deadEntity.typeId === "minecraft:player" && deathTimer === 0) {
        const partner = MarriageSystem.getPartner(event.deadEntity);
        if (partner) {
            partner.kill();
            world.setDynamicProperty("zx:death_timer", 20);
        }
    }
});

startSharedSystems();

world.afterEvents.playerSpawn.subscribe((eventData) => {
    let {player, initialSpawn} = eventData;
    if (!initialSpawn) {
        return;
    }

    player.sendMessage("§e[ระบบแต่งงาน เครดิต ZirconX] §fยินดีต้อนรับ! คุณสามารถใช้คำสั่ง §a/zx:marry§f เพื่อเปิดเมนูแต่งงานแชร์ของกับคู่รักของคุณได้เลย! ✨");

    // On first join this session, restore world settings from the player's
    // mirrored dynamic properties if the world-level ones were wiped.
    const properties = ["shared_inventory", "shared_health", "shared_effects", "shared_hunger", "shared_money"];
    for (const prop of properties) {
        const key = `zx:${prop}`;
        if (world.getDynamicProperty(key) === undefined) {
            const playerValue = player.getDynamicProperty(key);
            world.setDynamicProperty(key, playerValue !== undefined ? playerValue : true);
        }
    }

    // Offline checks
    const isMarried = MarriageSystem.isMarried(player.id);
    let coupleId = undefined;
    if (isMarried) {
        const m = MarriageSystem.getMarriages().find(m => m.p1 === player.id || m.p2 === player.id);
        if (m) coupleId = `${m.p1}_${m.p2}`;
    }

    // Always check money for pending splits, even if not married anymore
    MarriageMoney.onStatusChange(player, isMarried, coupleId);

    if (isMarried && coupleId) {
         MarriageInventory.onStatusChange(player, true, coupleId);
         MarriageHealth.onStatusChange(player, true, coupleId);
         MarriageHunger.onStatusChange(player, true, coupleId);
         MarriageEffects.onStatusChange(player, true, coupleId);
    }
});