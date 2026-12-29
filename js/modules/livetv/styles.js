// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// Scoped under .ltv; spacing, radii and type follow the desktop app's tokens on the host theme's colours.
import { modernStyles } from "./modernStyles.js";
import { sportsStyles } from "./sportsStyles.js";
import { liveStyles } from "./liveStyles.js";
import { multiviewStyles } from "./multiviewStyles.js";

export const styles = `
#liveTv,#sports,#multiview{padding:0;background-color:var(--bg-color)}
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
.ltv .ltv-gicon{position:relative;flex:none;width:30px;height:30px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--secondary-color)}
.ltv .ltv-gicon:before{content:"";position:absolute;top:0;left:0;right:0;bottom:0;border-radius:inherit;background:var(--secondary-color);opacity:.16}
.ltv .ltv-gtext{min-width:0;display:flex;flex-direction:column}
.ltv .ltv-gtext b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;font-weight:600}
.ltv .ltv-gtext small{font-size:11px;font-weight:600;color:var(--text-tertiary)}
.ltv .ltv-logo{flex:none;width:64px;height:44px;padding:4px;border-radius:8px;background:var(--card-bg);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ltv .ltv-logo img{max-width:100%;max-height:100%;object-fit:contain}
.ltv .ltv-logo b{font-size:13px;font-weight:700;color:var(--text-secondary)}
.ltv .ltv-logo-tall{width:86px;height:106px;padding:10px;border-radius:12px;background:#000}
.ltv .ltv-bar{display:block;height:3px;margin:3px 0 2px;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden}
.ltv .ltv-bar i{display:block;height:100%;border-radius:2px;background:var(--secondary-color)}
.ltv .ltv-chip{display:inline-flex;align-items:center;height:34px;margin:10px 8px 0 0;padding:0 14px;border-radius:999px;background:var(--bg-elevated);font-size:13px;font-weight:600}
.ltv .ltv-chip:hover{background:var(--focus-bg)}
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
@media (max-width:900px){.ltv .ltv-title{font-size:30px}}
${sportsStyles}
${modernStyles}
${liveStyles}${multiviewStyles}`;
