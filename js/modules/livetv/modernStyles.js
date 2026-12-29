// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The Modern Guide and Channels pages: sizes follow the desktop app's 1280-wide design. No nested
// gradients or colour functions beyond what the older TV browsers support.
export const modernStyles = `
.ltv .mtv{--m-card:var(--card-bg);--m-raised:#2d2d2d;--m-focus:#444;--m-dim:#929292;--m-live:#ff5a5f;--m-star:#f5b041;--m-row:64px;--m-name:clamp(190px,24vw,330px);display:flex;flex-direction:column;height:calc(100vh - var(--ltv-top) - 14px);min-height:460px;margin-bottom:calc(14px - var(--ltv-bottom))}
@supports (height:100dvh){.ltv .mtv{height:calc(100dvh - var(--ltv-top) - 14px)}}
.ltv .mtv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.ltv .mtv b{font-weight:600}
.ltv .mtv .ltv-logo{background:none;padding:0}
.ltv .is-star{color:var(--m-star)}
.ltv .mtv-top{flex:none;display:flex;align-items:center;min-height:50px}
.ltv .mtv-top>*+*{margin-left:10px}
.ltv .mtv-top>.mtv-sr+*{margin-left:0!important}
.ltv .mtv-tab,.ltv .mtv-pill,.ltv .mtv-round{flex:none;display:flex;align-items:center;justify-content:center;height:44px;border-radius:22px;background:var(--m-card);font-size:16px;font-weight:600;white-space:nowrap}
.ltv .mtv-tab{padding:0 16px}
.ltv .mtv-tab span{margin-left:8px}
.ltv .mtv-tab[aria-current],.ltv .mtv-pill.is-on{background:var(--secondary-color);color:var(--on-secondary)}
.ltv .mtv-round{width:44px}
.ltv .mtv-wide{width:40px;height:40px;border-radius:14px;color:var(--m-dim)}
.ltv .mtv-tab:not([aria-current]):hover,.ltv .mtv-pill:not(.is-on):hover,.ltv .mtv-round:hover,.ltv .mtv-round[aria-pressed=true]{background:var(--m-focus);color:var(--text-color)}
.ltv .mtv-pill{padding:0 16px;font-size:15px}
.ltv .mtv-pill svg+span{margin-left:8px}
.ltv .mtv-playlist{position:relative;min-width:0;max-width:240px}
.ltv .mtv-playlist span{min-width:0;overflow:hidden;text-overflow:ellipsis;margin-right:6px}
.ltv .mtv-playlist select{position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer}
.ltv .mtv-playlist:focus-within{box-shadow:0 0 0 2px var(--focus-color)}
.ltv .mtv-clock{padding-left:8px;color:var(--m-dim);font-size:15px;font-weight:600;white-space:nowrap}
.ltv .mtv-controls{flex:1;min-width:0;display:flex;justify-content:flex-end}
.ltv .mtv-controls>*+*{margin-left:6px}
.ltv .mtv-tag{flex:none;display:inline-block;padding:2px 7px;border-radius:5px;background:var(--m-raised);color:var(--text-color);font-size:11px;font-weight:700;line-height:1.3;letter-spacing:.2px}
.ltv .mtv-tag-live{background:rgba(255,90,95,.18);color:var(--m-live)}
.ltv .mtv-tag-new{background:rgba(255,255,255,.16)}
.ltv .mtv-card{border-radius:26px;background:var(--m-card)}
.ltv .mtv-more{margin:12px auto}

.ltv .mtv-groups{display:flex;flex-direction:column;min-width:0;min-height:0}
.ltv .mtv-grouphead{flex:none;display:flex;padding-bottom:6px}
.ltv .mtv-grouphead .mtv-round{margin-left:6px;background:var(--m-card)}
.ltv .mtv-search{flex:1;min-width:0;display:flex;align-items:center;height:40px;padding:0 14px;border-radius:14px;background:var(--m-card);color:var(--m-dim)}
.ltv .mtv-search:focus-within{box-shadow:0 0 0 2px var(--focus-color)}
.ltv .mtv-search input{flex:1;min-width:0;height:100%;margin:0 0 0 10px;padding:0;border:0;outline:0;background:none;color:var(--text-color);font-size:16px;-webkit-appearance:none;appearance:none}
.ltv .mtv-search input::placeholder{color:var(--m-dim)}
.ltv .mtv-grouplist{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding-bottom:30px}
.ltv .mtv-grouplist{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 44px),transparent)}
.ltv .mtv-list:after{content:"";position:sticky;display:block;bottom:-30px;height:60px;margin-top:-60px;pointer-events:none;background:linear-gradient(to bottom,rgba(34,34,34,0),var(--m-card))}
.ltv .mtv-grouplist::-webkit-scrollbar,.ltv .mtv-tracks::-webkit-scrollbar{display:none}
.ltv .mtv-group{position:relative;display:flex;align-items:center;width:100%;height:48px;margin-bottom:5px;padding:0 14px;border-radius:14px;color:var(--m-dim);font-size:16px}
.ltv .mtv-group b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .mtv-group small{margin-left:10px;font-size:15px;font-weight:600;color:var(--m-dim)}
.ltv .mtv-gicon{flex:none;display:flex;width:24px;margin-right:13px;justify-content:center}
.ltv .mtv-gicon.is-star{color:var(--m-star)}
.ltv .mtv-group:hover{background:var(--m-focus);color:var(--text-color)}
.ltv .mtv-group[aria-current=true]{background:rgba(255,255,255,.14);color:var(--text-color)}
.ltv .mtv-group[aria-current=true]:before,.ltv .mtv-chan.is-picked:before,.ltv .mtv-name[aria-current=true]:before,.ltv .mtv-cell.is-picked:before{content:"";position:absolute;left:0;top:22%;height:56%;width:4px;border-radius:2px;background:var(--secondary-color)}

.ltv .mtv-cols{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,260fr) minmax(0,458fr) minmax(0,387fr);grid-template-rows:minmax(0,1fr);grid-gap:17px;margin-top:20px}
.ltv .mtv-cols>.mtv-groups{padding:8px 8px 0;overflow:hidden}
.ltv .mtv-cols .mtv-search{background:var(--m-raised)}
.ltv .mtv-list{min-width:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px 30px;scrollbar-width:thin;scrollbar-color:var(--m-focus) transparent}
.ltv .mtv-list>.ltv-status,.ltv .mtv-list>.ltv-error{padding:8px 14px}
.ltv .mtv-chan{position:relative;display:flex;align-items:center;min-height:56px;margin-bottom:3px;border-radius:14px}
.ltv .mtv-chan.is-picked,.ltv .mtv-chan:hover{background:var(--m-focus)}
.ltv .mtv-chanbtn{flex:1;min-width:0;align-self:stretch;display:flex;align-items:center;padding:5px 8px 5px 14px;border-radius:14px}
.ltv .mtv-num{flex:none;width:52px;color:var(--m-dim);font-size:16px;font-weight:500}
.ltv .mtv-chan .ltv-logo{width:46px;height:42px;margin-right:15px}
.ltv .mtv-chantext{flex:1;min-width:0;display:flex;flex-direction:column}
.ltv .mtv-chantext>*{display:flex;align-items:center;min-width:0}
.ltv .mtv-chantext b,.ltv .mtv-chantext small>span:first-child{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .mtv-chantext b{font-size:17px}
.ltv .mtv-chantext small{font-size:15px;color:var(--m-dim)}
.ltv .mtv-chantext svg{margin-left:6px;color:var(--m-dim)}
.ltv .mtv-chantext .mtv-tag{margin-left:8px;padding:0 6px}
.ltv .is-picked .mtv-chantext small{color:var(--text-secondary)}
.ltv .mtv-star,.ltv .mtv-chanmore{flex:none;width:36px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:12px;color:var(--m-dim)}
.ltv .mtv-star{margin-right:6px;opacity:0}
.ltv .mtv-chanmore{display:none}
.ltv .mtv-star[aria-pressed=true]{color:var(--m-star)}
.ltv .mtv-star[aria-pressed=true],.ltv .mtv-chan:hover .mtv-star,.ltv .mtv-chan:focus-within .mtv-star{opacity:1}
.ltv .mtv-info{display:flex;flex-direction:column;min-width:0;padding:12px;overflow:hidden}
.ltv .mtv-art{flex:none;display:flex;align-items:center;justify-content:center;border-radius:14px;background:var(--m-raised);overflow:hidden}
.ltv .mtv-info .mtv-art{height:0;padding-bottom:56.25%;position:relative}
.ltv .mtv-info .mtv-art .ltv-logo{position:absolute;top:28%;left:25%;width:50%;height:44%}
.ltv .mtv-info .mtv-art .ltv-logo b{font-size:34px}
.ltv .mtv-shows{flex:1;min-height:0;overflow:hidden;padding:16px 6px 0}
.ltv .mtv-shows b{display:block;font-size:17px;line-height:1.3}
.ltv .mtv-shows small{display:block;margin-top:2px;color:var(--m-dim);font-size:14px}
.ltv .mtv-shows .ltv-bar{margin:10px 0 6px;height:4px}
.ltv .mtv-shows p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;margin-top:8px;color:var(--text-secondary);font-size:14px}
.ltv .mtv-show{display:flex}
.ltv .mtv-show>div:first-child{flex:none;width:84px}
.ltv .mtv-show>div:last-child{flex:1;min-width:0}
.ltv .mtv-show time{display:block;margin-bottom:6px;font-size:15px;font-weight:600}
.ltv .mtv-show.is-next{margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08);color:var(--m-dim)}
.ltv .mtv-show.is-next .mtv-tag{color:var(--m-dim)}
.ltv .mtv-info footer{flex:none;display:flex;align-items:center;justify-content:space-between;padding:12px 4px 2px}
.ltv .mtv-info footer small{color:var(--m-dim);font-size:14px}
.ltv .mtv-info footer .mtv-pill{height:42px;margin-left:10px;background:var(--m-raised)}
.ltv .mtv-info footer .mtv-pill:first-child{margin-left:0}

.ltv .mtv-details{flex:none;display:flex;height:156px;margin:8px 0 6px}
.ltv .mtv-details .mtv-art{width:104px;margin-right:20px}
.ltv .mtv-details .mtv-art .ltv-logo{width:78px;height:64px}
.ltv .mtv-detailtext{flex:1;min-width:0;max-width:980px;overflow:hidden}
.ltv .mtv-over{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13px;font-weight:600;text-transform:uppercase;color:var(--text-secondary)}
.ltv .mtv-titleline{display:flex;align-items:center;margin-top:3px}
.ltv .mtv-titleline h2{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding-right:6px;font-size:26px;line-height:1.25;font-weight:700}
.ltv .mtv-titleline .mtv-tag{margin-left:6px}
.ltv .mtv-when{margin-top:3px!important;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:15px;font-weight:500;color:rgba(255,255,255,.82)}
.ltv .mtv-details .ltv-bar{width:300px;max-width:100%;height:4px;margin:8px 0 2px}
.ltv .mtv-desc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;margin-top:5px!important;font-size:14px;line-height:1.3;color:var(--text-secondary)}
.ltv .mtv-main{flex:1;min-height:0;display:grid;grid-template-columns:clamp(210px,21vw,300px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);grid-gap:10px}
.ltv .mtv-main.is-alone{grid-template-columns:minmax(0,1fr)}
.ltv .mtv-main .mtv-group{height:calc(var(--m-row) - 8px);margin:4px 0 8px;background:var(--m-card)}
.ltv .mtv-main .mtv-group:hover{background:var(--m-focus)}
.ltv .mtv-main .mtv-group[aria-current=true]{background:#3a3a3a}
.ltv .mtv-grid{display:flex;flex-direction:column;min-width:0;min-height:0}
.ltv .mtv-ruler{flex:none;display:flex;height:46px;align-items:flex-end;padding-bottom:6px}
.ltv .mtv-day{flex:none;display:flex;align-items:center;width:var(--m-name);height:40px;font-size:15px}
.ltv .mtv-day b{padding-left:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .mtv-times{position:relative;flex:1;min-width:0;height:28px;overflow:hidden}
.ltv .mtv-times>div{position:absolute;top:0;left:0;height:28px;will-change:transform}
.ltv .mtv-times span{position:absolute;top:2px;color:var(--m-dim);font-size:15px;font-weight:600;white-space:nowrap}
.ltv .mtv-times span.is-midnight{padding:1px 6px;border:1px solid var(--secondary-color);border-radius:8px;background:var(--m-focus);color:var(--text-color);font-size:13px}
.ltv .mtv-times span.is-now{padding:0 10px;border-radius:8px;background:#e0444a;color:#fff;line-height:24px}
.ltv .mtv-body{flex:1;min-height:0;display:flex;align-items:flex-start;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 44px),transparent)}
.ltv .mtv-body::-webkit-scrollbar{display:none}
.ltv .mtv-names{flex:none;width:var(--m-name);padding:0 12px 40px 0}
.ltv .mtv-name{position:relative;display:flex;align-items:center;width:100%;height:calc(var(--m-row) - 8px);margin:4px 0 8px;padding:0 10px 0 8px;border-radius:14px;color:rgba(255,255,255,.86)}
.ltv .mtv-name[aria-current=true]{background:var(--m-card);color:#fff}
.ltv .mtv-name:hover{background:var(--m-focus)}
.ltv .mtv-name .ltv-logo{width:60px;height:44px;margin-right:13px}
.ltv .mtv-nametext{flex:1;min-width:0}
.ltv .mtv-nametext b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:15px;line-height:1.2}
.ltv .mtv-nametext small{display:block;color:var(--m-dim);font-size:13px;line-height:1.2}
.ltv .mtv-name>span:not(.ltv-logo):not(.mtv-nametext){flex:none;margin-left:6px}
.ltv .mtv-name>span:not(.ltv-logo):not(.mtv-nametext):not(.is-star){color:var(--m-dim)}
.ltv .mtv-tracks{flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 48px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 48px),transparent)}
.ltv .mtv-tracks>div{position:relative;padding-bottom:40px}
.ltv .mtv-row{position:relative;height:var(--m-row)}
.ltv .mtv-cell{position:absolute;top:4px;bottom:4px;display:flex;align-items:center;margin-left:3px;padding:0 16px;border-radius:14px;background:var(--m-card);overflow:hidden}
.ltv .mtv .mtv-cell{padding:0 16px}
.ltv .mtv .mtv-cell.is-slim{padding:0 8px}
.ltv .mtv-celltext{flex:1;min-width:0}
.ltv .mtv-celltext>span{display:flex;align-items:center;min-width:0}
.ltv .mtv-celltext b{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:17px}
.ltv .mtv-celltext svg{margin-right:6px;color:var(--m-dim)}
.ltv .mtv-celltext .mtv-tag{margin-left:8px;padding:1px 6px}
.ltv .mtv-celltext.is-tight .mtv-tag{display:none}
.ltv .mtv-celltext small{color:var(--m-dim);font-size:15px;white-space:nowrap}
.ltv .mtv-cell.is-gap{opacity:.55}
.ltv .mtv-cell.is-past b,.ltv .mtv-cell.is-empty b{color:var(--m-dim)}
.ltv .mtv-cell.is-live{background:#353535}
.ltv button.mtv-cell:hover,.ltv button.mtv-cell:focus,.ltv .mtv-cell.is-picked{background:#4c4c4c}
.ltv button.mtv-cell:hover b,.ltv .mtv-cell.is-picked b{color:var(--text-color)}
.ltv .mtv button.mtv-cell:focus-visible{box-shadow:inset 0 0 0 2px var(--focus-color)}
.ltv .mtv-cellbar{position:absolute;left:0;right:0;bottom:0;height:3px}
.ltv .mtv-cellbar i{display:block;height:100%;background:var(--secondary-color);opacity:.85}
.ltv .mtv-nowline{position:absolute;top:0;bottom:0;width:2px;background:var(--m-live);pointer-events:none}

.ltv .mtv-veil{position:fixed;z-index:1000;top:0;right:0;bottom:0;left:0;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.6)}
.ltv .mtv-dialog{display:flex;flex-direction:column;width:100%;max-width:480px;max-height:min(680px,100%);border-radius:26px;background:#1d1d1d;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden}
.ltv .mtv-dialog header{flex:none;display:flex;align-items:flex-start;justify-content:space-between;padding:20px 20px 10px 24px}
.ltv .mtv-dialog header>div{min-width:0;padding-right:12px}
.ltv .mtv-dialog h2{font-size:21px;line-height:1.25;font-weight:700}
.ltv .mtv-dialog p{margin-top:4px;color:var(--text-secondary);font-size:15px}
.ltv .mtv-dialog .mtv-round{width:40px;height:40px;background:var(--m-raised,#2d2d2d)}
.ltv .mtv-dialogbody{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 12px 16px}
.ltv .mtv-dialogbody p{padding:4px 12px}
.ltv .mtv-item{display:flex;align-items:center;width:100%;min-height:52px;padding:8px 14px;border-radius:14px;font-size:16px}
.ltv .mtv-item svg{margin-right:14px;color:var(--text-secondary)}
.ltv .mtv-item span{min-width:0}
.ltv .mtv-item small{display:block;color:var(--text-secondary);font-size:13px}
.ltv .mtv-item:hover,.ltv .mtv-item:focus-visible,.ltv .mtv-item[aria-current=true]{background:#363636}
.ltv .mtv-actions{flex:none;display:flex;flex-wrap:wrap;padding:2px 19px 18px}
.ltv .mtv-actions .mtv-pill{margin:10px 5px 0}
.ltv .mtv-actions .mtv-pill+.mtv-pill{background:#2d2d2d}

@media (max-width:1240px){.ltv .mtv-clock span{display:none}}
@media (max-width:1100px){.ltv .mtv-cols{grid-template-columns:minmax(0,260fr) minmax(0,520fr)}.ltv .mtv-info{display:none}.ltv .mtv-chanmore{display:flex;margin-right:4px}.ltv .mtv-star{margin-right:0}.ltv .mtv-guide .mtv-clock{display:none}}
@media (min-width:901px) and (max-height:760px){.ltv .mtv-details{height:104px}.ltv .mtv-details .mtv-art{width:70px;margin-right:14px}.ltv .mtv-details .mtv-art .ltv-logo{width:56px;height:44px}.ltv .mtv-titleline h2{font-size:21px}.ltv .mtv-desc{-webkit-line-clamp:1}}
@media (max-width:900px){
.ltv .mtv{--m-row:60px;--m-name:clamp(118px,32vw,220px)}
.ltv .mtv-guide,.ltv .mtv-channels{height:calc(100vh - var(--ltv-top) - var(--ltv-bottom));margin-bottom:0}
@supports (height:100dvh){.ltv .mtv-guide,.ltv .mtv-channels{height:calc(100dvh - var(--ltv-top) - var(--ltv-bottom))}}
.ltv .mtv-top{flex-wrap:wrap}
.ltv .mtv-top>*+*{margin-left:8px}
.ltv .mtv-clock{display:none}
.ltv .mtv-top>.mtv-tab+.mtv-round{margin-left:auto}
.ltv .mtv-controls{flex:1 0 100%;margin:8px 0 0!important;justify-content:flex-start}
.ltv .mtv-controls:empty{display:none}
.ltv .mtv-controls .mtv-round{width:40px;height:40px}
.ltv .mtv-controls .mtv-pill{height:40px;flex:0 1 auto}
.ltv .mtv-guide .mtv-controls>.mtv-round:first-child,.ltv .mtv-guide .mtv-playlist{margin-right:auto}
.ltv .mtv-details{height:auto;min-height:74px;margin:10px 0 6px}
.ltv .mtv-details .mtv-art{width:74px;height:74px;margin-right:12px}
.ltv .mtv-details .mtv-art .ltv-logo{width:56px;height:46px}
.ltv .mtv-titleline h2{font-size:18px}
.ltv .mtv-over{font-size:11px}
.ltv .mtv-when{font-size:13px}
.ltv .mtv-details .ltv-bar{margin:5px 0 0}
.ltv .mtv-desc{display:none}
.ltv .mtv-main,.ltv .mtv-main.is-alone,.ltv .mtv-cols{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-gap:8px}
.ltv .mtv-cols{margin-top:10px}
.ltv .mtv-main .mtv-groups+.mtv-grid{grid-row:2}
.ltv .mtv-cols>.mtv-groups{padding:0;background:none;border-radius:0}
.ltv .mtv-grouphead{display:none}
.ltv .is-searching .mtv-grouphead{display:flex}
.ltv .mtv-grouphead .mtv-round{display:none}
.ltv .mtv-cols .mtv-search{background:var(--m-card)}
.ltv .mtv-grouplist{-webkit-mask-image:none;mask-image:none;flex:none;display:flex;overflow-x:auto;overflow-y:hidden;padding:2px 0}
.ltv .mtv-group,.ltv .mtv-main .mtv-group{flex:none;width:auto;max-width:240px;height:38px;margin:0 6px 0 0;padding:0 14px;border-radius:19px;background:var(--m-card);font-size:14px}
.ltv .mtv-group[aria-current=true],.ltv .mtv-main .mtv-group[aria-current=true]{background:var(--secondary-color);color:var(--on-secondary)}
.ltv .mtv-group[aria-current=true]:before{display:none}
.ltv .mtv-group small{display:none}
.ltv .mtv-gicon{width:18px;margin-right:8px}
.ltv .mtv-gicon svg{width:17px;height:17px}
.ltv .mtv-list{border-radius:20px;padding:4px 4px 20px}
.ltv .mtv-chan{min-height:60px}
.ltv .mtv-chan.is-picked{background:none}
.ltv .mtv-chan.is-picked:before{display:none}
.ltv .mtv-chanbtn{padding:6px 4px 6px 10px}
.ltv .mtv-num{display:none}
.ltv .mtv-chan .ltv-logo{margin-right:12px}
.ltv .mtv-chantext b{font-size:16px}
.ltv .mtv-chantext small{font-size:14px}
.ltv .mtv-star{opacity:1}
.ltv .mtv-ruler{height:36px}
.ltv .mtv-day{height:30px}
.ltv .mtv-day b{padding-left:4px}
.ltv .mtv-names{padding-right:6px}
.ltv .mtv-name{padding:0 6px}
.ltv .mtv-name .ltv-logo{width:32px;height:32px;margin-right:8px}
.ltv .mtv-nametext b{font-size:12.5px;-webkit-line-clamp:3}
.ltv .mtv-nametext small,.ltv .mtv-name>span:not(.ltv-logo):not(.mtv-nametext){display:none}
.ltv .mtv .mtv-cell{padding:0 12px}
.ltv .mtv-celltext b{font-size:15px}
.ltv .mtv-tracks{-webkit-mask-image:none;mask-image:none}
.ltv .mtv-veil{align-items:flex-end;padding:0}
.ltv .mtv-dialog{max-width:none;max-height:82%;border-radius:26px 26px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}
}
@media (min-width:600px) and (max-width:900px){.ltv .mtv-top{flex-wrap:nowrap}.ltv .mtv-top>.mtv-tab+.mtv-round{margin-left:8px}.ltv .mtv-controls{flex:1 1 0;margin:0 0 0 8px!important;justify-content:flex-end}.ltv .mtv-controls>.mtv-round:first-child,.ltv .mtv-guide .mtv-playlist{margin-right:0!important}}
@media (max-width:900px) and (max-height:500px){.ltv .mtv{min-height:350px}.ltv .mtv-details{display:none}}
@media (max-width:420px){.ltv .mtv-tab{padding:0 13px;font-size:15px}.ltv .mtv-tab span{margin-left:6px}}
`;
