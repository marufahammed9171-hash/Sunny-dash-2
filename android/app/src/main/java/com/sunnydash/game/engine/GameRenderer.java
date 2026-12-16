package com.sunnydash.game.engine;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;

import com.sunnydash.game.data.GameCatalog;
import com.sunnydash.game.model.GameModels.Butterfly;
import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.Cloud;
import com.sunnydash.game.model.GameModels.Coin;
import com.sunnydash.game.model.GameModels.FloatingText;
import com.sunnydash.game.model.GameModels.Flower;
import com.sunnydash.game.model.GameModels.Obstacle;
import com.sunnydash.game.model.GameModels.ObstacleKind;
import com.sunnydash.game.model.GameModels.Particle;
import com.sunnydash.game.model.GameModels.ParticleShape;
import com.sunnydash.game.model.GameModels.PlayerState;
import com.sunnydash.game.model.GameModels.PowerUpDef;
import com.sunnydash.game.model.GameModels.PowerUpKind;
import com.sunnydash.game.model.GameModels.PowerUpOrb;
import com.sunnydash.game.model.GameModels.RainDrop;
import com.sunnydash.game.model.GameModels.SkyIsland;
import com.sunnydash.game.model.GameModels.SnowFlake;
import com.sunnydash.game.model.GameModels.StarSpec;
import com.sunnydash.game.model.GameModels.WeatherKind;
import com.sunnydash.game.model.GameModels.WorldId;

import java.util.List;

public final class GameRenderer {

    private final CharacterSpriteDrawer characterDrawer = new CharacterSpriteDrawer();
    private final Paint fillPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint strokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gradPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textStrokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final RectF oval = new RectF();

    public GameRenderer() {
        fillPaint.setStyle(Paint.Style.FILL);
        strokePaint.setStyle(Paint.Style.STROKE);
        strokePaint.setStrokeCap(Paint.Cap.ROUND);
        strokePaint.setStrokeJoin(Paint.Join.ROUND);

        textPaint.setTypeface(Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD));
        textPaint.setTextAlign(Paint.Align.CENTER);

        textStrokePaint.setStyle(Paint.Style.STROKE);
        textStrokePaint.setTypeface(Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD));
        textStrokePaint.setTextAlign(Paint.Align.CENTER);
        textStrokePaint.setStrokeJoin(Paint.Join.ROUND);
    }

    private static float lerp(float a, float b, float t) {
        return a + (b - a) * t;
    }

    private static int rgb(float r, float g, float b) {
        return Color.rgb(
                Math.max(0, Math.min(255, Math.round(r))),
                Math.max(0, Math.min(255, Math.round(g))),
                Math.max(0, Math.min(255, Math.round(b)))
        );
    }

    private static int lerpRGBColor(int[] c1, int[] c2, float t) {
        return rgb(lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t));
    }

    private static int[] lerpRGBArray(int[] c1, int[] c2, float t) {
        return new int[]{
                Math.round(lerp(c1[0], c2[0], t)),
                Math.round(lerp(c1[1], c2[1], t)),
                Math.round(lerp(c1[2], c2[2], t))
        };
    }

    private static int blendWeather(float[] w, int[] sunny, int[] cloudy, int[] rainy, int[] snowy) {
        float r = sunny[0] * w[0] + cloudy[0] * w[1] + rainy[0] * w[2] + snowy[0] * w[3];
        float g = sunny[1] * w[0] + cloudy[1] * w[1] + rainy[1] * w[2] + snowy[1] * w[3];
        float b = sunny[2] * w[0] + cloudy[2] * w[1] + rainy[2] * w[2] + snowy[2] * w[3];
        return rgb(r, g, b);
    }

    public void render(
            Canvas canvas,
            float worldW,
            float worldH,
            float groundY,
            float time,
            float scrollX,
            float distance,
            float shakeX,
            float shakeY,
            WorldId worldId,
            String characterId,
            float magnetRemaining,
            float doubleCoinsRemaining,
            float shieldRemaining,
            float speedBoostRemaining,
            float[] weatherWeights,
            float lightningAlpha,
            List<RainDrop> rainDrops,
            List<SnowFlake> snowFlakes,
            List<StarSpec> stars,
            PlayerState player,
            List<Obstacle> obstacles,
            List<Coin> coins,
            List<PowerUpOrb> orbs,
            List<Particle> particles,
            List<FloatingText> floatingTexts,
            List<Cloud> clouds,
            List<SkyIsland> islands,
            List<Flower> flowers,
            List<Butterfly> butterflies
    ) {
        canvas.save();
        canvas.translate(shakeX, shakeY);

        float sunnyW = weatherWeights[0];
        float cloudyW = weatherWeights[1];
        float rainyW = weatherWeights[2];
        float snowyW = weatherWeights[3];

        float dayCycle = ((float) Math.sin(distance * 0.0016f - Math.PI * 0.5) + 1f) * 0.5f;
        int[] skyColors = getSkyGradientColors(worldId, dayCycle, weatherWeights);

        gradPaint.setShader(new LinearGradient(
                0f, 0f, 0f, groundY,
                skyColors,
                new float[]{0f, 0.58f, 1f},
                Shader.TileMode.CLAMP
        ));
        canvas.drawRect(-20f, -20f, worldW + 40f, groundY + 40f, gradPaint);
        gradPaint.setShader(null);

        if (lightningAlpha > 0.01f) {
            fillPaint.setColor(Color.argb(Math.round(lightningAlpha * 0.35f * 255f), 224, 242, 254));
            canvas.drawRect(-20f, -20f, worldW + 40f, groundY + 40f, fillPaint);
        }

        if (worldId == WorldId.NIGHT) {
            drawNightStarsAndMoon(canvas, stars, worldW, groundY, time, sunnyW, snowyW);
        } else {
            float sunVis = Math.max(0f, sunnyW + cloudyW * 0.35f + snowyW * 0.45f + rainyW * 0.05f);
            if (sunVis > 0.03f) {
                drawSun(canvas, worldW, groundY, dayCycle, time, sunVis, sunnyW, snowyW, worldId == WorldId.DESERT);
            }
        }

        if (worldId == WorldId.FOREST || worldId == WorldId.SNOW) {
            for (int i = 0; i < islands.size(); i++) {
                drawSkyIsland(canvas, islands.get(i), time, worldId == WorldId.SNOW ? 1f : snowyW);
            }
        } else if (worldId == WorldId.DESERT) {
            drawDesertPyramids(canvas, worldW, groundY, scrollX * 0.08f);
        }

        float cloudGrayMix = Math.min(1f, cloudyW * 0.5f + rainyW * 0.95f);
        int extraClouds = Math.round((cloudyW + rainyW) * 2f);
        for (int i = 0; i < clouds.size(); i++) {
            if (i >= clouds.size() - 2 && extraClouds == 0 && sunnyW > 0.85f) {
                continue;
            }
            drawCloud(canvas, clouds.get(i), cloudGrayMix, 1f + (cloudyW + rainyW) * 0.16f, worldId == WorldId.NIGHT);
        }

        if (worldId == WorldId.DESERT) {
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.14f, 0.0036f, 48f, 95f, Color.parseColor("#FCD34D"), false, 0f, worldId);
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.32f, 0.0055f, 34f, 48f, Color.parseColor("#F59E0B"), false, 0f, worldId);
        } else if (worldId == WorldId.SNOW) {
            drawSnowPeaks(canvas, worldW, groundY, scrollX * 0.14f);
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.32f, 0.0065f, 36f, 54f, Color.parseColor("#93C5FD"), true, 1f, worldId);
        } else if (worldId == WorldId.NIGHT) {
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.14f, 0.0042f, 54f, 102f, Color.parseColor("#312E81"), false, snowyW, worldId);
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.32f, 0.0068f, 38f, 54f, Color.parseColor("#1E3A5F"), true, snowyW, worldId);
        } else {
            int hill1 = blendWeather(weatherWeights,
                    lerpRGBArray(new int[]{110, 231, 183}, new int[]{134, 239, 172}, dayCycle * 0.4f),
                    new int[]{116, 198, 168},
                    new int[]{74, 148, 134},
                    new int[]{203, 228, 240});
            int hill2 = blendWeather(weatherWeights,
                    lerpRGBArray(new int[]{52, 211, 153}, new int[]{74, 222, 128}, dayCycle * 0.35f),
                    new int[]{72, 175, 136},
                    new int[]{52, 132, 112},
                    new int[]{164, 212, 206});
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.14f, 0.0042f, 56f, 105f, hill1, false, snowyW, worldId);
            drawHillLayer(canvas, worldW, groundY, scrollX * 0.32f, 0.0068f, 38f, 54f, hill2, true, snowyW, worldId);
        }

        if (worldId == WorldId.NIGHT) {
            for (int i = 0; i < butterflies.size(); i++) {
                drawFirefly(canvas, butterflies.get(i), time);
            }
        } else if (worldId != WorldId.SNOW) {
            float butterflyAlpha = Math.max(0f, 1f - rainyW * 1.2f - snowyW * 1.2f);
            if (butterflyAlpha > 0.05f) {
                for (int i = 0; i < butterflies.size(); i++) {
                    drawButterfly(canvas, butterflies.get(i), time, butterflyAlpha);
                }
            }
        }

        if (rainyW > 0.03f) {
            drawRain(canvas, rainDrops, rainyW * 0.72f);
        }
        float effectiveSnow = worldId == WorldId.SNOW ? Math.max(snowyW, 0.38f) : snowyW;
        if (effectiveSnow > 0.03f) {
            drawSnow(canvas, snowFlakes, time, effectiveSnow * 0.75f, false);
        }

        drawGround(canvas, worldW, worldH, groundY, scrollX, flowers, time, weatherWeights, worldId);

        for (int i = 0; i < coins.size(); i++) {
            Coin coin = coins.get(i);
            if (!coin.collected) drawCoin(canvas, coin, time);
        }

        for (int i = 0; i < orbs.size(); i++) {
            PowerUpOrb orb = orbs.get(i);
            if (!orb.collected) drawPowerUpOrb(canvas, orb, time);
        }

        for (int i = 0; i < obstacles.size(); i++) {
            drawObstacle(canvas, obstacles.get(i), time, worldId);
        }

        drawPlayerShadow(canvas, player, groundY, 1f - cloudyW * 0.25f - rainyW * 0.35f);
        CharacterDef charDef = GameCatalog.getCharacterDef(characterId);
        characterDrawer.drawCharacterWithAuras(
                canvas, player, charDef,
                magnetRemaining, doubleCoinsRemaining, shieldRemaining, speedBoostRemaining,
                time
        );

        for (int i = 0; i < particles.size(); i++) {
            drawParticle(canvas, particles.get(i));
        }

        if (effectiveSnow > 0.05f) {
            drawSnow(canvas, snowFlakes, time, effectiveSnow * 0.45f, true);
        }

        for (int i = 0; i < floatingTexts.size(); i++) {
            drawFloatingText(canvas, floatingTexts.get(i));
        }

        canvas.restore();
    }

    private static int[] getSkyGradientColors(WorldId worldId, float dayCycle, float[] w) {
        if (worldId == WorldId.DESERT) {
            return new int[]{
                    blendWeather(w, lerpRGBArray(new int[]{45, 168, 228}, new int[]{234, 88, 12}, dayCycle * 0.45f), new int[]{148, 163, 184}, new int[]{71, 85, 105}, new int[]{148, 185, 214}),
                    blendWeather(w, lerpRGBArray(new int[]{253, 186, 116}, new int[]{251, 146, 60}, dayCycle * 0.5f), new int[]{203, 186, 168}, new int[]{116, 126, 146}, new int[]{214, 224, 235}),
                    blendWeather(w, new int[]{254, 243, 199}, new int[]{241, 228, 208}, new int[]{168, 176, 188}, new int[]{248, 250, 252})
            };
        }
        if (worldId == WorldId.SNOW) {
            return new int[]{
                    blendWeather(w, new int[]{56, 142, 226}, new int[]{120, 152, 188}, new int[]{68, 92, 124}, new int[]{104, 164, 218}),
                    blendWeather(w, new int[]{186, 228, 253}, new int[]{188, 208, 226}, new int[]{112, 134, 160}, new int[]{198, 224, 244}),
                    blendWeather(w, new int[]{241, 248, 255}, new int[]{228, 236, 244}, new int[]{164, 182, 200}, new int[]{248, 252, 255})
            };
        }
        if (worldId == WorldId.NIGHT) {
            return new int[]{
                    blendWeather(w, new int[]{15, 23, 42}, new int[]{30, 41, 59}, new int[]{17, 24, 39}, new int[]{30, 48, 78}),
                    blendWeather(w, new int[]{49, 46, 129}, new int[]{51, 65, 85}, new int[]{38, 48, 70}, new int[]{55, 76, 114}),
                    blendWeather(w, new int[]{107, 33, 168}, new int[]{71, 85, 105}, new int[]{58, 74, 96}, new int[]{100, 122, 158})
            };
        }
        return new int[]{
                blendWeather(w, lerpRGBArray(new int[]{45, 178, 245}, new int[]{244, 114, 182}, dayCycle * 0.52f), new int[]{112, 158, 204}, new int[]{62, 86, 118}, new int[]{118, 176, 224}),
                blendWeather(w, lerpRGBArray(new int[]{147, 218, 252}, new int[]{253, 186, 116}, dayCycle * 0.7f), new int[]{176, 204, 228}, new int[]{98, 126, 156}, new int[]{190, 220, 242}),
                blendWeather(w, lerpRGBArray(new int[]{254, 249, 195}, new int[]{254, 240, 138}, dayCycle * 0.78f), new int[]{226, 236, 245}, new int[]{148, 172, 196}, new int[]{241, 245, 249})
        };
    }

    private void drawSun(Canvas canvas, float worldW, float groundY, float dayCycle, float time,
                         float sunVisibility, float sunnyW, float snowyW, boolean isDesert) {
        float sunX = worldW * 0.82f;
        float sunY = Math.max(72f, groundY * 0.23f + dayCycle * 32f);
        float sunPulse = 1f + (float) Math.sin(time * 1.8f) * 0.04f;
        float radius = isDesert ? 42f : 34f;

        if (sunnyW > 0.15f) {
            canvas.save();
            canvas.translate(sunX, sunY);
            canvas.rotate((float) Math.toDegrees(time * 0.18f));
            fillPaint.setColor(CharacterSpriteDrawer.withAlpha(
                    isDesert ? Color.parseColor("#FDE047") : Color.parseColor("#FEF08A"),
                    Math.round(sunVisibility * sunnyW * 0.24f * 255f)));
            for (int i = 0; i < 8; i++) {
                canvas.rotate(45f);
                path.reset();
                path.moveTo(-6f, 0f);
                path.lineTo(6f, 0f);
                path.lineTo(18f, -110f);
                path.lineTo(-18f, -110f);
                path.close();
                canvas.drawPath(path, fillPaint);
            }
            canvas.restore();
        }

        float glowR = 95f * sunPulse;
        gradPaint.setShader(new RadialGradient(sunX, sunY, glowR,
                new int[]{
                        Color.argb(Math.round(216 * sunVisibility), 254, 240, 138),
                        Color.argb(Math.round(72 * sunVisibility), 253, 224, 71),
                        Color.argb(0, 253, 224, 71)
                },
                new float[]{0f, 0.45f, 1f},
                Shader.TileMode.CLAMP));
        canvas.drawCircle(sunX, sunY, glowR, gradPaint);
        gradPaint.setShader(null);

        fillPaint.setColor(CharacterSpriteDrawer.withAlpha(
                snowyW > 0.5f ? Color.parseColor("#FFFBEB") : Color.parseColor("#FEF08A"),
                Math.round(sunVisibility * 255f)));
        canvas.drawCircle(sunX, sunY, radius, fillPaint);
    }

    private void drawNightStarsAndMoon(Canvas canvas, List<StarSpec> stars, float worldW, float groundY,
                                       float time, float sunnyW, float snowyW) {
        float starVis = Math.max(0.2f, sunnyW * 0.95f + snowyW * 0.65f);
        for (int i = 0; i < stars.size(); i++) {
            StarSpec s = stars.get(i);
            float twinkle = 0.45f + 0.55f * (float) Math.sin(time * 2.5f + s.twinklePhase);
            fillPaint.setColor(Color.argb(Math.round(twinkle * starVis * 255f), 248, 250, 252));
            canvas.drawCircle(s.xFrac * worldW, s.yFrac * (groundY - 60f), s.radius, fillPaint);
        }

        float moonX = worldW * 0.82f;
        float moonY = Math.max(76f, groundY * 0.24f);
        gradPaint.setShader(new RadialGradient(moonX, moonY, 80f,
                new int[]{Color.argb(115, 224, 231, 255), Color.argb(0, 224, 231, 255)},
                new float[]{0f, 1f}, Shader.TileMode.CLAMP));
        canvas.drawCircle(moonX, moonY, 80f, gradPaint);
        gradPaint.setShader(null);

        fillPaint.setColor(Color.parseColor("#FEF9C3"));
        canvas.drawCircle(moonX, moonY, 28f, fillPaint);
        fillPaint.setColor(Color.parseColor("#1E1B4B"));
        canvas.drawCircle(moonX + 10f, moonY - 5f, 24f, fillPaint);
    }

    private void drawDesertPyramids(Canvas canvas, float worldW, float groundY, float offset) {
        float spacing = 420f;
        int startIdx = (int) Math.floor((offset - 180f) / spacing);
        int endIdx = (int) Math.ceil((offset + worldW + 180f) / spacing);
        for (int i = startIdx; i <= endIdx; i++) {
            float px = i * spacing - offset + ((Math.abs(i) * 61) % 80);
            float h = 115f + ((Math.abs(i) * 29) % 45);
            float w = h * 1.45f;
            float baseY = groundY - 52f;

            fillPaint.setColor(Color.parseColor("#FBBF24"));
            path.reset();
            path.moveTo(px, baseY - h);
            path.lineTo(px - w * 0.5f, baseY);
            path.lineTo(px + w * 0.08f, baseY);
            path.close();
            canvas.drawPath(path, fillPaint);

            fillPaint.setColor(Color.parseColor("#D97706"));
            path.reset();
            path.moveTo(px, baseY - h);
            path.lineTo(px + w * 0.08f, baseY);
            path.lineTo(px + w * 0.5f, baseY);
            path.close();
            canvas.drawPath(path, fillPaint);
        }
    }

    private void drawSnowPeaks(Canvas canvas, float worldW, float groundY, float offset) {
        float spacing = 220f;
        int startIdx = (int) Math.floor((offset - 160f) / spacing);
        int endIdx = (int) Math.ceil((offset + worldW + 160f) / spacing);
        for (int i = startIdx; i <= endIdx; i++) {
            float px = i * spacing - offset;
            float h = 135f + ((Math.abs(i) * 37) % 55);
            float w = 260f;
            float baseY = groundY - 40f;

            fillPaint.setColor(Color.parseColor("#BFDBFE"));
            path.reset();
            path.moveTo(px, baseY - h);
            path.lineTo(px - w * 0.55f, baseY);
            path.lineTo(px + w * 0.55f, baseY);
            path.close();
            canvas.drawPath(path, fillPaint);

            fillPaint.setColor(Color.WHITE);
            path.reset();
            path.moveTo(px, baseY - h);
            path.lineTo(px - w * 0.2f, baseY - h * 0.62f);
            path.lineTo(px - w * 0.06f, baseY - h * 0.68f);
            path.lineTo(px + w * 0.07f, baseY - h * 0.6f);
            path.lineTo(px + w * 0.21f, baseY - h * 0.64f);
            path.close();
            canvas.drawPath(path, fillPaint);
        }
    }

    private void drawRain(Canvas canvas, List<RainDrop> drops, float alphaMult) {
        if (alphaMult <= 0.01f) return;
        strokePaint.setStrokeWidth(1.6f);
        for (int i = 0; i < drops.size(); i++) {
            RainDrop d = drops.get(i);
            strokePaint.setColor(Color.argb(Math.round(d.alpha * alphaMult * 255f), 219, 234, 254));
            canvas.drawLine(d.x, d.y, d.x - d.len * 0.28f, d.y + d.len, strokePaint);
        }
    }

    private void drawSnow(Canvas canvas, List<SnowFlake> flakes, float time, float alphaMult, boolean foregroundOnly) {
        if (alphaMult <= 0.01f) return;
        for (int i = 0; i < flakes.size(); i++) {
            boolean isFg = (i % 4) == 0;
            if (foregroundOnly != isFg) continue;
            SnowFlake f = flakes.get(i);
            float sway = (float) Math.sin(time * f.swayFreq + f.phase) * f.swayAmp;
            fillPaint.setColor(Color.argb(Math.round(f.alpha * alphaMult * 255f), 255, 255, 255));
            canvas.drawCircle(f.x + sway, f.y, isFg ? f.radius * 1.25f : f.radius, fillPaint);
        }
    }

    private void drawSkyIsland(Canvas canvas, SkyIsland island, float time, float snowyW) {
        float bob = (float) Math.sin(time * 1.4f + island.bobPhase) * 5f;
        float w = island.width * island.scale;
        float h = 34f * island.scale;

        canvas.save();
        canvas.translate(island.x, island.y + bob);

        fillPaint.setColor(Color.parseColor("#B47B56"));
        path.reset();
        path.moveTo(-w * 0.44f, 0f);
        path.lineTo(w * 0.44f, 0f);
        path.lineTo(w * 0.14f, h * 1.15f);
        path.lineTo(-w * 0.08f, h * 0.92f);
        path.lineTo(-w * 0.24f, h * 1.05f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#925E3D"));
        path.reset();
        path.moveTo(0f, 0f);
        path.lineTo(w * 0.44f, 0f);
        path.lineTo(w * 0.14f, h * 1.15f);
        path.close();
        canvas.drawPath(path, fillPaint);

        if (island.hasWaterfall) {
            float flowOffset = (time * 36f) % 14f;
            fillPaint.setColor(Color.argb(199, 125, 211, 252));
            canvas.drawRect(w * 0.08f, 2f, w * 0.08f + 7f * island.scale, 2f + h * 1.55f, fillPaint);
            fillPaint.setColor(Color.argb(178, 255, 255, 255));
            canvas.drawRect(w * 0.08f + 1.5f, 4f + flowOffset, w * 0.08f + 1.5f + 2.5f * island.scale, 12f + flowOffset, fillPaint);
            canvas.drawRect(w * 0.08f + 1.5f, 24f + flowOffset, w * 0.08f + 1.5f + 2.5f * island.scale, 30f + flowOffset, fillPaint);
        }

        int topCol = snowyW > 0.4f
                ? lerpRGBColor(new int[]{74, 222, 128}, new int[]{226, 242, 252}, snowyW * 0.8f)
                : Color.parseColor("#4ADE80");
        fillPaint.setColor(topCol);
        canvas.drawRoundRect(-w * 0.5f, -10f * island.scale, w * 0.5f, 6f * island.scale, 8f * island.scale, 8f * island.scale, fillPaint);

        float s = island.scale;
        fillPaint.setColor(Color.parseColor("#78350F"));
        canvas.drawRect(-w * 0.22f, -24f * s, -w * 0.22f + 5f * s, -9f * s, fillPaint);

        fillPaint.setColor(snowyW > 0.4f
                ? lerpRGBColor(new int[]{34, 197, 94}, new int[]{219, 234, 254}, snowyW * 0.75f)
                : Color.parseColor("#22C55E"));
        canvas.drawCircle(-w * 0.22f + 2.5f * s, -28f * s, 12f * s, fillPaint);

        fillPaint.setColor(snowyW > 0.4f
                ? lerpRGBColor(new int[]{22, 163, 74}, new int[]{191, 219, 254}, snowyW * 0.7f)
                : Color.parseColor("#16A34A"));
        canvas.drawCircle(-w * 0.12f, -21f * s, 8f * s, fillPaint);

        canvas.restore();
    }

    private void drawCloud(Canvas canvas, Cloud cloud, float grayMix, float scaleBoost, boolean isNight) {
        canvas.save();
        canvas.translate(cloud.x, cloud.y);
        canvas.scale(cloud.scale * scaleBoost, cloud.scale * scaleBoost);

        if (isNight) {
            fillPaint.setColor(Color.argb(Math.round((0.28f + grayMix * 0.15f) * 255f), 99, 102, 241));
        } else {
            int r = Math.round(lerp(255f, 198f, grayMix));
            int g = Math.round(lerp(255f, 212f, grayMix));
            int b = Math.round(lerp(255f, 228f, grayMix));
            int a = Math.round(Math.min(0.96f, cloud.opacity + grayMix * 0.1f) * 255f);
            fillPaint.setColor(Color.argb(a, r, g, b));
        }

        canvas.drawCircle(0f, 0f, 22f, fillPaint);
        canvas.drawCircle(22f, -8f, 26f, fillPaint);
        canvas.drawCircle(48f, -2f, 20f, fillPaint);
        canvas.drawCircle(64f, 6f, 14f, fillPaint);
        canvas.drawCircle(-18f, 6f, 15f, fillPaint);
        canvas.drawRect(-20f, 4f, 66f, 20f, fillPaint);

        canvas.restore();
    }

    private void drawHillLayer(Canvas canvas, float worldW, float groundY, float offset,
                               float freq, float amp, float baseHeight, int color,
                               boolean withTrees, float snowyW, WorldId worldId) {
        fillPaint.setColor(color);
        path.reset();
        path.moveTo(-10f, groundY);
        for (float x = -10f; x <= worldW + 20f; x += 18f) {
            float wx = x + offset;
            float h = (float) Math.sin(wx * freq) * amp * 0.65f + (float) Math.cos(wx * freq * 0.52f + 1.3f) * amp * 0.35f;
            path.lineTo(x, groundY - baseHeight - h);
        }
        path.lineTo(worldW + 20f, groundY);
        path.close();
        canvas.drawPath(path, fillPaint);

        if (withTrees) {
            float spacing = 135f;
            int startIdx = (int) Math.floor((offset - 80f) / spacing);
            int endIdx = (int) Math.ceil((offset + worldW + 80f) / spacing);

            for (int i = startIdx; i <= endIdx; i++) {
                float treeWorldX = i * spacing + ((i * 53) % 45);
                float screenX = treeWorldX - offset;
                float h = (float) Math.sin(treeWorldX * freq) * amp * 0.65f
                        + (float) Math.cos(treeWorldX * freq * 0.52f + 1.3f) * amp * 0.35f;
                float baseY = groundY - baseHeight - h + 6f;
                float treeH = 26f + ((Math.abs(i) * 19) % 16);

                if (worldId == WorldId.NIGHT) {
                    fillPaint.setColor(Color.parseColor("#0F172A"));
                } else if (worldId == WorldId.SNOW) {
                    fillPaint.setColor(Color.parseColor("#60A5FA"));
                } else {
                    fillPaint.setColor(snowyW > 0.25f
                            ? lerpRGBColor(new int[]{16, 185, 129}, new int[]{148, 198, 212}, snowyW * 0.85f)
                            : Color.parseColor("#10B981"));
                }

                path.reset();
                path.moveTo(screenX, baseY - treeH);
                path.lineTo(screenX - treeH * 0.42f, baseY);
                path.lineTo(screenX + treeH * 0.42f, baseY);
                path.close();
                canvas.drawPath(path, fillPaint);

                if (snowyW > 0.2f || worldId == WorldId.SNOW) {
                    float capAlpha = worldId == WorldId.SNOW ? 0.92f : snowyW * 0.85f;
                    fillPaint.setColor(Color.argb(Math.round(capAlpha * 255f), 255, 255, 255));
                    path.reset();
                    path.moveTo(screenX, baseY - treeH);
                    path.lineTo(screenX - treeH * 0.18f, baseY - treeH * 0.56f);
                    path.lineTo(screenX + treeH * 0.18f, baseY - treeH * 0.56f);
                    path.close();
                    canvas.drawPath(path, fillPaint);
                }
            }
        }
    }

    private void drawButterfly(Canvas canvas, Butterfly b, float time, float alpha) {
        float flap = (float) Math.sin(time * 16f + b.phase);
        float by = b.y + (float) Math.sin(time * 4f + b.phase) * 8f;
        float wingRy = Math.max(1.5f, Math.abs(flap) * 5.5f);

        fillPaint.setColor(CharacterSpriteDrawer.withAlpha(b.color, Math.round(alpha * 255f)));
        canvas.save();
        canvas.translate(b.x, by);
        canvas.save();
        canvas.translate(-3f, -2f);
        canvas.rotate(-23f);
        oval.set(-4.5f, -wingRy, 4.5f, wingRy);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();
        canvas.save();
        canvas.translate(3f, -2f);
        canvas.rotate(23f);
        oval.set(-4.5f, -wingRy, 4.5f, wingRy);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();
        canvas.restore();
    }

    private void drawFirefly(Canvas canvas, Butterfly b, float time) {
        float pulse = 0.5f + 0.5f * (float) Math.sin(time * 6f + b.phase);
        float fy = b.y + (float) Math.sin(time * 3f + b.phase) * 10f;
        fillPaint.setColor(Color.argb(Math.round(0.25f * pulse * 255f), 250, 204, 21));
        canvas.drawCircle(b.x, fy, 11f, fillPaint);
        fillPaint.setColor(Color.argb(Math.round((0.7f + 0.3f * pulse) * 255f), 254, 240, 138));
        canvas.drawCircle(b.x, fy, 3.2f, fillPaint);
    }

    private void drawGround(Canvas canvas, float worldW, float worldH, float groundY, float scrollX,
                            List<Flower> flowers, float time, float[] w, WorldId worldId) {
        float snowyW = worldId == WorldId.SNOW ? 1f : w[3];
        int c0, c1, c2;
        if (worldId == WorldId.DESERT) {
            c0 = Color.parseColor("#D97706");
            c1 = Color.parseColor("#B45309");
            c2 = Color.parseColor("#92400E");
        } else if (worldId == WorldId.SNOW) {
            c0 = Color.parseColor("#64748B");
            c1 = Color.parseColor("#475569");
            c2 = Color.parseColor("#334155");
        } else if (worldId == WorldId.NIGHT) {
            c0 = Color.parseColor("#1E293B");
            c1 = Color.parseColor("#0F172A");
            c2 = Color.parseColor("#020617");
        } else {
            c0 = w[2] > 0.4f ? Color.parseColor("#92400E") : Color.parseColor("#B45309");
            c1 = Color.parseColor("#92400E");
            c2 = Color.parseColor("#78350F");
        }

        gradPaint.setShader(new LinearGradient(0f, groundY, 0f, worldH,
                new int[]{c0, c1, c2}, new float[]{0f, 0.4f, 1f}, Shader.TileMode.CLAMP));
        canvas.drawRect(-20f, groundY, worldW + 40f, worldH + 30f, gradPaint);
        gradPaint.setShader(null);

        float pebbleSpacing = 85f;
        int startP = (int) Math.floor((scrollX - 40f) / pebbleSpacing);
        int endP = (int) Math.ceil((scrollX + worldW + 40f) / pebbleSpacing);
        fillPaint.setColor(worldId == WorldId.NIGHT
                ? Color.argb(36, 148, 163, 184)
                : Color.argb(36, 254, 243, 199));
        for (int i = startP; i <= endP; i++) {
            float px = i * pebbleSpacing - scrollX + ((Math.abs(i) * 37) % 40);
            float py = groundY + 32f + ((Math.abs(i) * 23) % 34);
            float rw = 8f + (Math.abs(i) % 7);
            oval.set(px - rw, py - rw * 0.45f, px + rw, py + rw * 0.45f);
            canvas.drawOval(oval, fillPaint);
        }

        int stripBottom, stripTop, stripRim;
        if (worldId == WorldId.DESERT) {
            stripBottom = Color.parseColor("#F59E0B");
            stripTop = Color.parseColor("#FBBF24");
            stripRim = Color.parseColor("#FEF08A");
        } else if (worldId == WorldId.SNOW) {
            stripBottom = Color.parseColor("#BAE6FD");
            stripTop = Color.parseColor("#E0F2FE");
            stripRim = Color.WHITE;
        } else if (worldId == WorldId.NIGHT) {
            stripBottom = Color.parseColor("#0F766E");
            stripTop = Color.parseColor("#14B8A6");
            stripRim = Color.parseColor("#5EEAD4");
        } else {
            stripBottom = blendWeather(w, new int[]{22, 163, 74}, new int[]{21, 154, 78}, new int[]{20, 140, 74}, new int[]{148, 197, 214});
            stripTop = blendWeather(w, new int[]{34, 197, 94}, new int[]{34, 184, 96}, new int[]{28, 168, 92}, new int[]{226, 242, 250});
            stripRim = blendWeather(w, new int[]{134, 239, 172}, new int[]{142, 224, 178}, new int[]{110, 212, 168}, new int[]{255, 255, 255});
        }

        fillPaint.setColor(stripBottom);
        canvas.drawRect(-20f, groundY - 2f, worldW + 40f, groundY + 20f, fillPaint);
        fillPaint.setColor(stripTop);
        canvas.drawRect(-20f, groundY - 2f, worldW + 40f, groundY + 10f, fillPaint);
        fillPaint.setColor(stripRim);
        canvas.drawRect(-20f, groundY - 2f, worldW + 40f, groundY + 1f, fillPaint);

        float tuftStep = 44f;
        int startT = (int) Math.floor((scrollX - 30f) / tuftStep);
        int endT = (int) Math.ceil((scrollX + worldW + 30f) / tuftStep);
        fillPaint.setColor(stripTop);
        for (int i = startT; i <= endT; i++) {
            float gx = i * tuftStep - scrollX;
            path.reset();
            path.moveTo(gx - 5f, groundY);
            path.lineTo(gx - 1f, groundY - 7f - (Math.abs(i) % 4));
            path.lineTo(gx + 3f, groundY);
            path.lineTo(gx + 7f, groundY - 5f - (Math.abs(i * 3) % 4));
            path.lineTo(gx + 10f, groundY);
            path.close();
            canvas.drawPath(path, fillPaint);
        }

        if (worldId != WorldId.SNOW) {
            float windBoost = 1f + (w[1] + w[2]) * 0.9f;
            strokePaint.setStrokeWidth(2f);
            strokePaint.setColor(worldId == WorldId.DESERT
                    ? Color.parseColor("#65A30D")
                    : (worldId == WorldId.NIGHT ? Color.parseColor("#0D9488") : Color.parseColor("#15803D")));

            for (int i = 0; i < flowers.size(); i++) {
                Flower f = flowers.get(i);
                float sway = (float) Math.sin(time * 3f * windBoost + f.swayPhase) * (2.5f * windBoost);
                float fx = f.x;
                float fy = groundY + f.yOffset;
                path.reset();
                path.moveTo(fx, fy);
                path.quadTo(fx + sway * 0.5f, fy - f.size * 0.9f, fx + sway, fy - f.size * 1.6f);
                canvas.drawPath(path, strokePaint);

                float headX = fx + sway;
                float headY = fy - f.size * 1.6f;
                int petalCol = worldId == WorldId.NIGHT
                        ? Color.parseColor("#A78BFA")
                        : (worldId == WorldId.DESERT
                        ? Color.parseColor("#FB7185")
                        : (snowyW > 0.55f ? Color.parseColor("#F8FAFC") : f.petalColor));
                fillPaint.setColor(petalCol);
                for (int p = 0; p < 5; p++) {
                    float angle = (p / 5f) * (float) Math.PI * 2f + time * 0.4f;
                    canvas.drawCircle(
                            headX + (float) Math.cos(angle) * (f.size * 0.45f),
                            headY + (float) Math.sin(angle) * (f.size * 0.45f),
                            f.size * 0.34f,
                            fillPaint
                    );
                }
                fillPaint.setColor(Color.parseColor("#FACC15"));
                canvas.drawCircle(headX, headY, f.size * 0.28f, fillPaint);
            }
        }
    }

    private void drawPlayerShadow(Canvas canvas, PlayerState player, float groundY, float visibility) {
        float heightAbove = Math.max(0f, groundY - player.y);
        float scale = Math.max(0.28f, 1f - heightAbove / 280f);
        float alpha = 0.26f * scale * Math.max(0.35f, visibility);
        fillPaint.setColor(Color.argb(Math.round(alpha * 255f), 15, 23, 42));
        oval.set(player.x - 25f * scale, groundY + 3f - 6.5f * scale, player.x + 25f * scale, groundY + 3f + 6.5f * scale);
        canvas.drawOval(oval, fillPaint);
    }

    private void drawCoin(Canvas canvas, Coin coin, float time) {
        float bob = (float) Math.sin(time * 4.5f + coin.phase) * 3.5f;
        float spin = (float) Math.cos(time * 5.2f + coin.phase);
        float scaleX = Math.max(0.22f, Math.abs(spin));
        float r = coin.radius;

        canvas.save();
        canvas.translate(coin.x, coin.y + bob);

        fillPaint.setColor(Color.argb(62, 250, 204, 21));
        canvas.drawCircle(0f, 0f, r * 1.38f, fillPaint);

        canvas.scale(scaleX, 1f);

        fillPaint.setColor(Color.parseColor("#D97706"));
        canvas.drawCircle(1.5f, 0f, r, fillPaint);

        gradPaint.setShader(new LinearGradient(-r, -r, r, r,
                new int[]{Color.parseColor("#FEF08A"), Color.parseColor("#FACC15"), Color.parseColor("#F59E0B")},
                new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
        canvas.drawCircle(0f, 0f, r, gradPaint);
        gradPaint.setShader(null);

        strokePaint.setColor(Color.parseColor("#D97706"));
        strokePaint.setStrokeWidth(2f);
        canvas.drawCircle(0f, 0f, r * 0.7f, strokePaint);

        fillPaint.setColor(Color.parseColor("#FEF9C3"));
        canvas.drawRoundRect(-2.4f, -r * 0.42f, 2.4f, r * 0.42f, 2.4f, 2.4f, fillPaint);

        canvas.restore();
    }

    private void drawPowerUpOrb(Canvas canvas, PowerUpOrb orb, float time) {
        PowerUpDef def = GameCatalog.getPowerUpDef(orb.kind);
        float bob = (float) Math.sin(time * 4f + orb.phase) * 5f;
        float pulse = 1f + (float) Math.sin(time * 6f + orb.phase) * 0.08f;
        float r = orb.radius;

        canvas.save();
        canvas.translate(orb.x, orb.y + bob);

        fillPaint.setColor(CharacterSpriteDrawer.withAlpha(def.color, 62));
        canvas.drawCircle(0f, 0f, r * 1.55f * pulse, fillPaint);

        fillPaint.setColor(Color.WHITE);
        canvas.drawCircle(0f, 0f, r, fillPaint);

        strokePaint.setColor(def.color);
        strokePaint.setStrokeWidth(3.2f);
        canvas.drawCircle(0f, 0f, r, strokePaint);

        fillPaint.setColor(def.color);
        strokePaint.setStrokeWidth(2.4f);

        if (orb.kind == PowerUpKind.MAGNET) {
            oval.set(-6.5f, -7.5f, 6.5f, 5.5f);
            canvas.drawArc(oval, 180f, 180f, false, strokePaint);
            canvas.drawLine(6.5f, -1f, 6.5f, 6f, strokePaint);
            canvas.drawLine(-6.5f, -1f, -6.5f, 6f, strokePaint);
        } else if (orb.kind == PowerUpKind.SHIELD) {
            path.reset();
            path.moveTo(0f, -8f);
            path.lineTo(7f, -5f);
            path.lineTo(6f, 3f);
            path.lineTo(0f, 8f);
            path.lineTo(-6f, 3f);
            path.lineTo(-7f, -5f);
            path.close();
            canvas.drawPath(path, fillPaint);
        } else if (orb.kind == PowerUpKind.DOUBLE_COINS) {
            textPaint.setColor(def.color);
            textPaint.setTextSize(13f);
            canvas.drawText("2x", 0f, 4.5f, textPaint);
        } else {
            path.reset();
            path.moveTo(2f, -9f);
            path.lineTo(-5f, 1f);
            path.lineTo(0f, 1f);
            path.lineTo(-2f, 9f);
            path.lineTo(5f, -1f);
            path.lineTo(0f, -1f);
            path.close();
            canvas.drawPath(path, fillPaint);
        }

        canvas.restore();
    }

    private void drawObstacle(Canvas canvas, Obstacle obs, float time, WorldId worldId) {
        canvas.save();
        canvas.translate(obs.x, obs.y);
        float w = obs.width;
        float h = obs.height;

        if (obs.kind == ObstacleKind.STUMP) {
            if (worldId == WorldId.DESERT) {
                fillPaint.setColor(Color.parseColor("#B45309"));
                canvas.drawRoundRect(2f, 14f, w - 2f, h, 8f, 8f, fillPaint);
                fillPaint.setColor(Color.parseColor("#D97706"));
                canvas.drawRoundRect(7f, 4f, w - 7f, 22f, 7f, 7f, fillPaint);
                fillPaint.setColor(Color.parseColor("#FCD34D"));
                oval.set(w * 0.4f - 8f, 6f, w * 0.4f + 8f, 12f);
                canvas.drawOval(oval, fillPaint);
            } else if (worldId == WorldId.SNOW) {
                fillPaint.setColor(Color.parseColor("#78350F"));
                canvas.drawRoundRect(2f, 6f, w - 2f, h, 6f, 6f, fillPaint);
                fillPaint.setColor(Color.WHITE);
                canvas.drawRoundRect(0f, 0f, w, 14f, 7f, 7f, fillPaint);
                fillPaint.setColor(Color.parseColor("#BAE6FD"));
                canvas.drawCircle(10f, 13f, 5f, fillPaint);
                canvas.drawCircle(w - 11f, 13f, 4f, fillPaint);
            } else {
                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#334155") : Color.parseColor("#78350F"));
                path.reset();
                path.moveTo(4f, 6f);
                path.lineTo(w - 4f, 6f);
                path.lineTo(w, h);
                path.lineTo(0f, h);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#475569") : Color.parseColor("#92400E"));
                canvas.drawRoundRect(10f, 12f, 18f, h - 2f, 3f, 3f, fillPaint);
                canvas.drawRoundRect(w - 19f, 14f, w - 12f, h - 2f, 3f, 3f, fillPaint);

                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#99F6E4") : Color.parseColor("#FDE68A"));
                oval.set(w * 0.04f, 0f, w * 0.96f, 14f);
                canvas.drawOval(oval, fillPaint);

                strokePaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#0F766E") : Color.parseColor("#B45309"));
                strokePaint.setStrokeWidth(2f);
                oval.set(w * 0.2f, 3f, w * 0.8f, 11f);
                canvas.drawOval(oval, strokePaint);

                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#2DD4BF") : Color.parseColor("#22C55E"));
                canvas.drawCircle(9f, h - 6f, 8f, fillPaint);
                canvas.drawCircle(16f, h - 4f, 6f, fillPaint);
            }
        } else if (obs.kind == ObstacleKind.BRAMBLE) {
            if (worldId == WorldId.DESERT) {
                float cx = w * 0.5f;
                fillPaint.setColor(Color.parseColor("#15803D"));
                canvas.drawRoundRect(cx - 9f, 2f, cx + 9f, h, 9f, 9f, fillPaint);
                canvas.drawRoundRect(6f, 16f, 20f, 25f, 4f, 4f, fillPaint);
                canvas.drawRoundRect(6f, 8f, 15f, 24f, 4.5f, 4.5f, fillPaint);
                canvas.drawRoundRect(w - 20f, 20f, w - 6f, 29f, 4f, 4f, fillPaint);
                canvas.drawRoundRect(w - 15f, 11f, w - 6f, 29f, 4.5f, 4.5f, fillPaint);

                fillPaint.setColor(Color.parseColor("#4ADE80"));
                canvas.drawRoundRect(cx - 4f, 6f, cx, h - 6f, 2f, 2f, fillPaint);

                fillPaint.setColor(Color.parseColor("#FB7185"));
                canvas.drawCircle(cx, 3f, 5f, fillPaint);
            } else if (worldId == WorldId.SNOW) {
                float cx = w * 0.5f;
                fillPaint.setColor(Color.parseColor("#38BDF8"));
                path.reset();
                path.moveTo(cx - 18f, h);
                path.lineTo(cx - 10f, 12f);
                path.lineTo(cx, h);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#0EA5E9"));
                path.reset();
                path.moveTo(cx + 2f, h);
                path.lineTo(cx + 14f, 10f);
                path.lineTo(cx + 22f, h);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#7DD3FC"));
                path.reset();
                path.moveTo(cx - 9f, h);
                path.lineTo(cx, 2f);
                path.lineTo(cx + 11f, h);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#E0F2FE"));
                path.reset();
                path.moveTo(cx - 4f, h - 8f);
                path.lineTo(cx, 8f);
                path.lineTo(cx + 2f, h - 8f);
                path.close();
                canvas.drawPath(path, fillPaint);
            } else {
                float cx = w * 0.5f;
                float cy = h * 0.58f;
                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#38BDF8") : Color.parseColor("#FDE047"));
                for (int i = 0; i < 7; i++) {
                    float ang = (float) Math.PI + (i / 6f) * (float) Math.PI;
                    float tipX = cx + (float) Math.cos(ang) * (w * 0.56f);
                    float tipY = cy + (float) Math.sin(ang) * (h * 0.62f);
                    path.reset();
                    path.moveTo(cx + (float) Math.cos(ang - 0.18f) * (w * 0.32f), cy + (float) Math.sin(ang - 0.18f) * (h * 0.35f));
                    path.lineTo(tipX, tipY);
                    path.lineTo(cx + (float) Math.cos(ang + 0.18f) * (w * 0.32f), cy + (float) Math.sin(ang + 0.18f) * (h * 0.35f));
                    path.close();
                    canvas.drawPath(path, fillPaint);
                }

                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#312E81") : Color.parseColor("#4C1D95"));
                canvas.drawCircle(cx - 14f, cy + 4f, 16f, fillPaint);
                canvas.drawCircle(cx + 14f, cy + 4f, 16f, fillPaint);
                canvas.drawCircle(cx, cy - 8f, 19f, fillPaint);

                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#4338CA") : Color.parseColor("#6D28D9"));
                canvas.drawCircle(cx - 8f, cy - 4f, 12f, fillPaint);
                canvas.drawCircle(cx + 9f, cy + 1f, 11f, fillPaint);

                fillPaint.setColor(worldId == WorldId.NIGHT ? Color.parseColor("#5EEAD4") : Color.parseColor("#FB7185"));
                canvas.drawCircle(cx - 9f, cy - 6f, 4f, fillPaint);
                canvas.drawCircle(cx + 10f, cy - 2f, 3.8f, fillPaint);
                canvas.drawCircle(cx, cy + 6f, 3.5f, fillPaint);
            }
        } else if (obs.kind == ObstacleKind.TOTEM) {
            if (worldId == WorldId.SNOW) {
                float cx = w * 0.5f;
                fillPaint.setColor(Color.parseColor("#F8FAFC"));
                canvas.drawCircle(cx, h - 18f, 18f, fillPaint);
                canvas.drawCircle(cx, h - 46f, 14f, fillPaint);
                canvas.drawCircle(cx, 18f, 11f, fillPaint);

                fillPaint.setColor(Color.parseColor("#EF4444"));
                canvas.drawRoundRect(cx - 11f, 26f, cx + 11f, 32f, 3f, 3f, fillPaint);

                fillPaint.setColor(Color.parseColor("#F97316"));
                path.reset();
                path.moveTo(cx - 2f, 18f);
                path.lineTo(cx - 14f, 20f);
                path.lineTo(cx - 2f, 22f);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#0F172A"));
                canvas.drawCircle(cx - 5f, 14f, 2f, fillPaint);
            } else if (worldId == WorldId.DESERT) {
                fillPaint.setColor(Color.parseColor("#B45309"));
                path.reset();
                path.moveTo(w * 0.5f, 0f);
                path.lineTo(w - 4f, 18f);
                path.lineTo(w - 2f, h);
                path.lineTo(2f, h);
                path.lineTo(4f, 18f);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#D97706"));
                canvas.drawRoundRect(8f, 22f, 8f + w * 0.42f, h - 4f, 4f, 4f, fillPaint);

                fillPaint.setColor(Color.parseColor("#FEF08A"));
                canvas.drawCircle(w * 0.5f, 34f, 6f, fillPaint);
            } else if (worldId == WorldId.NIGHT) {
                fillPaint.setColor(Color.parseColor("#334155"));
                canvas.drawRoundRect(6f, 12f, w - 6f, h, 8f, 8f, fillPaint);
                fillPaint.setColor(Color.parseColor("#1E293B"));
                canvas.drawRoundRect(2f, 6f, w - 2f, 18f, 5f, 5f, fillPaint);
                fillPaint.setColor(Color.parseColor("#FDE047"));
                canvas.drawRoundRect(11f, 24f, w - 11f, 46f, 5f, 5f, fillPaint);
                fillPaint.setColor(Color.parseColor("#FEF9C3"));
                canvas.drawCircle(w * 0.5f, 35f, 5f, fillPaint);
            } else {
                fillPaint.setColor(Color.parseColor("#475569"));
                canvas.drawRoundRect(4f, 14f, w - 4f, h, 8f, 8f, fillPaint);
                fillPaint.setColor(Color.parseColor("#64748B"));
                canvas.drawRoundRect(8f, 18f, 8f + w * 0.42f, h - 4f, 5f, 5f, fillPaint);

                fillPaint.setColor(Color.parseColor("#F43F5E"));
                oval.set(w * 0.5f - w * 0.56f, -1f, w * 0.5f + w * 0.56f, 29f);
                canvas.drawArc(oval, 180f, 180f, true, fillPaint);
                canvas.drawRect(w * 0.02f, 13f, w * 0.98f, 17f, fillPaint);

                fillPaint.setColor(Color.parseColor("#FFE4E6"));
                canvas.drawCircle(w * 0.3f, 9f, 4f, fillPaint);
                canvas.drawCircle(w * 0.68f, 7f, 3.5f, fillPaint);
                canvas.drawCircle(w * 0.5f, 13f, 2.5f, fillPaint);

                fillPaint.setColor(Color.parseColor("#FDE047"));
                canvas.drawRoundRect(w * 0.22f, h * 0.42f, w * 0.22f + 8f, h * 0.42f + 6f, 2f, 2f, fillPaint);
                canvas.drawRoundRect(w * 0.58f, h * 0.42f, w * 0.58f + 8f, h * 0.42f + 6f, 2f, 2f, fillPaint);
            }
        } else if (obs.kind == ObstacleKind.SWOOPER) {
            float cx = w * 0.5f;
            float cy = h * 0.5f;
            float wingFlap = (float) Math.sin(time * 28f + obs.bobPhase) * 0.55f;

            if (worldId == WorldId.NIGHT) {
                canvas.save();
                canvas.translate(cx, cy);
                float cosW = (float) Math.cos(wingFlap);
                fillPaint.setColor(Color.parseColor("#4C1D95"));
                path.reset();
                path.moveTo(0f, 0f);
                path.quadTo(-18f, -18f * cosW, -24f, 4f);
                path.lineTo(-10f, 6f);
                path.close();
                canvas.drawPath(path, fillPaint);

                path.reset();
                path.moveTo(0f, 0f);
                path.quadTo(18f, -18f * cosW, 24f, 4f);
                path.lineTo(10f, 6f);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#312E81"));
                oval.set(-11f, -10f, 11f, 14f);
                canvas.drawOval(oval, fillPaint);

                fillPaint.setColor(Color.parseColor("#FDE047"));
                canvas.drawCircle(-4f, 0f, 2.5f, fillPaint);
                canvas.drawCircle(2f, 0f, 2.5f, fillPaint);
                canvas.restore();
            } else if (worldId == WorldId.DESERT || worldId == WorldId.SNOW) {
                int bodyCol = worldId == WorldId.SNOW ? Color.parseColor("#F8FAFC") : Color.parseColor("#92400E");
                int wingCol = worldId == WorldId.SNOW ? Color.parseColor("#CBD5E1") : Color.parseColor("#78350F");

                canvas.save();
                canvas.translate(cx, cy - 4f);
                canvas.rotate((float) Math.toDegrees(wingFlap * 0.7f));
                canvas.save();
                canvas.translate(2f, -10f);
                canvas.rotate(14f);
                fillPaint.setColor(wingCol);
                oval.set(-12f, -14f, 12f, 14f);
                canvas.drawOval(oval, fillPaint);
                canvas.restore();
                canvas.restore();

                fillPaint.setColor(bodyCol);
                oval.set(cx - w * 0.44f, cy - h * 0.36f, cx + w * 0.44f, cy + h * 0.36f);
                canvas.drawOval(oval, fillPaint);

                fillPaint.setColor(Color.parseColor("#F59E0B"));
                path.reset();
                path.moveTo(4f, cy);
                path.lineTo(-5f, cy + 3f);
                path.lineTo(4f, cy + 6f);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#0F172A"));
                canvas.drawCircle(cx - 10f, cy - 2f, 2.8f, fillPaint);
            } else {
                canvas.save();
                canvas.translate(cx + 2f, cy - 10f);
                canvas.rotate((float) Math.toDegrees(wingFlap));
                canvas.save();
                canvas.translate(0f, -10f);
                canvas.rotate(11.5f);
                fillPaint.setColor(Color.argb(216, 224, 242, 254));
                oval.set(-8f, -13f, 8f, 13f);
                canvas.drawOval(oval, fillPaint);
                canvas.restore();
                canvas.restore();

                fillPaint.setColor(Color.parseColor("#1E293B"));
                path.reset();
                path.moveTo(w - 2f, cy);
                path.lineTo(w + 8f, cy - 3f);
                path.lineTo(w - 1f, cy + 5f);
                path.close();
                canvas.drawPath(path, fillPaint);

                fillPaint.setColor(Color.parseColor("#FACC15"));
                oval.set(cx - w * 0.45f, cy - h * 0.38f, cx + w * 0.45f, cy + h * 0.38f);
                canvas.drawOval(oval, fillPaint);

                fillPaint.setColor(Color.parseColor("#1E293B"));
                canvas.drawRoundRect(cx - 2f, cy - h * 0.36f, cx + 5f, cy + h * 0.36f, 3f, 3f, fillPaint);
                canvas.drawRoundRect(cx + 9f, cy - h * 0.3f, cx + 15f, cy + h * 0.3f, 3f, 3f, fillPaint);

                fillPaint.setColor(Color.WHITE);
                canvas.drawCircle(cx - 11f, cy - 2f, 5.2f, fillPaint);
                fillPaint.setColor(Color.parseColor("#0F172A"));
                canvas.drawCircle(cx - 12.5f, cy - 1.5f, 2.6f, fillPaint);

                strokePaint.setColor(Color.parseColor("#0F172A"));
                strokePaint.setStrokeWidth(2.2f);
                canvas.drawLine(cx - 16f, cy - 8f, cx - 7f, cy - 5f, strokePaint);
            }
        }

        canvas.restore();
    }

    private void drawParticle(Canvas canvas, Particle p) {
        float progress = 1f - p.life / p.maxLife;
        float size = lerp(p.size, p.endSize, progress);
        float alpha = p.alpha * (p.life / p.maxLife);
        if (alpha <= 0.01f || size <= 0.2f) return;

        int col = CharacterSpriteDrawer.withAlpha(p.color, Math.round(alpha * 255f));
        canvas.save();
        canvas.translate(p.x, p.y);
        canvas.rotate((float) Math.toDegrees(p.rotation));

        if (p.shape == ParticleShape.RING) {
            strokePaint.setColor(col);
            strokePaint.setStrokeWidth(3f * (p.life / p.maxLife));
            oval.set(-size, -size * 0.42f, size, size * 0.42f);
            canvas.drawOval(oval, strokePaint);
        } else if (p.shape == ParticleShape.STAR) {
            fillPaint.setColor(col);
            path.reset();
            for (int i = 0; i < 4; i++) {
                float a = (i / 4f) * (float) Math.PI * 2f;
                float x1 = (float) Math.cos(a) * size;
                float y1 = (float) Math.sin(a) * size;
                float x2 = (float) Math.cos(a + Math.PI * 0.25) * (size * 0.4f);
                float y2 = (float) Math.sin(a + Math.PI * 0.25) * (size * 0.4f);
                if (i == 0) path.moveTo(x1, y1);
                else path.lineTo(x1, y1);
                path.lineTo(x2, y2);
            }
            path.close();
            canvas.drawPath(path, fillPaint);
        } else if (p.shape == ParticleShape.LEAF) {
            fillPaint.setColor(col);
            oval.set(-size * 1.4f, -size * 0.6f, size * 1.4f, size * 0.6f);
            canvas.drawOval(oval, fillPaint);
        } else {
            fillPaint.setColor(col);
            canvas.drawCircle(0f, 0f, size, fillPaint);
        }

        canvas.restore();
    }

    private void drawFloatingText(Canvas canvas, FloatingText ft) {
        float alpha = Math.min(1f, (ft.life / ft.maxLife) * 1.6f);
        int a255 = Math.round(alpha * 255f);

        canvas.save();
        canvas.translate(ft.x, ft.y);
        canvas.scale(ft.scale, ft.scale);

        textStrokePaint.setTextSize(18f);
        textStrokePaint.setStrokeWidth(4f);
        textStrokePaint.setColor(Color.argb(Math.round(alpha * 184f), 15, 23, 42));
        canvas.drawText(ft.text, 0f, 0f, textStrokePaint);

        textPaint.setTextSize(18f);
        textPaint.setColor(CharacterSpriteDrawer.withAlpha(ft.color, a255));
        canvas.drawText(ft.text, 0f, 0f, textPaint);

        canvas.restore();
    }
}
