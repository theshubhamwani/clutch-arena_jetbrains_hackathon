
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

  private acceptingInput = false;
  private gameFinished = false;
  private roundStarted = false;
  private roundCompleting = false;

  private statusText?: Phaser.GameObjects.Text;
  private levelText?: Phaser.GameObjects.Text;
  private countdownText?: Phaser.GameObjects.Text;

  private audioContext?: AudioContext;

  private readonly gridSize = 3;
  private readonly tileSize = 90;
  private readonly tileGap = 14;

  private readonly normalColor = 0x123047;
  private readonly activeColor = 0x22d3ee;
  private readonly correctColor = 0x42ff9e;
  private readonly wrongColor = 0xff3355;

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

    this.acceptingInput = false;
    this.gameFinished = false;
    this.roundStarted = false;
    this.roundCompleting = false;

    this.createInterface();
    this.createGrid();

    this.emitStats();

    this.startCountdown();

    this.events.once('shutdown', this.cleanup, this);
    this.events.once('destroy', this.cleanup, this);
  }

  // COUNTDOWN

  private startCountdown() {
    this.showCountdownNumber(3);
  }

  private showCountdownNumber(number: number) {
    if (this.gameFinished || !this.scene.isActive()) return;

    this.countdownText?.destroy();

    const centerX = this.scale.width / 2;
    const centerY = this.scale.height / 2;

    const message = number > 0 ? String(number) : 'GO!';

    const text = this.add.text(
      centerX,
      centerY,
      message,
      {
        fontFamily: 'Orbitron, sans-serif',
        fontSize: number > 0 ? '100px' : '75px',
        fontStyle: 'bold',
        color: number > 0 ? '#22d3ee' : '#42ff9e',
        stroke: '#080b18',
        strokeThickness: 8
      }
    );

    this.countdownText = text;

    text.setOrigin(0.5);
    text.setDepth(100);
    text.setScale(0.3);
    text.setAlpha(0);

    this.tweens.add({
      targets: text,
      scale: 1,
      alpha: 1,
      duration: 250,
      ease: 'Back.Out'
    });

    this.playTone(number > 0 ? 450 + number * 100 : 900, 0.12);

    this.time.delayedCall(750, () => {
      if (this.gameFinished || !this.scene.isActive()) return;

      if (number > 0) {
        this.showCountdownNumber(number - 1);
      } else {
        this.countdownText?.destroy();
        this.countdownText = undefined;

        this.roundStarted = true;
        this.startRound();
      }
    });
  }

  // INTERFACE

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
      'GET READY!',
      {
        fontFamily: 'Rajdhani, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: this.scale.width - 30 }
      }
    );

    this.statusText.setOrigin(0.5);
  }

  // GRID

  private createGrid() {
    const availableSize = Math.min(
      this.scale.width - 30,
      this.scale.height - 180
    );

    const actualTileSize = Math.min(
      this.tileSize,
      Math.floor(
        (availableSize - (this.gridSize - 1) * this.tileGap) /
        this.gridSize
      )
    );

    const totalSize =
      this.gridSize * actualTileSize +
      (this.gridSize - 1) * this.tileGap;

    const startX = (this.scale.width - totalSize) / 2;
    const startY = (this.scale.height - totalSize) / 2 + 40;

    for (let row = 0; row < this.gridSize; row++) {
      for (let col = 0; col < this.gridSize; col++) {
        const index = row * this.gridSize + col;

        const x =
          startX +
          col * (actualTileSize + this.tileGap) +
          actualTileSize / 2;

        const y =
          startY +
          row * (actualTileSize + this.tileGap) +
          actualTileSize / 2;

        const tile = this.add.rectangle(
          x,
          y,
          actualTileSize,
          actualTileSize,
          this.normalColor
        );

        tile.setStrokeStyle(2, 0x22d3ee, 0.7);
        tile.setInteractive({ useHandCursor: true });

        tile.on('pointerdown', () => {
          this.handleTileClick(index);
        });

        tile.on('pointerover', () => {
          if (this.acceptingInput && !this.gameFinished) {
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

  // ROUND MANAGEMENT

  private startRound() {
    if (this.gameFinished || !this.roundStarted) return;

    this.playerSequence = [];
    this.roundCompleting = false;

    const nextTile = Phaser.Math.Between(0, 8);

    this.sequence.push(nextTile);

    this.levelText?.setText(`LEVEL ${this.level}`);

    this.showStatus('WATCH THE SEQUENCE!');

    this.showSequence();
  }

  // SEQUENCE PLAYBACK

  private showSequence() {
    this.acceptingInput = false;

    let index = 0;

    const flashDuration = Math.max(
      180,
      550 - (this.level - 1) * 35
    );

    const pauseDuration = Math.max(
      100,
      250 - (this.level - 1) * 10
    );

    const showNext = () => {
      if (this.gameFinished || !this.scene.isActive()) return;

      if (index >= this.sequence.length) {
        this.acceptingInput = true;
        this.showStatus('YOUR TURN! REPEAT THE SEQUENCE');
        return;
      }

      const tileIndex = this.sequence[index];
      const tile = this.tiles[tileIndex];

      if (!tile || !tile.active) return;

      tile.setFillStyle(this.activeColor, 1);

      this.tweens.add({
        targets: tile,
        scaleX: 1.12,
        scaleY: 1.12,
        duration: 120,
        yoyo: true,
        ease: 'Sine.Out'
      });

      this.playTone(550 + tileIndex * 55, 0.16);

      this.time.delayedCall(flashDuration, () => {
        if (this.gameFinished || !tile.active) return;

        tile.setFillStyle(this.normalColor, 1);

        this.time.delayedCall(pauseDuration, () => {
          index++;
          showNext();
        });
      });
    };

    this.time.delayedCall(500, showNext);
  }

  // PLAYER INPUT

  private handleTileClick(index: number) {
    if (
      !this.acceptingInput ||
      this.gameFinished ||
      this.roundCompleting
    ) {
      return;
    }

    const expectedIndex =
      this.sequence[this.playerSequence.length];

    if (index !== expectedIndex) {
      this.handleWrongAnswer(index);
      return;
    }

    this.playerSequence.push(index);

    const tile = this.tiles[index];

    tile.setFillStyle(this.correctColor, 1);

    this.playTone(750 + index * 40, 0.1);

    this.tweens.add({
      targets: tile,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 100,
      yoyo: true,
      onComplete: () => {
        if (!this.gameFinished && tile.active) {
          tile.setFillStyle(this.normalColor, 1);
        }
      }
    });

    if (this.playerSequence.length === this.sequence.length) {
      this.handleRoundComplete();
    }
  }

  // SUCCESSFUL ROUND

  private handleRoundComplete() {
    if (this.roundCompleting || this.gameFinished) return;

    this.roundCompleting = true;
    this.acceptingInput = false;

    this.score += this.level * 100;
    this.completedRounds += 1;

    this.bestLevel = Math.max(
      this.bestLevel,
      this.level
    );

    this.emitStats();

    this.showLevelUp();

    this.level += 1;

    this.time.delayedCall(1200, () => {
      if (!this.gameFinished && this.scene.isActive()) {
        this.startRound();
      }
    });
  }

  // LEVEL UP EFFECT

  private showLevelUp() {
    this.showStatus('PERFECT!');

    this.cameras.main.flash(
      180,
      0,
      229,
      255,
      false
    );

    const announcement = this.add.text(
      this.scale.width / 2,
      this.scale.height * 0.2,
      'LEVEL UP!',
      {
        fontFamily: 'Orbitron, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#42ff9e',
        stroke: '#080b18',
        strokeThickness: 6
      }
    );

    announcement.setOrigin(0.5);
    announcement.setDepth(90);
    announcement.setScale(0.5);
    announcement.setAlpha(0);

    this.tweens.add({
      targets: announcement,
      scale: 1,
      alpha: 1,
      duration: 250,
      ease: 'Back.Out',
      yoyo: true,
      hold: 500,
      onComplete: () => announcement.destroy()
    });

    this.playTone(950, 0.2);
  }

  // WRONG ANSWER

  private handleWrongAnswer(index: number) {
    this.acceptingInput = false;

    const tile = this.tiles[index];

    if (tile) {
      tile.setFillStyle(this.wrongColor, 1);
    }

    this.playTone(160, 0.3);

    this.cameras.main.shake(180, 0.008);

    this.showStatus('WRONG SEQUENCE!');

    this.time.delayedCall(500, () => {
      if (!this.gameFinished && this.scene.isActive()) {
        this.endGame();
      }
    });
  }

  // STATUS

  private showStatus(message: string) {
    this.statusText?.setText(message);
  }

  // STATS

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

  // SOUND

  private playTone(frequency: number, duration: number) {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }).webkitAudioContext;

      if (!AudioContextClass) return;

      if (!this.audioContext) {
        this.audioContext = new AudioContextClass();
      }

      const context = this.audioContext;

      if (context.state === 'closed') return;

      if (context.state === 'suspended') {
        void context.resume().catch(() => {
          // Browser may require another user interaction.
        });
      }

      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type = 'sine';

      oscillator.frequency.setValueAtTime(
        frequency,
        context.currentTime
      );

      gain.gain.setValueAtTime(
        0.12,
        context.currentTime
      );

      gain.gain.exponentialRampToValueAtTime(
        0.001,
        context.currentTime + duration
      );

      oscillator.connect(gain);
      gain.connect(context.destination);

      oscillator.start();
      oscillator.stop(context.currentTime + duration);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };

    } catch (error) {
      console.warn('Memory game audio unavailable:', error);
    }
  }

  // CLEANUP

  private cleanup() {
    this.time.removeAllEvents();
    this.tweens.killAll();

    this.tiles.forEach((tile) => {
      tile.removeAllListeners();
    });

    this.tiles = [];

    if (this.audioContext) {
      const context = this.audioContext;
      this.audioContext = undefined;

      if (context.state !== 'closed') {
        void context.close().catch(() => {
          // Ignore audio cleanup errors.
        });
      }
    }
  }

  // GAME OVER

  private endGame() {
    if (this.gameFinished) return;

    this.gameFinished = true;
    this.acceptingInput = false;

    this.showStatus('GAME OVER!');

    this.countdownText?.destroy();
    this.countdownText = undefined;

    const finalStats = this.getStats();

    this.onStats(finalStats);
    this.onFinish(finalStats);
  }
}
