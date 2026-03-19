import { world, system, CommandPermissionLevel } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { openThreeOptionMenu } from "../dial";
import { dropInventory } from "./drop_inventory";
import { MarriageMoney } from "./marriage_money";

export const MarriageSystem = {
    pendingProposals: new Map(), // requester -> target

    init() {
        // ลงทะเบียนระบบคำสั่งตามแบบใหม่
        if (system.beforeEvents && system.beforeEvents.startup) {
            system.beforeEvents.startup.subscribe(e => {
                e.customCommandRegistry.registerCommand({
                    name: "zx:marry",
                    description: "เปิดระบบจัดการวิวาห์และชีวิตคู่",
                    permissionLevel: CommandPermissionLevel.Any
                }, ({ sourceEntity: sender }) => {
                    const player = world.getPlayers().find(p => p.id === sender.id);
                    if (player) {
                        system.run(() => {
                            this.showMainMenu(player);
                        });
                    }
                });
            });
        } else {
            console.warn("§cระบบคำสั่งไม่รองรับสำหรับเครื่องเซิร์ฟเวอร์เวอร์ชั่นนี้");
            
            world.beforeEvents.chatSend.subscribe((ev) => {
                const msg = ev.message;
                if (msg === "!marry") {
                    ev.cancel = true;
                    system.run(() => this.showMainMenu(ev.sender));
                }
            });
        }
    },

    showMainMenu(player) {
        const isMarried = this.isMarried(player.id);
        
        const form = new ActionFormData()
            .title("§l§dระบบแต่งงาน เครดิต ZirconX")
            .body(isMarried ? "§7จัดการความสัมพันธ์และสเตตัสร่วมกันของคุณที่นี่" : "§7ค้นหาคู่แท้เพื่อเริ่มต้นการแชร์ทุกสิ่งสู่กันและกัน\n\n§fสถานะปัจจุบัน: §bโสดสนิท");

        let hasPending = false;
        const optionsMap = [];
        if (isMarried) {
            const partnerId = this.getPartnerId(player.id);
            const allPlayers = world.getAllPlayers();
            const partner = allPlayers.find(p => p.id === partnerId);
            const partnerName = partner ? partner.name : "คู่รักที่กำลังออฟไลน์";
            form.body(`§fผูกสาบานไว้กับ: §d§l${partnerName}§r\n\n§e§l[!]§r §7คลังเก็บของ, พลังชีวิต, และความหิวของคุณแชร์ร่วมกันอย่างสมบูรณ์`);
            form.button("§c[x] §rยุติความสัมพันธ์ (หย่าร้าง)", "textures/ui/realdms_delete");
            optionsMap.push('divorce');
        } else {
            form.button("§b[+] §rส่งคำขอร่วมชีวิต (Propose)", "textures/ui/color_plus");
            optionsMap.push('propose');
            
            for (const [targetId, reqId] of this.pendingProposals.entries()) {
                if (targetId === player.id) {
                    hasPending = true;
                    break;
                }
            }
            if (hasPending) {
                form.button("§e[#] §rดูจดหมายรักที่ได้รับ", "textures/ui/mail");
                optionsMap.push('requests');
            }
        }

        form.button("§6[i] §rรายชื่อคู่รักทั้งหมด (Marriage List)", "textures/ui/icon_book_writable");
        optionsMap.push('list');

        form.button("§8[*] §rตั้งค่าระบบแชร์โลก (World Settings)", "textures/ui/settings_glyph_color_2x");
        optionsMap.push('settings');
        
        form.button("§7[<] §rปิดหน้าจอนี้", "textures/ui/cancel");
        optionsMap.push('close');

        form.show(player).then(response => {
            if (response.canceled) return;

            const action = optionsMap[response.selection];
            if (action === 'divorce') {
                this.showDivorceConfirmation(player);
            } else if (action === 'propose') {
                this.showProposeMenu(player);
            } else if (action === 'requests') {
                this.showProposalsMenu(player);
            } else if (action === 'settings') {
                openThreeOptionMenu(player);
            } else if (action === 'list') {
                this.showMarriageList(player);
            }
        });
    },

    showProposeMenu(player) {
        const availablePlayers = world.getAllPlayers().filter(p => !this.isMarried(p.id) && p.id !== player.id);
        
        if (availablePlayers.length === 0) {
            player.sendMessage("§cไม่มีใครโสดออนไลน์อยู่ในโลกนี้เลย...");
            return;
        }

        const playerNames = availablePlayers.map(p => p.name);

        const form = new ModalFormData()
            .title("§l§bPROPOSE §7(ขอแต่งงาน)")
            .dropdown("เลือกคนพิเศษที่คุณต้องการแชร์ชีวิตด้วย:", playerNames, { defaultValueIndex: 0 });

        form.show(player).then(response => {
            if (response.canceled) return;
            const targetIndex = response.formValues[0];
            const targetPlayer = availablePlayers[targetIndex];
            
            if (targetPlayer) {
                this.showProposeConfirmation(player, targetPlayer);
            }
        });
    },

    showProposeConfirmation(player, target) {
        const form = new ActionFormData()
            .title("§l§bCONFIRM PROPOSE §7(ยืนยันคำขอ)")
            .body(`§fคุณกำลังจะส่งคำขอร่วมชีวิตให้คุณ: §d§l${target.name}§r\n\n§e[!] เมื่อตอบรับแล้ว:§7\n- คุณทั้งคู่จะแชร์คลังเก็บของ พลังชีวิต และความหิวร่วมกัน\n- หากฝ่ายใดฝ่ายหนึ่งตาย อีกฝ่ายจะได้รับผลกระทบด้วย\n- คุณสามารถจัดการสถานะเหล่านี้ได้ในเมนูตั้งค่าภายหลัง`)
            .button("§b[+] ยืนยันคำขอแต่งงาน", "textures/ui/color_plus")
            .button("§7[<] ยกเลิก", "textures/ui/cancel");

        form.show(player).then(res => {
            if (res.canceled || res.selection === 1) {
                this.showProposeMenu(player);
                return;
            }
            this.propose(player, target.name);
        });
    },

    showDivorceConfirmation(player) {
        const form = new ActionFormData()
            .title("§l§cCONFIRM DIVORCE §7(ยืนยันการหย่า)")
            .body("§fคุณแน่ใจหรือไม่ว่าต้องการยุติความสัมพันธ์?\n\n§e[!] คำเตือน:§7\n- การแชร์ทรัพยากรจะสิ้นสุดลงทันที\n- ของในตัวจะถูกดรอปลงพื้นเพื่อป้องกันการปั๊มไอเทม\n- คุณจะไม่สามารถแชร์ค่าสถานะได้อีกจนกว่าจะแต่งครั้งใหม่")
            .button("§c[!] ยืนยันการหย่าร้าง", "textures/ui/realdms_delete")
            .button("§7[<] ยกเลิก", "textures/ui/cancel");

        form.show(player).then(res => {
            if (res.canceled || res.selection === 1) {
                this.showMainMenu(player);
                return;
            }
            this.divorce(player);
        });
    },

    showMarriageList(player) {
        const marriages = this.getMarriages();
        const form = new ActionFormData()
            .title("§l§6MARRIAGE LIST §7(รายชื่อคู่รัก)")
            .body(marriages.length === 0 ? "§cยังไม่มีใครแต่งงานกันในขณะนี้" : `§7มีคู่รักทั้งหมด §e${marriages.length}§7 คู่ ในดินแดนแห่งนี้:`);

        for (const m of marriages) {
            // ดึงชื่อจากข้อมูลที่เก็บไว้ หรือถ้าไม่มีให้พยายามหาคนออนไลน์
            const p1Name = m.p1Name || world.getAllPlayers().find(p => p.id === m.p1)?.name || "ผู้เล่นนิรนาม";
            const p2Name = m.p2Name || world.getAllPlayers().find(p => p.id === m.p2)?.name || "ผู้เล่นนิรนาม";
            
            form.button(`§d${p1Name} §7& §d${p2Name}\n§8ผูกสาบานรักร่วมกัน`, "textures/ui/filled_progress_bar_pink");
        }

        form.button("§7[<] กลับ", "textures/ui/cancel");

        form.show(player).then(res => {
            if (res.canceled || res.selection === marriages.length) {
                this.showMainMenu(player);
                return;
            }
        });
    },

    showProposalsMenu(player) {
        const requesterId = this.pendingProposals.get(player.id);
        if (!requesterId) {
            player.sendMessage("§cคุณไม่มีคำขอตกค้างอยู่");
            return;
        }

        const requester = world.getAllPlayers().find(p => p.id === requesterId);
        const reqName = requester ? requester.name : "ผู้เล่นนิรนาม";

        const form = new ActionFormData()
            .title("§l§ePROPOSAL §7(จดหมายรัก)")
            .body(`§fคุณได้รับคำชวนร่วมชีวิตจากคุณ: §d§l${reqName}§r\n\n§7คุณพร้อมที่จะเดินบนเส้นทางเดียวกันกับเขาหรือไม่?`)
            .button("§a[v] §rตกลง (Accept)", "textures/ui/realms_slot_check")
            .button("§c[x] §rไม่พร้อม (Decline)", "textures/ui/realms_red_x");

        form.show(player).then(response => {
            if (response.canceled) return;
            if (response.selection === 0) {
                this.acceptProposal(player);
            } else if (response.selection === 1) {
                this.declineProposal(player);
            }
        });
    },

    getMarriages() {
        const data = world.getDynamicProperty("zx:marriages");
        if (!data) return [];
        try {
            return JSON.parse(data);
        } catch (e) {
            return [];
        }
    },

    saveMarriages(marriages) {
        world.setDynamicProperty("zx:marriages", JSON.stringify(marriages));
    },

    isMarried(playerId) {
        const marriages = this.getMarriages();
        return marriages.some(m => m.p1 === playerId || m.p2 === playerId);
    },

    getPartnerId(playerId) {
        const marriages = this.getMarriages();
        const marriage = marriages.find(m => m.p1 === playerId || m.p2 === playerId);
        if (marriage) {
            return marriage.p1 === playerId ? marriage.p2 : marriage.p1;
        }
        return null;
    },

    getPartner(player) {
        const pId = this.getPartnerId(player.id);
        if (!pId) return null;
        return world.getAllPlayers().find(p => p.id === pId);
    },

    propose(player, targetName) {
        if (this.isMarried(player.id)) {
            player.sendMessage("§cคุณมีคู่ครองอยู่แล้ว ไม่สามารถขอซ้อนได้!");
            return;
        }

        const target = world.getAllPlayers().find(p => p.name === targetName);
        if (!target) {
            player.sendMessage(`§cดูเหมือนเป้าหมาย ${targetName} จะออกจากโลกไปแล้ว`);
            return;
        }

        if (target.id === player.id) {
            player.sendMessage("§cรักตัวเองน่ะดีแล้ว แต่ใช้ระบบนี้ไม่ได้!");
            return;
        }

        if (this.isMarried(target.id)) {
            player.sendMessage(`§c${target.name} ไม่โสดแล้ว เสียใจด้วยนะ!`);
            return;
        }

        this.pendingProposals.set(target.id, player.id);
        player.sendMessage("§e[!] §fส่งคำขอแต่งงานให้คุณ §b" + target.name + "§f เรียบร้อยแล้ว!");
        target.sendMessage("§d[วิวาห์] §fคุณ §b" + player.name + "§f มอบคำขอร่วมชีวิตให้คุณ! พิมพ์ §a/zx:marry§f เพื่อตอบรับ");
    },

    acceptProposal(player) {
        const requesterId = this.pendingProposals.get(player.id);
        if (!requesterId) return;

        const requester = world.getAllPlayers().find(p => p.id === requesterId);
        if (!requester) {
            player.sendMessage("§cดูเหมือนคนขอจะหนีงานแต่ง (ออฟไลน์) ไปเสียแล้ว... รอเขาออนไลน์ก่อนนะ");
            return;
        }

        const marriages = this.getMarriages();
        marriages.push({ 
            p1: requesterId, 
            p1Name: requester?.name || "ผู้เล่นนิรนาม", 
            p2: player.id, 
            p2Name: player.name 
        });
        this.saveMarriages(marriages);
        
        this.pendingProposals.delete(player.id);

        // รวมเงินเมื่อแต่งงาน (Joint Account)
        const coupleId = `${requesterId}_${player.id}`;
        const totalMoney = MarriageMoney.getMoney(requester) + MarriageMoney.getMoney(player);
        MarriageMoney.setMoney(requester, totalMoney);
        MarriageMoney.setMoney(player, totalMoney);
        world.setDynamicProperty(`zx:money_${coupleId}`, totalMoney);

        world.sendMessage("§d[!] §fยินดีกับคู่กิ่งทองใบหยกคู่ใหม่! §l" + (requester?.name ?? "???") + "§r §dและ §l" + player.name + "§r §dได้เริ่มชีวิตคู่ร่วมกันแล้ว!");
    },

    declineProposal(player) {
        this.pendingProposals.delete(player.id);
        player.sendMessage("§eคุณตัดสินใจปฏิเสธคำขอแต่งงานไป...");
    },

    divorce(player) {
        const partnerId = this.getPartnerId(player.id);
        if (!partnerId) return;

        const partner = world.getAllPlayers().find(p => p.id === partnerId);

        // จัดการเรื่องไอเทม (ถ้าเปิดแชร์คลังไว้)
        const isSharingInv = world.getDynamicProperty("zx:shared_inventory") === true;
        if (isSharingInv) {
            // ดรอปของจากตัวผู้กดหย่า เพื่อคืนทรัพยากรสู่โลก
            dropInventory(player);
            player.runCommand("clear @s");

            // ล้างตัวของคู่รัก (ป้องกันการปั๊มไอเทมเพราะตอนแชร์มี 1 ชุด พอเลิกแชร์จะมี 2 ชุด)
            if (partner) {
                partner.runCommand("clear @s");
                partner.setDynamicProperty("zx:shared_inventory", false);
            }
            player.setDynamicProperty("zx:shared_inventory", false);
        }

        const marriages = this.getMarriages();
        const currentMarriage = marriages.find(m => m.p1 === player.id || m.p2 === player.id);
        const coupleId = currentMarriage ? `${currentMarriage.p1}_${currentMarriage.p2}` : null;
        if (coupleId && world.getDynamicProperty("zx:shared_money")) {
            const currentTotal = world.getDynamicProperty(`zx:money_${coupleId}`) ?? (MarriageMoney.getMoney(player) + (partner ? MarriageMoney.getMoney(partner) : 0));
            const splitMoney = Math.floor(currentTotal / 2);
            
            MarriageMoney.setMoney(player, splitMoney);
            if (partner) {
                MarriageMoney.setMoney(partner, splitMoney);
            } else {
                // Store split for offline partner
                world.setDynamicProperty(`zx:pending_split_${partnerId}`, splitMoney);
            }
            
            world.setDynamicProperty(`zx:money_${coupleId}`, undefined); // ลบยอดเงินกลางออก
        }

        const updated = marriages.filter(m => !(m.p1 === player.id || m.p2 === player.id));
        this.saveMarriages(updated);

        player.sendMessage("§eยุติความสัมพันธ์เรียบร้อย การแชร์ทุกอย่างถูกยกเลิกแล้ว");
        if (partner) {
            partner.sendMessage(`§c[!] ${player.name} ได้ดำเนินการหย่าร้างกับคุณแล้ว สัญญาแชร์ชีวิตสิ้นสุดลง`);
        }
        world.sendMessage("§8[!] §fเส้นทางรักถึงที่สิ้นสุด! " + player.name + " ได้แยกทางกับคนรักแล้ว...");
    },

    getOnlineCouples() {
        const marriages = this.getMarriages();
        const couples = [];
        const allPlayers = world.getAllPlayers();

        for (const m of marriages) {
            const p1 = allPlayers.find(p => p.id === m.p1);
            const p2 = allPlayers.find(p => p.id === m.p2);
            
            if (p1 || p2) { // Allow sync even if only one is online
                const onlinePlayers = [];
                if (p1) onlinePlayers.push(p1);
                if (p2) onlinePlayers.push(p2);

                couples.push({
                    coupleId: `${m.p1}_${m.p2}`,
                    players: onlinePlayers
                });
            }
        }

        return couples;
    }
};
