
import { useEffect, useRef } from 'react';
import Phaser from 'phaser';

import {
  MemoryScene,
  type MemoryStats
} from '../game/MemoryScene';

type MemoryCanvasProps = {
  onStats: (stats: MemoryStats) => void;
  onFinish: (stats: MemoryStats) => void;
};

export default function MemoryCanvas({
  onStats,
  onFinish
}: MemoryCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const statsCallback = useRef(onStats);
  const finishCallback = useRef(onFinish);

  // Update callbacks safely after rendering.
  useEffect(() => {
    statsCallback.current = onStats;
    finishCallback.current = onFinish;
  }, [onStats, onFinish]);

  // Create Phaser game.
  useEffect(() => {
    const parent = mountRef.current;

    if (!parent) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: parent,
      backgroundColor: '#080b18',

      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 900,
        height: 500
      },

      render: {
        antialias: true,
        pixelArt: false
      },

      scene: [
        new MemoryScene(
          (stats) => {
            statsCallback.current(stats);
          },
          (stats) => {
            finishCallback.current(stats);
          }
        )
      ]
    });

    gameRef.current = game;

    return () => {
      gameRef.current = null;
      game.destroy(true);
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="game-canvas memory-canvas"
    />
  );
}
