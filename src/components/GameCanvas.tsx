
import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import {
    ReflexScene,
    type GameStats
} from '../game/ReflexScene';

type GameCanvasProps = {
    onStats: (stats: GameStats) => void;
    onFinish: (stats: GameStats) => void;
    soundEnabled: boolean;
};

export default function GameCanvas({
                                       onStats,
                                       onFinish,
                                       soundEnabled
                                   }: GameCanvasProps) {
    const mountRef = useRef<HTMLDivElement>(null);
    const gameRef = useRef<Phaser.Game | null>(null);

    const statsCallback = useRef(onStats);
    const finishCallback = useRef(onFinish);

    statsCallback.current = onStats;
    finishCallback.current = onFinish;

    // Initialize Phaser game
    useEffect(() => {
        if (!mountRef.current) return;

        const game = new Phaser.Game({
            type: Phaser.AUTO,
            parent: mountRef.current,
            backgroundColor: '#080b18',
            scale: {
                mode: Phaser.Scale.RESIZE,
                autoCenter: Phaser.Scale.CENTER_BOTH,
                width: 900,
                height: 500
            },
            scene: new ReflexScene(
                (stats) => statsCallback.current(stats),
                (stats) => finishCallback.current(stats)
            )
        });

        gameRef.current = game;

        return () => {
            game.destroy(true);
            gameRef.current = null;
        };
    }, []);

    // Update sound setting
    useEffect(() => {
        const game = gameRef.current;
        if (!game) return;

        const scene = game.scene.getScene('ReflexScene') as
            | ReflexScene
            | undefined;

        if (scene?.scene.isActive()) {
            scene.setSoundEnabled(soundEnabled);
        }
    }, [soundEnabled]);

    return <div ref={mountRef} className="game-canvas" />;
}
