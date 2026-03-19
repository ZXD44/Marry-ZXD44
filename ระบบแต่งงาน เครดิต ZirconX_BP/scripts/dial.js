import { ActionFormData } from "@minecraft/server-ui";
import { world, system } from "@minecraft/server";
import { dropInventory } from "./shared/drop_inventory";

/**
 * Entry point: shows a simple menu with two choices:
 * - Settings (the original toggle menu)
 * - Information (static info page)
 */
export function openSharedMainMenu(player) {
  const form = new ActionFormData();
  form.title("ระบบแต่งงาน เครดิต ZirconX");
  form.button("การตั้งค่า (Settings)", "textures/ui/settings_glyph_color_2x");
  form.button("ข้อมูลระบบ (Information)", "textures/ui/icon_book_writable");

  form.show(player).then((res) => {
    if (res.canceled) return;
    if (res.selection === 0) {
      openThreeOptionMenu(player);
    } else if (res.selection === 1) {
      openSharedInfo(player);
    }
  });
}

/**
 * Information page
 */
export function openSharedInfo(player) {
  const form = new ActionFormData();
  form.title("ข้อมูลระบบแต่งงาน เครดิต ZirconX");

  form.body(
    "ยินดีต้อนรับสู่ระบบแต่งงาน (Marriage System) ที่สร้างโดย ZirconX!\n\n" +
    "ในโลกนี้ คุณสามารถเชื่อมคลังเก็บของ พลังชีวิต ความหิว และเอฟเฟกต์เข้ากับผู้เล่นอื่น (คู่แต่งงานของคุณ) ได้ หากคนหนึ่งเก็บไอเทม ทุกคนจะได้ด้วย หากถูกโจมตี ทุกคนก็จะโดนเช่นกัน!\n\n" +
    "เพลิดเพลินกับการผจญภัยแบบเชื่อมโยงกันได้เลย!\n\n" +
    "คุณสามารถจัดการการตั้งค่าได้ในเมนูก่อนหน้านี้"
  );

  form.button("< กลับหน้าหลัก");

  form.show(player).then((res) => {
    if (res.canceled) return;
    openSharedMainMenu(player);
  });
}

/**
 * Original settings menu (unchanged behavior)
 */
export function openThreeOptionMenu(player) {
  const form = new ActionFormData();
  form.title("ตั้งค่าระบบแต่งงาน (Marriage Settings)");

  // Define each option: property name, display text, and icon path
  const options = [
    { text: "แชร์คลังสิ่งของ", prop: "shared_inventory", icon: "textures/ui/inventory_icon" },
    { text: "แชร์พลังชีวิต", prop: "shared_health", icon: "textures/ui/heart_icon" },
    { text: "แชร์สถานะ (Effects)", prop: "shared_effects", icon: "textures/ui/strength_effect" },
    { text: "แชร์ความหิว", prop: "shared_hunger", icon: "textures/ui/hunger_icon" },
    { text: "แชร์กระเป๋าตังค์ (Money)", prop: "shared_money", icon: "textures/ui/coin_icon" }
  ];

  // Add a button for each, coloring its label green (enabled) or red (disabled),
  // and showing "(Enabled)" or "(Disabled)" on the next line.
  for (const { prop, text, icon } of options) {
    const enabled = world.getDynamicProperty(`zx:${prop}`) === true;
    const colorCode = enabled ? "§2" : "§4";
    const stateLabel = enabled ? "(เปิดใช้งาน)" : "(ปิดการใช้งาน)";
    form.button(`${colorCode}${text}\n${stateLabel}`, icon);
  }

  form.button("< ทำการปิดหน้าต่างนี้");

  form.show(player).then((response) => {
    if (response.canceled) return;

    // Back button
    if (response.selection === options.length) {
      return;
    }

    // Grab the chosen option
    const { prop, text } = options[response.selection];

    // Toggle its dynamic property
    const currently = world.getDynamicProperty(`zx:${prop}`) === true;
    const nextState = !currently;
    world.setDynamicProperty(`zx:${prop}`, nextState);

    // If turning OFF shared inventory -> drop the initiator's items so partners can re-own their own
    if (prop === "shared_inventory" && !nextState) {
        dropInventory(player);
        for (const otherP of world.getAllPlayers()) {
            if (otherP.id !== player.id) {
                otherP.runCommand("clear @s");
            }
        }
    }

    // Mirror setting on each player for easy access
    for (const p of world.getAllPlayers()) {
      p.setDynamicProperty(`zx:${prop}`, nextState);
    }

    // Send feedback
    const colorCode = nextState ? "§2" : "§4";
    const stateLabel = nextState ? "(เปิดทำงาน)" : "(ปิดทำงาน)";
    world.sendMessage(`${colorCode}${text} ${stateLabel}`);
    system.run(() => openThreeOptionMenu(player));
  });
}
