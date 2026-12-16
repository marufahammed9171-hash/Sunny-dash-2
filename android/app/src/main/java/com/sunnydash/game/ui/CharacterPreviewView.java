package com.sunnydash.game.ui;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Shader;
import android.util.AttributeSet;
import android.view.View;

import com.sunnydash.game.data.GameCatalog;
import com.sunnydash.game.engine.CharacterSpriteDrawer;
import com.sunnydash.game.model.GameModels.CharacterDef;
import com.sunnydash.game.model.GameModels.PlayerState;

public final class CharacterPreviewView extends View {

    private final CharacterSpriteDrawer drawer = new CharacterSpriteDrawer();
    private final PlayerState previewPlayer = new PlayerState();
    private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint grassPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

    private String characterId = "fox_classic";
    private boolean locked = false;

    public CharacterPreviewView(Context context) {
        super(context);
        init();
    }

    public CharacterPreviewView(Context context, AttributeSet attrs) {
        super(context, attrs);
        init();
    }

    public CharacterPreviewView(Context context, AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
        init();
    }

    private void init() {
        previewPlayer.isGrounded = true;
        previewPlayer.runPhase = 0.6f;
        previewPlayer.scarfPhase = 0.8f;
        grassPaint.setColor(Color.parseColor("#86EFAC"));
    }

    public void setCharacter(String characterId, boolean locked) {
        this.characterId = characterId != null ? characterId : "fox_classic";
        this.locked = locked;
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float w = getWidth();
        float h = getHeight();
        if (w <= 0f || h <= 0f) return;

        bgPaint.setShader(new LinearGradient(
                0f, 0f, 0f, h,
                Color.parseColor("#E0F2FE"),
                Color.parseColor("#FEF9C3"),
                Shader.TileMode.CLAMP
        ));
        canvas.drawRoundRect(0f, 0f, w, h, w * 0.22f, w * 0.22f, bgPaint);
        bgPaint.setShader(null);

        canvas.drawRect(0f, h * 0.82f, w, h, grassPaint);

        CharacterDef def = GameCatalog.getCharacterDef(characterId);
        float scale = Math.min(w, h) / 78f;

        if (locked) {
            canvas.saveLayerAlpha(0f, 0f, w, h, 145);
        } else {
            canvas.save();
        }
        canvas.translate(w * 0.52f, h * 0.82f);
        canvas.scale(scale, scale);
        previewPlayer.x = 0f;
        previewPlayer.y = 0f;
        drawer.drawCharacterSprite(canvas, previewPlayer, def, 1.0f);
        canvas.restore();
    }
}
