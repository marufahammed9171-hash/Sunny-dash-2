package com.sunnydash.game.engine;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.PlayerState;

public final class CharacterSpriteDrawer {

    private final Paint fillPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint strokePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint auraPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final RectF oval = new RectF();

    public CharacterSpriteDrawer() {
        fillPaint.setStyle(Paint.Style.FILL);
        strokePaint.setStyle(Paint.Style.STROKE);
        strokePaint.setStrokeCap(Paint.Cap.ROUND);
        strokePaint.setStrokeJoin(Paint.Join.ROUND);
    }

    public static int withAlpha(int color, int alpha0to255) {
        int a = Math.max(0, Math.min(255, alpha0to255));
        return (color & 0x00FFFFFF) | (a << 24);
    }

    public void drawCharacterWithAuras(
            Canvas canvas,
            PlayerState player,
            CharacterDef charDef,
            float magnetRemaining,
            float doubleCoinsRemaining,
            float shieldRemaining,
            float speedBoostRemaining,
            float time
    ) {
        float cx = player.x;
        float cy = player.y - player.height * 0.5f;

        if (speedBoostRemaining > 0f) {
            strokePaint.setStrokeWidth(3.5f);
            for (int i = 0; i < 4; i++) {
                float len = 34f + i * 12f;
                float yOff = (i - 1.5f) * 11f;
                strokePaint.setColor(i % 2 == 0
                        ? Color.argb(178, 167, 139, 250)
                        : Color.argb(178, 250, 204, 21));
                float xEnd = cx - 18f - len - (float) Math.sin(time * 25f + i) * 10f;
                canvas.drawLine(cx - 18f, cy + yOff, xEnd, cy + yOff, strokePaint);
            }
        }

        if (magnetRemaining > 0f) {
            float pulse = (time * 1.8f) % 1f;
            float rad = 28f + pulse * 30f;
            strokePaint.setStrokeWidth(2.5f);
            strokePaint.setColor(Color.argb((int) ((1f - pulse) * 165f), 236, 72, 153));
            canvas.drawCircle(cx, cy, rad, strokePaint);
        }

        if (doubleCoinsRemaining > 0f) {
            fillPaint.setColor(Color.parseColor("#FACC15"));
            for (int i = 0; i < 3; i++) {
                float ang = time * 4.5f + (i * (float) Math.PI * 2f) / 3f;
                float ox = cx + (float) Math.cos(ang) * 32f;
                float oy = cy + (float) Math.sin(ang) * 24f;
                canvas.drawCircle(ox, oy, 3.8f, fillPaint);
            }
        }

        boolean blinkingAlpha = player.invulnerableTimer > 0f && ((int) Math.floor(time * 16f) % 2 == 0);
        if (blinkingAlpha) {
            canvas.saveLayerAlpha(cx - 65f, cy - 65f, cx + 65f, cy + 65f, 140);
        }
        drawCharacterSprite(canvas, player, charDef, time);
        if (blinkingAlpha) {
            canvas.restore();
        }

        if (shieldRemaining > 0f) {
            float pulse = 1f + (float) Math.sin(time * 5f) * 0.04f;
            float r = 36f * pulse;
            Shader shader = new RadialGradient(
                    cx - 8f, cy - 8f, r,
                    new int[]{
                            Color.argb(14, 56, 189, 248),
                            Color.argb(52, 56, 189, 248),
                            Color.argb(166, 125, 211, 252)
                    },
                    new float[]{0f, 0.75f, 1f},
                    Shader.TileMode.CLAMP
            );
            auraPaint.setShader(shader);
            canvas.drawCircle(cx, cy, r, auraPaint);
            auraPaint.setShader(null);

            strokePaint.setStrokeWidth(2f);
            strokePaint.setColor(Color.argb(216, 224, 242, 254));
            canvas.drawCircle(cx, cy, r, strokePaint);

            strokePaint.setStrokeWidth(2.6f);
            strokePaint.setColor(Color.argb(192, 255, 255, 255));
            float hr = r * 0.76f;
            oval.set(cx - hr, cy - hr, cx + hr, cy + hr);
            canvas.drawArc(oval, -144f, 63f, false, strokePaint);
        }
    }

    public void drawCharacterSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float time) {
        float bob = player.isGrounded ? Math.abs((float) Math.sin(player.runPhase * 2f)) * -3.5f : 0f;

        canvas.save();
        canvas.translate(player.x, player.y + bob);
        canvas.scale(player.squashX, player.squashY);
        canvas.translate(0f, -player.height * 0.48f);
        canvas.rotate((float) Math.toDegrees(player.spinAngle));

        float legSwing = player.isGrounded
                ? (float) Math.sin(player.runPhase) * 0.72f
                : (player.vy < 0f ? -0.45f : 0.38f);
        float tailWag = (float) Math.sin(time * 10f + player.runPhase * 0.5f) * 0.18f;

        switch (charDef.species) {
            case "ninja":
                drawNinjaSprite(canvas, player, charDef, legSwing);
                break;
            case "robot":
                drawRobotSprite(canvas, player, charDef, legSwing, time);
                break;
            case "panda":
                drawPandaSprite(canvas, player, charDef, legSwing, tailWag, time);
                break;
            case "dragon":
                drawDragonSprite(canvas, player, charDef, legSwing, tailWag, time);
                break;
            case "astronaut":
                drawAstronautSprite(canvas, player, charDef, legSwing, time);
                break;
            case "wizard":
                drawWizardSprite(canvas, player, charDef, legSwing, time);
                break;
            case "phoenix":
                drawPhoenixSprite(canvas, player, charDef, legSwing, time);
                break;
            default:
                drawClassicAnimalSprite(canvas, player, charDef, legSwing, tailWag, time);
                break;
        }

        canvas.restore();
    }

    private void drawClassicAnimalSprite(
            Canvas canvas,
            PlayerState player,
            CharacterDef charDef,
            float legSwing,
            float tailWag,
            float time
    ) {
        if ("golden_fox".equals(charDef.species)) {
            for (int i = 0; i < 3; i++) {
                float ang = time * 3.8f + i * 2.1f;
                float sx = (float) Math.cos(ang) * 26f - 6f;
                float sy = (float) Math.sin(ang) * 20f - 6f;
                fillPaint.setColor(i % 2 == 0
                        ? Color.argb(216, 254, 240, 138)
                        : Color.argb(190, 250, 204, 21));
                canvas.drawCircle(sx, sy, 2.4f, fillPaint);
            }
        }

        // Tail by species
        canvas.save();
        canvas.translate(-14f, 4f);
        if ("bunny".equals(charDef.species)) {
            fillPaint.setColor(charDef.furCream);
            canvas.drawCircle(-6f, 0f, 8.5f, fillPaint);
        } else if ("corgi".equals(charDef.species)) {
            canvas.rotate((float) Math.toDegrees(-0.5f + tailWag * 1.6f));
            fillPaint.setColor(charDef.furPrimary);
            canvas.save();
            canvas.translate(-6f, -2f);
            canvas.rotate(-17f);
            oval.set(-8.5f, -5.5f, 8.5f, 5.5f);
            canvas.drawOval(oval, fillPaint);
            canvas.restore();
        } else if ("cat".equals(charDef.species)) {
            canvas.rotate((float) Math.toDegrees(tailWag * 1.2f));
            strokePaint.setColor(charDef.furPrimary);
            strokePaint.setStrokeWidth(6.5f);
            path.reset();
            path.moveTo(0f, 2f);
            path.cubicTo(-16f, 4f, -24f, -14f, -14f, -20f);
            canvas.drawPath(path, strokePaint);
        } else {
            canvas.rotate((float) Math.toDegrees(-0.35f + tailWag));
            canvas.save();
            canvas.translate(-15f, -2f);
            canvas.rotate(-14f);
            fillPaint.setColor(charDef.furSecondary);
            oval.set(-19f, -10f, 19f, 10f);
            canvas.drawOval(oval, fillPaint);
            canvas.restore();

            canvas.save();
            canvas.translate(-28f, -5f);
            canvas.rotate(-14f);
            fillPaint.setColor(charDef.furCream);
            oval.set(-8.5f, -6.5f, 8.5f, 6.5f);
            canvas.drawOval(oval, fillPaint);
            canvas.restore();
        }
        canvas.restore();

        // Back leg
        canvas.save();
        canvas.translate(-5f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-4.5f, 0f, 4.5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        oval.set(-4.5f, 11.2f, 6.5f, 18.8f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        // Torso
        fillPaint.setColor(charDef.furPrimary);
        oval.set(-18f, -13f, 18f, 17f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor(charDef.furCream);
        canvas.save();
        canvas.translate(5f, 4f);
        canvas.rotate(8.5f);
        oval.set(-10.5f, -11f, 10.5f, 11f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        // Front leg
        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing));
        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-4.5f, 0f, 5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        oval.set(-4.3f, 11.2f, 7.3f, 18.8f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        // Flowing scarf
        float wave1 = (float) Math.sin(player.scarfPhase) * 5f;
        float wave2 = (float) Math.cos(player.scarfPhase * 1.3f) * 6f;
        float lift = Math.max(-10f, Math.min(12f, player.vy * 0.015f));

        fillPaint.setColor(charDef.scarfSecondary);
        path.reset();
        path.moveTo(-6f, -8f);
        path.quadTo(-20f, -10f + wave1 + lift * 0.5f, -34f, -4f + wave2 + lift);
        path.lineTo(-32f, 3f + wave2 + lift);
        path.quadTo(-18f, -2f + wave1 + lift * 0.5f, -4f, -3f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(charDef.scarfPrimary);
        path.reset();
        path.moveTo(-6f, -10f);
        path.quadTo(-22f, -16f - wave1 * 0.7f + lift * 0.5f, -38f, -12f + wave1 + lift);
        path.lineTo(-36f, -6f + wave1 + lift);
        path.quadTo(-20f, -9f - wave1 * 0.7f + lift * 0.5f, -6f, -5f);
        path.close();
        canvas.drawPath(path, fillPaint);

        // Head & Ears
        canvas.save();
        canvas.translate(5f, -18f);
        float headTilt = player.isGrounded ? (float) Math.sin(player.runPhase) * 0.04f : -0.06f;
        canvas.rotate((float) Math.toDegrees(headTilt));

        if ("bunny".equals(charDef.species)) {
            drawRotatedOval(-6f, -24f, 5.5f, 16f, -10f, charDef.furSecondary);
            drawRotatedOval(6f, -25f, 6f, 17f, 8f, charDef.furPrimary);
            drawRotatedOval(6f, -24f, 3.2f, 11.5f, 8f, charDef.earInner);
        } else if ("corgi".equals(charDef.species)) {
            drawRotatedOval(-7f, -18f, 7f, 11f, -17f, charDef.furSecondary);
            drawRotatedOval(8f, -19f, 7.5f, 11.5f, 14f, charDef.furPrimary);
            drawRotatedOval(8f, -18f, 4f, 7f, 14f, charDef.earInner);
        } else {
            fillPaint.setColor(charDef.furSecondary);
            path.reset();
            path.moveTo(-9f, -11f);
            path.lineTo(-14f, -29f);
            path.lineTo(1f, -16f);
            path.close();
            canvas.drawPath(path, fillPaint);

            fillPaint.setColor(charDef.furPrimary);
            path.reset();
            path.moveTo(0f, -13f);
            path.lineTo(9f, -31f);
            path.lineTo(14f, -10f);
            path.close();
            canvas.drawPath(path, fillPaint);

            fillPaint.setColor(charDef.earInner);
            path.reset();
            path.moveTo(3f, -14f);
            path.lineTo(8.5f, -26f);
            path.lineTo(11.5f, -12f);
            path.close();
            canvas.drawPath(path, fillPaint);
        }

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-16.5f, -18f, 20.5f, 14f);
        canvas.drawOval(oval, fillPaint);

        if ("golden_fox".equals(charDef.species)) {
            fillPaint.setColor(Color.WHITE);
            canvas.drawCircle(5f, -11f, 3.2f, fillPaint);
            fillPaint.setColor(Color.parseColor("#10B981"));
            canvas.drawCircle(5f, -11f, 1.8f, fillPaint);
        }

        fillPaint.setColor(charDef.furCream);
        path.reset();
        path.moveTo(-4f, 4f);
        path.quadTo(4f, -2f, 19f, 1f);
        path.quadTo(21f, 9f, 12f, 13f);
        path.quadTo(0f, 14f, -7f, 8f);
        path.close();
        canvas.drawPath(path, fillPaint);

        if ("cat".equals(charDef.species)) {
            strokePaint.setColor(Color.argb(192, 224, 231, 255));
            strokePaint.setStrokeWidth(1.4f);
            canvas.drawLine(14f, 3f, 24f, 1f, strokePaint);
            canvas.drawLine(14f, 6f, 24f, 7f, strokePaint);
        }

        fillPaint.setColor(Color.argb(115, 251, 113, 133));
        oval.set(-2f, 2f, 6f, 7f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor("bunny".equals(charDef.species) ? Color.parseColor("#FB7185") : Color.parseColor("#291509"));
        oval.set(16.2f, -1.5f, 22.8f, 3.5f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor(Color.argb(153, 255, 255, 255));
        canvas.drawCircle(18.8f, 0.2f, 0.9f, fillPaint);

        strokePaint.setColor("cat".equals(charDef.species) ? Color.parseColor("#1E1B4B") : Color.parseColor("#431407"));
        strokePaint.setStrokeWidth(1.7f);
        oval.set(10.8f, 1.8f, 17.2f, 8.2f);
        canvas.drawArc(oval, 8f, 144f, false, strokePaint);

        drawStandardEyes(
                canvas,
                player,
                "cat".equals(charDef.species) ? Color.parseColor("#FDE047") : Color.parseColor("#1E293B"),
                "cat".equals(charDef.species),
                8.2f,
                -3.5f
        );
        canvas.restore();

        fillPaint.setColor(charDef.scarfPrimary);
        canvas.drawRoundRect(-8f, -11f, 12f, -3f, 4f, 4f, fillPaint);
        fillPaint.setColor(charDef.scarfSecondary);
        canvas.drawRoundRect(-4f, -9f, 4f, -5f, 2f, 2f, fillPaint);
    }

    private void drawStandardEyes(
            Canvas canvas,
            PlayerState player,
            int eyeColor,
            boolean slitPupil,
            float eyeX,
            float eyeY
    ) {
        if (player.hurtTimer > 0f) {
            strokePaint.setColor(Color.parseColor("#1E293B"));
            strokePaint.setStrokeWidth(2.4f);
            canvas.drawLine(eyeX - 3.2f, eyeY - 2.5f, eyeX + 2.8f, eyeY + 3.5f, strokePaint);
            canvas.drawLine(eyeX + 2.8f, eyeY - 2.5f, eyeX - 3.2f, eyeY + 3.5f, strokePaint);
        } else if (player.isSpinning) {
            strokePaint.setColor(eyeColor);
            strokePaint.setStrokeWidth(2.5f);
            oval.set(eyeX - 4.2f, eyeY - 2.5f, eyeX + 3.8f, eyeY + 5.5f);
            canvas.drawArc(oval, 198f, 144f, false, strokePaint);
        } else if (player.isBlinking) {
            strokePaint.setColor(eyeColor);
            strokePaint.setStrokeWidth(2.2f);
            canvas.drawLine(eyeX - 3.7f, eyeY + 0.5f, eyeX + 3.3f, eyeY + 0.5f, strokePaint);
        } else {
            fillPaint.setColor(eyeColor);
            oval.set(eyeX - 3.6f, eyeY - 4.3f, eyeX + 3.6f, eyeY + 4.3f);
            canvas.drawOval(oval, fillPaint);
            if (slitPupil) {
                fillPaint.setColor(Color.parseColor("#0F172A"));
                oval.set(eyeX - 1.1f, eyeY - 3.1f, eyeX + 1.9f, eyeY + 3.1f);
                canvas.drawOval(oval, fillPaint);
            }
            fillPaint.setColor(Color.WHITE);
            canvas.drawCircle(eyeX + 1.2f, eyeY - 1.6f, 1.5f, fillPaint);
            canvas.drawCircle(eyeX - 1.1f, eyeY + 1.4f, 0.7f, fillPaint);
        }
    }

    private void drawNinjaSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing) {
        float wave1 = (float) Math.sin(player.scarfPhase * 1.15f) * 6f;
        float wave2 = (float) Math.cos(player.scarfPhase * 1.4f) * 7f;
        float lift = Math.max(-10f, Math.min(12f, player.vy * 0.015f));

        canvas.rotate(4.6f);

        // Katana sheath
        canvas.save();
        canvas.translate(-10f, -4f);
        canvas.rotate(-43f);
        fillPaint.setColor(Color.parseColor("#334155"));
        canvas.drawRoundRect(-2.5f, -18f, 2.5f, 10f, 2.5f, 2.5f, fillPaint);
        fillPaint.setColor(Color.parseColor("#FACC15"));
        canvas.drawRect(-5f, -18f, 5f, -15f, fillPaint);
        fillPaint.setColor(Color.parseColor("#EF4444"));
        canvas.drawRect(-2f, -24f, 2f, -18f, fillPaint);
        canvas.restore();

        // Back leg
        canvas.save();
        canvas.translate(-5f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing * 1.1f));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-4.5f, 0f, 4.5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        oval.set(-4.5f, 11.5f, 6.5f, 18.5f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        // Tunic
        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-14f, -11f, 14f, 16f, 11f, 11f, fillPaint);
        fillPaint.setColor(charDef.scarfPrimary);
        canvas.drawRect(-13f, 5f, 13f, 10f, fillPaint);

        // Front leg
        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing * 1.1f));
        fillPaint.setColor(Color.parseColor("#1D4ED8"));
        canvas.drawRoundRect(-4.5f, 0f, 5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        oval.set(-4.3f, 11.5f, 7.3f, 18.5f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        // Head + Headband
        canvas.save();
        canvas.translate(5f, -18f);

        fillPaint.setColor(charDef.scarfSecondary);
        path.reset();
        path.moveTo(-12f, -8f);
        path.quadTo(-28f, -11f + wave1 + lift * 0.5f, -44f, -3f + wave2 + lift);
        path.lineTo(-42f, 3f + wave2 + lift);
        path.quadTo(-26f, -4f + wave1 + lift * 0.5f, -12f, -3f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(charDef.scarfPrimary);
        path.reset();
        path.moveTo(-12f, -10f);
        path.quadTo(-30f, -18f - wave1 * 0.6f + lift * 0.5f, -48f, -12f + wave1 + lift);
        path.lineTo(-46f, -6f + wave1 + lift);
        path.quadTo(-28f, -11f - wave1 * 0.6f + lift * 0.5f, -12f, -5f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-16.5f, -18.5f, 18.5f, 14.5f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor(charDef.furCream);
        canvas.drawRoundRect(-3f, -8f, 17f, 1f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-4f, 0f, 17.5f, 12f, 5f, 5f, fillPaint);

        fillPaint.setColor(charDef.scarfPrimary);
        canvas.drawRoundRect(-16f, -12f, 17f, -6f, 3f, 3f, fillPaint);
        fillPaint.setColor(Color.parseColor("#CBD5E1"));
        canvas.drawRoundRect(4f, -11.5f, 15f, -6.5f, 2f, 2f, fillPaint);

        drawStandardEyes(canvas, player, Color.parseColor("#0F172A"), false, 8.5f, -3.5f);
        canvas.restore();
    }

    private void drawRobotSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing, float time) {
        float pulse = 0.6f + 0.4f * (float) Math.sin(time * 8f);
        float antennaBob = (float) Math.sin(time * 12f) * 2.5f;

        if (!player.isGrounded) {
            float flameLen = 10f + (float) Math.sin(time * 35f) * 4f;
            fillPaint.setColor(Color.parseColor("#38BDF8"));
            path.reset();
            path.moveTo(-6f, 26f);
            path.lineTo(0f, 26f + flameLen);
            path.lineTo(6f, 26f);
            path.close();
            canvas.drawPath(path, fillPaint);

            fillPaint.setColor(Color.parseColor("#E0F2FE"));
            path.reset();
            path.moveTo(-3f, 26f);
            path.lineTo(0f, 24f + flameLen * 0.6f);
            path.lineTo(3f, 26f);
            path.close();
            canvas.drawPath(path, fillPaint);
        }

        canvas.save();
        canvas.translate(-5f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing * 0.85f));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-4f, 0f, 4f, 15f, 3f, 3f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        canvas.drawRoundRect(-4f, 12f, 7f, 17.5f, 2.5f, 2.5f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-15f, -10f, 15f, 15f, 8f, 8f, fillPaint);
        fillPaint.setColor(charDef.furCream);
        canvas.drawRoundRect(-10f, -5f, 12f, 11f, 5f, 5f, fillPaint);

        fillPaint.setColor(Color.argb((int) ((0.35f + pulse * 0.35f) * 255f), 6, 182, 212));
        canvas.drawCircle(2f, 3f, 7f, fillPaint);
        fillPaint.setColor(Color.parseColor("#22D3EE"));
        canvas.drawCircle(2f, 3f, 4.2f, fillPaint);

        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing * 0.85f));
        fillPaint.setColor(Color.parseColor("#CBD5E1"));
        canvas.drawRoundRect(-4f, 0f, 4.5f, 15f, 3f, 3f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        canvas.drawRoundRect(-4f, 12f, 7.5f, 17.5f, 2.5f, 2.5f, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(4f, -20f);

        strokePaint.setColor(Color.parseColor("#64748B"));
        strokePaint.setStrokeWidth(2.6f);
        canvas.drawLine(0f, -14f, antennaBob * 0.6f, -24f, strokePaint);
        fillPaint.setColor(pulse > 0.7f ? Color.parseColor("#67E8F9") : Color.parseColor("#06B6D4"));
        canvas.drawCircle(antennaBob * 0.6f, -26f, 4.2f, fillPaint);

        fillPaint.setColor(charDef.scarfPrimary);
        canvas.drawRoundRect(-19f, -5f, -14f, 5f, 2.5f, 2.5f, fillPaint);

        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-16f, -15f, 18f, 12f, 9f, 9f, fillPaint);

        fillPaint.setColor(Color.parseColor("#0F172A"));
        canvas.drawRoundRect(-8f, -10f, 16f, 7f, 5.5f, 5.5f, fillPaint);

        if (player.hurtTimer > 0f) {
            strokePaint.setColor(Color.parseColor("#FB7185"));
            strokePaint.setStrokeWidth(2.2f);
            canvas.drawLine(4f, -5f, 10f, 1f, strokePaint);
            canvas.drawLine(10f, -5f, 4f, 1f, strokePaint);
        } else if (player.isSpinning) {
            strokePaint.setColor(Color.parseColor("#67E8F9"));
            strokePaint.setStrokeWidth(2.4f);
            oval.set(4f, -5f, 12f, 3f);
            canvas.drawArc(oval, 198f, 144f, false, strokePaint);
        } else if (player.isBlinking) {
            fillPaint.setColor(Color.parseColor("#22D3EE"));
            canvas.drawRect(3f, -3f, 13f, -1f, fillPaint);
        } else {
            fillPaint.setColor(Color.parseColor("#22D3EE"));
            canvas.drawRoundRect(1f, -6f, 6f, 1f, 2f, 2f, fillPaint);
            canvas.drawRoundRect(9f, -6f, 14f, 1f, 2f, 2f, fillPaint);
            fillPaint.setColor(Color.WHITE);
            canvas.drawRect(2.5f, -5f, 4.5f, -3f, fillPaint);
            canvas.drawRect(10.5f, -5f, 12.5f, -3f, fillPaint);
        }
        canvas.restore();
    }

    private void drawPandaSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing, float tailWag, float time) {
        float earWiggle = (float) Math.sin(player.runPhase * 2f) * 0.08f;
        float wave1 = (float) Math.sin(player.scarfPhase) * 4.5f;
        float lift = Math.max(-8f, Math.min(10f, player.vy * 0.012f));

        canvas.save();
        canvas.translate(-16f, 4f);
        canvas.rotate((float) Math.toDegrees(tailWag));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawCircle(-4f, 0f, 7f, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(-5f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing * 0.9f));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-5f, 0f, 5f, 16f, 5f, 5f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-19f, -13.5f, 19f, 17.5f);
        canvas.drawOval(oval, fillPaint);
        fillPaint.setColor(charDef.furSecondary);
        oval.set(-16f, -12.5f, 18f, 0.5f);
        canvas.drawOval(oval, fillPaint);

        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing * 0.9f));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-5f, 0f, 5.5f, 16f, 5f, 5f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.scarfPrimary);
        path.reset();
        path.moveTo(-6f, -9f);
        path.quadTo(-20f, -13f - wave1 + lift * 0.5f, -34f, -8f + wave1 + lift);
        path.lineTo(-32f, -2f + wave1 + lift);
        path.quadTo(-18f, -6f - wave1 + lift * 0.5f, -5f, -4f);
        path.close();
        canvas.drawPath(path, fillPaint);

        canvas.save();
        canvas.translate(5f, -18f);
        canvas.rotate((float) Math.toDegrees((float) Math.sin(time * 8f) * 0.03f));

        canvas.save();
        canvas.rotate((float) Math.toDegrees(earWiggle));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawCircle(-10f, -14f, 7.5f, fillPaint);
        canvas.drawCircle(11f, -15f, 8f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-17.5f, -18f, 21.5f, 16f);
        canvas.drawOval(oval, fillPaint);

        drawRotatedOval(8.5f, -3f, 6.5f, 7.5f, -11.5f, charDef.furSecondary);

        fillPaint.setColor(Color.argb(140, 251, 113, 133));
        oval.set(-3f, 2.5f, 5f, 7.5f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor(Color.parseColor("#0F172A"));
        oval.set(14.9f, -1.6f, 22.1f, 3.6f);
        canvas.drawOval(oval, fillPaint);

        if (player.hurtTimer > 0f) {
            strokePaint.setColor(Color.WHITE);
            strokePaint.setStrokeWidth(2.2f);
            canvas.drawLine(6f, -6f, 11f, 0f, strokePaint);
            canvas.drawLine(11f, -6f, 6f, 0f, strokePaint);
        } else if (player.isBlinking) {
            strokePaint.setColor(Color.WHITE);
            strokePaint.setStrokeWidth(2f);
            canvas.drawLine(5f, -3f, 11.5f, -3f, strokePaint);
        } else {
            fillPaint.setColor(Color.WHITE);
            canvas.drawCircle(9.2f, -4f, 2.4f, fillPaint);
            fillPaint.setColor(Color.parseColor("#0F172A"));
            canvas.drawCircle(9.8f, -4f, 1.1f, fillPaint);
        }

        canvas.restore();

        fillPaint.setColor(charDef.scarfPrimary);
        canvas.drawRoundRect(-8f, -11f, 12f, -4f, 3.5f, 3.5f, fillPaint);
    }

    private void drawDragonSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing, float tailWag, float time) {
        float wingFlap = (float) Math.sin(time * (player.isGrounded ? 10f : 22f)) * 0.45f;

        canvas.save();
        canvas.translate(-14f, 5f);
        canvas.rotate((float) Math.toDegrees(-0.2f + tailWag * 1.4f));
        fillPaint.setColor(charDef.furSecondary);
        path.reset();
        path.moveTo(0f, -4f);
        path.quadTo(-18f, 2f, -28f, -8f);
        path.lineTo(-25f, 2f);
        path.quadTo(-15f, 8f, 0f, 5f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#F97316"));
        canvas.drawCircle(-28f, -5f, 5.5f, fillPaint);
        fillPaint.setColor(Color.parseColor("#FDE047"));
        canvas.drawCircle(-28f, -5f, 3f, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(-4f, -3f);
        canvas.rotate((float) Math.toDegrees(-0.45f + wingFlap));
        fillPaint.setColor(charDef.scarfPrimary);
        path.reset();
        path.moveTo(0f, 0f);
        path.lineTo(-22f, -16f);
        path.lineTo(-14f, -4f);
        path.lineTo(-20f, 4f);
        path.lineTo(-4f, 6f);
        path.close();
        canvas.drawPath(path, fillPaint);
        strokePaint.setColor(charDef.furCream);
        strokePaint.setStrokeWidth(2f);
        canvas.drawLine(0f, 0f, -22f, -16f, strokePaint);
        canvas.restore();

        canvas.save();
        canvas.translate(-5f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-4.5f, 0f, 4.5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        oval.set(-4.5f, 11.5f, 6.5f, 18.5f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-18f, -13f, 18f, 17f);
        canvas.drawOval(oval, fillPaint);
        drawRotatedOval(6f, 4f, 9.5f, 11f, 8.5f, charDef.furCream);

        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing));
        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-4.5f, 0f, 5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        oval.set(-4.3f, 11.5f, 7.3f, 18.5f);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(6f, -18f);

        fillPaint.setColor(charDef.furCream);
        path.reset();
        path.moveTo(-7f, -13f);
        path.lineTo(-12f, -27f);
        path.lineTo(-1f, -15f);
        path.close();
        canvas.drawPath(path, fillPaint);
        path.reset();
        path.moveTo(1f, -14f);
        path.lineTo(4f, -28f);
        path.lineTo(9f, -13f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-16f, -17f, 20f, 13f);
        canvas.drawOval(oval, fillPaint);
        oval.set(6f, -6f, 24f, 8f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor(Color.parseColor("#064E3B"));
        canvas.drawCircle(20f, -1f, 1.8f, fillPaint);

        drawStandardEyes(canvas, player, Color.parseColor("#FDE047"), true, 7.5f, -4f);
        canvas.restore();
    }

    private void drawAstronautSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing, float time) {
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-21f, -8f, -9f, 14f, 4f, 4f, fillPaint);

        if (!player.isGrounded) {
            float flameH = 12f + (float) Math.sin(time * 40f) * 4f;
            fillPaint.setColor(Color.parseColor("#F97316"));
            path.reset();
            path.moveTo(-19f, 14f);
            path.lineTo(-15f, 14f + flameH);
            path.lineTo(-11f, 14f);
            path.close();
            canvas.drawPath(path, fillPaint);

            fillPaint.setColor(Color.parseColor("#FEF08A"));
            path.reset();
            path.moveTo(-17f, 14f);
            path.lineTo(-15f, 12f + flameH * 0.65f);
            path.lineTo(-13f, 14f);
            path.close();
            canvas.drawPath(path, fillPaint);
        }

        canvas.save();
        canvas.translate(-5f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing * 0.9f));
        fillPaint.setColor(charDef.furSecondary);
        canvas.drawRoundRect(-4.5f, 0f, 5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        canvas.drawRoundRect(-4.5f, 12f, 7.5f, 17.5f, 2.5f, 2.5f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-14f, -10f, 14f, 16f, 10f, 10f, fillPaint);
        fillPaint.setColor(charDef.scarfPrimary);
        canvas.drawRect(-13f, 3f, 13f, 7.5f, fillPaint);
        fillPaint.setColor(Color.parseColor("#38BDF8"));
        canvas.drawRoundRect(1f, -5f, 10f, 1f, 2f, 2f, fillPaint);

        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing * 0.9f));
        fillPaint.setColor(charDef.furPrimary);
        canvas.drawRoundRect(-4.5f, 0f, 5.5f, 16f, 4.5f, 4.5f, fillPaint);
        fillPaint.setColor(charDef.pawColor);
        canvas.drawRoundRect(-4.5f, 12f, 8f, 17.5f, 2.5f, 2.5f, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(4f, -20f);

        strokePaint.setColor(Color.parseColor("#94A3B8"));
        strokePaint.setStrokeWidth(2f);
        canvas.drawLine(-8f, -16f, -10f, -24f, strokePaint);
        fillPaint.setColor(Color.parseColor("#F97316"));
        canvas.drawCircle(-10f, -25f, 2.6f, fillPaint);

        fillPaint.setColor(charDef.furPrimary);
        canvas.drawCircle(1f, -1f, 19.5f, fillPaint);
        strokePaint.setColor(Color.parseColor("#CBD5E1"));
        strokePaint.setStrokeWidth(2f);
        canvas.drawCircle(1f, -1f, 19.5f, strokePaint);

        fillPaint.setColor(Color.parseColor("#0F172A"));
        oval.set(-8.5f, -13f, 18.5f, 11f);
        canvas.drawOval(oval, fillPaint);
        fillPaint.setColor(Color.argb(64, 56, 189, 248));
        oval.set(-7f, -11.5f, 17f, 9.5f);
        canvas.drawOval(oval, fillPaint);

        drawStandardEyes(canvas, player, Color.parseColor("#38BDF8"), false, 8f, -2f);
        strokePaint.setColor(Color.argb(192, 255, 255, 255));
        strokePaint.setStrokeWidth(2.2f);
        oval.set(-6f, -12f, 12f, 6f);
        canvas.drawArc(oval, -153f, 72f, false, strokePaint);
        canvas.restore();
    }

    private void drawWizardSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing, float time) {
        for (int i = 0; i < 3; i++) {
            float ang = time * 3.2f + (i * (float) Math.PI * 2f) / 3f;
            float cx = (float) Math.cos(ang) * 29f;
            float cy = (float) Math.sin(ang) * 18f - 6f;
            fillPaint.setColor(i % 2 == 0 ? Color.parseColor("#7DD3FC") : Color.WHITE);
            path.reset();
            path.moveTo(cx, cy - 4.5f);
            path.lineTo(cx + 3.5f, cy);
            path.lineTo(cx, cy + 4.5f);
            path.lineTo(cx - 3.5f, cy);
            path.close();
            canvas.drawPath(path, fillPaint);
        }

        canvas.save();
        canvas.translate(-5f, 14f);
        canvas.rotate((float) Math.toDegrees(-legSwing * 0.8f));
        fillPaint.setColor(charDef.pawColor);
        canvas.drawRoundRect(-4f, 0f, 5f, 13f, 4f, 4f, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(5f, 14f);
        canvas.rotate((float) Math.toDegrees(legSwing * 0.8f));
        fillPaint.setColor(charDef.pawColor);
        canvas.drawRoundRect(-4f, 0f, 5f, 13f, 4f, 4f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        path.reset();
        path.moveTo(-10f, -10f);
        path.lineTo(10f, -10f);
        path.lineTo(16f, 19f);
        path.lineTo(-17f, 19f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(charDef.furCream);
        canvas.drawRect(-16f, 14f, 15f, 18f, fillPaint);

        canvas.save();
        canvas.translate(4f, -18f);

        fillPaint.setColor(Color.parseColor("#BAE6FD"));
        canvas.drawCircle(2f, -1f, 14f, fillPaint);

        fillPaint.setColor(Color.WHITE);
        path.reset();
        path.moveTo(-4f, 2f);
        path.quadTo(8f, 22f, 17f, 4f);
        path.quadTo(10f, 0f, -4f, 2f);
        canvas.drawPath(path, fillPaint);

        drawStandardEyes(canvas, player, Color.parseColor("#0284C7"), false, 7.5f, -3f);

        float tipSway = (float) Math.sin(player.scarfPhase * 0.8f) * 3f;
        drawRotatedOval(2f, -11f, 22f, 5.5f, -3f, charDef.furSecondary);

        fillPaint.setColor(charDef.furPrimary);
        path.reset();
        path.moveTo(-12f, -12f);
        path.quadTo(-4f, -29f, -8f + tipSway, -40f);
        path.quadTo(6f, -27f, 14f, -12f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#7DD3FC"));
        canvas.drawRect(-10f, -15f, 12f, -11f, fillPaint);
        fillPaint.setColor(Color.parseColor("#FEF08A"));
        canvas.drawCircle(3f, -23f, 2.5f, fillPaint);
        canvas.restore();
    }

    private void drawPhoenixSprite(Canvas canvas, PlayerState player, CharacterDef charDef, float legSwing, float time) {
        float wingFlap = (float) Math.sin(time * (player.isGrounded ? 12f : 24f)) * 0.42f;
        float wave1 = (float) Math.sin(player.scarfPhase * 1.2f) * 6f;
        float wave2 = (float) Math.cos(player.scarfPhase * 1.5f) * 6f;

        for (int i = 0; i < 3; i++) {
            float offset = (time * 24f + i * 11f) % 28f;
            fillPaint.setColor(i % 2 == 0
                    ? Color.argb(216, 253, 224, 71)
                    : Color.argb(204, 249, 115, 22));
            canvas.drawCircle(-18f - i * 6f, 4f - offset, 2.3f, fillPaint);
        }

        fillPaint.setColor(Color.parseColor("#DC2626"));
        path.reset();
        path.moveTo(-12f, 2f);
        path.quadTo(-30f, -4f + wave1, -46f, 6f + wave2);
        path.quadTo(-28f, 12f + wave1, -10f, 9f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#F97316"));
        path.reset();
        path.moveTo(-10f, -1f);
        path.quadTo(-28f, -10f - wave2 * 0.6f, -42f, -5f + wave1);
        path.quadTo(-25f, 3f - wave2 * 0.6f, -10f, 5f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#FDE047"));
        path.reset();
        path.moveTo(-10f, 2f);
        path.quadTo(-23f, wave1 * 0.5f, -34f, 2f + wave2 * 0.5f);
        path.quadTo(-22f, 6f + wave1 * 0.5f, -10f, 6f);
        path.close();
        canvas.drawPath(path, fillPaint);

        canvas.save();
        canvas.translate(-4f, 13f);
        canvas.rotate((float) Math.toDegrees(-legSwing * 0.9f));
        fillPaint.setColor(Color.parseColor("#F59E0B"));
        canvas.drawRoundRect(-3.5f, 0f, 3.5f, 15f, 3.5f, 3.5f, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(4f, 13f);
        canvas.rotate((float) Math.toDegrees(legSwing * 0.9f));
        fillPaint.setColor(Color.parseColor("#FBBF24"));
        canvas.drawRoundRect(-3.5f, 0f, 3.5f, 15f, 3.5f, 3.5f, fillPaint);
        canvas.restore();

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-17f, -12f, 17f, 16f);
        canvas.drawOval(oval, fillPaint);
        drawRotatedOval(6f, 4f, 9f, 10f, 11.5f, charDef.furCream);

        canvas.save();
        canvas.translate(-2f, -2f);
        canvas.rotate((float) Math.toDegrees(-0.35f + wingFlap));
        fillPaint.setColor(Color.parseColor("#F97316"));
        path.reset();
        path.moveTo(0f, 0f);
        path.quadTo(-18f, -22f, -30f, -10f);
        path.quadTo(-22f, 4f, -6f, 7f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#FDE047"));
        path.reset();
        path.moveTo(-2f, 0f);
        path.quadTo(-15f, -14f, -22f, -6f);
        path.quadTo(-14f, 3f, -4f, 4f);
        path.close();
        canvas.drawPath(path, fillPaint);
        canvas.restore();

        canvas.save();
        canvas.translate(6f, -17f);

        fillPaint.setColor(Color.parseColor("#F97316"));
        path.reset();
        path.moveTo(-4f, -12f);
        path.quadTo(-16f, -28f, -22f, -20f);
        path.quadTo(-12f, -14f, -6f, -8f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(Color.parseColor("#FDE047"));
        path.reset();
        path.moveTo(0f, -13f);
        path.quadTo(-6f, -30f, -13f, -25f);
        path.quadTo(-6f, -15f, -2f, -10f);
        path.close();
        canvas.drawPath(path, fillPaint);

        fillPaint.setColor(charDef.furPrimary);
        oval.set(-13.5f, -15f, 17.5f, 13f);
        canvas.drawOval(oval, fillPaint);

        fillPaint.setColor(Color.parseColor("#FACC15"));
        path.reset();
        path.moveTo(15f, -3f);
        path.lineTo(25f, 2f);
        path.lineTo(15f, 6f);
        path.close();
        canvas.drawPath(path, fillPaint);

        drawStandardEyes(canvas, player, Color.parseColor("#FEF08A"), false, 8f, -3f);
        canvas.restore();
    }

    private void drawRotatedOval(float cx, float cy, float rx, float ry, float deg, int color) {
        fillPaint.setColor(color);
        canvas.save();
        canvas.translate(cx, cy);
        canvas.rotate(deg);
        oval.set(-rx, -ry, rx, ry);
        canvas.drawOval(oval, fillPaint);
        canvas.restore();
    }
}
