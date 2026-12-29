// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Sports, sized like Nuvio+IPTV's 1200-wide design: --d is one of its units, and a card is 200 by 110 of them.
export const sportsStyles = `
.ltv .lsp{--d:1.1px;--m-card:#242424;--m-raised:#2d2d2d;--m-focus:#3c3c3c;--m-dim:#929292;--m-live:#ff5a5f;--m-star:#f5b041;--soft:#cfd5df;--accent:var(--secondary-color);--edge:calc(0px - var(--ltv-gutter));font-variant-numeric:tabular-nums}
@media (min-width:1320px){.ltv .lsp{--d:.0833vw}}
@media (min-width:1800px){.ltv .lsp{--d:1.5px}}
@media (max-width:1180px){.ltv .lsp{--d:1px}}
@media (max-width:700px){.ltv .lsp{--d:.96px}}
.ltv .lsp i{font-style:normal}
.ltv .lsp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ltv .lsp-soft{color:var(--soft);font-size:14px}
.ltv .lsp-note{padding:26px 2px;color:var(--soft);font-size:15px}
.ltv .lsp-over{margin:20px 0 10px;font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:#8f98a8}
.ltv .lsp-h2{font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-.4px}
.ltv .lsp-mark,.ltv .lsp-crest{flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:900;line-height:1;overflow:hidden;letter-spacing:-.3px}
.ltv .lsp-mark.has-art,.ltv .lsp-crest.has-art{border-radius:0;overflow:visible}
.ltv .lsp-crest img,.ltv .lsp-mark img{display:block;width:100%;height:100%;object-fit:contain}
.ltv .lsp-pill{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:42px;padding:0 16px;border-radius:999px;background:var(--m-card);font-size:15px;font-weight:600;white-space:nowrap}
.ltv .lsp-pill:hover,.ltv .lsp-round:hover{background:var(--m-focus)}
.ltv .lsp-pill[aria-pressed=true],.ltv .lsp-round[aria-pressed=true]{background:var(--accent);color:var(--on-secondary)}
.ltv .lsp-round{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:9px;min-width:42px;height:42px;padding:0 10px;border-radius:999px;background:var(--m-card);font-size:15px;font-weight:600;white-space:nowrap}
.ltv .lsp-round span{display:none}
.ltv .lsp-round[aria-pressed=true],.ltv .lsp-round:focus-visible{padding:0 15px 0 12px}
.ltv .lsp-round[aria-pressed=true] span,.ltv .lsp-round:focus-visible span{display:inline}
.ltv .lsp-rail,.ltv .lsp-strip{position:relative;display:flex;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}
.ltv .lsp-rail::-webkit-scrollbar,.ltv .lsp-strip::-webkit-scrollbar{display:none}
.ltv .lsp-rail{gap:8px;min-width:0;padding:5px}
.ltv .lsp-bar{display:flex;align-items:center;gap:10px;margin-bottom:18px}
.ltv .lsp-main,.ltv .lsp-tools{flex:none;display:flex;align-items:center;gap:8px}
.ltv .lsp-main .ltv-iconbtn{margin-left:-9px}
.ltv .lsp-tools .ltv-clock{margin-left:8px;font-size:17px;font-weight:600}
.ltv .lsp-sports{flex:1;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);padding-right:28px}
.ltv .lsp-search{flex:1;min-width:0;display:flex;align-items:center;gap:10px;height:42px;padding:0 16px;border-radius:999px;background:var(--m-card);color:var(--text-secondary)}
.ltv .lsp-search input{flex:1;min-width:0;height:100%;border:0;background:none;color:var(--text-color);font-size:16px;outline:none}
.ltv .lsp-search:focus-within{box-shadow:0 0 0 2px var(--accent)}
.ltv .lsp-reminder{display:flex;align-items:center;gap:10px;margin-bottom:14px;padding:8px 8px 8px 16px;border-radius:16px;background:var(--m-raised)}
.ltv .lsp-reminder>span{flex:1;min-width:0}
@media (max-width:1180px){.ltv .lsp-bar{flex-wrap:wrap;gap:6px 10px}.ltv .lsp-tools{margin-left:auto}.ltv .lsp-sports,.ltv .lsp-search{order:3;flex:1 0 100%}.ltv .lsp-sports{margin:0 -5px}}

.ltv .lsp-row{margin-top:22px}
.ltv .lsp-cols .lsp-row:first-child{margin-top:4px}
.ltv .lsp-row>header{display:flex;align-items:center;gap:11px;min-height:34px;margin-bottom:8px}
.ltv .lsp-row h3{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:21px;font-weight:700;letter-spacing:-.2px}
.ltv .lsp-last{flex:none;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 12px 0 8px;border-radius:999px;background:var(--m-card);font-size:13px;font-weight:600;color:var(--soft)}
.ltv .lsp-last:hover{background:var(--m-focus)}
.ltv .lsp-strip{gap:calc(var(--d)*18);margin:0 var(--edge);padding:6px var(--ltv-gutter) 10px;scroll-padding:0 var(--ltv-gutter);scroll-snap-type:x proximity}
.ltv .lsp-strip:after{content:"";flex:none;width:1px;margin-left:-18px}
.ltv .lsp-card{position:relative;flex:none;width:calc(var(--d)*200);scroll-snap-align:start}
.ltv .lsp-cardbtn{display:block;width:100%;border-radius:calc(var(--d)*15)}
.ltv .lsp-frame{position:relative;display:block;border-radius:calc(var(--d)*15);transition:transform .12s ease-out}
.ltv .lsp-cardbtn:hover .lsp-frame,.ltv .lsp-cardbtn:focus-visible .lsp-frame{box-shadow:0 0 0 1px var(--bg-color),0 0 0 4px var(--accent),0 0 18px rgba(255,255,255,.18)}
.ltv .lsp-cardbtn:focus-visible .lsp-frame{transform:scale(1.03)}
.ltv .lsp-cardbtn:focus-visible{box-shadow:none}
.ltv .lsp-cardtop{position:absolute;top:calc(var(--f)*7.7);left:calc(var(--f)*7.7);right:calc(var(--f)*7.7);--f:var(--d);display:flex;align-items:flex-start;justify-content:space-between;gap:6px}
.ltv .lsp-chip{display:inline-flex;align-items:center;gap:6px;min-width:0;height:22px;padding:0 8px;border-radius:7px;background:rgba(0,0,0,.68);color:#fff;font-size:12px;font-weight:700}
.ltv .lsp-chip span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-chip b{font-weight:900;color:var(--m-live)}
.ltv .lsp-caption{display:block;padding:9px 2px 0}
.ltv .lsp-caption b,.ltv .lsp-caption small{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-caption b{display:block;font-size:15px;line-height:1.3;font-weight:600}
.ltv .lsp-caption small{display:flex;align-items:center;gap:7px;min-height:22px;margin-top:3px;font-size:13px;color:var(--m-dim)}
.ltv .lsp-caption small span{flex:none}
.ltv .lsp-caption .lsp-where{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:1px 7px;border-radius:5px;background:var(--m-raised);font-size:12px;color:var(--soft)}
.ltv .lsp-card>.lsp-bell{position:absolute;right:-4px;bottom:-5px;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--m-dim)}
.ltv .lsp-card>.lsp-bell[aria-pressed=true]{color:var(--m-star)}
.ltv .lsp-card>.lsp-bell:hover{background:var(--m-focus)}
.ltv .lsp-cardbtn:not(:last-child) .lsp-caption small{padding-right:30px}
.ltv .lsp-more{flex:none;align-self:flex-start;width:calc(var(--d)*110);height:calc(var(--d)*110);border-radius:calc(var(--d)*15);background:var(--m-card);text-align:center;font-weight:600}

.ltv .lsp-face{--f:var(--d);position:relative;display:block;width:calc(var(--f)*200);height:calc(var(--f)*110);border-radius:calc(var(--f)*15);background:var(--m-card);color:#fff;overflow:hidden;line-height:1.15}
.ltv .lsp-face .is-pale{opacity:.6}
.ltv .lsp-fill,.ltv .lsp-half,.ltv .lsp-cut{position:absolute;top:0;left:0;width:100%;height:100%}
.ltv .lsp-half.is-left{-webkit-clip-path:polygon(0 0,54% 0,46% 100%,0 100%);clip-path:polygon(0 0,54% 0,46% 100%,0 100%)}
.ltv .lsp-half.is-right{-webkit-clip-path:polygon(54% 0,100% 0,100% 100%,46% 100%);clip-path:polygon(54% 0,100% 0,100% 100%,46% 100%)}
.ltv .lsp-cut{background:#f2b705;-webkit-clip-path:polygon(53.4% 0,54.6% 0,46.6% 100%,45.4% 100%);clip-path:polygon(53.4% 0,54.6% 0,46.6% 100%,45.4% 100%)}
.ltv .lsp-spot0,.ltv .lsp-spot1{position:absolute;top:55.5%;transform:translate(-50%,-50%);line-height:0}
.ltv .lsp-spot0{left:27%}.ltv .lsp-spot1{left:73%}
.ltv .has-score .lsp-spot0,.ltv .has-score .lsp-spot1{top:calc(var(--f)*51)}
.ltv .has-score .lsp-spot0{left:22%}.ltv .has-score .lsp-spot1{left:78%}
.ltv .is-color_fade>.lsp-spot0{left:20%;top:60%}.ltv .is-color_fade>.lsp-spot1{left:80%;top:60%}
.ltv .is-color_fade.has-score>.lsp-spot0{left:16%;top:60%}.ltv .is-color_fade.has-score>.lsp-spot1{left:84%;top:60%}
.ltv .lsp-vs,.ltv .is-color_fade .lsp-score{position:absolute;left:50%;top:60%;transform:translate(-50%,-50%)}
.ltv .lsp-vs{font-size:calc(var(--f)*17);font-weight:700;color:#c6cfdd}
.ltv .lsp-score{display:flex;align-items:center;gap:calc(var(--f)*5);white-space:nowrap}
.ltv .lsp-score strong{font-weight:800}
.ltv .lsp-score i{color:#aab4c5;font-size:calc(var(--f)*16)}
.ltv .is-split>.lsp-score{position:absolute;left:50%;bottom:calc(var(--f)*6);transform:translateX(-50%);padding:calc(var(--f)*1) calc(var(--f)*12);border-radius:calc(var(--f)*10);background:rgba(8,14,34,.9)}
.ltv .lsp-face.is-stacked{display:flex;flex-direction:column;padding:calc(var(--f)*34) calc(var(--f)*5) calc(var(--f)*5)}
.ltv .lsp-face .lsp-band{flex:1;min-height:0;display:flex;align-items:center;padding:0 calc(var(--f)*5) 0 calc(var(--f)*6);border-radius:calc(var(--f)*9)}
.ltv .lsp-face .lsp-band+.lsp-band{margin-top:calc(var(--f)*4)}
.ltv .lsp-band b{flex:1;min-width:0;margin-left:calc(var(--f)*7);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:calc(var(--f)*14);font-weight:700}
.ltv .lsp-band strong{flex:none;min-width:calc(var(--f)*38);padding:calc(var(--f)*2) calc(var(--f)*5);border-radius:calc(var(--f)*7);background:rgba(0,0,0,.5);text-align:center;font-size:calc(var(--f)*18);font-weight:800}
.ltv .lsp-band .ltv-icon{width:calc(var(--f)*24);height:calc(var(--f)*24)}
.ltv .lsp-band small{padding-left:calc(var(--f)*31);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:calc(var(--f)*13);color:#dbe2ee}
.ltv .lsp-face.is-tiles{display:flex;padding:calc(var(--f)*5)}
.ltv .lsp-tile{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 calc(var(--f)*5) calc(var(--f)*8);border-radius:calc(var(--f)*11);text-align:center}
.ltv .lsp-tile+.lsp-tile{margin-left:calc(var(--f)*5)}
.ltv .lsp-tile>span{display:flex;flex-direction:column;align-items:center}
.ltv .lsp-tile b{max-width:100%;margin-top:calc(var(--f)*3);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:calc(var(--f)*12);font-weight:700}
.ltv .lsp-tile.is-scored{padding-bottom:calc(var(--f)*3)}
.ltv .lsp-tile.is-scored>span{flex-direction:row}
.ltv .lsp-tile.is-scored b{margin:0 0 0 calc(var(--f)*5);font-size:calc(var(--f)*13)}
.ltv .lsp-tile strong{font-weight:800;line-height:1.05}
.ltv .lsp-tile>.ltv-icon{width:calc(var(--f)*40);height:calc(var(--f)*40)}
.ltv .lsp-slab{position:absolute;top:0;left:0;width:100%;height:100%;-webkit-clip-path:polygon(0 0,45% 0,37% 100%,0 100%);clip-path:polygon(0 0,45% 0,37% 100%,0 100%)}
.ltv .lsp-slab .ltv-icon{position:absolute;left:20%;top:60%;width:calc(var(--f)*48);height:calc(var(--f)*48);transform:translate(-50%,-50%)}
.ltv .lsp-words{position:absolute;left:47%;right:calc(var(--f)*10);top:60%;transform:translateY(-50%)}
.ltv .lsp-words b,.ltv .lsp-tile.is-words b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal;font-size:calc(var(--f)*14);font-weight:700}
.ltv .lsp-words small,.ltv .is-words small{display:block;max-width:100%;margin-top:3px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:calc(var(--f)*12);color:#dbe2ee}

.ltv .lsp-ends{--f:var(--d);position:relative;display:flex;align-items:stretch;min-height:calc(var(--f)*108);border-radius:calc(var(--f)*16);background:var(--m-card);overflow:hidden;color:#fff}
.ltv .lsp-ends.is-big{--f:calc(var(--d)*1.12);min-height:calc(var(--d)*160);border-radius:calc(var(--d)*20)}
.ltv .lsp-end{position:relative;flex:none;width:calc(var(--f)*104);display:flex;align-items:center;justify-content:center}
.ltv .is-big .lsp-end{width:calc(var(--f)*120)}
.ltv .lsp-end .ltv-icon{width:calc(var(--f)*56);height:calc(var(--f)*56)}
.ltv .lsp-ends.is-stacked:not(.is-solo) .lsp-end,.ltv .lsp-ends.is-tiles:not(.is-solo) .lsp-end{margin:7px;border-radius:calc(var(--f)*12)}
.ltv .lsp-ends .lsp-half{width:calc(var(--f)*114)}
.ltv .lsp-ends.is-big .lsp-half{width:calc(var(--f)*132)}
.ltv .lsp-ends .lsp-half.is-left{-webkit-clip-path:polygon(0 0,100% 0,82% 100%,0 100%);clip-path:polygon(0 0,100% 0,82% 100%,0 100%)}
.ltv .lsp-ends .lsp-half.is-right{left:auto;right:0;-webkit-clip-path:polygon(18% 0,100% 0,100% 100%,0 100%);clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)}
.ltv .lsp-ends .lsp-cut{display:none}
.ltv .lsp-ends .lsp-slab{width:calc(var(--f)*132);-webkit-clip-path:polygon(0 0,100% 0,82% 100%,0 100%);clip-path:polygon(0 0,100% 0,82% 100%,0 100%)}
.ltv .lsp-between{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:12px 4px;text-align:center}
.ltv .is-big .lsp-between,.ltv .lsp-plates .lsp-between{padding:12px 14px}
.ltv .lsp-between>*{max-width:100%}
.ltv .lsp-between h2,.ltv .lsp-between>.lsp-soft{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-bigscore{display:flex;align-items:center;gap:12px;line-height:1.05;white-space:nowrap}
.ltv .lsp-bigscore strong{font-weight:800;letter-spacing:-.5px}
.ltv .lsp-bigscore .is-pale{opacity:.6}
.ltv .lsp-bigscore i{color:#aab4c5;font-size:22px}
.ltv .lsp-status{font-size:13px;font-weight:700;color:var(--soft)}
.ltv .lsp-status>span{display:inline-block}
.ltv .lsp-status.is-live{display:inline-flex;align-items:center;gap:7px;color:#fff}
.ltv .lsp-status.is-live b{padding:2px 8px;border-radius:6px;background:#3f2427;color:var(--m-live);font-size:12px;font-weight:900}
.ltv .lsp-statusline{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 14px}
.ltv .lsp-league{display:inline-flex;align-items:center;gap:7px;min-width:0;--f:var(--d);font-size:13px;font-weight:600;color:var(--soft)}
.ltv .lsp-league span:last-child{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-spotlight{display:flex;gap:calc(var(--d)*18);height:calc(var(--d)*162)}
.ltv .lsp-spot{flex:1;min-width:0;border-radius:calc(var(--d)*20)}
.ltv .lsp-spot:hover,.ltv .lsp-spot:focus-visible{box-shadow:0 0 0 1px var(--bg-color),0 0 0 4px var(--accent)}
.ltv .lsp-spot>*{height:100%}
.ltv .lsp-spot h2{font-size:calc(var(--d)*21);line-height:1.2;font-weight:700;letter-spacing:-.2px}
.ltv .lsp-plates{display:flex;border-radius:calc(var(--d)*20);background:var(--m-card);overflow:hidden}
.ltv .lsp-plates .lsp-face{--f:calc(var(--d)*1.473);flex:none}
.ltv .lsp-plates .lsp-face.is-stacked{padding-top:calc(var(--f)*5)}
.ltv .lsp-plates .lsp-band strong{font-size:calc(var(--f)*21)}
.ltv .lsp-spottable{flex:none;width:calc(var(--d)*330);padding:calc(var(--d)*11) calc(var(--d)*14);border-radius:calc(var(--d)*20);background:var(--m-card);overflow:hidden}
.ltv .lsp-spottable .lsp-over{margin:0 0 5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-spottable p{display:flex;align-items:center;gap:10px;height:calc(var(--d)*22.6);padding:0 8px;border-radius:7px;font-size:14px}
.ltv .lsp-spottable p.is-mine,.ltv .lsp-table tr.is-mine td{background:rgba(255,255,255,.11)}
.ltv .lsp-spottable p>span{color:var(--m-dim);min-width:18px}
.ltv .lsp-spottable p>b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:600}
@media (max-width:900px){.ltv .lsp-spotlight .lsp-spottable{width:calc(var(--d)*230)}}
@media (max-width:760px){.ltv .lsp-spotlight{height:auto;min-height:calc(var(--d)*162)}.ltv .lsp-spotlight .lsp-spottable{display:none}}

.ltv .lsp-bubbles{gap:14px}
.ltv .lsp-bubbles button{flex:none;align-self:flex-start;width:calc(var(--d)*104);text-align:center;border-radius:20px}
.ltv .lsp-bubbles i{display:flex;align-items:center;justify-content:center;width:calc(var(--d)*92);height:calc(var(--d)*92);margin:0 auto 8px;border-radius:50%;background:var(--m-card)}
.ltv .lsp-bubbles b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:14px;line-height:1.25;font-weight:600}
.ltv .lsp-bubbles button:hover i,.ltv .lsp-tiles button:hover{background:var(--m-focus)}
.ltv .lsp-tiles{gap:12px}
.ltv .lsp-tiles button{flex:none;display:flex;align-items:center;gap:12px;width:calc(var(--d)*182);height:calc(var(--d)*70);padding:0 16px;border-radius:18px;background:var(--m-card)}
.ltv .lsp-tiles b{min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:15px;line-height:1.25;font-weight:600}
.ltv .lsp-nothing{display:flex;flex-direction:column;align-items:center;gap:8px;padding:70px 0;text-align:center}
.ltv .lsp-nothing>b{font-size:20px}.ltv .lsp-nothing .lsp-pill{margin-top:12px}

.ltv .lsp-dayline{display:flex;align-items:center;gap:14px;margin-bottom:12px}
.ltv .lsp-dayline>:first-child{flex:1;min-width:0}
.ltv .lsp-pills{gap:8px;margin:0 -5px}
.ltv .lsp-days .lsp-pill{min-height:38px;padding:0 15px;font-size:14px}
.ltv .lsp-region{flex:none;display:flex;align-items:center;gap:8px;font-size:13px;color:var(--m-dim)}
.ltv .lsp-region select{height:38px;padding:0 10px;border:0;border-radius:999px;background:var(--m-card);color:var(--text-color);font-size:14px;font-weight:600}
.ltv .lsp-region select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.ltv .lsp-cols{display:flex;align-items:flex-start;gap:calc(var(--d)*22)}
.ltv .lsp-cols>div{flex:1;min-width:0}
.ltv .lsp-side{display:none;position:-webkit-sticky;position:sticky;top:var(--ltv-top);flex:none;width:calc(var(--d)*340)}
.ltv .lsp-side h2{margin:14px 0 4px;font-size:20px;line-height:1.25;font-weight:700}
.ltv .lsp-side .lsp-spottable{width:auto;margin-top:16px}
@media (min-width:1080px){.ltv .lsp-side{display:block}.ltv .lsp-cols>div .lsp-strip{margin-right:0;padding-right:0}}
.ltv .lsp-leaguehead{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.ltv .lsp-leaguehead>div{flex:1;min-width:0;margin-left:6px}
.ltv .lsp-leaguehead h2{font-size:34px;line-height:1.1;font-weight:800;letter-spacing:-.8px}

.ltv .lsp-tableleagues{gap:6px;margin:0 -5px 18px}
.ltv .lsp-tableleagues button{flex:none;width:92px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:10px 6px;border-radius:16px;font-size:12px;line-height:1.25;font-weight:600;color:var(--soft);text-align:center}
.ltv .lsp-tableleagues button>span:last-child{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.ltv .lsp-tableleagues button:hover{background:var(--m-card)}
.ltv .lsp-tableleagues button[aria-pressed=true]{background:var(--m-focus);color:var(--text-color)}
.ltv .lsp-table table{width:100%;max-width:1100px;margin:12px 0 22px;border-collapse:separate;border-spacing:0 5px;table-layout:auto;font-size:15px}
.ltv .lsp-table caption{padding:6px 2px;text-align:left;font-size:17px;font-weight:700}
.ltv .lsp-table th{padding:2px 10px;font-size:12px;font-weight:700;color:var(--m-dim);text-align:right}
.ltv .lsp-table td{height:44px;padding:0 10px;background:var(--m-card);text-align:right;color:var(--soft);white-space:nowrap}
.ltv .lsp-table td.is-main{font-weight:800;color:var(--text-color)}
.ltv .lsp-table td:first-child{width:44px;border-radius:12px 0 0 12px;text-align:center}
.ltv .lsp-table td:last-child{border-radius:0 12px 12px 0}
.ltv .lsp-table th:nth-child(-n+2),.ltv .lsp-table td:nth-child(2){text-align:left}
.ltv .lsp-table td:nth-child(2){width:99%;max-width:0}
.ltv .lsp-table td>span{display:flex;align-items:center;gap:11px}
.ltv .lsp-table td b{min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:var(--text-color)}
.ltv .lsp-table tr.is-mine td{background:var(--m-focus)}
.ltv .lsp-leagues{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));grid-gap:10px}
.ltv section+.lsp-pill{margin-top:16px}
.ltv .lsp-leagues button,.ltv .lsp-teams button{display:flex;align-items:center;gap:13px;min-width:0;min-height:60px;padding:8px 14px;border-radius:16px;background:var(--m-card)}
.ltv .lsp-leagues button:hover,.ltv .lsp-teams button:hover{background:var(--m-focus)}
.ltv .lsp-leagues b,.ltv .lsp-teams b{flex:1;min-width:0;font-size:15px;line-height:1.25;font-weight:600}
.ltv .lsp-leagues .ltv-icon,.ltv .lsp-table .ltv-icon{color:var(--m-star)}

.ltv .lsp-follow{display:flex;align-items:flex-start;gap:26px;margin-top:16px}
.ltv .lsp-follow>:last-child{flex:1;min-width:0}
.ltv .lsp-followrail{flex:none;flex-direction:column;width:230px;gap:6px;margin:-5px}
.ltv .lsp-followrail button{flex:none;display:flex;align-items:center;gap:12px;height:48px;padding:0 14px;border-radius:14px;font-size:15px;font-weight:600;color:var(--soft)}
.ltv .lsp-followrail button:hover{background:var(--m-card)}
.ltv .lsp-followrail button[aria-pressed=true]{background:var(--m-focus);color:var(--text-color);box-shadow:inset 4px 0 var(--accent)}
.ltv .lsp-followrail small{margin-left:auto;font-size:13px;color:var(--m-dim)}
.ltv .lsp-followhead{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:14px 0}
.ltv .lsp-followhead h3{flex:1 0 auto;font-size:21px;font-weight:700}
.ltv .lsp-teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));grid-gap:10px}
.ltv .lsp-teams .ltv-icon{color:var(--m-dim)}
.ltv .lsp-teams button[aria-pressed=true]{background:var(--m-focus)}
.ltv .lsp-teams button[aria-pressed=true] .ltv-icon{color:var(--m-star)}
.ltv .lsp-following{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));grid-gap:10px}
.ltv .lsp-following>div{display:flex;align-items:center;gap:13px;min-height:64px;padding:8px 10px 8px 14px;border-radius:16px;background:var(--m-card)}
.ltv .lsp-following>div>span:nth-child(2){flex:1;min-width:0}
.ltv .lsp-following b,.ltv .lsp-following small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-following small{font-size:13px;color:var(--m-dim)}
.ltv .lsp-following .lsp-pill{min-height:36px;padding:0 13px;background:var(--m-focus);font-size:13px}

.ltv .lsp-networks{display:grid;grid-gap:8px;max-width:760px}
.ltv .lsp-networks details{border-radius:16px;background:var(--m-card)}
.ltv .lsp-networks summary{display:flex;align-items:center;gap:14px;min-height:60px;padding:8px 16px;border-radius:16px;cursor:pointer;list-style:none}
.ltv .lsp-networks summary::-webkit-details-marker{display:none}
.ltv .lsp-networks summary:hover{background:var(--m-focus)}
.ltv .lsp-networks summary b{flex:none;font-size:16px}
.ltv .lsp-networks summary small{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:right;font-size:13px;color:var(--m-dim)}
.ltv .lsp-networks .lsp-watch{padding:4px 12px 12px}

.ltv .lsp-veil{position:fixed;top:0;left:0;right:0;bottom:0;z-index:40;display:flex;justify-content:flex-end;background:rgba(0,0,0,.6)}
.ltv .lsp-veil.is-center{align-items:center;justify-content:center;padding:16px}
.ltv .lsp-sheet{width:100%;max-width:calc(var(--d)*730);min-width:0;height:100%;overflow-y:auto;overscroll-behavior:contain;padding:calc(env(safe-area-inset-top,0px) + 16px) 26px calc(env(safe-area-inset-bottom,0px) + 28px);border-radius:26px 0 0 26px;background:#1c1c1c;scrollbar-width:thin}
@media (min-width:701px){.ltv .lsp-sheet{animation:lsp-in .18s ease-out}}
@keyframes lsp-in{from{transform:translateX(40px);opacity:0}}
@media (prefers-reduced-motion:reduce){.ltv .lsp-sheet{animation:none}.ltv .lsp-frame{transition:none}}
.ltv .lsp-sheethead{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.ltv .lsp-sheethead .lsp-league{flex:1;justify-content:center;font-size:15px}
.ltv .lsp-sheet h2{margin:16px 0 3px;font-size:25px;line-height:1.2;font-weight:800;letter-spacing:-.4px}
.ltv .lsp-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 18px}
.ltv .lsp-sheet .lsp-pill{min-height:42px;background:var(--m-raised);font-size:14px}
.ltv .lsp-sheet .lsp-pill:hover{background:var(--m-focus)}
.ltv .lsp-actions .lsp-pill[aria-pressed=true]{background:var(--m-raised);color:var(--m-star)}
.ltv .lsp-sheettabs{display:flex;gap:4px;margin-bottom:14px;padding:4px;border-radius:999px;background:var(--m-raised);overflow-x:auto;scrollbar-width:none}
.ltv .lsp-sheettabs button{flex:1 0 auto;display:flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 13px;border-radius:999px;font-size:14px;font-weight:600;color:var(--soft)}
.ltv .lsp-sheettabs button:hover{color:var(--text-color)}
.ltv .lsp-sheettabs button[aria-selected=true]{background:var(--accent);color:var(--on-secondary)}
.ltv .lsp-sheet .lsp-table table{margin:0 0 14px;font-size:14px}
.ltv .lsp-changroup{display:flex;flex-direction:column;gap:7px;margin-bottom:14px}
.ltv .lsp-changroup h4{display:flex;align-items:center;gap:8px;margin:6px 2px 2px;font-size:13px;font-weight:700;color:var(--soft)}
.ltv .lsp-changroup h4 small{padding:1px 7px;border-radius:999px;background:var(--m-raised);font-size:11px}
.ltv .lsp-changroup>.ltv-chip{align-self:flex-start;margin:4px 0 0}
.ltv .lsp-chan{display:flex;align-items:center;gap:2px;padding-right:6px;border-radius:14px;background:var(--m-raised)}
.ltv .lsp-chan:hover,.ltv .lsp-chan.is-on{background:var(--m-focus)}
.ltv .lsp-chanbtn{flex:1;min-width:0;min-height:58px;display:flex;align-items:center;gap:12px;padding:8px 6px 8px 11px;border-radius:14px}
.ltv .lsp-play{flex:none;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:var(--accent);color:var(--on-secondary)}
.ltv .lsp-chantext{flex:1;min-width:0}
.ltv .lsp-chantext b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:15px;line-height:1.25;font-weight:600}
.ltv .lsp-chantext small{display:block;margin-top:2px;font-size:12px;color:var(--soft)}
.ltv .lsp-quality{flex:none;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,.12);font-size:11px;font-weight:800}
.ltv .lsp-chan .ltv-iconbtn{width:44px;height:44px;color:var(--soft)}
.ltv .lsp-previewbox{margin-bottom:12px;border-radius:16px;background:var(--m-raised);overflow:hidden}
.ltv .lsp-preview video{display:block;width:100%;aspect-ratio:16/9;background:#000}
.ltv .lsp-preview p{padding:10px 14px 0;color:var(--error-color)}
.ltv .lsp-previewbar{display:flex;align-items:center;gap:12px;padding:8px 14px}
.ltv .lsp-previewbar b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px}
.ltv .lsp-previewbar .ltv-chip{margin:0;background:rgba(255,255,255,.12)}
.ltv .lsp-empty{padding:16px;border-radius:14px;background:var(--m-raised);color:var(--soft);font-size:14px}
.ltv .lsp-fact{display:flex;justify-content:space-between;gap:16px;padding:11px 2px;font-size:15px}
.ltv .lsp-fact+.lsp-fact{border-top:1px solid rgba(255,255,255,.08)}
.ltv .lsp-fact span{flex:none;color:var(--m-dim)}
.ltv .lsp-fact b{min-width:0;text-align:right;font-weight:600;overflow-wrap:anywhere}
.ltv .lsp-tabpanel>.lsp-over:first-child{margin-top:4px}
.ltv .lsp-forms{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));grid-gap:12px}
.ltv .lsp-form{padding:12px 14px;border-radius:14px;background:var(--m-raised)}
.ltv .lsp-form p{display:flex;align-items:center;gap:9px;min-height:32px;font-size:14px}
.ltv .lsp-form p>span:nth-child(2){flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--soft)}
.ltv .lsp-wl{flex:none;width:24px;height:24px;display:flex;align-items:center;justify-content:center;border-radius:7px;background:#5a5f6e;font-size:12px;font-weight:800}
.ltv .lsp-wl.is-W{background:#2e9e5b}.ltv .lsp-wl.is-L{background:#c0392b}
.ltv .lsp-line{padding:10px 12px;border-radius:14px;background:var(--m-raised);overflow-x:auto}
.ltv .lsp-line table{width:100%;border-collapse:collapse;font-size:15px}
.ltv .lsp-line th,.ltv .lsp-line td{padding:7px 8px;text-align:center}
.ltv .lsp-line thead th{font-size:12px;color:var(--m-dim)}
.ltv .lsp-line tbody th{text-align:left;font-weight:800}

.ltv .lsp-dialog{width:100%;max-width:calc(var(--d)*960);max-height:100%;overflow-y:auto;padding:22px 26px 26px;border-radius:26px;background:#1c1c1c}
.ltv .lsp-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.ltv .lsp-dialog h2{font-size:25px;line-height:1.2;font-weight:800;letter-spacing:-.4px}
.ltv .lsp-samples{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;grid-gap:18px;margin:20px 0}
.ltv .lsp-samples button{border-radius:18px}
.ltv .lsp-samples button>b{display:flex;align-items:center;justify-content:center;gap:6px;height:36px;font-size:16px;font-weight:600}
.ltv .lsp-samples button:focus-visible{box-shadow:none}
.ltv .lsp-samples button:hover .lsp-frame,.ltv .lsp-samples button:focus-visible .lsp-frame{box-shadow:0 0 0 2px #1c1c1c,0 0 0 5px var(--accent)}
.ltv .lsp-samples .lsp-face.is-stacked{padding-top:calc(var(--f)*5)}
.ltv .lsp-dialog .lsp-ends{margin-bottom:16px}
@media (max-width:1000px){.ltv .lsp-samples{grid-template-columns:repeat(2,auto);justify-content:space-evenly}}

@media (max-width:700px){
.ltv .lsp-main{order:2;flex:1 0 100%;gap:6px}
.ltv .lsp-main .lsp-pill{flex:1 1 auto;min-height:42px;padding:0 8px;font-size:14px;gap:6px}
.ltv .lsp-tools{order:1;flex:1 0 100%;justify-content:flex-end;gap:6px}
.ltv .lsp-tools .ltv-clock{order:-1;margin:0 auto 0 2px}
.ltv .lsp-tools .lsp-round span,.ltv .lsp-sports .lsp-round:focus-visible:not([aria-pressed=true]) span{display:none}
.ltv .lsp-tools .lsp-round{padding:0}
.ltv .lsp-sports{margin:0 var(--edge);padding-left:var(--ltv-gutter);flex-basis:calc(100% + var(--ltv-gutter)*2)}
.ltv .lsp-bar{margin-bottom:12px}
.ltv .lsp-row h3{font-size:19px}
.ltv .lsp-ends{--f:calc(var(--d)*.82)}
.ltv .lsp-ends.is-big{--f:calc(var(--d)*.8)}
.ltv .lsp-between{padding:10px 4px}
.ltv .lsp-spot .lsp-between{gap:4px}
.ltv .lsp-spot h2{font-size:16px;white-space:normal}
.ltv .lsp-bigscore{gap:8px}
.ltv .lsp-plates{flex-direction:column;align-items:center;padding-top:12px}
.ltv .lsp-dayline{flex-wrap:wrap;gap:8px}
.ltv .lsp-dayline>.lsp-rail{flex:1 0 100%;margin:0 var(--edge);padding:5px var(--ltv-gutter);flex-basis:calc(100% + var(--ltv-gutter)*2)}
.ltv .lsp-region select{font-size:16px}
.ltv .lsp-leaguehead{flex-wrap:wrap}
.ltv .lsp-leaguehead>div{flex:1 0 60%}
.ltv .lsp-leaguehead h2{font-size:27px}
.ltv .lsp-table .is-minor{display:none}
.ltv .lsp-table th,.ltv .lsp-table td{padding-left:7px;padding-right:7px}
.ltv .lsp-table td>span{gap:8px}
.ltv .lsp-follow{flex-direction:column;gap:12px}
.ltv .lsp-follow>:last-child{width:100%}
.ltv .lsp-followrail{flex-direction:row;width:auto;max-width:none;align-self:stretch;margin:0 var(--edge);padding:5px var(--ltv-gutter)}
.ltv .lsp-followrail button{height:44px;background:var(--m-card)}
.ltv .lsp-followrail button[aria-pressed=true]{background:var(--accent);color:var(--on-secondary);box-shadow:none}
.ltv .lsp-followrail button[aria-pressed=true] small{color:inherit}
.ltv .lsp-teams,.ltv .lsp-leagues,.ltv .lsp-following{grid-template-columns:minmax(0,1fr)}
.ltv .lsp-sheet{max-width:none;padding-left:16px;padding-right:16px;border-radius:0}
.ltv .lsp-sheet h2,.ltv .lsp-dialog h2{font-size:21px}
.ltv .lsp-sheettabs button{padding:0 11px}
.ltv .lsp-dialog{padding:16px 16px 20px}
.ltv .lsp-samples{grid-gap:10px;margin:14px 0}
.ltv .lsp-samples .lsp-face{--f:calc((100vw - 78px)/400)}
}`;
