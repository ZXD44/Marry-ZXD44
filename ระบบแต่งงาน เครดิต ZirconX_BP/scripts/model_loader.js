import { system, world } from "@minecraft/server";

const RENDER_DIST_CHUNKS = 1;
const RENDER_INTERVAL = 5;
const CHUNK_LOAD_INTERVAL = 100; // in ticks

// Map<chunkKey, lastTick>
const chunkCache = new Map();

function getChunkKey(chunkX, chunkZ) {
    return `${chunkX}_${chunkZ}`;
}

function shouldLoadChunk(chunkKey, currentTick) {
    const lastTick = chunkCache.get(chunkKey) ?? -Infinity;
    if (currentTick - lastTick >= CHUNK_LOAD_INTERVAL / RENDER_INTERVAL) {
        chunkCache.set(chunkKey, currentTick);
        return true;
    }
    return false;
}

function load_in_chunk(player, chunkX, chunkZ) {
    const safe_chunk_x = chunkX.toString().replace('-', '_');
    const safe_chunk_z = chunkZ.toString().replace('-', '_');
    player.runCommand(`function assets/chunks/${safe_chunk_x}_${safe_chunk_z}`);
}

let tick = 0;

system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
        if (player.dimension.id !== "minecraft:overworld") continue;

        const playerChunkX = Math.floor(player.location.x / 16);
        const playerChunkZ = Math.floor(player.location.z / 16);

        for (let dx = -RENDER_DIST_CHUNKS; dx <= RENDER_DIST_CHUNKS; dx++) {
            for (let dz = -RENDER_DIST_CHUNKS; dz <= RENDER_DIST_CHUNKS; dz++) {
                const chunkX = playerChunkX + dx;
                const chunkZ = playerChunkZ + dz;
                const chunkKey = getChunkKey(chunkX, chunkZ);

                if (shouldLoadChunk(chunkKey, tick)) {
                    load_in_chunk(player, chunkX, chunkZ);
                }
            }
        }
    }

    tick++;
}, RENDER_INTERVAL);
