
import Phaser from 'phaser';

export type MemoryStats = {
  score: number;
  level: number;
  bestLevel: number;
  completedRounds: number;
};

export class MemoryScene extends Phaser.Scene {
  private onStats: (stats: MemoryStats) => void;
  private onFinish: (stats: MemoryStats) => void;

  private sequence: number[] = [];
  private playerSequence: number[] = [];

  private tiles: Phaser.GameObjects.Rectangle[] = [];

  private score = 0;
  private level = 1;
  private bestLevel = 1;
  private completedRounds = 0;

  private isShowingSequence = false;
  private acceptingInput = false;
  private gameFinished = false;

  private statusText?: Phaser.GameObjects.Text;
  private levelText?: Phaser.GameObjects.Text;

  private readonly gridSize = 3;
  private readonly tileSize = 90;
  private readonly tileGap = 14;

  private readonly normalColor = 0x123047;
  private readonly activeColor = 0x22d3ee;
  private readonly correctColor = 0x42ff9e;

  constructor(
    onStats: (stats: MemoryStats) => void,
    onFinish: (stats: MemoryStats) => void
  ) {
    super({ key: 'MemoryScene' });

    this.onStats = onStats;
    this.onFinish = onFinish;
  }

  create() {
    this.cameras.main.setBackgroundColor('#080b18');

    this.sequence = [];
    this.playerSequence = [];
    this.tiles = [];

    this.score = 0;
    this.level = 1;
    this.bestLevel = 1;
    this.completedRounds = 0;

    this.isShowingSequence = false;
    this.acceptingInput = false;
    this.gameFinished = false;

    this.createInterface();
    this.createGrid();

    this.emitStats();

    this.time.delayedCall(1000, () => {
      this.startRound();
    });

    this.events.once('shutdown', this.cleanup, this);
  }

  private createInterface() {
    this.levelText = this.add.text(
      this.scale.width / 2,
      45,
      'LEVEL 1',
      {
        fontFamily: 'Orbitron, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#22d3ee'
      }
    );

    this.levelText.setOrigin(0.5);

    this.statusText = this.add.text(
      this.scale.width / 2,
      90,
      'WATCH THE SEQUENCE!',
      {
        fontFamily: 'Rajdhani, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#ffffff'
      }
    );

    this.statusText.setOrigin(0.5);
  }

  private createGrid() {
    const totalSize =
      this.gridSize * this.tileSize +
      (this.gridSize - 1) * this.tileGap;

    const startX = (this.scale.width - totalSize) / 2;
    const startY = (this.scale.height - totalSize) / 2 + 40;

    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const index = row * this.gridSize + col;

        const x =
          startX + col * (this.tileSize + this.tileGap) +
          this.tileSize / 2;

        const y =
          startY + row * (this.tileSize + this.tileGap) +
          this.tileSize / 2;

        const tile = this.add.rectangle(
          x,
          y,
          this.tileSize,
          this.tileSize,
          this.normalColor
        );

        tile.setStrokeStyle(2, 0x22d3ee, 0.7);
        tile.setInteractive({ useHandCursor: true });

        tile.on('pointerdown', () => {
          this.handleTileClick(index);
        });

        tile.on('pointerover', () => {
          if (this.acceptingInput) {
            tile.setStrokeStyle(3, 0xffffff, 1);
          }
        });

        tile.on('pointerout', () => {
          tile.setStrokeStyle(2, 0x22d3ee, 0.7);
        });

        this.tiles.push(tile);
      }
    }
  }

  private startRound() {
    if (this.gameFinished) return;

    this.playerSequence = [];

    // Add one new random tile to the sequence.
    const nextTile = Phaser.Math.Between(0, 8);

    this.sequence.push(nextTile);

    this.levelText?.setText(`LEVEL ${this.level}`);

    this.showStatus('WATCH THE SEQUENCE!');

    this.showSequence();
  }

  private showSequence() {
    this.isShowingSequence = true;
    this.acceptingInput = false;

    let index = 0;

    const showNext = () => {
      if (this.gameFinished) return;

      if (index >= this.sequence.length) {
        this.isShowingSequence = false;
        this.acceptingInput = true;

        this.showStatus('YOUR TURN! REPEAT THE SEQUENCE');

        return;
      }

      const tileIndex = this.sequence[index];
      const tile = this.tiles[tileIndex];

      tile.setFillStyle(this.activeColor, 1);

      this.time.delayedCall(450, () => {
        tile.setFillStyle(this.normalColor, 1);

        this.time.delayedCall(250, () => {
          index++;
          showNext();
        });
      });
    };

    this.time.delayedCall(500, showNext);
  }

  private handleTileClick(index: number) {
    if (!this.acceptingInput || this.gameFinished) return;

    const expectedIndex =
      this.sequence[this.playerSequence.length];

    if (index !== expectedIndex) {
      this.handleWrongAnswer(index);
      return;
    }

    this.playerSequence.push(index);

    const tile = this.tiles[index];

    tile.setFillStyle(this.correctColor, 1);

    this.time.delayedCall(180, () => {
      if (!this.gameFinished) {
        tile.setFillStyle(this.normalColor, 1);
      }
    });

    // Correct sequence completed.
    if (this.playerSequence.length === this.sequence.length) {
      this.handleRoundComplete();
    }
  }

  private handleRoundComplete() {
    this.acceptingInput = false;

    this.score += this.level * 100;
    this.completedRounds += 1;

    this.bestLevel = Math.max(
      this.bestLevel,
      this.level
    );

    this.emitStats();

    this.showStatus('PERFECT! GET READY...');

    this.level += 1;

    this.time.delayedCall(1000, () => {
      this.startRound();
    });
  }

  private handleWrongAnswer(index: number) {
    this.acceptingInput = false;

    const tile = this.tiles[index];

    tile.setFillStyle(0xff3355, 1);

    this.showStatus('WRONG SEQUENCE!');

    this.time.delayedCall(500, () => {
      this.endGame();
    });
  }

  private showStatus(message: string) {
    this.statusText?.setText(message);
  }

  private getStats(): MemoryStats {
    return {
      score: this.score,
      level: this.level,
      bestLevel: this.bestLevel,
      completedRounds: this.completedRounds
    };
  }

  private emitStats() {
    this.onStats(this.getStats());
  }

  private endGame() {
    if (this.gameFinished) return;

    this.gameFinished = true;
    this.acceptingInput = false;

    this.showStatus('GAME OVER!');

    const finalStats = this.getStats();

    this.onStats(finalStats);
    this.onFinish(finalStats);
  }

  private cleanup() {
    this.time.removeAllEvents();
    this.tweens.killAll();

    this.tiles.forEach((tile) => {
      tile.removeAllListeners();
    });
  }
}
