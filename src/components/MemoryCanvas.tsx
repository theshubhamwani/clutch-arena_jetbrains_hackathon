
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

  statsCallback.current = onStats;
  finishCallback.current = onFinish;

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

      scene: new MemoryScene(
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

  return (
    <div
      ref={mountRef}
      className="game-canvas memory-canvas"
    />
  );
}
