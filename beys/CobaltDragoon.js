const Beyblade = require("./Beyblade.js");

// Custom bey (left spin, Attack). Not in any spawn list in index.js, so it never drops randomly. Give it with ;gift.
class CobaltDragoon extends Beyblade {
  constructor(firstOwner, id) {
    super(
      "Cobalt Dragoon [Metal Coat: Black]",
      "Attack",
      "https://raw.githubusercontent.com/ActuallyXLord/beycord2/dev/CobaltDragoon.png",
      firstOwner,
      id
    );
    const say = (logger, text) => { try { if (logger && typeof logger.add === "function") logger.add(text); } catch (e) {} };

    // Special, two stages behind one slot (the engine only uses specials[0]):
    //  - 2+ energy: Dragonic Break. Good damage and shakes the opponent's stability. Costs 2.
    //  - 4+ energy: Dragonic Break: Infinite. Much stronger version, also drains a little stamina. Costs 4.
    this.specials = [{
      name: "Dragonic Break / Dragonic Break: Infinite",
      requires: function (e, t, s) { return e.sp >= 2; },
      execute: function (e, t, s) {
        const lvl = e.lvl || 1;
        if (e.sp >= 4) {
          const dmg = Math.round(165 + lvl * 1.1);
          const drain = Math.min(1, Math.max(0, t.stamina));
          t.hp -= dmg;
          t.stability -= 38;
          t.stamina -= drain;
          e.sp -= 4;
          say(s, `[${e.username}] Cobalt Dragoon unleashed **Dragonic Break: Infinite**! ${dmg} damage, the opponent's stability is shattered and ${drain.toFixed(1)} stamina is torn away.`);
        } else {
          const dmg = Math.round(70 + lvl * 0.5);
          t.hp -= dmg;
          t.stability -= 18;
          e.sp -= 2;
          say(s, `[${e.username}] Cobalt Dragoon used **Dragonic Break** for ${dmg} damage and shook the opponent's stability.`);
        }
      }
    }];

    // Passive: Spin Equalization. Only active while Cobalt Dragoon's own stamina is below 1.4 and the opponent has more.
    // It pulls half of the gap over to itself (at least 0.5, at most 2). Otherwise it plays like a plain left-spin Attack type.
    this.passives = [{
      name: "Spin Equalization",
      requires: function (e, t, s) { return e.stamina < 1.4 && t.stamina > e.stamina; },
      execute: function (e, t, s) {
        const gap = t.stamina - e.stamina;
        const stolen = Math.min(t.stamina, Math.min(2, Math.max(0.5, gap / 2)));
        t.stamina -= stolen;
        e.stamina = Math.min(10, e.stamina + stolen);
        say(s, `[${e.username}] Cobalt Dragoon evened out the spin with **Spin Equalization**, stealing ${stolen.toFixed(1)} stamina.`);
      },
      cd: 6000
    }];

    this.modes = [];
    this.sd = 1;
    this.sdchangable = false;
    this.aliases = ["cobalt", "cobaltdragoon"];
  }
}

module.exports = CobaltDragoon;
