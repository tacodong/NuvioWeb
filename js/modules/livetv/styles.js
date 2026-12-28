// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Scoped under .ltv; spacing, radii and type follow the desktop app's tokens on the host theme's colours.
export const styles = `
#liveTv,#sports{padding:0;background-color:var(--bg-color)}
.ltv{--ltv-chw:230px;--ltv-top:24px;--ltv-bottom:32px;--ltv-gutter:var(--browser-page-gutter,var(--tv-safe-gutter));position:relative;box-sizing:border-box;min-height:100vh;padding:var(--ltv-top) var(--ltv-gutter) var(--ltv-bottom);color:var(--text-color);font:15px/1.35 var(--app-font-family);letter-spacing:normal;text-align:left;-webkit-font-smoothing:antialiased}
.ltv.has-nav{--ltv-top:calc(var(--browser-floating-nav-top,20px) + var(--browser-floating-nav-height,52px) + 12px)}
html[data-nav-placement=bottom] .ltv.has-nav{--ltv-top:calc(env(safe-area-inset-top,0px) + 16px);--ltv-bottom:calc(env(safe-area-inset-bottom,0px) + 96px)}
.ltv *{box-sizing:border-box}
.ltv button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}
.ltv button:disabled{cursor:wait;opacity:.6}
.ltv button:focus-visible,.ltv summary:focus-visible,.ltv a:focus-visible{box-shadow:0 0 0 2px var(--bg-color),0 0 0 4px var(--focus-color)}
.ltv input,.ltv select,.ltv textarea{font:inherit;letter-spacing:normal}
.ltv h1,.ltv h2,.ltv h3,.ltv p{margin:0}
.ltv .ltv-icon{display:block;flex:none}
.ltv .ltv-spacer{flex:1}
.ltv .ltv-head{display:flex;align-items:center;gap:14px;min-height:52px}
.ltv .ltv-head>*+*{margin-left:0}
.ltv .ltv-title{font-size:38px;line-height:1.1;font-weight:800;letter-spacing:-1.2px}
.ltv .ltv-iconbtn{flex:none;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--text-color)}
.ltv .ltv-iconbtn:hover,.ltv .ltv-iconbtn[aria-pressed=true]{background:var(--bg-elevated)}
.ltv .ltv-clock{font-size:14px;font-weight:700;white-space:nowrap}
.ltv .ltv-tools{display:flex;gap:6px;margin:6px 0 4px;overflow-x:auto}
.ltv .ltv-tool{flex:none;min-width:76px;min-height:52px;padding:4px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:12px;font-size:11px;font-weight:500;color:var(--text-secondary)}
.ltv .ltv-tool .ltv-icon{color:var(--text-color)}
.ltv .ltv-tool:hover,.ltv .ltv-tool[aria-pressed=true]{background:var(--bg-elevated)}
.ltv .ltv-search{display:flex;align-items:center;gap:10px;max-width:420px;height:40px;margin:8px 0 0;padding:0 14px;border-radius:12px;background:var(--bg-elevated);color:var(--text-secondary)}
.ltv .ltv-search input,.ltv .lsp-search input{flex:1;min-width:0;height:100%;border:0;background:none;color:var(--text-color);font:inherit;outline:none}
.ltv .ltv-search:focus-within,.ltv .lsp-search:focus-within,.ltv .ltv-pill:focus-within{box-shadow:0 0 0 2px var(--focus-color)}
.ltv .ltv-pill{position:relative;display:flex;align-items:center;gap:10px;width:300px;max-width:100%;height:36px;margin:10px 0 14px;padding:0 12px;border-radius:12px;background:var(--bg-elevated);color:var(--text-secondary)}
.ltv .ltv-pill b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;font-weight:600;color:var(--text-color)}
.ltv .ltv-pill small{font-size:11px;font-weight:600;color:var(--text-tertiary);white-space:nowrap}
.ltv .ltv-pill select{position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;cursor:pointer}
.ltv .ltv-body{display:grid;grid-template-columns:clamp(170px,20vw,280px) minmax(0,1fr);grid-gap:16px;align-items:start}
.ltv .ltv-rail{position:sticky;z-index:1;top:var(--ltv-top);display:flex;flex-direction:column;gap:4px;max-height:calc(100vh - var(--ltv-top) - var(--ltv-bottom));overscroll-behavior:contain;overflow-y:auto;padding:6px;border-radius:16px;background:var(--bg-elevated);scrollbar-width:thin}
.ltv .ltv-group{flex:none;display:flex;align-items:center;gap:10px;min-width:0;width:100%;padding:6px 8px;border-radius:12px}
.ltv .ltv-group:hover{background:rgba(255,255,255,.05)}
.ltv .ltv-group[aria-current=true]{background:var(--focus-bg)}
.ltv .ltv-gicon{position:relative;flex:none;width:30px;height:30px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--secondary-color)}
.ltv .ltv-gicon:before{content:"";position:absolute;top:0;left:0;right:0;bottom:0;border-radius:inherit;background:var(--secondary-color);opacity:.16}
.ltv .ltv-gtext{min-width:0;display:flex;flex-direction:column}
.ltv .ltv-gtext b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;font-weight:600}
.ltv .ltv-gtext small{font-size:11px;font-weight:600;color:var(--text-tertiary)}
.ltv .ltv-rail-compact .ltv-group{padding:6px}
.ltv .ltv-rail-compact .ltv-gicon{width:24px;height:24px;border-radius:8px}
.ltv .ltv-rail-compact .ltv-gtext b{font-size:13px}
.ltv .ltv-pane{min-width:0;max-width:960px}
.ltv .ltv-pane h2{margin:2px 0 8px;font-size:18px;font-weight:700;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .ltv-rows{display:flex;flex-direction:column;gap:6px}
.ltv .ltv-rows>*+*{margin-top:0}
.ltv .ltv-row{display:flex;align-items:center;border-radius:16px;background:var(--bg-elevated)}
.ltv .ltv-row:hover,.ltv .ltv-row:focus-within{background:var(--card-bg)}
.ltv .ltv-rowbtn{flex:1;min-width:0;min-height:72px;display:flex;align-items:center;gap:12px;padding:6px 10px;border-radius:16px}
.ltv .ltv-logo{flex:none;width:64px;height:44px;padding:4px;border-radius:8px;background:var(--card-bg);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ltv .ltv-logo img{max-width:100%;max-height:100%;object-fit:contain}
.ltv .ltv-logo b{font-size:13px;font-weight:700;color:var(--text-secondary)}
.ltv .ltv-logo-tall{width:86px;height:106px;padding:10px;border-radius:12px;background:#000}
.ltv .ltv-rowmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ltv .ltv-line{display:flex;align-items:baseline;gap:6px;min-width:0}
.ltv .ltv-num{flex:none;font-size:12px;font-weight:500;color:var(--text-tertiary)}
.ltv .ltv-name{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:16px;font-weight:500}
.ltv .ltv-now,.ltv .ltv-next{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .ltv-now{font-size:14px;color:var(--text-secondary)}
.ltv .ltv-next{font-size:12px;color:var(--text-tertiary)}
.ltv .ltv-bar{display:block;height:3px;margin:3px 0 2px;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden}
.ltv .ltv-bar i{display:block;height:100%;border-radius:2px;background:var(--secondary-color)}
.ltv .ltv-star{flex:none;width:40px;height:40px;margin-right:8px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--text-tertiary)}
.ltv .ltv-star[aria-pressed=true]{color:var(--secondary-color)}
.ltv .ltv-star:hover{background:rgba(255,255,255,.08)}
.ltv .ltv-more,.ltv .ltv-chip{display:inline-flex;align-items:center;height:34px;margin:10px 8px 0 0;padding:0 14px;border-radius:999px;background:var(--bg-elevated);font-size:13px;font-weight:600}
.ltv .ltv-more:hover,.ltv .ltv-chip:hover{background:var(--focus-bg)}
.ltv .ltv-status,.ltv .ltv-error{margin:10px 0;color:var(--text-secondary)}
.ltv .ltv-error{color:var(--error-color)}
.ltv .ltv-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:20;padding:10px 18px;border-radius:999px;background:var(--card-bg);box-shadow:0 8px 30px rgba(0,0,0,.5);font-size:14px}
.ltv .ltv-alert{position:fixed;right:24px;bottom:24px;z-index:21;max-width:min(440px,90vw);padding:16px;border-radius:16px;background:var(--card-bg);box-shadow:0 8px 30px rgba(0,0,0,.6)}
.ltv .ltv-alert-page{position:static;max-width:520px;margin:32px 0 0;box-shadow:none;background:var(--bg-elevated)}
.ltv .ltv-alert-page .ltv-chip{background:rgba(255,255,255,.1)}
.ltv .ltv-pls{list-style:none;display:grid;grid-gap:6px;max-width:640px;margin:14px 0 4px;padding:0}
.ltv .ltv-pl{display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 12px;border-radius:16px;background:var(--bg-elevated)}
.ltv .ltv-pl .ltv-gtext{flex:1}.ltv .ltv-pl small.ltv-error{margin:0;color:var(--error-color)}
.ltv .ltv-pl-ask{flex:none;display:flex}.ltv .ltv-pl-ask .ltv-chip{margin:0 0 0 6px;background:var(--card-bg)}
.ltv .ltv-pl-ask .ltv-danger{color:var(--error-color)}
.ltv .ltv-form{display:grid;grid-gap:14px;max-width:640px;margin:18px 0 0;padding:20px;border-radius:20px;background:var(--bg-elevated)}
.ltv .ltv-form h2{font-size:18px;font-weight:700}
.ltv .ltv-form label{display:grid;grid-gap:6px;font-size:13px;font-weight:600;color:var(--text-secondary)}
.ltv .ltv-form input{width:100%;min-width:0;height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--border-color);background:var(--bg-color);color:var(--text-color);font-size:16px;font-weight:500}
.ltv .ltv-form input:focus-visible{outline:2px solid var(--focus-color);outline-offset:1px}
.ltv .ltv-form .ltv-error{margin:0}
.ltv .ltv-seg{display:grid;grid-template-columns:1fr 1fr;grid-gap:4px;padding:4px;border-radius:12px;background:var(--bg-color)}
.ltv .ltv-seg button{min-height:38px;border-radius:9px;text-align:center;font-size:14px;font-weight:600;color:var(--text-secondary)}
.ltv .ltv-seg button[aria-pressed=true]{background:var(--card-bg);color:var(--text-color)}
.ltv .ltv-primary,.ltv .ltv-primary:hover{justify-self:start;height:42px;margin:0;padding:0 20px;background:var(--secondary-color);color:var(--on-secondary);font-size:14px}
.ltv .ltv-pls+.ltv-primary{margin-top:10px}

.ltv .ltv-hero{display:flex;gap:18px;min-height:130px;margin:12px 0;padding:12px;border-radius:16px;background:var(--bg-elevated)}
.ltv .ltv-hero-text{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px}
.ltv .ltv-hero-meta{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text-secondary)}
.ltv .ltv-live{padding:2px 6px;border-radius:5px;background:#e53935;color:#fff;font-size:11px;font-weight:800;letter-spacing:.4px}
.ltv .ltv-hero h2{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:26px;font-weight:700;letter-spacing:-.4px}
.ltv .ltv-hero-time{font-size:14px;color:var(--text-secondary)}
.ltv .ltv-hero .ltv-bar{width:200px;max-width:100%}
.ltv .ltv-hero-desc{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13px;color:var(--text-secondary)}
.ltv .ltv-gbar{display:flex;align-items:center;gap:14px}
.ltv .ltv-gbar .ltv-pill{width:clamp(160px,16vw,240px);margin:0 0 8px;height:32px}
.ltv .ltv-shift{height:32px;padding:0 6px;font-size:13px;font-weight:700}
.ltv .ltv-guide{display:flex;flex-direction:column;height:calc(100vh - var(--ltv-top) - var(--ltv-bottom));min-height:480px}
.ltv .ltv-gbody{flex:1;min-height:0;display:grid;grid-template-columns:clamp(170px,16vw,240px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);grid-gap:10px}
.ltv .ltv-guide .ltv-rail{position:relative;top:auto;max-height:none;height:100%}
.ltv .ltv-epg{position:relative;overflow:auto;height:100%;overscroll-behavior:contain;scrollbar-width:thin}
.ltv .ltv-grid{position:relative}
.ltv .ltv-ruler{position:sticky;top:0;z-index:4;display:flex;height:34px;align-items:center;background:var(--bg-color)}
.ltv .ltv-date{position:sticky;left:0;z-index:5;flex:none;width:var(--ltv-chw);height:100%;display:flex;align-items:center;padding-left:8px;background:var(--bg-color);font-size:13px;font-weight:700}
.ltv .ltv-tick{flex:none;width:108px;padding-left:6px;font-size:13px;font-weight:600;color:var(--text-secondary)}
.ltv .ltv-erow{display:flex;height:58px;margin-bottom:4px}
.ltv .ltv-cell{position:sticky;left:0;z-index:3;flex:none;width:var(--ltv-chw);padding-right:6px;background:var(--bg-color)}
.ltv .ltv-cell button{width:100%;height:100%;display:flex;align-items:center;gap:8px;padding:0 8px;border-radius:12px;background:var(--bg-elevated);border:1px solid rgba(255,255,255,.06)}
.ltv .ltv-cell button[aria-current=true],.ltv .ltv-cell button:hover{border-color:var(--secondary-color)}
.ltv .ltv-cell .ltv-num{width:22px;text-align:right;font-size:13px}
.ltv .ltv-cell .ltv-logo{width:42px;height:30px;padding:3px;border-radius:6px}
.ltv .ltv-cell .ltv-name{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;white-space:normal;overflow-wrap:anywhere;font-size:13px;font-weight:600;line-height:1.2}
.ltv .ltv-track{position:relative;flex:none;height:100%}
.ltv .ltv-prog{position:absolute;top:0;bottom:0;overflow:hidden;padding:6px 10px;border-radius:12px;background:var(--bg-elevated);border:1px solid rgba(255,255,255,.06)}
.ltv .ltv-prog:hover,.ltv .ltv-prog:focus{border-color:var(--secondary-color)}
.ltv .ltv-prog.is-live{background:var(--card-bg);border-color:rgba(255,255,255,.4)}
.ltv .ltv-prog.is-live:before{content:"";position:absolute;top:0;left:0;right:0;bottom:0;background:var(--secondary-color);opacity:.08;pointer-events:none}
.ltv .ltv-prog.is-past b{color:var(--text-secondary)}
.ltv .ltv-prog b{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;font-weight:600}
.ltv .ltv-prog small{display:block;overflow:hidden;white-space:nowrap;font-size:11px;color:var(--text-tertiary)}
.ltv .ltv-prog .ltv-bar{position:absolute;left:10px;right:10px;bottom:5px;margin:0}
.ltv .ltv-prog-empty i{color:var(--text-tertiary);font-size:13px;line-height:44px}
.ltv .ltv-nowline{position:absolute;top:0;bottom:0;z-index:2;width:2px;margin-left:-1px;background:var(--secondary-color);pointer-events:none}

.ltv .lsp .ltv-head{margin-bottom:6px}
.ltv .lsp-bar{display:flex;align-items:center;gap:12px;margin-bottom:12px;flex-wrap:wrap}
.ltv .lsp-tabs{display:flex;gap:4px}
.ltv .lsp-tabs button{height:32px;padding:0 12px;border-radius:999px;font-size:12px;font-weight:700;color:#adb2c2;border:2px solid transparent}
.ltv .lsp-tabs button:hover{color:#fff;border-color:#fff}
.ltv .lsp-tabs button[aria-selected=true]{background:var(--secondary-color);color:var(--on-secondary)}
.ltv .lsp-search{display:flex;align-items:center;gap:10px;width:min(280px,100%);height:44px;padding:0 16px 0 18px;border-radius:999px;background:var(--bg-elevated);color:var(--text-secondary)}
.ltv .lsp-filters{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px}
.ltv .lsp-select{display:flex;align-items:center;gap:8px;height:34px;padding:0 4px 0 12px;border-radius:999px;background:var(--bg-elevated);font-size:12px;color:var(--text-secondary)}
.ltv .lsp-select select{height:30px;max-width:220px;border:0;border-radius:999px;padding:0 8px;background:var(--card-bg);color:var(--text-color);font:inherit;font-weight:600}
.ltv .lsp-dim{color:#8b90a0;font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,460px);grid-gap:16px;align-items:start;margin-bottom:10px}
@media (max-width:920px){.ltv .lsp-top{grid-template-columns:1fr}}
.ltv .lsp-hero{position:relative;height:186px;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.16);background:#1e212c}
.ltv .lsp-hero:after{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(transparent,rgba(0,0,0,.55));pointer-events:none}
.ltv .lsp-hero-empty{height:72px;display:flex;align-items:center;padding:0 18px;color:#8b90a0;font-size:14px}
.ltv .lsp-hero-empty:after{display:none}
.ltv .lsp-herobtn{position:absolute;top:0;left:0;width:100%;height:100%;display:flex;flex-direction:column;padding:12px 16px;border-radius:16px}
.ltv .lsp-htop{display:flex;align-items:center;justify-content:space-between}
.ltv .lsp-hbadge{padding:3px 8px;border-radius:6px;background:rgba(0,0,0,.4);font-size:11px;font-weight:900}
.ltv .lsp-hbadge.is-live{background:#e53935}
.ltv .lsp-hmid{flex:1;display:flex;align-items:center;gap:10px}
.ltv .lsp-hside{flex:1;min-width:0;display:flex;align-items:center;gap:10px}
.ltv .lsp-hside.is-right{flex-direction:row-reverse;text-align:right}
.ltv .lsp-hside b{display:block;font-size:22px;font-weight:800;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lsp-hside small{display:block;font-size:13px;font-weight:600;opacity:.85}
.ltv .lsp-hvs{flex:none;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.4);font-size:14px;font-weight:800}
.ltv .lsp-hfoot{position:relative;z-index:1;font-size:12px;font-weight:700;color:rgba(255,255,255,.9);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding-right:170px}
.ltv .lsp-pager{position:absolute;right:8px;bottom:8px;z-index:2;display:flex;align-items:center;gap:4px}
.ltv .lsp-pager .ltv-iconbtn{width:32px;height:32px;background:rgba(255,255,255,.08)}
.ltv .lsp-pager i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.3)}
.ltv .lsp-pager i.is-on{width:8px;height:8px;background:rgba(255,255,255,.95)}
.ltv .lsp-table{min-width:0;max-height:186px;padding:12px;border-radius:16px;background:var(--bg-elevated);overflow:hidden}
.ltv .lsp-table.is-open{max-height:420px}
.ltv .lsp-tscroll{max-height:calc(100% - 32px);overflow:auto}
.ltv .lsp-table.is-open .lsp-tscroll{max-height:360px}
.ltv .lsp-table table{width:100%;border-collapse:collapse;font-size:13px}
.ltv .lsp-table th{padding:2px 6px;font-size:11px;font-weight:600;color:#8b90a0;text-align:right}
.ltv .lsp-table th:nth-child(-n+2){text-align:left}
.ltv .lsp-table td{padding:3px 6px;text-align:right;font-weight:700}
.ltv .lsp-table td:nth-child(-n+2){text-align:left}
.ltv .lsp-tteam{display:flex;align-items:center;gap:8px}
.ltv .lsp-section{margin-top:8px}
.ltv .lsp-shead{display:flex;align-items:center;gap:9px;height:32px;min-width:0}
.ltv .lsp-shead h3{flex:none;max-width:320px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:15px;font-weight:900}
.ltv .lsp-link{flex:none;padding:4px 8px;border-radius:999px;font-size:13px;font-weight:700}
.ltv .lsp-link:hover{background:rgba(255,255,255,.08)}
.ltv .lsp-strip{display:flex;gap:10px;overflow-x:auto;padding:3px 4px 8px;scroll-snap-type:x proximity;scrollbar-width:thin}
.ltv .lsp-strip>*+*{margin-left:0}
.ltv .lsp-card{position:relative;flex:none;width:222px;height:96px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(30,33,44,.68);overflow:hidden;scroll-snap-align:start}
.ltv .lsp-card:hover,.ltv .lsp-card:focus-within{border-color:var(--secondary-color);box-shadow:0 0 0 1px var(--secondary-color)}
.ltv .lsp-cardbtn{width:100%;height:100%;display:flex;flex-direction:column}
.ltv .lsp-cardbtn:focus-visible{box-shadow:none}
.ltv .lsp-ctop,.ltv .lsp-cfoot{flex:none;display:flex;align-items:center;gap:6px;height:24px;padding:0 8px;min-width:0}
.ltv .lsp-ctop .lsp-dim{flex:1;font-size:10px;color:#b4b9c6}
.ltv .lsp-badge{flex:none;padding:0 5px;border-radius:5px;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.16);font-size:9px;font-weight:900;line-height:14px}
.ltv .lsp-badge.is-live{background:#e53935;border-color:#e53935}
.ltv .lsp-band{flex:1;display:flex;align-items:center;gap:9px;padding:0 8px 0 9px;min-width:0}
.ltv .lsp-band b{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;font-weight:800}
.ltv .lsp-band strong{margin-left:auto;font-size:14px;font-weight:900}
.ltv .lsp-band.is-dim{color:rgba(255,255,255,.72)}
.ltv .lsp-band-solo b{font-size:12px}
.ltv .lsp-cfoot{padding-right:32px}
.ltv .lsp-cfoot b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:10px;font-weight:800}
.ltv .lsp-livetext{color:#ff5a55}
.ltv .lsp-net{flex:none;max-width:72px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 5px;border-radius:5px;background:rgba(255,255,255,.1);font-size:9px;font-weight:700;line-height:15px}
.ltv .lsp-bell{position:absolute;right:4px;bottom:1px;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#b4b9c6}
.ltv .lsp-bell[aria-pressed=true]{color:#ffd54a}
.ltv .lsp-bell:hover{background:rgba(255,255,255,.12)}
.ltv .lsp-crest{border:1px solid rgba(255,255,255,.85)}
.ltv .lsp-fstar{flex:none;color:#ffd54a;font-size:11px;margin-left:2px}
.ltv .lsp-reminder{display:flex;align-items:center;gap:6px;margin-bottom:10px;padding:8px 12px;border-radius:12px;background:var(--card-bg)}
.ltv .lsp-follows{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));grid-gap:10px}
.ltv .lsp-follow{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:var(--bg-elevated)}
.ltv .lsp-follow>span:nth-child(2){flex:1;min-width:0;display:flex;flex-direction:column}
.ltv .lsp-follow .ltv-chip{margin:0}
.ltv .lsp summary{cursor:pointer;font-weight:700}
@media (max-width:900px){.ltv .ltv-body,.ltv .ltv-gbody{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.ltv .ltv-rail,.ltv .ltv-guide .ltv-rail{position:relative;top:auto;top:auto;flex-direction:row;height:auto;max-height:none;overflow-x:auto;overflow-y:hidden}.ltv .ltv-group{width:auto;max-width:240px}.ltv .ltv-title{font-size:30px}.ltv .ltv-hero-desc{display:none}.ltv .ltv-gbar .ltv-pill{width:260px}}
.ltv .lsp-networks details{margin:8px 0;padding:12px 14px;border-radius:14px;background:var(--bg-elevated)}
.ltv .lsp-mark,.ltv .lsp-crest{flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:900;line-height:1;overflow:hidden;letter-spacing:-.3px}
.ltv .lsp-crest{border:1px solid rgba(255,255,255,.85)}
.ltv .lsp-crest.has-art{border:0;overflow:visible}
.ltv .lsp-mark.has-art{border-radius:0;overflow:visible}
.ltv .lsp-crest img,.ltv .lsp-mark img{display:block;width:100%;height:100%;object-fit:contain}
.ltv .lsp-gamepage{max-width:1240px;margin:0 auto}
.ltv .lsp-gtop{display:flex;align-items:center;gap:10px;min-height:44px;scroll-margin-top:var(--ltv-top)}
.ltv .lsp-gtop>b{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:17px;font-weight:800}
.ltv .lsp-gtop .ltv-iconbtn:first-child{margin-left:-9px}
.ltv .lsp-games{position:relative;display:flex;gap:8px;margin:6px calc(0px - var(--ltv-gutter)) 12px;padding:4px var(--ltv-gutter);overflow-x:auto;scrollbar-width:none}
.ltv .lsp-games::-webkit-scrollbar{display:none}
.ltv .lsp-mini{flex:none;width:116px;min-height:74px;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:8px 10px;border-radius:12px;border:1px solid transparent;background:var(--bg-elevated);font-size:12px}
.ltv .lsp-mini[aria-current=true]{border-color:var(--secondary-color)}
.ltv .lsp-mini>span{display:flex;align-items:center;gap:6px}
.ltv .lsp-mini strong{margin-left:auto;font-weight:800}
.ltv .lsp-mini small{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:10px;font-weight:600;color:var(--text-secondary)}
.ltv .lsp-mini small.lsp-livetext{color:#ff5a55}
.ltv .lsp-minititle{max-height:32px;overflow:hidden;line-height:16px}
.ltv .lsp-gcols{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);grid-gap:20px;align-items:start}
.ltv .lsp-gcols>*{min-width:0}
.ltv .lsp-board{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-gap:8px;align-items:center;padding:22px 16px 18px;border-radius:20px;border:1px solid rgba(255,255,255,.14);color:#fff;text-align:center}
.ltv .lsp-board-solo{display:flex;flex-direction:column;gap:12px;background:var(--bg-elevated)}
.ltv .lsp-board h2{font-size:22px;line-height:1.2;font-weight:800;letter-spacing:-.4px}
.ltv .lsp-side{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.ltv .lsp-side>b{max-width:100%;margin-top:4px;font-size:17px;line-height:1.15;font-weight:800;overflow-wrap:break-word}
.ltv .lsp-side>small,.ltv .lsp-mid>small{font-size:13px;font-weight:600;opacity:.85}
.ltv .lsp-followbtn{display:inline-flex;align-items:center;gap:5px;min-height:32px;margin-top:6px;padding:0 12px;border-radius:999px;background:rgba(0,0,0,.34);font-size:12px;font-weight:700}
.ltv .lsp-followbtn[aria-pressed=true],.ltv .lsp-action[aria-pressed=true]{color:#ffd54a}
.ltv .lsp-mid{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:84px}
.ltv .lsp-mid .lsp-hbadge{max-width:96px;line-height:1.35}
.ltv .lsp-score{display:flex;align-items:center;gap:8px;white-space:nowrap}
.ltv .lsp-score strong{font-size:40px;line-height:1;font-weight:900;letter-spacing:-1.5px;font-variant-numeric:tabular-nums}
.ltv .lsp-score strong.is-behind{opacity:.62}
.ltv .lsp-score i{font-style:normal;font-size:20px;font-weight:700;opacity:.6}
.ltv .lsp-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}
.ltv .lsp-action{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:999px;background:var(--bg-elevated);font-size:14px;font-weight:700}
.ltv .lsp-action:hover{background:var(--focus-bg)}
.ltv .lsp-ghead h3{margin:16px 0 8px;font-size:18px;font-weight:800;letter-spacing:-.2px}
.ltv .lsp-changroup{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}
.ltv .lsp-changroup h4{display:flex;align-items:center;gap:8px;margin:6px 2px 2px;font-size:13px;font-weight:700;color:var(--text-secondary)}
.ltv .lsp-changroup h4 small{padding:1px 7px;border-radius:999px;background:var(--bg-elevated);font-size:11px}
.ltv .lsp-changroup>.ltv-chip{align-self:flex-start;margin:4px 0 0}
.ltv .lsp-chan{display:flex;align-items:center;gap:2px;padding-right:6px;border-radius:14px;background:var(--bg-elevated)}
.ltv .lsp-chan:hover,.ltv .lsp-chan.is-on{background:var(--card-bg)}
.ltv .lsp-chanbtn{flex:1;min-width:0;min-height:56px;display:flex;align-items:center;gap:12px;padding:8px 6px 8px 10px;border-radius:14px}
.ltv .lsp-play{flex:none;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:var(--secondary-color);color:var(--on-secondary)}
.ltv .lsp-chantext{flex:1;min-width:0}
.ltv .lsp-chantext b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;font-size:15px;line-height:1.25;font-weight:600}
.ltv .lsp-chantext small{display:block;margin-top:2px;font-size:12px;color:var(--text-secondary)}
.ltv .lsp-quality{flex:none;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,.12);font-size:11px;font-weight:800}
.ltv .lsp-chan .ltv-iconbtn{width:44px;height:44px;color:var(--text-secondary)}
.ltv .lsp-previewbox{margin-bottom:12px;border-radius:16px;background:var(--bg-elevated);overflow:hidden}
.ltv .lsp-preview video{display:block;width:100%;aspect-ratio:16/9;background:#000}
.ltv .lsp-preview p{padding:10px 14px 0;color:var(--error-color)}
.ltv .lsp-previewbar{display:flex;align-items:center;gap:12px;padding:8px 14px}
.ltv .lsp-previewbar b{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px}
.ltv .lsp-previewbar .ltv-chip{margin:0;background:rgba(255,255,255,.12)}
.ltv .lsp-empty{padding:16px;border-radius:14px;background:var(--bg-elevated);color:var(--text-secondary);font-size:14px}
.ltv .lsp-gcols aside{display:flex;flex-direction:column;gap:12px}
.ltv .lsp-gcols aside>*+*{margin-top:0}
.ltv .lsp-panel{padding:14px 16px;border-radius:16px;background:var(--bg-elevated)}
.ltv .lsp-panel .lsp-ghead h3{margin:0 0 6px;font-size:15px}
.ltv .lsp-gcols .lsp-table{max-height:none;padding:12px 16px}
.ltv .lsp-fact{display:flex;justify-content:space-between;gap:16px;padding:7px 0;font-size:14px}
.ltv .lsp-fact+.lsp-fact{border-top:1px solid rgba(255,255,255,.07)}
.ltv .lsp-fact span{flex:none;color:var(--text-secondary)}
.ltv .lsp-fact b{min-width:0;text-align:right;font-weight:600;overflow-wrap:anywhere}
.ltv .lsp-form+.lsp-form{margin-top:12px}
.ltv .lsp-form p{display:flex;align-items:center;gap:8px;min-height:28px;font-size:14px}
.ltv .lsp-form p>span:nth-child(2){flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--text-secondary)}
.ltv .lsp-wl{flex:none;width:22px;height:22px;display:flex;align-items:center;justify-content:center;border-radius:6px;background:#5a6072;font-style:normal;font-size:11px;font-weight:800}
.ltv .lsp-wl.is-W{background:#2e7d4f}.ltv .lsp-wl.is-L{background:#a63a3a}
.ltv .lsp-line{overflow-x:auto}
.ltv .lsp-line table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
.ltv .lsp-line th,.ltv .lsp-line td{padding:4px 6px;text-align:center}
.ltv .lsp-line thead th{font-size:11px;color:var(--text-secondary)}
.ltv .lsp-line tbody th{text-align:left;font-weight:800}
@media (max-width:900px){.ltv .lsp-gcols{grid-template-columns:minmax(0,1fr);grid-gap:12px}}
@media (max-width:600px){.ltv .lsp-tabs{width:100%;overflow-x:auto;scrollbar-width:none}.ltv .lsp-tabs button{flex:1 0 auto;height:36px;text-align:center}.ltv .lsp-bar>.ltv-spacer{display:none}.ltv .lsp-search{flex:1;width:auto;min-width:0}.ltv .lsp-filters{flex-wrap:nowrap;margin:0 calc(0px - var(--ltv-gutter)) 12px;padding:0 var(--ltv-gutter);overflow-x:auto;scrollbar-width:none}.ltv .lsp-select{flex:none;height:40px}.ltv .lsp-select select{height:34px;font-size:16px}.ltv .lsp-search input{font-size:16px}.ltv .lsp-hero{height:200px}.ltv .lsp-hmid{align-items:flex-start;padding-top:4px}.ltv .lsp-hside,.ltv .lsp-hside.is-right{flex-direction:column;gap:6px;text-align:center}.ltv .lsp-hside>span:last-child{max-width:100%}.ltv .lsp-hside b{font-size:18px}.ltv .lsp-hvs{margin-top:10px;font-size:18px}.ltv .lsp-strip{margin:0 calc(0px - var(--ltv-gutter));padding-left:var(--ltv-gutter);padding-right:var(--ltv-gutter);scroll-padding-left:var(--ltv-gutter);scrollbar-width:none}.ltv .lsp-shead .lsp-dim{flex:1}.ltv .lsp-shead .ltv-spacer{display:none}.ltv .lsp-table .lsp-shead h3{flex:1}.ltv .lsp-link{padding:10px 4px}.ltv .lsp-follows{grid-template-columns:minmax(0,1fr)}.ltv .lsp-side .lsp-crest{width:60px!important;height:60px!important}.ltv .lsp-score strong{font-size:34px}.ltv .lsp-board{padding:20px 10px 16px;grid-gap:4px}.ltv .lsp-side>b{font-size:16px;letter-spacing:-.2px}.ltv .lsp-bar .ltv-iconbtn:only-of-type{margin-left:auto}}
`;
