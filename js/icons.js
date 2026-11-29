/* =====================================================================
 * MUGEN YUKEMURI v1.0 - アイコン＆グラフィック生成システム
 * ===================================================================== */
const Icons = {
    renderToCanvas(ctx, x, y, size, type) {
        ctx.save();
        ctx.translate(x, y);
        if (type === 'hero') {
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath(); ctx.arc(size/2, size/2, size*0.42, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.font = `bold ${Math.floor(size*0.55)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('侍', size/2, size/2);
        } else if (type === 'tanuki') {
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.arc(size/2, size/2, size*0.42, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.floor(size*0.5)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('狸', size/2, size/2);
        } else if (type === 'skeleton') {
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath(); ctx.arc(size/2, size/2, size*0.42, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.font = `bold ${Math.floor(size*0.5)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('骸', size/2, size/2);
        } else if (type === 'raijin') {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(size/2, size/2, size*0.46, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.floor(size*0.5)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('雷', size/2, size/2);
        } else if (type === 'shopkeeper') {
            ctx.fillStyle = '#a855f7';
            ctx.beginPath(); ctx.arc(size/2, size/2, size*0.42, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.floor(size*0.5)}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('店', size/2, size/2);
        } else {
            // Default item/trap
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(size*0.1, size*0.1, size*0.8, size*0.8);
        }
        ctx.restore();
    }
};
