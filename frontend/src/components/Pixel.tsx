import { memo, useEffect, useRef } from 'react';
import { AVATAR_H, AVATAR_W, drawAvatar } from '../pixel/avatar.ts';
import { drawExercise, EX_H, EX_W } from '../pixel/exercise.ts';
import type { Grid } from '../pixel/grid.ts';
import { drawEmblem, drawIcon, type IconName } from '../pixel/icons.ts';
import { drawScene, SCENE_H, SCENE_W } from '../pixel/scene.ts';
import type { Avatar, Exercise } from '../types.ts';

interface Props { w: number; h: number; draw: (seconds: number) => Grid; fps?: number; className?: string; label?: string }

/** Canvas that redraws `fps` times a second, only while it is on screen. fps 0 = still picture. */
function PixelCanvas({ w, h, draw, fps = 0, className, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    latest.current(0).paint(ctx);
    if (!fps || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = performance.now();
    const seen = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry!.isIntersecting) timer = setInterval(() => latest.current((performance.now() - start) / 1000).paint(ctx), 1000 / fps);
    });
    seen.observe(canvas);
    return () => { seen.disconnect(); clearInterval(timer); };
  }, [fps, draw]);
  return <canvas ref={ref} width={w} height={h} className={`pixel ${className ?? ''}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label} />;
}

const FPS = 8;
const cache = new Map<string, (s: number) => Grid>();
function stable(key: string, make: () => (s: number) => Grid) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
}

export const AvatarView = memo(({ avatar, tier, className }: { avatar: Avatar; tier: number; className?: string }) => (
  <PixelCanvas w={AVATAR_W} h={AVATAR_H} fps={FPS} className={className} label="내 아바타"
    draw={stable(`a${JSON.stringify(avatar)}${tier}`, () => (s) => drawAvatar(avatar, tier, Math.floor(s * FPS)))} />
));
export const Scene = memo(() => (
  <PixelCanvas w={SCENE_W} h={SCENE_H} fps={6} className="scene" draw={stable('scene', () => (s) => drawScene(Math.floor(s * 6)))} />
));
export const ExerciseView = memo(({ exercise: e, className }: { exercise: Exercise; className?: string }) => (
  <PixelCanvas w={EX_W} h={EX_H} fps={12} className={className} label={`${e.name} 동작`}
    draw={stable(`e${e.animation}${e.equipment}`, () => (s) => drawExercise(e.animation, e.equipment, s))} />
));
export const Icon = ({ name, className }: { name: IconName; className?: string }) => (
  <PixelCanvas w={12} h={12} className={className} draw={stable(`i${name}`, () => () => drawIcon(name))} />
);
export const Emblem = () => <PixelCanvas w={48} h={44} className="emblem" draw={stable('emblem', () => () => drawEmblem())} />;
