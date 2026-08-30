import Phaser from "phaser";

const TUBE_CAPACITY = 4;
const COLORS = [0xff4d4d, 0x4d94ff, 0x4dff88, 0xffd24d]; // red, blue, green, yellow

type Tube = number[]; // stack of color indices, last = top

function generateLevel(): Tube[] {
  const pool: number[] = [];
  COLORS.forEach((_, colorIdx) => {
    for (let i = 0; i < TUBE_CAPACITY; i++) pool.push(colorIdx);
  });
  // shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const tubes: Tube[] = [];
  for (let t = 0; t < COLORS.length; t++) {
    tubes.push(pool.splice(0, TUBE_CAPACITY));
  }
  tubes.push([]); // 1 extra empty tube (5 tubes total, 4 colors)
  return tubes;
}

export class GameScene extends Phaser.Scene {
  private tubes: Tube[] = [];
  private selectedTube: number | null = null;
  private tubeGraphics: Phaser.GameObjects.Graphics[] = [];
  private tubeHitZones: Phaser.GameObjects.Zone[] = [];
  private winText?: Phaser.GameObjects.Text;

  private tubeWidth = 60;
  private tubeHeight = 220;
  private tubeGap = 20;
  private tubeTopY = 300;

  constructor() {
    super("GameScene");
  }

  create() {
    this.tubes = generateLevel();
    this.selectedTube = null;

    this.add.text(195, 100, "Water Sort", {
      fontSize: "32px",
      color: "#ffffff",
    }).setOrigin(0.5);

    this.buildTubes();
  }

  private tubeX(index: number) {
    const totalWidth =
      this.tubes.length * this.tubeWidth + (this.tubes.length - 1) * this.tubeGap;
    const startX = 195 - totalWidth / 2;
    return startX + index * (this.tubeWidth + this.tubeGap) + this.tubeWidth / 2;
  }

  private buildTubes() {
    // clear old
    this.tubeGraphics.forEach((g) => g.destroy());
    this.tubeHitZones.forEach((z) => z.destroy());
    this.tubeGraphics = [];
    this.tubeHitZones = [];

    this.tubes.forEach((tube, i) => {
      const g = this.add.graphics();
      this.drawTube(g, i, tube);
      this.tubeGraphics.push(g);

      const x = this.tubeX(i);
      const zone = this.add
        .zone(x, this.tubeTopY + this.tubeHeight / 2, this.tubeWidth + 20, this.tubeHeight + 20)
        .setInteractive();
      zone.on("pointerdown", () => this.onTubeTap(i));
      this.tubeHitZones.push(zone);
    });
  }

  private drawTube(g: Phaser.GameObjects.Graphics, index: number, tube: Tube) {
    g.clear();
    const x = this.tubeX(index);
    const top = this.tubeTopY;
    const slotHeight = this.tubeHeight / TUBE_CAPACITY;

    // outline (highlight if selected)
    const strokeColor = this.selectedTube === index ? 0xffffff : 0x666666;
    const strokeWidth = this.selectedTube === index ? 4 : 2;
    g.lineStyle(strokeWidth, strokeColor, 1);
    g.strokeRoundedRect(
      x - this.tubeWidth / 2,
      top,
      this.tubeWidth,
      this.tubeHeight,
      10
    );

    // water segments, drawn from bottom up
    tube.forEach((colorIdx, slot) => {
      const y = top + this.tubeHeight - (slot + 1) * slotHeight;
      g.fillStyle(COLORS[colorIdx], 1);
      g.fillRect(x - this.tubeWidth / 2 + 4, y + 2, this.tubeWidth - 8, slotHeight - 4);
    });
  }

  private onTubeTap(index: number) {
    if (this.winText) return; // game already won

    if (this.selectedTube === null) {
      if (this.tubes[index].length > 0) {
        this.selectedTube = index;
        this.buildTubes();
      }
      return;
    }

    if (this.selectedTube === index) {
      // deselect
      this.selectedTube = null;
      this.buildTubes();
      return;
    }

    const moved = this.tryPour(this.selectedTube, index);
    this.selectedTube = null;
    this.buildTubes();

    if (moved) this.checkWin();
  }

  private tryPour(fromIdx: number, toIdx: number): boolean {
    const from = this.tubes[fromIdx];
    const to = this.tubes[toIdx];
    if (from.length === 0) return false;
    if (to.length >= TUBE_CAPACITY) return false;

    const topColor = from[from.length - 1];
    if (to.length > 0 && to[to.length - 1] !== topColor) return false;

    // count how many consecutive same-color units are on top of "from"
    let count = 0;
    for (let i = from.length - 1; i >= 0; i--) {
      if (from[i] === topColor) count++;
      else break;
    }
    const space = TUBE_CAPACITY - to.length;
    const moveCount = Math.min(count, space);

    for (let i = 0; i < moveCount; i++) {
      to.push(from.pop()!);
    }
    return moveCount > 0;
  }

  private checkWin() {
    const solved = this.tubes.every(
      (tube) =>
        tube.length === 0 ||
        (tube.length === TUBE_CAPACITY && tube.every((c) => c === tube[0]))
    );
    if (solved) {
      this.winText = this.add
        .text(195, 680, "🎉 Solved!", {
          fontSize: "36px",
          color: "#ffffff",
        })
        .setOrigin(0.5);
    }
  }
}

