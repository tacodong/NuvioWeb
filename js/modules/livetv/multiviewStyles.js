// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Multiview keeps the live player's look (`.lpl`). Panes change places by grid area alone, so a
// video is never moved in the page, which would restart it.
export const multiviewStyles = `
.ltv .mv-grid{position:absolute;top:0;right:0;bottom:0;left:0;display:grid;gap:3px;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(0,1fr)}
.ltv .mv-pane{position:relative;min-width:0;min-height:0;overflow:hidden;background:#0c0c0e}
.ltv .mv-pane.has-sound::after{content:"";position:absolute;top:0;right:0;bottom:0;left:0;border:2px solid rgba(255,255,255,.75);pointer-events:none}
.ltv .is-quiet .mv-pane.has-sound::after{border-color:transparent}
.ltv .mv-grid.has-spot{grid-template-columns:3fr 1fr;grid-template-rows:repeat(var(--mv-side),minmax(0,1fr))}
.ltv .has-spot .is-spot{grid-column:1;grid-row:1/-1}
.ltv .has-spot .mv-pane:not(.is-spot){grid-column:2}
.ltv .lpl .mv-pick{position:absolute;top:0;left:0;width:100%;height:100%;border-radius:0;background:none}
.ltv .lpl .mv-pick:focus-visible{background:none;box-shadow:inset 0 0 0 4px #fff}
.ltv .mv-foot{position:absolute;right:0;bottom:0;left:0;display:flex;align-items:center;padding:34px 12px 10px 14px;background:linear-gradient(transparent,rgba(10,10,12,.85));pointer-events:none}
.ltv .mv-foot>div{flex:1;min-width:0}
.ltv .mv-foot b,.ltv .mv-foot small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .mv-foot b{font-size:15px}
.ltv .mv-foot small{font-size:12.5px;color:rgba(255,255,255,.72)}
.ltv .mv-foot>svg{flex:none;margin-right:10px}
.ltv .mv-foot .lpl-btn{pointer-events:auto;min-width:40px;height:40px;margin-left:6px;padding:0 9px}
.ltv .is-quiet .mv-foot,.ltv .is-quiet .lpl-top{display:none}
.ltv .mv .lpl-top{right:0;padding:12px 16px 30px;background:linear-gradient(rgba(10,10,12,.8),transparent);pointer-events:none}
.ltv .mv .lpl-top>*{pointer-events:auto}
.ltv .mv .lpl-top>.lpl-btn{margin-left:8px}
.ltv .mv .lpl-top>.lpl-btn:first-child{margin-left:0}
.ltv .mv-note{position:absolute;top:45%;left:50%;width:min(360px,90%);transform:translate(-50%,-50%);text-align:center}
.ltv .mv-note p{margin:4px 0 12px;font-size:14px;color:rgba(255,255,255,.76)}
.ltv .mv-note button,.ltv .mv-empty button{min-height:40px;margin:0 4px 6px;padding:0 15px;border-radius:20px;background:rgba(255,255,255,.16);font-weight:600}
.ltv .mv-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center}
.ltv .mv-empty.is-alone{position:absolute;top:0;right:0;bottom:0;left:0}
.ltv .mv-empty b{font-size:21px}
.ltv .mv-empty p{max-width:430px;margin:8px 0 16px;color:rgba(255,255,255,.72);font-size:14.5px}
.ltv .mv .lpl-ring{width:38px;height:38px;margin:-19px}
.ltv .mv-row img{flex:none;width:52px;height:40px;margin-right:12px;object-fit:contain;border-radius:6px;background:rgba(255,255,255,.08)}
.ltv .lpl .mv-row>span{flex:1;min-width:0;text-align:left}
.ltv .lpl .mv-row b{white-space:normal}
@media (orientation:portrait){
.ltv .mv-grid{grid-template-columns:1fr}
.ltv .mv-grid.has-spot{grid-template-columns:repeat(var(--mv-side),minmax(0,1fr));grid-template-rows:2fr 1fr}
.ltv .has-spot .is-spot{grid-column:1/-1;grid-row:1}
.ltv .has-spot .mv-pane:not(.is-spot){grid-column:auto;grid-row:2}
}
@media (max-width:900px){.ltv .mv-foot small{display:none}}
`;
