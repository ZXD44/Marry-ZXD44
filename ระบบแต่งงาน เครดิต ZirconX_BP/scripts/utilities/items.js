import { GameMode, EquipmentSlot, ItemStack } from "@minecraft/server";

export function decrementStack(player, value = 1) {
  if (!player || value <= 0) return false;
  if (player.getGameMode() === GameMode.Creative) return;

  const equippable = player.getComponent("minecraft:equippable");
  if (!equippable) return false;
  
  const mainhand = equippable.getEquipmentSlot(EquipmentSlot.Mainhand);
  if (!mainhand.hasItem()) return false;
  
  if (player.getGameMode() === GameMode.Creative) return true;
  
  if (mainhand.amount < value) {
    return false;
  }
  
  if (mainhand.amount === value) {
    mainhand.setItem(undefined);
  } else {
    mainhand.amount -= value;
  }
  
  return true;
};

export function durabilityDamage(player, chance = 1.0) {
  if (player.getGameMode() === GameMode.Creative) return;

  const equippable = player.getComponent("minecraft:equippable");
  if (!equippable) return;

  const mainhand = equippable.getEquipmentSlot(EquipmentSlot.Mainhand);
  if (!mainhand.hasItem()) return;

  const itemStack = mainhand.getItem();
  const durability = itemStack.getComponent("minecraft:durability");
  if (!durability) return;

  const enchantable = itemStack.getComponent("minecraft:enchantable");
  const unbreakingLevel = enchantable?.getEnchantment("unbreaking")?.level ?? 0;

  const damageChance = durability.getDamageChance(unbreakingLevel) / 100;

  if (Math.random() <= chance) {
    if (Math.random() <= damageChance) {
      if (durability.damage >= durability.maxDurability) {
        mainhand.setItem(undefined);
        player.playSound("random.break");
      } else {
        durability.damage++;
        mainhand.setItem(itemStack);
      }
    }
  }
};

export function dropItem(player, block, item, amount = 1, ) {
  player.dimension.spawnItem(new ItemStack(item, amount), {x: block.x, y: block.y, z: block.z});
}

export function giveItem(player, item, amount = 1) {
  const container = player.getComponent("inventory").container;
  const leftover = container.addItem(new ItemStack(item, amount));
  if (leftover) {
    player.dimension.spawnItem(leftover, player.getHeadLocation());
  }
}