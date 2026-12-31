
import Phaser from 'phaser';

export type GameStats = {
    score: number;
    hits: number;
    misses: number;
    timeLeft: number;
    averageReactionTime: number;
    currentCombo: number;
    bestCombo: number;
};

export class ReflexScene extends Phaser.Scene {
    private onStats: (stats: GameStats) => void;
    private onFinish: (stats: GameStats) => void;

    private score = 0;
    private hits = 0;
    private misses = 0;
    private elapsed = 0;
    private totalReactionTime = 0;

    private currentCombo = 0;
    private bestCombo = 0;

    private readonly roundDuration = 60000;
    private readonly targetLifetime = 1500;
    private readonly targetRadius = 35;

    private target?: Phaser.GameObjects.Container;
    private targetSpawnTime = 0;
    private targetExpiry?: Phaser.Time.TimerEvent;

    private grid?: Phaser.GameObjects.Graphics;

    private soundEnabled = true;
    private gameFinished = false;
    private roundStarted = false;

    private countdownText?: Phaser.GameObjects.Text;

    private audioContext?: AudioContext;

    constructor(
        onStats: (stats: GameStats) => void,
        onFinish: (stats: GameStats) => void
    ) {
        super({ key: 'ReflexScene' });

        this.onStats = onStats;
        this.onFinish = onFinish;
    }

    create() {
        this.cameras.main.setBackgroundColor('#080b18');

        this.score = 0;
        this.hits = 0;
        this.misses = 0;
        this.elapsed = 0;
        this.totalReactionTime = 0;

        this.currentCombo = 0;
        this.bestCombo = 0;

        this.gameFinished = false;
        this.roundStarted = false;

        this.drawGrid();
        this.createParticleTexture();

        this.input.on(
            'pointerdown',
            this.handleScenePointerDown,
            this
        );

        this.scale.on('resize', this.handleResize, this);

        this.events.once('shutdown', this.cleanup, this);

        this.emitStats();

        // Begin the countdown instead of starting gameplay immediately.
        this.startCountdown();
    }

    update(_time: number, delta: number) {
        if (this.gameFinished || !this.roundStarted) return;

        this.elapsed += delta;

        if (this.elapsed >= this.roundDuration) {
            this.endGame();
            return;
        }

        this.emitStats();
    }

    setSoundEnabled(enabled: boolean) {
        this.soundEnabled = enabled;
    }

    private getPointsForCombo(combo: number): number {
        if (combo >= 8) return 25;
        if (combo >= 5) return 20;
        if (combo >= 3) return 15;

        return 10;
    }

    private getStats(): GameStats {
        return {
            score: this.score,
            hits: this.hits,
            misses: this.misses,
            timeLeft: Math.max(
                0,
                Math.ceil((this.roundDuration - this.elapsed) / 1000)
            ),
            averageReactionTime:
                this.hits > 0
                    ? this.totalReactionTime / this.hits
                    : 0,
            currentCombo: this.currentCombo,
            bestCombo: this.bestCombo
        };
    }

    private emitStats() {
        this.onStats(this.getStats());
    }

    // COUNTDOWN SYSTEM

    private startCountdown() {
        this.showCountdownNumber(3);
    }

    private showCountdownNumber(number: number) {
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
                color: number > 0 ? '#00e5ff' : '#42ff9e',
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
            if (this.gameFinished) return;

            if (number > 0) {
                this.showCountdownNumber(number - 1);
            } else {
                this.countdownText?.destroy();
                this.countdownText = undefined;

                this.beginRound();
            }
        });
    }

    private beginRound() {
        if (this.gameFinished) return;

        this.roundStarted = true;
        this.elapsed = 0;

        this.spawnTarget();
        this.emitStats();
    }

    // COMBO ANNOUNCEMENTS

    private showComboAnnouncement(combo: number) {
        let message = '';

        if (combo === 3) {
            message = 'NICE COMBO!';
        } else if (combo === 5) {
            message = 'ON FIRE!';
        } else if (combo === 8) {
            message = 'UNSTOPPABLE!';
        } else if (combo === 10) {
            message = 'LEGENDARY!';
        } else if (combo > 10 && combo % 5 === 0) {
            message = 'STILL UNSTOPPABLE!';
        }

        if (!message) return;

        const centerX = this.scale.width / 2;
        const centerY = this.scale.height * 0.22;

        const announcement = this.add.text(
            centerX,
            centerY,
            message,
            {
                fontFamily: 'Orbitron, sans-serif',
                fontSize: '30px',
                fontStyle: 'bold',
                color: '#ffd166',
                stroke: '#080b18',
                strokeThickness: 6,
                align: 'center'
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

        this.cameras.main.flash(120, 0, 229, 255, false);
    }

    // GAME BACKGROUND

    private drawGrid() {
        const width = this.scale.width;
        const height = this.scale.height;

        this.grid?.destroy();
        this.grid = this.add.graphics();

        this.grid.lineStyle(1, 0x164e63, 0.25);

        for (let x = 0; x < width; x += 40) {
            this.grid.lineBetween(x, 0, x, height);
        }

        for (let y = 0; y < height; y += 40) {
            this.grid.lineBetween(0, y, width, y);
        }

        this.grid.lineStyle(1, 0x22d3ee, 0.12);
        this.grid.strokeRect(1, 1, width - 2, height - 2);
    }

    private handleResize() {
        this.drawGrid();

        if (this.countdownText) {
            this.countdownText.setPosition(
                this.scale.width / 2,
                this.scale.height / 2
            );
        }

        if (!this.target) return;

        const margin = this.targetRadius + 10;

        const x = Phaser.Math.Clamp(
            this.target.x,
            margin,
            Math.max(margin, this.scale.width - margin)
        );

        const y = Phaser.Math.Clamp(
            this.target.y,
            margin,
            Math.max(margin, this.scale.height - margin)
        );

        this.target.setPosition(x, y);
    }

    private createParticleTexture() {
        if (this.textures.exists('hit-particle')) return;

        const particle = this.make.graphics({ x: 0, y: 0 });

        particle.fillStyle(0xffffff, 1);
        particle.fillCircle(4, 4, 4);

        particle.generateTexture('hit-particle', 8, 8);
        particle.destroy();
    }

    // TARGET CLICK DETECTION

    private handleScenePointerDown(pointer: Phaser.Input.Pointer) {
        if (
            this.gameFinished ||
            !this.roundStarted ||
            !this.target
        ) return;

        const target = this.target;

        const distance = Phaser.Math.Distance.Between(
            pointer.worldX,
            pointer.worldY,
            target.x,
            target.y
        );

        if (distance <= this.targetRadius) {
            this.handleTargetHit(target);
        }
    }

    // TARGET SPAWNING

    private spawnTarget() {
        if (this.gameFinished || !this.roundStarted) return;

        this.targetExpiry?.remove(false);

        this.target?.destroy();
        this.target = undefined;

        const margin = this.targetRadius + 10;

        const x = Phaser.Math.Between(
            margin,
            Math.max(margin, this.scale.width - margin)
        );

        const y = Phaser.Math.Between(
            margin,
            Math.max(margin, this.scale.height - margin)
        );

        const target = this.add.container(x, y);

        const outerGlow = this.add.circle(
            0, 0, 29, 0x22d3ee, 0.12
        );

        const outerRing = this.add.circle(
            0, 0, 23, 0x000000, 0
        );

        outerRing.setStrokeStyle(3, 0x22d3ee, 1);

        const innerCircle = this.add.circle(
            0, 0, 14, 0x0891b2, 1
        );

        innerCircle.setStrokeStyle(2, 0x67e8f9, 1);

        const center = this.add.circle(
            0, 0, 5, 0xffffff, 1
        );

        target.add([
            outerGlow,
            outerRing,
            innerCircle,
            center
        ]);

        target.setScale(0.3);
        target.setAlpha(0);

        this.target = target;
        this.targetSpawnTime = this.time.now;

        this.tweens.add({
            targets: target,
            scale: 1,
            alpha: 1,
            duration: 180,
            ease: 'Back.Out'
        });

        this.tweens.add({
            targets: outerGlow,
            alpha: 0.35,
            scale: 1.25,
            duration: 550,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut'
        });

        this.targetExpiry = this.time.delayedCall(
            this.targetLifetime,
            () => this.handleTargetMiss(target)
        );
    }

    // TARGET HIT

    private handleTargetHit(
        target: Phaser.GameObjects.Container
    ) {
        if (this.gameFinished || target !== this.target) return;

        const reactionTime = Math.max(
            0,
            this.time.now - this.targetSpawnTime
        );

        this.targetExpiry?.remove(false);

        this.hits += 1;
        this.currentCombo += 1;

        this.bestCombo = Math.max(
            this.bestCombo,
            this.currentCombo
        );

        const pointsEarned = this.getPointsForCombo(
            this.currentCombo
        );

        this.score += pointsEarned;
        this.totalReactionTime += reactionTime;

        // Display combo milestone announcements.
        this.showComboAnnouncement(this.currentCombo);

        // Higher combos produce higher-pitched sounds.
        this.playTone(
            550 + Math.min(this.currentCombo * 35, 350),
            0.09
        );

        this.createHitEffect(target.x, target.y);

        this.showScorePopup(
            target.x,
            target.y,
            pointsEarned
        );

        this.target = undefined;

        this.tweens.add({
            targets: target,
            scale: 1.5,
            alpha: 0,
            duration: 100,
            onComplete: () => target.destroy()
        });

        this.cameras.main.shake(70, 0.002);

        this.emitStats();

        this.time.delayedCall(180, () => {
            this.spawnTarget();
        });
    }

    // TARGET MISS

    private handleTargetMiss(
        target: Phaser.GameObjects.Container
    ) {
        if (this.gameFinished || target !== this.target) return;

        this.misses += 1;
        this.currentCombo = 0;

        this.playTone(180, 0.07);

        this.target = undefined;

        this.tweens.add({
            targets: target,
            scale: 0.5,
            alpha: 0,
            duration: 160,
            onComplete: () => target.destroy()
        });

        this.emitStats();

        this.time.delayedCall(180, () => {
            this.spawnTarget();
        });
    }

    // HIT PARTICLES

    private createHitEffect(x: number, y: number) {
        const emitter = this.add.particles(
            x,
            y,
            'hit-particle',
            {
                speed: { min: 80, max: 220 },
                angle: { min: 0, max: 360 },
                scale: { start: 1, end: 0 },
                alpha: { start: 1, end: 0 },
                lifespan: 450,
                quantity: 14,
                tint: [0x22d3ee, 0x67e8f9, 0xffffff],
                emitting: false
            }
        );

        emitter.explode(14, x, y);

        this.time.delayedCall(500, () => {
            emitter.destroy();
        });
    }

    // SCORE POPUP

    private showScorePopup(
        x: number,
        y: number,
        points: number
    ) {
        const color =
            points >= 25
                ? '#ffd166'
                : points >= 20
                    ? '#42ff9e'
                    : points >= 15
                        ? '#67e8f9'
                        : '#ffffff';

        const popup = this.add.text(
            x,
            y - 25,
            `+${points}`,
            {
                fontFamily: 'Orbitron, sans-serif',
                fontSize: '22px',
                fontStyle: 'bold',
                color,
                stroke: '#080b18',
                strokeThickness: 4
            }
        );

        popup.setOrigin(0.5);

        this.tweens.add({
            targets: popup,
            y: y - 85,
            alpha: 0,
            duration: 650,
            ease: 'Cubic.Out',
            onComplete: () => popup.destroy()
        });
    }

    // SOUND SYSTEM

    private playTone(frequency: number, duration: number) {
        if (!this.soundEnabled) return;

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

            if (context.state === 'suspended') {
                void context.resume();
            }

            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.type = 'sine';

            oscillator.frequency.setValueAtTime(
                frequency,
                context.currentTime
            );

            gain.gain.setValueAtTime(0.12, context.currentTime);

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                context.currentTime + duration
            );

            oscillator.connect(gain);
            gain.connect(context.destination);

            oscillator.start();
            oscillator.stop(context.currentTime + duration);
        } catch (error) {
            console.warn('Audio playback unavailable:', error);
        }
    }

    // CLEANUP

    private cleanup() {
        this.input.off(
            'pointerdown',
            this.handleScenePointerDown,
            this
        );

        this.scale.off('resize', this.handleResize, this);

        void this.audioContext?.close();
        this.audioContext = undefined;
    }

    // END GAME

    private endGame() {
        if (this.gameFinished) return;

        this.gameFinished = true;
        this.roundStarted = false;

        this.targetExpiry?.remove(false);
        this.target?.destroy();
        this.target = undefined;

        this.countdownText?.destroy();
        this.countdownText = undefined;

        this.tweens.killAll();

        const finalStats = this.getStats();

        this.onStats(finalStats);
        this.onFinish(finalStats);
    }
}
