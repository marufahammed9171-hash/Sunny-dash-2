import { getCharacterDef, getPowerUpDef } from './catalog';
import {
  ActivePowerUpTimers,
  Butterfly,
  CharacterDef,
  CharacterId,
  Cloud,
  Coin,
  FloatingText,
  Flower,
  Obstacle,
  Particle,
  PlayerState,
  PowerUpOrb,
  RainDrop,
  SkyIsland,
  SnowFlake,
  StarSpec,
  WeatherKind,
  WorldId,
} from './types';

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  worldW: number;
  worldH: number;
  groundY: number;
  time: number;
  scrollX: number;
  distance: number;
  shakeX: number;
  shakeY: number;
  worldId: WorldId;
  characterId: CharacterId;
  activePowerUps: ActivePowerUpTimers;
  weatherWeights: Record<WeatherKind, number>;
  lightningAlpha: number;
  rainDrops: RainDrop[];
  snowFlakes: SnowFlake[];
  stars: StarSpec[];
  player: PlayerState;
  obstacles: Obstacle[];
  coins: Coin[];
  powerUpOrbs: PowerUpOrb[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  clouds: Cloud[];
  islands: SkyIsland[];
  flowers: Flower[];
  butterflies: Butterfly[];
}

type RGB = [number, number, number];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRGB(c1: RGB, c2: RGB, t: number): RGB {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

function lerpColorStr(c1: RGB, c2: RGB, t: number): string {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;
}

function blendWeatherRGB(
  weights: Record<WeatherKind, number>,
  palette: Record<WeatherKind, RGB>
): string {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const key of ['sunny', 'cloudy', 'rainy', 'snowy'] as WeatherKind[]) {
    const w = weights[key];
    r += palette[key][0] * w;
    g += palette[key][1] * w;
    b += palette[key][2] * w;
  }
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
}

function getWorldSkyPalettes(worldId: WorldId, dayCycle: number): {
  top: Record<WeatherKind, RGB>;
  mid: Record<WeatherKind, RGB>;
  bot: Record<WeatherKind, RGB>;
} {
  if (worldId === 'desert') {
    return {
      top: {
        sunny: lerpRGB([45, 168, 228], [234, 88, 12], dayCycle * 0.45),
        cloudy: [148, 163, 184],
        rainy: [71, 85, 105],
        snowy: [148, 185, 214],
      },
      mid: {
        sunny: lerpRGB([253, 186, 116], [251, 146, 60], dayCycle * 0.5),
        cloudy: [203, 186, 168],
        rainy: [116, 126, 146],
        snowy: [214, 224, 235],
      },
      bot: {
        sunny: [254, 243, 199],
        cloudy: [241, 228, 208],
        rainy: [168, 176, 188],
        snowy: [248, 250, 252],
      },
    };
  }

  if (worldId === 'snow') {
    return {
      top: {
        sunny: [56, 142, 226],
        cloudy: [120, 152, 188],
        rainy: [68, 92, 124],
        snowy: [104, 164, 218],
      },
      mid: {
        sunny: [186, 228, 253],
        cloudy: [188, 208, 226],
        rainy: [112, 134, 160],
        snowy: [198, 224, 244],
      },
      bot: {
        sunny: [241, 248, 255],
        cloudy: [228, 236, 244],
        rainy: [164, 182, 200],
        snowy: [248, 252, 255],
      },
    };
  }

  if (worldId === 'night') {
    return {
      top: {
        sunny: [15, 23, 42],
        cloudy: [30, 41, 59],
        rainy: [17, 24, 39],
        snowy: [30, 48, 78],
      },
      mid: {
        sunny: [49, 46, 129],
        cloudy: [51, 65, 85],
        rainy: [38, 48, 70],
        snowy: [55, 76, 114],
      },
      bot: {
        sunny: [107, 33, 168],
        cloudy: [71, 85, 105],
        rainy: [58, 74, 96],
        snowy: [100, 122, 158],
      },
    };
  }

  // Green Forest World (default)
  return {
    top: {
      sunny: lerpRGB([45, 178, 245], [244, 114, 182], dayCycle * 0.52),
      cloudy: [112, 158, 204],
      rainy: [62, 86, 118],
      snowy: [118, 176, 224],
    },
    mid: {
      sunny: lerpRGB([147, 218, 252], [253, 186, 116], dayCycle * 0.7),
      cloudy: [176, 204, 228],
      rainy: [98, 126, 156],
      snowy: [190, 220, 242],
    },
    bot: {
      sunny: lerpRGB([254, 249, 195], [254, 240, 138], dayCycle * 0.78),
      cloudy: [226, 236, 245],
      rainy: [148, 172, 196],
      snowy: [241, 245, 249],
    },
  };
}

export function renderGame(rc: RenderContext): void {
  const {
    ctx,
    worldW,
    worldH,
    groundY,
    time,
    scrollX,
    distance,
    shakeX,
    shakeY,
    worldId,
    weatherWeights,
    lightningAlpha,
    activePowerUps,
  } = rc;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  const sunnyW = weatherWeights.sunny;
  const cloudyW = weatherWeights.cloudy;
  const rainyW = weatherWeights.rainy;
  const snowyW = weatherWeights.snowy;

  // 1. Dynamic Sky Gradient per World & Weather
  const dayCycle = (Math.sin(distance * 0.0016 - Math.PI / 2) + 1) * 0.5;
  const skyPal = getWorldSkyPalettes(worldId, dayCycle);
  const skyTop = blendWeatherRGB(weatherWeights, skyPal.top);
  const skyMid = blendWeatherRGB(weatherWeights, skyPal.mid);
  const skyBot = blendWeatherRGB(weatherWeights, skyPal.bot);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(0.58, skyMid);
  skyGrad.addColorStop(1, skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, worldW + 40, groundY + 40);

  if (lightningAlpha > 0.01) {
    ctx.fillStyle = `rgba(224, 242, 254, ${lightningAlpha * 0.35})`;
    ctx.fillRect(-20, -20, worldW + 40, groundY + 40);
  }

  // 2. Night Stars & Moon vs Daytime Sun
  if (worldId === 'night') {
    drawNightStarsAndMoon(ctx, rc.stars, worldW, groundY, time, sunnyW, snowyW);
  } else {
    const sunVisibility = Math.max(0, sunnyW + cloudyW * 0.35 + snowyW * 0.45 + rainyW * 0.05);
    if (sunVisibility > 0.03) {
      drawSun(ctx, worldW, groundY, dayCycle, time, sunVisibility, sunnyW, snowyW, worldId === 'desert');
    }
  }

  // 3. Far World Landmarks (Floating Sky Islands / Pyramids / Alpine Peaks)
  if (worldId === 'forest' || worldId === 'snow') {
    for (const island of rc.islands) {
      if (island.x + island.width < -60 || island.x - island.width > worldW + 60) continue;
      drawSkyIsland(ctx, island, time, worldId === 'snow' ? 1 : snowyW);
    }
  } else if (worldId === 'desert') {
    drawDesertPyramids(ctx, worldW, groundY, scrollX * 0.08);
  }

  // 4. Clouds
  const cloudGrayMix = Math.min(1, cloudyW * 0.5 + rainyW * 0.95);
  const extraCloudCount = Math.round((cloudyW + rainyW) * 2);
  for (let i = 0; i < rc.clouds.length; i++) {
    const cloud = rc.clouds[i];
    if (i >= rc.clouds.length - 2 && extraCloudCount === 0 && sunnyW > 0.85) {
      continue;
    }
    if (cloud.x < -140 || cloud.x > worldW + 140) continue;
    drawCloud(ctx, cloud, cloudGrayMix, 1 + (cloudyW + rainyW) * 0.16, worldId === 'night');
  }

  // 5. Distant & Midground World Hills
  if (worldId === 'desert') {
    drawHillLayer(ctx, worldW, groundY, scrollX * 0.14, 0.0036, 48, 95, '#FCD34D', false, 0, 'desert');
    drawHillLayer(ctx, worldW, groundY, scrollX * 0.32, 0.0055, 34, 48, '#F59E0B', false, 0, 'desert');
  } else if (worldId === 'snow') {
    drawSnowPeaks(ctx, worldW, groundY, scrollX * 0.14);
    drawHillLayer(
      ctx,
      worldW,
      groundY,
      scrollX * 0.32,
      0.0065,
      36,
      54,
      '#93C5FD',
      true,
      1,
      'snow'
    );
  } else if (worldId === 'night') {
    drawHillLayer(ctx, worldW, groundY, scrollX * 0.14, 0.0042, 54, 102, '#312E81', false, snowyW, 'night');
    drawHillLayer(ctx, worldW, groundY, scrollX * 0.32, 0.0068, 38, 54, '#1E3A5F', true, snowyW, 'night');
  } else {
    const hill1Color = blendWeatherRGB(weatherWeights, {
      sunny: lerpRGB([110, 231, 183], [134, 239, 172], dayCycle * 0.4),
      cloudy: [116, 198, 168],
      rainy: [74, 148, 134],
      snowy: [203, 228, 240],
    });
    const hill2Color = blendWeatherRGB(weatherWeights, {
      sunny: lerpRGB([52, 211, 153], [74, 222, 128], dayCycle * 0.35),
      cloudy: [72, 175, 136],
      rainy: [52, 132, 112],
      snowy: [164, 212, 206],
    });
    drawHillLayer(ctx, worldW, groundY, scrollX * 0.14, 0.0042, 56, 105, hill1Color, false, snowyW, 'forest');
    drawHillLayer(ctx, worldW, groundY, scrollX * 0.32, 0.0068, 38, 54, hill2Color, true, snowyW, 'forest');
  }

  // 6. Ambient Butterflies or Night Fireflies
  if (worldId === 'night') {
    for (const b of rc.butterflies) {
      if (b.x < -30 || b.x > worldW + 30) continue;
      drawFirefly(ctx, b, time);
    }
  } else if (worldId !== 'snow') {
    const butterflyAlpha = Math.max(0, 1 - rainyW * 1.2 - snowyW * 1.2);
    if (butterflyAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = butterflyAlpha;
      for (const b of rc.butterflies) {
        if (b.x < -30 || b.x > worldW + 30) continue;
        drawButterfly(ctx, b, time);
      }
      ctx.restore();
    }
  }

  // 7. Background Rain / Snow layer
  if (rainyW > 0.03) {
    drawRain(ctx, rc.rainDrops, rainyW * 0.72, worldW);
  }
  const effectiveSnow = worldId === 'snow' ? Math.max(snowyW, 0.38) : snowyW;
  if (effectiveSnow > 0.03) {
    drawSnow(ctx, rc.snowFlakes, time, effectiveSnow * 0.75, false, worldW);
  }

  // 8. Ground & World Track
  drawGround(ctx, worldW, worldH, groundY, scrollX, rc.flowers, time, weatherWeights, worldId);

  // 9. Coins
  for (const coin of rc.coins) {
    if (!coin.collected && coin.x > -40 && coin.x < worldW + 40) {
      drawCoin(ctx, coin, time);
    }
  }

  // 10. Power-Up Orbs
  for (const orb of rc.powerUpOrbs) {
    if (!orb.collected && orb.x > -50 && orb.x < worldW + 50) {
      drawPowerUpOrb(ctx, orb, time);
    }
  }

  // 11. World-Themed Obstacles
  for (const obs of rc.obstacles) {
    if (obs.x + obs.width > -50 && obs.x < worldW + 50) {
      drawObstacle(ctx, obs, time, worldId);
    }
  }

  // 12. Player Shadow, Character & Active Power-Up Auras
  drawPlayerShadow(ctx, rc.player, groundY, 1 - cloudyW * 0.25 - rainyW * 0.35);
  const charDef = getCharacterDef(rc.characterId);
  drawCharacterWithAuras(ctx, rc.player, charDef, activePowerUps, time);

  // 13. Particles
  for (const p of rc.particles) {
    if (p.x > -60 && p.x < worldW + 60) {
      drawParticle(ctx, p);
    }
  }

  // 14. Foreground Soft Snowflakes
  if (effectiveSnow > 0.05) {
    drawSnow(ctx, rc.snowFlakes, time, effectiveSnow * 0.45, true, worldW);
  }

  // 15. Floating Score / Weather Popups
  for (const ft of rc.floatingTexts) {
    drawFloatingText(ctx, ft);
  }

  ctx.restore();
}

function drawSun(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  groundY: number,
  dayCycle: number,
  time: number,
  sunVisibility: number,
  sunnyW: number,
  snowyW: number,
  isDesert: boolean
): void {
  const sunX = worldW * 0.82;
  const sunY = Math.max(72, groundY * 0.23 + dayCycle * 32);
  const sunPulse = 1 + Math.sin(time * 1.8) * 0.04;
  const radius = isDesert ? 42 : 34;

  ctx.save();
  ctx.globalAlpha = sunVisibility;

  if (sunnyW > 0.15) {
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(time * 0.18);
    ctx.globalAlpha = sunVisibility * sunnyW * 0.24;
    ctx.fillStyle = isDesert ? '#FDE047' : '#FEF08A';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(18, -110);
      ctx.lineTo(-18, -110);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const glowGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 95 * sunPulse);
  glowGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
  glowGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.28)');
  glowGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 95 * sunPulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = snowyW > 0.5 ? '#FFFBEB' : '#FEF08A';
  ctx.beginPath();
  ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawNightStarsAndMoon(
  ctx: CanvasRenderingContext2D,
  stars: StarSpec[],
  worldW: number,
  groundY: number,
  time: number,
  sunnyW: number,
  snowyW: number
): void {
  const starVis = Math.max(0.2, sunnyW * 0.95 + snowyW * 0.65);
  ctx.save();
  for (const s of stars) {
    const twinkle = 0.45 + 0.55 * Math.sin(time * 2.5 + s.twinklePhase);
    ctx.fillStyle = `rgba(248, 250, 252, ${twinkle * starVis})`;
    ctx.beginPath();
    ctx.arc(s.xFrac * worldW, s.yFrac * (groundY - 60), s.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing Crescent Moon
  const moonX = worldW * 0.82;
  const moonY = Math.max(76, groundY * 0.24);
  const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 80);
  glow.addColorStop(0, 'rgba(224, 231, 255, 0.45)');
  glow.addColorStop(1, 'rgba(224, 231, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 80, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
  ctx.fill();

  // Crescent cutout matching sky
  ctx.fillStyle = '#1E1B4B';
  ctx.beginPath();
  ctx.arc(moonX + 10, moonY - 5, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDesertPyramids(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  groundY: number,
  offset: number
): void {
  ctx.save();
  const spacing = 420;
  const startIdx = Math.floor((offset - 180) / spacing);
  const endIdx = Math.ceil((offset + worldW + 180) / spacing);

  for (let i = startIdx; i <= endIdx; i++) {
    const px = i * spacing - offset + ((Math.abs(i) * 61) % 80);
    const h = 115 + ((Math.abs(i) * 29) % 45);
    const w = h * 1.45;
    const baseY = groundY - 52;

    // Lit left slope
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.moveTo(px, baseY - h);
    ctx.lineTo(px - w * 0.5, baseY);
    ctx.lineTo(px + w * 0.08, baseY);
    ctx.closePath();
    ctx.fill();

    // Shaded right slope
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.moveTo(px, baseY - h);
    ctx.lineTo(px + w * 0.08, baseY);
    ctx.lineTo(px + w * 0.5, baseY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSnowPeaks(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  groundY: number,
  offset: number
): void {
  ctx.save();
  const spacing = 220;
  const startIdx = Math.floor((offset - 160) / spacing);
  const endIdx = Math.ceil((offset + worldW + 160) / spacing);

  for (let i = startIdx; i <= endIdx; i++) {
    const px = i * spacing - offset;
    const h = 135 + ((Math.abs(i) * 37) % 55);
    const w = 260;
    const baseY = groundY - 40;

    ctx.fillStyle = '#BFDBFE';
    ctx.beginPath();
    ctx.moveTo(px, baseY - h);
    ctx.lineTo(px - w * 0.55, baseY);
    ctx.lineTo(px + w * 0.55, baseY);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(px, baseY - h);
    ctx.lineTo(px - w * 0.2, baseY - h * 0.62);
    ctx.lineTo(px - w * 0.06, baseY - h * 0.68);
    ctx.lineTo(px + w * 0.07, baseY - h * 0.6);
    ctx.lineTo(px + w * 0.21, baseY - h * 0.64);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRain(ctx: CanvasRenderingContext2D, drops: RainDrop[], alphaMult: number, worldW: number): void {
  if (drops.length === 0 || alphaMult <= 0.01) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6;

  // Batch into two opacity passes (2 draw calls instead of 95)
  ctx.strokeStyle = `rgba(219, 234, 254, ${0.42 * alphaMult})`;
  ctx.beginPath();
  for (let i = 0; i < drops.length; i += 2) {
    const d = drops[i];
    if (d.x < -30 || d.x > worldW + 30) continue;
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
  }
  ctx.stroke();

  ctx.strokeStyle = `rgba(219, 234, 254, ${0.68 * alphaMult})`;
  ctx.beginPath();
  for (let i = 1; i < drops.length; i += 2) {
    const d = drops[i];
    if (d.x < -30 || d.x > worldW + 30) continue;
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
  }
  ctx.stroke();

  ctx.restore();
}

function drawSnow(
  ctx: CanvasRenderingContext2D,
  flakes: SnowFlake[],
  time: number,
  alphaMult: number,
  foregroundOnly: boolean,
  worldW: number
): void {
  if (flakes.length === 0 || alphaMult <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(255, 255, 255, ${0.76 * alphaMult})`;
  ctx.beginPath();
  for (let i = 0; i < flakes.length; i++) {
    const isFg = i % 4 === 0;
    if (foregroundOnly !== isFg) continue;
    const f = flakes[i];
    const sx = f.x + Math.sin(time * f.swayFreq + f.phase) * f.swayAmp;
    if (sx < -20 || sx > worldW + 20) continue;
    const r = isFg ? f.radius * 1.25 : f.radius;
    ctx.moveTo(sx + r, f.y);
    ctx.arc(sx, f.y, r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

function drawSkyIsland(
  ctx: CanvasRenderingContext2D,
  island: SkyIsland,
  time: number,
  snowyW: number
): void {
  const bob = Math.sin(time * 1.4 + island.bobPhase) * 5;
  const x = island.x;
  const y = island.y + bob;
  const w = island.width * island.scale;
  const h = 34 * island.scale;

  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#B47B56';
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, 0);
  ctx.lineTo(w * 0.44, 0);
  ctx.lineTo(w * 0.14, h * 1.15);
  ctx.lineTo(-w * 0.08, h * 0.92);
  ctx.lineTo(-w * 0.24, h * 1.05);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#925E3D';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.44, 0);
  ctx.lineTo(w * 0.14, h * 1.15);
  ctx.closePath();
  ctx.fill();

  if (island.hasWaterfall) {
    const flowOffset = (time * 36) % 14;
    ctx.fillStyle = 'rgba(125, 211, 252, 0.78)';
    ctx.fillRect(w * 0.08, 2, 7 * island.scale, h * 1.55);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(w * 0.08 + 1.5, 4 + flowOffset, 2.5 * island.scale, 8);
    ctx.fillRect(w * 0.08 + 1.5, 24 + flowOffset, 2.5 * island.scale, 6);
  }

  ctx.fillStyle = snowyW > 0.4 ? lerpColorStr([74, 222, 128], [226, 242, 252], snowyW * 0.8) : '#4ADE80';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -10 * island.scale, w, 16 * island.scale, 8 * island.scale);
  ctx.fill();

  const s = island.scale;
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-w * 0.22, -24 * s, 5 * s, 15 * s);
  ctx.fillStyle = snowyW > 0.4 ? lerpColorStr([34, 197, 94], [219, 234, 254], snowyW * 0.75) : '#22C55E';
  ctx.beginPath();
  ctx.arc(-w * 0.22 + 2.5 * s, -28 * s, 12 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = snowyW > 0.4 ? lerpColorStr([22, 163, 74], [191, 219, 254], snowyW * 0.7) : '#16A34A';
  ctx.beginPath();
  ctx.arc(-w * 0.12, -21 * s, 8 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  cloud: Cloud,
  grayMix: number,
  scaleBoost: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.translate(cloud.x, cloud.y);
  ctx.scale(cloud.scale * scaleBoost, cloud.scale * scaleBoost);

  if (isNight) {
    ctx.fillStyle = `rgba(99, 102, 241, ${0.28 + grayMix * 0.15})`;
  } else {
    const r = Math.round(lerp(255, 198, grayMix));
    const g = Math.round(lerp(255, 212, grayMix));
    const b = Math.round(lerp(255, 228, grayMix));
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.96, cloud.opacity + grayMix * 0.1)})`;
  }

  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(22, -8, 26, 0, Math.PI * 2);
  ctx.arc(48, -2, 20, 0, Math.PI * 2);
  ctx.arc(64, 6, 14, 0, Math.PI * 2);
  ctx.arc(-18, 6, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillRect(-20, 4, 86, 16);
  ctx.restore();
}

function drawHillLayer(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  groundY: number,
  offset: number,
  freq: number,
  amp: number,
  baseHeight: number,
  color: string,
  withTrees: boolean,
  snowyW: number,
  worldId: WorldId
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, groundY);

  const step = 18;
  for (let x = -10; x <= worldW + 20; x += step) {
    const wx = x + offset;
    const h =
      Math.sin(wx * freq) * amp * 0.65 +
      Math.cos(wx * freq * 0.52 + 1.3) * amp * 0.35;
    ctx.lineTo(x, groundY - baseHeight - h);
  }

  ctx.lineTo(worldW + 20, groundY);
  ctx.closePath();
  ctx.fill();

  if (withTrees) {
    const spacing = 135;
    const startIdx = Math.floor((offset - 80) / spacing);
    const endIdx = Math.ceil((offset + worldW + 80) / spacing);

    for (let i = startIdx; i <= endIdx; i++) {
      const treeWorldX = i * spacing + ((i * 53) % 45);
      const screenX = treeWorldX - offset;
      const h =
        Math.sin(treeWorldX * freq) * amp * 0.65 +
        Math.cos(treeWorldX * freq * 0.52 + 1.3) * amp * 0.35;
      const baseY = groundY - baseHeight - h + 6;
      const treeH = 26 + ((Math.abs(i) * 19) % 16);

      if (worldId === 'night') {
        ctx.fillStyle = '#0F172A';
      } else if (worldId === 'snow') {
        ctx.fillStyle = '#60A5FA';
      } else {
        ctx.fillStyle =
          snowyW > 0.25 ? lerpColorStr([16, 185, 129], [148, 198, 212], snowyW * 0.85) : '#10B981';
      }

      ctx.beginPath();
      ctx.moveTo(screenX, baseY - treeH);
      ctx.lineTo(screenX - treeH * 0.42, baseY);
      ctx.lineTo(screenX + treeH * 0.42, baseY);
      ctx.closePath();
      ctx.fill();

      if (snowyW > 0.2 || worldId === 'snow') {
        const capAlpha = worldId === 'snow' ? 0.92 : snowyW * 0.85;
        ctx.fillStyle = `rgba(255, 255, 255, ${capAlpha})`;
        ctx.beginPath();
        ctx.moveTo(screenX, baseY - treeH);
        ctx.lineTo(screenX - treeH * 0.18, baseY - treeH * 0.56);
        ctx.lineTo(screenX + treeH * 0.18, baseY - treeH * 0.56);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawButterfly(ctx: CanvasRenderingContext2D, b: Butterfly, time: number): void {
  const flap = Math.sin(time * 16 + b.phase);
  ctx.save();
  ctx.translate(b.x, b.y + Math.sin(time * 4 + b.phase) * 8);
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.ellipse(-3, -2, 4.5, Math.max(1.5, Math.abs(flap) * 5.5), -0.4, 0, Math.PI * 2);
  ctx.ellipse(3, -2, 4.5, Math.max(1.5, Math.abs(flap) * 5.5), 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFirefly(ctx: CanvasRenderingContext2D, b: Butterfly, time: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(time * 6 + b.phase);
  const fy = b.y + Math.sin(time * 3 + b.phase) * 10;
  ctx.save();
  ctx.fillStyle = `rgba(250, 204, 21, ${0.25 * pulse})`;
  ctx.beginPath();
  ctx.arc(b.x, fy, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(254, 240, 138, ${0.7 + 0.3 * pulse})`;
  ctx.beginPath();
  ctx.arc(b.x, fy, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  groundY: number,
  scrollX: number,
  flowers: Flower[],
  time: number,
  weatherWeights: Record<WeatherKind, number>,
  worldId: WorldId
): void {
  const snowyW = worldId === 'snow' ? 1 : weatherWeights.snowy;

  // Base earth / sand / permafrost
  const dirtGrad = ctx.createLinearGradient(0, groundY, 0, worldH);
  if (worldId === 'desert') {
    dirtGrad.addColorStop(0, '#D97706');
    dirtGrad.addColorStop(0.5, '#B45309');
    dirtGrad.addColorStop(1, '#92400E');
  } else if (worldId === 'snow') {
    dirtGrad.addColorStop(0, '#64748B');
    dirtGrad.addColorStop(0.5, '#475569');
    dirtGrad.addColorStop(1, '#334155');
  } else if (worldId === 'night') {
    dirtGrad.addColorStop(0, '#1E293B');
    dirtGrad.addColorStop(0.5, '#0F172A');
    dirtGrad.addColorStop(1, '#020617');
  } else {
    dirtGrad.addColorStop(0, weatherWeights.rainy > 0.4 ? '#92400E' : '#B45309');
    dirtGrad.addColorStop(0.35, '#92400E');
    dirtGrad.addColorStop(1, '#78350F');
  }
  ctx.fillStyle = dirtGrad;
  ctx.fillRect(-20, groundY, worldW + 40, worldH - groundY + 30);

  // Scrolling ground pebbles (batched into 1 fill call)
  const pebbleSpacing = 85;
  const startP = Math.floor((scrollX - 40) / pebbleSpacing);
  const endP = Math.ceil((scrollX + worldW + 40) / pebbleSpacing);
  ctx.fillStyle = worldId === 'night' ? 'rgba(148, 163, 184, 0.14)' : 'rgba(254, 243, 199, 0.14)';
  ctx.beginPath();
  for (let i = startP; i <= endP; i++) {
    const px = i * pebbleSpacing - scrollX + ((Math.abs(i) * 37) % 40);
    const py = groundY + 32 + ((Math.abs(i) * 23) % 34);
    const rw = 8 + (Math.abs(i) % 7);
    ctx.moveTo(px + rw, py);
    ctx.ellipse(px, py, rw, rw * 0.45, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Top surface strip
  let stripBottom = '#16A34A';
  let stripTop = '#22C55E';
  let stripRim = '#86EFAC';

  if (worldId === 'desert') {
    stripBottom = '#F59E0B';
    stripTop = '#FBBF24';
    stripRim = '#FEF08A';
  } else if (worldId === 'snow') {
    stripBottom = '#BAE6FD';
    stripTop = '#E0F2FE';
    stripRim = '#FFFFFF';
  } else if (worldId === 'night') {
    stripBottom = '#0F766E';
    stripTop = '#14B8A6';
    stripRim = '#5EEAD4';
  } else {
    stripBottom = blendWeatherRGB(weatherWeights, {
      sunny: [22, 163, 74],
      cloudy: [21, 154, 78],
      rainy: [20, 140, 74],
      snowy: [148, 197, 214],
    });
    stripTop = blendWeatherRGB(weatherWeights, {
      sunny: [34, 197, 94],
      cloudy: [34, 184, 96],
      rainy: [28, 168, 92],
      snowy: [226, 242, 250],
    });
    stripRim = blendWeatherRGB(weatherWeights, {
      sunny: [134, 239, 172],
      cloudy: [142, 224, 178],
      rainy: [110, 212, 168],
      snowy: [255, 255, 255],
    });
  }

  ctx.fillStyle = stripBottom;
  ctx.fillRect(-20, groundY - 2, worldW + 40, 22);
  ctx.fillStyle = stripTop;
  ctx.fillRect(-20, groundY - 2, worldW + 40, 12);
  ctx.fillStyle = stripRim;
  ctx.fillRect(-20, groundY - 2, worldW + 40, 3);

  // Scrolling surface tufts (batched into 1 fill call)
  const tuftStep = 44;
  const startT = Math.floor((scrollX - 30) / tuftStep);
  const endT = Math.ceil((scrollX + worldW + 30) / tuftStep);
  ctx.fillStyle = stripTop;
  ctx.beginPath();
  for (let i = startT; i <= endT; i++) {
    const gx = i * tuftStep - scrollX;
    ctx.moveTo(gx - 5, groundY);
    ctx.lineTo(gx - 1, groundY - 7 - (Math.abs(i) % 4));
    ctx.lineTo(gx + 3, groundY);
    ctx.lineTo(gx + 7, groundY - 5 - (Math.abs(i * 3) % 4));
    ctx.lineTo(gx + 10, groundY);
  }
  ctx.fill();

  // Ground flora (flowers / desert shrubs / night glow blossoms, culled offscreen)
  if (worldId !== 'snow') {
    const windBoost = 1 + (weatherWeights.cloudy + weatherWeights.rainy) * 0.9;
    for (const f of flowers) {
      if (f.x < -25 || f.x > worldW + 25) continue;
      const sway = Math.sin(time * 3 * windBoost + f.swayPhase) * (2.5 * windBoost);
      const fx = f.x;
      const fy = groundY + f.yOffset;
      ctx.strokeStyle = worldId === 'desert' ? '#65A30D' : worldId === 'night' ? '#0D9488' : '#15803D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + sway * 0.5, fy - f.size * 0.9, fx + sway, fy - f.size * 1.6);
      ctx.stroke();

      const headX = fx + sway;
      const headY = fy - f.size * 1.6;
      ctx.fillStyle =
        worldId === 'night'
          ? '#A78BFA'
          : worldId === 'desert'
            ? '#FB7185'
            : snowyW > 0.55
              ? '#F8FAFC'
              : f.petalColor;
      for (let p = 0; p < 5; p++) {
        const angle = (p / 5) * Math.PI * 2 + time * 0.4;
        ctx.beginPath();
        ctx.arc(
          headX + Math.cos(angle) * (f.size * 0.45),
          headY + Math.sin(angle) * (f.size * 0.45),
          f.size * 0.34,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(headX, headY, f.size * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayerShadow(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  groundY: number,
  visibility: number
): void {
  const heightAboveGround = Math.max(0, groundY - player.y);
  const scale = Math.max(0.28, 1 - heightAboveGround / 280);
  const alpha = 0.26 * scale * Math.max(0.35, visibility);

  ctx.save();
  ctx.fillStyle = `rgba(15, 23, 42, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(player.x, groundY + 3, 25 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCharacterWithAuras(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  activePowerUps: ActivePowerUpTimers,
  time: number
): void {
  const cx = player.x;
  const cy = player.y - player.height * 0.5;

  // Speed Boost trailing aura
  if (activePowerUps.speed_boost > 0) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const len = 34 + i * 12;
      const yOff = (i - 1.5) * 11;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(167, 139, 250, 0.7)' : 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + yOff);
      ctx.lineTo(cx - 18 - len - Math.sin(time * 25 + i) * 10, cy + yOff);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Coin Magnet pulsing waves
  if (activePowerUps.magnet > 0) {
    ctx.save();
    const pulse = (time * 1.8) % 1;
    const rad = 28 + pulse * 30;
    ctx.strokeStyle = `rgba(236, 72, 153, ${(1 - pulse) * 0.65})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Double Coins orbiting sparkles
  if (activePowerUps.double_coins > 0) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ang = time * 4.5 + (i * Math.PI * 2) / 3;
      const ox = cx + Math.cos(ang) * 32;
      const oy = cy + Math.sin(ang) * 24;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Invulnerability blink after shield break
  ctx.save();
  if (player.invulnerableTimer > 0 && Math.floor(time * 16) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  drawCharacterSprite(ctx, player, charDef, time);
  ctx.restore();

  // Bubble Shield protective dome
  if (activePowerUps.shield > 0) {
    ctx.save();
    const pulse = 1 + Math.sin(time * 5) * 0.04;
    const r = 36 * pulse;
    const grad = ctx.createRadialGradient(cx - 8, cy - 8, 8, cx, cy, r);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    grad.addColorStop(0.75, 'rgba(56, 189, 248, 0.2)');
    grad.addColorStop(1, 'rgba(125, 211, 252, 0.65)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Gloss highlight arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.76, -Math.PI * 0.8, -Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  time: number
): void {
  const centerX = player.x;
  const bob = player.isGrounded ? Math.abs(Math.sin(player.runPhase * 2)) * -3.5 : 0;

  ctx.save();
  ctx.translate(centerX, player.y + bob);
  ctx.scale(player.squashX, player.squashY);
  ctx.translate(0, -player.height * 0.48);
  ctx.rotate(player.spinAngle);

  const legSwing = player.isGrounded
    ? Math.sin(player.runPhase) * 0.72
    : player.vy < 0
      ? -0.45
      : 0.38;
  const tailWag = Math.sin(time * 10 + player.runPhase * 0.5) * 0.18;

  if (charDef.species === 'ninja') {
    drawNinjaSprite(ctx, player, charDef, legSwing, time);
    ctx.restore();
    return;
  }
  if (charDef.species === 'robot') {
    drawRobotSprite(ctx, player, charDef, legSwing, time);
    ctx.restore();
    return;
  }
  if (charDef.species === 'panda') {
    drawPandaSprite(ctx, player, charDef, legSwing, tailWag, time);
    ctx.restore();
    return;
  }
  if (charDef.species === 'dragon') {
    drawDragonSprite(ctx, player, charDef, legSwing, tailWag, time);
    ctx.restore();
    return;
  }
  if (charDef.species === 'astronaut') {
    drawAstronautSprite(ctx, player, charDef, legSwing, time);
    ctx.restore();
    return;
  }
  if (charDef.species === 'wizard') {
    drawWizardSprite(ctx, player, charDef, legSwing, time);
    ctx.restore();
    return;
  }
  if (charDef.species === 'phoenix') {
    drawPhoenixSprite(ctx, player, charDef, legSwing, time);
    ctx.restore();
    return;
  }

  // --- Classic Characters + Golden Fox ---
  if (charDef.species === 'golden_fox') {
    // Lightweight golden sparkle motes orbiting gently
    for (let i = 0; i < 3; i++) {
      const ang = time * 3.8 + i * 2.1;
      const sx = Math.cos(ang) * 26 - 6;
      const sy = Math.sin(ang) * 20 - 6;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(250, 204, 21, 0.75)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Tail by species ---
  ctx.save();
  ctx.translate(-14, 4);
  if (charDef.species === 'bunny') {
    // Fluffy cotton tail
    ctx.fillStyle = charDef.furCream;
    ctx.beginPath();
    ctx.arc(-6, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (charDef.species === 'corgi') {
    // Short stubby happy corgi tail
    ctx.rotate(-0.5 + tailWag * 1.6);
    ctx.fillStyle = charDef.furPrimary;
    ctx.beginPath();
    ctx.ellipse(-6, -2, 8.5, 5.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (charDef.species === 'cat') {
    // Sleek curled crescent cat tail
    ctx.rotate(tailWag * 1.2);
    ctx.strokeStyle = charDef.furPrimary;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.bezierCurveTo(-16, 4, -24, -14, -14, -20);
    ctx.stroke();
  } else {
    // Classic bushy fox tail (fox + golden_fox)
    ctx.rotate(-0.35 + tailWag);
    ctx.fillStyle = charDef.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-15, -2, 19, 10, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = charDef.furCream;
    ctx.beginPath();
    ctx.ellipse(-28, -5, 8.5, 6.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // --- Back Leg ---
  ctx.save();
  ctx.translate(-5, 13);
  ctx.rotate(-legSwing);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.ellipse(1, 15, 5.5, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Torso ---
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.ellipse(5, 4, 10.5, 11, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // --- Front Leg ---
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing);
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9.5, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.ellipse(1.5, 15, 5.8, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Flowing Scarf ---
  const wave1 = Math.sin(player.scarfPhase) * 5;
  const wave2 = Math.cos(player.scarfPhase * 1.3) * 6;
  const lift = Math.max(-10, Math.min(12, player.vy * 0.015));

  ctx.fillStyle = charDef.scarfSecondary;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.quadraticCurveTo(-20, -10 + wave1 + lift * 0.5, -34, -4 + wave2 + lift);
  ctx.lineTo(-32, 3 + wave2 + lift);
  ctx.quadraticCurveTo(-18, -2 + wave1 + lift * 0.5, -4, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.quadraticCurveTo(-22, -16 - wave1 * 0.7 + lift * 0.5, -38, -12 + wave1 + lift);
  ctx.lineTo(-36, -6 + wave1 + lift);
  ctx.quadraticCurveTo(-20, -9 - wave1 * 0.7 + lift * 0.5, -6, -5);
  ctx.closePath();
  ctx.fill();

  // --- Head & Ears by species ---
  ctx.save();
  ctx.translate(5, -18);
  const headTilt = player.isGrounded ? Math.sin(player.runPhase) * 0.04 : -0.06;
  ctx.rotate(headTilt);

  if (charDef.species === 'bunny') {
    ctx.fillStyle = charDef.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-6, -24, 5.5, 16, -0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = charDef.furPrimary;
    ctx.beginPath();
    ctx.ellipse(6, -25, 6, 17, 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = charDef.earInner;
    ctx.beginPath();
    ctx.ellipse(6, -24, 3.2, 11.5, 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (charDef.species === 'corgi') {
    ctx.fillStyle = charDef.furSecondary;
    ctx.beginPath();
    ctx.ellipse(-7, -18, 7, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = charDef.furPrimary;
    ctx.beginPath();
    ctx.ellipse(8, -19, 7.5, 11.5, 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = charDef.earInner;
    ctx.beginPath();
    ctx.ellipse(8, -18, 4, 7, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = charDef.furSecondary;
    ctx.beginPath();
    ctx.moveTo(-9, -11);
    ctx.lineTo(-14, -29);
    ctx.lineTo(1, -16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = charDef.furPrimary;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, -31);
    ctx.lineTo(14, -10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = charDef.earInner;
    ctx.beginPath();
    ctx.moveTo(3, -14);
    ctx.lineTo(8.5, -26);
    ctx.lineTo(11.5, -12);
    ctx.closePath();
    ctx.fill();
  }

  // Head main shape
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(2, -2, 18.5, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Fox forehead star crest
  if (charDef.species === 'golden_fox') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5, -11, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(5, -11, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheek & muzzle cream fur
  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.quadraticCurveTo(4, -2, 19, 1);
  ctx.quadraticCurveTo(21, 9, 12, 13);
  ctx.quadraticCurveTo(0, 14, -7, 8);
  ctx.closePath();
  ctx.fill();

  if (charDef.species === 'cat') {
    ctx.strokeStyle = 'rgba(224, 231, 255, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(14, 3);
    ctx.lineTo(24, 1);
    ctx.moveTo(14, 6);
    ctx.lineTo(24, 7);
    ctx.stroke();
  }

  // Cheek blush
  ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
  ctx.beginPath();
  ctx.ellipse(2, 4.5, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute nose
  ctx.fillStyle = charDef.species === 'bunny' ? '#FB7185' : '#291509';
  ctx.beginPath();
  ctx.ellipse(19.5, 1, 3.3, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(18.8, 0.2, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Smile
  ctx.strokeStyle = charDef.species === 'cat' ? '#1E1B4B' : '#431407';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(14, 5, 3.2, 0.15, Math.PI * 0.85);
  ctx.stroke();

  drawStandardEyes(ctx, player, charDef.species === 'cat' ? '#FDE047' : '#1E293B', charDef.species === 'cat');

  ctx.restore();

  // Scarf Collar Wrap
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.roundRect(-8, -11, 20, 8, 4);
  ctx.fill();
  ctx.fillStyle = charDef.scarfSecondary;
  ctx.beginPath();
  ctx.roundRect(-4, -9, 8, 4, 2);
  ctx.fill();

  ctx.restore();
}

function drawStandardEyes(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  eyeColor: string,
  slitPupil = false,
  eyeX = 8.2,
  eyeY = -3.5
): void {
  if (player.hurtTimer > 0) {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3.2, eyeY - 2.5);
    ctx.lineTo(eyeX + 2.8, eyeY + 3.5);
    ctx.moveTo(eyeX + 2.8, eyeY - 2.5);
    ctx.lineTo(eyeX - 3.2, eyeY + 3.5);
    ctx.stroke();
  } else if (player.isSpinning) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(eyeX - 0.2, eyeY + 1.5, 4, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (player.isBlinking) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3.7, eyeY + 0.5);
    ctx.lineTo(eyeX + 3.3, eyeY + 0.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 3.6, 4.3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (slitPupil) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(eyeX + 0.4, eyeY, 1.5, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(eyeX + 1.2, eyeY - 1.6, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX - 1.1, eyeY + 1.4, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNinjaSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  _time: number
): void {
  const wave1 = Math.sin(player.scarfPhase * 1.15) * 6;
  const wave2 = Math.cos(player.scarfPhase * 1.4) * 7;
  const lift = Math.max(-10, Math.min(12, player.vy * 0.015));

  // Stealth forward lean
  ctx.rotate(0.08);

  // Katana sheath on back
  ctx.save();
  ctx.translate(-10, -4);
  ctx.rotate(-0.75);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-2.5, -18, 5, 28, 2.5);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-5, -18, 10, 3);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(-2, -24, 4, 6);
  ctx.restore();

  // Back Leg
  ctx.save();
  ctx.translate(-5, 13);
  ctx.rotate(-legSwing * 1.1);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.ellipse(1, 15, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shinobi Tunic Torso
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-14, -11, 28, 27, 11);
  ctx.fill();
  // Sash belt
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.fillRect(-13, 5, 26, 5);

  // Front Leg
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing * 1.1);
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9.5, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.ellipse(1.5, 15, 5.8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head & Twin Streaming Headband Ribbons
  ctx.save();
  ctx.translate(5, -18);

  // Twin crimson ribbons streaming backward
  ctx.fillStyle = charDef.scarfSecondary;
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.quadraticCurveTo(-28, -11 + wave1 + lift * 0.5, -44, -3 + wave2 + lift);
  ctx.lineTo(-42, 3 + wave2 + lift);
  ctx.quadraticCurveTo(-26, -4 + wave1 + lift * 0.5, -12, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.moveTo(-12, -10);
  ctx.quadraticCurveTo(-30, -18 - wave1 * 0.6 + lift * 0.5, -48, -12 + wave1 + lift);
  ctx.lineTo(-46, -6 + wave1 + lift);
  ctx.quadraticCurveTo(-28, -11 - wave1 * 0.6 + lift * 0.5, -12, -5);
  ctx.closePath();
  ctx.fill();

  // Hooded Head
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(1, -2, 17.5, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face Opening + Mask
  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.roundRect(-3, -8, 20, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-4, 0, 21.5, 12, 5);
  ctx.fill();

  // Crimson Headband + Steel Forehead Plate
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.roundRect(-16, -12, 33, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(4, -11.5, 11, 5, 2);
  ctx.fill();

  // Focused Ninja Eyes
  drawStandardEyes(ctx, player, '#0F172A', false, 8.5, -3.5);
  ctx.restore();
}

function drawRobotSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  time: number
): void {
  const pulse = 0.6 + 0.4 * Math.sin(time * 8);
  const antennaBob = Math.sin(time * 12) * 2.5;

  // Hover jet flames when airborne
  if (!player.isGrounded) {
    const flameLen = 10 + Math.sin(time * 35) * 4;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(-6, 26);
    ctx.lineTo(0, 26 + flameLen);
    ctx.lineTo(6, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(-3, 26);
    ctx.lineTo(0, 24 + flameLen * 0.6);
    ctx.lineTo(3, 26);
    ctx.closePath();
    ctx.fill();
  }

  // Back Leg
  ctx.save();
  ctx.translate(-5, 13);
  ctx.rotate(-legSwing * 0.85);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-4, 0, 8, 15, 3);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.roundRect(-4, 12, 11, 5.5, 2.5);
  ctx.fill();
  ctx.restore();

  // Chassis Torso
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-15, -10, 30, 25, 8);
  ctx.fill();
  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.roundRect(-10, -5, 22, 16, 5);
  ctx.fill();

  // Glowing Cyan Power Core
  ctx.fillStyle = `rgba(6, 182, 212, ${0.35 + pulse * 0.35})`;
  ctx.beginPath();
  ctx.arc(2, 3, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22D3EE';
  ctx.beginPath();
  ctx.arc(2, 3, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Front Leg
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing * 0.85);
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.roundRect(-4, 0, 8.5, 15, 3);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.roundRect(-4, 12, 11.5, 5.5, 2.5);
  ctx.fill();
  ctx.restore();

  // Robot Head & Antenna
  ctx.save();
  ctx.translate(4, -20);

  // Spring Antenna
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(antennaBob * 0.6, -24);
  ctx.stroke();
  ctx.fillStyle = pulse > 0.7 ? '#67E8F9' : '#06B6D4';
  ctx.beginPath();
  ctx.arc(antennaBob * 0.6, -26, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Ear bolts
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.roundRect(-19, -5, 5, 10, 2.5);
  ctx.fill();

  // Rounded Monitor Head
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-16, -15, 34, 27, 9);
  ctx.fill();

  // Dark Visor Screen
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-8, -10, 24, 17, 5.5);
  ctx.fill();

  // Animated LED Eyes
  if (player.hurtTimer > 0) {
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(10, 1);
    ctx.moveTo(10, -5);
    ctx.lineTo(4, 1);
    ctx.stroke();
  } else if (player.isSpinning) {
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(8, -1, 4, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (player.isBlinking) {
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(3, -3, 10, 2);
  } else {
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(1, -6, 5, 7, 2);
    ctx.roundRect(9, -6, 5, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2.5, -5, 2, 2);
    ctx.fillRect(10.5, -5, 2, 2);
  }

  ctx.restore();
}

function drawPandaSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  tailWag: number,
  time: number
): void {
  const earWiggle = Math.sin(player.runPhase * 2) * 0.08;
  const wave1 = Math.sin(player.scarfPhase) * 4.5;
  const lift = Math.max(-8, Math.min(10, player.vy * 0.012));

  // Cute round black-white tail
  ctx.save();
  ctx.translate(-16, 4);
  ctx.rotate(tailWag);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.arc(-4, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Back Leg (black)
  ctx.save();
  ctx.translate(-5, 13);
  ctx.rotate(-legSwing * 0.9);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-5, 0, 10, 16, 5);
  ctx.fill();
  ctx.restore();

  // Plump White Torso + Black Shoulder Band
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(0, 2, 19, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.ellipse(1, -6, 17, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front Leg (black)
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing * 0.9);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-5, 0, 10.5, 16, 5);
  ctx.fill();
  ctx.restore();

  // Bamboo Green Scarf
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.moveTo(-6, -9);
  ctx.quadraticCurveTo(-20, -13 - wave1 + lift * 0.5, -34, -8 + wave1 + lift);
  ctx.lineTo(-32, -2 + wave1 + lift);
  ctx.quadraticCurveTo(-18, -6 - wave1 + lift * 0.5, -5, -4);
  ctx.closePath();
  ctx.fill();

  // Panda Head
  ctx.save();
  ctx.translate(5, -18);
  ctx.rotate(Math.sin(time * 8) * 0.03);

  // Round Black Ears
  ctx.save();
  ctx.rotate(earWiggle);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.arc(-10, -14, 7.5, 0, Math.PI * 2);
  ctx.arc(11, -15, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Round Fluffy White Head
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(2, -1, 19.5, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Black Eye Patch
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.ellipse(8.5, -3, 6.5, 7.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek & nose
  ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
  ctx.beginPath();
  ctx.ellipse(1, 5, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(18.5, 1, 3.6, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute Eyes inside patch (white sclera + sparkle)
  if (player.hurtTimer > 0) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6, -6);
    ctx.lineTo(11, 0);
    ctx.moveTo(11, -6);
    ctx.lineTo(6, 0);
    ctx.stroke();
  } else if (player.isBlinking) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5, -3);
    ctx.lineTo(11.5, -3);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(9.2, -4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(9.8, -4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Collar
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.roundRect(-8, -11, 20, 7, 3.5);
  ctx.fill();
}

function drawDragonSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  tailWag: number,
  time: number
): void {
  const wingFlap = Math.sin(time * (player.isGrounded ? 10 : 22)) * 0.45;

  // Tail with fiery tip
  ctx.save();
  ctx.translate(-14, 5);
  ctx.rotate(-0.2 + tailWag * 1.4);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.quadraticCurveTo(-18, 2, -28, -8);
  ctx.lineTo(-25, 2);
  ctx.quadraticCurveTo(-15, 8, 0, 5);
  ctx.closePath();
  ctx.fill();
  // Tail flame spark
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.arc(-28, -5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(-28, -5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Flapping Dragon Wing (behind body)
  ctx.save();
  ctx.translate(-4, -3);
  ctx.rotate(-0.45 + wingFlap);
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-22, -16);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-20, 4);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = charDef.furCream;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-22, -16);
  ctx.stroke();
  ctx.restore();

  // Back Leg
  ctx.save();
  ctx.translate(-5, 13);
  ctx.rotate(-legSwing);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.ellipse(1, 15, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dragon Torso & Gold Belly Plates
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.ellipse(6, 4, 9.5, 11, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Front Leg
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing);
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9.5, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.ellipse(1.5, 15, 5.8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dragon Head & Horns
  ctx.save();
  ctx.translate(6, -18);

  // Cute Golden Horns
  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.lineTo(-12, -27);
  ctx.lineTo(-1, -15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1, -14);
  ctx.lineTo(4, -28);
  ctx.lineTo(9, -13);
  ctx.closePath();
  ctx.fill();

  // Head & Snout
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(2, -2, 18, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(15, 1, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nostril spark
  ctx.fillStyle = '#064E3B';
  ctx.beginPath();
  ctx.arc(20, -1, 1.8, 0, Math.PI * 2);
  ctx.fill();

  drawStandardEyes(ctx, player, '#FDE047', true, 7.5, -4);
  ctx.restore();
}

function drawAstronautSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  time: number
): void {
  // Jetpack on back
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-21, -8, 12, 22, 4);
  ctx.fill();

  // Jetpack flames when jumping/airborne
  if (!player.isGrounded) {
    const flameH = 12 + Math.sin(time * 40) * 4;
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(-19, 14);
    ctx.lineTo(-15, 14 + flameH);
    ctx.lineTo(-11, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-17, 14);
    ctx.lineTo(-15, 12 + flameH * 0.65);
    ctx.lineTo(-13, 14);
    ctx.closePath();
    ctx.fill();
  }

  // Back Leg
  ctx.save();
  ctx.translate(-5, 13);
  ctx.rotate(-legSwing * 0.9);
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 9.5, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.roundRect(-4.5, 12, 12, 5.5, 2.5);
  ctx.fill();
  ctx.restore();

  // Spacesuit Torso
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-14, -10, 28, 26, 10);
  ctx.fill();
  ctx.fillStyle = charDef.scarfPrimary;
  ctx.fillRect(-13, 3, 26, 4.5);
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.roundRect(1, -5, 9, 6, 2);
  ctx.fill();

  // Front Leg
  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing * 0.9);
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.roundRect(-4.5, 0, 10, 16, 4.5);
  ctx.fill();
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.roundRect(-4.5, 12, 12.5, 5.5, 2.5);
  ctx.fill();
  ctx.restore();

  // Space Helmet
  ctx.save();
  ctx.translate(4, -20);

  // Tiny helmet antenna
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -16);
  ctx.lineTo(-10, -24);
  ctx.stroke();
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.arc(-10, -25, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Outer white shell
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.arc(1, -1, 19.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gold/Sky Reflective Visor
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(5, -1, 13.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.ellipse(5, -1, 12, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Visor eyes & reflection arc
  drawStandardEyes(ctx, player, '#38BDF8', false, 8, -2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(3, -3, 9, -Math.PI * 0.85, -Math.PI * 0.45);
  ctx.stroke();

  ctx.restore();
}

function drawWizardSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  time: number
): void {
  // Orbiting frost crystal shards (lightweight diamonds)
  for (let i = 0; i < 3; i++) {
    const ang = time * 3.2 + (i * Math.PI * 2) / 3;
    const cx = Math.cos(ang) * 29;
    const cy = Math.sin(ang) * 18 - 6;
    ctx.fillStyle = i % 2 === 0 ? '#7DD3FC' : '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4.5);
    ctx.lineTo(cx + 3.5, cy);
    ctx.lineTo(cx, cy + 4.5);
    ctx.lineTo(cx - 3.5, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Boots peeking from robe
  ctx.save();
  ctx.translate(-5, 14);
  ctx.rotate(-legSwing * 0.8);
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.roundRect(-4, 0, 9, 13, 4);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(5, 14);
  ctx.rotate(legSwing * 0.8);
  ctx.fillStyle = charDef.pawColor;
  ctx.beginPath();
  ctx.roundRect(-4, 0, 9, 13, 4);
  ctx.fill();
  ctx.restore();

  // Flowing Frost Wizard Robe
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(10, -10);
  ctx.lineTo(16, 19);
  ctx.lineTo(-17, 19);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = charDef.furCream;
  ctx.fillRect(-16, 14, 31, 4);

  // Head, Beard & Pointed Hat
  ctx.save();
  ctx.translate(4, -18);

  // Face
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.arc(2, -1, 14, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy White Beard
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(8, 22, 17, 4);
  ctx.quadraticCurveTo(10, 0, -4, 2);
  ctx.fill();

  drawStandardEyes(ctx, player, '#0284C7', false, 7.5, -3);

  // Wide-brimmed Pointed Wizard Hat
  const tipSway = Math.sin(player.scarfPhase * 0.8) * 3;
  ctx.fillStyle = charDef.furSecondary;
  ctx.beginPath();
  ctx.ellipse(2, -11, 22, 5.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.quadraticCurveTo(-4, -29, -8 + tipSway, -40);
  ctx.quadraticCurveTo(6, -27, 14, -12);
  ctx.closePath();
  ctx.fill();

  // Hat Band + Star
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(-10, -15, 22, 4);
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(3, -23, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPhoenixSprite(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  charDef: CharacterDef,
  legSwing: number,
  time: number
): void {
  const wingFlap = Math.sin(time * (player.isGrounded ? 12 : 24)) * 0.42;
  const wave1 = Math.sin(player.scarfPhase * 1.2) * 6;
  const wave2 = Math.cos(player.scarfPhase * 1.5) * 6;

  // Lightweight rising ember motes
  for (let i = 0; i < 3; i++) {
    const offset = ((time * 24 + i * 11) % 28);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(249, 115, 22, 0.8)';
    ctx.beginPath();
    ctx.arc(-18 - i * 6, 4 - offset, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing 3-layer Flame Tail Feathers
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.quadraticCurveTo(-30, -4 + wave1, -46, 6 + wave2);
  ctx.quadraticCurveTo(-28, 12 + wave1, -10, 9);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(-10, -1);
  ctx.quadraticCurveTo(-28, -10 - wave2 * 0.6, -42, -5 + wave1);
  ctx.quadraticCurveTo(-25, 3 - wave2 * 0.6, -10, 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(-10, 2);
  ctx.quadraticCurveTo(-23, 0 + wave1 * 0.5, -34, 2 + wave2 * 0.5);
  ctx.quadraticCurveTo(-22, 6 + wave1 * 0.5, -10, 6);
  ctx.closePath();
  ctx.fill();

  // Golden Talons / Legs
  ctx.save();
  ctx.translate(-4, 13);
  ctx.rotate(-legSwing * 0.9);
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.roundRect(-3.5, 0, 7, 15, 3.5);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(4, 13);
  ctx.rotate(legSwing * 0.9);
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.roundRect(-3.5, 0, 7, 15, 3.5);
  ctx.fill();
  ctx.restore();

  // Phoenix Body & Golden Breast
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(0, 2, 17, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = charDef.furCream;
  ctx.beginPath();
  ctx.ellipse(6, 4, 9, 10, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping Flame Wing
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(-0.35 + wingFlap);
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-18, -22, -30, -10);
  ctx.quadraticCurveTo(-22, 4, -6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.quadraticCurveTo(-15, -14, -22, -6);
  ctx.quadraticCurveTo(-14, 3, -4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head, Crown Crest & Beak
  ctx.save();
  ctx.translate(6, -17);

  // Flame Crest Feathers
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.quadraticCurveTo(-16, -28, -22, -20);
  ctx.quadraticCurveTo(-12, -14, -6, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(-6, -30, -13, -25);
  ctx.quadraticCurveTo(-6, -15, -2, -10);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = charDef.furPrimary;
  ctx.beginPath();
  ctx.ellipse(2, -1, 15.5, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden Beak
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(15, -3);
  ctx.lineTo(25, 2);
  ctx.lineTo(15, 6);
  ctx.closePath();
  ctx.fill();

  drawStandardEyes(ctx, player, '#FEF08A', false, 8, -3);
  ctx.restore();
}

function drawCoin(ctx: CanvasRenderingContext2D, coin: Coin, time: number): void {
  const bob = Math.sin(time * 4.5 + coin.phase) * 3.5;
  const spin = Math.cos(time * 5.2 + coin.phase);
  const scaleX = Math.max(0.22, Math.abs(spin));
  const r = coin.radius;

  ctx.save();
  ctx.translate(coin.x, coin.y + bob);

  ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(scaleX, 1);

  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(1.5, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(-1.8, -1.8, r * 0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.roundRect(-2.4, -r * 0.42, 4.8, r * 0.84, 2.4);
  ctx.fill();

  ctx.restore();
}

function drawPowerUpOrb(ctx: CanvasRenderingContext2D, orb: PowerUpOrb, time: number): void {
  const def = getPowerUpDef(orb.kind);
  const bob = Math.sin(time * 4 + orb.phase) * 5;
  const pulse = 1 + Math.sin(time * 6 + orb.phase) * 0.08;
  const r = orb.radius;

  ctx.save();
  ctx.translate(orb.x, orb.y + bob);

  // Outer glowing halo
  ctx.fillStyle = def.color;
  ctx.globalAlpha = 0.24;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.55 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = def.color;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Distinct symbol inside orb
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (orb.kind === 'magnet') {
    ctx.beginPath();
    ctx.arc(0, -1, 6.5, Math.PI, 0, false);
    ctx.lineTo(6.5, 6);
    ctx.moveTo(-6.5, -1);
    ctx.lineTo(-6.5, 6);
    ctx.stroke();
  } else if (orb.kind === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -5);
    ctx.lineTo(6, 3);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, 3);
    ctx.lineTo(-7, -5);
    ctx.closePath();
    ctx.fill();
  } else if (orb.kind === 'double_coins') {
    ctx.font = '800 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2x', 0, 1);
  } else {
    // Speed boost lightning bolt
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.lineTo(-5, 1);
    ctx.lineTo(0, 1);
    ctx.lineTo(-2, 9);
    ctx.lineTo(5, -1);
    ctx.lineTo(0, -1);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  time: number,
  worldId: WorldId
): void {
  ctx.save();
  ctx.translate(obs.x, obs.y);

  const w = obs.width;
  const h = obs.height;

  if (obs.kind === 'stump') {
    if (worldId === 'desert') {
      // Sandstone rock cairn
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(2, 14, w - 4, h - 14, 8);
      ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(7, 4, w - 14, 18, 7);
      ctx.fill();
      ctx.fillStyle = '#FCD34D';
      ctx.beginPath();
      ctx.ellipse(w * 0.4, 9, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (worldId === 'snow') {
      // Frosted pine log
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.roundRect(2, 6, w - 4, h - 6, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(0, 0, w, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.arc(10, 13, 5, 0, Math.PI * 2);
      ctx.arc(w - 11, 13, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Forest / Night log stump
      ctx.fillStyle = worldId === 'night' ? '#334155' : '#78350F';
      ctx.beginPath();
      ctx.moveTo(4, 6);
      ctx.lineTo(w - 4, 6);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = worldId === 'night' ? '#475569' : '#92400E';
      ctx.beginPath();
      ctx.roundRect(10, 12, 8, h - 14, 3);
      ctx.roundRect(w - 19, 14, 7, h - 16, 3);
      ctx.fill();

      ctx.fillStyle = worldId === 'night' ? '#99F6E4' : '#FDE68A';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 7, w * 0.46, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = worldId === 'night' ? '#0F766E' : '#B45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 7, w * 0.3, 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = worldId === 'night' ? '#2DD4BF' : '#22C55E';
      ctx.beginPath();
      ctx.arc(9, h - 6, 8, 0, Math.PI * 2);
      ctx.arc(16, h - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (obs.kind === 'bramble') {
    if (worldId === 'desert') {
      // Saguaro Cactus
      const cx = w * 0.5;
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.roundRect(cx - 9, 2, 18, h - 2, 9);
      ctx.roundRect(6, 16, 14, 9, 4);
      ctx.roundRect(6, 8, 9, 16, 4.5);
      ctx.roundRect(w - 20, 20, 14, 9, 4);
      ctx.roundRect(w - 15, 11, 9, 18, 4.5);
      ctx.fill();

      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.roundRect(cx - 4, 6, 4, h - 12, 2);
      ctx.fill();

      // Cute pink cactus bloom
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(cx, 3, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (worldId === 'snow') {
      // Jagged Ice Crystal Cluster
      const cx = w * 0.5;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(cx - 18, h);
      ctx.lineTo(cx - 10, 12);
      ctx.lineTo(cx, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.moveTo(cx + 2, h);
      ctx.lineTo(cx + 14, 10);
      ctx.lineTo(cx + 22, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(cx - 9, h);
      ctx.lineTo(cx, 2);
      ctx.lineTo(cx + 11, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(cx - 4, h - 8);
      ctx.lineTo(cx, 8);
      ctx.lineTo(cx + 2, h - 8);
      ctx.closePath();
      ctx.fill();
    } else {
      // Forest Berry Bramble or Night Glowing Crystal Bush
      const cx = w * 0.5;
      const cy = h * 0.58;
      ctx.fillStyle = worldId === 'night' ? '#38BDF8' : '#FDE047';
      const spikes = 7;
      for (let i = 0; i < spikes; i++) {
        const ang = Math.PI + (i / (spikes - 1)) * Math.PI;
        const tipX = cx + Math.cos(ang) * (w * 0.56);
        const tipY = cy + Math.sin(ang) * (h * 0.62);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang - 0.18) * (w * 0.32), cy + Math.sin(ang - 0.18) * (h * 0.35));
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(cx + Math.cos(ang + 0.18) * (w * 0.32), cy + Math.sin(ang + 0.18) * (h * 0.35));
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = worldId === 'night' ? '#312E81' : '#4C1D95';
      ctx.beginPath();
      ctx.arc(cx - 14, cy + 4, 16, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy + 4, 16, 0, Math.PI * 2);
      ctx.arc(cx, cy - 8, 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = worldId === 'night' ? '#4338CA' : '#6D28D9';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 4, 12, 0, Math.PI * 2);
      ctx.arc(cx + 9, cy + 1, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = worldId === 'night' ? '#5EEAD4' : '#FB7185';
      ctx.beginPath();
      ctx.arc(cx - 9, cy - 6, 4, 0, Math.PI * 2);
      ctx.arc(cx + 10, cy - 2, 3.8, 0, Math.PI * 2);
      ctx.arc(cx, cy + 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (obs.kind === 'totem') {
    if (worldId === 'snow') {
      // Stacked Snowman Totem
      const cx = w * 0.5;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(cx, h - 18, 18, 0, Math.PI * 2);
      ctx.arc(cx, h - 46, 14, 0, Math.PI * 2);
      ctx.arc(cx, 18, 11, 0, Math.PI * 2);
      ctx.fill();
      // Scarf
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(cx - 11, 26, 22, 6, 3);
      ctx.fill();
      // Carrot nose & eyes
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(cx - 2, 18);
      ctx.lineTo(cx - 14, 20);
      ctx.lineTo(cx - 2, 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx - 5, 14, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (worldId === 'desert') {
      // Desert Carved Sandstone Obelisk
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w - 4, 18);
      ctx.lineTo(w - 2, h);
      ctx.lineTo(2, h);
      ctx.lineTo(4, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(8, 22, w * 0.42, h - 26, 4);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(w * 0.5, 34, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (worldId === 'night') {
      // Glowing Lantern Totem
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(6, 12, w - 12, h - 12, 8);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(2, 6, w - 4, 12, 5);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.roundRect(11, 24, w - 22, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(w * 0.5, 35, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Forest Coral Mushroom Totem
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(4, 14, w - 8, h - 14, 8);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.roundRect(8, 18, w * 0.42, h - 22, 5);
      ctx.fill();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, 14, w * 0.56, 15, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(w * 0.98, 17);
      ctx.lineTo(w * 0.02, 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFE4E6';
      ctx.beginPath();
      ctx.arc(w * 0.3, 9, 4, 0, Math.PI * 2);
      ctx.arc(w * 0.68, 7, 3.5, 0, Math.PI * 2);
      ctx.arc(w * 0.5, 13, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.roundRect(w * 0.22, h * 0.42, 8, 6, 2);
      ctx.roundRect(w * 0.58, h * 0.42, 8, 6, 2);
      ctx.fill();
    }
  } else if (obs.kind === 'swooper') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const wingFlap = Math.sin(time * 28 + obs.bobPhase) * 0.55;

    if (worldId === 'night') {
      // Twilight Bat
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#4C1D95';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-18, -18 * Math.cos(wingFlap), -24, 4);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(18, -18 * Math.cos(wingFlap), 24, 4);
      ctx.lineTo(10, 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#312E81';
      ctx.beginPath();
      ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(-4, 0, 2.5, 0, Math.PI * 2);
      ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (worldId === 'desert' || worldId === 'snow') {
      // Soaring Hawk (Desert) or Snowy Owl (Snow)
      const bodyCol = worldId === 'snow' ? '#F8FAFC' : '#92400E';
      const wingCol = worldId === 'snow' ? '#CBD5E1' : '#78350F';
      ctx.save();
      ctx.translate(cx, cy - 4);
      ctx.rotate(wingFlap * 0.7);
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.ellipse(2, -10, 12, 14, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.44, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(4, cy);
      ctx.lineTo(-5, cy + 3);
      ctx.lineTo(4, cy + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx - 10, cy - 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Forest Bumblebee
      ctx.save();
      ctx.translate(cx + 2, cy - 10);
      ctx.rotate(wingFlap);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, -10, 8, 13, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(w - 2, cy);
      ctx.lineTo(w + 8, cy - 3);
      ctx.lineTo(w - 1, cy + 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.45, h * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(cx - 2, cy - h * 0.36, 7, h * 0.72, 3);
      ctx.roundRect(cx + 9, cy - h * 0.3, 6, h * 0.6, 3);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx - 11, cy - 2, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(cx - 12.5, cy - 1.5, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy - 8);
      ctx.lineTo(cx - 7, cy - 5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const progress = 1 - p.life / p.maxLife;
  const size = lerp(p.size, p.endSize, progress);
  const alpha = p.alpha * (p.life / p.maxLife);

  if (alpha <= 0.01 || size <= 0.2) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (p.shape === 'ring') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3 * (p.life / p.maxLife);
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.shape === 'star') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * (size * 0.4), Math.sin(a + Math.PI / 4) * (size * 0.4));
    }
    ctx.closePath();
    ctx.fill();
  } else if (p.shape === 'leaf') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 1.4, size * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFloatingText(ctx: CanvasRenderingContext2D, ft: FloatingText): void {
  const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(ft.x, ft.y);
  ctx.scale(ft.scale, ft.scale);

  ctx.font = '700 18px Fredoka, "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeText(ft.text, 0, 0);
  ctx.fillStyle = ft.color;
  ctx.fillText(ft.text, 0, 0);

  ctx.restore();
}
